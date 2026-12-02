import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type { ResendProviderEvent } from "../types/payment";
import type {
  CreateEmailAddressParams,
  CreateEmailLayoutParams,
  CreateNetworkMessageRuleParams,
  CreateTenantMessageRuleParams,
  DeleteEmailAddressParams,
  DeleteEmailLayoutParams,
  DeleteNetworkMessageRuleParams,
  DeleteTenantMessageRuleParams,
  EmailAddress,
  EmailAddressReadiness,
  EmailLayout,
  EmailLayoutSummary,
  FindEmailAddressesParams,
  FindEmailLayoutsParams,
  FindNetworkMessageRuleStartersParams,
  FindNetworkMessageRulesParams,
  FindOutgoingMessagesParams,
  FindTenantMessageRuleStartersParams,
  FindTenantMessageRulesParams,
  FindTenantResendEventsParams,
  GetEmailAddressNetworkDomainParams,
  GetEmailAddressParams,
  GetEmailAddressReadinessParams,
  GetEmailLayoutParams,
  GetNetworkMessageRuleParams,
  GetOutgoingMessageParams,
  GetTenantMessageRuleParams,
  MessageRule,
  MessageRulePreview,
  MessageRuleStarter,
  NetworkTenantAddresses,
  OutgoingMessage,
  OutgoingMessageSummary,
  PreviewNetworkMessageRuleParams,
  PreviewTenantMessageRuleParams,
  ReminderResult,
  ResolveTenantResendEventParams,
  SendBookingReminderParams,
  TestTenantMessageRuleParams,
  UpdateEmailLayoutParams,
  UpdateNetworkMessageRuleParams,
  UpdateTenantMessageRuleParams,
} from "../types/notification";
import { requireId } from "../utils/ids";
import { segment, tenantPath, tenantRecordPath } from "./paths";

export const createOutgoingMessageApi = (apiConfig: ApiConfig) => ({
  find(params: FindOutgoingMessagesParams, options?: RequestOptions): Promise<PaginatedResponse<OutgoingMessageSummary>> {
    const { tenant_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<OutgoingMessageSummary>>(tenantPath(tenant_id, "outgoing-messages"), { ...options, params: query });
  },
  get(params: GetOutgoingMessageParams, options?: RequestOptions): Promise<OutgoingMessage> {
    return apiConfig.httpClient.get<OutgoingMessage>(tenantRecordPath(params.tenant_id, "outgoing-messages", params.id), options);
  },
});

export const createTenantMessageRuleApi = (apiConfig: ApiConfig) => ({
  find(params: FindTenantMessageRulesParams, options?: RequestOptions): Promise<PaginatedResponse<MessageRule>> {
    const { tenant_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<MessageRule>>(tenantPath(tenant_id, "message-rules"), { ...options, params: query });
  },

  findStarters(params: FindTenantMessageRuleStartersParams, options?: RequestOptions): Promise<MessageRuleStarter[]> {
    return apiConfig.httpClient.get<MessageRuleStarter[]>(tenantPath(params.tenant_id, "message-rules/starters"), options);
  },

  get(params: GetTenantMessageRuleParams, options?: RequestOptions): Promise<MessageRule> {
    return apiConfig.httpClient.get<MessageRule>(tenantRecordPath(params.tenant_id, "message-rules", params.id), options);
  },

  create(params: CreateTenantMessageRuleParams, options?: RequestOptions): Promise<MessageRule> {
    requireId(params.id, "message rule");
    const { tenant_id, ...body } = params;
    return apiConfig.httpClient.post<MessageRule>(tenantPath(tenant_id, "message-rules"), body, options);
  },

  update(params: UpdateTenantMessageRuleParams, options?: RequestOptions): Promise<MessageRule> {
    const { tenant_id, id, ...body } = params;
    return apiConfig.httpClient.put<MessageRule>(tenantRecordPath(tenant_id, "message-rules", id), body, options);
  },

  delete(params: DeleteTenantMessageRuleParams, options?: RequestOptions): Promise<boolean> {
    return apiConfig.httpClient.delete<boolean>(tenantRecordPath(params.tenant_id, "message-rules", params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },

  preview(params: PreviewTenantMessageRuleParams, options?: RequestOptions): Promise<MessageRulePreview> {
    const { tenant_id, id, ...body } = params;
    return apiConfig.httpClient.post<MessageRulePreview>(`${tenantRecordPath(tenant_id, "message-rules", id)}/preview`, body, options);
  },

  test(params: TestTenantMessageRuleParams, options?: RequestOptions): Promise<OutgoingMessage> {
    requireId(params.id, "test message");
    const { tenant_id, message_rule_id, ...body } = params;
    return apiConfig.httpClient.post<OutgoingMessage>(`${tenantRecordPath(tenant_id, "message-rules", message_rule_id)}/test`, body, options);
  },

  sendBookingReminder(params: SendBookingReminderParams, options?: RequestOptions): Promise<ReminderResult> {
    return apiConfig.httpClient.post<ReminderResult>(
      tenantPath(
        params.tenant_id,
        `orders/${segment(params.order_id)}/booking-items/${segment(params.order_booking_item_id)}/reminder`,
      ),
      { message_rule_id: params.message_rule_id },
      options,
    );
  },
});

function networkMessageRulesPath(networkId: string): string {
  return `/v1/networks/${segment(requireId(networkId, "network"))}/message-rules`;
}

function networkMessageRulePath(networkId: string, id: string): string {
  return `${networkMessageRulesPath(networkId)}/${segment(requireId(id, "message rule"))}`;
}

export const createNetworkMessageRuleApi = (apiConfig: ApiConfig) => ({
  find(params: FindNetworkMessageRulesParams, options?: RequestOptions): Promise<PaginatedResponse<MessageRule>> {
    const { network_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<MessageRule>>(networkMessageRulesPath(network_id), { ...options, params: query });
  },

  findStarters(params: FindNetworkMessageRuleStartersParams, options?: RequestOptions): Promise<MessageRuleStarter[]> {
    return apiConfig.httpClient.get<MessageRuleStarter[]>(`${networkMessageRulesPath(params.network_id)}/starters`, options);
  },

  get(params: GetNetworkMessageRuleParams, options?: RequestOptions): Promise<MessageRule> {
    return apiConfig.httpClient.get<MessageRule>(networkMessageRulePath(params.network_id, params.id), options);
  },

  create(params: CreateNetworkMessageRuleParams, options?: RequestOptions): Promise<MessageRule> {
    requireId(params.id, "message rule");
    const { network_id, ...body } = params;
    return apiConfig.httpClient.post<MessageRule>(networkMessageRulesPath(network_id), body, options);
  },

  update(params: UpdateNetworkMessageRuleParams, options?: RequestOptions): Promise<MessageRule> {
    const { network_id, id, ...body } = params;
    return apiConfig.httpClient.put<MessageRule>(networkMessageRulePath(network_id, id), body, options);
  },

  delete(params: DeleteNetworkMessageRuleParams, options?: RequestOptions): Promise<boolean> {
    return apiConfig.httpClient.delete<boolean>(networkMessageRulePath(params.network_id, params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },

  preview(params: PreviewNetworkMessageRuleParams, options?: RequestOptions): Promise<MessageRulePreview> {
    const { network_id, id, ...body } = params;
    return apiConfig.httpClient.post<MessageRulePreview>(`${networkMessageRulePath(network_id, id)}/preview`, body, options);
  },
});

export const createEmailLayoutApi = (apiConfig: ApiConfig) => ({
  find(params: FindEmailLayoutsParams, options?: RequestOptions): Promise<PaginatedResponse<EmailLayoutSummary>> {
    const { tenant_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<EmailLayoutSummary>>(tenantPath(tenant_id, "email-layouts"), {
      ...options,
      params: query,
    });
  },

  get(params: GetEmailLayoutParams, options?: RequestOptions): Promise<EmailLayout> {
    return apiConfig.httpClient.get<EmailLayout>(tenantRecordPath(params.tenant_id, "email-layouts", params.id), options);
  },

  create(params: CreateEmailLayoutParams, options?: RequestOptions): Promise<EmailLayout> {
    requireId(params.id, "email layout");
    const { tenant_id, ...body } = params;
    return apiConfig.httpClient.post<EmailLayout>(tenantPath(tenant_id, "email-layouts"), body, options);
  },

  update(params: UpdateEmailLayoutParams, options?: RequestOptions): Promise<EmailLayout> {
    const { tenant_id, id, ...body } = params;
    return apiConfig.httpClient.put<EmailLayout>(tenantRecordPath(tenant_id, "email-layouts", id), body, options);
  },

  delete(params: DeleteEmailLayoutParams, options?: RequestOptions): Promise<boolean> {
    return apiConfig.httpClient.delete<boolean>(tenantRecordPath(params.tenant_id, "email-layouts", params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },
});

export const createEmailAddressApi = (apiConfig: ApiConfig) => ({
  find(params: FindEmailAddressesParams, options?: RequestOptions): Promise<PaginatedResponse<EmailAddress>> {
    const { tenant_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<EmailAddress>>(tenantPath(tenant_id, "email-addresses"), {
      ...options,
      params: query,
    });
  },

  get(params: GetEmailAddressParams, options?: RequestOptions): Promise<EmailAddress> {
    return apiConfig.httpClient.get<EmailAddress>(tenantRecordPath(params.tenant_id, "email-addresses", params.id), options);
  },

  create(params: CreateEmailAddressParams, options?: RequestOptions): Promise<EmailAddress> {
    requireId(params.id, "email address");
    const { tenant_id, ...body } = params;
    return apiConfig.httpClient.post<EmailAddress>(tenantPath(tenant_id, "email-addresses"), body, options);
  },

  delete(params: DeleteEmailAddressParams, options?: RequestOptions): Promise<boolean> {
    return apiConfig.httpClient.delete<boolean>(tenantRecordPath(params.tenant_id, "email-addresses", params.id), options);
  },

  getReadiness(params: GetEmailAddressReadinessParams, options?: RequestOptions): Promise<EmailAddressReadiness> {
    return apiConfig.httpClient.get<EmailAddressReadiness>(
      `${tenantRecordPath(params.tenant_id, "email-addresses", params.id)}/readiness`,
      options,
    );
  },

  getNetworkDomain(params: GetEmailAddressNetworkDomainParams, options?: RequestOptions): Promise<NetworkTenantAddresses> {
    return apiConfig.httpClient.get<NetworkTenantAddresses>(tenantPath(params.tenant_id, "email-addresses/network-domain"), options);
  },
});

export const createTenantResendEventApi = (apiConfig: ApiConfig) => ({
  find(params: FindTenantResendEventsParams, options?: RequestOptions): Promise<PaginatedResponse<ResendProviderEvent>> {
    const { tenant_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<ResendProviderEvent>>(tenantPath(tenant_id, "provider-events/resend"), {
      ...options,
      params: query,
    });
  },

  resolve(params: ResolveTenantResendEventParams, options?: RequestOptions): Promise<ResendProviderEvent> {
    const { tenant_id, id, ...body } = params;
    return apiConfig.httpClient.post<ResendProviderEvent>(
      `${tenantRecordPath(tenant_id, "provider-events/resend", id)}/resolve`,
      body,
      options,
    );
  },
});
