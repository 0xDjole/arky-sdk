import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  ActivateEmailSuppressionParams,
  ActivatePhoneSuppressionParams,
  GetSuppressionParams,
  ReleaseSuppressionParams,
  Suppression,
  SuppressionFindParams,
} from "../types/user";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { tenantPath, tenantRecordPath } from "./paths";

const collection = "suppressions";

export const createSuppressionApi = (apiConfig: ApiConfig) => {
  const activate = (
    verb: string,
    params: ActivateEmailSuppressionParams | ActivatePhoneSuppressionParams,
    options?: RequestOptions,
  ) => {
    requireId(params.id, "suppression");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<Suppression>(tenantPath(space_id, `${collection}/${verb}`), body, options);
  };

  const release = (verb: string, params: ReleaseSuppressionParams, options?: RequestOptions) =>
    apiConfig.httpClient.post<Suppression>(
      `${tenantRecordPath(params.space_id, collection, params.id)}/${verb}`,
      { note: params.note, expected_updated_at: params.expected_updated_at },
      options,
    );

  return {
    find(params: SuppressionFindParams, options?: RequestOptions): Promise<PaginatedResponse<Suppression>> {
      checkFlatQuery(params);
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<PaginatedResponse<Suppression>>(
        tenantPath(space_id, `${collection}/query`),
        body,
        options,
      );
    },

    get(params: GetSuppressionParams, options?: RequestOptions): Promise<Suppression> {
      return apiConfig.httpClient.get<Suppression>(tenantRecordPath(params.space_id, collection, params.id), options);
    },

    blockEmail(params: ActivateEmailSuppressionParams, options?: RequestOptions): Promise<Suppression> {
      return activate("block-email", params, options);
    },

    recordUnsubscribe(params: ActivateEmailSuppressionParams, options?: RequestOptions): Promise<Suppression> {
      return activate("record-unsubscribe", params, options);
    },

    blockPhone(params: ActivatePhoneSuppressionParams, options?: RequestOptions): Promise<Suppression> {
      return activate("block-phone", params, options);
    },

    unblockEmail(params: ReleaseSuppressionParams, options?: RequestOptions): Promise<Suppression> {
      return release("unblock-email", params, options);
    },

    recordResubscribe(params: ReleaseSuppressionParams, options?: RequestOptions): Promise<Suppression> {
      return release("record-resubscribe", params, options);
    },

    releasePhone(params: ReleaseSuppressionParams, options?: RequestOptions): Promise<Suppression> {
      return release("release-phone", params, options);
    },
  };
};
