import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  FindSpaceChildrenParams,
  GetSpaceChildByKeyParams,
  GetSpaceListingParams,
  GetSpaceSetupParams,
  ResolveSpaceParams,
  SpaceListing,
  SpaceSetup,
} from "../types/client";
import type {
  AddTenantDomainParams,
  ArchiveTenantParams,
  CreateTenantParams,
  FindTestTenantsByLiveTenantsParams,
  FindTestTenantsParams,
  GetTenantParams,
  GetTenantPlanParams,
  GetTenantUsageParams,
  RequestTenantDeletionParams,
  ResumeTenantParams,
  SetDomainSubdomainsParams,
  SetStandardTenantRecordsParams,
  Space,
  SpaceChildrenFindParams,
  SpaceRead,
  SuspendTenantParams,
  TenantDomainParams,
  TenantPlan,
  TenantUsageSummary,
  UpdateTenantParams,
  WipeTenantParams,
} from "../types/tenant";
import type {
  AcceptTenantInviteParams,
  ChangeTenantIdentityAccessStatusParams,
  DeleteTenantIdentityAccessParams,
  FindTenantIdentityDirectoryParams,
  FindTenantIdentitySessionsParams,
  GetOwnTenantIdentityAccessParams,
  IdentityProfile,
  InviteTenantIdentityAccessParams,
  ResendTenantIdentityAccessInviteParams,
  RevokeTenantIdentitySessionParams,
  TenantIdentityAccess,
  TenantIdentityAccessWithTenant,
  UpdateTenantIdentityAccessParams,
} from "../types/access";
import type { AuditLog, AuditLogFindParams } from "../types/auditLog";
import type { GetVerificationActivityParams, Session, VerificationActivity } from "../types/session";
import { requireTenantId } from "../utils/tenantTarget";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, tenantPath } from "./paths";

export const createAuditLogApi = (apiConfig: ApiConfig) => ({
  find(params: AuditLogFindParams, options?: RequestOptions): Promise<PaginatedResponse<AuditLog>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<AuditLog>>(tenantPath(space_id, "audit-logs/query"), body, options);
  },
});

export const createTenantApi = (apiConfig: ApiConfig) => ({
  resolve(params: ResolveSpaceParams, options?: RequestOptions): Promise<SpaceListing> {
    const domain = params.domain.trim();
    if (!domain) throw new TypeError("Resolving a space needs its domain");
    return apiConfig.httpClient.get<SpaceListing>("/v1/resolve", { ...options, params: { domain } });
  },

  setup(params: GetSpaceSetupParams, options?: RequestOptions): Promise<SpaceSetup> {
    return apiConfig.httpClient.get<SpaceSetup>(tenantPath(params.space_id, "setup"), options);
  },

  listing(params: GetSpaceListingParams, options?: RequestOptions): Promise<SpaceListing> {
    return apiConfig.httpClient.get<SpaceListing>(tenantPath(params.space_id, "listing"), options);
  },

  children(params: FindSpaceChildrenParams, options?: RequestOptions): Promise<SpaceListing[]> {
    const ids = params.ids.map((id) => requireTenantId(id));
    if (!ids.length) return Promise.resolve([]);
    return apiConfig.httpClient.get<SpaceListing[]>(tenantPath(params.space_id, "children"), {
      ...options,
      params: { ids },
    });
  },

  findChildrenByIds(params: FindSpaceChildrenParams, options?: RequestOptions): Promise<SpaceListing[]> {
    const ids = params.ids.map((id) => requireTenantId(id));
    if (!ids.length) return Promise.resolve([]);
    return apiConfig.httpClient.get<SpaceListing[]>(tenantPath(params.space_id, "children"), {
      ...options,
      params: { ids },
    });
  },

  findChildren(params: SpaceChildrenFindParams, options?: RequestOptions): Promise<PaginatedResponse<SpaceListing>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<SpaceListing>>(
      tenantPath(space_id, "children/query"),
      body,
      options,
    );
  },

  getChildByKey(params: GetSpaceChildByKeyParams, options?: RequestOptions): Promise<SpaceListing> {
    const key = params.key.trim();
    if (!key) throw new TypeError("Reading a child space by key needs its key");
    return apiConfig.httpClient.get<SpaceListing>(
      tenantPath(params.space_id, `children/by-key/${segment(key)}`),
      options,
    );
  },

  create(params: CreateTenantParams, options?: RequestOptions): Promise<Space> {
    requireId(params.id, "tenant");
    return apiConfig.httpClient.post<Space>("/v1/tenants", params, options);
  },

  update(params: UpdateTenantParams, options?: RequestOptions): Promise<Space> {
    const { id, ...body } = params;
    return apiConfig.httpClient.put<Space>(`/v1/tenants/${requireTenantId(id)}`, body, options);
  },

  get(params: GetTenantParams, options?: RequestOptions): Promise<SpaceRead> {
    return apiConfig.httpClient.get<SpaceRead>(`/v1/tenants/${requireTenantId(params.id)}`, options);
  },

  setStandardTenantRecords(params: SetStandardTenantRecordsParams, options?: RequestOptions): Promise<Space> {
    return apiConfig.httpClient.put<Space>(
      tenantPath(params.space_id, "standard-tenant-records"),
      { expected_updated_at: params.expected_updated_at, records: params.records },
      options,
    );
  },

  archive(params: ArchiveTenantParams, options?: RequestOptions): Promise<Space> {
    return apiConfig.httpClient.post<Space>(
      tenantPath(params.space_id, "archive"),
      { expected_updated_at: params.expected_updated_at },
      options,
    );
  },

  getVerificationActivity(params: GetVerificationActivityParams, options?: RequestOptions): Promise<VerificationActivity> {
    const query = "request_id" in params
      ? { request_id: requireId(params.request_id, "request") }
      : { outgoing_message_id: requireId(params.outgoing_message_id, "outgoing message") };
    return apiConfig.httpClient.get<VerificationActivity>(tenantPath(params.space_id, "verification-activity"), {
      ...options,
      params: query,
    });
  },

  suspend(params: SuspendTenantParams, options?: RequestOptions): Promise<Space> {
    return apiConfig.httpClient.post<Space>(
      tenantPath(params.space_id, "suspend"),
      { expected_updated_at: params.expected_updated_at, reason: params.reason },
      options,
    );
  },

  resume(params: ResumeTenantParams, options?: RequestOptions): Promise<Space> {
    return apiConfig.httpClient.post<Space>(
      tenantPath(params.space_id, "resume"),
      { expected_updated_at: params.expected_updated_at },
      options,
    );
  },

  requestDeletion(params: RequestTenantDeletionParams, options?: RequestOptions): Promise<Space> {
    return apiConfig.httpClient.post<Space>(
      `/v1/tenants/${requireTenantId(params.id)}/deletion`,
      {
        confirmation: params.confirmation,
        expected_updated_at: params.expected_updated_at,
        ...(params.acknowledge_open_disputes !== undefined
          ? { acknowledge_open_disputes: params.acknowledge_open_disputes }
          : {}),
      },
      options,
    );
  },

  testTenants: {
    find(params: FindTestTenantsParams, options?: RequestOptions): Promise<PaginatedResponse<Space>> {
      const { space_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<Space>>(tenantPath(space_id, "test-tenants"), { ...options, params: query });
    },

    findByLiveTenants(params: FindTestTenantsByLiveTenantsParams, options?: RequestOptions): Promise<PaginatedResponse<Space>> {
      return apiConfig.httpClient.get<PaginatedResponse<Space>>("/v1/tenants/test-tenants", {
        ...options,
        params: { live_tenant_ids: params.live_tenant_ids, limit: params.limit, cursor: params.cursor },
      });
    },
  },

  wipe(params: WipeTenantParams, options?: RequestOptions): Promise<Space> {
    const { id, ...body } = params;
    return apiConfig.httpClient.post<Space>(tenantPath(id, "wipe"), body, options);
  },

  domains: {
    add(params: AddTenantDomainParams, options?: RequestOptions): Promise<Space> {
      return apiConfig.httpClient.post<Space>(tenantPath(params.space_id, "domains"), { domain: params.domain }, options);
    },

    verify(params: TenantDomainParams, options?: RequestOptions): Promise<Space> {
      return apiConfig.httpClient.post<Space>(tenantPath(params.space_id, `domains/${segment(params.domain)}/verify`), undefined, options);
    },

    activate(params: TenantDomainParams, options?: RequestOptions): Promise<Space> {
      return apiConfig.httpClient.post<Space>(tenantPath(params.space_id, `domains/${segment(params.domain)}/activate`), undefined, options);
    },

    remove(params: TenantDomainParams, options?: RequestOptions): Promise<Space> {
      return apiConfig.httpClient.delete<Space>(tenantPath(params.space_id, `domains/${segment(params.domain)}`), options);
    },

    setSubdomains(params: SetDomainSubdomainsParams, options?: RequestOptions): Promise<Space> {
      return apiConfig.httpClient.put<Space>(
        tenantPath(params.space_id, `domains/${segment(params.domain)}/subdomains`),
        { expected_updated_at: params.expected_updated_at, subdomains: params.subdomains },
        options,
      );
    },
  },

  usage: {
    get(params: GetTenantUsageParams, options?: RequestOptions): Promise<TenantUsageSummary> {
      return apiConfig.httpClient.get<TenantUsageSummary>(tenantPath(params.space_id, "usage"), options);
    },
  },

  plan: {
    get(params: GetTenantPlanParams, options?: RequestOptions): Promise<TenantPlan | null> {
      return apiConfig.httpClient.get<TenantPlan | null>(tenantPath(params.space_id, "plan"), options);
    },
  },

  identityAccess: {
    invite(params: InviteTenantIdentityAccessParams, options?: RequestOptions): Promise<TenantIdentityAccess> {
      return apiConfig.httpClient.post<TenantIdentityAccess>(
        tenantPath(params.space_id, "identity-access"),
        { id: requireId(params.id, "identity access"), invite: params.invite, access_ids: params.access_ids },
        options,
      );
    },

    resendInvite(params: ResendTenantIdentityAccessInviteParams, options?: RequestOptions): Promise<boolean> {
      return apiConfig.httpClient.post<boolean>(
        tenantPath(params.space_id, `identity-access/${segment(requireId(params.id, "identity access"))}/invitation`),
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    findDirectory(
      params: FindTenantIdentityDirectoryParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<IdentityProfile>> {
      const { space_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<IdentityProfile>>(tenantPath(space_id, "identity-access/directory"), {
        ...options,
        params: query,
      });
    },

    getOwn(params: GetOwnTenantIdentityAccessParams, options?: RequestOptions): Promise<TenantIdentityAccessWithTenant | null> {
      return apiConfig.httpClient.get<TenantIdentityAccessWithTenant | null>(tenantPath(params.space_id, "identity-access/me"), options);
    },

    acceptInvite(params: AcceptTenantInviteParams, options?: RequestOptions): Promise<TenantIdentityAccess> {
      return apiConfig.httpClient.post<TenantIdentityAccess>(
        tenantPath(params.space_id, `identity-access/${segment(requireId(params.id, "identity access"))}/accept`),
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    delete(params: DeleteTenantIdentityAccessParams, options?: RequestOptions): Promise<true> {
      return apiConfig.httpClient.delete<true>(
        tenantPath(params.space_id, `identity-access/${segment(requireId(params.id, "identity access"))}`),
        {
          ...options,
          params: { expected_updated_at: params.expected_updated_at },
        },
      );
    },

    updateAccess(params: UpdateTenantIdentityAccessParams, options?: RequestOptions): Promise<TenantIdentityAccess> {
      return apiConfig.httpClient.put<TenantIdentityAccess>(
        tenantPath(params.space_id, `identity-access/${segment(requireId(params.id, "identity access"))}/access`),
        { expected_updated_at: params.expected_updated_at, access_ids: params.access_ids },
        options,
      );
    },

    changeStatus(params: ChangeTenantIdentityAccessStatusParams, options?: RequestOptions): Promise<TenantIdentityAccess> {
      return apiConfig.httpClient.put<TenantIdentityAccess>(
        tenantPath(params.space_id, `identity-access/${segment(requireId(params.id, "identity access"))}/status`),
        { expected_updated_at: params.expected_updated_at, status: params.status },
        options,
      );
    },

    findSessions(
      params: FindTenantIdentitySessionsParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<Session>> {
      const { space_id, id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<Session>>(
        tenantPath(space_id, `identity-access/${segment(requireId(id, "identity access"))}/sessions`),
        { ...options, params: query },
      );
    },

    revokeSession(params: RevokeTenantIdentitySessionParams, options?: RequestOptions): Promise<Session> {
      return apiConfig.httpClient.delete<Session>(
        tenantPath(
          params.space_id,
          `identity-access/${segment(requireId(params.id, "identity access"))}/sessions/${segment(requireId(params.session_id, "session"))}`,
        ),
        options,
      );
    },
  },
});
