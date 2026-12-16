import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type { OrderReduction } from "../types/orderReduction";
import type {
  ActOnReturnParams,
  ClientCancelReturnParams,
  ClientReturn,
  ClientUpdateReturnTrackingsParams,
  CreateReturnParams,
  GetOrderReturnOptionsParams,
  GetReturnInspectionUnitParams,
  GetReturnParams,
  OrderReturnOptions,
  ReduceReturnParams,
  RentalReturnUnitOption,
  Return,
  ReturnDestinationOptions,
  ReturnDetail,
  ReturnFindParams,
  ReturnInspectionUnit,
} from "../types/return";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, tenantPath, tenantRecordPath } from "./paths";

export interface FindAdminRentalReturnOptionsParams {
  space_id: string;
  rental_id: string;
  limit?: number;
  cursor?: string | null;
}

export const createReturnApi = (apiConfig: ApiConfig) => {
  const returnPath = (tenantId: string, id: string) => tenantRecordPath(tenantId, "returns", id);
  return {
    find(params: ReturnFindParams, options?: RequestOptions): Promise<PaginatedResponse<Return>> {
      checkFlatQuery(params);
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<PaginatedResponse<Return>>(tenantPath(space_id, "returns/query"), body, options);
    },

    get(params: GetReturnParams, options?: RequestOptions): Promise<ReturnDetail> {
      return apiConfig.httpClient.get<ReturnDetail>(returnPath(params.space_id, params.return_id), options);
    },

    async create(params: CreateReturnParams, options?: RequestOptions): Promise<Return> {
      requireId(params.id, "return");
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<Return>(tenantPath(space_id, "returns"), body, options);
    },

    cancel(params: ClientCancelReturnParams, options?: RequestOptions): Promise<ClientReturn> {
      return apiConfig.httpClient.post<ClientReturn>(
        `${returnPath(params.space_id, params.id)}/cancel`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    updateTrackings(params: ClientUpdateReturnTrackingsParams, options?: RequestOptions): Promise<ClientReturn> {
      return apiConfig.httpClient.post<ClientReturn>(
        `${returnPath(params.space_id, params.id)}/trackings`,
        { expected_updated_at: params.expected_updated_at, trackings: params.trackings },
        options,
      );
    },

    getDestinationOptions(params: GetReturnParams, options?: RequestOptions): Promise<ReturnDestinationOptions> {
      return apiConfig.httpClient.get<ReturnDestinationOptions>(
        `${returnPath(params.space_id, params.return_id)}/destination-options`,
        options,
      );
    },

    getInspectionUnit(params: GetReturnInspectionUnitParams, options?: RequestOptions): Promise<ReturnInspectionUnit> {
      return apiConfig.httpClient.get<ReturnInspectionUnit>(
        `${returnPath(params.space_id, params.return_id)}/inspection-units/${segment(params.inventory_unit_id)}`,
        options,
      );
    },

    getOrderOptions(params: GetOrderReturnOptionsParams, options?: RequestOptions): Promise<OrderReturnOptions> {
      return apiConfig.httpClient.get<OrderReturnOptions>(
        `${tenantRecordPath(params.space_id, "orders", params.order_id)}/return-options`,
        options,
      );
    },

    findRentalOptions(
      params: FindAdminRentalReturnOptionsParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<RentalReturnUnitOption>> {
      const { space_id, rental_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<RentalReturnUnitOption>>(
        `${tenantRecordPath(space_id, "rentals", rental_id)}/return-options`,
        { ...options, params: query },
      );
    },

    execute(params: ActOnReturnParams, options?: RequestOptions): Promise<Return> {
      const command = params.command;
      if ((command.type === "approve" || command.type === "decline") && typeof command.notify_user !== "boolean") {
        throw new TypeError("A return approval or decline requires an explicit user email choice");
      }
      if (command.type === "dispose") requireId(command.action_id, "action");
      return apiConfig.httpClient.post<Return>(
        `${returnPath(params.space_id, params.return_id)}/execute`,
        { expected_updated_at: params.expected_updated_at, command: params.command },
        options,
      );
    },

    reduction(params: ReduceReturnParams, options?: RequestOptions): Promise<OrderReduction> {
      requireId(params.id, "credit");
      return apiConfig.httpClient.post<OrderReduction>(
        `${returnPath(params.space_id, params.return_id)}/reduction`,
        { id: params.id, expected_updated_at: params.expected_updated_at, ...(params.cashier_name !== undefined ? { cashier_name: params.cashier_name } : {}) },
        options,
      );
    },
  };
};
