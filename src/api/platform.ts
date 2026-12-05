import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  AcceptPlatformAdminInviteParams,
  AddPlatformAdminParams,
  BlockPlatformIdentityParams,
  FindPlatformAdminsParams,
  GetPlatformIdentityStatusParams,
  InvitePlatformAdminParams,
  PlatformAdminIdentityRoles,
  UnblockPlatformIdentityParams,
} from "../types/tenantRole";
import type { Identity, IdentityStatusReview } from "../types/user";
import type { WebhookEventMetadata } from "../types/webhook";
import type {
  FindStripeBillingEventsParams,
  FindResendEventsParams,
  FindNetworkProviderEventsParams,
  ResolveResendEventParams,
  ResolveNetworkProviderEventParams,
  NetworkResendProviderEvent,
  ProviderEvent,
  NetworkStripeBillingProviderEvent,
  ResolveStripeBillingEventParams,
} from "../types/payment";
import type { FindWaitingTenantPlanChargesParams, SettleTenantPlanChargeParams, TenantPlanCharge } from "../types/tenant";
import { requireId } from "../utils/ids";
import { segment } from "./paths";

export const createPlatformApi = (apiConfig: ApiConfig) => ({
  findCurrencies(options?: RequestOptions): Promise<string[]> {
    return apiConfig.httpClient.get<string[]>("/v1/platform/currencies", options);
  },

  findWebhookEvents(options?: RequestOptions): Promise<WebhookEventMetadata[]> {
    return apiConfig.httpClient.get<WebhookEventMetadata[]>("/v1/platform/events", options);
  },

  admin: {
    find(params: FindPlatformAdminsParams = {}, options?: RequestOptions): Promise<PaginatedResponse<Identity>> {
      return apiConfig.httpClient.get<PaginatedResponse<Identity>>("/v1/members", {
        ...options,
        params: { ...params, access: "platform" },
      });
    },
    getOwn(options?: RequestOptions): Promise<Identity> {
      return apiConfig.httpClient.get<Identity>("/v1/members/me/platform-admin", options);
    },
    add(params: AddPlatformAdminParams, options?: RequestOptions): Promise<Identity> {
      return apiConfig.httpClient.post<Identity>(
        "/v1/members",
        { id: requireId(params.id, "platform admin"), email: params.email, language: params.language },
        options,
      );
    },
    invite(params: InvitePlatformAdminParams, options?: RequestOptions): Promise<PlatformAdminIdentityRoles> {
      return apiConfig.httpClient.post<PlatformAdminIdentityRoles>(
        "/v1/members/invites",
        { id: requireId(params.id, "platform admin"), invite: params.invite },
        options,
      );
    },
    acceptInvite(params: AcceptPlatformAdminInviteParams, options?: RequestOptions): Promise<PlatformAdminIdentityRoles> {
      return apiConfig.httpClient.post<PlatformAdminIdentityRoles>(
        `/v1/members/invites/${segment(requireId(params.id, "platform admin"))}/accept`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },
  },

  identity: {
    block(params: BlockPlatformIdentityParams, options?: RequestOptions): Promise<IdentityStatusReview> {
      return apiConfig.httpClient.post<IdentityStatusReview>(
        `/v1/members/${segment(requireId(params.identity_id, "identity"))}/block`,
        { reason: params.reason },
        options,
      );
    },
    unblock(params: UnblockPlatformIdentityParams, options?: RequestOptions): Promise<IdentityStatusReview> {
      return apiConfig.httpClient.post<IdentityStatusReview>(
        `/v1/members/${segment(requireId(params.identity_id, "identity"))}/unblock`,
        undefined,
        options,
      );
    },
    getStatus(params: GetPlatformIdentityStatusParams, options?: RequestOptions): Promise<IdentityStatusReview> {
      return apiConfig.httpClient.get<IdentityStatusReview>(
        `/v1/members/${segment(requireId(params.identity_id, "identity"))}/status`,
        options,
      );
    },
  },

  stripeBillingEvent: {
    find(params: FindStripeBillingEventsParams, options?: RequestOptions): Promise<PaginatedResponse<NetworkStripeBillingProviderEvent>> {
      return apiConfig.httpClient.get<PaginatedResponse<NetworkStripeBillingProviderEvent>>(
        "/v1/platform/provider-events/stripe-billing",
        { ...options, params },
      );
    },

    resolve(params: ResolveStripeBillingEventParams, options?: RequestOptions): Promise<NetworkStripeBillingProviderEvent> {
      return apiConfig.httpClient.post<NetworkStripeBillingProviderEvent>(
        `/v1/platform/provider-events/stripe-billing/${segment(params.id)}/resolve`,
        {
          network_id: params.network_id,
          provider_id: params.provider_id,
          expected_updated_at: params.expected_updated_at,
          resolution: params.resolution,
        },
        options,
      );
    },
  },
  tenantPlanCharge: {
    find(params: FindWaitingTenantPlanChargesParams, options?: RequestOptions): Promise<PaginatedResponse<TenantPlanCharge>> {
      return apiConfig.httpClient.get<PaginatedResponse<TenantPlanCharge>>("/v1/platform/tenant-plan-charges", { ...options, params });
    },

    settle(params: SettleTenantPlanChargeParams, options?: RequestOptions): Promise<TenantPlanCharge> {
      return apiConfig.httpClient.post<TenantPlanCharge>(
        `/v1/platform/tenant-plan-charges/${segment(params.id)}/settle`,
        { tenant_id: params.tenant_id, expected_updated_at: params.expected_updated_at, outcome: params.outcome },
        options,
      );
    },
  },
  resendEvent: {
    find(params: FindResendEventsParams, options?: RequestOptions): Promise<PaginatedResponse<NetworkResendProviderEvent>> {
      return apiConfig.httpClient.get<PaginatedResponse<NetworkResendProviderEvent>>("/v1/platform/provider-events/resend", { ...options, params });
    },
    resolve(params: ResolveResendEventParams, options?: RequestOptions): Promise<NetworkResendProviderEvent> {
      return apiConfig.httpClient.post<NetworkResendProviderEvent>(`/v1/platform/provider-events/resend/${segment(params.id)}/resolve`, {
        network_id: params.network_id,
        provider_id: params.provider_id,
        expected_updated_at: params.expected_updated_at,
        resolution: params.resolution,
        reason: params.reason,
      }, options);
    },
  },
  networkProviderEvent: {
    find(params: FindNetworkProviderEventsParams, options?: RequestOptions): Promise<PaginatedResponse<ProviderEvent>> {
      return apiConfig.httpClient.get<PaginatedResponse<ProviderEvent>>("/v1/platform/provider-events/network", {
        ...options,
        params: {
          network_id: params.network_id,
          provider_id: params.provider_id,
          status: params.status,
          limit: params.limit,
          cursor: params.cursor,
        },
      });
    },
    resolve(params: ResolveNetworkProviderEventParams, options?: RequestOptions): Promise<ProviderEvent> {
      return apiConfig.httpClient.post<ProviderEvent>(`/v1/platform/provider-events/network/${segment(params.id)}/resolve`, {
        network_id: params.network_id,
        provider_id: params.provider_id,
        expected_updated_at: params.expected_updated_at,
        resolution: params.resolution,
        reason: params.reason,
      }, options);
    },
  },

});
