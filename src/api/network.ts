import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  Network, NetworkPlan, NetworkProvider, FindNetworksParams, GetNetworkParams, CreateNetworkParams,
  UpdateNetworkParams, DeleteNetworkParams, FindNetworkPlansParams, CreateNetworkPlanParams,
  UpdateNetworkPlanParams, DeleteNetworkPlanParams, FindNetworkProvidersParams, GetNetworkProviderParams,
  SetNetworkProviderStatusParams, DeleteNetworkProviderParams, ConnectNetworkResendParams,
  ReplaceNetworkResendKeyParams, UpdateNetworkResendParams, ConnectNetworkStripeParams,
  ReplaceNetworkStripeKeysParams, ConnectNetworkTwilioParams, ReplaceNetworkTwilioAuthTokenParams,
  ConnectNetworkSmsNumberParams, ConnectNetworkSmsNameParams,
  ConnectNetworkElevenLabsParams, SetUpNetworkElevenLabsAgainParams, ConnectNetworkAnthropicParams,
  ReplaceNetworkAnthropicKeyParams, FindNetworkTenantsParams, SearchNetworkTenantsParams,
  NetworkAdminRole, OwnNetworkAdminIdentityRoles, NetworkAdminIdentityRoles, ListedNetworkAdminIdentityRoles,
  NetworkIdentityRoles,
  FindNetworkAdminRolesParams, GetNetworkAdminRoleParams, CreateNetworkAdminRoleParams, UpdateNetworkAdminRoleParams,
  DeleteNetworkAdminRoleParams, FindNetworkRolesParams, GetNetworkRoleParams, CreateNetworkRoleParams,
  UpdateNetworkRoleParams, DeleteNetworkRoleParams,
  FindNetworkIdentityRolesParams, InviteNetworkIdentityRolesParams, UpdateNetworkIdentityRolesParams,
  ChangeNetworkIdentityRolesStatusParams, DeleteNetworkIdentityRolesParams, GetOwnNetworkIdentityRolesParams,
  AcceptNetworkInviteParams, FindNetworkTenantSubscriptionsParams,
  NetworkTenant, GetNetworkTenantParams,
  ReplaceNetworkPhoneOrderParams, ReplaceNetworkRolesParams,
  GetNetworkUsageParams, NetworkUsage,
  NetworkAuditEntry, FindNetworkAuditLogsParams, BlockNetworkIdentityParams, UnblockNetworkIdentityParams,
  ConnectNetworkWhatsAppParams, ReplaceNetworkWhatsAppKeysParams, ConnectNetworkViberParams,
  ReplaceNetworkViberKeysParams,
  StartIdentityRecoveryParams, IdentityRecoveryStarted, GetVerificationActivityParams, VerificationActivity,
} from "../types/network";
import type { NetworkRole } from "../types/tenantRole";
import type { TenantSubscription } from "../types/tenant";
import type { IdentityStatusReview } from "../types/user";
import { requireId } from "../utils/ids";
import { segment } from "./paths";

function networkPath(id: string): string { return `/v1/networks/${segment(requireId(id, "network"))}`; }

function providerPath(networkId: string, id: string): string {
  return `${networkPath(networkId)}/providers/${segment(requireId(id, "network provider"))}`;
}

function adminRolePath(networkId: string, id: string): string {
  return `${networkPath(networkId)}/admin-roles/${segment(requireId(id, "network admin role"))}`;
}

function rolePath(networkId: string, id: string): string {
  return `${networkPath(networkId)}/network-roles/${segment(requireId(id, "network role"))}`;
}

function identityPath(networkId: string, identityId: string): string {
  return `${networkPath(networkId)}/identities/${segment(requireId(identityId, "identity"))}`;
}

function userPath(networkId: string, identityId: string): string {
  return `${networkPath(networkId)}/users/${segment(requireId(identityId, "identity"))}`;
}

function identityRolesApi<Answer, Listed>(apiConfig: ApiConfig, collection: "members" | "identity-roles") {
  const recordPath = (networkId: string, id: string) =>
    `${networkPath(networkId)}/${collection}/${segment(requireId(id, "identity roles"))}`;
  return {
    find(params: FindNetworkIdentityRolesParams, options?: RequestOptions): Promise<PaginatedResponse<Listed>> {
      const { network_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<Listed>>(`${networkPath(network_id)}/${collection}`, {
        ...options, params: query,
      });
    },
    invite(params: InviteNetworkIdentityRolesParams, options?: RequestOptions): Promise<Answer> {
      requireId(params.id, "identity roles");
      return apiConfig.httpClient.post<Answer>(`${networkPath(params.network_id)}/${collection}`, {
        id: params.id,
        invite: params.invite,
        role_ids: params.role_ids,
      }, options);
    },
    updateRoles(params: UpdateNetworkIdentityRolesParams, options?: RequestOptions): Promise<Answer> {
      return apiConfig.httpClient.put<Answer>(`${recordPath(params.network_id, params.id)}/roles`, {
        expected_updated_at: params.expected_updated_at,
        role_ids: params.role_ids,
      }, options);
    },
    changeStatus(params: ChangeNetworkIdentityRolesStatusParams, options?: RequestOptions): Promise<Answer> {
      return apiConfig.httpClient.put<Answer>(`${recordPath(params.network_id, params.id)}/status`, {
        expected_updated_at: params.expected_updated_at,
        status: params.status,
      }, options);
    },
    delete(params: DeleteNetworkIdentityRolesParams, options?: RequestOptions): Promise<Answer> {
      return apiConfig.httpClient.delete<Answer>(recordPath(params.network_id, params.id), {
        ...options, params: { expected_updated_at: params.expected_updated_at },
      });
    },
    acceptInvite(params: AcceptNetworkInviteParams, options?: RequestOptions): Promise<Answer> {
      return apiConfig.httpClient.post<Answer>(
        `${recordPath(params.network_id, params.id)}/accept`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },
  };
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
      key: params.key,
      ...(params.phone_order !== undefined ? { phone_order: params.phone_order } : {}),
    }, options);
  },
  update(params: UpdateNetworkParams, options?: RequestOptions): Promise<Network> {
    return apiConfig.httpClient.patch<Network>(
      networkPath(params.id),
      { expected_updated_at: params.expected_updated_at, key: params.key },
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
  replaceRoles(params: ReplaceNetworkRolesParams, options?: RequestOptions): Promise<Network> {
    return apiConfig.httpClient.put<Network>(
      `${networkPath(params.id)}/roles`,
      { expected_updated_at: params.expected_updated_at, roles: params.roles },
      options,
    );
  },
  getUsage(params: GetNetworkUsageParams, options?: RequestOptions): Promise<NetworkUsage> {
    return apiConfig.httpClient.get<NetworkUsage>(`${networkPath(params.network_id)}/usage`, {
      ...options,
      params: { month: params.month, ids: params.ids },
    });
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
    connectSmsNumber(params: ConnectNetworkSmsNumberParams, options?: RequestOptions): Promise<NetworkProvider> {
      requireId(params.id, "network provider");
      return apiConfig.httpClient.post<NetworkProvider>(`${networkPath(params.network_id)}/providers/sms-number`, {
        id: params.id,
        provider_id: requireId(params.provider_id, "Twilio login"),
        number: params.number,
      }, options);
    },
    connectSmsName(params: ConnectNetworkSmsNameParams, options?: RequestOptions): Promise<NetworkProvider> {
      requireId(params.id, "network provider");
      return apiConfig.httpClient.post<NetworkProvider>(`${networkPath(params.network_id)}/providers/sms-name`, {
        id: params.id,
        provider_id: requireId(params.provider_id, "Twilio login"),
        name: params.name,
      }, options);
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
  },
  adminRole: {
    find(params: FindNetworkAdminRolesParams, options?: RequestOptions): Promise<PaginatedResponse<NetworkAdminRole>> {
      return apiConfig.httpClient.get<PaginatedResponse<NetworkAdminRole>>(`${networkPath(params.network_id)}/admin-roles`, {
        ...options, params: { limit: params.limit, cursor: params.cursor },
      });
    },
    get(params: GetNetworkAdminRoleParams, options?: RequestOptions): Promise<NetworkAdminRole> {
      return apiConfig.httpClient.get<NetworkAdminRole>(adminRolePath(params.network_id, params.id), options);
    },
    create(params: CreateNetworkAdminRoleParams, options?: RequestOptions): Promise<NetworkAdminRole> {
      requireId(params.id, "network admin role");
      return apiConfig.httpClient.post<NetworkAdminRole>(`${networkPath(params.network_id)}/admin-roles`, {
        id: params.id,
        key: params.key,
        permissions: params.permissions,
      }, options);
    },
    update(params: UpdateNetworkAdminRoleParams, options?: RequestOptions): Promise<NetworkAdminRole> {
      return apiConfig.httpClient.put<NetworkAdminRole>(adminRolePath(params.network_id, params.id), {
        expected_updated_at: params.expected_updated_at,
        key: params.key,
        permissions: params.permissions,
      }, options);
    },
    delete(params: DeleteNetworkAdminRoleParams, options?: RequestOptions): Promise<NetworkAdminRole> {
      return apiConfig.httpClient.delete<NetworkAdminRole>(adminRolePath(params.network_id, params.id), {
        ...options, params: { expected_updated_at: params.expected_updated_at },
      });
    },
  },
  role: {
    find(params: FindNetworkRolesParams, options?: RequestOptions): Promise<PaginatedResponse<NetworkRole>> {
      return apiConfig.httpClient.get<PaginatedResponse<NetworkRole>>(`${networkPath(params.network_id)}/network-roles`, {
        ...options, params: { limit: params.limit, cursor: params.cursor },
      });
    },
    get(params: GetNetworkRoleParams, options?: RequestOptions): Promise<NetworkRole> {
      return apiConfig.httpClient.get<NetworkRole>(rolePath(params.network_id, params.id), options);
    },
    create(params: CreateNetworkRoleParams, options?: RequestOptions): Promise<NetworkRole> {
      requireId(params.id, "network role");
      return apiConfig.httpClient.post<NetworkRole>(`${networkPath(params.network_id)}/network-roles`, {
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
  admin: {
    ...identityRolesApi<NetworkAdminIdentityRoles, ListedNetworkAdminIdentityRoles>(apiConfig, "members"),
    getOwn(params: GetOwnNetworkIdentityRolesParams, options?: RequestOptions): Promise<OwnNetworkAdminIdentityRoles | null> {
      return apiConfig.httpClient.get<OwnNetworkAdminIdentityRoles | null>(`${networkPath(params.network_id)}/membership`, options);
    },
  },
  identityRoles: identityRolesApi<NetworkIdentityRoles, NetworkIdentityRoles>(apiConfig, "identity-roles"),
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
    startRecovery(params: StartIdentityRecoveryParams, options?: RequestOptions): Promise<IdentityRecoveryStarted> {
      return apiConfig.httpClient.post<IdentityRecoveryStarted>(
        `${userPath(params.network_id, params.identity_id)}/recovery`,
        { recovery_id: requireId(params.id, "identity recovery"), action: params.action, channel: params.channel },
        options,
      );
    },
    block(params: BlockNetworkIdentityParams, options?: RequestOptions): Promise<IdentityStatusReview> {
      return apiConfig.httpClient.post<IdentityStatusReview>(
        `${identityPath(params.network_id, params.identity_id)}/block`,
        { reason: params.reason },
        options,
      );
    },
    unblock(params: UnblockNetworkIdentityParams, options?: RequestOptions): Promise<IdentityStatusReview> {
      return apiConfig.httpClient.post<IdentityStatusReview>(
        `${identityPath(params.network_id, params.identity_id)}/unblock`,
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
});
