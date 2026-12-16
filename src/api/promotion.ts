import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  CreatePromotionCodeBatchParams,
  CreatePromotionCodeParams,
  CreatePromotionParams,
  DeletePromotionCodeParams,
  DeletePromotionParams,
  GetPromotionByKeyParams,
  GetPromotionCodeByCodeParams,
  GetPromotionCodeParams,
  GetPromotionParams,
  Promotion,
  PromotionCode,
  PromotionCodeFindParams,
  PromotionFindParams,
  UpdatePromotionCodeParams,
  UpdatePromotionParams,
} from "../types/promotion";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, tenantPath, tenantRecordPath } from "./paths";

export const createPromotionApi = (apiConfig: ApiConfig) => ({
  find(params: PromotionFindParams, options?: RequestOptions): Promise<PaginatedResponse<Promotion>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<Promotion>>(tenantPath(space_id, "promotions/query"), body, options);
  },

  get(params: GetPromotionParams, options?: RequestOptions): Promise<Promotion> {
    return apiConfig.httpClient.get<Promotion>(tenantRecordPath(params.space_id, "promotions", params.id), options);
  },

  getByKey(params: GetPromotionByKeyParams, options?: RequestOptions): Promise<Promotion> {
    return apiConfig.httpClient.get<Promotion>(
      tenantPath(params.space_id, `promotions/by-key/${segment(params.key)}`),
      options,
    );
  },

  create(params: CreatePromotionParams, options?: RequestOptions): Promise<Promotion> {
    requireId(params.id, "promotion");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<Promotion>(tenantPath(space_id, "promotions"), body, options);
  },

  update(params: UpdatePromotionParams, options?: RequestOptions): Promise<Promotion> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<Promotion>(tenantRecordPath(space_id, "promotions", id), body, options);
  },

  delete(params: DeletePromotionParams, options?: RequestOptions): Promise<Promotion> {
    return apiConfig.httpClient.delete<Promotion>(
      tenantRecordPath(params.space_id, "promotions", params.id),
      { ...options, params: { expected_updated_at: params.expected_updated_at } },
    );
  },
});

export const createPromotionCodeApi = (apiConfig: ApiConfig) => ({
  find(params: PromotionCodeFindParams, options?: RequestOptions): Promise<PaginatedResponse<PromotionCode>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<PromotionCode>>(
      tenantPath(space_id, "promotion-codes/query"),
      body,
      options,
    );
  },

  get(params: GetPromotionCodeParams, options?: RequestOptions): Promise<PromotionCode> {
    return apiConfig.httpClient.get<PromotionCode>(tenantRecordPath(params.space_id, "promotion-codes", params.id), options);
  },

  getByCode(params: GetPromotionCodeByCodeParams, options?: RequestOptions): Promise<PromotionCode> {
    return apiConfig.httpClient.get<PromotionCode>(
      tenantPath(params.space_id, `promotion-codes/by-code/${segment(params.code)}`),
      options,
    );
  },

  create(params: CreatePromotionCodeParams, options?: RequestOptions): Promise<PromotionCode> {
    requireId(params.id, "promotion code");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PromotionCode>(tenantPath(space_id, "promotion-codes"), body, options);
  },

  createBatch(params: CreatePromotionCodeBatchParams, options?: RequestOptions): Promise<PromotionCode[]> {
    for (const code of params.codes) requireId(code.id, "promotion code");
    return apiConfig.httpClient.post<PromotionCode[]>(
      `${tenantRecordPath(params.space_id, "promotions", params.promotion_id)}/codes/batch`,
      { codes: params.codes },
      options,
    );
  },

  update(params: UpdatePromotionCodeParams, options?: RequestOptions): Promise<PromotionCode> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<PromotionCode>(tenantRecordPath(space_id, "promotion-codes", id), body, options);
  },

  delete(params: DeletePromotionCodeParams, options?: RequestOptions): Promise<PromotionCode> {
    return apiConfig.httpClient.delete<PromotionCode>(
      tenantRecordPath(params.space_id, "promotion-codes", params.id),
      { ...options, params: { expected_updated_at: params.expected_updated_at } },
    );
  },
});
