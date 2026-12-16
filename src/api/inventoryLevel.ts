import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type {
  ChangeSetAsideParams,
  CreateInventoryLevelParams,
  FindInventoryLevelsParams,
  GetInventoryLevelParams,
  InventoryLevel,
  InventoryLevelFindParams,
  InventoryStockLevel,
  MoveInventoryParams,
  ReceiveStockMoveParams,
  RemoveInventoryLevelParams,
} from "../types/inventory";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { tenantPath, tenantRecordPath } from "./paths";

const collection = "inventory-levels";

export const createInventoryLevelApi = (apiConfig: ApiConfig) => {
  const action = <T>(tenantId: string, id: string, verb: string, body: object, options?: RequestOptions) =>
    apiConfig.httpClient.post<T>(`${tenantRecordPath(tenantId, collection, id)}/${verb}`, body, options);

  return {
    find(params: InventoryLevelFindParams, options?: RequestOptions): Promise<PaginatedResponse<InventoryLevel>> {
      checkFlatQuery(params);
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<PaginatedResponse<InventoryLevel>>(
        tenantPath(space_id, `${collection}/query`),
        body,
        options,
      );
    },

    create(params: CreateInventoryLevelParams, options?: RequestOptions): Promise<InventoryLevel> {
      requireId(params.id, "inventory level");
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<InventoryLevel>(tenantPath(space_id, collection), body, options);
    },

    get(params: GetInventoryLevelParams, options?: RequestOptions): Promise<InventoryLevel> {
      return apiConfig.httpClient.get<InventoryLevel>(tenantRecordPath(params.space_id, collection, params.id), options);
    },

    findStock(params: FindInventoryLevelsParams, options?: RequestOptions): Promise<PaginatedResponse<InventoryStockLevel>> {
      const { space_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<InventoryStockLevel>>(tenantPath(space_id, `${collection}/stock`), {
        ...options,
        params: query,
      });
    },

    setAside(params: ChangeSetAsideParams, options?: RequestOptions): Promise<InventoryLevel> {
      requireId(params.action_id, "action");
      const { space_id, id, ...body } = params;
      return action<InventoryLevel>(space_id, id, "set-aside", body, options);
    },

    makeAvailable(params: ChangeSetAsideParams, options?: RequestOptions): Promise<InventoryLevel> {
      requireId(params.action_id, "action");
      const { space_id, id, ...body } = params;
      return action<InventoryLevel>(space_id, id, "make-available", body, options);
    },

    move(params: MoveInventoryParams, options?: RequestOptions): Promise<InventoryLevel> {
      requireId(params.action_id, "action");
      const { space_id, id, ...body } = params;
      return action<InventoryLevel>(space_id, id, "move", body, options);
    },

    receiveMove(params: ReceiveStockMoveParams, options?: RequestOptions): Promise<InventoryLevel> {
      requireId(params.action_id, "action");
      const { space_id, id, ...body } = params;
      return action<InventoryLevel>(space_id, id, "incoming", body, options);
    },

    remove(params: RemoveInventoryLevelParams, options?: RequestOptions): Promise<DeletedResponse> {
      return apiConfig.httpClient.delete<DeletedResponse>(tenantRecordPath(params.space_id, collection, params.id), {
        ...options,
        params: { expected_updated_at: params.expected_updated_at },
      });
    },
  };
};
