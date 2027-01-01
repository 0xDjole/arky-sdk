import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type {
  ChangeSetAsideParams,
  CreateInventoryLevelParams,
  FindInventoryLevelsParams,
  GetInventoryLevelAtLocationParams,
  GetInventoryLevelParams,
  InventoryLevel,
  InventoryLevelFindParams,
  InventoryStockLevel,
  MoveInventoryParams,
  ReceiveStockMoveParams,
  RemoveInventoryLevelParams,
  UseInventoryLevelInVisitParams,
} from "../types/inventory";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { spacePath, spaceRecordPath } from "./paths";

const collection = "inventory-levels";

export const createInventoryLevelApi = (apiConfig: ApiConfig) => ({
  find(params: InventoryLevelFindParams, options?: RequestOptions): Promise<PaginatedResponse<InventoryLevel>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<InventoryLevel>>(
      spacePath(space_id, `${collection}/query`),
      body,
      options,
    );
  },

  create(params: CreateInventoryLevelParams, options?: RequestOptions): Promise<InventoryLevel> {
    requireId(params.id, "inventory level");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<InventoryLevel>(spacePath(space_id, collection), body, options);
  },

  get(params: GetInventoryLevelParams, options?: RequestOptions): Promise<InventoryLevel> {
    return apiConfig.httpClient.get<InventoryLevel>(spaceRecordPath(params.space_id, collection, params.id), options);
  },

  getAtLocation(params: GetInventoryLevelAtLocationParams, options?: RequestOptions): Promise<InventoryLevel> {
    const { space_id, ...query } = params;
    return apiConfig.httpClient.get<InventoryLevel>(spacePath(space_id, `${collection}/at-location`), { ...options, params: query });
  },

  findStock(params: FindInventoryLevelsParams, options?: RequestOptions): Promise<PaginatedResponse<InventoryStockLevel>> {
    const { space_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<InventoryStockLevel>>(spacePath(space_id, `${collection}/stock`), {
      ...options,
      params: query,
    });
  },

  setAside(params: ChangeSetAsideParams, options?: RequestOptions): Promise<InventoryLevel> {
    requireId(params.change_id, "change");
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.post<InventoryLevel>(`${spaceRecordPath(space_id, collection, id)}/set-aside`, body, options);
  },

  makeAvailable(params: ChangeSetAsideParams, options?: RequestOptions): Promise<InventoryLevel> {
    requireId(params.change_id, "change");
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.post<InventoryLevel>(`${spaceRecordPath(space_id, collection, id)}/make-available`, body, options);
  },

  move(params: MoveInventoryParams, options?: RequestOptions): Promise<InventoryLevel> {
    requireId(params.change_id, "change");
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.post<InventoryLevel>(`${spaceRecordPath(space_id, collection, id)}/move`, body, options);
  },

  receiveMove(params: ReceiveStockMoveParams, options?: RequestOptions): Promise<InventoryLevel> {
    requireId(params.change_id, "change");
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.post<InventoryLevel>(`${spaceRecordPath(space_id, collection, id)}/incoming`, body, options);
  },

  useInVisit(params: UseInventoryLevelInVisitParams, options?: RequestOptions): Promise<InventoryLevel> {
    requireId(params.change_id, "change");
    requireId(params.order_id, "order");
    requireId(params.order_line_id, "order line");
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.post<InventoryLevel>(`${spaceRecordPath(space_id, collection, id)}/use-in-visit`, body, options);
  },

  remove(params: RemoveInventoryLevelParams, options?: RequestOptions): Promise<DeletedResponse> {
    return apiConfig.httpClient.delete<DeletedResponse>(spaceRecordPath(params.space_id, collection, params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },
});
