import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  CreateMarketParams,
  DeleteMarketParams,
  Market,
  MarketFindParams,
  TenantRecordByKeyParams,
  TenantRecordParams,
  UpdateMarketParams,
} from "../types/market";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, tenantPath, tenantRecordPath } from "./paths";

export const createMarketApi = (apiConfig: ApiConfig) => ({
  find(params: MarketFindParams, options?: RequestOptions): Promise<PaginatedResponse<Market>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<Market>>(tenantPath(space_id, "markets/query"), body, options);
  },

  get(params: TenantRecordParams, options?: RequestOptions): Promise<Market> {
    return apiConfig.httpClient.get<Market>(tenantRecordPath(params.space_id, "markets", params.id), options);
  },

  getByKey(params: TenantRecordByKeyParams, options?: RequestOptions): Promise<Market> {
    return apiConfig.httpClient.get<Market>(tenantPath(params.space_id, `markets/by-key/${segment(params.key)}`), options);
  },

  create(params: CreateMarketParams, options?: RequestOptions): Promise<Market> {
    requireId(params.id, "market");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<Market>(tenantPath(space_id, "markets"), body, options);
  },

  update(params: UpdateMarketParams, options?: RequestOptions): Promise<Market> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<Market>(tenantRecordPath(space_id, "markets", id), body, options);
  },

  delete(params: DeleteMarketParams, options?: RequestOptions): Promise<Market> {
    return apiConfig.httpClient.delete<Market>(tenantRecordPath(params.space_id, "markets", params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },
});
