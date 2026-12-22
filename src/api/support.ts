import type { ApiConfig, ClientWriteContext } from "../services/clientTypes";
import { sessionChanged } from "../services/requestAuthority";
import { runDurableCreate } from "../services/durableCreate";
import { ArkyApiError, ArkyNetworkError } from "../types/apiError";
import type { HttpClient } from "../types/httpClient";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  AddConversationParticipantParams,
  AgentStreamDoneData,
  AgentStreamEvent,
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
  InboxConversation,
  ConversationInvite,
  InboxConversationMediaLink,
  InboxConversationMessage,
  InboxConversationReply,
  CreateConversationInviteParams,
  CreateConversationInviteReply,
  CreateInboxParams,
  DeleteInboxParams,
  FindBlockedCallCleanupParams,
  FindCallsParams,
  FindConversationInvitesParams,
  FindConversationMessagesParams,
  FindConversationsParams,
  FindInboxesParams,
  FindPendingPhoneParams,
  GetCallParams,
  GetConversationMediaLinkParams,
  GetConversationMessageParams,
  GetConversationParams,
  GetInboxParams,
  HandBackConversationParams,
  Inbox,
  MarkClientConversationReadParams,
  MarkConversationReadParams,
  PendingPhone,
  RedeemConversationInviteParams,
  RedeemConversationInviteReply,
  RemoveConversationParticipantParams,
  ReopenConversationParams,
  ReplyConversationParams,
  ResolveConversationParams,
  RetryCallCleanupParams,
  RetryIncomingPhoneParams,
  RevokeConversationInviteParams,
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
  UpdateConversationDetailsParams,
  UpdateInboxParams,
  WebRtcCall,
} from "../types/support";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { isValidKey } from "../utils/keyValidation";
import { isRecord } from "../utils/record";
import { segment, spacePath, spaceRecordPath } from "./paths";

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

async function streamConversationMessage(
  httpClient: HttpClient,
  baseUrl: string,
  path: string,
  body: Record<string, unknown>,
  onEvent: ((event: AgentStreamEvent) => void) | undefined,
  options: RequestOptions | undefined,
  writeContext: ClientWriteContext | undefined,
): Promise<AgentStreamDoneData> {
  const fullUrl = `${baseUrl}${path}`;
  const lifetime = writeContext?.authority?.();
  const assertCurrent = () => {
    if (lifetime !== undefined && lifetime !== writeContext?.authority?.()) throw sessionChanged();
  };
  const res = await httpClient.postStream(path, body, options as unknown as Parameters<HttpClient["postStream"]>[2]);
  assertCurrent();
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
      writeContext?.onRefused?.(err);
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

export function createSupportApi(apiConfig: ApiConfig, writeContext?: ClientWriteContext) {
  const { httpClient } = apiConfig;
  const basePath = (spaceId: string) => spacePath(spaceId, "conversations");
  const conversationPath = (spaceId: string, id: string) => spaceRecordPath(spaceId, "conversations", id);
  const proposalPath = (spaceId: string, conversationId: string, messageId: string, proposalId: string) =>
    `${conversationPath(spaceId, conversationId)}/messages/${segment(messageId)}/proposals/${segment(proposalId)}`;

  function getConversation(
    params: ClientGetConversationParams,
    options?: RequestOptions,
  ): Promise<ClientConversation>;
  function getConversation(params: GetConversationParams, options?: RequestOptions): Promise<InboxConversation>;
  function getConversation(
    params: GetConversationParams | ClientGetConversationParams,
    options?: RequestOptions,
  ): Promise<InboxConversation | ClientConversation> {
    const conversationId = "conversation_id" in params ? params.conversation_id : params.id;
    return apiConfig.httpClient.get<InboxConversation | ClientConversation>(
      conversationPath(params.space_id, conversationId),
      options,
    );
  }

  function markConversationRead(
    params: { space_id: string; id: string; sequence: number },
    options?: RequestOptions,
  ): Promise<ClientConversation>;
  function markConversationRead(
    params: MarkConversationReadParams,
    options?: RequestOptions,
  ): Promise<InboxConversation>;
  function markConversationRead(
    params: MarkConversationReadParams | MarkClientConversationReadParams | { space_id: string; id: string; sequence: number },
    options?: RequestOptions,
  ): Promise<InboxConversation | ClientConversation> {
    const conversationId = "conversation_id" in params ? params.conversation_id : params.id;
    return apiConfig.httpClient.post<InboxConversation | ClientConversation>(
      `${conversationPath(params.space_id, conversationId)}/read`,
      { sequence: params.sequence },
      options,
    );
  }

  return {
    inbox: {
      find(params: FindInboxesParams, options?: RequestOptions): Promise<PaginatedResponse<Inbox>> {
        checkFlatQuery(params);
        const { space_id, ...body } = params;
        return apiConfig.httpClient.post<PaginatedResponse<Inbox>>(spacePath(space_id, "inboxes/query"), body, options);
      },

      get(params: GetInboxParams, options?: RequestOptions): Promise<Inbox> {
        return apiConfig.httpClient.get<Inbox>(spaceRecordPath(params.space_id, "inboxes", params.id), options);
      },

      create(params: CreateInboxParams, options?: RequestOptions): Promise<Inbox> {
        requireId(params.id, "inbox");
        const { space_id, ...body } = params;
        return apiConfig.httpClient.post<Inbox>(spacePath(space_id, "inboxes"), body, options);
      },

      update(params: UpdateInboxParams, options?: RequestOptions): Promise<Inbox> {
        const { space_id, id, ...body } = params;
        return apiConfig.httpClient.put<Inbox>(spaceRecordPath(space_id, "inboxes", id), body, options);
      },

      delete(params: DeleteInboxParams, options?: RequestOptions): Promise<{ deleted: boolean }> {
        return apiConfig.httpClient.delete<{ deleted: boolean }>(
          spaceRecordPath(params.space_id, "inboxes", params.id),
          { ...options, params: { expected_updated_at: params.expected_updated_at } },
        );
      },
    },

    conversation: {
      find(params: FindConversationsParams, options?: RequestOptions): Promise<PaginatedResponse<InboxConversation>> {
        checkFlatQuery(params);
        const { space_id, ...body } = params;
        return apiConfig.httpClient.post<PaginatedResponse<InboxConversation>>(
          spacePath(space_id, "conversations/query"),
          body,
          options,
        );
      },

      findClient(params: ClientFindConversationsParams, options?: RequestOptions): Promise<PaginatedResponse<ClientConversation>> {
        checkFlatQuery(params);
        const { space_id, ...body } = params;
        return httpClient.post<PaginatedResponse<ClientConversation>>(
          spacePath(space_id, "conversations/query"),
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
        await writeContext?.prepareSession?.(params.space_id);
        if (params.id !== undefined) {
          requireId(params.id, "conversation");
          return send(params.id);
        }
        const flows = writeContext?.flows;
        if (!flows) {
          throw new TypeError("Starting a conversation requires an explicit id");
        }
        return runDurableCreate({
          key: flows.pendingKey("conversation", `${params.space_id}:${params.inbox_key}`),
          label: "support conversation",
          input: { space_id: params.space_id, language: params.language, inbox_key: params.inbox_key, subject },
          appId: () => flows.appId("conversation"),
          send,
          confirms: (reply, id) => reply.conversation.id === id,
        });
      },

      startEmail(params: StartEmailConversationParams, options?: RequestOptions): Promise<InboxConversationReply> {
        requireId(params.id, "conversation");
        requireId(params.message_id, "conversation message");
        const { space_id, ...body } = params;
        return apiConfig.httpClient.post<InboxConversationReply>(spacePath(space_id, "conversations"), body, options);
      },

      get: getConversation,

      findMessages(
        params: FindConversationMessagesParams,
        options?: RequestOptions,
      ): Promise<PaginatedResponse<InboxConversationMessage>> {
        const { space_id, conversation_id, ...query } = params;
        return apiConfig.httpClient.get<PaginatedResponse<InboxConversationMessage>>(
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

      getMessage(params: GetConversationMessageParams, options?: RequestOptions): Promise<InboxConversationMessage> {
        return apiConfig.httpClient.get<InboxConversationMessage>(
          `${conversationPath(params.space_id, params.conversation_id)}/messages/${segment(params.message_id)}`,
          options,
        );
      },

      getMessageMediaLink(
        params: GetConversationMediaLinkParams,
        options?: RequestOptions,
      ): Promise<InboxConversationMediaLink> {
        return apiConfig.httpClient.get<InboxConversationMediaLink>(
          `${conversationPath(params.space_id, params.conversation_id)}/messages/${segment(params.message_id)}/media/${segment(requireId(params.media_id, "media"))}`,
          options,
        );
      },

      startChat(params: StartChatConversationParams, options?: RequestOptions): Promise<InboxConversationReply> {
        requireId(params.id, "conversation");
        requireId(params.message_id, "conversation message");
        const { space_id, files, ...body } = params;
        return apiConfig.httpClient.post<InboxConversationReply>(
          spacePath(space_id, "conversations/chats"),
          messageWithFiles("chat", body, files),
          options,
        );
      },

      reply(params: ReplyConversationParams, options?: RequestOptions): Promise<InboxConversationReply> {
        requireId(params.id, "conversation message");
        const { space_id, conversation_id, files, ...body } = params;
        return apiConfig.httpClient.post<InboxConversationReply>(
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
        await writeContext?.prepareSession?.(params.space_id);
        if (params.id !== undefined) {
          requireId(params.id, "conversation message");
          return send(params.id);
        }
        const flows = writeContext?.flows;
        if (!flows) {
          throw new TypeError("Sending a message requires an explicit id");
        }
        return runDurableCreate({
          key: flows.pendingKey("conversation-message", `${params.space_id}:${params.conversation_id}`),
          label: "support message",
          input: {
            space_id: params.space_id,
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
        await writeContext?.prepareSession?.(params.space_id);
        let id: string;
        if (params.id !== undefined) {
          id = requireId(params.id, "conversation message");
        } else if (writeContext?.flows) {
          id = writeContext.flows.appId("conversation message");
        } else {
          throw new TypeError("Streaming a message requires an explicit id");
        }
        return streamConversationMessage(
          httpClient,
          apiConfig.baseUrl,
          `${conversationPath(params.space_id, params.conversation_id)}/messages/stream`,
          {
            id,
            text: params.text,
          },
          params.onEvent,
          options,
          writeContext,
        );
      },

      async confirmProposal(
        params: ClientAgentProposalParams,
        options?: RequestOptions,
      ): Promise<ClientConversationMessage> {
        await writeContext?.prepareSession?.(params.space_id);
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
        await writeContext?.prepareSession?.(params.space_id);
        return httpClient.post<ClientConversationMessage>(
          `${proposalPath(params.space_id, params.conversation_id, params.message_id, params.proposal_id)}/decline`,
          undefined,
          options,
        );
      },

      changeChatVisibility(
        params: ChangeConversationChatVisibilityParams,
        options?: RequestOptions,
      ): Promise<InboxConversationMessage> {
        if (typeof params.visible_in_chat !== "boolean") throw new TypeError("Chat visibility needs an explicit choice");
        return apiConfig.httpClient.post<InboxConversationMessage>(
          `${conversationPath(params.space_id, params.conversation_id)}/messages/${segment(params.message_id)}/chat-visibility`,
          { expected_updated_at: params.expected_updated_at, visible_in_chat: params.visible_in_chat },
          options,
        );
      },

      selectReplyEmail(params: SelectConversationReplyEmailParams, options?: RequestOptions): Promise<InboxConversation> {
        return apiConfig.httpClient.post<InboxConversation>(
          `${conversationPath(params.space_id, params.conversation_id)}/reply-email`,
          { expected_message_rule_id: params.expected_message_rule_id, message_rule_id: params.message_rule_id },
          options,
        );
      },

      updateDetails(params: UpdateConversationDetailsParams, options?: RequestOptions): Promise<InboxConversation> {
        const { space_id, conversation_id, ...body } = params;
        return apiConfig.httpClient.put<InboxConversation>(
          conversationPath(space_id, conversation_id),
          body,
          options,
        );
      },

      sendSms(params: SendConversationSmsParams, options?: RequestOptions): Promise<InboxConversationReply> {
        requireId(params.id, "conversation message");
        return apiConfig.httpClient.post<InboxConversationReply>(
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

      snooze(params: SnoozeConversationParams, options?: RequestOptions): Promise<InboxConversation> {
        return apiConfig.httpClient.post<InboxConversation>(
          `${conversationPath(params.space_id, params.conversation_id)}/snooze`,
          { until: params.until },
          options,
        );
      },

      sendIdentityPhoneMessage(params: SendIdentityPhoneMessageParams, options?: RequestOptions): Promise<InboxConversationReply> {
        requireId(params.id, "conversation message");
        return apiConfig.httpClient.post<InboxConversationReply>(
          `${spaceRecordPath(params.space_id, "identities", params.identity_id)}/sms`,
          { id: params.id, inbox_id: params.inbox_id, text: params.text, resolve: params.resolve ?? false },
          options,
        );
      },

      reopen(params: ReopenConversationParams, options?: RequestOptions): Promise<InboxConversation> {
        return apiConfig.httpClient.post<InboxConversation>(
          `${conversationPath(params.space_id, params.conversation_id)}/reopen`,
          { newest_message_sequence: params.newest_message_sequence },
          options,
        );
      },

      resolve(params: ResolveConversationParams, options?: RequestOptions): Promise<InboxConversation> {
        return apiConfig.httpClient.post<InboxConversation>(
          `${conversationPath(params.space_id, params.conversation_id)}/resolve`,
          { newest_message_sequence: params.newest_message_sequence },
          options,
        );
      },

      markRead: markConversationRead,

      markUnread(params: MarkConversationReadParams, options?: RequestOptions): Promise<InboxConversation> {
        return apiConfig.httpClient.post<InboxConversation>(
          `${conversationPath(params.space_id, params.conversation_id)}/unread`,
          { sequence: params.sequence },
          options,
        );
      },

      assign(params: AssignConversationParams, options?: RequestOptions): Promise<InboxConversation> {
        const { space_id, conversation_id, ...body } = params;
        return apiConfig.httpClient.post<InboxConversation>(`${conversationPath(space_id, conversation_id)}/assign`, body, options);
      },

      addParticipant(params: AddConversationParticipantParams, options?: RequestOptions): Promise<InboxConversation> {
        return apiConfig.httpClient.post<InboxConversation>(
          `${conversationPath(params.space_id, params.conversation_id)}/participants`,
          { participant: params.participant },
          options,
        );
      },

      removeParticipant(params: RemoveConversationParticipantParams, options?: RequestOptions): Promise<InboxConversation> {
        return apiConfig.httpClient.delete<InboxConversation>(
          `${conversationPath(params.space_id, params.conversation_id)}/participants/${segment(params.participant_id)}`,
          options,
        );
      },

      handBack(params: HandBackConversationParams, options?: RequestOptions): Promise<InboxConversation> {
        return apiConfig.httpClient.post<InboxConversation>(
          `${conversationPath(params.space_id, params.conversation_id)}/hand-back`,
          { step_id: params.step_id },
          options,
        );
      },

      createInvite(
        params: CreateConversationInviteParams,
        options?: RequestOptions,
      ): Promise<CreateConversationInviteReply> {
        requireId(params.id, "conversation invite");
        const { space_id, conversation_id, ...body } = params;
        return apiConfig.httpClient.post<CreateConversationInviteReply>(
          `${conversationPath(space_id, conversation_id)}/invites`,
          body,
          options,
        );
      },

      findInvites(
        params: FindConversationInvitesParams,
        options?: RequestOptions,
      ): Promise<PaginatedResponse<ConversationInvite>> {
        return apiConfig.httpClient.get<PaginatedResponse<ConversationInvite>>(
          `${conversationPath(params.space_id, params.conversation_id)}/invites`,
          { ...options, params: { cursor: params.cursor } },
        );
      },

      revokeInvite(
        params: RevokeConversationInviteParams,
        options?: RequestOptions,
      ): Promise<ConversationInvite> {
        return apiConfig.httpClient.delete<ConversationInvite>(
          `${conversationPath(params.space_id, params.conversation_id)}/invites/${segment(params.invite_id)}`,
          { ...options, params: { expected_updated_at: params.expected_updated_at } },
        );
      },

      async redeemInvite(
        params: RedeemConversationInviteParams,
        options?: RequestOptions,
      ): Promise<RedeemConversationInviteReply> {
        await writeContext?.prepareSession?.(params.space_id);
        return httpClient.post<RedeemConversationInviteReply>(
          spacePath(params.space_id, "conversations/invites/redeem"),
          {
            token: params.token,
            ...(params.pin !== undefined ? { pin: params.pin } : {}),
            ...(params.identity_scope !== undefined ? { identity_scope: params.identity_scope } : {}),
          },
          options,
        );
      },
    },

    incomingPhone: {
      find(params: FindPendingPhoneParams, options?: RequestOptions): Promise<PaginatedResponse<PendingPhone>> {
        return apiConfig.httpClient.get<PaginatedResponse<PendingPhone>>(spacePath(params.space_id, "incoming-phone"), {
          ...options,
          params: { cursor: params.cursor },
        });
      },

      retry(params: RetryIncomingPhoneParams, options?: RequestOptions): Promise<{ success: boolean }> {
        return apiConfig.httpClient.post<{ success: boolean }>(
          spacePath(params.space_id, "incoming-phone/retry"),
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
          spacePath(space_id, "calls/query"),
          body,
          options,
        );
      },

      async startWebrtc(params: StartWebRtcCallParams, options?: RequestOptions): Promise<WebRtcCall> {
        if (typeof params.inbox_key !== "string" || !isValidKey(params.inbox_key)) {
          throw new TypeError("Starting a WebRTC call needs an inbox_key");
        }
        await writeContext?.prepareSession?.(params.space_id);
        return httpClient.post<WebRtcCall>(
          spacePath(params.space_id, "calls/webrtc"),
          {
            inbox_key: params.inbox_key,
            ...(params.language !== undefined ? { language: params.language } : {}),
          },
          options,
        );
      },

      get(params: GetCallParams, options?: RequestOptions): Promise<InboxConversationMessage> {
        return apiConfig.httpClient.get<InboxConversationMessage>(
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
        return apiConfig.httpClient.get<PaginatedResponse<BlockedCallCleanup>>(spacePath(params.space_id, "calls/cleanup"), {
          ...options,
          params: { cursor: params.cursor },
        });
      },

      retryCleanup(params: RetryCallCleanupParams, options?: RequestOptions): Promise<{ retried: boolean }> {
        return apiConfig.httpClient.post<{ retried: boolean }>(
          spacePath(params.space_id, "calls/cleanup/retry"),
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
