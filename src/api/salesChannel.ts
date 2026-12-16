import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  CreateSalesChannelParams,
  DeleteSalesChannelParams,
  SalesChannel,
  SalesChannelFindParams,
  TenantRecordByKeyParams,
  TenantRecordParams,
  UpdateSalesChannelParams,
} from "../types/market";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, tenantPath, tenantRecordPath } from "./paths";

const collection = "sales-channels";

export const createSalesChannelApi = (apiConfig: ApiConfig) => ({
  find(params: SalesChannelFindParams, options?: RequestOptions): Promise<PaginatedResponse<SalesChannel>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<SalesChannel>>(
      tenantPath(space_id, `${collection}/query`),
      body,
      options,
    );
  },

  get(params: TenantRecordParams, options?: RequestOptions): Promise<SalesChannel> {
    return apiConfig.httpClient.get<SalesChannel>(tenantRecordPath(params.space_id, collection, params.id), options);
  },

  getByKey(params: TenantRecordByKeyParams, options?: RequestOptions): Promise<SalesChannel> {
    return apiConfig.httpClient.get<SalesChannel>(
      tenantPath(params.space_id, `${collection}/by-key/${segment(params.key)}`),
      options,
    );
  },

  create(params: CreateSalesChannelParams, options?: RequestOptions): Promise<SalesChannel> {
    requireId(params.id, "sales channel");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<SalesChannel>(tenantPath(space_id, collection), body, options);
  },

  update(params: UpdateSalesChannelParams, options?: RequestOptions): Promise<SalesChannel> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<SalesChannel>(tenantRecordPath(space_id, collection, id), body, options);
  },

  delete(params: DeleteSalesChannelParams, options?: RequestOptions): Promise<{ deleted: true }> {
    return apiConfig.httpClient.delete<{ deleted: true }>(tenantRecordPath(params.space_id, collection, params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },
});
