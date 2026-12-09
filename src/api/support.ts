import type { ApiConfig, ClientApiConfig, ClientFlowContext } from "../services/clientTypes";
import { arkyRefusal } from "../services/createHttpClient";
import { runDurableCreate } from "../services/durableCreate";
import { ArkyApiError, ArkyNetworkError } from "../types/apiError";
import type { HttpClient } from "../types/httpClient";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  AddConversationParticipantParams,
  Agent,
  AgentStreamDoneData,
  AgentStreamEvent,
  AssignConversationParams,
  CallListItem,
  CallRecordingLink,
  ChangeConversationChatVisibilityParams,
  ClientAgentProposalParams,
  ClientConversation,
  ClientConversationListItem,
  ClientConversationMessage,
  ClientConversationReply,
  ClientFindConversationMessagesParams,
  ClientFindConversationsParams,
  ClientGetConversationMediaLinkParams,
  ClientGetConversationMessageParams,
  ClientGetConversationParams,
  Conversation,
  ConversationMediaLink,
  ConversationMessage,
  ConversationReply,
  CreateAgentParams,
  CreateInboxParams,
  DeleteAgentParams,
  DeleteInboxParams,
  FindAgentsParams,
  FindCallPostsParams,
  FindCallsParams,
  FindConversationMessagesParams,
  FindConversationsParams,
  FindInboxesParams,
  FindPhonePostsParams,
  GetAgentParams,
  GetCallParams,
  GetConversationMediaLinkParams,
  GetConversationMessageParams,
  GetConversationParams,
  GetInboxParams,
  HandBackToAgentParams,
  Inbox,
  MarkClientConversationReadParams,
  MarkConversationReadParams,
  RemoveConversationParticipantParams,
  ReopenConversationParams,
  ReplyConversationParams,
  ResolveCallPostParams,
  ResolveConversationParams,
  SelectConversationReplyEmailParams,
  SendConversationMessageParams,
  SendConversationSmsParams,
  SendIdentityPhoneMessageParams,
  SetAgentStatusParams,
  SnoozeConversationParams,
  StartChatConversationParams,
  StartConversationParams,
  StartEmailConversationParams,
  StreamConversationMessageParams,
  SubmitAgentFeedbackParams,
  UpdateAgentParams,
  UpdateConversationDetailsParams,
  UpdateInboxParams,
} from "../types/support";
import type {
  ElevenLabsCallProviderEvent,
  InstagramProviderEvent,
  TwilioCallProviderEvent,
  TwilioSmsProviderEvent,
  TwilioSmsReceivedProviderEvent,
  ViberProviderEvent,
  WhatsAppProviderEvent,
  WhatsAppReceivedProviderEvent,
} from "../types/payment";
import { requireId } from "../utils/ids";
import { isValidKey } from "../utils/keyValidation";
import { isRecord } from "../utils/record";
import { clientTenantPath, clientTenantRecordPath, segment, tenantPath, tenantRecordPath } from "./paths";

function messageWithFiles(part: string, message: Record<string, unknown>, files: File[] | undefined): Record<string, unknown> | FormData {
  if (files === undefined || files.length === 0) return message;
  const formData = new FormData();
  formData.append(part, JSON.stringify(message));
  files.forEach((file, index) => {
    if (!file.name) throw new TypeError("Every file a message carries needs a file name");
    if (file.size < 1) throw new TypeError(`The file '${file.name}' is empty`);
    formData.append(`file-${index}`, file, file.name);
  });
  return formData;
}

function isAgentStreamEvent(value: unknown): value is AgentStreamEvent {
  if (!isRecord(value) || typeof value.event !== "string") return false;
  return value.event === "tool" || value.event === "delta" || value.event === "done" || value.event === "error";
}

function parseSseChunk(block: string): AgentStreamEvent | null {
  let eventName = "";
  const dataLines: string[] = [];
  for (const rawLine of block.split(/\r?\n/)) {
    if (!rawLine || rawLine.startsWith(":")) continue;
    const colon = rawLine.indexOf(":");
    const field = colon === -1 ? rawLine : rawLine.slice(0, colon);
    let value = colon === -1 ? "" : rawLine.slice(colon + 1);
    if (value.startsWith(" ")) value = value.slice(1);
    if (field === "event") eventName = value;
    else if (field === "data") dataLines.push(value);
  }
  if (dataLines.length === 0) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(dataLines.join("\n"));
  } catch {
    return null;
  }
  if (!isRecord(parsed)) return null;
  const candidate = typeof parsed.event === "string" ? parsed : eventName ? { ...parsed, event: eventName } : parsed;
  return isAgentStreamEvent(candidate) ? candidate : null;
}

async function postConversationStream(
  apiConfig: ClientApiConfig,
  path: string,
  body: Record<string, unknown>,
  onEvent: ((event: AgentStreamEvent) => void) | undefined,
  options: RequestOptions | undefined,
  retried = false,
): Promise<AgentStreamDoneData> {
  const fullUrl = `${apiConfig.apiUrl}${path}`;
  const headers: Record<string, string> = {
    ...(options?.headers ?? {}),
    Accept: "text/event-stream",
    "Content-Type": "application/json",
  };
  const tokens = apiConfig.authStorage.getTokens();
  let hadAuthorization = false;
  let authorizationToken: string | null = null;
  if (tokens?.access_token) {
    headers["Authorization"] = `Bearer ${tokens.access_token}`;
    hadAuthorization = true;
    authorizationToken = tokens.access_token;
    const actingFor = apiConfig.actAs?.() ?? null;
    if (actingFor) headers["X-Arky-Act-As"] = actingFor;
  } else {
    delete headers["Authorization"];
  }

  let res: Response;
  try {
    res = await fetch(fullUrl, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: options?.signal,
    });
  } catch (error) {
    const aborted = options?.signal?.aborted || (error instanceof Error && error.name === "AbortError");
    throw new ArkyNetworkError(aborted ? "aborted" : "network", error instanceof Error ? error.message : "Network request failed", {
      method: "POST",
      url: fullUrl,
    });
  }

  if (!res.ok) {
    let data: unknown = {};
    const contentType = res.headers.get("content-type");
    if (contentType?.includes("application/json")) {
      try {
        data = await res.json();
      } catch {
        data = {};
      }
    }
    if (res.status === 401 && !retried && apiConfig.refreshAuth) {
      const recovered = await apiConfig.refreshAuth({
        hadAuthorization,
        authorizationToken,
        path,
        response: { status: res.status, data },
      });
      if (recovered) {
        return postConversationStream(apiConfig, path, body, onEvent, options, true);
      }
    }
    const refusal = arkyRefusal(data, res.status);
    if (!refusal) {
      throw new ArkyNetworkError("unreadable_answer", "The refused answer carries no Arky refusal", {
        method: "POST",
        url: fullUrl,
        statusCode: res.status,
      });
    }
    const err = new ArkyApiError({
      message: refusal.message,
      code: refusal.error,
      response: data,
      statusCode: refusal.statusCode,
      validationErrors: refusal.validationErrors,
      method: "POST",
      url: fullUrl,
    });
    apiConfig.onRefused?.(err);
    throw err;
  }

  if (!res.body) {
    throw new ArkyNetworkError("unreadable_answer", "Arky answered without a readable event stream", {
      method: "POST",
      url: fullUrl,
      statusCode: res.status,
    });
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  let finalReply: AgentStreamDoneData | null = null;

  const processBlock = (block: string) => {
    const parsed = parseSseChunk(block);
    if (!parsed) return;
    onEvent?.(parsed);
    if (parsed.event === "done") {
      const { event: _event, ...payload } = parsed;
      finalReply = payload as AgentStreamDoneData;
    } else if (parsed.event === "error") {
      const err = new ArkyApiError({
        message: parsed.message,
        code: "AGENT.STREAM_FAILED",
        statusCode: 400,
        method: "POST",
        url: fullUrl,
      });
      apiConfig.onRefused?.(err);
      throw err;
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split(/\r?\n\r?\n/);
    buffer = parts.pop() ?? "";
    for (const part of parts) {
      if (part.trim()) processBlock(part);
    }
  }
  buffer += decoder.decode();
  if (buffer.trim()) {
    processBlock(buffer);
  }

  if (finalReply === null) {
    throw new ArkyNetworkError("unreadable_answer", "Arky closed the stream before finishing the reply", {
      method: "POST",
      url: fullUrl,
      statusCode: res.status,
    });
  }
  return finalReply;
}

export function createClientSupportApi(
  apiConfig: ClientApiConfig,
  ensureSession: (tenantId: string) => Promise<void>,
  flows: ClientFlowContext,
) {
  const { httpClient } = apiConfig;
  const basePath = (tenantId: string) => clientTenantPath(tenantId, "conversations");
  const conversationPath = (tenantId: string, id: string) => clientTenantRecordPath(tenantId, "conversations", id);
  const proposalPath = (tenantId: string, conversationId: string, messageId: string, proposalId: string) =>
    `${conversationPath(tenantId, conversationId)}/messages/${segment(messageId)}/proposals/${segment(proposalId)}`;

  return {
    conversation: {
      async start(params: StartConversationParams, options?: RequestOptions): Promise<ClientConversationReply> {
        if (typeof params.inbox_key !== "string" || !isValidKey(params.inbox_key)) {
          throw new TypeError("A chat starts at an inbox: pass its inbox_key, an exact key");
        }
        const subject = params.subject ?? "";
        const send = (id: string) =>
          httpClient.post<ClientConversationReply>(
            basePath(params.tenant_id),
            { id, language: params.language, inbox_key: params.inbox_key, subject },
            options,
          );
        if (params.id !== undefined) {
          requireId(params.id, "conversation");
          await ensureSession(params.tenant_id);
          return send(params.id);
        }
        await ensureSession(params.tenant_id);
        return runDurableCreate({
          key: flows.pendingKey("conversation", `${params.tenant_id}:${params.inbox_key}`),
          label: "support conversation",
          input: { tenant_id: params.tenant_id, language: params.language, inbox_key: params.inbox_key, subject },
          appId: () => flows.appId("conversation"),
          send,
          confirms: (reply, id) => reply.conversation.id === id,
        });
      },

      async find(
        params: ClientFindConversationsParams,
        options?: RequestOptions,
      ): Promise<PaginatedResponse<ClientConversationListItem>> {
        const { tenant_id, ...query } = params;
        await ensureSession(tenant_id);
        return httpClient.get<PaginatedResponse<ClientConversationListItem>>(basePath(tenant_id), { ...options, params: query });
      },

      async findAll(
        params: ClientFindConversationsParams,
        options?: RequestOptions,
      ): Promise<PaginatedResponse<ClientConversationListItem>> {
        const { tenant_id, ...query } = params;
        await ensureSession(tenant_id);
        return httpClient.get<PaginatedResponse<ClientConversationListItem>>(`${basePath(tenant_id)}/all`, {
          ...options,
          params: query,
        });
      },

      async get(params: ClientGetConversationParams, options?: RequestOptions): Promise<ClientConversation> {
        await ensureSession(params.tenant_id);
        return httpClient.get<ClientConversation>(conversationPath(params.tenant_id, params.id), options);
      },

      async findMessages(
        params: ClientFindConversationMessagesParams,
        options?: RequestOptions,
      ): Promise<PaginatedResponse<ClientConversationMessage>> {
        const { tenant_id, conversation_id, ...query } = params;
        await ensureSession(tenant_id);
        return httpClient.get<PaginatedResponse<ClientConversationMessage>>(
          `${conversationPath(tenant_id, conversation_id)}/messages`,
          { ...options, params: query },
        );
      },

      async getMessage(
        params: ClientGetConversationMessageParams,
        options?: RequestOptions,
      ): Promise<ClientConversationMessage> {
        await ensureSession(params.tenant_id);
        return httpClient.get<ClientConversationMessage>(
          `${conversationPath(params.tenant_id, params.conversation_id)}/messages/${segment(params.message_id)}`,
          options,
        );
      },

      async getMessageMediaLink(
        params: ClientGetConversationMediaLinkParams,
        options?: RequestOptions,
      ): Promise<ConversationMediaLink> {
        await ensureSession(params.tenant_id);
        return httpClient.get<ConversationMediaLink>(
          `${conversationPath(params.tenant_id, params.conversation_id)}/messages/${segment(params.message_id)}/media/${segment(requireId(params.media_id, "media"))}`,
          options,
        );
      },

      async markRead(params: MarkClientConversationReadParams, options?: RequestOptions): Promise<ClientConversation> {
        await ensureSession(params.tenant_id);
        return httpClient.post<ClientConversation>(
          `${conversationPath(params.tenant_id, params.conversation_id)}/read`,
          { sequence: params.sequence },
          options,
        );
      },

      async confirmProposal(
        params: ClientAgentProposalParams,
        options?: RequestOptions,
      ): Promise<ClientConversationMessage> {
        await ensureSession(params.tenant_id);
        return httpClient.post<ClientConversationMessage>(
          `${proposalPath(params.tenant_id, params.conversation_id, params.message_id, params.proposal_id)}/confirm`,
          undefined,
          options,
        );
      },

      async declineProposal(
        params: ClientAgentProposalParams,
        options?: RequestOptions,
      ): Promise<ClientConversationMessage> {
        await ensureSession(params.tenant_id);
        return httpClient.post<ClientConversationMessage>(
          `${proposalPath(params.tenant_id, params.conversation_id, params.message_id, params.proposal_id)}/decline`,
          undefined,
          options,
        );
      },

      async submitFeedback(params: SubmitAgentFeedbackParams, options?: RequestOptions): Promise<void> {
        await ensureSession(params.tenant_id);
        return httpClient.post<void>(
          `${conversationPath(params.tenant_id, params.conversation_id)}/messages/${segment(params.message_id)}/feedback`,
          {
            helpful: params.rating === "helpful",
            ...(params.comment !== undefined ? { comment: params.comment } : {}),
          },
          options,
        );
      },

      async sendMessage(params: SendConversationMessageParams, options?: RequestOptions): Promise<ClientConversationReply> {
        const send = (id: string) =>
          httpClient.post<ClientConversationReply>(
            `${conversationPath(params.tenant_id, params.conversation_id)}/messages`,
            {
              id,
              input: params.input,
              ...(params.media_ids !== undefined ? { media_ids: params.media_ids } : {}),
              ...(params.prompt_message_id !== undefined ? { prompt_message_id: params.prompt_message_id } : {}),
            },
            options,
          );
        if (params.id !== undefined) {
          requireId(params.id, "conversation message");
          await ensureSession(params.tenant_id);
          return send(params.id);
        }
        await ensureSession(params.tenant_id);
        return runDurableCreate({
          key: flows.pendingKey("conversation-message", `${params.tenant_id}:${params.conversation_id}`),
          label: "support message",
          input: {
            tenant_id: params.tenant_id,
            conversation_id: params.conversation_id,
            input: params.input,
            media_ids: params.media_ids ?? null,
            prompt_message_id: params.prompt_message_id ?? null,
          },
          appId: () => flows.appId("conversation message"),
          send,
          confirms: (reply, id) =>
            reply.conversation.id === params.conversation_id && reply.messages.some((message) => message.id === id),
        });
      },

      async streamMessage(params: StreamConversationMessageParams, options?: RequestOptions): Promise<AgentStreamDoneData> {
        if (params.id !== undefined) {
          requireId(params.id, "conversation message");
        }
        await ensureSession(params.tenant_id);
        const id = params.id ?? flows.appId("conversation message");
        return postConversationStream(
          apiConfig,
          `${conversationPath(params.tenant_id, params.conversation_id)}/messages/stream`,
          {
            id,
            text: params.text,
          },
          params.onEvent,
          options,
        );
      },
    },
  };
}

export function createAdminSupportApi(apiConfig: ApiConfig) {
  const conversationPath = (tenantId: string, id: string) => tenantRecordPath(tenantId, "conversations", id);

  return {
    inbox: {
      find(params: FindInboxesParams, options?: RequestOptions): Promise<PaginatedResponse<Inbox>> {
        const { tenant_id, ...query } = params;
        return apiConfig.httpClient.get<PaginatedResponse<Inbox>>(tenantPath(tenant_id, "inboxes"), {
          ...options,
          params: query,
        });
      },

      get(params: GetInboxParams, options?: RequestOptions): Promise<Inbox> {
        return apiConfig.httpClient.get<Inbox>(tenantRecordPath(params.tenant_id, "inboxes", params.id), options);
      },

      create(params: CreateInboxParams, options?: RequestOptions): Promise<Inbox> {
        requireId(params.id, "inbox");
        const { tenant_id, ...body } = params;
        return apiConfig.httpClient.post<Inbox>(tenantPath(tenant_id, "inboxes"), body, options);
      },

      update(params: UpdateInboxParams, options?: RequestOptions): Promise<Inbox> {
        const { tenant_id, id, ...body } = params;
        return apiConfig.httpClient.put<Inbox>(tenantRecordPath(tenant_id, "inboxes", id), body, options);
      },

      delete(params: DeleteInboxParams, options?: RequestOptions): Promise<{ deleted: boolean }> {
        return apiConfig.httpClient.delete<{ deleted: boolean }>(
          tenantRecordPath(params.tenant_id, "inboxes", params.id),
          { ...options, params: { expected_updated_at: params.expected_updated_at } },
        );
      },
    },

    agent: {
      find(params: FindAgentsParams, options?: RequestOptions): Promise<PaginatedResponse<Agent>> {
        const { tenant_id, ...query } = params;
        return apiConfig.httpClient.get<PaginatedResponse<Agent>>(tenantPath(tenant_id, "agents"), {
          ...options,
          params: query,
        });
      },

      get(params: GetAgentParams, options?: RequestOptions): Promise<Agent> {
        return apiConfig.httpClient.get<Agent>(tenantRecordPath(params.tenant_id, "agents", params.id), options);
      },

      create(params: CreateAgentParams, options?: RequestOptions): Promise<Agent> {
        requireId(params.id, "agent");
        const { tenant_id, ...body } = params;
        return apiConfig.httpClient.post<Agent>(tenantPath(tenant_id, "agents"), body, options);
      },

      update(params: UpdateAgentParams, options?: RequestOptions): Promise<Agent> {
        const { tenant_id, id, ...body } = params;
        return apiConfig.httpClient.put<Agent>(tenantRecordPath(tenant_id, "agents", id), body, options);
      },

      setStatus(params: SetAgentStatusParams, options?: RequestOptions): Promise<Agent> {
        return apiConfig.httpClient.post<Agent>(
          `${tenantRecordPath(params.tenant_id, "agents", params.id)}/status`,
          { expected_updated_at: params.expected_updated_at, status: params.status },
          options,
        );
      },

      delete(params: DeleteAgentParams, options?: RequestOptions): Promise<{ deleted: boolean }> {
        return apiConfig.httpClient.delete<{ deleted: boolean }>(
          tenantRecordPath(params.tenant_id, "agents", params.id),
          { ...options, params: { expected_updated_at: params.expected_updated_at } },
        );
      },
    },

    conversation: {
      startEmail(params: StartEmailConversationParams, options?: RequestOptions): Promise<ConversationReply> {
        requireId(params.id, "conversation");
        requireId(params.message_id, "conversation message");
        const { tenant_id, ...body } = params;
        return apiConfig.httpClient.post<ConversationReply>(tenantPath(tenant_id, "conversations"), body, options);
      },

      find(params: FindConversationsParams, options?: RequestOptions): Promise<PaginatedResponse<Conversation>> {
        const { tenant_id, ...query } = params;
        return apiConfig.httpClient.get<PaginatedResponse<Conversation>>(tenantPath(tenant_id, "conversations"), {
          ...options,
          params: query,
        });
      },

      get(params: GetConversationParams, options?: RequestOptions): Promise<Conversation> {
        return apiConfig.httpClient.get<Conversation>(conversationPath(params.tenant_id, params.conversation_id), options);
      },

      findMessages(
        params: FindConversationMessagesParams,
        options?: RequestOptions,
      ): Promise<PaginatedResponse<ConversationMessage>> {
        const { tenant_id, conversation_id, ...query } = params;
        return apiConfig.httpClient.get<PaginatedResponse<ConversationMessage>>(
          `${conversationPath(tenant_id, conversation_id)}/messages`,
          { ...options, params: query },
        );
      },

      getMessage(params: GetConversationMessageParams, options?: RequestOptions): Promise<ConversationMessage> {
        return apiConfig.httpClient.get<ConversationMessage>(
          `${conversationPath(params.tenant_id, params.conversation_id)}/messages/${segment(params.message_id)}`,
          options,
        );
      },

      getMessageMediaLink(
        params: GetConversationMediaLinkParams,
        options?: RequestOptions,
      ): Promise<ConversationMediaLink> {
        return apiConfig.httpClient.get<ConversationMediaLink>(
          `${conversationPath(params.tenant_id, params.conversation_id)}/messages/${segment(params.message_id)}/media/${segment(requireId(params.media_id, "media"))}`,
          options,
        );
      },

      startChat(params: StartChatConversationParams, options?: RequestOptions): Promise<ConversationReply> {
        requireId(params.id, "conversation");
        requireId(params.message_id, "conversation message");
        const { tenant_id, files, ...body } = params;
        return apiConfig.httpClient.post<ConversationReply>(
          tenantPath(tenant_id, "conversations/chats"),
          messageWithFiles("chat", body, files),
          options,
        );
      },

      reply(params: ReplyConversationParams, options?: RequestOptions): Promise<ConversationReply> {
        requireId(params.id, "conversation message");
        const { tenant_id, conversation_id, files, ...body } = params;
        return apiConfig.httpClient.post<ConversationReply>(
          `${conversationPath(tenant_id, conversation_id)}/messages`,
          messageWithFiles("reply", body, files),
          options,
        );
      },

      changeChatVisibility(
        params: ChangeConversationChatVisibilityParams,
        options?: RequestOptions,
      ): Promise<ConversationMessage> {
        if (typeof params.visible_in_chat !== "boolean") throw new TypeError("Chat visibility needs an explicit choice");
        return apiConfig.httpClient.post<ConversationMessage>(
          `${conversationPath(params.tenant_id, params.conversation_id)}/messages/${segment(params.message_id)}/chat-visibility`,
          { expected_updated_at: params.expected_updated_at, visible_in_chat: params.visible_in_chat },
          options,
        );
      },

      selectReplyEmail(params: SelectConversationReplyEmailParams, options?: RequestOptions): Promise<Conversation> {
        return apiConfig.httpClient.post<Conversation>(
          `${conversationPath(params.tenant_id, params.conversation_id)}/reply-email`,
          { expected_message_rule_id: params.expected_message_rule_id, message_rule_id: params.message_rule_id },
          options,
        );
      },

      updateDetails(params: UpdateConversationDetailsParams, options?: RequestOptions): Promise<Conversation> {
        const { tenant_id, conversation_id, ...body } = params;
        return apiConfig.httpClient.put<Conversation>(
          conversationPath(tenant_id, conversation_id),
          body,
          options,
        );
      },

      sendSms(params: SendConversationSmsParams, options?: RequestOptions): Promise<ConversationReply> {
        requireId(params.id, "conversation message");
        return apiConfig.httpClient.post<ConversationReply>(
          `${conversationPath(params.tenant_id, params.conversation_id)}/sms`,
          {
            id: params.id,
            newest_message_sequence: params.newest_message_sequence,
            text: params.text,
            resolve: params.resolve ?? false,
          },
          options,
        );
      },

      snooze(params: SnoozeConversationParams, options?: RequestOptions): Promise<Conversation> {
        return apiConfig.httpClient.post<Conversation>(
          `${conversationPath(params.tenant_id, params.conversation_id)}/snooze`,
          { until: params.until },
          options,
        );
      },

      sendIdentityPhoneMessage(params: SendIdentityPhoneMessageParams, options?: RequestOptions): Promise<ConversationReply> {
        requireId(params.id, "conversation message");
        return apiConfig.httpClient.post<ConversationReply>(
          `${tenantRecordPath(params.tenant_id, "identities", params.identity_id)}/sms`,
          { id: params.id, inbox_id: params.inbox_id, text: params.text, resolve: params.resolve ?? false },
          options,
        );
      },

      reopen(params: ReopenConversationParams, options?: RequestOptions): Promise<Conversation> {
        return apiConfig.httpClient.post<Conversation>(
          `${conversationPath(params.tenant_id, params.conversation_id)}/reopen`,
          { newest_message_sequence: params.newest_message_sequence },
          options,
        );
      },

      resolve(params: ResolveConversationParams, options?: RequestOptions): Promise<Conversation> {
        return apiConfig.httpClient.post<Conversation>(
          `${conversationPath(params.tenant_id, params.conversation_id)}/resolve`,
          { newest_message_sequence: params.newest_message_sequence },
          options,
        );
      },

      markRead(params: MarkConversationReadParams, options?: RequestOptions): Promise<Conversation> {
        return apiConfig.httpClient.post<Conversation>(
          `${conversationPath(params.tenant_id, params.conversation_id)}/read`,
          { sequence: params.sequence },
          options,
        );
      },

      markUnread(params: MarkConversationReadParams, options?: RequestOptions): Promise<Conversation> {
        return apiConfig.httpClient.post<Conversation>(
          `${conversationPath(params.tenant_id, params.conversation_id)}/unread`,
          { sequence: params.sequence },
          options,
        );
      },

      assign(params: AssignConversationParams, options?: RequestOptions): Promise<Conversation> {
        const { tenant_id, conversation_id, ...body } = params;
        return apiConfig.httpClient.post<Conversation>(`${conversationPath(tenant_id, conversation_id)}/assign`, body, options);
      },

      addParticipant(params: AddConversationParticipantParams, options?: RequestOptions): Promise<Conversation> {
        return apiConfig.httpClient.post<Conversation>(
          `${conversationPath(params.tenant_id, params.conversation_id)}/participants`,
          { participant: params.participant },
          options,
        );
      },

      removeParticipant(params: RemoveConversationParticipantParams, options?: RequestOptions): Promise<Conversation> {
        return apiConfig.httpClient.delete<Conversation>(
          `${conversationPath(params.tenant_id, params.conversation_id)}/participants/${segment(params.participant_id)}`,
          options,
        );
      },

      handBackToAgent(params: HandBackToAgentParams, options?: RequestOptions): Promise<Conversation> {
        return apiConfig.httpClient.post<Conversation>(
          `${conversationPath(params.tenant_id, params.conversation_id)}/hand-back`,
          { agent_id: params.agent_id },
          options,
        );
      },
    },

    call: {
      find(params: FindCallsParams, options?: RequestOptions): Promise<PaginatedResponse<CallListItem>> {
        return apiConfig.httpClient.get<PaginatedResponse<CallListItem>>(tenantPath(params.tenant_id, "calls"), {
          ...options,
          params: {
            outcomes: params.outcomes,
            waiting_callback: params.waiting_callback,
            provider_id: params.provider_id,
            query: params.query,
            limit: params.limit,
            cursor: params.cursor,
          },
        });
      },

      get(params: GetCallParams, options?: RequestOptions): Promise<ConversationMessage> {
        return apiConfig.httpClient.get<ConversationMessage>(
          `${conversationPath(params.tenant_id, params.conversation_id)}/messages/${segment(params.message_id)}/call`,
          options,
        );
      },

      getRecordingLink(params: GetCallParams, options?: RequestOptions): Promise<CallRecordingLink> {
        return apiConfig.httpClient.get<CallRecordingLink>(
          `${conversationPath(params.tenant_id, params.conversation_id)}/messages/${segment(params.message_id)}/recording`,
          options,
        );
      },
    },

    twilioPost: {
      find(
        params: FindCallPostsParams,
        options?: RequestOptions,
      ): Promise<PaginatedResponse<TwilioCallProviderEvent | TwilioSmsProviderEvent | TwilioSmsReceivedProviderEvent>> {
        return apiConfig.httpClient.get<PaginatedResponse<TwilioCallProviderEvent | TwilioSmsProviderEvent | TwilioSmsReceivedProviderEvent>>(
          tenantPath(params.tenant_id, "provider-events/twilio"),
          { ...options, params: callPostsQuery(params) },
        );
      },

      resolve(params: ResolveCallPostParams, options?: RequestOptions): Promise<TwilioCallProviderEvent | TwilioSmsProviderEvent> {
        return apiConfig.httpClient.post<TwilioCallProviderEvent | TwilioSmsProviderEvent>(
          `${tenantRecordPath(params.tenant_id, "provider-events/twilio", params.id)}/resolve`,
          callPostResolution(params),
          options,
        );
      },
    },

    elevenLabsPost: {
      find(params: FindCallPostsParams, options?: RequestOptions): Promise<PaginatedResponse<ElevenLabsCallProviderEvent>> {
        return apiConfig.httpClient.get<PaginatedResponse<ElevenLabsCallProviderEvent>>(
          tenantPath(params.tenant_id, "provider-events/elevenlabs"),
          { ...options, params: callPostsQuery(params) },
        );
      },

      resolve(params: ResolveCallPostParams, options?: RequestOptions): Promise<ElevenLabsCallProviderEvent> {
        return apiConfig.httpClient.post<ElevenLabsCallProviderEvent>(
          `${tenantRecordPath(params.tenant_id, "provider-events/elevenlabs", params.id)}/resolve`,
          callPostResolution(params),
          options,
        );
      },
    },

    viberPost: {
      find(params: FindPhonePostsParams, options?: RequestOptions): Promise<PaginatedResponse<ViberProviderEvent>> {
        return apiConfig.httpClient.get<PaginatedResponse<ViberProviderEvent>>(
          tenantPath(params.tenant_id, "provider-events/viber"),
          { ...options, params: phonePostsQuery(params) },
        );
      },

      resolve(params: ResolveCallPostParams, options?: RequestOptions): Promise<ViberProviderEvent> {
        return apiConfig.httpClient.post<ViberProviderEvent>(
          `${tenantRecordPath(params.tenant_id, "provider-events/viber", params.id)}/resolve`,
          callPostResolution(params),
          options,
        );
      },
    },

    whatsAppPost: {
      find(
        params: FindPhonePostsParams,
        options?: RequestOptions,
      ): Promise<PaginatedResponse<WhatsAppProviderEvent | WhatsAppReceivedProviderEvent>> {
        return apiConfig.httpClient.get<PaginatedResponse<WhatsAppProviderEvent | WhatsAppReceivedProviderEvent>>(
          tenantPath(params.tenant_id, "provider-events/whatsapp"),
          { ...options, params: phonePostsQuery(params) },
        );
      },

      resolve(params: ResolveCallPostParams, options?: RequestOptions): Promise<WhatsAppProviderEvent> {
        return apiConfig.httpClient.post<WhatsAppProviderEvent>(
          `${tenantRecordPath(params.tenant_id, "provider-events/whatsapp", params.id)}/resolve`,
          callPostResolution(params),
          options,
        );
      },
    },

    instagramPost: {
      find(
        params: FindPhonePostsParams,
        options?: RequestOptions,
      ): Promise<PaginatedResponse<InstagramProviderEvent>> {
        return apiConfig.httpClient.get<PaginatedResponse<InstagramProviderEvent>>(
          tenantPath(params.tenant_id, "provider-events/instagram"),
          { ...options, params: phonePostsQuery(params) },
        );
      },

      resolve(params: ResolveCallPostParams, options?: RequestOptions): Promise<InstagramProviderEvent> {
        return apiConfig.httpClient.post<InstagramProviderEvent>(
          `${tenantRecordPath(params.tenant_id, "provider-events/instagram", params.id)}/resolve`,
          callPostResolution(params),
          options,
        );
      },
    },
  };
}

function phonePostsQuery(params: FindPhonePostsParams) {
  return {
    provider_id: requireId(params.provider_id, "provider"),
    status: params.status,
    limit: params.limit,
    cursor: params.cursor,
  };
}

function callPostsQuery(params: FindCallPostsParams) {
  return {
    provider_id: requireId(params.provider_id, "provider"),
    status: params.status,
    limit: params.limit,
    cursor: params.cursor,
  };
}

function callPostResolution(params: ResolveCallPostParams) {
  return {
    expected_updated_at: params.expected_updated_at,
    resolution: params.resolution,
    ...(params.reason !== undefined && params.reason !== null ? { reason: params.reason } : {}),
  };
}
