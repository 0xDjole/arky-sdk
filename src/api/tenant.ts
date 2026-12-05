import type { AdminSessionUpdater, ApiConfig } from "../services/clientTypes";
import type { HttpClient } from "../types/httpClient";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  CreateTenantCardSetupParams,
  TenantCardSetup,
  TenantSubscriptionPayment,
  TenantRead,
  TenantPlanCharge,
  ReportTenantPlanPaymentParams,
  FindTenantPlanChargesParams,
  SetTenantSubscriptionCardParams,
  CancelTenantSubscriptionParams,
  GrantTenantPlanParams,
  FindTestTenantsParams,
  FindTestTenantsByLiveTenantsParams,
  WipeTenantParams,
  CreateTenantParams,
  OpenTenantParams,
  OpenedTenant,
  EndTenantGrantParams,
  GetTenantUsageParams,
  GetTenantPlanParams,
  FindTenantsParams,
  GetTenantParams,
  GetTenantSubscriptionParams,
  ReplaceTenantRolesParams,
  RequestTenantDeletionParams,
  ResumeTenantParams,
  SuspendTenantParams,
  ChangeTenantPlanParams,
  Tenant,
  TenantPlanSummary,
  TenantSubscription,
  TenantUsageSummary,
  UpdateTenantParams,
} from "../types/tenant";
import type {
  AcceptTenantInviteParams,
  ChangeTenantIdentityRolesStatusParams,
  DeleteTenantIdentityRolesParams,
  FindOwnTenantIdentityRolesParams,
  FindTenantIdentityDirectoryParams,
  FindTenantIdentityRolesParams,
  FindTenantIdentitySessionsParams,
  GetOwnTenantIdentityRolesParams,
  IdentityProfile,
  InviteTenantIdentityRolesParams,
  ListedTenantIdentityRoles,
  ResendTenantIdentityRolesInviteParams,
  RevokeTenantIdentitySessionParams,
  TenantIdentityRoles,
  TenantIdentityRolesWithTenant,
  UpdateTenantIdentityRolesParams,
} from "../types/tenantRole";
import type { Session } from "../types/session";
import { requireTenantId } from "../utils/tenantTarget";
import { requireId } from "../utils/ids";
import { segment, tenantPath } from "./paths";

export const createTenantOpenApi = (publicHttpClient: HttpClient, updateSession: AdminSessionUpdater) => ({
  async open(params: OpenTenantParams, options?: RequestOptions): Promise<OpenedTenant> {
    requireId(params.id, "tenant");
    requireId(params.type.owner.session_id, "sign-in session");
    const opened = await publicHttpClient.post<OpenedTenant>("/v1/tenants", params, options);
    updateSession(() => ({
      id: opened.session.id,
      access_token: opened.session.access_token,
      refresh_token: opened.session.refresh_token,
    }));
    return opened;
  },
});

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

  replaceRoles(params: ReplaceTenantRolesParams, options?: RequestOptions): Promise<Tenant> {
    return apiConfig.httpClient.put<Tenant>(
      tenantPath(params.tenant_id, "roles"),
      { expected_updated_at: params.expected_updated_at, roles: params.roles },
      options,
    );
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

  subscription: {
    get(params: GetTenantSubscriptionParams, options?: RequestOptions): Promise<TenantSubscription> {
      return apiConfig.httpClient.get<TenantSubscription>(tenantPath(params.tenant_id, "subscription"), options);
    },

    changePlan(params: ChangeTenantPlanParams, options?: RequestOptions): Promise<TenantSubscription> {
      const { tenant_id, ...body } = params;
      return apiConfig.httpClient.put<TenantSubscription>(tenantPath(tenant_id, "subscription/plan"), body, options);
    },
    createCardSetup(params: CreateTenantCardSetupParams, options?: RequestOptions): Promise<TenantCardSetup> {
      return apiConfig.httpClient.post<TenantCardSetup>(`/v1/networks/${segment(requireId(params.network_id, "network"))}/card-setups`,
        { id: requireId(params.id, "card setup"), tenant_id: requireTenantId(params.tenant_id) }, options);
    },
    setCard(params: SetTenantSubscriptionCardParams, options?: RequestOptions): Promise<TenantSubscription> {
      const { tenant_id, ...body } = params;
      return apiConfig.httpClient.put<TenantSubscription>(tenantPath(tenant_id, "subscription/card"), body, options);
    },
    pendingPayment(params: GetTenantSubscriptionParams, options?: RequestOptions): Promise<TenantSubscriptionPayment> {
      return apiConfig.httpClient.get<TenantSubscriptionPayment>(tenantPath(params.tenant_id, "subscription/payment"), options);
    },
    reportPayment(params: ReportTenantPlanPaymentParams, options?: RequestOptions): Promise<TenantPlanCharge> {
      return apiConfig.httpClient.post<TenantPlanCharge>(
        tenantPath(params.tenant_id, "subscription/payment/report"),
        { payment_intent_id: params.payment_intent_id },
        options,
      );
    },
    findCharges(params: FindTenantPlanChargesParams, options?: RequestOptions): Promise<PaginatedResponse<TenantPlanCharge>> {
      return apiConfig.httpClient.get<PaginatedResponse<TenantPlanCharge>>(tenantPath(params.tenant_id, "subscription/charges"), {
        ...options,
        params: { limit: params.limit, cursor: params.cursor },
      });
    },
    cancel(params: CancelTenantSubscriptionParams, options?: RequestOptions): Promise<TenantSubscription> {
      const { tenant_id, ...body } = params;
      return apiConfig.httpClient.post<TenantSubscription>(tenantPath(tenant_id, "subscription/cancel"), body, options);
    },
    grant(params: GrantTenantPlanParams, options?: RequestOptions): Promise<TenantSubscription> {
      const { tenant_id, ...body } = params;
      return apiConfig.httpClient.post<TenantSubscription>(tenantPath(tenant_id, "subscription/grant"), body, options);
    },
    endGrant(params: EndTenantGrantParams, options?: RequestOptions): Promise<TenantSubscription> {
      const { tenant_id, ...body } = params;
      return apiConfig.httpClient.post<TenantSubscription>(tenantPath(tenant_id, "subscription/end-grant"), body, options);
    },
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

  usage: {
    get(params: GetTenantUsageParams, options?: RequestOptions): Promise<TenantUsageSummary> {
      return apiConfig.httpClient.get<TenantUsageSummary>(tenantPath(params.tenant_id, "usage"), options);
    },
  },

  plan: {
    get(params: GetTenantPlanParams, options?: RequestOptions): Promise<TenantPlanSummary> {
      return apiConfig.httpClient.get<TenantPlanSummary>(tenantPath(params.tenant_id, "plan"), options);
    },
  },

  identityRoles: {
    invite(params: InviteTenantIdentityRolesParams, options?: RequestOptions): Promise<TenantIdentityRoles> {
      return apiConfig.httpClient.post<TenantIdentityRoles>(
        tenantPath(params.tenant_id, "invitation"),
        { id: requireId(params.id, "identity roles"), invite: params.invite, role_ids: params.role_ids },
        options,
      );
    },

    resendInvite(params: ResendTenantIdentityRolesInviteParams, options?: RequestOptions): Promise<boolean> {
      return apiConfig.httpClient.post<boolean>(
        tenantPath(params.tenant_id, `members/${segment(requireId(params.id, "identity roles"))}/invitation`),
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    find(params: FindTenantIdentityRolesParams, options?: RequestOptions): Promise<PaginatedResponse<ListedTenantIdentityRoles>> {
      const { tenant_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<ListedTenantIdentityRoles>>(tenantPath(tenant_id, "members"), {
        ...options,
        params: query,
      });
    },

    findDirectory(
      params: FindTenantIdentityDirectoryParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<IdentityProfile>> {
      const { tenant_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<IdentityProfile>>(tenantPath(tenant_id, "members/directory"), {
        ...options,
        params: query,
      });
    },

    findOwn(
      params: FindOwnTenantIdentityRolesParams = {},
      options?: RequestOptions,
    ): Promise<PaginatedResponse<TenantIdentityRolesWithTenant>> {
      return apiConfig.httpClient.get<PaginatedResponse<TenantIdentityRolesWithTenant>>("/v1/tenants/memberships", {
        ...options,
        params,
      });
    },

    getOwn(params: GetOwnTenantIdentityRolesParams, options?: RequestOptions): Promise<TenantIdentityRolesWithTenant | null> {
      return apiConfig.httpClient.get<TenantIdentityRolesWithTenant | null>(tenantPath(params.tenant_id, "membership"), options);
    },

    acceptInvite(params: AcceptTenantInviteParams, options?: RequestOptions): Promise<TenantIdentityRoles> {
      return apiConfig.httpClient.post<TenantIdentityRoles>(
        tenantPath(params.tenant_id, `members/${segment(requireId(params.id, "identity roles"))}/accept`),
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    delete(params: DeleteTenantIdentityRolesParams, options?: RequestOptions): Promise<true> {
      return apiConfig.httpClient.delete<true>(
        tenantPath(params.tenant_id, `members/${segment(requireId(params.id, "identity roles"))}`),
        {
          ...options,
          params: { expected_updated_at: params.expected_updated_at },
        },
      );
    },

    updateRoles(params: UpdateTenantIdentityRolesParams, options?: RequestOptions): Promise<TenantIdentityRoles> {
      return apiConfig.httpClient.put<TenantIdentityRoles>(
        tenantPath(params.tenant_id, `members/${segment(requireId(params.id, "identity roles"))}/roles`),
        { expected_updated_at: params.expected_updated_at, role_ids: params.role_ids },
        options,
      );
    },

    changeStatus(params: ChangeTenantIdentityRolesStatusParams, options?: RequestOptions): Promise<TenantIdentityRoles> {
      return apiConfig.httpClient.put<TenantIdentityRoles>(
        tenantPath(params.tenant_id, `members/${segment(requireId(params.id, "identity roles"))}/status`),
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
        tenantPath(tenant_id, `members/${segment(requireId(id, "identity roles"))}/sessions`),
        { ...options, params: query },
      );
    },

    revokeSession(params: RevokeTenantIdentitySessionParams, options?: RequestOptions): Promise<Session> {
      return apiConfig.httpClient.delete<Session>(
        tenantPath(
          params.tenant_id,
          `members/${segment(requireId(params.id, "identity roles"))}/sessions/${segment(requireId(params.session_id, "session"))}`,
        ),
        options,
      );
    },
  },
});
