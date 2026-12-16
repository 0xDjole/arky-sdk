import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  ChangeNetworkTypeParams,
  CreateNetworkTenantParams,
  GetStandardTenantParams,
  GetStandardTenantsUsageParams,
  NetworkTenant,
  NetworkTenantFindParams,
  Space,
  StandardTenant,
  StandardTenantsFindParams,
  StandardTenantsUsage,
} from "../types/tenant";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, tenantPath } from "./paths";

const standardTenants = "standard-tenants";

export const createNetworkTenantApi = (apiConfig: ApiConfig) => ({
  find(params: NetworkTenantFindParams, options?: RequestOptions): Promise<PaginatedResponse<NetworkTenant>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<NetworkTenant>>(
      tenantPath(space_id, "network-tenants/query"),
      body,
      options,
    );
  },

  create(params: CreateNetworkTenantParams, options?: RequestOptions): Promise<Space> {
    requireId(params.id, "tenant");
    return apiConfig.httpClient.post<Space>("/v1/network-tenants", params, options);
  },

  changeType(params: ChangeNetworkTypeParams, options?: RequestOptions): Promise<Space> {
    const { space_id, type, expected_updated_at } = params;
    requireId(space_id, "network");
    return apiConfig.httpClient.put<Space>(
      `/v1/network-tenants/${segment(space_id)}/type`,
      { type, expected_updated_at },
      options,
    );
  },
});

export const createStandardTenantApi = (apiConfig: ApiConfig) => ({
  find(params: StandardTenantsFindParams, options?: RequestOptions): Promise<PaginatedResponse<StandardTenant>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<StandardTenant>>(
      tenantPath(space_id, `${standardTenants}/query`),
      body,
      options,
    );
  },

  get(params: GetStandardTenantParams, options?: RequestOptions): Promise<StandardTenant> {
    return apiConfig.httpClient.get<StandardTenant>(
      tenantPath(params.space_id, `${standardTenants}/${segment(requireId(params.standard_tenant_id, "tenant"))}`),
      { ...options, params: { month: params.month } },
    );
  },

  getUsage(params: GetStandardTenantsUsageParams, options?: RequestOptions): Promise<StandardTenantsUsage> {
    return apiConfig.httpClient.get<StandardTenantsUsage>(tenantPath(params.space_id, `${standardTenants}/usage`), {
      ...options,
      params: { month: params.month, ids: params.ids },
    });
  },
});
