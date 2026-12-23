import type { ApiConfig } from "../services/clientTypes";
import type { HttpClient } from "../types/httpClient";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type {
  GetMessageBroadcastByKeyParams,
  MessageBroadcast,
  MessageBroadcastFields,
  MessageBroadcastFindParams,
  MessageBroadcastPreview,
  MessageBroadcastSummary,
  MessageBroadcastUnsubscribeResponse,
  CreateMessageBroadcastParams,
  DeleteMessageBroadcastParams,
  GetMessageBroadcastFieldsParams,
  GetMessageBroadcastParams,
  PreviewMessageBroadcastParams,
  ScheduleMessageBroadcastParams,
  SendMessageBroadcastParams,
  SendMessageBroadcastTestParams,
  UnscheduleMessageBroadcastParams,
  UnsubscribeMessageBroadcastParams,
  UpdateMessageBroadcastParams,
} from "../types/broadcast";
import type { Message } from "../types/notification";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, spacePath, spaceRecordPath } from "./paths";

const collection = "message-broadcasts";

export const createMessageBroadcastApi = (apiConfig: ApiConfig, publicHttpClient: HttpClient = apiConfig.httpClient) => {
  const broadcastPath = (spaceId: string, id: string) => spaceRecordPath(spaceId, collection, id);

  return {
    find(params: MessageBroadcastFindParams, options?: RequestOptions): Promise<PaginatedResponse<MessageBroadcastSummary>> {
      checkFlatQuery(params);
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<PaginatedResponse<MessageBroadcastSummary>>(
        spacePath(space_id, `${collection}/query`),
        body,
        options,
      );
    },

    get(params: GetMessageBroadcastParams, options?: RequestOptions): Promise<MessageBroadcast> {
      return apiConfig.httpClient.get<MessageBroadcast>(broadcastPath(params.space_id, params.id), options);
    },

    getByKey(params: GetMessageBroadcastByKeyParams, options?: RequestOptions): Promise<MessageBroadcast> {
      return apiConfig.httpClient.get<MessageBroadcast>(
        spacePath(params.space_id, `${collection}/by-key/${segment(params.key)}`),
        options,
      );
    },

    fields(params: GetMessageBroadcastFieldsParams, options?: RequestOptions): Promise<MessageBroadcastFields> {
      return apiConfig.httpClient.get<MessageBroadcastFields>(spacePath(params.space_id, `${collection}/fields`), options);
    },

    create(params: CreateMessageBroadcastParams, options?: RequestOptions): Promise<MessageBroadcast> {
      requireId(params.id, "message broadcast");
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<MessageBroadcast>(spacePath(space_id, collection), body, options);
    },

    update(params: UpdateMessageBroadcastParams, options?: RequestOptions): Promise<MessageBroadcast> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.put<MessageBroadcast>(broadcastPath(space_id, id), body, options);
    },

    delete(params: DeleteMessageBroadcastParams, options?: RequestOptions): Promise<DeletedResponse> {
      return apiConfig.httpClient.delete<DeletedResponse>(broadcastPath(params.space_id, params.id), {
        ...options,
        params: { expected_updated_at: params.expected_updated_at },
      });
    },

    schedule(params: ScheduleMessageBroadcastParams, options?: RequestOptions): Promise<MessageBroadcast> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.post<MessageBroadcast>(`${broadcastPath(space_id, id)}/schedule`, body, options);
    },

    unschedule(params: UnscheduleMessageBroadcastParams, options?: RequestOptions): Promise<MessageBroadcast> {
      return apiConfig.httpClient.post<MessageBroadcast>(
        `${broadcastPath(params.space_id, params.id)}/unschedule`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    send(params: SendMessageBroadcastParams, options?: RequestOptions): Promise<MessageBroadcast> {
      return apiConfig.httpClient.post<MessageBroadcast>(
        `${broadcastPath(params.space_id, params.id)}/send`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    preview(params: PreviewMessageBroadcastParams, options?: RequestOptions): Promise<MessageBroadcastPreview> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.post<MessageBroadcastPreview>(`${broadcastPath(space_id, id)}/preview`, body, options);
    },

    test(params: SendMessageBroadcastTestParams, options?: RequestOptions): Promise<Message> {
      requireId(params.outgoing_message_id, "test email");
      return apiConfig.httpClient.post<Message>(
        `${broadcastPath(params.space_id, params.id)}/test`,
        { id: params.outgoing_message_id, language: params.language },
        options,
      );
    },

    unsubscribe(params: UnsubscribeMessageBroadcastParams, options?: RequestOptions): Promise<MessageBroadcastUnsubscribeResponse> {
      return publicHttpClient.post<MessageBroadcastUnsubscribeResponse>(
        "/v1/broadcasts/unsubscribe",
        new URLSearchParams({ "List-Unsubscribe": "One-Click" }),
        {
          ...options,
          headers: { ...options?.headers, "Content-Type": "application/x-www-form-urlencoded" },
          params: { token: params.token },
        },
      );
    },
  };
};
