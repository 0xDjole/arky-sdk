import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse, RemovedResponse } from "../types/common";
import type {
  Network, NetworkPlan, NetworkProvider, FindNetworksParams, GetNetworkParams, CreateNetworkParams,
  UpdateNetworkParams, DeleteNetworkParams, FindNetworkPlansParams, CreateNetworkPlanParams,
  UpdateNetworkPlanParams, DeleteNetworkPlanParams, FindNetworkProvidersParams, GetNetworkProviderParams,
  SetNetworkProviderStatusParams, DeleteNetworkProviderParams, ConnectNetworkResendParams,
  ReplaceNetworkResendKeyParams, UpdateNetworkResendParams, ConnectNetworkStripeParams,
  ReplaceNetworkStripeKeysParams, ConnectNetworkTwilioParams, ReplaceNetworkTwilioAuthTokenParams,
  ConnectNetworkElevenLabsParams, SetUpNetworkElevenLabsAgainParams, ConnectNetworkAnthropicParams, ReplaceNetworkAnthropicKeyParams, FindNetworkTenantsParams, SearchNetworkTenantsParams,
  NetworkRole, ListedNetworkMembership, NetworkMembership, OwnNetworkMembership,
  FindNetworkRolesParams, GetNetworkRoleParams, CreateNetworkRoleParams, UpdateNetworkRoleParams,
  DeleteNetworkRoleParams, FindNetworkMembersParams, InviteNetworkMemberParams,
  UpdateNetworkMemberRolesParams, ChangeNetworkMemberStatusParams, DeleteNetworkMemberParams,
  GetOwnNetworkMembershipParams, AcceptNetworkInviteParams, FindNetworkTenantSubscriptionsParams,
  ResetNetworkMemberSecondFactorParams, NetworkTenant, GetNetworkTenantParams, NameNetworkTenantOwnerParams,
  ReplaceNetworkPhoneOrderParams, ReplaceNetworkMessageBudgetParams, ReplaceNetworkSubdomainsParams, SetNetworkUserGuardiansParams,
  GetNetworkUsageParams, NetworkUsage, SetNetworkTenantSubdomainParams,
  NetworkAuditEntry, FindNetworkAuditLogsParams, BlockNetworkIdentityParams, UnblockNetworkIdentityParams,
  ConnectNetworkWhatsAppParams, ReplaceNetworkWhatsAppKeysParams, ConnectNetworkViberParams,
  ReplaceNetworkViberKeysParams, ConnectNetworkTurnstileParams, ReplaceNetworkTurnstileKeyParams,
  FindNetworkTenantRolesParams, GetNetworkTenantRoleParams, CreateNetworkTenantRoleParams,
  UpdateNetworkTenantRoleParams, DeleteNetworkTenantRoleParams,
  StartIdentityRecoveryParams, IdentityRecoveryStarted, GetVerificationActivityParams, VerificationActivity,
} from "../types/network";
import type {
  FindNetworkGuardiansParams, GrantNetworkGuardianParams, NetworkGuardian, RevokeNetworkGuardianParams,
} from "../types/guardian";
import type { ReplaceNetworkCheckoutParams } from "../types/checkoutPolicy";
import type { NetworkTenantRole } from "../types/tenantRole";
import type { Tenant, TenantSubscription } from "../types/tenant";
import type { ListedMember } from "../types/member";
import type { IdentityStatusReview } from "../types/user";
import { requireId } from "../utils/ids";
import { segment } from "./paths";

function networkPath(id: string): string { return `/v1/networks/${segment(requireId(id, "network"))}`; }

function providerPath(networkId: string, id: string): string {
  return `${networkPath(networkId)}/providers/${segment(requireId(id, "network provider"))}`;
}

function rolePath(networkId: string, id: string): string {
  return `${networkPath(networkId)}/roles/${segment(requireId(id, "network role"))}`;
}

function networkUserPath(networkId: string, identityId: string): string {
  return `${networkPath(networkId)}/users/${segment(requireId(identityId, "user"))}`;
}

function tenantRolePath(networkId: string, id: string): string {
  return `${networkPath(networkId)}/tenant-roles/${segment(requireId(id, "network tenant role"))}`;
}

function memberPath(networkId: string, id: string): string {
  return `${networkPath(networkId)}/members/${segment(requireId(id, "network membership"))}`;
}

export const createNetworkApi = (apiConfig: ApiConfig) => ({
  find(params: FindNetworksParams = {}, options?: RequestOptions): Promise<PaginatedResponse<Network>> {
    return apiConfig.httpClient.get<PaginatedResponse<Network>>("/v1/networks", { ...options, params });
  },
  get(params: GetNetworkParams, options?: RequestOptions): Promise<Network> {
    return apiConfig.httpClient.get<Network>(networkPath(params.id), options);
  },
  create(params: CreateNetworkParams, options?: RequestOptions): Promise<Network> {
    requireId(params.id, "network");
    return apiConfig.httpClient.post<Network>("/v1/networks", {
      id: params.id,
      name: params.name,
      identity: params.identity,
      ...(params.phone_order !== undefined ? { phone_order: params.phone_order } : {}),
      ...(params.checkout !== undefined ? { checkout: params.checkout } : {}),
      ...(params.subdomains !== undefined ? { subdomains: params.subdomains } : {}),
    }, options);
  },
  update(params: UpdateNetworkParams, options?: RequestOptions): Promise<Network> {
    return apiConfig.httpClient.patch<Network>(
      networkPath(params.id),
      { expected_updated_at: params.expected_updated_at, name: params.name },
      options,
    );
  },
  replacePhoneOrder(params: ReplaceNetworkPhoneOrderParams, options?: RequestOptions): Promise<Network> {
    return apiConfig.httpClient.put<Network>(
      `${networkPath(params.id)}/phone-order`,
      { expected_updated_at: params.expected_updated_at, phone_order: params.phone_order },
      options,
    );
  },
  replaceMessageBudget(params: ReplaceNetworkMessageBudgetParams, options?: RequestOptions): Promise<Network> {
    return apiConfig.httpClient.put<Network>(
      `${networkPath(params.id)}/message-budget`,
      { expected_updated_at: params.expected_updated_at, message_budget: params.message_budget },
      options,
    );
  },
  getUsage(params: GetNetworkUsageParams, options?: RequestOptions): Promise<NetworkUsage> {
    return apiConfig.httpClient.get<NetworkUsage>(`${networkPath(params.network_id)}/usage`, {
      ...options,
      params: { month: params.month, ids: params.ids },
    });
  },
  replaceSubdomains(params: ReplaceNetworkSubdomainsParams, options?: RequestOptions): Promise<Network> {
    return apiConfig.httpClient.put<Network>(
      `${networkPath(params.id)}/subdomains`,
      { expected_updated_at: params.expected_updated_at, subdomains: params.subdomains },
      options,
    );
  },
  setUserGuardians(params: SetNetworkUserGuardiansParams, options?: RequestOptions): Promise<Network> {
    return apiConfig.httpClient.put<Network>(
      `${networkPath(params.id)}/user-guardians`,
      { expected_updated_at: params.expected_updated_at, guardians: params.guardians },
      options,
    );
  },
  replaceCheckout(params: ReplaceNetworkCheckoutParams, options?: RequestOptions): Promise<Network> {
    return apiConfig.httpClient.put<Network>(
      `${networkPath(params.network_id)}/checkout`,
      { expected_updated_at: params.expected_updated_at, checkout: params.checkout },
      options,
    );
  },
  delete(params: DeleteNetworkParams, options?: RequestOptions): Promise<Network> {
    return apiConfig.httpClient.delete<Network>(networkPath(params.id), {
      ...options, params: { expected_updated_at: params.expected_updated_at },
    });
  },
  provider: {
    find(params: FindNetworkProvidersParams, options?: RequestOptions): Promise<PaginatedResponse<NetworkProvider>> {
      return apiConfig.httpClient.get<PaginatedResponse<NetworkProvider>>(`${networkPath(params.network_id)}/providers`, {
        ...options, params: { limit: params.limit, cursor: params.cursor },
      });
    },
    get(params: GetNetworkProviderParams, options?: RequestOptions): Promise<NetworkProvider> {
      return apiConfig.httpClient.get<NetworkProvider>(providerPath(params.network_id, params.id), options);
    },
    setStatus(params: SetNetworkProviderStatusParams, options?: RequestOptions): Promise<NetworkProvider> {
      return apiConfig.httpClient.put<NetworkProvider>(
        `${providerPath(params.network_id, params.id)}/status`,
        { expected_updated_at: params.expected_updated_at, status: params.status },
        options,
      );
    },
    delete(params: DeleteNetworkProviderParams, options?: RequestOptions): Promise<NetworkProvider> {
      return apiConfig.httpClient.delete<NetworkProvider>(providerPath(params.network_id, params.id), {
        ...options, params: { expected_updated_at: params.expected_updated_at },
      });
    },
    connectResend(params: ConnectNetworkResendParams, options?: RequestOptions): Promise<NetworkProvider> {
      requireId(params.id, "network provider");
      return apiConfig.httpClient.post<NetworkProvider>(`${networkPath(params.network_id)}/providers/resend`, {
        id: params.id,
        api_key: params.api_key,
        from_name: params.from_name,
        from_address: params.from_address,
        tenant_addresses: params.tenant_addresses,
      }, options);
    },
    replaceResendKey(params: ReplaceNetworkResendKeyParams, options?: RequestOptions): Promise<NetworkProvider> {
      return apiConfig.httpClient.put<NetworkProvider>(
        `${providerPath(params.network_id, params.id)}/resend-key`,
        { expected_updated_at: params.expected_updated_at, api_key: params.api_key },
        options,
      );
    },
    updateResend(params: UpdateNetworkResendParams, options?: RequestOptions): Promise<NetworkProvider> {
      return apiConfig.httpClient.put<NetworkProvider>(`${providerPath(params.network_id, params.id)}/resend`, {
        expected_updated_at: params.expected_updated_at,
        from_name: params.from_name,
        from_address: params.from_address,
        tenant_addresses: params.tenant_addresses,
      }, options);
    },
    connectStripe(params: ConnectNetworkStripeParams, options?: RequestOptions): Promise<NetworkProvider> {
      requireId(params.id, "network provider");
      return apiConfig.httpClient.post<NetworkProvider>(`${networkPath(params.network_id)}/providers/stripe`, {
        id: params.id,
        publishable_key: params.publishable_key,
        secret_key: params.secret_key,
        webhook_secret: params.webhook_secret,
      }, options);
    },
    replaceStripeKeys(params: ReplaceNetworkStripeKeysParams, options?: RequestOptions): Promise<NetworkProvider> {
      return apiConfig.httpClient.put<NetworkProvider>(`${providerPath(params.network_id, params.id)}/stripe-keys`, {
        expected_updated_at: params.expected_updated_at,
        publishable_key: params.publishable_key,
        secret_key: params.secret_key,
        webhook_secret: params.webhook_secret,
      }, options);
    },
    connectTwilio(params: ConnectNetworkTwilioParams, options?: RequestOptions): Promise<NetworkProvider> {
      requireId(params.id, "network provider");
      return apiConfig.httpClient.post<NetworkProvider>(`${networkPath(params.network_id)}/providers/twilio`, {
        id: params.id,
        account_sid: params.account_sid,
        auth_token: params.auth_token,
      }, options);
    },
    replaceTwilioAuthToken(params: ReplaceNetworkTwilioAuthTokenParams, options?: RequestOptions): Promise<NetworkProvider> {
      return apiConfig.httpClient.put<NetworkProvider>(
        `${providerPath(params.network_id, params.id)}/twilio-auth-token`,
        { expected_updated_at: params.expected_updated_at, auth_token: params.auth_token },
        options,
      );
    },
    connectElevenLabs(params: ConnectNetworkElevenLabsParams, options?: RequestOptions): Promise<NetworkProvider> {
      requireId(params.id, "network provider");
      return apiConfig.httpClient.post<NetworkProvider>(`${networkPath(params.network_id)}/providers/elevenlabs`, {
        id: params.id,
        api_key: params.api_key,
        region: params.region,
      }, options);
    },
    setUpElevenLabsAgain(params: SetUpNetworkElevenLabsAgainParams, options?: RequestOptions): Promise<NetworkProvider> {
      return apiConfig.httpClient.post<NetworkProvider>(
        `${providerPath(params.network_id, params.id)}/elevenlabs-setup`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },
    connectAnthropic(params: ConnectNetworkAnthropicParams, options?: RequestOptions): Promise<NetworkProvider> {
      requireId(params.id, "network provider");
      return apiConfig.httpClient.post<NetworkProvider>(`${networkPath(params.network_id)}/providers/anthropic`, {
        id: params.id,
        api_key: params.api_key,
      }, options);
    },
    replaceAnthropicKey(params: ReplaceNetworkAnthropicKeyParams, options?: RequestOptions): Promise<NetworkProvider> {
      return apiConfig.httpClient.put<NetworkProvider>(
        `${providerPath(params.network_id, params.id)}/anthropic-key`,
        { expected_updated_at: params.expected_updated_at, api_key: params.api_key },
        options,
      );
    },
    connectWhatsApp(params: ConnectNetworkWhatsAppParams, options?: RequestOptions): Promise<NetworkProvider> {
      requireId(params.id, "network provider");
      return apiConfig.httpClient.post<NetworkProvider>(`${networkPath(params.network_id)}/providers/whatsapp`, {
        id: params.id,
        phone_number_id: params.phone_number_id,
        access_token: params.access_token,
        webhook_secret: params.webhook_secret,
      }, options);
    },
    replaceWhatsAppKeys(params: ReplaceNetworkWhatsAppKeysParams, options?: RequestOptions): Promise<NetworkProvider> {
      return apiConfig.httpClient.put<NetworkProvider>(`${providerPath(params.network_id, params.id)}/whatsapp-keys`, {
        expected_updated_at: params.expected_updated_at,
        access_token: params.access_token,
        webhook_secret: params.webhook_secret,
      }, options);
    },
    connectViber(params: ConnectNetworkViberParams, options?: RequestOptions): Promise<NetworkProvider> {
      requireId(params.id, "network provider");
      return apiConfig.httpClient.post<NetworkProvider>(`${networkPath(params.network_id)}/providers/viber`, {
        id: params.id,
        sender: params.sender,
        api_key: params.api_key,
        webhook_secret: params.webhook_secret,
      }, options);
    },
    replaceViberKeys(params: ReplaceNetworkViberKeysParams, options?: RequestOptions): Promise<NetworkProvider> {
      return apiConfig.httpClient.put<NetworkProvider>(`${providerPath(params.network_id, params.id)}/viber-keys`, {
        expected_updated_at: params.expected_updated_at,
        api_key: params.api_key,
        webhook_secret: params.webhook_secret,
      }, options);
    },
    connectTurnstile(params: ConnectNetworkTurnstileParams, options?: RequestOptions): Promise<NetworkProvider> {
      requireId(params.id, "network provider");
      return apiConfig.httpClient.post<NetworkProvider>(`${networkPath(params.network_id)}/providers/turnstile`, {
        id: params.id,
        site_key: params.site_key,
        secret_key: params.secret_key,
      }, options);
    },
    replaceTurnstileKey(params: ReplaceNetworkTurnstileKeyParams, options?: RequestOptions): Promise<NetworkProvider> {
      return apiConfig.httpClient.put<NetworkProvider>(
        `${providerPath(params.network_id, params.id)}/turnstile-key`,
        { expected_updated_at: params.expected_updated_at, secret_key: params.secret_key },
        options,
      );
    },
  },
  plan: {
    find(params: FindNetworkPlansParams, options?: RequestOptions): Promise<PaginatedResponse<NetworkPlan>> {
      const { network_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<NetworkPlan>>(`${networkPath(network_id)}/plans`, { ...options, params: query });
    },
    create(params: CreateNetworkPlanParams, options?: RequestOptions): Promise<NetworkPlan> {
      const { network_id, ...body } = params;
      requireId(params.id, "network plan");
      return apiConfig.httpClient.post<NetworkPlan>(`${networkPath(network_id)}/plans`, body, options);
    },
    update(params: UpdateNetworkPlanParams, options?: RequestOptions): Promise<NetworkPlan> {
      const { network_id, id, ...body } = params;
      return apiConfig.httpClient.patch<NetworkPlan>(`${networkPath(network_id)}/plans/${segment(requireId(id, "network plan"))}`, body, options);
    },
    delete(params: DeleteNetworkPlanParams, options?: RequestOptions): Promise<NetworkPlan> {
      return apiConfig.httpClient.delete<NetworkPlan>(`${networkPath(params.network_id)}/plans/${segment(requireId(params.id, "network plan"))}`, {
        ...options, params: { expected_updated_at: params.expected_updated_at },
      });
    },
  },
  tenant: {
    find(params: FindNetworkTenantsParams, options?: RequestOptions): Promise<PaginatedResponse<NetworkTenant>> {
      const { network_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<NetworkTenant>>(`${networkPath(network_id)}/tenants`, { ...options, params: query });
    },
    search(params: SearchNetworkTenantsParams, options?: RequestOptions): Promise<PaginatedResponse<NetworkTenant>> {
      const { network_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<NetworkTenant>>(`${networkPath(network_id)}/tenants/search`, {
        ...options,
        params: query,
      });
    },
    get(params: GetNetworkTenantParams, options?: RequestOptions): Promise<NetworkTenant> {
      return apiConfig.httpClient.get<NetworkTenant>(
        `${networkPath(params.network_id)}/tenants/${segment(requireId(params.tenant_id, "tenant"))}`,
        options,
      );
    },
    findSubscriptions(params: FindNetworkTenantSubscriptionsParams, options?: RequestOptions): Promise<TenantSubscription[]> {
      return apiConfig.httpClient.get<TenantSubscription[]>(`${networkPath(params.network_id)}/tenant-subscriptions`, {
        ...options,
        params: { ids: params.ids },
      });
    },
    nameOwner(params: NameNetworkTenantOwnerParams, options?: RequestOptions): Promise<Tenant> {
      return apiConfig.httpClient.put<Tenant>(
        `${networkPath(params.network_id)}/tenants/${segment(requireId(params.tenant_id, "tenant"))}/owner`,
        { email: params.email, language: params.language, expected_updated_at: params.expected_updated_at },
        options,
      );
    },
    setSubdomain(params: SetNetworkTenantSubdomainParams, options?: RequestOptions): Promise<Tenant> {
      return apiConfig.httpClient.put<Tenant>(
        `${networkPath(params.network_id)}/tenants/${segment(requireId(params.tenant_id, "tenant"))}/subdomain`,
        { expected_updated_at: params.expected_updated_at, subdomain: params.subdomain },
        options,
      );
    },
  },
  role: {
    find(params: FindNetworkRolesParams, options?: RequestOptions): Promise<PaginatedResponse<NetworkRole>> {
      return apiConfig.httpClient.get<PaginatedResponse<NetworkRole>>(`${networkPath(params.network_id)}/roles`, {
        ...options, params: { limit: params.limit, cursor: params.cursor },
      });
    },
    get(params: GetNetworkRoleParams, options?: RequestOptions): Promise<NetworkRole> {
      return apiConfig.httpClient.get<NetworkRole>(rolePath(params.network_id, params.id), options);
    },
    create(params: CreateNetworkRoleParams, options?: RequestOptions): Promise<NetworkRole> {
      requireId(params.id, "network role");
      return apiConfig.httpClient.post<NetworkRole>(`${networkPath(params.network_id)}/roles`, {
        id: params.id,
        key: params.key,
        permissions: params.permissions,
      }, options);
    },
    update(params: UpdateNetworkRoleParams, options?: RequestOptions): Promise<NetworkRole> {
      return apiConfig.httpClient.put<NetworkRole>(rolePath(params.network_id, params.id), {
        expected_updated_at: params.expected_updated_at,
        key: params.key,
        permissions: params.permissions,
      }, options);
    },
    delete(params: DeleteNetworkRoleParams, options?: RequestOptions): Promise<NetworkRole> {
      return apiConfig.httpClient.delete<NetworkRole>(rolePath(params.network_id, params.id), {
        ...options, params: { expected_updated_at: params.expected_updated_at },
      });
    },
  },
  user: {
    startRecovery(params: StartIdentityRecoveryParams, options?: RequestOptions): Promise<IdentityRecoveryStarted> {
      return apiConfig.httpClient.post<IdentityRecoveryStarted>(
        `${networkUserPath(params.network_id, params.identity_id)}/recovery`,
        { id: requireId(params.id, "identity recovery"), lost: params.lost },
        options,
      );
    },
    findGuardians(params: FindNetworkGuardiansParams, options?: RequestOptions): Promise<NetworkGuardian[]> {
      return apiConfig.httpClient.get<NetworkGuardian[]>(`${networkUserPath(params.network_id, params.identity_id)}/guardians`, options);
    },
    grantGuardian(params: GrantNetworkGuardianParams, options?: RequestOptions): Promise<NetworkGuardian[]> {
      return apiConfig.httpClient.post<NetworkGuardian[]>(
        `${networkUserPath(params.network_id, params.identity_id)}/guardians`,
        {
          guardian_identity_id: requireId(params.guardian_identity_id, "guardian"),
          approval_reference: params.approval_reference,
          verified_by_identity_id: requireId(params.verified_by_identity_id, "verifier"),
        },
        options,
      );
    },
    revokeGuardian(params: RevokeNetworkGuardianParams, options?: RequestOptions): Promise<RemovedResponse> {
      return apiConfig.httpClient.delete<RemovedResponse>(
        `${networkUserPath(params.network_id, params.identity_id)}/guardians/${segment(requireId(params.grant_id, "guardian grant"))}`,
        options,
      );
    },
  },
  auditLog: {
    find(params: FindNetworkAuditLogsParams, options?: RequestOptions): Promise<PaginatedResponse<NetworkAuditEntry>> {
      const { network_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<NetworkAuditEntry>>(`${networkPath(network_id)}/audit-logs`, {
        ...options,
        params: query,
      });
    },
  },
  identity: {
    block(params: BlockNetworkIdentityParams, options?: RequestOptions): Promise<IdentityStatusReview> {
      return apiConfig.httpClient.post<IdentityStatusReview>(
        `${networkPath(params.network_id)}/identities/${segment(requireId(params.identity_id, "identity"))}/block`,
        { reason: params.reason },
        options,
      );
    },
    unblock(params: UnblockNetworkIdentityParams, options?: RequestOptions): Promise<IdentityStatusReview> {
      return apiConfig.httpClient.post<IdentityStatusReview>(
        `${networkPath(params.network_id)}/identities/${segment(requireId(params.identity_id, "identity"))}/unblock`,
        undefined,
        options,
      );
    },
  },
  getVerificationActivity(params: GetVerificationActivityParams, options?: RequestOptions): Promise<VerificationActivity> {
    const query = "request_id" in params
      ? { request_id: requireId(params.request_id, "request") }
      : { outgoing_message_id: requireId(params.outgoing_message_id, "outgoing message") };
    return apiConfig.httpClient.get<VerificationActivity>(`${networkPath(params.network_id)}/verification-activity`, {
      ...options,
      params: query,
    });
  },
  tenantRole: {
    find(params: FindNetworkTenantRolesParams, options?: RequestOptions): Promise<PaginatedResponse<NetworkTenantRole>> {
      return apiConfig.httpClient.get<PaginatedResponse<NetworkTenantRole>>(`${networkPath(params.network_id)}/tenant-roles`, {
        ...options, params: { limit: params.limit, cursor: params.cursor },
      });
    },
    get(params: GetNetworkTenantRoleParams, options?: RequestOptions): Promise<NetworkTenantRole> {
      return apiConfig.httpClient.get<NetworkTenantRole>(tenantRolePath(params.network_id, params.id), options);
    },
    create(params: CreateNetworkTenantRoleParams, options?: RequestOptions): Promise<NetworkTenantRole> {
      requireId(params.id, "network tenant role");
      return apiConfig.httpClient.post<NetworkTenantRole>(`${networkPath(params.network_id)}/tenant-roles`, {
        id: params.id,
        key: params.key,
        permissions: params.permissions,
        second_factor: params.second_factor,
      }, options);
    },
    update(params: UpdateNetworkTenantRoleParams, options?: RequestOptions): Promise<NetworkTenantRole> {
      return apiConfig.httpClient.put<NetworkTenantRole>(tenantRolePath(params.network_id, params.id), {
        expected_updated_at: params.expected_updated_at,
        key: params.key,
        permissions: params.permissions,
        second_factor: params.second_factor,
      }, options);
    },
    delete(params: DeleteNetworkTenantRoleParams, options?: RequestOptions): Promise<NetworkTenantRole> {
      return apiConfig.httpClient.delete<NetworkTenantRole>(tenantRolePath(params.network_id, params.id), {
        ...options, params: { expected_updated_at: params.expected_updated_at },
      });
    },
  },
  member: {
    find(params: FindNetworkMembersParams, options?: RequestOptions): Promise<PaginatedResponse<ListedNetworkMembership>> {
      return apiConfig.httpClient.get<PaginatedResponse<ListedNetworkMembership>>(`${networkPath(params.network_id)}/members`, {
        ...options, params: { limit: params.limit, cursor: params.cursor },
      });
    },
    invite(params: InviteNetworkMemberParams, options?: RequestOptions): Promise<NetworkMembership> {
      requireId(params.id, "network membership");
      return apiConfig.httpClient.post<NetworkMembership>(`${networkPath(params.network_id)}/members`, {
        id: params.id,
        contact: params.contact,
        role_ids: params.role_ids,
      }, options);
    },
    updateRoles(params: UpdateNetworkMemberRolesParams, options?: RequestOptions): Promise<NetworkMembership> {
      return apiConfig.httpClient.put<NetworkMembership>(`${memberPath(params.network_id, params.id)}/roles`, {
        expected_updated_at: params.expected_updated_at,
        role_ids: params.role_ids,
      }, options);
    },
    changeStatus(params: ChangeNetworkMemberStatusParams, options?: RequestOptions): Promise<NetworkMembership> {
      return apiConfig.httpClient.put<NetworkMembership>(`${memberPath(params.network_id, params.id)}/status`, {
        expected_updated_at: params.expected_updated_at,
        status: params.status,
      }, options);
    },
    delete(params: DeleteNetworkMemberParams, options?: RequestOptions): Promise<NetworkMembership> {
      return apiConfig.httpClient.delete<NetworkMembership>(memberPath(params.network_id, params.id), {
        ...options, params: { expected_updated_at: params.expected_updated_at },
      });
    },
    resetSecondFactor(params: ResetNetworkMemberSecondFactorParams, options?: RequestOptions): Promise<ListedMember> {
      return apiConfig.httpClient.post<ListedMember>(`${memberPath(params.network_id, params.id)}/second-factor/reset`, undefined, options);
    },
    getOwn(params: GetOwnNetworkMembershipParams, options?: RequestOptions): Promise<OwnNetworkMembership | null> {
      return apiConfig.httpClient.get<OwnNetworkMembership | null>(`${networkPath(params.network_id)}/membership`, options);
    },
    acceptInvite(params: AcceptNetworkInviteParams, options?: RequestOptions): Promise<NetworkMembership> {
      return apiConfig.httpClient.post<NetworkMembership>(
        `${networkPath(params.network_id)}/membership/accept`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },
  },
});
