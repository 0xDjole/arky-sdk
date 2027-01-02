import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type {
  CreateInventoryItemParams,
  DeleteInventoryItemParams,
  FindInventoryItemsByIdsParams,
  GetInventoryItemByBarcodeParams,
  GetInventoryItemByKeyParams,
  GetInventoryItemParams,
  InventoryItem,
  InventoryItemFindParams,
  UpdateInventoryItemParams,
} from "../types/inventory";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, spacePath, spaceRecordPath } from "./paths";

const collection = "inventory-items";

export const createInventoryItemApi = (apiConfig: ApiConfig) => ({
  find(params: InventoryItemFindParams, options?: RequestOptions): Promise<PaginatedResponse<InventoryItem>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<InventoryItem>>(
      spacePath(space_id, `${collection}/query`),
      body,
      options,
    );
  },

  findByIds(params: FindInventoryItemsByIdsParams, options?: RequestOptions): Promise<PaginatedResponse<InventoryItem>> {
    return apiConfig.httpClient.get<PaginatedResponse<InventoryItem>>(spacePath(params.space_id, `${collection}/by-ids`), {
      ...options,
      params: { ids: params.ids },
    });
  },

  create(params: CreateInventoryItemParams, options?: RequestOptions): Promise<InventoryItem> {
    requireId(params.id, "inventory item");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<InventoryItem>(spacePath(space_id, collection), body, options);
  },

  update(params: UpdateInventoryItemParams, options?: RequestOptions): Promise<InventoryItem> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<InventoryItem>(spaceRecordPath(space_id, collection, id), body, options);
  },

  get(params: GetInventoryItemParams, options?: RequestOptions): Promise<InventoryItem> {
    return apiConfig.httpClient.get<InventoryItem>(spaceRecordPath(params.space_id, collection, params.id), options);
  },

  getByKey(params: GetInventoryItemByKeyParams, options?: RequestOptions): Promise<InventoryItem> {
    return apiConfig.httpClient.get<InventoryItem>(
      spacePath(params.space_id, `${collection}/by-key/${segment(params.key)}`),
      options,
    );
  },

  getByBarcode(params: GetInventoryItemByBarcodeParams, options?: RequestOptions): Promise<InventoryItem> {
    return apiConfig.httpClient.get<InventoryItem>(
      spacePath(params.space_id, `${collection}/by-barcode/${segment(params.barcode)}`),
      options,
    );
  },

  delete(params: DeleteInventoryItemParams, options?: RequestOptions): Promise<DeletedResponse> {
    return apiConfig.httpClient.delete<DeletedResponse>(spaceRecordPath(params.space_id, collection, params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },
});
