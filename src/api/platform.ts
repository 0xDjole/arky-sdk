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
      return apiConfig.httpClient.get<PaginatedResponse<Identity>>("/v1/identity-roles", {
        ...options,
        params: { ...params, access: "platform" },
      });
    },
    getOwn(options?: RequestOptions): Promise<Identity> {
      return apiConfig.httpClient.get<Identity>("/v1/identity-roles/me", options);
    },
    add(params: AddPlatformAdminParams, options?: RequestOptions): Promise<Identity> {
      return apiConfig.httpClient.post<Identity>(
        "/v1/identity-roles",
        { id: requireId(params.id, "platform admin"), email: params.email, language: params.language },
        options,
      );
    },
    invite(params: InvitePlatformAdminParams, options?: RequestOptions): Promise<PlatformAdminIdentityRoles> {
      return apiConfig.httpClient.post<PlatformAdminIdentityRoles>(
        "/v1/identity-roles/invites",
        { id: requireId(params.id, "platform admin"), invite: params.invite },
        options,
      );
    },
    acceptInvite(params: AcceptPlatformAdminInviteParams, options?: RequestOptions): Promise<PlatformAdminIdentityRoles> {
      return apiConfig.httpClient.post<PlatformAdminIdentityRoles>(
        `/v1/identity-roles/invites/${segment(requireId(params.id, "platform admin"))}/accept`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },
  },

  identity: {
    block(params: BlockPlatformIdentityParams, options?: RequestOptions): Promise<IdentityStatusReview> {
      return apiConfig.httpClient.post<IdentityStatusReview>(
        `/v1/identities/${segment(requireId(params.identity_id, "identity"))}/block`,
        { reason: params.reason },
        options,
      );
    },
    unblock(params: UnblockPlatformIdentityParams, options?: RequestOptions): Promise<IdentityStatusReview> {
      return apiConfig.httpClient.post<IdentityStatusReview>(
        `/v1/identities/${segment(requireId(params.identity_id, "identity"))}/unblock`,
        undefined,
        options,
      );
    },
    getStatus(params: GetPlatformIdentityStatusParams, options?: RequestOptions): Promise<IdentityStatusReview> {
      return apiConfig.httpClient.get<IdentityStatusReview>(
        `/v1/identities/${segment(requireId(params.identity_id, "identity"))}/status`,
        options,
      );
    },
  },
});
