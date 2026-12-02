import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  CreateDefaultRoleParams,
  CreateTenantAssistantMembershipParams,
  CreateTenantRoleParams,
  DefaultRole,
  DeleteDefaultRoleParams,
  DeleteTenantAssistantMembershipParams,
  DeleteTenantRoleParams,
  FindNetworkTenantRolesOfTenantParams,
  FindTenantAssistantMembershipsParams,
  FindTenantRolesParams,
  GetDefaultRoleParams,
  GetTenantAssistantMembershipParams,
  GetTenantRoleParams,
  NetworkTenantRole,
  TenantAssistantMembership,
  TenantRole,
  UpdateDefaultRoleParams,
  UpdateTenantAssistantMembershipParams,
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

export const createNetworkTenantRoleOfTenantApi = (apiConfig: ApiConfig) => ({
  find(params: FindNetworkTenantRolesOfTenantParams, options?: RequestOptions): Promise<PaginatedResponse<NetworkTenantRole>> {
    const { tenant_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<NetworkTenantRole>>(tenantPath(tenant_id, "network-tenant-roles"), {
      ...options,
      params: query,
    });
  },
});

export const createDefaultRoleApi = (apiConfig: ApiConfig) => ({
  get(params: GetDefaultRoleParams, options?: RequestOptions): Promise<DefaultRole> {
    return apiConfig.httpClient.get<DefaultRole>(tenantPath(params.tenant_id, "default-role"), options);
  },

  create(params: CreateDefaultRoleParams, options?: RequestOptions): Promise<DefaultRole> {
    requireId(params.id, "default role");
    const { tenant_id, ...body } = params;
    return apiConfig.httpClient.post<DefaultRole>(tenantPath(tenant_id, "default-role"), body, options);
  },

  update(params: UpdateDefaultRoleParams, options?: RequestOptions): Promise<DefaultRole> {
    const { tenant_id, ...body } = params;
    return apiConfig.httpClient.put<DefaultRole>(tenantPath(tenant_id, "default-role"), body, options);
  },

  delete(params: DeleteDefaultRoleParams, options?: RequestOptions): Promise<{ deleted: true }> {
    return apiConfig.httpClient.delete<{ deleted: true }>(tenantPath(params.tenant_id, "default-role"), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },
});

export const createTenantAssistantMembershipApi = (apiConfig: ApiConfig) => ({
  find(
    params: FindTenantAssistantMembershipsParams,
    options?: RequestOptions,
  ): Promise<PaginatedResponse<TenantAssistantMembership>> {
    const { tenant_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<TenantAssistantMembership>>(
      tenantPath(tenant_id, "assistant-memberships"),
      { ...options, params: query },
    );
  },

  get(params: GetTenantAssistantMembershipParams, options?: RequestOptions): Promise<TenantAssistantMembership> {
    return apiConfig.httpClient.get<TenantAssistantMembership>(
      tenantRecordPath(params.tenant_id, "assistant-memberships", params.id),
      options,
    );
  },

  create(params: CreateTenantAssistantMembershipParams, options?: RequestOptions): Promise<TenantAssistantMembership> {
    requireId(params.id, "assistant membership");
    const { tenant_id, ...body } = params;
    return apiConfig.httpClient.post<TenantAssistantMembership>(tenantPath(tenant_id, "assistant-memberships"), body, options);
  },

  update(params: UpdateTenantAssistantMembershipParams, options?: RequestOptions): Promise<TenantAssistantMembership> {
    const { tenant_id, id, ...body } = params;
    return apiConfig.httpClient.put<TenantAssistantMembership>(
      tenantRecordPath(tenant_id, "assistant-memberships", id),
      body,
      options,
    );
  },

  delete(params: DeleteTenantAssistantMembershipParams, options?: RequestOptions): Promise<{ deleted: true }> {
    return apiConfig.httpClient.delete<{ deleted: true }>(
      tenantRecordPath(params.tenant_id, "assistant-memberships", params.id),
      { ...options, params: { expected_updated_at: params.expected_updated_at } },
    );
  },
});
