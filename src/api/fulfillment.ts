import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  ActOnFulfillmentParams,
  FindFulfillmentsByOrderParams,
  FindFulfillmentsByRentalParams,
  Fulfillment,
  FulfillmentFindParams,
  FulfillmentItem,
  GetFulfillmentParams,
  GetMinimumProgressParams,
  MarkFulfillmentDeliveredParams,
  MinimumProgress,
  PickupCash,
  RecordPickupCashParams,
  UndoFulfillmentDispatchParams,
  UpdateFulfillmentTrackingParams,
} from "../types/fulfillment";
import type { FulfillmentUnitSlots, GetFulfillmentUnitSlotsParams } from "../types/fulfillmentUnitSelection";
import type { Payment } from "../types/payment";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { spacePath, spaceRecordPath } from "./paths";

export const createFulfillmentApi = (apiConfig: ApiConfig) => {
  const fulfillmentPath = (params: { space_id: string; fulfillment_id: string }) =>
    spaceRecordPath(params.space_id, "fulfillments", params.fulfillment_id);
  return {
    find(params: FulfillmentFindParams, options?: RequestOptions): Promise<PaginatedResponse<Fulfillment>> {
      checkFlatQuery(params);
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<PaginatedResponse<Fulfillment>>(
        spacePath(space_id, "fulfillments/query"),
        body,
        options,
      );
    },

    findByOrder(params: FindFulfillmentsByOrderParams, options?: RequestOptions): Promise<PaginatedResponse<Fulfillment>> {
      const { space_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<Fulfillment>>(spacePath(space_id, "fulfillments/by-source"), {
        ...options,
        params: query,
      });
    },

    findByRental(params: FindFulfillmentsByRentalParams, options?: RequestOptions): Promise<PaginatedResponse<Fulfillment>> {
      const { space_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<Fulfillment>>(spacePath(space_id, "fulfillments/by-source"), {
        ...options,
        params: query,
      });
    },

    get(params: GetFulfillmentParams, options?: RequestOptions): Promise<Fulfillment> {
      return apiConfig.httpClient.get<Fulfillment>(fulfillmentPath(params), options);
    },

    findItems(params: GetFulfillmentParams, options?: RequestOptions): Promise<FulfillmentItem[]> {
      return apiConfig.httpClient.get<FulfillmentItem[]>(`${fulfillmentPath(params)}/items`, options);
    },

    getUnitSlots(params: GetFulfillmentUnitSlotsParams, options?: RequestOptions): Promise<FulfillmentUnitSlots> {
      const { space_id, fulfillment_id, ...body } = params;
      return apiConfig.httpClient.post<FulfillmentUnitSlots>(
        `${fulfillmentPath({ space_id, fulfillment_id })}/unit-slots`,
        body,
        options,
      );
    },

    execute(params: ActOnFulfillmentParams, options?: RequestOptions): Promise<Fulfillment> {
      if (params.command.type === "split") requireId(params.command.fulfillment_id, "fulfillment");
      return apiConfig.httpClient.post<Fulfillment>(
        `${fulfillmentPath(params)}/command`,
        {
          expected_updated_at: params.expected_updated_at,
          command: params.command,
          fiscal_device_id: params.fiscal_device_id,
          ...(params.cashier_name !== undefined ? { cashier_name: params.cashier_name } : {}),
          ...(params.cashier_tax_id !== undefined ? { cashier_tax_id: params.cashier_tax_id } : {}),
        },
        options,
      );
    },

    updateTracking(params: UpdateFulfillmentTrackingParams, options?: RequestOptions): Promise<Fulfillment> {
      return apiConfig.httpClient.post<Fulfillment>(
        `${fulfillmentPath(params)}/tracking`,
        { expected_updated_at: params.expected_updated_at, trackings: params.trackings },
        options,
      );
    },

    undoDispatch(params: UndoFulfillmentDispatchParams, options?: RequestOptions): Promise<Fulfillment> {
      return apiConfig.httpClient.post<Fulfillment>(
        `${fulfillmentPath(params)}/undo-dispatch`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    markDelivered(params: MarkFulfillmentDeliveredParams, options?: RequestOptions): Promise<Fulfillment> {
      return apiConfig.httpClient.post<Fulfillment>(
        `${fulfillmentPath(params)}/delivered`,
        {
          expected_updated_at: params.expected_updated_at,
          delivered_at: params.delivered_at,
          notify_party: params.notify_party,
        },
        options,
      );
    },

    getPickupCash(params: GetFulfillmentParams, options?: RequestOptions): Promise<PickupCash | null> {
      return apiConfig.httpClient.get<PickupCash | null>(`${fulfillmentPath(params)}/cash-collections`, options);
    },

    recordPickupCash(params: RecordPickupCashParams, options?: RequestOptions): Promise<Payment> {
      requireId(params.id, "payment");
      return apiConfig.httpClient.post<Payment>(
        `${fulfillmentPath(params)}/cash-collections`,
        {
          id: params.id,
          expected_fulfillment_updated_at: params.expected_fulfillment_updated_at,
          fiscal_device_id: params.fiscal_device_id,
          money: params.money,
          reference: params.reference,
          ...(params.cashier_name !== undefined ? { cashier_name: params.cashier_name } : {}),
          ...(params.cashier_tax_id !== undefined ? { cashier_tax_id: params.cashier_tax_id } : {}),
        },
        options,
      );
    },
  };
};

export const createMinimumProgressApi = (apiConfig: ApiConfig) => ({
  get(params: GetMinimumProgressParams, options?: RequestOptions): Promise<MinimumProgress> {
    const { space_id, ...query } = params;
    return apiConfig.httpClient.get<MinimumProgress>(spacePath(space_id, "minimum-progress"), { ...options, params: query });
  },
});
