import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  AddTenantDomainParams,
  ArchiveTenantParams,
  CreateTenantParams,
  FindTenantsParams,
  FindTestTenantsByLiveTenantsParams,
  FindTestTenantsParams,
  GetTenantParams,
  GetTenantPlanParams,
  GetTenantUsageParams,
  RequestTenantDeletionParams,
  ResumeTenantParams,
  SetDomainSubdomainsParams,
  SetStandardTenantRecordsParams,
  SuspendTenantParams,
  Tenant,
  TenantDomainParams,
  TenantPlan,
  TenantRead,
  TenantUsageSummary,
  UpdateTenantParams,
  WipeTenantParams,
} from "../types/tenant";
import type {
  AcceptTenantInviteParams,
  ChangeTenantIdentityAccessStatusParams,
  DeleteTenantIdentityAccessParams,
  FindOwnTenantIdentityAccessParams,
  FindTenantIdentityDirectoryParams,
  FindTenantIdentityAccessParams,
  FindTenantIdentitySessionsParams,
  GetOwnTenantIdentityAccessParams,
  IdentityProfile,
  InviteTenantIdentityAccessParams,
  ListedTenantIdentityAccess,
  ResendTenantIdentityAccessInviteParams,
  RevokeTenantIdentitySessionParams,
  TenantIdentityAccess,
  TenantIdentityAccessWithTenant,
  UpdateTenantIdentityAccessParams,
} from "../types/access";
import type { GetVerificationActivityParams, Session, VerificationActivity } from "../types/session";
import { requireTenantId } from "../utils/tenantTarget";
import { requireId } from "../utils/ids";
import { segment, tenantPath } from "./paths";

export const createTenantApi = (apiConfig: ApiConfig) => ({
  create(params: CreateTenantParams, options?: RequestOptions): Promise<Tenant> {
    requireId(params.id, "tenant");
    return apiConfig.httpClient.post<Tenant>("/v1/tenants", params, options);
  },

  update(params: UpdateTenantParams, options?: RequestOptions): Promise<Tenant> {
    const { id, ...body } = params;
    return apiConfig.httpClient.put<Tenant>(`/v1/tenants/${requireTenantId(id)}`, body, options);
  },

  get(params: GetTenantParams, options?: RequestOptions): Promise<TenantRead> {
    return apiConfig.httpClient.get<TenantRead>(`/v1/tenants/${requireTenantId(params.id)}`, options);
  },

  setStandardTenantRecords(params: SetStandardTenantRecordsParams, options?: RequestOptions): Promise<Tenant> {
    return apiConfig.httpClient.put<Tenant>(
      tenantPath(params.tenant_id, "standard-tenant-records"),
      { expected_updated_at: params.expected_updated_at, records: params.records },
      options,
    );
  },

  archive(params: ArchiveTenantParams, options?: RequestOptions): Promise<Tenant> {
    return apiConfig.httpClient.post<Tenant>(
      tenantPath(params.tenant_id, "archive"),
      { expected_updated_at: params.expected_updated_at },
      options,
    );
  },

  getVerificationActivity(params: GetVerificationActivityParams, options?: RequestOptions): Promise<VerificationActivity> {
    const query = "request_id" in params
      ? { request_id: requireId(params.request_id, "request") }
      : { outgoing_message_id: requireId(params.outgoing_message_id, "outgoing message") };
    return apiConfig.httpClient.get<VerificationActivity>(tenantPath(params.tenant_id, "verification-activity"), {
      ...options,
      params: query,
    });
  },

  find(params: FindTenantsParams = {}, options?: RequestOptions): Promise<PaginatedResponse<Tenant>> {
    return apiConfig.httpClient.get<PaginatedResponse<Tenant>>("/v1/tenants", { ...options, params });
  },

  suspend(params: SuspendTenantParams, options?: RequestOptions): Promise<Tenant> {
    return apiConfig.httpClient.post<Tenant>(
      tenantPath(params.tenant_id, "suspend"),
      { expected_updated_at: params.expected_updated_at, reason: params.reason },
      options,
    );
  },

  resume(params: ResumeTenantParams, options?: RequestOptions): Promise<Tenant> {
    return apiConfig.httpClient.post<Tenant>(
      tenantPath(params.tenant_id, "resume"),
      { expected_updated_at: params.expected_updated_at },
      options,
    );
  },

  requestDeletion(params: RequestTenantDeletionParams, options?: RequestOptions): Promise<Tenant> {
    return apiConfig.httpClient.post<Tenant>(
      `/v1/tenants/${requireTenantId(params.id)}/deletion`,
      { confirmation: params.confirmation, expected_updated_at: params.expected_updated_at },
      options,
    );
  },

  testTenants: {
    find(params: FindTestTenantsParams, options?: RequestOptions): Promise<PaginatedResponse<Tenant>> {
      const { tenant_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<Tenant>>(tenantPath(tenant_id, "test-tenants"), { ...options, params: query });
    },

    findByLiveTenants(params: FindTestTenantsByLiveTenantsParams, options?: RequestOptions): Promise<PaginatedResponse<Tenant>> {
      return apiConfig.httpClient.get<PaginatedResponse<Tenant>>("/v1/tenants/test-tenants", {
        ...options,
        params: { live_tenant_ids: params.live_tenant_ids, limit: params.limit, cursor: params.cursor },
      });
    },
  },
  wipe(params: WipeTenantParams, options?: RequestOptions): Promise<Tenant> {
    const { id, ...body } = params;
    return apiConfig.httpClient.post<Tenant>(tenantPath(id, "wipe"), body, options);
  },

  domains: {
    add(params: AddTenantDomainParams, options?: RequestOptions): Promise<Tenant> {
      return apiConfig.httpClient.post<Tenant>(tenantPath(params.tenant_id, "domains"), { domain: params.domain }, options);
    },

    verify(params: TenantDomainParams, options?: RequestOptions): Promise<Tenant> {
      return apiConfig.httpClient.post<Tenant>(tenantPath(params.tenant_id, `domains/${segment(params.domain)}/verify`), undefined, options);
    },

    activate(params: TenantDomainParams, options?: RequestOptions): Promise<Tenant> {
      return apiConfig.httpClient.post<Tenant>(tenantPath(params.tenant_id, `domains/${segment(params.domain)}/activate`), undefined, options);
    },

    remove(params: TenantDomainParams, options?: RequestOptions): Promise<Tenant> {
      return apiConfig.httpClient.delete<Tenant>(tenantPath(params.tenant_id, `domains/${segment(params.domain)}`), options);
    },

    setSubdomains(params: SetDomainSubdomainsParams, options?: RequestOptions): Promise<Tenant> {
      return apiConfig.httpClient.put<Tenant>(
        tenantPath(params.tenant_id, `domains/${segment(params.domain)}/subdomains`),
        { expected_updated_at: params.expected_updated_at, subdomains: params.subdomains },
        options,
      );
    },
  },

  usage: {
    get(params: GetTenantUsageParams, options?: RequestOptions): Promise<TenantUsageSummary> {
      return apiConfig.httpClient.get<TenantUsageSummary>(tenantPath(params.tenant_id, "usage"), options);
    },
  },

  plan: {
    get(params: GetTenantPlanParams, options?: RequestOptions): Promise<TenantPlan | null> {
      return apiConfig.httpClient.get<TenantPlan | null>(tenantPath(params.tenant_id, "plan"), options);
    },
  },

  identityAccess: {
    invite(params: InviteTenantIdentityAccessParams, options?: RequestOptions): Promise<TenantIdentityAccess> {
      return apiConfig.httpClient.post<TenantIdentityAccess>(
        tenantPath(params.tenant_id, "identity-access"),
        { id: requireId(params.id, "identity access"), invite: params.invite, access_ids: params.access_ids },
        options,
      );
    },

    resendInvite(params: ResendTenantIdentityAccessInviteParams, options?: RequestOptions): Promise<boolean> {
      return apiConfig.httpClient.post<boolean>(
        tenantPath(params.tenant_id, `identity-access/${segment(requireId(params.id, "identity access"))}/invitation`),
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    find(params: FindTenantIdentityAccessParams, options?: RequestOptions): Promise<PaginatedResponse<ListedTenantIdentityAccess>> {
      const { tenant_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<ListedTenantIdentityAccess>>(tenantPath(tenant_id, "identity-access"), {
        ...options,
        params: query,
      });
    },

    findDirectory(
      params: FindTenantIdentityDirectoryParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<IdentityProfile>> {
      const { tenant_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<IdentityProfile>>(tenantPath(tenant_id, "identity-access/directory"), {
        ...options,
        params: query,
      });
    },

    findOwn(
      params: FindOwnTenantIdentityAccessParams = {},
      options?: RequestOptions,
    ): Promise<PaginatedResponse<TenantIdentityAccessWithTenant>> {
      return apiConfig.httpClient.get<PaginatedResponse<TenantIdentityAccessWithTenant>>("/v1/tenants/identity-access", {
        ...options,
        params,
      });
    },

    getOwn(params: GetOwnTenantIdentityAccessParams, options?: RequestOptions): Promise<TenantIdentityAccessWithTenant | null> {
      return apiConfig.httpClient.get<TenantIdentityAccessWithTenant | null>(tenantPath(params.tenant_id, "identity-access/me"), options);
    },

    acceptInvite(params: AcceptTenantInviteParams, options?: RequestOptions): Promise<TenantIdentityAccess> {
      return apiConfig.httpClient.post<TenantIdentityAccess>(
        tenantPath(params.tenant_id, `identity-access/${segment(requireId(params.id, "identity access"))}/accept`),
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    delete(params: DeleteTenantIdentityAccessParams, options?: RequestOptions): Promise<true> {
      return apiConfig.httpClient.delete<true>(
        tenantPath(params.tenant_id, `identity-access/${segment(requireId(params.id, "identity access"))}`),
        {
          ...options,
          params: { expected_updated_at: params.expected_updated_at },
        },
      );
    },

    updateAccess(params: UpdateTenantIdentityAccessParams, options?: RequestOptions): Promise<TenantIdentityAccess> {
      return apiConfig.httpClient.put<TenantIdentityAccess>(
        tenantPath(params.tenant_id, `identity-access/${segment(requireId(params.id, "identity access"))}/access`),
        { expected_updated_at: params.expected_updated_at, access_ids: params.access_ids },
        options,
      );
    },

    changeStatus(params: ChangeTenantIdentityAccessStatusParams, options?: RequestOptions): Promise<TenantIdentityAccess> {
      return apiConfig.httpClient.put<TenantIdentityAccess>(
        tenantPath(params.tenant_id, `identity-access/${segment(requireId(params.id, "identity access"))}/status`),
        { expected_updated_at: params.expected_updated_at, status: params.status },
        options,
      );
    },

    findSessions(
      params: FindTenantIdentitySessionsParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<Session>> {
      const { tenant_id, id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<Session>>(
        tenantPath(tenant_id, `identity-access/${segment(requireId(id, "identity access"))}/sessions`),
        { ...options, params: query },
      );
    },

    revokeSession(params: RevokeTenantIdentitySessionParams, options?: RequestOptions): Promise<Session> {
      return apiConfig.httpClient.delete<Session>(
        tenantPath(
          params.tenant_id,
          `identity-access/${segment(requireId(params.id, "identity access"))}/sessions/${segment(requireId(params.session_id, "session"))}`,
        ),
        options,
      );
    },
  },
});
