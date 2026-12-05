import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  CreateAssistantIdentityRolesParams,
  CreateTenantRoleParams,
  DeleteAssistantIdentityRolesParams,
  DeleteTenantRoleParams,
  FindAssistantIdentityRolesParams,
  FindNetworkRolesOfTenantParams,
  FindTenantRolesParams,
  GetAssistantIdentityRolesParams,
  GetTenantRoleParams,
  AssistantIdentityRoles,
  NetworkRole,
  TenantRole,
  UpdateAssistantIdentityRolesParams,
  UpdateTenantRoleParams,
} from "../types/tenantRole";
import { requireId } from "../utils/ids";
import { tenantPath, tenantRecordPath } from "./paths";

export const createTenantRoleApi = (apiConfig: ApiConfig) => ({
  find(params: FindTenantRolesParams, options?: RequestOptions): Promise<PaginatedResponse<TenantRole>> {
    const { tenant_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<TenantRole>>(tenantPath(tenant_id, "roles"), { ...options, params: query });
  },

  get(params: GetTenantRoleParams, options?: RequestOptions): Promise<TenantRole> {
    return apiConfig.httpClient.get<TenantRole>(tenantRecordPath(params.tenant_id, "roles", params.id), options);
  },

  create(params: CreateTenantRoleParams, options?: RequestOptions): Promise<TenantRole> {
    requireId(params.id, "role");
    const { tenant_id, ...body } = params;
    return apiConfig.httpClient.post<TenantRole>(tenantPath(tenant_id, "roles"), body, options);
  },

  update(params: UpdateTenantRoleParams, options?: RequestOptions): Promise<TenantRole> {
    const { tenant_id, id, ...body } = params;
    return apiConfig.httpClient.put<TenantRole>(tenantRecordPath(tenant_id, "roles", id), body, options);
  },

  delete(params: DeleteTenantRoleParams, options?: RequestOptions): Promise<{ deleted: true }> {
    return apiConfig.httpClient.delete<{ deleted: true }>(tenantRecordPath(params.tenant_id, "roles", params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },
});

export const createNetworkRoleOfTenantApi = (apiConfig: ApiConfig) => ({
  find(params: FindNetworkRolesOfTenantParams, options?: RequestOptions): Promise<PaginatedResponse<NetworkRole>> {
    const { tenant_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<NetworkRole>>(tenantPath(tenant_id, "network-roles"), {
      ...options,
      params: query,
    });
  },
});

export const createAssistantIdentityRolesApi = (apiConfig: ApiConfig) => ({
  find(params: FindAssistantIdentityRolesParams, options?: RequestOptions): Promise<PaginatedResponse<AssistantIdentityRoles>> {
    const { tenant_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<AssistantIdentityRoles>>(tenantPath(tenant_id, "assistant-memberships"), {
      ...options,
      params: query,
    });
  },

  get(params: GetAssistantIdentityRolesParams, options?: RequestOptions): Promise<AssistantIdentityRoles> {
    return apiConfig.httpClient.get<AssistantIdentityRoles>(
      tenantRecordPath(params.tenant_id, "assistant-memberships", params.id),
      options,
    );
  },

  create(params: CreateAssistantIdentityRolesParams, options?: RequestOptions): Promise<AssistantIdentityRoles> {
    requireId(params.id, "assistant identity roles");
    const { tenant_id, ...body } = params;
    return apiConfig.httpClient.post<AssistantIdentityRoles>(tenantPath(tenant_id, "assistant-memberships"), body, options);
  },

  update(params: UpdateAssistantIdentityRolesParams, options?: RequestOptions): Promise<AssistantIdentityRoles> {
    const { tenant_id, id, ...body } = params;
    return apiConfig.httpClient.put<AssistantIdentityRoles>(tenantRecordPath(tenant_id, "assistant-memberships", id), body, options);
  },

  delete(params: DeleteAssistantIdentityRolesParams, options?: RequestOptions): Promise<{ deleted: true }> {
    return apiConfig.httpClient.delete<{ deleted: true }>(
      tenantRecordPath(params.tenant_id, "assistant-memberships", params.id),
      { ...options, params: { expected_updated_at: params.expected_updated_at } },
    );
  },
});
