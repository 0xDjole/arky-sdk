import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  ActOnFulfillmentJobParams,
  ActOnFulfillmentParams,
  CreateFulfillmentParams,
  Fulfillment,
  FulfillmentFindParams,
  FulfillmentJob,
  FulfillmentJobFindParams,
  FulfillmentJobItem,
  FulfillmentRouting,
  GetFulfillmentJobParams,
  GetFulfillmentParams,
  GetFulfillmentRoutingParams,
  GetMinimumProgressParams,
  MarkFulfillmentDeliveredParams,
  MinimumProgress,
  PickupCash,
  RecordPickupCashParams,
  UpdateFulfillmentRoutingParams,
  UpdateFulfillmentTrackingParams,
} from "../types/fulfillment";
import type { Payment } from "../types/payment";
import type { FulfillmentUnitSlots, GetFulfillmentUnitSlotsParams } from "../types/fulfillmentUnitSelection";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { tenantPath, tenantRecordPath } from "./paths";

export const createFulfillmentRoutingApi = (apiConfig: ApiConfig) => ({
  get(params: GetFulfillmentRoutingParams, options?: RequestOptions): Promise<FulfillmentRouting> {
    return apiConfig.httpClient.get<FulfillmentRouting>(tenantPath(params.space_id, "fulfillment-routing"), options);
  },

  update(params: UpdateFulfillmentRoutingParams, options?: RequestOptions): Promise<FulfillmentRouting> {
    const { space_id, ...body } = params;
    return apiConfig.httpClient.put<FulfillmentRouting>(tenantPath(space_id, "fulfillment-routing"), body, options);
  },
});

export const createFulfillmentJobApi = (apiConfig: ApiConfig) => {
  const jobPath = (tenantId: string, id: string) => tenantRecordPath(tenantId, "fulfillment-jobs", id);
  return {
    find(params: FulfillmentJobFindParams, options?: RequestOptions): Promise<PaginatedResponse<FulfillmentJob>> {
      checkFlatQuery(params);
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<PaginatedResponse<FulfillmentJob>>(
        tenantPath(space_id, "fulfillment-jobs/query"),
        body,
        options,
      );
    },

    get(params: GetFulfillmentJobParams, options?: RequestOptions): Promise<FulfillmentJob> {
      return apiConfig.httpClient.get<FulfillmentJob>(jobPath(params.space_id, params.fulfillment_job_id), options);
    },

    findItems(params: GetFulfillmentJobParams, options?: RequestOptions): Promise<FulfillmentJobItem[]> {
      return apiConfig.httpClient.get<FulfillmentJobItem[]>(`${jobPath(params.space_id, params.fulfillment_job_id)}/items`, options);
    },

    getUnitSlots(params: GetFulfillmentUnitSlotsParams, options?: RequestOptions): Promise<FulfillmentUnitSlots> {
      const { space_id, fulfillment_job_id, ...body } = params;
      return apiConfig.httpClient.post<FulfillmentUnitSlots>(`${jobPath(space_id, fulfillment_job_id)}/unit-slots`, body, options);
    },

    execute(params: ActOnFulfillmentJobParams, options?: RequestOptions): Promise<FulfillmentJob> {
      if (params.command.type === "split") requireId(params.command.fulfillment_job_id, "fulfillment job");
      return apiConfig.httpClient.post<FulfillmentJob>(
        `${jobPath(params.space_id, params.fulfillment_job_id)}/execute`,
        { expected_updated_at: params.expected_updated_at, command: params.command },
        options,
      );
    },

    getPickupCash(params: GetFulfillmentJobParams, options?: RequestOptions): Promise<PickupCash | null> {
      return apiConfig.httpClient.get<PickupCash | null>(
        `${jobPath(params.space_id, params.fulfillment_job_id)}/cash-collections`,
        options,
      );
    },

    recordPickupCash(params: RecordPickupCashParams, options?: RequestOptions): Promise<Payment> {
      requireId(params.id, "payment");
      return apiConfig.httpClient.post<Payment>(
        `${jobPath(params.space_id, params.fulfillment_job_id)}/cash-collections`,
        {
          id: params.id,
          expected_job_updated_at: params.expected_job_updated_at,
          fiscal_device_id: params.fiscal_device_id,
          money: params.money,
          reference: params.reference,
          ...(params.cashier_name !== undefined ? { cashier_name: params.cashier_name } : {}),
        },
        options,
      );
    },
  };
};

export const createFulfillmentApi = (apiConfig: ApiConfig) => {
  const fulfillmentPath = (tenantId: string, id: string) => tenantRecordPath(tenantId, "fulfillments", id);
  return {
    find(params: FulfillmentFindParams, options?: RequestOptions): Promise<PaginatedResponse<Fulfillment>> {
      checkFlatQuery(params);
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<PaginatedResponse<Fulfillment>>(
        tenantPath(space_id, "fulfillments/query"),
        body,
        options,
      );
    },

    get(params: GetFulfillmentParams, options?: RequestOptions): Promise<Fulfillment> {
      return apiConfig.httpClient.get<Fulfillment>(fulfillmentPath(params.space_id, params.fulfillment_id), options);
    },

    create(params: CreateFulfillmentParams, options?: RequestOptions): Promise<Fulfillment> {
      requireId(params.id, "fulfillment");
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<Fulfillment>(tenantPath(space_id, "fulfillments"), body, options);
    },

    execute(params: ActOnFulfillmentParams, options?: RequestOptions): Promise<Fulfillment> {
      return apiConfig.httpClient.post<Fulfillment>(
        `${fulfillmentPath(params.space_id, params.fulfillment_id)}/execute`,
        {
          expected_updated_at: params.expected_updated_at,
          command: params.command,
          fiscal_device_id: params.fiscal_device_id,
          ...(params.cashier_name !== undefined ? { cashier_name: params.cashier_name } : {}),
        },
        options,
      );
    },

    updateTracking(params: UpdateFulfillmentTrackingParams, options?: RequestOptions): Promise<Fulfillment> {
      const { space_id, fulfillment_id, ...body } = params;
      return apiConfig.httpClient.post<Fulfillment>(`${fulfillmentPath(space_id, fulfillment_id)}/tracking`, body, options);
    },

    markDelivered(params: MarkFulfillmentDeliveredParams, options?: RequestOptions): Promise<Fulfillment> {
      const { space_id, fulfillment_id, ...body } = params;
      return apiConfig.httpClient.post<Fulfillment>(`${fulfillmentPath(space_id, fulfillment_id)}/delivered`, body, options);
    },
  };
};

export const createMinimumProgressApi = (apiConfig: ApiConfig) => ({
  get(params: GetMinimumProgressParams, options?: RequestOptions): Promise<MinimumProgress> {
    const { space_id, ...query } = params;
    return apiConfig.httpClient.get<MinimumProgress>(tenantPath(space_id, "minimum-progress"), { ...options, params: query });
  },
});
