import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  CancelPaymentMethodSetupParams,
  FindPaymentMethodsParams,
  GetPaymentMethodParams,
  PaymentMethod,
  PaymentMethodSetupStart,
  RequestPaymentMethodSetupParams,
  RevokePaymentMethodParams,
} from "../types/payment";
import { requireId } from "../utils/ids";
import { tenantPath, tenantRecordPath } from "./paths";

const collection = "payment-methods";

export const createPaymentMethodApi = (apiConfig: ApiConfig) => {
  const methodPath = (spaceId: string, id: string) => tenantRecordPath(spaceId, collection, id);

  return {
    find(params: FindPaymentMethodsParams, options?: RequestOptions): Promise<PaginatedResponse<PaymentMethod>> {
      return apiConfig.httpClient.get<PaginatedResponse<PaymentMethod>>(tenantPath(params.space_id, collection), {
        ...options,
        params: {
          identity_id: params.identity_id,
          company_id: params.company_id,
          company_location_id: params.company_location_id,
          payment_option_id: params.payment_option_id,
          limit: params.limit,
          cursor: params.cursor,
        },
      });
    },

    get(params: GetPaymentMethodParams, options?: RequestOptions): Promise<PaymentMethod> {
      return apiConfig.httpClient.get<PaymentMethod>(methodPath(params.space_id, params.id), options);
    },

    requestSetup(params: RequestPaymentMethodSetupParams, options?: RequestOptions): Promise<PaymentMethod> {
      requireId(params.id, "payment method");
      return apiConfig.httpClient.post<PaymentMethod>(
        tenantPath(params.space_id, `${collection}/setup`),
        {
          id: params.id,
          party: params.party,
          payment_option_id: params.payment_option_id,
          language: params.language,
          terms: params.terms,
          accept_storage_and_off_session_use: params.accept_storage_and_off_session_use,
        },
        options,
      );
    },

    startSetup(params: GetPaymentMethodParams, options?: RequestOptions): Promise<PaymentMethodSetupStart> {
      return apiConfig.httpClient.post<PaymentMethodSetupStart>(
        `${methodPath(params.space_id, params.id)}/setup/start`,
        undefined,
        options,
      );
    },

    completeSetup(params: GetPaymentMethodParams, options?: RequestOptions): Promise<PaymentMethod> {
      return apiConfig.httpClient.post<PaymentMethod>(
        `${methodPath(params.space_id, params.id)}/setup/complete`,
        undefined,
        options,
      );
    },

    cancelSetup(params: CancelPaymentMethodSetupParams, options?: RequestOptions): Promise<PaymentMethod> {
      return apiConfig.httpClient.post<PaymentMethod>(
        `${methodPath(params.space_id, params.id)}/setup/cancel`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    revoke(params: RevokePaymentMethodParams, options?: RequestOptions): Promise<PaymentMethod> {
      return apiConfig.httpClient.post<PaymentMethod>(
        `${methodPath(params.space_id, params.id)}/revoke`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },
  };
};
