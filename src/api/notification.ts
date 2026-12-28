import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  CreateEmailAddressParams,
  DeleteEmailAddressParams,
  EmailAddress,
  EmailAddressReadiness,
  FindEmailAddressParentDomainsParams,
  FindEmailAddressesParams,
  GetEmailAddressParams,
  GetEmailAddressReadinessParams,
  GetMessageParams,
  Message,
  MessageFindParams,
  MessageSummary,
  ParentEmailDomain,
} from "../types/notification";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { spacePath, spaceRecordPath } from "./paths";

export const createMessageApi = (apiConfig: ApiConfig) => ({
  find(params: MessageFindParams, options?: RequestOptions): Promise<PaginatedResponse<MessageSummary>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<MessageSummary>>(
      spacePath(space_id, "messages/query"),
      body,
      options,
    );
  },

  get(params: GetMessageParams, options?: RequestOptions): Promise<Message> {
    return apiConfig.httpClient.get<Message>(spaceRecordPath(params.space_id, "messages", params.id), options);
  },
});

export const createEmailAddressApi = (apiConfig: ApiConfig) => ({
  find(params: FindEmailAddressesParams, options?: RequestOptions): Promise<PaginatedResponse<EmailAddress>> {
    const { space_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<EmailAddress>>(spacePath(space_id, "email-addresses"), {
      ...options,
      params: query,
    });
  },

  get(params: GetEmailAddressParams, options?: RequestOptions): Promise<EmailAddress> {
    return apiConfig.httpClient.get<EmailAddress>(spaceRecordPath(params.space_id, "email-addresses", params.id), options);
  },

  create(params: CreateEmailAddressParams, options?: RequestOptions): Promise<EmailAddress> {
    requireId(params.id, "email address");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<EmailAddress>(spacePath(space_id, "email-addresses"), body, options);
  },

  delete(params: DeleteEmailAddressParams, options?: RequestOptions): Promise<boolean> {
    return apiConfig.httpClient.delete<boolean>(spaceRecordPath(params.space_id, "email-addresses", params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },

  getReadiness(params: GetEmailAddressReadinessParams, options?: RequestOptions): Promise<EmailAddressReadiness> {
    return apiConfig.httpClient.get<EmailAddressReadiness>(
      `${spaceRecordPath(params.space_id, "email-addresses", params.id)}/readiness`,
      options,
    );
  },

  findParentDomains(params: FindEmailAddressParentDomainsParams, options?: RequestOptions): Promise<ParentEmailDomain[]> {
    return apiConfig.httpClient.get<ParentEmailDomain[]>(spacePath(params.space_id, "email-addresses/parent-domains"), options);
  },
});
