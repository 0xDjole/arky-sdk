import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  ActivateEmailMessageSuppressionParams,
  ActivatePhoneMessageSuppressionParams,
  GetMessageSuppressionParams,
  ReleaseMessageSuppressionParams,
  MessageSuppression,
  MessageSuppressionFindParams,
  UnblockEmailMessageSuppressionParams,
} from "../types/user";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { spacePath, spaceRecordPath } from "./paths";

const collection = "message-suppressions";

export const createMessageSuppressionApi = (apiConfig: ApiConfig) => {
  const activate = (
    verb: string,
    params: ActivateEmailMessageSuppressionParams | ActivatePhoneMessageSuppressionParams,
    options?: RequestOptions,
  ) => {
    requireId(params.id, "message suppression");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<MessageSuppression>(spacePath(space_id, `${collection}/${verb}`), body, options);
  };

  const release = (verb: string, params: ReleaseMessageSuppressionParams, options?: RequestOptions) =>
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

    get(params: GetMessageSuppressionParams, options?: RequestOptions): Promise<MessageSuppression> {
      return apiConfig.httpClient.get<MessageSuppression>(spaceRecordPath(params.space_id, collection, params.id), options);
    },

    blockEmail(params: ActivateEmailMessageSuppressionParams, options?: RequestOptions): Promise<MessageSuppression> {
      return activate("block-email", params, options);
    },

    recordUnsubscribe(params: ActivateEmailMessageSuppressionParams, options?: RequestOptions): Promise<MessageSuppression> {
      return activate("record-unsubscribe", params, options);
    },

    blockPhone(params: ActivatePhoneMessageSuppressionParams, options?: RequestOptions): Promise<MessageSuppression> {
      return activate("block-phone", params, options);
    },

    recordPhoneUnsubscribe(params: ActivatePhoneMessageSuppressionParams, options?: RequestOptions): Promise<MessageSuppression> {
      return activate("record-phone-unsubscribe", params, options);
    },

    releaseEmail(params: UnblockEmailMessageSuppressionParams, options?: RequestOptions): Promise<MessageSuppression> {
      return apiConfig.httpClient.post<MessageSuppression>(
        `${spaceRecordPath(params.space_id, collection, params.id)}/release-email`,
        {
          note: params.note,
          expected_updated_at: params.expected_updated_at,
          ...(params.email !== undefined ? { email: params.email } : {}),
        },
        options,
      );
    },

    recordResubscribe(params: ReleaseMessageSuppressionParams, options?: RequestOptions): Promise<MessageSuppression> {
      return release("record-resubscribe", params, options);
    },

    releasePhone(params: ReleaseMessageSuppressionParams, options?: RequestOptions): Promise<MessageSuppression> {
      return release("release-phone", params, options);
    },
  };
};
