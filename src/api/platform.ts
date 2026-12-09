import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type {
  BlockPlatformIdentityParams,
  GetPlatformIdentityStatusParams,
  UnblockPlatformIdentityParams,
} from "../types/tenantRole";
import type { IdentityStatusReview } from "../types/user";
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
