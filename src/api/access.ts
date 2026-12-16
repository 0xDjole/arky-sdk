import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  AccessDetail,
  AccessFindParams,
  AccessGrantFindParams,
  AgentIdentityAccess,
  CompanyDirectAccessGrant,
  CreateAccessParams,
  CreateAgentIdentityAccessParams,
  CreateCompanyDirectAccessGrantParams,
  CreateDefaultAccessGrantParams,
  CreateIdentityDirectAccessGrantParams,
  DefaultAccessGrant,
  DefaultAccessGrantFindParams,
  DeleteAccessGrantParams,
  DeleteAccessParams,
  DeleteAgentIdentityAccessParams,
  DeleteDefaultAccessGrantParams,
  FindAgentIdentityAccessParams,
  FindCompanyDirectAccessGrantsParams,
  FindIdentityDirectAccessGrantsParams,
  FindParentAccessParams,
  GetAccessByKeyParams,
  GetAccessGrantParams,
  GetAccessParams,
  GetAgentIdentityAccessParams,
  GetDefaultAccessGrantParams,
  IdentityDirectAccessGrant,
  ListedTenantIdentityAccess,
  UpdateAccessParams,
  UpdateAgentIdentityAccessParams,
  UpdateCompanyDirectAccessGrantParams,
  UpdateDefaultAccessGrantParams,
  UpdateIdentityDirectAccessGrantParams,
} from "../types/access";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, tenantPath, tenantRecordPath } from "./paths";

function requireGrantParties(params: CreateDefaultAccessGrantParams | UpdateDefaultAccessGrantParams, required: boolean) {
  if ("party" in params || "conditions" in params || "scope" in params) {
    throw new TypeError("Set parties on the grant and conditions on the access definition");
  }
  if (!required && params.parties === undefined) return;
  if (!Array.isArray(params.parties) || !params.parties.length) {
    throw new TypeError("A default access grant requires at least one party");
  }
  const seen = new Set<string>();
  for (const party of params.parties) {
    if (
      !["no_session", "identity_anonymous", "identity_network", "identity_private", "company", "platform_self"].includes(party?.type)
      || seen.has(party.type)
    ) {
      throw new TypeError("A default access grant requires distinct, recognized parties");
    }
    seen.add(party.type);
  }
  if (seen.has("platform_self") && seen.size > 1) {
    throw new TypeError("A platform_self default access grant must stand alone");
  }
}

function checkAccessConditions(params: CreateAccessParams | UpdateAccessParams) {
  if (params.conditions !== undefined && !Array.isArray(params.conditions)) {
    throw new TypeError("Access conditions must be an array");
  }
}

export const createAccessApi = (apiConfig: ApiConfig) => ({
  find(params: AccessFindParams, options?: RequestOptions): Promise<PaginatedResponse<AccessDetail>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<AccessDetail>>(tenantPath(space_id, "access/query"), body, options);
  },

  get(params: GetAccessParams, options?: RequestOptions): Promise<AccessDetail> {
    return apiConfig.httpClient.get<AccessDetail>(tenantRecordPath(params.space_id, "access", params.id), options);
  },

  getByKey(params: GetAccessByKeyParams, options?: RequestOptions): Promise<AccessDetail> {
    return apiConfig.httpClient.get<AccessDetail>(
      tenantPath(params.space_id, `access/by-key/${segment(params.key)}`),
      options,
    );
  },

  create(params: CreateAccessParams, options?: RequestOptions): Promise<AccessDetail> {
    requireId(params.id, "access");
    checkAccessConditions(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<AccessDetail>(tenantPath(space_id, "access"), body, options);
  },

  update(params: UpdateAccessParams, options?: RequestOptions): Promise<AccessDetail> {
    checkAccessConditions(params);
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<AccessDetail>(tenantRecordPath(space_id, "access", id), body, options);
  },

  delete(params: DeleteAccessParams, options?: RequestOptions): Promise<{ deleted: true }> {
    return apiConfig.httpClient.delete<{ deleted: true }>(tenantRecordPath(params.space_id, "access", params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },
});

export const createParentAccessApi = (apiConfig: ApiConfig) => ({
  find(params: FindParentAccessParams, options?: RequestOptions): Promise<PaginatedResponse<AccessDetail>> {
    const { space_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<AccessDetail>>(tenantPath(space_id, "parent-access"), {
      ...options,
      params: query,
    });
  },
});

export const createDefaultAccessGrantApi = (apiConfig: ApiConfig) => ({
  find(params: DefaultAccessGrantFindParams, options?: RequestOptions): Promise<PaginatedResponse<DefaultAccessGrant>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<DefaultAccessGrant>>(
      tenantPath(space_id, "default-access-grants/query"),
      body,
      options,
    );
  },

  get(params: GetDefaultAccessGrantParams, options?: RequestOptions): Promise<DefaultAccessGrant> {
    return apiConfig.httpClient.get<DefaultAccessGrant>(tenantRecordPath(params.space_id, "default-access-grants", params.id), options);
  },

  create(params: CreateDefaultAccessGrantParams, options?: RequestOptions): Promise<DefaultAccessGrant> {
    requireId(params.id, "default access grant");
    requireGrantParties(params, true);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<DefaultAccessGrant>(tenantPath(space_id, "default-access-grants"), body, options);
  },

  update(params: UpdateDefaultAccessGrantParams, options?: RequestOptions): Promise<DefaultAccessGrant> {
    requireGrantParties(params, false);
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.patch<DefaultAccessGrant>(tenantRecordPath(space_id, "default-access-grants", id), body, options);
  },

  delete(params: DeleteDefaultAccessGrantParams, options?: RequestOptions): Promise<void> {
    return apiConfig.httpClient.delete<void>(tenantRecordPath(params.space_id, "default-access-grants", params.id), options);
  },
});

export const createAgentIdentityAccessApi = (apiConfig: ApiConfig) => ({
  find(params: FindAgentIdentityAccessParams, options?: RequestOptions): Promise<PaginatedResponse<AgentIdentityAccess>> {
    const { space_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<AgentIdentityAccess>>(tenantPath(space_id, "agent-identity-access"), {
      ...options,
      params: query,
    });
  },

  get(params: GetAgentIdentityAccessParams, options?: RequestOptions): Promise<AgentIdentityAccess> {
    return apiConfig.httpClient.get<AgentIdentityAccess>(
      tenantRecordPath(params.space_id, "agent-identity-access", params.id),
      options,
    );
  },

  create(params: CreateAgentIdentityAccessParams, options?: RequestOptions): Promise<AgentIdentityAccess> {
    requireId(params.id, "agent identity access");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<AgentIdentityAccess>(tenantPath(space_id, "agent-identity-access"), body, options);
  },

  update(params: UpdateAgentIdentityAccessParams, options?: RequestOptions): Promise<AgentIdentityAccess> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<AgentIdentityAccess>(tenantRecordPath(space_id, "agent-identity-access", id), body, options);
  },

  delete(params: DeleteAgentIdentityAccessParams, options?: RequestOptions): Promise<{ deleted: true }> {
    return apiConfig.httpClient.delete<{ deleted: true }>(
      tenantRecordPath(params.space_id, "agent-identity-access", params.id),
      { ...options, params: { expected_updated_at: params.expected_updated_at } },
    );
  },
});

export const createAccessGrantApi = (apiConfig: ApiConfig) => ({
  find(params: AccessGrantFindParams, options?: RequestOptions): Promise<PaginatedResponse<ListedTenantIdentityAccess>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<ListedTenantIdentityAccess>>(
      tenantPath(space_id, "access-grants/query"),
      body,
      options,
    );
  },

  findIdentityDirect(
    params: FindIdentityDirectAccessGrantsParams,
    options?: RequestOptions,
  ): Promise<PaginatedResponse<IdentityDirectAccessGrant>> {
    const { space_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<IdentityDirectAccessGrant>>(
      tenantPath(space_id, "access-grants/identity-direct"),
      { ...options, params: query },
    );
  },

  getIdentityDirect(params: GetAccessGrantParams, options?: RequestOptions): Promise<IdentityDirectAccessGrant> {
    return apiConfig.httpClient.get<IdentityDirectAccessGrant>(
      tenantRecordPath(params.space_id, "access-grants/identity-direct", params.id),
      options,
    );
  },

  createIdentityDirect(
    params: CreateIdentityDirectAccessGrantParams,
    options?: RequestOptions,
  ): Promise<IdentityDirectAccessGrant> {
    requireId(params.id, "access grant");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<IdentityDirectAccessGrant>(
      tenantPath(space_id, "access-grants/identity-direct"),
      body,
      options,
    );
  },

  updateIdentityDirect(
    params: UpdateIdentityDirectAccessGrantParams,
    options?: RequestOptions,
  ): Promise<IdentityDirectAccessGrant> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<IdentityDirectAccessGrant>(
      tenantRecordPath(space_id, "access-grants/identity-direct", id),
      body,
      options,
    );
  },

  deleteIdentityDirect(params: DeleteAccessGrantParams, options?: RequestOptions): Promise<{ deleted: true }> {
    return apiConfig.httpClient.delete<{ deleted: true }>(
      tenantRecordPath(params.space_id, "access-grants/identity-direct", params.id),
      { ...options, params: { expected_updated_at: params.expected_updated_at } },
    );
  },

  findCompanyDirect(
    params: FindCompanyDirectAccessGrantsParams,
    options?: RequestOptions,
  ): Promise<PaginatedResponse<CompanyDirectAccessGrant>> {
    const { space_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<CompanyDirectAccessGrant>>(
      tenantPath(space_id, "access-grants/company-direct"),
      { ...options, params: query },
    );
  },

  getCompanyDirect(params: GetAccessGrantParams, options?: RequestOptions): Promise<CompanyDirectAccessGrant> {
    return apiConfig.httpClient.get<CompanyDirectAccessGrant>(
      tenantRecordPath(params.space_id, "access-grants/company-direct", params.id),
      options,
    );
  },

  createCompanyDirect(
    params: CreateCompanyDirectAccessGrantParams,
    options?: RequestOptions,
  ): Promise<CompanyDirectAccessGrant> {
    requireId(params.id, "access grant");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<CompanyDirectAccessGrant>(
      tenantPath(space_id, "access-grants/company-direct"),
      body,
      options,
    );
  },

  updateCompanyDirect(
    params: UpdateCompanyDirectAccessGrantParams,
    options?: RequestOptions,
  ): Promise<CompanyDirectAccessGrant> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<CompanyDirectAccessGrant>(
      tenantRecordPath(space_id, "access-grants/company-direct", id),
      body,
      options,
    );
  },

  deleteCompanyDirect(params: DeleteAccessGrantParams, options?: RequestOptions): Promise<{ deleted: true }> {
    return apiConfig.httpClient.delete<{ deleted: true }>(
      tenantRecordPath(params.space_id, "access-grants/company-direct", params.id),
      { ...options, params: { expected_updated_at: params.expected_updated_at } },
    );
  },
});
