import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  BlockPlatformIdentityParams,
  GetPlatformIdentityStatusParams,
  UnblockPlatformIdentityParams,
} from "../types/access";
import type { PlatformIdentitiesFindParams, PlatformSpacesFindParams } from "../types/lookup";
import type { Space } from "../types/tenant";
import type { IdentityRead, IdentityStatusReview } from "../types/user";
import type { WebhookEventMetadata } from "../types/webhook";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, tenantPath } from "./paths";

export const createPlatformApi = (apiConfig: ApiConfig) => ({
  findCurrencies(options?: RequestOptions): Promise<string[]> {
    return apiConfig.httpClient.get<string[]>("/v1/platform/currencies", options);
  },

  findWebhookEvents(options?: RequestOptions): Promise<WebhookEventMetadata[]> {
    return apiConfig.httpClient.get<WebhookEventMetadata[]>("/v1/platform/events", options);
  },

  findSpaces(params: PlatformSpacesFindParams, options?: RequestOptions): Promise<PaginatedResponse<Space>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<Space>>(
      tenantPath(space_id, "platform/spaces/query"),
      body,
      options,
    );
  },

  findIdentities(
    params: PlatformIdentitiesFindParams,
    options?: RequestOptions,
  ): Promise<PaginatedResponse<IdentityRead>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<IdentityRead>>(
      tenantPath(space_id, "platform/identities/query"),
      body,
      options,
    );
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
