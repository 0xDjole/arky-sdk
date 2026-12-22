import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  ActivateEmailSuppressionParams,
  ActivatePhoneSuppressionParams,
  GetSuppressionParams,
  ReleaseSuppressionParams,
  MessageSuppression,
  MessageSuppressionFindParams,
} from "../types/user";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { spacePath, spaceRecordPath } from "./paths";

const collection = "suppressions";

export const createSuppressionApi = (apiConfig: ApiConfig) => {
  const activate = (
    verb: string,
    params: ActivateEmailSuppressionParams | ActivatePhoneSuppressionParams,
    options?: RequestOptions,
  ) => {
    requireId(params.id, "suppression");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<MessageSuppression>(spacePath(space_id, `${collection}/${verb}`), body, options);
  };

  const release = (verb: string, params: ReleaseSuppressionParams, options?: RequestOptions) =>
    apiConfig.httpClient.post<MessageSuppression>(
      `${spaceRecordPath(params.space_id, collection, params.id)}/${verb}`,
      { note: params.note, expected_updated_at: params.expected_updated_at },
      options,
    );

  return {
    find(params: MessageSuppressionFindParams, options?: RequestOptions): Promise<PaginatedResponse<MessageSuppression>> {
      checkFlatQuery(params);
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<PaginatedResponse<MessageSuppression>>(
        spacePath(space_id, `${collection}/query`),
        body,
        options,
      );
    },

    get(params: GetSuppressionParams, options?: RequestOptions): Promise<MessageSuppression> {
      return apiConfig.httpClient.get<MessageSuppression>(spaceRecordPath(params.space_id, collection, params.id), options);
    },

    blockEmail(params: ActivateEmailSuppressionParams, options?: RequestOptions): Promise<MessageSuppression> {
      return activate("block-email", params, options);
    },

    recordUnsubscribe(params: ActivateEmailSuppressionParams, options?: RequestOptions): Promise<MessageSuppression> {
      return activate("record-unsubscribe", params, options);
    },

    blockPhone(params: ActivatePhoneSuppressionParams, options?: RequestOptions): Promise<MessageSuppression> {
      return activate("block-phone", params, options);
    },

    unblockEmail(params: ReleaseSuppressionParams, options?: RequestOptions): Promise<MessageSuppression> {
      return release("unblock-email", params, options);
    },

    recordResubscribe(params: ReleaseSuppressionParams, options?: RequestOptions): Promise<MessageSuppression> {
      return release("record-resubscribe", params, options);
    },

    releasePhone(params: ReleaseSuppressionParams, options?: RequestOptions): Promise<MessageSuppression> {
      return release("release-phone", params, options);
    },
  };
};
