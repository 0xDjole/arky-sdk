import type { ApiConfig } from "../services/clientTypes";
import type { HttpClient } from "../types/httpClient";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type {
  MessageBroadcast,
  MessageBroadcastFields,
  MessageBroadcastFindParams,
  MessageBroadcastPreview,
  MessageBroadcastUnsubscribeResponse,
  CreateBroadcastParams,
  DeleteBroadcastParams,
  GetBroadcastFieldsParams,
  GetBroadcastParams,
  PreviewBroadcastParams,
  ScheduleBroadcastParams,
  SendBroadcastParams,
  SendBroadcastTestParams,
  UnscheduleBroadcastParams,
  UnsubscribeBroadcastParams,
  UpdateBroadcastParams,
} from "../types/broadcast";
import type { Message } from "../types/notification";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { spacePath, spaceRecordPath } from "./paths";

export const createBroadcastApi = (apiConfig: ApiConfig, publicHttpClient: HttpClient = apiConfig.httpClient) => {
  const broadcastPath = (spaceId: string, id: string) => spaceRecordPath(spaceId, "broadcasts", id);

  return {
    find(params: MessageBroadcastFindParams, options?: RequestOptions): Promise<PaginatedResponse<MessageBroadcast>> {
      checkFlatQuery(params);
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<PaginatedResponse<MessageBroadcast>>(
        spacePath(space_id, "broadcasts/query"),
        body,
        options,
      );
    },

    get(params: GetBroadcastParams, options?: RequestOptions): Promise<MessageBroadcast> {
      return apiConfig.httpClient.get<MessageBroadcast>(broadcastPath(params.space_id, params.id), options);
    },

    fields(params: GetBroadcastFieldsParams, options?: RequestOptions): Promise<MessageBroadcastFields> {
      return apiConfig.httpClient.get<MessageBroadcastFields>(spacePath(params.space_id, "broadcasts/fields"), options);
    },

    create(params: CreateBroadcastParams, options?: RequestOptions): Promise<MessageBroadcast> {
      requireId(params.id, "broadcast");
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<MessageBroadcast>(spacePath(space_id, "broadcasts"), body, options);
    },

    update(params: UpdateBroadcastParams, options?: RequestOptions): Promise<MessageBroadcast> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.put<MessageBroadcast>(broadcastPath(space_id, id), body, options);
    },

    delete(params: DeleteBroadcastParams, options?: RequestOptions): Promise<DeletedResponse> {
      return apiConfig.httpClient.delete<DeletedResponse>(broadcastPath(params.space_id, params.id), {
        ...options,
        params: { expected_updated_at: params.expected_updated_at },
      });
    },

    schedule(params: ScheduleBroadcastParams, options?: RequestOptions): Promise<MessageBroadcast> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.post<MessageBroadcast>(`${broadcastPath(space_id, id)}/schedule`, body, options);
    },

    unschedule(params: UnscheduleBroadcastParams, options?: RequestOptions): Promise<MessageBroadcast> {
      return apiConfig.httpClient.post<MessageBroadcast>(
        `${broadcastPath(params.space_id, params.id)}/unschedule`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    send(params: SendBroadcastParams, options?: RequestOptions): Promise<MessageBroadcast> {
      return apiConfig.httpClient.post<MessageBroadcast>(
        `${broadcastPath(params.space_id, params.id)}/send`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    preview(params: PreviewBroadcastParams, options?: RequestOptions): Promise<MessageBroadcastPreview> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.post<MessageBroadcastPreview>(`${broadcastPath(space_id, id)}/preview`, body, options);
    },

    test(params: SendBroadcastTestParams, options?: RequestOptions): Promise<Message> {
      requireId(params.outgoing_message_id, "test email");
      return apiConfig.httpClient.post<Message>(
        `${broadcastPath(params.space_id, params.id)}/test`,
        { id: params.outgoing_message_id, language: params.language },
        options,
      );
    },

    unsubscribe(params: UnsubscribeBroadcastParams, options?: RequestOptions): Promise<MessageBroadcastUnsubscribeResponse> {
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
