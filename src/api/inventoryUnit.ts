import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  AllocateInventoryUnitParams,
  ChangeInventoryUnitSetAsideParams,
  CorrectInventoryUnitSerialParams,
  GetInventoryUnitParams,
  InventoryUnit,
  InventoryUnitFindParams,
  MoveInventoryUnitParams,
  ReceiveInventoryUnitParams,
  UnassignInventoryUnitParams,
  WriteOffInventoryUnitParams,
} from "../types/inventory";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { tenantPath, tenantRecordPath } from "./paths";

const collection = "inventory-units";

export const createInventoryUnitApi = (apiConfig: ApiConfig) => ({
  find(params: InventoryUnitFindParams, options?: RequestOptions): Promise<PaginatedResponse<InventoryUnit>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<InventoryUnit>>(
      tenantPath(space_id, `${collection}/query`),
      body,
      options,
    );
  },

  receive(params: ReceiveInventoryUnitParams, options?: RequestOptions): Promise<InventoryUnit> {
    requireId(params.id, "inventory unit");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<InventoryUnit>(tenantPath(space_id, collection), body, options);
  },

  get(params: GetInventoryUnitParams, options?: RequestOptions): Promise<InventoryUnit> {
    return apiConfig.httpClient.get<InventoryUnit>(tenantRecordPath(params.space_id, collection, params.id), options);
  },

  allocate(params: AllocateInventoryUnitParams, options?: RequestOptions): Promise<InventoryUnit> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.post<InventoryUnit>(`${tenantRecordPath(space_id, collection, id)}/allocate`, body, options);
  },

  unassign(params: UnassignInventoryUnitParams, options?: RequestOptions): Promise<InventoryUnit> {
    return apiConfig.httpClient.post<InventoryUnit>(
      `${tenantRecordPath(params.space_id, collection, params.id)}/unassign`,
      { expected_updated_at: params.expected_updated_at },
      options,
    );
  },

  setAside(params: ChangeInventoryUnitSetAsideParams, options?: RequestOptions): Promise<InventoryUnit> {
    requireId(params.action_id, "action");
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.post<InventoryUnit>(`${tenantRecordPath(space_id, collection, id)}/set-aside`, body, options);
  },

  makeAvailable(params: ChangeInventoryUnitSetAsideParams, options?: RequestOptions): Promise<InventoryUnit> {
    requireId(params.action_id, "action");
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.post<InventoryUnit>(`${tenantRecordPath(space_id, collection, id)}/make-available`, body, options);
  },

  move(params: MoveInventoryUnitParams, options?: RequestOptions): Promise<InventoryUnit> {
    requireId(params.action_id, "action");
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.post<InventoryUnit>(`${tenantRecordPath(space_id, collection, id)}/move`, body, options);
  },

  writeOff(params: WriteOffInventoryUnitParams, options?: RequestOptions): Promise<InventoryUnit> {
    requireId(params.action_id, "action");
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.post<InventoryUnit>(`${tenantRecordPath(space_id, collection, id)}/write-off`, body, options);
  },

  correctSerial(params: CorrectInventoryUnitSerialParams, options?: RequestOptions): Promise<InventoryUnit> {
    return apiConfig.httpClient.post<InventoryUnit>(
      `${tenantRecordPath(params.space_id, collection, params.id)}/correct-serial`,
      { manufacturer_serial: params.manufacturer_serial, expected_updated_at: params.expected_updated_at },
      options,
    );
  },
});
