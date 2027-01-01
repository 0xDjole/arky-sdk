import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type { OrderCredit } from "../types/orderCredit";
import type {
  ActOnReturnParams,
  CancelReturnParams,
  StorefrontReturn,
  CreateReturnParams,
  FindReturnsByOrderParams,
  FindReturnsByRentalParams,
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
  ReturnListItem,
  UpdateReturnTrackingsParams,
} from "../types/return";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, spacePath, spaceRecordPath } from "./paths";

export interface FindAdminRentalReturnOptionsParams {
  space_id: string;
  rental_id: string;
  limit?: number;
  cursor?: string | null;
}

export const createReturnApi = (apiConfig: ApiConfig) => {
  const returnPath = (spaceId: string, id: string) => spaceRecordPath(spaceId, "returns", id);
  return {
    find(params: ReturnFindParams, options?: RequestOptions): Promise<PaginatedResponse<ReturnListItem>> {
      checkFlatQuery(params);
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<PaginatedResponse<ReturnListItem>>(spacePath(space_id, "returns/query"), body, options);
    },

    findByOrder(params: FindReturnsByOrderParams, options?: RequestOptions): Promise<PaginatedResponse<ReturnListItem>> {
      const { space_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<ReturnListItem>>(spacePath(space_id, "returns/by-source"), {
        ...options,
        params: query,
      });
    },

    findByRental(params: FindReturnsByRentalParams, options?: RequestOptions): Promise<PaginatedResponse<ReturnListItem>> {
      const { space_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<ReturnListItem>>(spacePath(space_id, "returns/by-source"), {
        ...options,
        params: query,
      });
    },

    get(params: GetReturnParams, options?: RequestOptions): Promise<ReturnDetail> {
      return apiConfig.httpClient.get<ReturnDetail>(returnPath(params.space_id, params.return_id), options);
    },

    async create(params: CreateReturnParams, options?: RequestOptions): Promise<Return> {
      requireId(params.id, "return");
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<Return>(spacePath(space_id, "returns"), body, options);
    },

    cancel(params: CancelReturnParams, options?: RequestOptions): Promise<StorefrontReturn> {
      return apiConfig.httpClient.post<StorefrontReturn>(
        `${returnPath(params.space_id, params.id)}/cancel`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    updateTrackings(params: UpdateReturnTrackingsParams, options?: RequestOptions): Promise<StorefrontReturn> {
      return apiConfig.httpClient.post<StorefrontReturn>(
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
        `${spaceRecordPath(params.space_id, "orders", params.order_id)}/return-options`,
        options,
      );
    },

    findRentalOptions(
      params: FindAdminRentalReturnOptionsParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<RentalReturnUnitOption>> {
      const { space_id, rental_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<RentalReturnUnitOption>>(
        `${spaceRecordPath(space_id, "rentals", rental_id)}/return-options`,
        { ...options, params: query },
      );
    },

    execute(params: ActOnReturnParams, options?: RequestOptions): Promise<Return> {
      const command = params.command;
      if ((command.type === "approve" || command.type === "decline") && typeof command.notify_party !== "boolean") {
        throw new TypeError("A return approval or decline requires an explicit notification choice");
      }
      if (command.type === "dispose") requireId(command.change_id, "change");
      return apiConfig.httpClient.post<Return>(
        `${returnPath(params.space_id, params.return_id)}/command`,
        { expected_updated_at: params.expected_updated_at, command: params.command },
        options,
      );
    },

    credit(params: ReduceReturnParams, options?: RequestOptions): Promise<OrderCredit> {
      requireId(params.id, "credit");
      return apiConfig.httpClient.post<OrderCredit>(
        `${returnPath(params.space_id, params.return_id)}/credit`,
        {
          id: params.id,
          expected_updated_at: params.expected_updated_at,
          ...(params.fiscal_device_id !== undefined ? { fiscal_device_id: params.fiscal_device_id } : {}),
          ...(params.cashier_name !== undefined ? { cashier_name: params.cashier_name } : {}),
          ...(params.cashier_tax_id !== undefined ? { cashier_tax_id: params.cashier_tax_id } : {}),
        },
        options,
      );
    },
  };
};
