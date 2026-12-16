import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type {
  CreateInventoryItemParams,
  DeleteInventoryItemParams,
  GetInventoryItemByKeyParams,
  GetInventoryItemParams,
  InventoryItem,
  InventoryItemFindParams,
  UpdateInventoryItemParams,
} from "../types/inventory";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, tenantPath, tenantRecordPath } from "./paths";

const collection = "inventory-items";

export const createInventoryItemApi = (apiConfig: ApiConfig) => ({
  find(params: InventoryItemFindParams, options?: RequestOptions): Promise<PaginatedResponse<InventoryItem>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<InventoryItem>>(
      tenantPath(space_id, `${collection}/query`),
      body,
      options,
    );
  },

  create(params: CreateInventoryItemParams, options?: RequestOptions): Promise<InventoryItem> {
    requireId(params.id, "inventory item");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<InventoryItem>(tenantPath(space_id, collection), body, options);
  },

  update(params: UpdateInventoryItemParams, options?: RequestOptions): Promise<InventoryItem> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<InventoryItem>(tenantRecordPath(space_id, collection, id), body, options);
  },

  get(params: GetInventoryItemParams, options?: RequestOptions): Promise<InventoryItem> {
    return apiConfig.httpClient.get<InventoryItem>(tenantRecordPath(params.space_id, collection, params.id), options);
  },

  getByKey(params: GetInventoryItemByKeyParams, options?: RequestOptions): Promise<InventoryItem> {
    return apiConfig.httpClient.get<InventoryItem>(
      tenantPath(params.space_id, `${collection}/by-key/${segment(params.key)}`),
      options,
    );
  },

  delete(params: DeleteInventoryItemParams, options?: RequestOptions): Promise<DeletedResponse> {
    return apiConfig.httpClient.delete<DeletedResponse>(tenantRecordPath(params.space_id, collection, params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },
});
