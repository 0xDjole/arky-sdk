import type { ApiConfig, StorefrontFlowContext } from "../services/clientTypes";
import { runDurableCreate } from "../services/durableCreate";
import type { HttpClient } from "../types/httpClient";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  AddConversationParticipantParams,
  AssignConversationParams,
  CallListItem,
  CallRecordingLink,
  ChangeConversationChatVisibilityParams,
  Conversation,
  ConversationAttachmentLink,
  ConversationMessage,
  ConversationReply,
  CreateDeskParams,
  DeleteDeskParams,
  Desk,
  DeskAssistantParams,
  FindCallsParams,
  FindConversationMessagesParams,
  FindConversationsParams,
  FindDesksParams,
  GetCallParams,
  GetConversationAttachmentLinkParams,
  GetConversationMessageParams,
  GetConversationParams,
  GetDeskParams,
  HandBackToAssistantParams,
  MarkConversationReadParams,
  MarkStorefrontConversationReadParams,
  RemoveConversationParticipantParams,
  ReopenConversationParams,
  ReplyConversationParams,
  ResolveConversationParams,
  SelectConversationReplyEmailParams,
  SendConversationMessageParams,
  SendConversationSmsParams,
  SendUserSmsParams,
  StartConversationParams,
  StartChatConversationParams,
  StartEmailConversationParams,
  StorefrontAssistantProposalParams,
  StorefrontConversation,
  StorefrontConversationListItem,
  StorefrontConversationMessage,
  StorefrontConversationReply,
  StorefrontFindConversationMessagesParams,
  StorefrontFindConversationsParams,
  StorefrontGetConversationAttachmentLinkParams,
  StorefrontGetConversationMessageParams,
  StorefrontGetConversationParams,
  UpdateDeskParams,
} from "../types/support";
import type { FindCallPostsParams, FindPhonePostsParams, ResolveCallPostParams } from "../types/support";
import type {
  ElevenLabsCallProviderEvent,
  TwilioCallProviderEvent,
  TwilioSmsProviderEvent,
  ViberProviderEvent,
  WhatsAppProviderEvent,
} from "../types/payment";
import { requireId } from "../utils/ids";
import { segment, tenantPath, tenantRecordPath } from "./paths";
import { createConversationNoteApi } from "./note";
import { isValidKey } from "../utils/keyValidation";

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

export function createStorefrontSupportApi(
  httpClient: HttpClient,
  ensureSession: () => Promise<void>,
  flows: StorefrontFlowContext,
) {
  const base = "/v1/storefront/conversations";
  const conversationPath = (id: string) => `${base}/${segment(id)}`;
  const proposalPath = (conversationId: string, messageId: string, proposalId: string) =>
    `${conversationPath(conversationId)}/messages/${segment(messageId)}/proposals/${segment(proposalId)}`;

  return {
    conversation: {
      async start(params: StartConversationParams, options?: RequestOptions): Promise<StorefrontConversationReply> {
        if (typeof params.desk_key !== "string" || !isValidKey(params.desk_key)) {
          throw new TypeError("A chat starts at a desk: pass its desk_key, an exact key");
        }
        const subject = params.subject ?? "";
        const send = (id: string) =>
          httpClient.post<StorefrontConversationReply>(
            base,
            { id, language: params.language, desk_key: params.desk_key, subject },
            options,
          );
        if (params.id !== undefined) {
          requireId(params.id, "conversation");
          await ensureSession();
          return send(params.id);
        }
        await ensureSession();
        return runDurableCreate({
          key: flows.pendingKey("conversation", params.desk_key),
          label: "support conversation",
          input: { language: params.language, desk_key: params.desk_key, subject },
          appId: () => flows.appId("conversation"),
          send,
          confirms: (reply, id) => reply.conversation.id === id,
        });
      },

      async find(
        params: StorefrontFindConversationsParams = {},
        options?: RequestOptions,
      ): Promise<PaginatedResponse<StorefrontConversationListItem>> {
        await ensureSession();
        return httpClient.get<PaginatedResponse<StorefrontConversationListItem>>(base, { ...options, params });
      },

      async findAll(
        params: StorefrontFindConversationsParams = {},
        options?: RequestOptions,
      ): Promise<PaginatedResponse<StorefrontConversationListItem>> {
        await ensureSession();
        return httpClient.get<PaginatedResponse<StorefrontConversationListItem>>(`${base}/all`, { ...options, params });
      },

      async get(params: StorefrontGetConversationParams, options?: RequestOptions): Promise<StorefrontConversation> {
        await ensureSession();
        return httpClient.get<StorefrontConversation>(conversationPath(params.id), options);
      },

      async findMessages(
        params: StorefrontFindConversationMessagesParams,
        options?: RequestOptions,
      ): Promise<PaginatedResponse<StorefrontConversationMessage>> {
        await ensureSession();
        const { conversation_id, ...query } = params;
        return httpClient.get<PaginatedResponse<StorefrontConversationMessage>>(`${conversationPath(conversation_id)}/messages`, {
          ...options,
          params: query,
        });
      },

      async getMessage(
        params: StorefrontGetConversationMessageParams,
        options?: RequestOptions,
      ): Promise<StorefrontConversationMessage> {
        await ensureSession();
        return httpClient.get<StorefrontConversationMessage>(
          `${conversationPath(params.conversation_id)}/messages/${segment(params.message_id)}`,
          options,
        );
      },

      async getAttachmentLink(
        params: StorefrontGetConversationAttachmentLinkParams,
        options?: RequestOptions,
      ): Promise<ConversationAttachmentLink> {
        await ensureSession();
        return httpClient.get<ConversationAttachmentLink>(
          `${conversationPath(params.conversation_id)}/messages/${segment(params.message_id)}/attachments/${segment(params.sha256)}`,
          options,
        );
      },

      async markRead(params: MarkStorefrontConversationReadParams, options?: RequestOptions): Promise<StorefrontConversation> {
        await ensureSession();
        return httpClient.post<StorefrontConversation>(
          `${conversationPath(params.conversation_id)}/read`,
          { sequence: params.sequence },
          options,
        );
      },

      async confirmProposal(
        params: StorefrontAssistantProposalParams,
        options?: RequestOptions,
      ): Promise<StorefrontConversationMessage> {
        await ensureSession();
        return httpClient.post<StorefrontConversationMessage>(
          `${proposalPath(params.conversation_id, params.message_id, params.proposal_id)}/confirm`,
          undefined,
          options,
        );
      },

      async declineProposal(
        params: StorefrontAssistantProposalParams,
        options?: RequestOptions,
      ): Promise<StorefrontConversationMessage> {
        await ensureSession();
        return httpClient.post<StorefrontConversationMessage>(
          `${proposalPath(params.conversation_id, params.message_id, params.proposal_id)}/decline`,
          undefined,
          options,
        );
      },

      async sendMessage(params: SendConversationMessageParams, options?: RequestOptions): Promise<StorefrontConversationReply> {
        const send = (id: string) =>
          httpClient.post<StorefrontConversationReply>(
            `${conversationPath(params.conversation_id)}/messages`,
            {
              id,
              input: params.input,
              ...(params.prompt_message_id !== undefined ? { prompt_message_id: params.prompt_message_id } : {}),
            },
            options,
          );
        if (params.id !== undefined) {
          requireId(params.id, "conversation message");
          await ensureSession();
          return send(params.id);
        }
        await ensureSession();
        return runDurableCreate({
          key: flows.pendingKey("conversation-message", params.conversation_id),
          label: "support message",
          input: { conversation_id: params.conversation_id, input: params.input, prompt_message_id: params.prompt_message_id ?? null },
          appId: () => flows.appId("conversation message"),
          send,
          confirms: (reply, id) =>
            reply.conversation.id === params.conversation_id && reply.messages.some((message) => message.id === id),
        });
      },
    },
  };
}

export function createAdminSupportApi(apiConfig: ApiConfig) {
  const conversationPath = (tenantId: string, id: string) => tenantRecordPath(tenantId, "conversations", id);
  const deskAssistantPath = (params: DeskAssistantParams) =>
    `${tenantRecordPath(params.tenant_id, "desks", params.desk_id)}/assistants/${segment(params.assistant_id)}`;

  return {
    desk: {
      find(params: FindDesksParams, options?: RequestOptions): Promise<PaginatedResponse<Desk>> {
        const { tenant_id, ...query } = params;
        return apiConfig.httpClient.get<PaginatedResponse<Desk>>(tenantPath(tenant_id, "desks"), {
          ...options,
          params: query,
        });
      },

      get(params: GetDeskParams, options?: RequestOptions): Promise<Desk> {
        return apiConfig.httpClient.get<Desk>(tenantRecordPath(params.tenant_id, "desks", params.id), options);
      },

      create(params: CreateDeskParams, options?: RequestOptions): Promise<Desk> {
        requireId(params.id, "desk");
        for (const assistantId of Object.keys(params.assistants)) requireId(assistantId, "desk assistant");
        const { tenant_id, ...body } = params;
        return apiConfig.httpClient.post<Desk>(tenantPath(tenant_id, "desks"), body, options);
      },

      update(params: UpdateDeskParams, options?: RequestOptions): Promise<Desk> {
        for (const assistantId of Object.keys(params.assistants)) requireId(assistantId, "desk assistant");
        const { tenant_id, id, ...body } = params;
        return apiConfig.httpClient.put<Desk>(tenantRecordPath(tenant_id, "desks", id), body, options);
      },

      delete(params: DeleteDeskParams, options?: RequestOptions): Promise<{ deleted: boolean }> {
        return apiConfig.httpClient.delete<{ deleted: boolean }>(
          tenantRecordPath(params.tenant_id, "desks", params.id),
          { ...options, params: { expected_updated_at: params.expected_updated_at } },
        );
      },

      pauseAssistant(params: DeskAssistantParams, options?: RequestOptions): Promise<Desk> {
        return apiConfig.httpClient.post<Desk>(`${deskAssistantPath(params)}/pause`, undefined, options);
      },

      resumeAssistant(params: DeskAssistantParams, options?: RequestOptions): Promise<Desk> {
        return apiConfig.httpClient.post<Desk>(`${deskAssistantPath(params)}/resume`, undefined, options);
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

      getAttachmentLink(
        params: GetConversationAttachmentLinkParams,
        options?: RequestOptions,
      ): Promise<ConversationAttachmentLink> {
        return apiConfig.httpClient.get<ConversationAttachmentLink>(
          `${conversationPath(params.tenant_id, params.conversation_id)}/messages/${segment(params.message_id)}/attachments/${segment(params.sha256)}`,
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

      sendUserSms(params: SendUserSmsParams, options?: RequestOptions): Promise<ConversationReply> {
        requireId(params.id, "conversation message");
        return apiConfig.httpClient.post<ConversationReply>(
          `${tenantRecordPath(params.tenant_id, "users", params.identity_id)}/sms`,
          { id: params.id, desk_id: params.desk_id, text: params.text, resolve: params.resolve ?? false },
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

      handBackToAssistant(params: HandBackToAssistantParams, options?: RequestOptions): Promise<Conversation> {
        return apiConfig.httpClient.post<Conversation>(
          `${conversationPath(params.tenant_id, params.conversation_id)}/hand-back`,
          { assistant_id: params.assistant_id },
          options,
        );
      },

      notes: createConversationNoteApi(apiConfig),
    },

    call: {
      find(params: FindCallsParams, options?: RequestOptions): Promise<PaginatedResponse<CallListItem>> {
        return apiConfig.httpClient.get<PaginatedResponse<CallListItem>>(tenantPath(params.tenant_id, "calls"), {
          ...options,
          params: {
            outcomes: params.outcomes,
            waiting_callback: params.waiting_callback,
            phone_number_id: params.phone_number_id,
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
      ): Promise<PaginatedResponse<TwilioCallProviderEvent | TwilioSmsProviderEvent>> {
        return apiConfig.httpClient.get<PaginatedResponse<TwilioCallProviderEvent | TwilioSmsProviderEvent>>(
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
      find(params: FindPhonePostsParams, options?: RequestOptions): Promise<PaginatedResponse<WhatsAppProviderEvent>> {
        return apiConfig.httpClient.get<PaginatedResponse<WhatsAppProviderEvent>>(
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
  };
}

function phonePostsQuery(params: FindPhonePostsParams) {
  return {
    network_provider_id: requireId(params.network_provider_id, "network provider"),
    status: params.status,
    limit: params.limit,
    cursor: params.cursor,
  };
}

function callPostsQuery(params: FindCallPostsParams) {
  const login =
    params.tenant_provider_id !== undefined && params.network_provider_id === undefined
      ? { tenant_provider_id: requireId(params.tenant_provider_id, "tenant provider") }
      : params.network_provider_id !== undefined && params.tenant_provider_id === undefined
        ? { network_provider_id: requireId(params.network_provider_id, "network provider") }
        : null;
  if (!login) throw new TypeError("Call posts are read for exactly one login: tenant_provider_id or network_provider_id");
  return { ...login, status: params.status, limit: params.limit, cursor: params.cursor };
}

function callPostResolution(params: ResolveCallPostParams) {
  return {
    expected_updated_at: params.expected_updated_at,
    resolution: params.resolution,
    ...(params.reason !== undefined && params.reason !== null ? { reason: params.reason } : {}),
  };
}
