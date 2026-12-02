import { createAdmin } from '../../dist/index.js';
import type { AlertEmailRecipient, AlertPhoneRecipient, CheckResendSetupParams, ConnectResendTenantProviderParams, CreateEmailAddressParams, CreateEmailLayoutParams, CreateNetworkMessageRuleParams, CreateTenantMessageRuleParams, Days, Duration, EmailAddress, EmailAddressReadiness, EmailCapabilityReadiness, EmailContent, EmailLayout, EmailLayoutContent, EmailLayoutSummary, EmailPreview, EmailPreviewSummary, EmailReadinessReason, EpochMilliseconds, FindOutgoingMessagesParams, MessageRule, MessageRuleEmail, MessageRuleNetworkEmail, MessageRulePreview, MessageRuleRefusalCode, MessageRuleStarter, MessageRuleStatus, MessageRuleSwitch, MessageRuleType, MessageRuleTypeName, MessageRuleWording, MessageServices, NetworkMessageRuleType, OutgoingMessage, OutgoingMessageSummary, OutgoingMessageType, OutgoingPhoneLogin, OutgoingPhoneTried, PaginatedResponse, PhoneContent, PhoneNotSentReason, ProviderLogin, ProviderLoginInput, ReplaceResendKeyParams, ResendDnsRecord, ResendDomain, ResendDomainStatus, ResendProviderEvent, ResendSetup, ResendSetupProblem, SmsContent, TenantMessageRuleType, TenantProvider, UpdateEmailLayoutParams, UpdateTenantMessageRuleParams, ViberContent, WhatsAppContent } from '../../dist/index.js';
type Assert<T extends true> = T;
type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type RequiredField<T, K extends keyof T> = {} extends Pick<T, K> ? false : true;
type OptionalField<T, K extends keyof T> = {} extends Pick<T, K> ? true : false;
type NetworkRuleName =
  | 'network_member_sign_in_email' | 'network_member_login_changed_email' | 'network_member_contact_code_phone' | 'network_user_code_email' | 'network_user_code_phone'
  | 'network_user_invite_email' | 'network_user_invite_phone' | 'network_user_login_changed_email' | 'network_user_login_changed_phone';
const tenant_id = '5f0e7d93-2b46-4c18-9a7d-e1c3b5f82a06';
const network_id = '2d4f6a8c-0e1b-4c3d-8f5a-7b9c1d3e5f60';
const layout_id = '7c9e1b3d-5f2a-4c8e-a0b2-4d6f8a0c2e4b';
const address_id = '4b6d8f0a-2e3a-4b7d-9f1c-3e5a7b9d1f2a';
const desk_id = '6c8e0a2c-4e5b-4d9f-b1e3-5a7c9e1b3d4f';
const content = { en: { subject: 'Welcome', preheader: null, html: '<p>Welcome {{code}}</p>', text: 'Welcome {{code}}' } };
const email: MessageRuleEmail = { email_address_id: address_id, from_name: 'Shop', reply_to_address_id: address_id, email_layout_id: layout_id, default_language: 'en', content };
const phone: PhoneContent = { viber: { type: 'none' }, whatsapp: { type: 'none' }, sms: { type: 'text', text: 'See you at {{time}}' } };
const signIn: CreateTenantMessageRuleParams = { tenant_id, id: '3a5c7e9b-1d2f-4a6c-8e0b-2d4f6a8c0e1f', name: 'Sign-in code', type: { type: 'user_sign_in_email', tenant_id, email }, status: 'active' };
const reminder: CreateTenantMessageRuleParams = { tenant_id, id: '9b1d3f5a-7c2e-4a8b-b0d2-6f8a0c2e4b6d', name: 'Reminder', type: { type: 'order_booking_item_reminder_phone', tenant_id, before: 86400, services: { type: 'all' }, desk_id, content: { en: phone } }, status: 'paused' };
const recipients: AlertEmailRecipient[] = [{ type: 'email', email: 'owner@example.test', language: 'en' }, { type: 'role', role_id: '5b7e2c94-1d38-4f60-a9e5-3c8d0f2b6a17', language: 'bs' }];
const alert: TenantMessageRuleType = { type: 'order_confirmed_alert_email', tenant_id, recipients, email };
const networkCode: CreateNetworkMessageRuleParams = { network_id, id: '1c3e5a7b-9d2f-4b6c-8e0a-2c4e6a8b0d1f', name: 'Network code', type: { type: 'network_user_code_phone', network_id, content: { en: phone } }, status: 'active' };
const client = createAdmin({ apiUrl: 'https://rules.test' });
const tested: Promise<OutgoingMessage> = client.notification.messageRule.test({ tenant_id, message_rule_id: signIn.id, id: '8e0a2c4e-6b7d-4f9a-b1c3-5d7f9b1d3f5a', language: 'en', wording: 'main' });
const previewed: Promise<MessageRulePreview> = client.notification.messageRule.preview({ tenant_id, id: signIn.id, language: 'en', wording: 'main' });
const starters: Promise<MessageRuleStarter[]> = client.notification.messageRule.findStarters({ tenant_id });
const rules: Promise<PaginatedResponse<MessageRule>> = client.notification.messageRule.find({ tenant_id, type: 'order_confirmed_alert_email' });
const networkRules: Promise<PaginatedResponse<MessageRule>> = client.network.messageRule.find({ network_id, type: 'network_user_code_phone' });
const layout: CreateEmailLayoutParams = { tenant_id, id: layout_id, key: 'plain', name: 'Plain', content: { en: { html: '{{{body}}}', text: '{{body}}' } } };
const connection: ConnectResendTenantProviderParams = { tenant_id, id: '6d8f0a2c-4e5b-4d9f-b1e3-5a7c9e1b3d4f', api_key: 're_key', webhook_secret: 'whsec_secret' };
const setup: Promise<ResendSetup> = client.tenant.provider.checkResendSetup({ tenant_id, id: connection.id });
const receiptResends: Promise<PaginatedResponse<OutgoingMessageSummary>> = client.notification.outgoingMessage.find({ tenant_id, type: 'order_created_resend_email', order_id: '4a2c7c0d-4389-4aae-b3d7-02ff834a024d' });
const address: CreateEmailAddressParams = { tenant_id, id: address_id, email: 'orders@example.test', login: { type: 'tenant', tenant_provider_id: connection.id } };
const networkAddress: CreateEmailAddressParams = { tenant_id, id: '0b2d4f6a-8c1e-4a3b-9d5f-7a9c1e3b5d7f', email: 'orders@shops.example.test', login: { type: 'network' } };
const sent: Promise<PaginatedResponse<OutgoingMessageSummary>> = client.notification.outgoingMessage.find({ tenant_id, type: 'member_sign_in_email' });
const ready: Promise<EmailAddressReadiness> = client.notification.emailAddress.getReadiness({ tenant_id, id: address.id });
const inbox: Promise<PaginatedResponse<ResendProviderEvent>> = client.notification.resendEvent.find({ tenant_id, tenant_provider_id: connection.id, status: 'review' });
const layouts: Promise<PaginatedResponse<EmailLayoutSummary>> = client.notification.layout.find({ tenant_id, limit: 20 });
void [signIn, reminder, recipients, alert, networkCode, tested, previewed, starters, rules, networkRules, layout, connection, setup, receiptResends, address, networkAddress, sent, ready, inbox, layouts];
export type MessageRuleContracts = [
  Assert<Equal<Extract<PhoneNotSentReason, { type: 'order_history_limit' }>, { type: 'order_history_limit' }>>,
  Assert<Equal<Extract<PhoneNotSentReason, { type: 'network_login_not_in_plan' | 'month_limit_exceeded' }>, { type: 'network_login_not_in_plan' } | { type: 'month_limit_exceeded' }>>,
  Assert<Equal<Extract<PhoneNotSentReason, { type: 'render_failed' | 'recipient_unavailable' | 'message_budget_reached' }>, { type: 'render_failed' } | { type: 'recipient_unavailable' } | { type: 'message_budget_reached' }>>,
  Assert<Equal<Extract<MessageRuleRefusalCode, 'MESSAGE_RULE.REMINDER_DESK_ELSEWHERE' | 'MESSAGE_RULE.MISSING' | 'MESSAGE_RULE.REMINDER_MISSING'>, 'MESSAGE_RULE.REMINDER_DESK_ELSEWHERE' | 'MESSAGE_RULE.MISSING' | 'MESSAGE_RULE.REMINDER_MISSING'>>,
  Assert<Equal<Extract<MessageRuleRefusalCode, 'MESSAGE_RULE.STILL_HELD'>, never>>,
  Assert<Equal<keyof MessageRule, 'id' | 'name' | 'type' | 'status' | 'created_at' | 'updated_at'>>,
  Assert<Equal<MessageRule['type'], MessageRuleType>>,
  Assert<Equal<MessageRuleType['type'], MessageRuleTypeName>>,
  Assert<Equal<MessageRuleStatus, { type: 'active'; since: EpochMilliseconds } | { type: 'paused' }>>,
  Assert<Equal<MessageRuleSwitch, 'active' | 'paused'>>,
  Assert<Equal<CreateTenantMessageRuleParams['type'], TenantMessageRuleType>>,
  Assert<Equal<UpdateTenantMessageRuleParams['type'], TenantMessageRuleType>>,
  Assert<Equal<keyof UpdateTenantMessageRuleParams, 'tenant_id' | 'id' | 'expected_updated_at' | 'name' | 'type' | 'status'>>,
  Assert<Equal<CreateNetworkMessageRuleParams['type'], NetworkMessageRuleType>>,
  Assert<Equal<NetworkMessageRuleType['type'], NetworkRuleName>>,
  Assert<Equal<Extract<TenantMessageRuleType['type'], NetworkRuleName>, never>>,
  Assert<Equal<keyof MessageRuleEmail, 'email_address_id' | 'from_name' | 'reply_to_address_id' | 'email_layout_id' | 'default_language' | 'content'>>,
  Assert<Equal<MessageRuleEmail['content'], Record<string, EmailContent>>>,
  Assert<Equal<MessageRuleNetworkEmail, { default_language: string; content: Record<string, EmailContent> }>>,
  Assert<Equal<Extract<MessageRuleType, { type: 'network_member_sign_in_email' }>, { type: 'network_member_sign_in_email'; network_id: string; email: MessageRuleNetworkEmail }>>,
  Assert<Equal<PhoneContent, { viber: ViberContent; whatsapp: WhatsAppContent; sms: SmsContent }>>,
  Assert<Equal<SmsContent, { type: 'none' } | { type: 'text'; text: string }>>,
  Assert<Equal<ViberContent, { type: 'none' } | { type: 'approved'; name: string; values: Record<string, string> }>>,
  Assert<Equal<WhatsAppContent, { type: 'none' } | { type: 'approved'; name: string; values: Record<string, string> }>>,
  Assert<Equal<AlertEmailRecipient, { type: 'role'; role_id: string; language: string } | { type: 'email'; email: string; language: string }>>,
  Assert<Equal<AlertPhoneRecipient, { type: 'role'; role_id: string; language: string } | { type: 'assigned_member' }>>,
  Assert<Equal<Extract<MessageRuleType, { type: 'order_confirmed_alert_email' }>, { type: 'order_confirmed_alert_email'; tenant_id: string; recipients: AlertEmailRecipient[]; email: MessageRuleEmail }>>,
  Assert<Equal<Extract<MessageRuleType, { type: 'order_booking_item_reminder_phone' }>, { type: 'order_booking_item_reminder_phone'; tenant_id: string; before: Duration; services: MessageServices; desk_id: string; content: Record<string, PhoneContent> }>>,
  Assert<Equal<Extract<MessageRuleType, { type: 'cart_confirmation_requested_email' }>, { type: 'cart_confirmation_requested_email'; tenant_id: string; code: MessageRuleEmail; link: MessageRuleEmail }>>,
  Assert<Equal<Extract<MessageRuleType, { type: 'cart_confirmation_requested_phone' }>, { type: 'cart_confirmation_requested_phone'; tenant_id: string; code: Record<string, PhoneContent>; link: Record<string, PhoneContent> }>>,
  Assert<Equal<Extract<MessageRuleType, { type: 'offer_reminder_email' }>['after'], Days>>,
  Assert<Equal<Extract<MessageRuleType, { type: 'daily_overview_alert_email' }>['at'], Duration>>,
  Assert<Equal<keyof Extract<MessageRuleType, { type: 'webhook' }>, 'type' | 'tenant_id' | 'events' | 'url' | 'headers' | 'secret'>>,
  Assert<Equal<MessageServices, { type: 'all' } | { type: 'ids'; booking_service_ids: string[] }>>,
  Assert<Equal<MessageRuleWording, 'main' | 'code' | 'link'>>,
  Assert<Equal<keyof MessageRuleStarter, 'type' | 'name' | 'wording' | 'allowed_fields' | 'list_fields'>>,
  Assert<Equal<MessageRuleStarter['type'], MessageRuleTypeName>>,
  Assert<Equal<MessageRulePreview['type'], 'email' | 'phone'>>,
  Assert<Equal<keyof typeof client.notification, 'messageRule' | 'providerEvent' | 'outgoingMessage' | 'layout' | 'emailAddress' | 'resendEvent'>>,
  Assert<Missing<typeof client.notification, 'template' | 'notification' | 'outgoingWebhook' | 'emailProvider' | 'outgoingEmail'>>,
  Assert<Equal<keyof typeof client.notification.messageRule, 'find' | 'findStarters' | 'get' | 'create' | 'update' | 'delete' | 'preview' | 'test' | 'sendBookingReminder'>>,
  Assert<Equal<keyof typeof client.network.messageRule, 'find' | 'findStarters' | 'get' | 'create' | 'update' | 'delete' | 'preview'>>,
  Assert<Missing<typeof client.tenant, 'webhook'>>,
  Assert<Equal<Extract<OutgoingMessageType, { type: 'user_sign_in_phone' }>, { type: 'user_sign_in_phone'; message_rule_id: string; tenant_id: string; identity_id: string; language: string; tried: OutgoingPhoneTried[]; next: OutgoingPhoneLogin[] }>>,
  Assert<Equal<Extract<OutgoingMessageType, { type: 'user_sign_in_email' }>, { type: 'user_sign_in_email'; message_rule_id: string; email_address_id: string }>>,
  Assert<Equal<OutgoingPhoneLogin, { type: 'viber'; network_provider_id: string } | { type: 'whats_app'; network_provider_id: string } | { type: 'tenant_sms'; tenant_provider_id: string } | { type: 'network_sms'; network_provider_id: string }>>,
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
  Assert<Equal<keyof EmailAddress, 'id' | 'tenant_id' | 'tenant_provider_id' | 'login' | 'email'>>,
  Assert<Equal<EmailAddress['login'], ProviderLogin>>,
  Assert<Equal<CreateEmailAddressParams['login'], ProviderLoginInput>>,
  Assert<Equal<ProviderLoginInput, { type: 'tenant'; tenant_provider_id: string } | { type: 'network' }>>,
  Assert<Equal<EmailCapabilityReadiness, { type: 'ready' } | { type: 'unavailable'; reason: EmailReadinessReason } | { type: 'check_failed'; reason: EmailReadinessReason }>>,
  Assert<Equal<Awaited<ReturnType<typeof client.notification.outgoingMessage.get>>, OutgoingMessage>>,
  Assert<Equal<OutgoingMessage['preview'], EmailPreview | null>>,
  Assert<Equal<OutgoingMessageSummary['preview'], EmailPreviewSummary | null>>,
  Assert<Missing<EmailPreviewSummary, 'html' | 'text'>>,
  Assert<Equal<OutgoingMessage['to'], string | null>>,
];
