import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  CreateEmailAddressParams,
  CreateSpaceMessageRuleParams,
  DeleteEmailAddressParams,
  DeleteSpaceMessageRuleParams,
  EmailAddress,
  EmailAddressReadiness,
  ExhaustedMail,
  FindEmailAddressParentDomainsParams,
  FindEmailAddressesParams,
  FindIncomingMailParams,
  FindSpaceMessageRuleStartersParams,
  GetEmailAddressParams,
  GetEmailAddressReadinessParams,
  GetOutgoingMessageParams,
  GetSpaceMessageRuleParams,
  MessageRule,
  MessageRuleFindParams,
  MessageRulePreview,
  MessageRuleStarter,
  Message,
  MessageFindParams,
  ParentEmailDomain,
  PreviewSpaceMessageRuleParams,
  ReminderResult,
  RetryIncomingMailParams,
  SendBookingReminderParams,
  TestSpaceMessageRuleParams,
  UpdateSpaceMessageRuleParams,
} from "../types/notification";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, spacePath, spaceRecordPath } from "./paths";

export const createOutgoingMessageApi = (apiConfig: ApiConfig) => ({
  find(params: MessageFindParams, options?: RequestOptions): Promise<PaginatedResponse<Message>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<Message>>(
      spacePath(space_id, "outgoing-deliveries/query"),
      body,
      options,
    );
  },

  get(params: GetOutgoingMessageParams, options?: RequestOptions): Promise<Message> {
    return apiConfig.httpClient.get<Message>(spaceRecordPath(params.space_id, "outgoing-messages", params.id), options);
  },
});

export const createSpaceMessageRuleApi = (apiConfig: ApiConfig) => ({
  find(params: MessageRuleFindParams, options?: RequestOptions): Promise<PaginatedResponse<MessageRule>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<MessageRule>>(
      spacePath(space_id, "message-rules/query"),
      body,
      options,
    );
  },

  findStarters(params: FindSpaceMessageRuleStartersParams, options?: RequestOptions): Promise<MessageRuleStarter[]> {
    return apiConfig.httpClient.get<MessageRuleStarter[]>(spacePath(params.space_id, "message-rules/starters"), options);
  },

  get(params: GetSpaceMessageRuleParams, options?: RequestOptions): Promise<MessageRule> {
    return apiConfig.httpClient.get<MessageRule>(spaceRecordPath(params.space_id, "message-rules", params.id), options);
  },

  create(params: CreateSpaceMessageRuleParams, options?: RequestOptions): Promise<MessageRule> {
    requireId(params.id, "message rule");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<MessageRule>(spacePath(space_id, "message-rules"), body, options);
  },

  update(params: UpdateSpaceMessageRuleParams, options?: RequestOptions): Promise<MessageRule> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<MessageRule>(spaceRecordPath(space_id, "message-rules", id), body, options);
  },

  delete(params: DeleteSpaceMessageRuleParams, options?: RequestOptions): Promise<boolean> {
    return apiConfig.httpClient.delete<boolean>(spaceRecordPath(params.space_id, "message-rules", params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },

  preview(params: PreviewSpaceMessageRuleParams, options?: RequestOptions): Promise<MessageRulePreview> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.post<MessageRulePreview>(`${spaceRecordPath(space_id, "message-rules", id)}/preview`, body, options);
  },

  test(params: TestSpaceMessageRuleParams, options?: RequestOptions): Promise<Message> {
    requireId(params.id, "test message");
    const { space_id, message_rule_id, ...body } = params;
    return apiConfig.httpClient.post<Message>(`${spaceRecordPath(space_id, "message-rules", message_rule_id)}/test`, body, options);
  },

  sendBookingReminder(params: SendBookingReminderParams, options?: RequestOptions): Promise<ReminderResult> {
    return apiConfig.httpClient.post<ReminderResult>(
      spacePath(
        params.space_id,
        `orders/${segment(params.order_id)}/booking-items/${segment(params.order_booking_item_id)}/reminder`,
      ),
      { message_rule_id: params.message_rule_id },
      options,
    );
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
    return apiConfig.httpClient.delete<boolean>(spaceRecordPath(params.space_id, "email-addresses", params.id), options);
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

export const createIncomingMailApi = (apiConfig: ApiConfig) => ({
  find(params: FindIncomingMailParams, options?: RequestOptions): Promise<PaginatedResponse<ExhaustedMail>> {
    const { space_id, cursor } = params;
    return apiConfig.httpClient.get<PaginatedResponse<ExhaustedMail>>(spacePath(space_id, "incoming-mail"), {
      ...options,
      params: { cursor },
    });
  },

  retry(params: RetryIncomingMailParams, options?: RequestOptions): Promise<{ success: boolean }> {
    const { space_id, cursor, job_id, expected_budget_started_at } = params;
    return apiConfig.httpClient.post<{ success: boolean }>(
      spacePath(space_id, "incoming-mail/retry"),
      { cursor, job_id, expected_budget_started_at },
      options,
    );
  },
});
