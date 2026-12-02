import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  Member,
  AddPlatformMemberParams,
  BlockPlatformMemberParams,
  DeletePlatformMemberParams,
  FindPlatformMembersParams,
  GetPlatformMemberStatusParams,
  ListedMember,
  ResetMemberSecondFactorParams,
  UnblockPlatformMemberParams,
} from "../types/member";
import type { IdentityStatusReview } from "../types/user";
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

  member: {
    find(params: FindPlatformMembersParams = {}, options?: RequestOptions): Promise<PaginatedResponse<ListedMember>> {
      return apiConfig.httpClient.get<PaginatedResponse<ListedMember>>("/v1/members", {
        ...options, params: { ...params, access: "platform" },
      });
    },
    getMe(options?: RequestOptions): Promise<Member> {
      return apiConfig.httpClient.get<Member>("/v1/members/me/platform-admin", options);
    },
    add(params: AddPlatformMemberParams, options?: RequestOptions): Promise<ListedMember> {
      return apiConfig.httpClient.post<ListedMember>(
        "/v1/members",
        { id: requireId(params.id, "member"), email: params.email, language: params.language },
        options,
      );
    },
    resetSecondFactor(params: ResetMemberSecondFactorParams, options?: RequestOptions): Promise<ListedMember> {
      return apiConfig.httpClient.post<ListedMember>(
        `/v1/members/${segment(requireId(params.identity_id, "member"))}/second-factor/reset`,
        undefined,
        options,
      );
    },
    delete(params: DeletePlatformMemberParams, options?: RequestOptions): Promise<ListedMember> {
      return apiConfig.httpClient.delete<ListedMember>(`/v1/members/${segment(requireId(params.identity_id, "member"))}`, options);
    },
    block(params: BlockPlatformMemberParams, options?: RequestOptions): Promise<IdentityStatusReview> {
      return apiConfig.httpClient.post<IdentityStatusReview>(
        `/v1/members/${segment(requireId(params.identity_id, "member"))}/block`,
        { reason: params.reason },
        options,
      );
    },
    unblock(params: UnblockPlatformMemberParams, options?: RequestOptions): Promise<IdentityStatusReview> {
      return apiConfig.httpClient.post<IdentityStatusReview>(
        `/v1/members/${segment(requireId(params.identity_id, "member"))}/unblock`,
        undefined,
        options,
      );
    },
    getStatus(params: GetPlatformMemberStatusParams, options?: RequestOptions): Promise<IdentityStatusReview> {
      return apiConfig.httpClient.get<IdentityStatusReview>(
        `/v1/members/${segment(requireId(params.identity_id, "member"))}/status`,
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
          network_provider_id: params.network_provider_id,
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
        network_provider_id: params.network_provider_id,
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
          network_provider_id: params.network_provider_id,
          status: params.status,
          limit: params.limit,
          cursor: params.cursor,
        },
      });
    },
    resolve(params: ResolveNetworkProviderEventParams, options?: RequestOptions): Promise<ProviderEvent> {
      return apiConfig.httpClient.post<ProviderEvent>(`/v1/platform/provider-events/network/${segment(params.id)}/resolve`, {
        network_id: params.network_id,
        network_provider_id: params.network_provider_id,
        expected_updated_at: params.expected_updated_at,
        resolution: params.resolution,
        reason: params.reason,
      }, options);
    },
  },

});
