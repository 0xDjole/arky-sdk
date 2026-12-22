import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  CreateCardPaymentOptionParams,
  CreatePaymentOptionParams,
  GetPaymentOptionByKeyParams,
  GetPaymentOptionParams,
  PaymentOption,
  PaymentOptionFindParams,
  UpdatePaymentOptionParams,
} from "../types/payment";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, spacePath, spaceRecordPath } from "./paths";

const collection = "payment-options";

export const createPaymentOptionApi = (apiConfig: ApiConfig) => {
  const createCard = (route: string, params: CreateCardPaymentOptionParams, options?: RequestOptions) => {
    requireId(params.id, "payment option");
    return apiConfig.httpClient.post<PaymentOption>(spacePath(params.space_id, `${collection}/${route}`), {
      provider_id: params.provider_id,
      id: params.id,
      key: params.key,
      fields: params.fields,
      status: params.status,
      saved_card_terms: params.saved_card_terms,
    }, options);
  };

  return {
    find(params: PaymentOptionFindParams, options?: RequestOptions): Promise<PaginatedResponse<PaymentOption>> {
      checkFlatQuery(params);
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<PaginatedResponse<PaymentOption>>(
        spacePath(space_id, `${collection}/query`),
        body,
        options,
      );
    },

    get(params: GetPaymentOptionParams, options?: RequestOptions): Promise<PaymentOption> {
      return apiConfig.httpClient.get<PaymentOption>(spaceRecordPath(params.space_id, collection, params.id), options);
    },

    getByKey(params: GetPaymentOptionByKeyParams, options?: RequestOptions): Promise<PaymentOption> {
      return apiConfig.httpClient.get<PaymentOption>(
        spacePath(params.space_id, `${collection}/key/${segment(params.key)}`),
        options,
      );
    },

    create(params: CreatePaymentOptionParams, options?: RequestOptions): Promise<PaymentOption> {
      requireId(params.id, "payment option");
      return apiConfig.httpClient.post<PaymentOption>(spacePath(params.space_id, collection), {
        id: params.id,
        key: params.key,
        fields: params.fields,
        type: params.type,
        status: params.status,
      }, options);
    },

    createStripe(params: CreateCardPaymentOptionParams, options?: RequestOptions): Promise<PaymentOption> {
      return createCard("stripe", params, options);
    },

    createMonri(params: CreateCardPaymentOptionParams, options?: RequestOptions): Promise<PaymentOption> {
      return createCard("monri", params, options);
    },

    createSimulatedStripe(params: CreateCardPaymentOptionParams, options?: RequestOptions): Promise<PaymentOption> {
      return createCard("simulated-stripe", params, options);
    },

    createSimulatedMonri(params: CreateCardPaymentOptionParams, options?: RequestOptions): Promise<PaymentOption> {
      return createCard("simulated-monri", params, options);
    },

    update(params: UpdatePaymentOptionParams, options?: RequestOptions): Promise<PaymentOption> {
      return apiConfig.httpClient.put<PaymentOption>(spaceRecordPath(params.space_id, collection, params.id), {
        expected_updated_at: params.expected_updated_at,
        fields: params.fields,
        status: params.status,
        saved_card_terms: params.saved_card_terms,
      }, options);
    },
  };
};
