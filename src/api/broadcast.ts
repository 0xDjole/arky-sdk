import type { ApiConfig } from "../services/clientTypes";
import type { HttpClient } from "../types/httpClient";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type {
  Broadcast,
  BroadcastFields,
  BroadcastFindParams,
  BroadcastPreview,
  BroadcastUnsubscribeResponse,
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
import type { OutgoingMessage } from "../types/notification";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { tenantPath, tenantRecordPath } from "./paths";

export const createBroadcastApi = (apiConfig: ApiConfig, publicHttpClient: HttpClient = apiConfig.httpClient) => {
  const broadcastPath = (tenantId: string, id: string) => tenantRecordPath(tenantId, "broadcasts", id);

  return {
    find(params: BroadcastFindParams, options?: RequestOptions): Promise<PaginatedResponse<Broadcast>> {
      checkFlatQuery(params);
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<PaginatedResponse<Broadcast>>(
        tenantPath(space_id, "broadcasts/query"),
        body,
        options,
      );
    },

    get(params: GetBroadcastParams, options?: RequestOptions): Promise<Broadcast> {
      return apiConfig.httpClient.get<Broadcast>(broadcastPath(params.space_id, params.id), options);
    },

    fields(params: GetBroadcastFieldsParams, options?: RequestOptions): Promise<BroadcastFields> {
      return apiConfig.httpClient.get<BroadcastFields>(tenantPath(params.space_id, "broadcasts/fields"), options);
    },

    create(params: CreateBroadcastParams, options?: RequestOptions): Promise<Broadcast> {
      requireId(params.id, "broadcast");
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<Broadcast>(tenantPath(space_id, "broadcasts"), body, options);
    },

    update(params: UpdateBroadcastParams, options?: RequestOptions): Promise<Broadcast> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.put<Broadcast>(broadcastPath(space_id, id), body, options);
    },

    delete(params: DeleteBroadcastParams, options?: RequestOptions): Promise<DeletedResponse> {
      return apiConfig.httpClient.delete<DeletedResponse>(broadcastPath(params.space_id, params.id), {
        ...options,
        params: { expected_updated_at: params.expected_updated_at },
      });
    },

    schedule(params: ScheduleBroadcastParams, options?: RequestOptions): Promise<Broadcast> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.post<Broadcast>(`${broadcastPath(space_id, id)}/schedule`, body, options);
    },

    unschedule(params: UnscheduleBroadcastParams, options?: RequestOptions): Promise<Broadcast> {
      return apiConfig.httpClient.post<Broadcast>(
        `${broadcastPath(params.space_id, params.id)}/unschedule`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    send(params: SendBroadcastParams, options?: RequestOptions): Promise<Broadcast> {
      return apiConfig.httpClient.post<Broadcast>(
        `${broadcastPath(params.space_id, params.id)}/send`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    preview(params: PreviewBroadcastParams, options?: RequestOptions): Promise<BroadcastPreview> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.post<BroadcastPreview>(`${broadcastPath(space_id, id)}/preview`, body, options);
    },

    test(params: SendBroadcastTestParams, options?: RequestOptions): Promise<OutgoingMessage> {
      requireId(params.outgoing_message_id, "test email");
      return apiConfig.httpClient.post<OutgoingMessage>(
        `${broadcastPath(params.space_id, params.id)}/test`,
        { id: params.outgoing_message_id, language: params.language },
        options,
      );
    },

    unsubscribe(params: UnsubscribeBroadcastParams, options?: RequestOptions): Promise<BroadcastUnsubscribeResponse> {
      return publicHttpClient.post<BroadcastUnsubscribeResponse>(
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
