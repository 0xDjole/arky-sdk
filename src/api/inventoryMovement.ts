import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  GetInventoryMovementParams,
  InventoryMovement,
  InventoryMovementFindParams,
  RecordInventoryMovementParams,
} from "../types/inventory";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { tenantPath, tenantRecordPath } from "./paths";

const collection = "inventory-movements";

export const createInventoryMovementApi = (apiConfig: ApiConfig) => ({
  find(params: InventoryMovementFindParams, options?: RequestOptions): Promise<PaginatedResponse<InventoryMovement>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<InventoryMovement>>(
      tenantPath(space_id, `${collection}/query`),
      body,
      options,
    );
  },

  record(params: RecordInventoryMovementParams, options?: RequestOptions): Promise<InventoryMovement> {
    requireId(params.action_id, "action");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<InventoryMovement>(tenantPath(space_id, collection), body, options);
  },

  get(params: GetInventoryMovementParams, options?: RequestOptions): Promise<InventoryMovement> {
    return apiConfig.httpClient.get<InventoryMovement>(tenantRecordPath(params.space_id, collection, params.id), options);
  },
});
