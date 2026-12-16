import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  CreateEmailAddressParams,
  CreateTenantMessageRuleParams,
  DeleteEmailAddressParams,
  DeleteTenantMessageRuleParams,
  EmailAddress,
  EmailAddressReadiness,
  ExhaustedMail,
  FindEmailAddressParentDomainsParams,
  FindEmailAddressesParams,
  FindIncomingMailParams,
  FindTenantMessageRuleStartersParams,
  GetEmailAddressParams,
  GetEmailAddressReadinessParams,
  GetOutgoingMessageParams,
  GetTenantMessageRuleParams,
  MessageRule,
  MessageRuleFindParams,
  MessageRulePreview,
  MessageRuleStarter,
  OutgoingMessage,
  OutgoingMessageFindParams,
  ParentEmailDomain,
  PreviewTenantMessageRuleParams,
  ReminderResult,
  RetryIncomingMailParams,
  SendBookingReminderParams,
  TestTenantMessageRuleParams,
  UpdateTenantMessageRuleParams,
} from "../types/notification";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, tenantPath, tenantRecordPath } from "./paths";

export const createOutgoingMessageApi = (apiConfig: ApiConfig) => ({
  find(params: OutgoingMessageFindParams, options?: RequestOptions): Promise<PaginatedResponse<OutgoingMessage>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<OutgoingMessage>>(
      tenantPath(space_id, "outgoing-deliveries/query"),
      body,
      options,
    );
  },

  get(params: GetOutgoingMessageParams, options?: RequestOptions): Promise<OutgoingMessage> {
    return apiConfig.httpClient.get<OutgoingMessage>(tenantRecordPath(params.space_id, "outgoing-messages", params.id), options);
  },
});

export const createTenantMessageRuleApi = (apiConfig: ApiConfig) => ({
  find(params: MessageRuleFindParams, options?: RequestOptions): Promise<PaginatedResponse<MessageRule>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<MessageRule>>(
      tenantPath(space_id, "message-rules/query"),
      body,
      options,
    );
  },

  findStarters(params: FindTenantMessageRuleStartersParams, options?: RequestOptions): Promise<MessageRuleStarter[]> {
    return apiConfig.httpClient.get<MessageRuleStarter[]>(tenantPath(params.space_id, "message-rules/starters"), options);
  },

  get(params: GetTenantMessageRuleParams, options?: RequestOptions): Promise<MessageRule> {
    return apiConfig.httpClient.get<MessageRule>(tenantRecordPath(params.space_id, "message-rules", params.id), options);
  },

  create(params: CreateTenantMessageRuleParams, options?: RequestOptions): Promise<MessageRule> {
    requireId(params.id, "message rule");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<MessageRule>(tenantPath(space_id, "message-rules"), body, options);
  },

  update(params: UpdateTenantMessageRuleParams, options?: RequestOptions): Promise<MessageRule> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<MessageRule>(tenantRecordPath(space_id, "message-rules", id), body, options);
  },

  delete(params: DeleteTenantMessageRuleParams, options?: RequestOptions): Promise<boolean> {
    return apiConfig.httpClient.delete<boolean>(tenantRecordPath(params.space_id, "message-rules", params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },

  preview(params: PreviewTenantMessageRuleParams, options?: RequestOptions): Promise<MessageRulePreview> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.post<MessageRulePreview>(`${tenantRecordPath(space_id, "message-rules", id)}/preview`, body, options);
  },

  test(params: TestTenantMessageRuleParams, options?: RequestOptions): Promise<OutgoingMessage> {
    requireId(params.id, "test message");
    const { space_id, message_rule_id, ...body } = params;
    return apiConfig.httpClient.post<OutgoingMessage>(`${tenantRecordPath(space_id, "message-rules", message_rule_id)}/test`, body, options);
  },

  sendBookingReminder(params: SendBookingReminderParams, options?: RequestOptions): Promise<ReminderResult> {
    return apiConfig.httpClient.post<ReminderResult>(
      tenantPath(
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
    return apiConfig.httpClient.get<PaginatedResponse<EmailAddress>>(tenantPath(space_id, "email-addresses"), {
      ...options,
      params: query,
    });
  },

  get(params: GetEmailAddressParams, options?: RequestOptions): Promise<EmailAddress> {
    return apiConfig.httpClient.get<EmailAddress>(tenantRecordPath(params.space_id, "email-addresses", params.id), options);
  },

  create(params: CreateEmailAddressParams, options?: RequestOptions): Promise<EmailAddress> {
    requireId(params.id, "email address");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<EmailAddress>(tenantPath(space_id, "email-addresses"), body, options);
  },

  delete(params: DeleteEmailAddressParams, options?: RequestOptions): Promise<boolean> {
    return apiConfig.httpClient.delete<boolean>(tenantRecordPath(params.space_id, "email-addresses", params.id), options);
  },

  getReadiness(params: GetEmailAddressReadinessParams, options?: RequestOptions): Promise<EmailAddressReadiness> {
    return apiConfig.httpClient.get<EmailAddressReadiness>(
      `${tenantRecordPath(params.space_id, "email-addresses", params.id)}/readiness`,
      options,
    );
  },

  findParentDomains(params: FindEmailAddressParentDomainsParams, options?: RequestOptions): Promise<ParentEmailDomain[]> {
    return apiConfig.httpClient.get<ParentEmailDomain[]>(tenantPath(params.space_id, "email-addresses/parent-domains"), options);
  },
});

export const createIncomingMailApi = (apiConfig: ApiConfig) => ({
  find(params: FindIncomingMailParams, options?: RequestOptions): Promise<PaginatedResponse<ExhaustedMail>> {
    const { space_id, cursor } = params;
    return apiConfig.httpClient.get<PaginatedResponse<ExhaustedMail>>(tenantPath(space_id, "incoming-mail"), {
      ...options,
      params: { cursor },
    });
  },

  retry(params: RetryIncomingMailParams, options?: RequestOptions): Promise<{ success: boolean }> {
    const { space_id, cursor, job_id, expected_budget_started_at } = params;
    return apiConfig.httpClient.post<{ success: boolean }>(
      tenantPath(space_id, "incoming-mail/retry"),
      { cursor, job_id, expected_budget_started_at },
      options,
    );
  },
});
