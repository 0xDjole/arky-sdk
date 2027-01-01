import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  CancelSavedCardSetupParams,
  FindSavedCardsParams,
  GetSavedCardParams,
  RequestSavedCardSetupParams,
  RevokeSavedCardParams,
  SavedCard,
  SavedCardSetupStart,
} from "../types/payment";
import { requireId } from "../utils/ids";
import { spacePath, spaceRecordPath } from "./paths";

const collection = "saved-cards";

export const createSavedCardApi = (apiConfig: ApiConfig) => {
  const cardPath = (spaceId: string, id: string) => spaceRecordPath(spaceId, collection, id);

  return {
    find(params: FindSavedCardsParams, options?: RequestOptions): Promise<PaginatedResponse<SavedCard>> {
      return apiConfig.httpClient.get<PaginatedResponse<SavedCard>>(spacePath(params.space_id, collection), {
        ...options,
        params: {
          identity_id: params.identity_id,
          company_id: params.company_id,
          company_location_id: params.company_location_id,
          payment_option_id: params.payment_option_id,
          limit: params.limit,
          cursor: params.cursor,
        },
      });
    },

    get(params: GetSavedCardParams, options?: RequestOptions): Promise<SavedCard> {
      return apiConfig.httpClient.get<SavedCard>(cardPath(params.space_id, params.id), options);
    },

    requestSetup(params: RequestSavedCardSetupParams, options?: RequestOptions): Promise<SavedCard> {
      requireId(params.id, "saved card");
      return apiConfig.httpClient.post<SavedCard>(
        spacePath(params.space_id, `${collection}/setup`),
        {
          id: params.id,
          party: params.party,
          payment_option_id: params.payment_option_id,
          language: params.language,
          terms: params.terms,
          accept_storage_and_off_session_use: params.accept_storage_and_off_session_use,
        },
        options,
      );
    },

    startSetup(params: GetSavedCardParams, options?: RequestOptions): Promise<SavedCardSetupStart> {
      return apiConfig.httpClient.post<SavedCardSetupStart>(
        `${cardPath(params.space_id, params.id)}/setup/start`,
        undefined,
        options,
      );
    },

    completeSetup(params: GetSavedCardParams, options?: RequestOptions): Promise<SavedCard> {
      return apiConfig.httpClient.post<SavedCard>(
        `${cardPath(params.space_id, params.id)}/setup/complete`,
        undefined,
        options,
      );
    },

    cancelSetup(params: CancelSavedCardSetupParams, options?: RequestOptions): Promise<SavedCard> {
      return apiConfig.httpClient.post<SavedCard>(
        `${cardPath(params.space_id, params.id)}/setup/cancel`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    revoke(params: RevokeSavedCardParams, options?: RequestOptions): Promise<SavedCard> {
      return apiConfig.httpClient.post<SavedCard>(
        `${cardPath(params.space_id, params.id)}/revoke`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },
  };
};
