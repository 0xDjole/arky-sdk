import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  AgentIdentityRoles,
  CompanyDirectRoleGrant,
  CreateAgentIdentityRolesParams,
  CreateCompanyDirectRoleGrantParams,
  CreateDefaultRoleGrantParams,
  CreateIdentityDirectRoleGrantParams,
  CreateTenantRoleParams,
  DefaultRoleGrant,
  DeleteAgentIdentityRolesParams,
  DeleteDefaultRoleGrantParams,
  DeleteRoleGrantParams,
  DeleteTenantRoleParams,
  FindAgentIdentityRolesParams,
  FindCompanyDirectRoleGrantsParams,
  FindDefaultRoleGrantsParams,
  FindIdentityDirectRoleGrantsParams,
  FindParentRolesParams,
  FindTenantRolesParams,
  GetAgentIdentityRolesParams,
  GetDefaultRoleGrantParams,
  GetRoleGrantParams,
  GetTenantRoleParams,
  IdentityDirectRoleGrant,
  TenantRole,
  UpdateAgentIdentityRolesParams,
  UpdateCompanyDirectRoleGrantParams,
  UpdateDefaultRoleGrantParams,
  UpdateIdentityDirectRoleGrantParams,
  UpdateTenantRoleParams,
} from "../types/tenantRole";
import { requireId } from "../utils/ids";
import { tenantPath, tenantRecordPath } from "./paths";

export const createTenantRoleApi = (apiConfig: ApiConfig) => ({
  find(params: FindTenantRolesParams, options?: RequestOptions): Promise<PaginatedResponse<TenantRole>> {
    const { tenant_id, limit, cursor } = params;
    return apiConfig.httpClient.get<PaginatedResponse<TenantRole>>(tenantPath(tenant_id, "roles"), {
      ...options,
      params: {
        ...(limit !== undefined ? { limit } : {}),
        ...(cursor !== undefined ? { cursor } : {}),
      },
    });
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

export const createParentRoleApi = (apiConfig: ApiConfig) => ({
  find(params: FindParentRolesParams, options?: RequestOptions): Promise<PaginatedResponse<TenantRole>> {
    const { tenant_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<TenantRole>>(tenantPath(tenant_id, "parent-roles"), {
      ...options,
      params: query,
    });
  },
});

export const createDefaultRoleGrantApi = (apiConfig: ApiConfig) => ({
  find(params: FindDefaultRoleGrantsParams, options?: RequestOptions): Promise<PaginatedResponse<DefaultRoleGrant>> {
    const { tenant_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<DefaultRoleGrant>>(tenantPath(tenant_id, "default-role-grants"), {
      ...options,
      params: query,
    });
  },

  get(params: GetDefaultRoleGrantParams, options?: RequestOptions): Promise<DefaultRoleGrant> {
    return apiConfig.httpClient.get<DefaultRoleGrant>(tenantRecordPath(params.tenant_id, "default-role-grants", params.id), options);
  },

  create(params: CreateDefaultRoleGrantParams, options?: RequestOptions): Promise<DefaultRoleGrant> {
    requireId(params.id, "default role grant");
    const { tenant_id, ...body } = params;
    return apiConfig.httpClient.post<DefaultRoleGrant>(tenantPath(tenant_id, "default-role-grants"), body, options);
  },

  update(params: UpdateDefaultRoleGrantParams, options?: RequestOptions): Promise<DefaultRoleGrant> {
    const { tenant_id, id, ...body } = params;
    return apiConfig.httpClient.patch<DefaultRoleGrant>(tenantRecordPath(tenant_id, "default-role-grants", id), body, options);
  },

  delete(params: DeleteDefaultRoleGrantParams, options?: RequestOptions): Promise<void> {
    return apiConfig.httpClient.delete<void>(tenantRecordPath(params.tenant_id, "default-role-grants", params.id), options);
  },
});

export const createAgentIdentityRolesApi = (apiConfig: ApiConfig) => ({
  find(params: FindAgentIdentityRolesParams, options?: RequestOptions): Promise<PaginatedResponse<AgentIdentityRoles>> {
    const { tenant_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<AgentIdentityRoles>>(tenantPath(tenant_id, "agent-identity-roles"), {
      ...options,
      params: query,
    });
  },

  get(params: GetAgentIdentityRolesParams, options?: RequestOptions): Promise<AgentIdentityRoles> {
    return apiConfig.httpClient.get<AgentIdentityRoles>(
      tenantRecordPath(params.tenant_id, "agent-identity-roles", params.id),
      options,
    );
  },

  create(params: CreateAgentIdentityRolesParams, options?: RequestOptions): Promise<AgentIdentityRoles> {
    requireId(params.id, "agent identity roles");
    const { tenant_id, ...body } = params;
    return apiConfig.httpClient.post<AgentIdentityRoles>(tenantPath(tenant_id, "agent-identity-roles"), body, options);
  },

  update(params: UpdateAgentIdentityRolesParams, options?: RequestOptions): Promise<AgentIdentityRoles> {
    const { tenant_id, id, ...body } = params;
    return apiConfig.httpClient.put<AgentIdentityRoles>(tenantRecordPath(tenant_id, "agent-identity-roles", id), body, options);
  },

  delete(params: DeleteAgentIdentityRolesParams, options?: RequestOptions): Promise<{ deleted: true }> {
    return apiConfig.httpClient.delete<{ deleted: true }>(
      tenantRecordPath(params.tenant_id, "agent-identity-roles", params.id),
      { ...options, params: { expected_updated_at: params.expected_updated_at } },
    );
  },
});

export const createRoleGrantApi = (apiConfig: ApiConfig) => ({
  findIdentityDirect(
    params: FindIdentityDirectRoleGrantsParams,
    options?: RequestOptions,
  ): Promise<PaginatedResponse<IdentityDirectRoleGrant>> {
    const { tenant_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<IdentityDirectRoleGrant>>(
      tenantPath(tenant_id, "role-grants/identity-direct"),
      { ...options, params: query },
    );
  },

  getIdentityDirect(params: GetRoleGrantParams, options?: RequestOptions): Promise<IdentityDirectRoleGrant> {
    return apiConfig.httpClient.get<IdentityDirectRoleGrant>(
      tenantRecordPath(params.tenant_id, "role-grants/identity-direct", params.id),
      options,
    );
  },

  createIdentityDirect(
    params: CreateIdentityDirectRoleGrantParams,
    options?: RequestOptions,
  ): Promise<IdentityDirectRoleGrant> {
    requireId(params.id, "role grant");
    const { tenant_id, ...body } = params;
    return apiConfig.httpClient.post<IdentityDirectRoleGrant>(
      tenantPath(tenant_id, "role-grants/identity-direct"),
      body,
      options,
    );
  },

  updateIdentityDirect(
    params: UpdateIdentityDirectRoleGrantParams,
    options?: RequestOptions,
  ): Promise<IdentityDirectRoleGrant> {
    const { tenant_id, id, ...body } = params;
    return apiConfig.httpClient.put<IdentityDirectRoleGrant>(
      tenantRecordPath(tenant_id, "role-grants/identity-direct", id),
      body,
      options,
    );
  },

  deleteIdentityDirect(params: DeleteRoleGrantParams, options?: RequestOptions): Promise<{ deleted: true }> {
    return apiConfig.httpClient.delete<{ deleted: true }>(
      tenantRecordPath(params.tenant_id, "role-grants/identity-direct", params.id),
      { ...options, params: { expected_updated_at: params.expected_updated_at } },
    );
  },

  findCompanyDirect(
    params: FindCompanyDirectRoleGrantsParams,
    options?: RequestOptions,
  ): Promise<PaginatedResponse<CompanyDirectRoleGrant>> {
    const { tenant_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<CompanyDirectRoleGrant>>(
      tenantPath(tenant_id, "role-grants/company-direct"),
      { ...options, params: query },
    );
  },

  getCompanyDirect(params: GetRoleGrantParams, options?: RequestOptions): Promise<CompanyDirectRoleGrant> {
    return apiConfig.httpClient.get<CompanyDirectRoleGrant>(
      tenantRecordPath(params.tenant_id, "role-grants/company-direct", params.id),
      options,
    );
  },

  createCompanyDirect(
    params: CreateCompanyDirectRoleGrantParams,
    options?: RequestOptions,
  ): Promise<CompanyDirectRoleGrant> {
    requireId(params.id, "role grant");
    const { tenant_id, ...body } = params;
    return apiConfig.httpClient.post<CompanyDirectRoleGrant>(
      tenantPath(tenant_id, "role-grants/company-direct"),
      body,
      options,
    );
  },

  updateCompanyDirect(
    params: UpdateCompanyDirectRoleGrantParams,
    options?: RequestOptions,
  ): Promise<CompanyDirectRoleGrant> {
    const { tenant_id, id, ...body } = params;
    return apiConfig.httpClient.put<CompanyDirectRoleGrant>(
      tenantRecordPath(tenant_id, "role-grants/company-direct", id),
      body,
      options,
    );
  },

  deleteCompanyDirect(params: DeleteRoleGrantParams, options?: RequestOptions): Promise<{ deleted: true }> {
    return apiConfig.httpClient.delete<{ deleted: true }>(
      tenantRecordPath(params.tenant_id, "role-grants/company-direct", params.id),
      { ...options, params: { expected_updated_at: params.expected_updated_at } },
    );
  },
});
