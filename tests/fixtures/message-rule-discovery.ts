import { createAdmin } from 'arky-sdk';
import type { AlertEmailRecipient, AlertPhoneRecipient, CheckResendSetupParams, ConnectResendTenantProviderParams, CreateEmailAddressParams, CreateEmailLayoutParams, CreateTenantMessageRuleParams, Days, Duration, EmailAddress, EmailAddressReadiness, EmailCapabilityReadiness, EmailContent, EmailLayout, EmailLayoutContent, EmailLayoutSummary, EmailPreview, EmailPreviewSummary, EmailReadinessReason, EpochMilliseconds, FindOutgoingMessagesParams, MessageRule, MessageRuleEmail, MessageRulePreview, MessageRuleRefusalCode, MessageRuleStarter, MessageRuleStatus, MessageRuleSwitch, MessageRuleType, MessageRuleTypeName, MessageRuleWording, MessageServices, OutgoingMessage, OutgoingMessageSummary, OutgoingMessageType, OutgoingPhoneLogin, OutgoingPhoneTried, PaginatedResponse, PhoneAttribution, PhoneChannel, PhoneContent, PhoneNotSentReason, ReplaceResendKeyParams, ResendDnsRecord, ResendDomain, ResendDomainStatus, ResendProviderEvent, ResendSetup, ResendSetupProblem, TenantProvider, UpdateEmailLayoutParams, UpdateTenantMessageRuleParams } from 'arky-sdk';
type Assert<T extends true> = T;
type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type RequiredField<T, K extends keyof T> = {} extends Pick<T, K> ? false : true;
type OptionalField<T, K extends keyof T> = {} extends Pick<T, K> ? true : false;
type NetworkRuleName =
  | 'network_identity_code_email' | 'network_identity_code_phone'
  | 'network_identity_channel_changed_email' | 'network_identity_channel_changed_phone' | 'network_identity_pin_locked_email' | 'network_identity_pin_locked_phone'
  | 'network_identity_roles_invite_email' | 'network_identity_roles_invite_phone' | 'network_identity_roles_changed_email' | 'network_identity_roles_changed_phone'
  | 'network_tenant_charge_action_required_email' | 'network_tenant_charge_action_required_phone' | 'network_tenant_charge_declined_email' | 'network_tenant_charge_declined_phone'
  | 'network_tenant_charge_paid_email';
const tenant_id = '5f0e7d93-2b46-4c18-9a7d-e1c3b5f82a06';
const network_tenant_id = '2d4f6a8c-0e1b-4c3d-8f5a-7b9c1d3e5f60';
const layout_id = '7c9e1b3d-5f2a-4c8e-a0b2-4d6f8a0c2e4b';
const address_id = '4b6d8f0a-2e3a-4b7d-9f1c-3e5a7b9d1f2a';
const inbox_id = '6c8e0a2c-4e5b-4d9f-b1e3-5a7c9e1b3d4f';
const content = { en: { subject: 'Welcome', preheader: null, html: '<p>Welcome {{code}}</p>', text: 'Welcome {{code}}' } };
const email: MessageRuleEmail = { email_address_id: address_id, from_name: 'Shop', reply_to_address_id: address_id, email_layout_id: layout_id, default_language: 'en', content };
const phone: PhoneContent = { channels: [{ type: 'sms', text: 'See you at {{time}}' }] };
const signIn: CreateTenantMessageRuleParams = { tenant_id, id: '3a5c7e9b-1d2f-4a6c-8e0b-2d4f6a8c0e1f', name: 'Sign-in code', type: { type: 'identity_code_email', email }, status: 'active' };
const reminder: CreateTenantMessageRuleParams = { tenant_id, id: '9b1d3f5a-7c2e-4a8b-b0d2-6f8a0c2e4b6d', name: 'Reminder', type: { type: 'order_booking_item_reminder_phone', before: 86400, services: { type: 'all' }, inbox_id, content: { en: phone } }, status: 'paused' };
const recipients: AlertEmailRecipient[] = [{ type: 'email', email: 'owner@example.test', language: 'en' }, { type: 'role', role_id: '5b7e2c94-1d38-4f60-a9e5-3c8d0f2b6a17', language: 'bs' }];
const alert: MessageRuleType = { type: 'order_confirmed_alert_email', recipients, email };
const networkCode: CreateTenantMessageRuleParams = { tenant_id: network_tenant_id, id: '1c3e5a7b-9d2f-4b6c-8e0a-2c4e6a8b0d1f', name: 'Network code', type: { type: 'identity_code_phone', content: { en: phone } }, status: 'active' };
const client = createAdmin({ apiUrl: 'https://rules.test' });
const tested: Promise<OutgoingMessage> = client.notification.messageRule.test({ tenant_id, message_rule_id: signIn.id, id: '8e0a2c4e-6b7d-4f9a-b1c3-5d7f9b1d3f5a', language: 'en', wording: 'main' });
const previewed: Promise<MessageRulePreview> = client.notification.messageRule.preview({ tenant_id, id: signIn.id, language: 'en', wording: 'main' });
const starters: Promise<MessageRuleStarter[]> = client.notification.messageRule.findStarters({ tenant_id });
const rules: Promise<PaginatedResponse<MessageRule>> = client.notification.messageRule.find({ tenant_id, type: 'order_confirmed_alert_email' });
const networkRules: Promise<PaginatedResponse<MessageRule>> = client.notification.messageRule.find({ tenant_id: network_tenant_id, type: 'identity_code_phone' });
const layout: CreateEmailLayoutParams = { tenant_id, id: layout_id, key: 'plain', name: 'Plain', content: { en: { html: '{{{body}}}', text: '{{body}}' } } };
const connection: ConnectResendTenantProviderParams = { tenant_id, id: '6d8f0a2c-4e5b-4d9f-b1e3-5a7c9e1b3d4f', api_key: 're_key', webhook_secret: 'whsec_secret' };
const setup: Promise<ResendSetup> = client.tenant.provider.checkResendSetup({ tenant_id, id: connection.id });
const receiptResends: Promise<PaginatedResponse<OutgoingMessageSummary>> = client.notification.outgoingMessage.find({ tenant_id, type: 'order_created_resend_email', order_id: '4a2c7c0d-4389-4aae-b3d7-02ff834a024d' });
const address: CreateEmailAddressParams = { tenant_id, id: address_id, email: 'orders@example.test', provider_id: connection.id };
const networkAddress: CreateEmailAddressParams = { tenant_id, id: '0b2d4f6a-8c1e-4a3b-9d5f-7a9c1e3b5d7f', email: 'orders@shops.example.test', provider_id: '8d0f2b4c-6e7a-4c1d-9b3e-5f7a9c1d3e50' };
const sent: Promise<PaginatedResponse<OutgoingMessageSummary>> = client.notification.outgoingMessage.find({ tenant_id, type: 'identity_code_email' });
const ready: Promise<EmailAddressReadiness> = client.notification.emailAddress.getReadiness({ tenant_id, id: address.id });
const inbox: Promise<PaginatedResponse<ResendProviderEvent>> = client.notification.resendEvent.find({ tenant_id, provider_id: connection.id, status: 'review' });
const layouts: Promise<PaginatedResponse<EmailLayoutSummary>> = client.notification.layout.find({ tenant_id, limit: 20 });
void [signIn, reminder, recipients, alert, networkCode, tested, previewed, starters, rules, networkRules, layout, connection, setup, receiptResends, address, networkAddress, sent, ready, inbox, layouts];
export type MessageRuleContracts = [
  Assert<Equal<Extract<PhoneNotSentReason, { type: 'order_history_limit' }>, { type: 'order_history_limit' }>>,
  Assert<Equal<Extract<PhoneNotSentReason, { type: 'parent_login_not_in_plan' | 'month_limit_exceeded' }>, { type: 'parent_login_not_in_plan' } | { type: 'month_limit_exceeded' }>>,
  Assert<Equal<Extract<PhoneNotSentReason, { type: 'network_login_not_in_plan' | 'parent_login_not_in_quota' }>, never>>,
  Assert<Equal<Extract<PhoneNotSentReason, { type: 'render_failed' | 'recipient_unavailable' | 'message_budget_reached' }>, { type: 'render_failed' } | { type: 'recipient_unavailable' } | { type: 'message_budget_reached' }>>,
  Assert<Equal<Extract<MessageRuleRefusalCode, 'MESSAGE_RULE.REMINDER_INBOX_ELSEWHERE' | 'MESSAGE_RULE.MISSING' | 'MESSAGE_RULE.REMINDER_MISSING'>, 'MESSAGE_RULE.REMINDER_INBOX_ELSEWHERE' | 'MESSAGE_RULE.MISSING' | 'MESSAGE_RULE.REMINDER_MISSING'>>,
  Assert<Equal<Extract<MessageRuleRefusalCode, 'MESSAGE_RULE.STILL_HELD'>, never>>,
  Assert<Equal<keyof MessageRule, 'id' | 'tenant_id' | 'name' | 'type' | 'status' | 'created_at' | 'updated_at'>>,
  Assert<Equal<MessageRule['type'], MessageRuleType>>,
  Assert<Equal<MessageRuleType['type'], MessageRuleTypeName>>,
  Assert<Equal<MessageRuleStatus, { type: 'active'; since: EpochMilliseconds } | { type: 'paused' }>>,
  Assert<Equal<MessageRuleSwitch, 'active' | 'paused'>>,
  Assert<Equal<CreateTenantMessageRuleParams['type'], MessageRuleType>>,
  Assert<Equal<UpdateTenantMessageRuleParams['type'], MessageRuleType>>,
  Assert<Equal<keyof UpdateTenantMessageRuleParams, 'tenant_id' | 'id' | 'expected_updated_at' | 'name' | 'type' | 'status'>>,
  Assert<Equal<Extract<MessageRuleType['type'], NetworkRuleName>, never>>,
  Assert<Equal<keyof MessageRuleEmail, 'email_address_id' | 'from_name' | 'reply_to_address_id' | 'email_layout_id' | 'default_language' | 'content'>>,
  Assert<Equal<MessageRuleEmail['content'], Record<string, EmailContent>>>,
  Assert<Equal<Extract<MessageRuleType, { type: 'identity_code_email' }>, { type: 'identity_code_email'; email: MessageRuleEmail }>>,
  Assert<Equal<Extract<MessageRuleType, { type: 'identity_code_phone' }>, { type: 'identity_code_phone'; content: Record<string, PhoneContent> }>>,
  Assert<Equal<PhoneContent, { channels: PhoneChannel[] }>>,
  Assert<Equal<PhoneChannel, { type: 'viber'; name: string; values: Record<string, string> } | { type: 'whats_app'; name: string; values: Record<string, string> } | { type: 'sms'; text: string }>>,
  Assert<Equal<AlertEmailRecipient, { type: 'role'; role_id: string; language: string } | { type: 'email'; email: string; language: string }>>,
  Assert<Equal<AlertPhoneRecipient, { type: 'role'; role_id: string; language: string } | { type: 'assigned_identity' }>>,
  Assert<Equal<Extract<MessageRuleType, { type: 'order_confirmed_alert_email' }>, { type: 'order_confirmed_alert_email'; recipients: AlertEmailRecipient[]; email: MessageRuleEmail }>>,
  Assert<Equal<Extract<MessageRuleType, { type: 'order_booking_item_reminder_phone' }>, { type: 'order_booking_item_reminder_phone'; before: Duration; services: MessageServices; inbox_id: string; content: Record<string, PhoneContent> }>>,
  Assert<Equal<Extract<MessageRuleType, { type: 'cart_confirmation_requested_email' }>, { type: 'cart_confirmation_requested_email'; code: MessageRuleEmail; link: MessageRuleEmail }>>,
  Assert<Equal<Extract<MessageRuleType, { type: 'cart_confirmation_requested_phone' }>, { type: 'cart_confirmation_requested_phone'; code: Record<string, PhoneContent>; link: Record<string, PhoneContent> }>>,
  Assert<Equal<Extract<MessageRuleType, { type: 'offer_reminder_email' }>['after'], Days>>,
  Assert<Equal<Extract<MessageRuleType, { type: 'daily_overview_alert_email' }>['at'], Duration>>,
  Assert<Equal<keyof Extract<MessageRuleType, { type: 'webhook' }>, 'type' | 'events' | 'url' | 'headers' | 'secret'>>,
  Assert<Equal<MessageServices, { type: 'all' } | { type: 'ids'; booking_service_ids: string[] }>>,
  Assert<Equal<MessageRuleWording, 'main' | 'code' | 'link'>>,
  Assert<Equal<keyof MessageRuleStarter, 'type' | 'name' | 'wording' | 'allowed_fields' | 'list_fields'>>,
  Assert<Equal<MessageRuleStarter['type'], MessageRuleTypeName>>,
  Assert<Equal<MessageRulePreview['type'], 'email' | 'phone'>>,
  Assert<Equal<Extract<MessageRulePreview, { type: 'phone' }>['channels'][number], { type: 'viber'; text: string } | { type: 'whats_app'; text: string } | { type: 'sms'; text: string }>>,
  Assert<Equal<keyof typeof client.notification, 'messageRule' | 'providerEvent' | 'outgoingMessage' | 'layout' | 'emailAddress' | 'resendEvent'>>,
  Assert<Missing<typeof client.notification, 'template' | 'notification' | 'outgoingWebhook' | 'emailProvider' | 'outgoingEmail'>>,
  Assert<Equal<keyof typeof client.notification.messageRule, 'find' | 'findStarters' | 'get' | 'create' | 'update' | 'delete' | 'preview' | 'test' | 'sendBookingReminder'>>,
  Assert<Missing<typeof client, 'network'>>,
  Assert<Missing<typeof client.tenant, 'webhook'>>,
  Assert<Equal<Extract<OutgoingMessageType, { type: 'identity_code_phone' }>, { type: 'identity_code_phone'; message_rule_id: string; identity_id: string; language: string; tried: OutgoingPhoneTried[]; next: OutgoingPhoneLogin[] }>>,
  Assert<Equal<Extract<OutgoingMessageType, { type: 'identity_code_email' }>, { type: 'identity_code_email'; message_rule_id: string; email_address_id: string }>>,
  Assert<Equal<OutgoingPhoneLogin, { type: 'viber'; provider_id: string; attribution: PhoneAttribution } | { type: 'whats_app'; provider_id: string; attribution: PhoneAttribution } | { type: 'sms'; provider_id: string; attribution: PhoneAttribution }>>,
  Assert<Equal<PhoneAttribution, { type: 'own' } | { type: 'parent'; standard_tenant_id: string }>>,
  Assert<Equal<keyof OutgoingPhoneTried, 'login' | 'code' | 'at'>>,
  Assert<Equal<keyof EmailLayout, 'id' | 'tenant_id' | 'key' | 'name' | 'logo_media_id' | 'content' | 'created_at' | 'updated_at'>>,
  Assert<Equal<EmailLayout['content'], Record<string, EmailLayoutContent>>>,
  Assert<OptionalField<CreateEmailLayoutParams, 'logo_media_id'>>,
  Assert<RequiredField<UpdateEmailLayoutParams, 'logo_media_id'>>,
  Assert<Equal<keyof TenantProvider, 'id' | 'tenant_id' | 'type' | 'status' | 'created_at' | 'updated_at'>>,
  Assert<Equal<ResendDomainStatus, 'not_started' | 'pending' | 'verified' | 'partially_verified' | 'partially_failed' | 'failed' | 'temporary_failure' | 'unknown'>>,
  Assert<Equal<ResendDomain['status'], ResendDomainStatus>>,
  Assert<Equal<ResendDomain['records'], ResendDnsRecord[]>>,
  Assert<Equal<keyof ResendDnsRecord, 'record' | 'status' | 'type' | 'name' | 'value' | 'priority'>>,
  Assert<Equal<ReplaceResendKeyParams, { tenant_id: string; id: string; expected_updated_at: EpochMilliseconds; api_key: string; webhook_secret: string }>>,
  Assert<Equal<ConnectResendTenantProviderParams, { tenant_id: string; id: string; api_key: string; webhook_secret: string }>>,
  Assert<Equal<Parameters<typeof client.tenant.provider.checkResendSetup>[0], CheckResendSetupParams>>,
  Assert<Equal<CheckResendSetupParams, { tenant_id: string; id: string }>>,
  Assert<Equal<Awaited<ReturnType<typeof client.tenant.provider.checkResendSetup>>, ResendSetup>>,
  Assert<Equal<ResendSetup, { webhook_address: string; events: string[]; webhook_id: string | null; problems: ResendSetupProblem[] }>>,
  Assert<Equal<ResendSetupProblem['type'], 'webhook_missing' | 'webhook_duplicated' | 'webhook_secret_mismatch' | 'webhook_disabled' | 'webhook_events_missing'>>,
  Assert<Equal<Extract<FindOutgoingMessagesParams, { order_id: string }>['type'], 'order_created_resend_email'>>,
  Assert<{ tenant_id: string; type: 'webhook'; message_rule_id: string } extends FindOutgoingMessagesParams ? true : false>,
  Assert<{ tenant_id: string; order_id: string } extends FindOutgoingMessagesParams ? false : true>,
  Assert<{ tenant_id: string; type: 'event_email'; order_id: string } extends FindOutgoingMessagesParams ? false : true>,
  Assert<{ tenant_id: string; type: 'order_created_resend_email'; order_id: string } extends FindOutgoingMessagesParams ? true : false>,
  Assert<{ tenant_id: string; type: 'event_email' } extends FindOutgoingMessagesParams ? true : false>,
  Assert<Equal<Awaited<ReturnType<typeof client.tenant.provider.find>>, PaginatedResponse<TenantProvider>>>,
  Assert<Equal<keyof EmailAddress, 'id' | 'tenant_id' | 'provider_id' | 'email'>>,
  Assert<Equal<EmailAddress['provider_id'], string>>,
  Assert<Equal<CreateEmailAddressParams['provider_id'], string>>,
  Assert<Equal<EmailCapabilityReadiness, { type: 'ready' } | { type: 'unavailable'; reason: EmailReadinessReason } | { type: 'check_failed'; reason: EmailReadinessReason }>>,
  Assert<Equal<Awaited<ReturnType<typeof client.notification.outgoingMessage.get>>, OutgoingMessage>>,
  Assert<Equal<OutgoingMessage['preview'], EmailPreview | null>>,
  Assert<Equal<OutgoingMessageSummary['preview'], EmailPreviewSummary | null>>,
  Assert<Missing<EmailPreviewSummary, 'html' | 'text'>>,
  Assert<Equal<OutgoingMessage['to'], string | null>>,
];
