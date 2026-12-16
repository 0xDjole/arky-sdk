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
  IndexView,
} from "../types/lookup";
import { requireId } from "../utils/ids";
import { checkText } from "../utils/indexQuery";
import { isPlainObject } from "../utils/record";
import { tenantPath, tenantRecordPath } from "./paths";

export const createIndexRegistryApi = (httpClient: HttpClient) => ({
  create(params: CreateIndexParams, options?: RequestOptions): Promise<IndexView> {
    if (!isPlainObject(params.definition) || typeof params.definition.type !== "string" || !params.definition.type) {
      throw new TypeError("Creating an index requires a valid definition");
    }
    checkText(params.key);
    return httpClient.post<IndexView>(
      tenantPath(params.space_id, "indexes"),
      {
        id: requireId(params.id, "index"),
        key: params.key,
        definition: params.definition,
        replaces: params.replaces !== undefined ? requireId(params.replaces, "replaced index") : undefined,
      },
      options,
    );
  },

  find(params: FindIndexesParams, options?: RequestOptions): Promise<PaginatedResponse<IndexView>> {
    return httpClient.get<PaginatedResponse<IndexView>>(tenantPath(params.space_id, "indexes"), {
      ...options,
      params: { status: params.status, limit: params.limit, cursor: params.cursor },
    });
  },

  get(params: GetIndexParams, options?: RequestOptions): Promise<IndexView> {
    return httpClient.get<IndexView>(tenantRecordPath(params.space_id, "indexes", requireId(params.id, "index")), options);
  },

  delete(params: DeleteIndexParams, options?: RequestOptions): Promise<DeletedResponse> {
    return httpClient.delete<DeletedResponse>(
      tenantRecordPath(params.space_id, "indexes", requireId(params.id, "index")),
      options,
    );
  },

  available(params: AvailableIndexesParams, options?: RequestOptions): Promise<AvailableIndex[]> {
    checkText(params.target);
    return httpClient.get<AvailableIndex[]>(tenantPath(params.space_id, "indexes/available"), {
      ...options,
      params: {
        target: params.target,
        collection_id: params.collection_id !== undefined ? requireId(params.collection_id, "collection") : undefined,
      },
    });
  },
});
