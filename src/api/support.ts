import type { ApiConfig, ClientFlowContext } from "../services/clientTypes";
import { sessionChanged } from "../services/requestAuthority";
import { arkyRefusal, callerHeaders } from "../services/createHttpClient";
import { runDurableCreate } from "../services/durableCreate";
import { ArkyApiError, ArkyNetworkError } from "../types/apiError";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  AddConversationParticipantParams,
  Agent,
  AgentStreamDoneData,
  AgentStreamEvent,
  AgentTool,
  AgentToolConfig,
  AgentToolContext,
  AssignConversationParams,
  BlockedCallCleanup,
  CallListItem,
  CallRecordingLink,
  ChangeConversationChatVisibilityParams,
  ClientAgentProposalParams,
  ClientConversation,
  ClientConversationMessage,
  ClientConversationReply,
  ClientFindConversationsParams,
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
  FindBlockedCallCleanupParams,
  FindCallsParams,
  FindConversationMessagesParams,
  FindConversationsParams,
  FindInboxesParams,
  FindPendingPhoneParams,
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
  PendingPhone,
  RemoveConversationParticipantParams,
  ReopenConversationParams,
  ReplyConversationParams,
  ResolveConversationParams,
  RetryCallCleanupParams,
  RetryIncomingPhoneParams,
  SelectConversationReplyEmailParams,
  SendConversationMessageParams,
  SendConversationSmsParams,
  SendIdentityPhoneMessageParams,
  SnoozeConversationParams,
  StartChatConversationParams,
  StartConversationParams,
  StartEmailConversationParams,
  StartWebRtcCallParams,
  StreamConversationMessageParams,
  UpdateAgentParams,
  UpdateConversationDetailsParams,
  UpdateInboxParams,
  WebRtcCall,
} from "../types/support";
import { requireId } from "../utils/ids";
import { checkKeys, checkFlatQuery } from "../utils/indexQuery";
import { isValidKey } from "../utils/keyValidation";
import { isRecord } from "../utils/record";
import { segment, tenantPath, tenantRecordPath } from "./paths";

function checkAgentRecordTools(tools: CreateAgentParams["tools"]): void {
  if (!isRecord(tools)) throw new TypeError("Agent tools must be an object");
  for (const config of Object.values(tools)) {
    if (!isRecord(config) || !isRecord(config.type)) throw new TypeError("Agent tool config must carry a tool type");
    const tool = config.type;
    if (tool.type !== "read_records") continue;
    checkKeys(tool, ["type", "source"]);
    const source = tool.source;
    if (!isRecord(source) || (source.type !== "collections" && source.type !== "records")) {
      throw new TypeError("A record tool requires a valid source");
    }
    if (source.type === "records") {
      checkKeys(source, ["type", "record_ids"]);
      if (!Array.isArray(source.record_ids) || !source.record_ids.length || source.record_ids.length > 64) {
        throw new TypeError("A record tool requires 1 to 64 record_ids");
      }
      const seen = new Set<string>();
      for (const recordId of source.record_ids) {
        const id = requireId(recordId, "record");
        if (seen.has(id)) throw new TypeError("Duplicate record in a record tool");
        seen.add(id);
      }
      continue;
    }
    checkKeys(source, ["type", "collections"]);
    if (!Array.isArray(source.collections) || !source.collections.length || source.collections.length > 20) {
      throw new TypeError("A record tool requires 1 to 20 collections");
    }
    const seen = new Set<string>();
    for (const binding of source.collections) {
      checkKeys(binding, ["collection_id", "index", "mode"]);
      const id = requireId(binding.collection_id, "collection");
      if (seen.has(id)) throw new TypeError("Duplicate collection in a record tool");
      seen.add(id);
      if (typeof binding.index !== "string" || !isValidKey(binding.index)) {
        throw new TypeError("A record tool requires a valid search index key");
      }
      if (binding.mode !== "keyword" && binding.mode !== "semantic" && binding.mode !== "hybrid") {
        throw new TypeError("A record tool requires a search mode");
      }
    }
  }
}

function normalizeAgentTool(tool: AgentTool): AgentTool {
  switch (tool.type) {
    case "read_links": {
      const links = (tool.links ?? []).map((link) => ({
        url: link.url,
        instructions: link.instructions ?? "",
      }));
      const follow = tool.follow ?? (links.length > 0 ? { type: "none" } : { type: "all" });
      return { type: "read_links", links, follow, max_uses: tool.max_uses };
    }
    case "save_record":
      return {
        type: "save_record",
        collection_id: tool.collection_id,
        status: tool.status ?? "draft",
        fields: tool.fields ?? [],
        when: tool.when ?? "tool_call",
      };
    case "check_stock":
      return {
        type: "check_stock",
        tenant_location_ids: tool.tenant_location_ids ?? [],
      };
    default:
      return tool;
  }
}

function normalizeAgentToolContext(context: AgentToolContext | undefined): AgentToolContext {
  if (!context || context.type === "off") return { type: "off" };
  return { type: context.type, refresh: context.refresh ?? null };
}

function normalizeAgentTools(tools: CreateAgentParams["tools"]): Record<string, AgentToolConfig> {
  checkAgentRecordTools(tools);
  return Object.fromEntries(
    Object.entries(tools).map(([key, config]) => [
      key,
      {
        instructions: config.instructions ?? "",
        context: normalizeAgentToolContext(config.context),
        type: normalizeAgentTool(config.type),
      },
    ]),
  );
}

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

interface ConversationStreamConfig {
  apiUrl: string;
  authority: () => AbortSignal;
  bearerToken: () => string | null;
  actAs?: () => string | null;
  refreshAuth?: (failure: {
    hadAuthorization: boolean;
    authorizationToken: string | null;
    path: string;
    response: { status: number; data: unknown };
  }) => Promise<boolean>;
  onRefused?: (error: ArkyApiError) => void;
}

async function postConversationStream(
  apiConfig: ConversationStreamConfig,
  path: string,
  body: Record<string, unknown>,
  onEvent: ((event: AgentStreamEvent) => void) | undefined,
  options: RequestOptions | undefined,
  retry?: { body: string },
): Promise<AgentStreamDoneData> {
  const fullUrl = `${apiConfig.apiUrl}${path}`;
  const lifetime = apiConfig.authority();
  const assertCurrent = () => {
    if (lifetime !== apiConfig.authority()) throw sessionChanged();
  };
  const encoded = retry?.body ?? JSON.stringify(body);
  const headers: Record<string, string> = {
    ...callerHeaders(options?.headers),
    Accept: "text/event-stream",
    "Content-Type": "application/json",
  };
  const token = apiConfig.bearerToken();
  let hadAuthorization = false;
  let authorizationToken: string | null = null;
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
    hadAuthorization = true;
    authorizationToken = token;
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
      body: encoded,
      signal: options?.signal ?? lifetime,
    });
  } catch (error) {
    assertCurrent();
    const aborted = options?.signal?.aborted || (error instanceof Error && error.name === "AbortError");
    throw new ArkyNetworkError(aborted ? "aborted" : "network", error instanceof Error ? error.message : "Network request failed", {
      method: "POST",
      url: fullUrl,
    });
  }

  assertCurrent();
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
    assertCurrent();
    if (res.status === 401 && !retry && !options?.signal?.aborted && apiConfig.refreshAuth) {
      const recovered = await apiConfig.refreshAuth({
        hadAuthorization,
        authorizationToken,
        path,
        response: { status: res.status, data },
      });
      if (recovered) {
        assertCurrent();
        return postConversationStream(apiConfig, path, body, onEvent, options, { body: encoded });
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
    assertCurrent();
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
    assertCurrent();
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

export interface SupportFlowDeps {
  baseUrl: string;
  authority: () => AbortSignal;
  bearerToken: () => string | null;
  prepareSession: (spaceId: string) => Promise<void>;
  flows: ClientFlowContext;
}

export function createSupportApi(apiConfig: ApiConfig, visitorDeps?: SupportFlowDeps) {
  const { httpClient } = apiConfig;
  const basePath = (tenantId: string) => tenantPath(tenantId, "conversations");
  const conversationPath = (tenantId: string, id: string) => tenantRecordPath(tenantId, "conversations", id);
  const proposalPath = (tenantId: string, conversationId: string, messageId: string, proposalId: string) =>
    `${conversationPath(tenantId, conversationId)}/messages/${segment(messageId)}/proposals/${segment(proposalId)}`;

  function getConversation(
    params: ClientGetConversationParams,
    options?: RequestOptions,
  ): Promise<ClientConversation>;
  function getConversation(params: GetConversationParams, options?: RequestOptions): Promise<Conversation>;
  function getConversation(
    params: GetConversationParams | ClientGetConversationParams,
    options?: RequestOptions,
  ): Promise<Conversation | ClientConversation> {
    const conversationId = "conversation_id" in params ? params.conversation_id : params.id;
    return apiConfig.httpClient.get<Conversation | ClientConversation>(
      conversationPath(params.space_id, conversationId),
      options,
    );
  }

  return {
    inbox: {
      find(params: FindInboxesParams, options?: RequestOptions): Promise<PaginatedResponse<Inbox>> {
        checkFlatQuery(params);
        const { space_id, ...body } = params;
        return apiConfig.httpClient.post<PaginatedResponse<Inbox>>(tenantPath(space_id, "inboxes/query"), body, options);
      },

      get(params: GetInboxParams, options?: RequestOptions): Promise<Inbox> {
        return apiConfig.httpClient.get<Inbox>(tenantRecordPath(params.space_id, "inboxes", params.id), options);
      },

      create(params: CreateInboxParams, options?: RequestOptions): Promise<Inbox> {
        requireId(params.id, "inbox");
        const { space_id, ...body } = params;
        return apiConfig.httpClient.post<Inbox>(tenantPath(space_id, "inboxes"), body, options);
      },

      update(params: UpdateInboxParams, options?: RequestOptions): Promise<Inbox> {
        const { space_id, id, ...body } = params;
        return apiConfig.httpClient.put<Inbox>(tenantRecordPath(space_id, "inboxes", id), body, options);
      },

      delete(params: DeleteInboxParams, options?: RequestOptions): Promise<{ deleted: boolean }> {
        return apiConfig.httpClient.delete<{ deleted: boolean }>(
          tenantRecordPath(params.space_id, "inboxes", params.id),
          { ...options, params: { expected_updated_at: params.expected_updated_at } },
        );
      },
    },

    agent: {
      find(params: FindAgentsParams, options?: RequestOptions): Promise<PaginatedResponse<Agent>> {
        checkFlatQuery(params);
        const { space_id, ...body } = params;
        return apiConfig.httpClient.post<PaginatedResponse<Agent>>(tenantPath(space_id, "agents/query"), body, options);
      },

      get(params: GetAgentParams, options?: RequestOptions): Promise<Agent> {
        return apiConfig.httpClient.get<Agent>(tenantRecordPath(params.space_id, "agents", params.id), options);
      },

      create(params: CreateAgentParams, options?: RequestOptions): Promise<Agent> {
        requireId(params.id, "agent");
        const tools = normalizeAgentTools(params.tools);
        const { space_id, ...body } = params;
        return apiConfig.httpClient.post<Agent>(tenantPath(space_id, "agents"), { ...body, tools }, options);
      },

      update(params: UpdateAgentParams, options?: RequestOptions): Promise<Agent> {
        const tools = normalizeAgentTools(params.tools);
        const { space_id, id, ...body } = params;
        return apiConfig.httpClient.put<Agent>(tenantRecordPath(space_id, "agents", id), { ...body, tools }, options);
      },

      delete(params: DeleteAgentParams, options?: RequestOptions): Promise<{ deleted: boolean }> {
        return apiConfig.httpClient.delete<{ deleted: boolean }>(
          tenantRecordPath(params.space_id, "agents", params.id),
          { ...options, params: { expected_updated_at: params.expected_updated_at } },
        );
      },
    },

    conversation: {
      find(params: FindConversationsParams, options?: RequestOptions): Promise<PaginatedResponse<Conversation>> {
        checkFlatQuery(params);
        const { space_id, ...body } = params;
        return apiConfig.httpClient.post<PaginatedResponse<Conversation>>(
          tenantPath(space_id, "conversations/query"),
          body,
          options,
        );
      },

      findClient(params: ClientFindConversationsParams, options?: RequestOptions): Promise<PaginatedResponse<ClientConversation>> {
        checkFlatQuery(params);
        const { space_id, ...body } = params;
        return httpClient.post<PaginatedResponse<ClientConversation>>(
          tenantPath(space_id, "conversations/query"),
          body,
          options,
        );
      },

      async start(params: StartConversationParams, options?: RequestOptions): Promise<ClientConversationReply> {
        if (typeof params.inbox_key !== "string" || !isValidKey(params.inbox_key)) {
          throw new TypeError("A chat starts at an inbox: pass its inbox_key, an exact key");
        }
        const subject = params.subject ?? "";
        const send = (id: string) =>
          httpClient.post<ClientConversationReply>(
            basePath(params.space_id),
            { id, language: params.language, inbox_key: params.inbox_key, subject },
            options,
          );
        if (visitorDeps) await visitorDeps.prepareSession(params.space_id);
        if (params.id !== undefined) {
          requireId(params.id, "conversation");
          return send(params.id);
        }
        if (!visitorDeps) {
          throw new TypeError("Starting a conversation requires an explicit id");
        }
        return runDurableCreate({
          key: visitorDeps.flows.pendingKey("conversation", `${params.space_id}:${params.inbox_key}`),
          label: "support conversation",
          input: { space_id: params.space_id, language: params.language, inbox_key: params.inbox_key, subject },
          appId: () => visitorDeps.flows.appId("conversation"),
          send,
          confirms: (reply, id) => reply.conversation.id === id,
        });
      },

      startEmail(params: StartEmailConversationParams, options?: RequestOptions): Promise<ConversationReply> {
        requireId(params.id, "conversation");
        requireId(params.message_id, "conversation message");
        const { space_id, ...body } = params;
        return apiConfig.httpClient.post<ConversationReply>(tenantPath(space_id, "conversations"), body, options);
      },

      get: getConversation,

      findMessages(
        params: FindConversationMessagesParams,
        options?: RequestOptions,
      ): Promise<PaginatedResponse<ConversationMessage>> {
        const { space_id, conversation_id, ...query } = params;
        return apiConfig.httpClient.get<PaginatedResponse<ConversationMessage>>(
          `${conversationPath(space_id, conversation_id)}/messages`,
          { ...options, params: query },
        );
      },

      findClientMessages(
        params: FindConversationMessagesParams,
        options?: RequestOptions,
      ): Promise<PaginatedResponse<ClientConversationMessage>> {
        const { space_id, conversation_id, ...query } = params;
        return apiConfig.httpClient.get<PaginatedResponse<ClientConversationMessage>>(
          `${conversationPath(space_id, conversation_id)}/messages`,
          { ...options, params: query },
        );
      },

      getMessage(params: GetConversationMessageParams, options?: RequestOptions): Promise<ConversationMessage> {
        return apiConfig.httpClient.get<ConversationMessage>(
          `${conversationPath(params.space_id, params.conversation_id)}/messages/${segment(params.message_id)}`,
          options,
        );
      },

      getMessageMediaLink(
        params: GetConversationMediaLinkParams,
        options?: RequestOptions,
      ): Promise<ConversationMediaLink> {
        return apiConfig.httpClient.get<ConversationMediaLink>(
          `${conversationPath(params.space_id, params.conversation_id)}/messages/${segment(params.message_id)}/media/${segment(requireId(params.media_id, "media"))}`,
          options,
        );
      },

      startChat(params: StartChatConversationParams, options?: RequestOptions): Promise<ConversationReply> {
        requireId(params.id, "conversation");
        requireId(params.message_id, "conversation message");
        const { space_id, files, ...body } = params;
        return apiConfig.httpClient.post<ConversationReply>(
          tenantPath(space_id, "conversations/chats"),
          messageWithFiles("chat", body, files),
          options,
        );
      },

      reply(params: ReplyConversationParams, options?: RequestOptions): Promise<ConversationReply> {
        requireId(params.id, "conversation message");
        const { space_id, conversation_id, files, ...body } = params;
        return apiConfig.httpClient.post<ConversationReply>(
          `${conversationPath(space_id, conversation_id)}/messages`,
          messageWithFiles("reply", body, files),
          options,
        );
      },

      async sendMessage(params: SendConversationMessageParams, options?: RequestOptions): Promise<ClientConversationReply> {
        const send = (id: string) =>
          httpClient.post<ClientConversationReply>(
            `${conversationPath(params.space_id, params.conversation_id)}/messages`,
            {
              id,
              input: params.input,
              ...(params.media_ids !== undefined ? { media_ids: params.media_ids } : {}),
              ...(params.prompt_message_id !== undefined ? { prompt_message_id: params.prompt_message_id } : {}),
            },
            options,
          );
        if (visitorDeps) await visitorDeps.prepareSession(params.space_id);
        if (params.id !== undefined) {
          requireId(params.id, "conversation message");
          return send(params.id);
        }
        if (!visitorDeps) {
          throw new TypeError("Sending a message requires an explicit id");
        }
        return runDurableCreate({
          key: visitorDeps.flows.pendingKey("conversation-message", `${params.space_id}:${params.conversation_id}`),
          label: "support message",
          input: {
            space_id: params.space_id,
            conversation_id: params.conversation_id,
            input: params.input,
            media_ids: params.media_ids ?? null,
            prompt_message_id: params.prompt_message_id ?? null,
          },
          appId: () => visitorDeps.flows.appId("conversation message"),
          send,
          confirms: (reply, id) =>
            reply.conversation.id === params.conversation_id && reply.messages.some((message) => message.id === id),
        });
      },

      async streamMessage(params: StreamConversationMessageParams, options?: RequestOptions): Promise<AgentStreamDoneData> {
        if (!visitorDeps) {
          throw new TypeError("Streaming a message requires visitor session configuration");
        }
        if (params.id !== undefined) {
          requireId(params.id, "conversation message");
        }
        await visitorDeps.prepareSession(params.space_id);
        const id = params.id ?? visitorDeps.flows.appId("conversation message");
        return postConversationStream(
          {
            apiUrl: visitorDeps.baseUrl,
            authority: visitorDeps.authority,
            bearerToken: visitorDeps.bearerToken,
          },
          `${conversationPath(params.space_id, params.conversation_id)}/messages/stream`,
          {
            id,
            text: params.text,
          },
          params.onEvent,
          options,
        );
      },

      async confirmProposal(
        params: ClientAgentProposalParams,
        options?: RequestOptions,
      ): Promise<ClientConversationMessage> {
        if (visitorDeps) await visitorDeps.prepareSession(params.space_id);
        return httpClient.post<ClientConversationMessage>(
          `${proposalPath(params.space_id, params.conversation_id, params.message_id, params.proposal_id)}/confirm`,
          undefined,
          options,
        );
      },

      async declineProposal(
        params: ClientAgentProposalParams,
        options?: RequestOptions,
      ): Promise<ClientConversationMessage> {
        if (visitorDeps) await visitorDeps.prepareSession(params.space_id);
        return httpClient.post<ClientConversationMessage>(
          `${proposalPath(params.space_id, params.conversation_id, params.message_id, params.proposal_id)}/decline`,
          undefined,
          options,
        );
      },

      changeChatVisibility(
        params: ChangeConversationChatVisibilityParams,
        options?: RequestOptions,
      ): Promise<ConversationMessage> {
        if (typeof params.visible_in_chat !== "boolean") throw new TypeError("Chat visibility needs an explicit choice");
        return apiConfig.httpClient.post<ConversationMessage>(
          `${conversationPath(params.space_id, params.conversation_id)}/messages/${segment(params.message_id)}/chat-visibility`,
          { expected_updated_at: params.expected_updated_at, visible_in_chat: params.visible_in_chat },
          options,
        );
      },

      selectReplyEmail(params: SelectConversationReplyEmailParams, options?: RequestOptions): Promise<Conversation> {
        return apiConfig.httpClient.post<Conversation>(
          `${conversationPath(params.space_id, params.conversation_id)}/reply-email`,
          { expected_message_rule_id: params.expected_message_rule_id, message_rule_id: params.message_rule_id },
          options,
        );
      },

      updateDetails(params: UpdateConversationDetailsParams, options?: RequestOptions): Promise<Conversation> {
        const { space_id, conversation_id, ...body } = params;
        return apiConfig.httpClient.put<Conversation>(
          conversationPath(space_id, conversation_id),
          body,
          options,
        );
      },

      sendSms(params: SendConversationSmsParams, options?: RequestOptions): Promise<ConversationReply> {
        requireId(params.id, "conversation message");
        return apiConfig.httpClient.post<ConversationReply>(
          `${conversationPath(params.space_id, params.conversation_id)}/sms`,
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
          `${conversationPath(params.space_id, params.conversation_id)}/snooze`,
          { until: params.until },
          options,
        );
      },

      sendIdentityPhoneMessage(params: SendIdentityPhoneMessageParams, options?: RequestOptions): Promise<ConversationReply> {
        requireId(params.id, "conversation message");
        return apiConfig.httpClient.post<ConversationReply>(
          `${tenantRecordPath(params.space_id, "identities", params.identity_id)}/sms`,
          { id: params.id, inbox_id: params.inbox_id, text: params.text, resolve: params.resolve ?? false },
          options,
        );
      },

      reopen(params: ReopenConversationParams, options?: RequestOptions): Promise<Conversation> {
        return apiConfig.httpClient.post<Conversation>(
          `${conversationPath(params.space_id, params.conversation_id)}/reopen`,
          { newest_message_sequence: params.newest_message_sequence },
          options,
        );
      },

      resolve(params: ResolveConversationParams, options?: RequestOptions): Promise<Conversation> {
        return apiConfig.httpClient.post<Conversation>(
          `${conversationPath(params.space_id, params.conversation_id)}/resolve`,
          { newest_message_sequence: params.newest_message_sequence },
          options,
        );
      },

      markRead(params: MarkConversationReadParams | MarkClientConversationReadParams, options?: RequestOptions): Promise<Conversation> {
        return apiConfig.httpClient.post<Conversation>(
          `${conversationPath(params.space_id, params.conversation_id)}/read`,
          { sequence: params.sequence },
          options,
        );
      },

      markUnread(params: MarkConversationReadParams, options?: RequestOptions): Promise<Conversation> {
        return apiConfig.httpClient.post<Conversation>(
          `${conversationPath(params.space_id, params.conversation_id)}/unread`,
          { sequence: params.sequence },
          options,
        );
      },

      assign(params: AssignConversationParams, options?: RequestOptions): Promise<Conversation> {
        const { space_id, conversation_id, ...body } = params;
        return apiConfig.httpClient.post<Conversation>(`${conversationPath(space_id, conversation_id)}/assign`, body, options);
      },

      addParticipant(params: AddConversationParticipantParams, options?: RequestOptions): Promise<Conversation> {
        return apiConfig.httpClient.post<Conversation>(
          `${conversationPath(params.space_id, params.conversation_id)}/participants`,
          { participant: params.participant },
          options,
        );
      },

      removeParticipant(params: RemoveConversationParticipantParams, options?: RequestOptions): Promise<Conversation> {
        return apiConfig.httpClient.delete<Conversation>(
          `${conversationPath(params.space_id, params.conversation_id)}/participants/${segment(params.participant_id)}`,
          options,
        );
      },

      handBackToAgent(params: HandBackToAgentParams, options?: RequestOptions): Promise<Conversation> {
        return apiConfig.httpClient.post<Conversation>(
          `${conversationPath(params.space_id, params.conversation_id)}/hand-back`,
          { agent_id: params.agent_id },
          options,
        );
      },
    },

    incomingPhone: {
      find(params: FindPendingPhoneParams, options?: RequestOptions): Promise<PaginatedResponse<PendingPhone>> {
        return apiConfig.httpClient.get<PaginatedResponse<PendingPhone>>(tenantPath(params.space_id, "incoming-phone"), {
          ...options,
          params: { cursor: params.cursor },
        });
      },

      retry(params: RetryIncomingPhoneParams, options?: RequestOptions): Promise<{ success: boolean }> {
        return apiConfig.httpClient.post<{ success: boolean }>(
          tenantPath(params.space_id, "incoming-phone/retry"),
          {
            job_id: params.job_id,
            provider_id: params.provider_id,
            expected_scheduled_at: params.expected_scheduled_at,
            ...(params.cursor != null ? { cursor: params.cursor } : {}),
          },
          options,
        );
      },
    },

    call: {
      find(params: FindCallsParams, options?: RequestOptions): Promise<PaginatedResponse<CallListItem>> {
        checkFlatQuery(params);
        const { space_id, ...body } = params;
        return apiConfig.httpClient.post<PaginatedResponse<CallListItem>>(
          tenantPath(space_id, "calls/query"),
          body,
          options,
        );
      },

      async startWebrtc(params: StartWebRtcCallParams, options?: RequestOptions): Promise<WebRtcCall> {
        if (typeof params.inbox_key !== "string" || !isValidKey(params.inbox_key)) {
          throw new TypeError("Starting a WebRTC call needs an inbox_key");
        }
        if (visitorDeps) await visitorDeps.prepareSession(params.space_id);
        return httpClient.post<WebRtcCall>(
          tenantPath(params.space_id, "calls/webrtc"),
          {
            inbox_key: params.inbox_key,
            ...(params.language !== undefined ? { language: params.language } : {}),
          },
          options,
        );
      },

      get(params: GetCallParams, options?: RequestOptions): Promise<ConversationMessage> {
        return apiConfig.httpClient.get<ConversationMessage>(
          `${conversationPath(params.space_id, params.conversation_id)}/messages/${segment(params.message_id)}/call`,
          options,
        );
      },

      getRecordingLink(params: GetCallParams, options?: RequestOptions): Promise<CallRecordingLink> {
        return apiConfig.httpClient.get<CallRecordingLink>(
          `${conversationPath(params.space_id, params.conversation_id)}/messages/${segment(params.message_id)}/recording`,
          options,
        );
      },

      blockedCleanup(params: FindBlockedCallCleanupParams, options?: RequestOptions): Promise<PaginatedResponse<BlockedCallCleanup>> {
        return apiConfig.httpClient.get<PaginatedResponse<BlockedCallCleanup>>(tenantPath(params.space_id, "calls/cleanup"), {
          ...options,
          params: { cursor: params.cursor },
        });
      },

      retryCleanup(params: RetryCallCleanupParams, options?: RequestOptions): Promise<{ retried: boolean }> {
        return apiConfig.httpClient.post<{ retried: boolean }>(
          tenantPath(params.space_id, "calls/cleanup/retry"),
          {
            job_id: params.job_id,
            expected_budget_started_at: params.expected_budget_started_at,
            ...(params.cursor != null ? { cursor: params.cursor } : {}),
          },
          options,
        );
      },
    },
  };
}
