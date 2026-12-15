import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  AgentIdentityAccess,
  CompanyDirectAccessGrant,
  CreateAgentIdentityAccessParams,
  CreateCompanyDirectAccessGrantParams,
  CreateDefaultAccessGrantParams,
  CreateIdentityDirectAccessGrantParams,
  CreateAccessParams,
  DefaultAccessGrant,
  DeleteAgentIdentityAccessParams,
  DeleteDefaultAccessGrantParams,
  DeleteAccessGrantParams,
  DeleteAccessParams,
  FindAgentIdentityAccessParams,
  FindCompanyDirectAccessGrantsParams,
  FindDefaultAccessGrantsParams,
  FindIdentityDirectAccessGrantsParams,
  FindParentAccessParams,
  FindAccessParams,
  GetAgentIdentityAccessParams,
  GetDefaultAccessGrantParams,
  GetAccessGrantParams,
  GetAccessParams,
  IdentityDirectAccessGrant,
  AccessDetail,
  UpdateAgentIdentityAccessParams,
  UpdateCompanyDirectAccessGrantParams,
  UpdateDefaultAccessGrantParams,
  UpdateIdentityDirectAccessGrantParams,
  UpdateAccessParams,
} from "../types/access";
import { requireId } from "../utils/ids";
import { tenantPath, tenantRecordPath } from "./paths";

export const createAccessApi = (apiConfig: ApiConfig) => ({
  find(params: FindAccessParams, options?: RequestOptions): Promise<PaginatedResponse<AccessDetail>> {
    const { tenant_id, limit, cursor } = params;
    return apiConfig.httpClient.get<PaginatedResponse<AccessDetail>>(tenantPath(tenant_id, "access"), {
      ...options,
      params: {
        ...(limit !== undefined ? { limit } : {}),
        ...(cursor !== undefined ? { cursor } : {}),
      },
    });
  },

  get(params: GetAccessParams, options?: RequestOptions): Promise<AccessDetail> {
    return apiConfig.httpClient.get<AccessDetail>(tenantRecordPath(params.tenant_id, "access", params.id), options);
  },

  create(params: CreateAccessParams, options?: RequestOptions): Promise<AccessDetail> {
    requireId(params.id, "access");
    const { tenant_id, ...body } = params;
    return apiConfig.httpClient.post<AccessDetail>(tenantPath(tenant_id, "access"), body, options);
  },

  update(params: UpdateAccessParams, options?: RequestOptions): Promise<AccessDetail> {
    const { tenant_id, id, ...body } = params;
    return apiConfig.httpClient.put<AccessDetail>(tenantRecordPath(tenant_id, "access", id), body, options);
  },

  delete(params: DeleteAccessParams, options?: RequestOptions): Promise<{ deleted: true }> {
    return apiConfig.httpClient.delete<{ deleted: true }>(tenantRecordPath(params.tenant_id, "access", params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },
});

export const createParentAccessApi = (apiConfig: ApiConfig) => ({
  find(params: FindParentAccessParams, options?: RequestOptions): Promise<PaginatedResponse<AccessDetail>> {
    const { tenant_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<AccessDetail>>(tenantPath(tenant_id, "parent-access"), {
      ...options,
      params: query,
    });
  },
});

export const createDefaultAccessGrantApi = (apiConfig: ApiConfig) => ({
  find(params: FindDefaultAccessGrantsParams, options?: RequestOptions): Promise<PaginatedResponse<DefaultAccessGrant>> {
    const { tenant_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<DefaultAccessGrant>>(tenantPath(tenant_id, "default-access-grants"), {
      ...options,
      params: query,
    });
  },

  get(params: GetDefaultAccessGrantParams, options?: RequestOptions): Promise<DefaultAccessGrant> {
    return apiConfig.httpClient.get<DefaultAccessGrant>(tenantRecordPath(params.tenant_id, "default-access-grants", params.id), options);
  },

  create(params: CreateDefaultAccessGrantParams, options?: RequestOptions): Promise<DefaultAccessGrant> {
    requireId(params.id, "default access grant");
    const { tenant_id, ...body } = params;
    return apiConfig.httpClient.post<DefaultAccessGrant>(tenantPath(tenant_id, "default-access-grants"), body, options);
  },

  update(params: UpdateDefaultAccessGrantParams, options?: RequestOptions): Promise<DefaultAccessGrant> {
    const { tenant_id, id, ...body } = params;
    return apiConfig.httpClient.patch<DefaultAccessGrant>(tenantRecordPath(tenant_id, "default-access-grants", id), body, options);
  },

  delete(params: DeleteDefaultAccessGrantParams, options?: RequestOptions): Promise<void> {
    return apiConfig.httpClient.delete<void>(tenantRecordPath(params.tenant_id, "default-access-grants", params.id), options);
  },
});

export const createAgentIdentityAccessApi = (apiConfig: ApiConfig) => ({
  find(params: FindAgentIdentityAccessParams, options?: RequestOptions): Promise<PaginatedResponse<AgentIdentityAccess>> {
    const { tenant_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<AgentIdentityAccess>>(tenantPath(tenant_id, "agent-identity-access"), {
      ...options,
      params: query,
    });
  },

  get(params: GetAgentIdentityAccessParams, options?: RequestOptions): Promise<AgentIdentityAccess> {
    return apiConfig.httpClient.get<AgentIdentityAccess>(
      tenantRecordPath(params.tenant_id, "agent-identity-access", params.id),
      options,
    );
  },

  create(params: CreateAgentIdentityAccessParams, options?: RequestOptions): Promise<AgentIdentityAccess> {
    requireId(params.id, "agent identity access");
    const { tenant_id, ...body } = params;
    return apiConfig.httpClient.post<AgentIdentityAccess>(tenantPath(tenant_id, "agent-identity-access"), body, options);
  },

  update(params: UpdateAgentIdentityAccessParams, options?: RequestOptions): Promise<AgentIdentityAccess> {
    const { tenant_id, id, ...body } = params;
    return apiConfig.httpClient.put<AgentIdentityAccess>(tenantRecordPath(tenant_id, "agent-identity-access", id), body, options);
  },

  delete(params: DeleteAgentIdentityAccessParams, options?: RequestOptions): Promise<{ deleted: true }> {
    return apiConfig.httpClient.delete<{ deleted: true }>(
      tenantRecordPath(params.tenant_id, "agent-identity-access", params.id),
      { ...options, params: { expected_updated_at: params.expected_updated_at } },
    );
  },
});

export const createAccessGrantApi = (apiConfig: ApiConfig) => ({
  findIdentityDirect(
    params: FindIdentityDirectAccessGrantsParams,
    options?: RequestOptions,
  ): Promise<PaginatedResponse<IdentityDirectAccessGrant>> {
    const { tenant_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<IdentityDirectAccessGrant>>(
      tenantPath(tenant_id, "access-grants/identity-direct"),
      { ...options, params: query },
    );
  },

  getIdentityDirect(params: GetAccessGrantParams, options?: RequestOptions): Promise<IdentityDirectAccessGrant> {
    return apiConfig.httpClient.get<IdentityDirectAccessGrant>(
      tenantRecordPath(params.tenant_id, "access-grants/identity-direct", params.id),
      options,
    );
  },

  createIdentityDirect(
    params: CreateIdentityDirectAccessGrantParams,
    options?: RequestOptions,
  ): Promise<IdentityDirectAccessGrant> {
    requireId(params.id, "access grant");
    const { tenant_id, ...body } = params;
    return apiConfig.httpClient.post<IdentityDirectAccessGrant>(
      tenantPath(tenant_id, "access-grants/identity-direct"),
      body,
      options,
    );
  },

  updateIdentityDirect(
    params: UpdateIdentityDirectAccessGrantParams,
    options?: RequestOptions,
  ): Promise<IdentityDirectAccessGrant> {
    const { tenant_id, id, ...body } = params;
    return apiConfig.httpClient.put<IdentityDirectAccessGrant>(
      tenantRecordPath(tenant_id, "access-grants/identity-direct", id),
      body,
      options,
    );
  },

  deleteIdentityDirect(params: DeleteAccessGrantParams, options?: RequestOptions): Promise<{ deleted: true }> {
    return apiConfig.httpClient.delete<{ deleted: true }>(
      tenantRecordPath(params.tenant_id, "access-grants/identity-direct", params.id),
      { ...options, params: { expected_updated_at: params.expected_updated_at } },
    );
  },

  findCompanyDirect(
    params: FindCompanyDirectAccessGrantsParams,
    options?: RequestOptions,
  ): Promise<PaginatedResponse<CompanyDirectAccessGrant>> {
    const { tenant_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<CompanyDirectAccessGrant>>(
      tenantPath(tenant_id, "access-grants/company-direct"),
      { ...options, params: query },
    );
  },

  getCompanyDirect(params: GetAccessGrantParams, options?: RequestOptions): Promise<CompanyDirectAccessGrant> {
    return apiConfig.httpClient.get<CompanyDirectAccessGrant>(
      tenantRecordPath(params.tenant_id, "access-grants/company-direct", params.id),
      options,
    );
  },

  createCompanyDirect(
    params: CreateCompanyDirectAccessGrantParams,
    options?: RequestOptions,
  ): Promise<CompanyDirectAccessGrant> {
    requireId(params.id, "access grant");
    const { tenant_id, ...body } = params;
    return apiConfig.httpClient.post<CompanyDirectAccessGrant>(
      tenantPath(tenant_id, "access-grants/company-direct"),
      body,
      options,
    );
  },

  updateCompanyDirect(
    params: UpdateCompanyDirectAccessGrantParams,
    options?: RequestOptions,
  ): Promise<CompanyDirectAccessGrant> {
    const { tenant_id, id, ...body } = params;
    return apiConfig.httpClient.put<CompanyDirectAccessGrant>(
      tenantRecordPath(tenant_id, "access-grants/company-direct", id),
      body,
      options,
    );
  },

  deleteCompanyDirect(params: DeleteAccessGrantParams, options?: RequestOptions): Promise<{ deleted: true }> {
    return apiConfig.httpClient.delete<{ deleted: true }>(
      tenantRecordPath(params.tenant_id, "access-grants/company-direct", params.id),
      { ...options, params: { expected_updated_at: params.expected_updated_at } },
    );
  },
});
