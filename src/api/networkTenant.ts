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
import type {
  AcceptTenantInviteParams,
  AllStandardTenantsIdentityRoles,
  ChangeTenantIdentityRolesStatusParams,
  DeleteTenantIdentityRolesParams,
  FindAllStandardTenantsIdentityRolesParams,
  GetOwnTenantIdentityRolesParams,
  InviteTenantIdentityRolesParams,
  ListedAllStandardTenantsIdentityRoles,
  UpdateTenantIdentityRolesParams,
} from "../types/tenantRole";
import { requireId } from "../utils/ids";
import { segment, tenantPath } from "./paths";

const standardTenants = "standard-tenants";
const identityRoles = `${standardTenants}/identity-roles`;

function identityRolesPath(tenantId: string, id: string): string {
  return tenantPath(tenantId, `${identityRoles}/${segment(requireId(id, "identity roles"))}`);
}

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

  identityRoles: {
    find(
      params: FindAllStandardTenantsIdentityRolesParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<ListedAllStandardTenantsIdentityRoles>> {
      return apiConfig.httpClient.get<PaginatedResponse<ListedAllStandardTenantsIdentityRoles>>(
        tenantPath(params.tenant_id, identityRoles),
        { ...options, params: { limit: params.limit, cursor: params.cursor } },
      );
    },

    invite(params: InviteTenantIdentityRolesParams, options?: RequestOptions): Promise<AllStandardTenantsIdentityRoles> {
      return apiConfig.httpClient.post<AllStandardTenantsIdentityRoles>(
        tenantPath(params.tenant_id, identityRoles),
        { id: requireId(params.id, "identity roles"), invite: params.invite, role_ids: params.role_ids },
        options,
      );
    },

    updateRoles(params: UpdateTenantIdentityRolesParams, options?: RequestOptions): Promise<AllStandardTenantsIdentityRoles> {
      return apiConfig.httpClient.put<AllStandardTenantsIdentityRoles>(
        `${identityRolesPath(params.tenant_id, params.id)}/roles`,
        { expected_updated_at: params.expected_updated_at, role_ids: params.role_ids },
        options,
      );
    },

    changeStatus(
      params: ChangeTenantIdentityRolesStatusParams,
      options?: RequestOptions,
    ): Promise<AllStandardTenantsIdentityRoles> {
      return apiConfig.httpClient.put<AllStandardTenantsIdentityRoles>(
        `${identityRolesPath(params.tenant_id, params.id)}/status`,
        { expected_updated_at: params.expected_updated_at, status: params.status },
        options,
      );
    },

    delete(params: DeleteTenantIdentityRolesParams, options?: RequestOptions): Promise<true> {
      return apiConfig.httpClient.delete<true>(identityRolesPath(params.tenant_id, params.id), {
        ...options,
        params: { expected_updated_at: params.expected_updated_at },
      });
    },

    getOwn(params: GetOwnTenantIdentityRolesParams, options?: RequestOptions): Promise<AllStandardTenantsIdentityRoles | null> {
      return apiConfig.httpClient.get<AllStandardTenantsIdentityRoles | null>(
        tenantPath(params.tenant_id, `${identityRoles}/me`),
        options,
      );
    },

    acceptInvite(params: AcceptTenantInviteParams, options?: RequestOptions): Promise<AllStandardTenantsIdentityRoles> {
      return apiConfig.httpClient.post<AllStandardTenantsIdentityRoles>(
        `${identityRolesPath(params.tenant_id, params.id)}/accept`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },
  },
});
