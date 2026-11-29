import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  Member,
  AddPlatformMemberParams,
  DeletePlatformMemberParams,
  FindPlatformMembersParams,
  ListedMember,
  ResetMemberSecondFactorParams,
} from "../types/member";
import type { WebhookEventMetadata } from "../types/webhook";
import type {
  FindStripeBillingEventsParams,
  FindResendEventsParams,
  FindNetworkSmsPostsParams,
  ResolveResendEventParams,
  ResolveNetworkSmsPostParams,
  NetworkResendIncomingWebhook,
  NetworkTwilioSmsIncomingWebhook,
  StripeBillingIncomingWebhook,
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
        { id: requireId(params.id, "member"), email: params.email },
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
  },

  stripeBillingEvent: {
    find(params: FindStripeBillingEventsParams, options?: RequestOptions): Promise<PaginatedResponse<StripeBillingIncomingWebhook>> {
      return apiConfig.httpClient.get<PaginatedResponse<StripeBillingIncomingWebhook>>(
        "/v1/platform/incoming-webhooks/stripe-billing",
        { ...options, params },
      );
    },

    resolve(params: ResolveStripeBillingEventParams, options?: RequestOptions): Promise<StripeBillingIncomingWebhook> {
      return apiConfig.httpClient.post<StripeBillingIncomingWebhook>(
        `/v1/platform/incoming-webhooks/stripe-billing/${segment(params.id)}/resolve`,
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
    find(params: FindResendEventsParams, options?: RequestOptions): Promise<PaginatedResponse<NetworkResendIncomingWebhook>> {
      return apiConfig.httpClient.get<PaginatedResponse<NetworkResendIncomingWebhook>>("/v1/platform/incoming-webhooks/resend", { ...options, params });
    },
    resolve(params: ResolveResendEventParams, options?: RequestOptions): Promise<NetworkResendIncomingWebhook> {
      return apiConfig.httpClient.post<NetworkResendIncomingWebhook>(`/v1/platform/incoming-webhooks/resend/${segment(params.id)}/resolve`, {
        network_id: params.network_id,
        network_provider_id: params.network_provider_id,
        expected_updated_at: params.expected_updated_at,
        resolution: params.resolution,
        reason: params.reason,
      }, options);
    },
  },
  networkSmsPost: {
    find(params: FindNetworkSmsPostsParams, options?: RequestOptions): Promise<PaginatedResponse<NetworkTwilioSmsIncomingWebhook>> {
      return apiConfig.httpClient.get<PaginatedResponse<NetworkTwilioSmsIncomingWebhook>>("/v1/platform/incoming-webhooks/twilio", {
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
    resolve(params: ResolveNetworkSmsPostParams, options?: RequestOptions): Promise<NetworkTwilioSmsIncomingWebhook> {
      return apiConfig.httpClient.post<NetworkTwilioSmsIncomingWebhook>(`/v1/platform/incoming-webhooks/twilio/${segment(params.id)}/resolve`, {
        network_id: params.network_id,
        network_provider_id: params.network_provider_id,
        expected_updated_at: params.expected_updated_at,
        resolution: params.resolution,
        reason: params.reason,
      }, options);
    },
  },

});
