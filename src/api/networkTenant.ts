import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  CreateNetworkTenantParams,
  FindNetworkTenantsParams,
  FindStandardTenantsParams,
  GetStandardTenantParams,
  GetStandardTenantsUsageParams,
  SearchStandardTenantsParams,
  StandardTenant,
  StandardTenantsUsage,
  Tenant,
} from "../types/tenant";
import { requireId } from "../utils/ids";
import { segment, tenantPath } from "./paths";

const standardTenants = "standard-tenants";

export const createNetworkTenantApi = (apiConfig: ApiConfig) => ({
  find(params: FindNetworkTenantsParams = {}, options?: RequestOptions): Promise<PaginatedResponse<Tenant>> {
    return apiConfig.httpClient.get<PaginatedResponse<Tenant>>("/v1/network-tenants", {
      ...options,
      params: { limit: params.limit, cursor: params.cursor },
    });
  },

  create(params: CreateNetworkTenantParams, options?: RequestOptions): Promise<Tenant> {
    requireId(params.id, "tenant");
    return apiConfig.httpClient.post<Tenant>("/v1/network-tenants", params, options);
  },
});

export const createStandardTenantApi = (apiConfig: ApiConfig) => ({
  find(params: FindStandardTenantsParams, options?: RequestOptions): Promise<PaginatedResponse<StandardTenant>> {
    const { tenant_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<StandardTenant>>(tenantPath(tenant_id, standardTenants), {
      ...options,
      params: query,
    });
  },

  search(params: SearchStandardTenantsParams, options?: RequestOptions): Promise<PaginatedResponse<StandardTenant>> {
    const { tenant_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<StandardTenant>>(tenantPath(tenant_id, `${standardTenants}/search`), {
      ...options,
      params: query,
    });
  },

  get(params: GetStandardTenantParams, options?: RequestOptions): Promise<StandardTenant> {
    return apiConfig.httpClient.get<StandardTenant>(
      tenantPath(params.tenant_id, `${standardTenants}/${segment(requireId(params.standard_tenant_id, "tenant"))}`),
      { ...options, params: { month: params.month } },
    );
  },

  getUsage(params: GetStandardTenantsUsageParams, options?: RequestOptions): Promise<StandardTenantsUsage> {
    return apiConfig.httpClient.get<StandardTenantsUsage>(tenantPath(params.tenant_id, `${standardTenants}/usage`), {
      ...options,
      params: { month: params.month, ids: params.ids },
    });
  },
});
