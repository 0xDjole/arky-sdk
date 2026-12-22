import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type { HttpClient } from "../types/httpClient";
import type {
  AvailableIndex,
  AvailableIndexesParams,
  CreateIndexParams,
  DeleteIndexParams,
  FindIndexesParams,
  GetIndexParams,
  Index,
} from "../types/lookup";
import { requireId } from "../utils/ids";
import { checkText } from "../utils/indexQuery";
import { isPlainObject } from "../utils/record";
import { spacePath, spaceRecordPath } from "./paths";

export const createIndexRegistryApi = (httpClient: HttpClient) => ({
  create(params: CreateIndexParams, options?: RequestOptions): Promise<Index> {
    if (!isPlainObject(params.type) || typeof params.type.type !== "string" || !params.type.type) {
      throw new TypeError("Creating an index requires its type");
    }
    checkText(params.key);
    return httpClient.post<Index>(
      spacePath(params.space_id, "indexes"),
      {
        id: requireId(params.id, "index"),
        key: params.key,
        type: params.type,
        ...(params.replaces !== undefined ? { replaces: params.replaces } : {}),
      },
      options,
    );
  },

  find(params: FindIndexesParams, options?: RequestOptions): Promise<PaginatedResponse<Index>> {
    return httpClient.get<PaginatedResponse<Index>>(spacePath(params.space_id, "indexes"), {
      ...options,
      params: { status: params.status, limit: params.limit, cursor: params.cursor },
    });
  },

  get(params: GetIndexParams, options?: RequestOptions): Promise<Index> {
    return httpClient.get<Index>(spaceRecordPath(params.space_id, "indexes", requireId(params.id, "index")), options);
  },

  delete(params: DeleteIndexParams, options?: RequestOptions): Promise<DeletedResponse> {
    return httpClient.delete<DeletedResponse>(
      spaceRecordPath(params.space_id, "indexes", requireId(params.id, "index")),
      options,
    );
  },

  available(params: AvailableIndexesParams, options?: RequestOptions): Promise<AvailableIndex[]> {
    checkText(params.target);
    return httpClient.get<AvailableIndex[]>(spacePath(params.space_id, "indexes/available"), {
      ...options,
      params: {
        target: params.target,
        collection_id: params.collection_id !== undefined ? requireId(params.collection_id, "collection") : undefined,
      },
    });
  },
});
