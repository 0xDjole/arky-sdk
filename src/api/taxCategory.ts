import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type {
  CreateTaxCategoryParams,
  DeleteTaxCategoryParams,
  TaxCategory,
  TaxCategoryFindParams,
  UpdateTaxCategoryParams,
} from "../types/tax";
import type { TenantRecordByKeyParams, TenantRecordParams } from "../types/market";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, tenantPath, tenantRecordPath } from "./paths";

const collection = "tax-categories";

export const createTaxCategoryApi = (apiConfig: ApiConfig) => ({
  find(params: TaxCategoryFindParams, options?: RequestOptions): Promise<PaginatedResponse<TaxCategory>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<TaxCategory>>(
      tenantPath(space_id, `${collection}/query`),
      body,
      options,
    );
  },

  get(params: TenantRecordParams, options?: RequestOptions): Promise<TaxCategory> {
    return apiConfig.httpClient.get<TaxCategory>(tenantRecordPath(params.space_id, collection, params.id), options);
  },

  getByKey(params: TenantRecordByKeyParams, options?: RequestOptions): Promise<TaxCategory> {
    return apiConfig.httpClient.get<TaxCategory>(tenantPath(params.space_id, `${collection}/by-key/${segment(params.key)}`), options);
  },

  create(params: CreateTaxCategoryParams, options?: RequestOptions): Promise<TaxCategory> {
    requireId(params.id, "tax category");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<TaxCategory>(tenantPath(space_id, collection), body, options);
  },

  update(params: UpdateTaxCategoryParams, options?: RequestOptions): Promise<TaxCategory> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<TaxCategory>(tenantRecordPath(space_id, collection, id), body, options);
  },

  delete(params: DeleteTaxCategoryParams, options?: RequestOptions): Promise<DeletedResponse> {
    return apiConfig.httpClient.delete<DeletedResponse>(tenantRecordPath(params.space_id, collection, params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },
});
