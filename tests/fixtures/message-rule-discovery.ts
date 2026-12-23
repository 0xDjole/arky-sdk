import { createArky } from 'arky-sdk';
import type { AlertEmailRecipient, AlertPhoneRecipient, BookingAlertEmailRecipient, BookingAlertPhoneRecipient, BookingAlertPushRecipient, CartConfirmationEmail, CartConfirmationPhone, ConnectResendProviderParams, CreateEmailAddressParams, CreateSpaceMessageRuleParams, Days, Duration, EmailAddress, EmailAddressReadiness, EmailCapabilityReadiness, EmailContent, EmailPreview, EmailPreviewSummary, EmailReadinessReason, EpochMilliseconds, GetSpaceMessageRuleByKeyParams, InstagramNotSentReason, MessageRulePhone, MessageRulePush, MessageRuleSms, OptionalText, PushNoticeType, PushNotSentReason, SmsContent, WebhookEventName, MessageRule, MessageRuleEmail, MessageRulePreview, MessageRuleRefusalCode, MessageRuleStarter, MessageRuleStatus, MessageRuleSwitch, MessageRuleType, MessageRuleTypeName, MessageRuleWording, MessageServices, Message, MessageSummary, MessageType, OutgoingPhoneLogin, OutgoingPhoneTried, PaginatedResponse, PhoneAttribution, PhoneChannel, PhoneContent, PhoneNotSentReason, ReplaceResendKeyParams, ResendDnsRecord, ResendDomain, ResendDomainStatus, Provider, ProviderStatus, UpdateSpaceMessageRuleParams } from 'arky-sdk';
type Assert<T extends true> = T;
type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type NetworkRuleName =
  | 'network_identity_code_email' | 'network_identity_code_phone'
  | 'network_identity_channel_changed_email' | 'network_identity_channel_changed_phone' | 'network_identity_pin_locked_email' | 'network_identity_pin_locked_phone'
  | 'network_identity_access_invite_email' | 'network_identity_access_invite_phone' | 'network_identity_access_changed_email' | 'network_identity_access_changed_phone'
  | 'network_space_charge_action_required_email' | 'network_space_charge_action_required_phone' | 'network_space_charge_declined_email' | 'network_space_charge_declined_phone'
  | 'network_space_charge_paid_email';
const space_id = '5f0e7d93-2b46-4c18-9a7d-e1c3b5f82a06';
const network_space_id = '2d4f6a8c-0e1b-4c3d-8f5a-7b9c1d3e5f60';
const address_id = '4b6d8f0a-2e3a-4b7d-9f1c-3e5a7b9d1f2a';
const content = { en: { subject: 'Welcome', preheader: { type: 'none' }, html: '<p>Welcome {{code}}</p>', text: 'Welcome {{code}}' } } satisfies Record<string, EmailContent>;
const email: MessageRuleEmail = { sender_provider_id: address_id, from_name: 'Shop', reply_to_provider_id: address_id, default_language: 'en', content };
const phone: PhoneContent = { channels: [{ type: 'sms', text: 'See you at {{time}}' }] };
const signIn: CreateSpaceMessageRuleParams = { space_id, id: '3a5c7e9b-1d2f-4a6c-8e0b-2d4f6a8c0e1f', key: 'sign-in-code', type: { type: 'identity_code_email', email }, status: 'active' };
const reminder: CreateSpaceMessageRuleParams = { space_id, id: '9b1d3f5a-7c2e-4a8b-b0d2-6f8a0c2e4b6d', key: 'reminder', type: { type: 'order_booking_line_reminder_phone', before: 86400, services: { type: 'all' }, phone: { default_language: 'en', content: { en: phone } } }, status: 'paused' };
const recipients: AlertEmailRecipient[] = [{ type: 'email', email: 'owner@example.test', language: 'en' }, { type: 'access', access_id: '5b7e2c94-1d38-4f60-a9e5-3c8d0f2b6a17', language: 'bs' }];
const alert: MessageRuleType = { type: 'order_confirmed_alert_email', recipients, email };
const alertBySms: MessageRuleType = { type: 'order_confirmed_alert_phone', recipients: [{ access_id: '5b7e2c94-1d38-4f60-a9e5-3c8d0f2b6a17', language: 'bs' }], sms: { default_language: 'bs', content: { bs: { text: 'Nova narudžba {{order.number}}' } } } };
const visitAlert: MessageRuleType = { type: 'order_booking_line_moved_alert_email', recipients: [{ type: 'assigned_identity' }, ...recipients], email };
const chatAlert: MessageRuleType = { type: 'conversation_message_alert_push', access_ids: ['5b7e2c94-1d38-4f60-a9e5-3c8d0f2b6a17'], push: { app_keys: ['doctor'], default_language: 'en', content: { en: { title: 'New message', body: 'Somebody wrote' } } } };
const cartCode: MessageRuleType = { type: 'cart_confirmation_requested_email', email: { type: 'code', code: email } };
const paymentLink: MessageRuleType = { type: 'order_payment_link_phone', phone: { default_language: 'en', content: { en: phone } } };
const networkCode: CreateSpaceMessageRuleParams = { space_id: network_space_id, id: '1c3e5a7b-9d2f-4b6c-8e0a-2c4e6a8b0d1f', key: 'network-code', type: { type: 'identity_code_phone', phone: { default_language: 'en', content: { en: phone } } }, status: 'active' };
const client = createArky({ apiUrl: 'https://rules.test' });
const tested: Promise<Message> = client.notification.messageRule.test({ space_id, message_rule_id: signIn.id, id: '8e0a2c4e-6b7d-4f9a-b1c3-5d7f9b1d3f5a', language: 'en', wording: 'main' });
const previewed: Promise<MessageRulePreview> = client.notification.messageRule.preview({ space_id, id: signIn.id, language: 'en', wording: 'main' });
const starters: Promise<MessageRuleStarter[]> = client.notification.messageRule.findStarters({ space_id });
const rules: Promise<PaginatedResponse<MessageRule>> = client.notification.messageRule.find({ space_id, index: 'message-rules' });
const networkRules: Promise<PaginatedResponse<MessageRule>> = client.notification.messageRule.find({ space_id: network_space_id, index: 'message-rules' });
const connection: ConnectResendProviderParams = { space_id, id: '6d8f0a2c-4e5b-4d9f-b1e3-5a7c9e1b3d4f', api_key: 're_key', webhook_secret: 'whsec_secret' };
const ruleByKey: Promise<MessageRule> = client.notification.messageRule.getByKey({ space_id, key: 'sign-in-code' });
const receiptResends: Promise<PaginatedResponse<MessageSummary>> = client.notification.message.find({ space_id, index: 'messages', type: 'order_created_copy_email', order_id: '4a2c7c0d-4389-4aae-b3d7-02ff834a024d' });
const address: CreateEmailAddressParams = { space_id, id: address_id, email: 'orders@example.test', provider_id: connection.id };
const networkAddress: CreateEmailAddressParams = { space_id, id: '0b2d4f6a-8c1e-4a3b-9d5f-7a9c1e3b5d7f', email: 'orders@shops.example.test', provider_id: '8d0f2b4c-6e7a-4c1d-9b3e-5f7a9c1d3e50' };
const sent: Promise<PaginatedResponse<MessageSummary>> = client.notification.message.find({ space_id, index: 'messages', type: 'identity_code_email' });
const ready: Promise<EmailAddressReadiness> = client.notification.emailAddress.getReadiness({ space_id, id: address.id });
void [signIn, reminder, recipients, alert, alertBySms, visitAlert, chatAlert, cartCode, paymentLink, networkCode, tested, previewed, starters, rules, networkRules, connection, ruleByKey, receiptResends, address, networkAddress, sent, ready];
export type MessageRuleContracts = [
  Assert<Equal<Extract<PhoneNotSentReason, { type: 'order_history_limit' }>, { type: 'order_history_limit' }>>,
  Assert<Equal<Extract<PhoneNotSentReason, { type: 'parent_login_not_in_plan' | 'month_limit_exceeded' }>, { type: 'parent_login_not_in_plan' } | { type: 'month_limit_exceeded' }>>,
  Assert<Equal<Extract<PhoneNotSentReason, { type: 'network_login_not_in_plan' | 'parent_login_not_in_quota' }>, never>>,
  Assert<Equal<Extract<PhoneNotSentReason, { type: 'render_failed' | 'recipient_unavailable' | 'message_budget_reached' }>, { type: 'render_failed' } | { type: 'recipient_unavailable' } | { type: 'message_budget_reached' }>>,
  Assert<Equal<Extract<MessageRuleRefusalCode, 'MESSAGE_RULE.MISSING' | 'MESSAGE_RULE.REMINDER_MISSING'>, 'MESSAGE_RULE.MISSING' | 'MESSAGE_RULE.REMINDER_MISSING'>>,
  Assert<Equal<Extract<MessageRuleRefusalCode, 'MESSAGE_RULE.STILL_HELD' | 'MESSAGE_RULE.SPACE_CLOSING'>, never>>,
  Assert<Equal<keyof MessageRule, 'id' | 'space_id' | 'key' | 'type' | 'status' | 'created_at' | 'updated_at'>>,
  Assert<Equal<MessageRule['type']['type'], MessageRuleTypeName>>,
  Assert<Equal<MessageRuleType['type'], MessageRuleTypeName>>,
  Assert<Equal<MessageRuleStatus, { type: 'active'; since: EpochMilliseconds } | { type: 'paused' }>>,
  Assert<Equal<MessageRuleSwitch, 'active' | 'paused'>>,
  Assert<Equal<CreateSpaceMessageRuleParams['type'], MessageRuleType>>,
  Assert<Equal<UpdateSpaceMessageRuleParams['type'], MessageRuleType>>,
  Assert<Equal<keyof UpdateSpaceMessageRuleParams, 'space_id' | 'id' | 'expected_updated_at' | 'key' | 'type' | 'status'>>,
  Assert<Equal<Extract<MessageRuleType['type'], NetworkRuleName>, never>>,
  Assert<Equal<keyof MessageRuleEmail, 'sender_provider_id' | 'from_name' | 'reply_to_provider_id' | 'default_language' | 'content'>>,
  Assert<Equal<MessageRuleEmail['content'], Record<string, EmailContent>>>,
  Assert<Equal<Extract<MessageRuleType, { type: 'identity_code_email' }>, { type: 'identity_code_email'; email: MessageRuleEmail }>>,
  Assert<Equal<Extract<MessageRuleType, { type: 'identity_code_phone' }>, { type: 'identity_code_phone'; phone: { default_language: string; content: Record<string, PhoneContent> } }>>,
  Assert<Equal<PhoneContent, { channels: PhoneChannel[] }>>,
  Assert<Equal<PhoneChannel, { type: 'viber'; name: string; values: Record<string, string> } | { type: 'whats_app'; name: string; values: Record<string, string> } | { type: 'sms'; text: string }>>,
  Assert<Equal<AlertEmailRecipient, { type: 'access'; access_id: string; language: string } | { type: 'email'; email: string; language: string }>>,
  Assert<Equal<AlertPhoneRecipient, { access_id: string; language: string }>>,
  Assert<Equal<BookingAlertEmailRecipient, AlertEmailRecipient | { type: 'assigned_identity' }>>,
  Assert<Equal<BookingAlertPhoneRecipient, { type: 'access'; access_id: string; language: string } | { type: 'assigned_identity' }>>,
  Assert<Equal<BookingAlertPushRecipient, { type: 'access'; access_id: string } | { type: 'assigned_identity' }>>,
  Assert<Equal<EmailContent['preheader'], OptionalText>>,
  Assert<Equal<SmsContent, { text: string }>>,
  Assert<Equal<MessageRuleSms, { default_language: string; content: Record<string, SmsContent> }>>,
  Assert<Equal<Extract<MessageRuleType, { sms: MessageRuleSms }>['type'], 'identity_pin_locked_phone' | 'space_identity_access_invite_phone' | 'identity_access_invite_phone' | 'identity_access_changed_phone' | 'company_identity_access_invite_phone' | 'order_confirmed_alert_phone' | 'order_booking_line_confirmed_alert_phone' | 'order_booking_line_moved_alert_phone' | 'order_booking_line_cancelled_alert_phone'>>,
  Assert<Equal<Extract<MessageRuleType, { type: 'order_payment_link_phone' }>, { type: 'order_payment_link_phone'; phone: MessageRulePhone }>>,
  Assert<Equal<Extract<MessageRuleType, { type: 'conversation_message_alert_push' }>, { type: 'conversation_message_alert_push'; access_ids: string[]; push: MessageRulePush }>>,
  Assert<Equal<Extract<MessageRuleType, { type: 'order_booking_line_cancelled_alert_push' }>['recipients'], BookingAlertPushRecipient[]>>,
  Assert<Equal<Extract<MessageRuleType, { type: 'record_updated_email' | 'record_field_updated_email' | 'record_created_email' }>['email_field_id'], string>>,
  Assert<Equal<Extract<MessageRuleTypeName, `payment_${string}`>, 'payment_refund_needs_allocation_alert_email' | 'payment_refund_returned_alert_email' | 'payment_dispute_lost_alert_email'>>,
  Assert<Equal<Extract<MessageRuleTypeName, `order_booking_item_${string}` | `fiscal_refund_${string}` | `fiscal_dispute_${string}`>, never>>,
  Assert<Equal<Extract<WebhookEventName, `order_product_${string}` | `order_booking_${string}`>, 'order_product_line.created' | 'order_product_line.updated' | 'order_product_line.confirmed' | 'order_product_line.cancelled' | 'order_booking_line.created' | 'order_booking_line.updated' | 'order_booking_line.confirmed' | 'order_booking_line.attended' | 'order_booking_line.no_show' | 'order_booking_line.cancelled' | 'order_booking_line.reminder'>>,
  Assert<Equal<PushNotSentReason['type'], 'no_text' | 'push_stopped' | 'sender_unavailable' | 'space_closing' | 'space_unavailable' | 'target_gone' | 'send_before_passed' | 'provider_rejected'>>,
  Assert<Equal<InstagramNotSentReason['type'], 'sender_unavailable' | 'space_closing' | 'space_unavailable' | 'send_before_passed' | 'provider_rejected'>>,
  Assert<Equal<Extract<PhoneNotSentReason, { type: 'suppressed' | 'expired' }>, never>>,
  Assert<Equal<Extract<PhoneNotSentReason, { type: 'recipient_suppressed' | 'send_before_passed' | 'space_closing' }>['type'], 'recipient_suppressed' | 'send_before_passed' | 'space_closing'>>,
  Assert<Equal<PushNoticeType, { type: 'order_booking_line_confirmed'; order_id: string } | { type: 'order_booking_line_moved'; order_id: string } | { type: 'order_booking_line_cancelled'; order_id: string } | { type: 'order_booking_line_reminder'; order_id: string } | { type: 'subscription_action_required'; grant_id: string } | { type: 'conversation_message'; conversation_id: string }>>,
  Assert<Equal<Extract<MessageType, { type: 'push' }>['notice'], PushNoticeType>>,
  Assert<Equal<Extract<MessageRuleType, { type: 'order_confirmed_alert_email' }>, { type: 'order_confirmed_alert_email'; recipients: AlertEmailRecipient[]; email: MessageRuleEmail }>>,
  Assert<Equal<Extract<MessageRuleType, { type: 'order_booking_line_reminder_phone' }>, { type: 'order_booking_line_reminder_phone'; before: Duration; services: MessageServices; phone: { default_language: string; content: Record<string, PhoneContent> } }>>,
  Assert<Equal<Extract<MessageRuleType, { type: 'cart_confirmation_requested_email' }>, { type: 'cart_confirmation_requested_email'; email: CartConfirmationEmail }>>,
  Assert<Equal<CartConfirmationEmail, { type: 'code'; code: MessageRuleEmail } | { type: 'link'; link: MessageRuleEmail } | { type: 'both'; code: MessageRuleEmail; link: MessageRuleEmail }>>,
  Assert<Equal<Extract<MessageRuleType, { type: 'cart_confirmation_requested_phone' }>, { type: 'cart_confirmation_requested_phone'; phone: CartConfirmationPhone }>>,
  Assert<Equal<CartConfirmationPhone, { type: 'code'; code: MessageRulePhone } | { type: 'link'; link: MessageRulePhone } | { type: 'both'; code: MessageRulePhone; link: MessageRulePhone }>>,
  Assert<Equal<Extract<MessageRuleType, { type: 'offer_reminder_email' }>['after'], Days>>,
  Assert<Equal<Extract<MessageRuleType, { type: 'daily_overview_alert_email' }>['at'], Duration>>,
  Assert<Equal<Extract<MessageRuleType, { type: 'daily_overview_alert_email' }>['timezone'], string>>,
  Assert<Missing<Extract<MessageRuleType, { type: 'record_updated_email' }>, 'watched_field_id'>>,
  Assert<Equal<Extract<MessageRuleType, { type: 'record_field_updated_email' }>['watched_field_id'], string>>,
  Assert<Equal<Extract<MessageRuleType, { type: 'record_shared_email' | 'record_shared_push' | 'record_shared_phone' }>, never>>,
  Assert<Equal<keyof Extract<MessageRuleType, { type: 'webhook' }>, 'type' | 'events' | 'url' | 'headers' | 'secret'>>,
  Assert<Equal<MessageServices, { type: 'all' } | { type: 'ids'; booking_service_ids: string[] }>>,
  Assert<Equal<MessageRuleWording, 'main' | 'code' | 'link'>>,
  Assert<Equal<keyof MessageRuleStarter, 'type' | 'name' | 'wording' | 'allowed_fields' | 'list_fields'>>,
  Assert<Equal<MessageRuleStarter['type'], MessageRuleTypeName>>,
  Assert<Equal<MessageRulePreview['type'], 'email' | 'phone'>>,
  Assert<Equal<Extract<MessageRulePreview, { type: 'phone' }>['channels'][number], { type: 'viber'; text: string } | { type: 'whats_app'; text: string } | { type: 'sms'; text: string }>>,
  Assert<Equal<keyof typeof client.notification, 'messageRule' | 'message' | 'emailAddress'>>,
  Assert<Missing<typeof client.notification, 'template' | 'notification' | 'outgoingWebhook' | 'emailProvider' | 'outgoingEmail' | 'outgoingMessage'>>,
  Assert<Equal<keyof typeof client.notification.messageRule, 'find' | 'findStarters' | 'get' | 'getByKey' | 'create' | 'update' | 'delete' | 'preview' | 'test' | 'sendBookingReminder'>>,
  Assert<Equal<Parameters<typeof client.notification.messageRule.getByKey>[0], GetSpaceMessageRuleByKeyParams>>,
  Assert<Equal<GetSpaceMessageRuleByKeyParams, { space_id: string; key: string }>>,
  Assert<Missing<typeof client.notification.messageRule, 'query'>>,
  Assert<Missing<typeof client.notification.message, 'query'>>,
  Assert<Missing<typeof client, 'network'>>,
  Assert<Missing<typeof client.space, 'webhook'>>,
  Assert<Equal<Extract<MessageType, { type: 'identity_code_phone' }>, { type: 'identity_code_phone'; message_rule_id: string; identity_id: string | null; language: string; tried: OutgoingPhoneTried[]; next: OutgoingPhoneLogin[] }>>,
  Assert<Equal<Extract<MessageType, { type: 'identity_code_email' }>, { type: 'identity_code_email'; message_rule_id: string; sender_provider_id: string }>>,
  Assert<Equal<OutgoingPhoneLogin, { type: 'viber'; provider_id: string; attribution: PhoneAttribution } | { type: 'whats_app'; provider_id: string; attribution: PhoneAttribution } | { type: 'sms'; provider_id: string; attribution: PhoneAttribution }>>,
  Assert<Equal<PhoneAttribution, { type: 'own' } | { type: 'parent'; space_id: string }>>,
  Assert<Equal<keyof OutgoingPhoneTried, 'login' | 'code' | 'at'>>,
  Assert<Equal<keyof Provider, 'id' | 'space_id' | 'type' | 'status' | 'created_at' | 'updated_at'>>,
  Assert<Equal<ResendDomainStatus, 'not_started' | 'pending' | 'verified' | 'partially_verified' | 'partially_failed' | 'failed' | 'temporary_failure' | 'unknown'>>,
  Assert<Equal<ResendDomain['status'], ResendDomainStatus>>,
  Assert<Equal<ResendDomain['records'], ResendDnsRecord[]>>,
  Assert<Equal<keyof ResendDnsRecord, 'record' | 'status' | 'type' | 'name' | 'value' | 'priority'>>,
  Assert<Equal<ReplaceResendKeyParams, { space_id: string; id: string; expected_updated_at: EpochMilliseconds; api_key: string; webhook_secret: string }>>,
  Assert<Equal<ConnectResendProviderParams, { space_id: string; id: string; api_key: string; webhook_secret: string }>>,
  Assert<Missing<typeof client.space.provider, 'checkResendSetup'>>,
  Assert<Equal<Extract<EmailReadinessReason, `webhook_${string}`>, never>>,
  Assert<Equal<Awaited<ReturnType<typeof client.space.provider.find>>, PaginatedResponse<Provider>>>,
  Assert<Equal<keyof EmailAddress, 'id' | 'space_id' | 'provider_id' | 'email' | 'delegated' | 'status' | 'updated_at'>>,
  Assert<Equal<EmailAddress['status'], ProviderStatus>>,
  Assert<Equal<Parameters<typeof client.notification.emailAddress.delete>[0], { space_id: string; id: string; expected_updated_at: EpochMilliseconds }>>,
  Assert<Equal<EmailAddress['provider_id'], string>>,
  Assert<Equal<CreateEmailAddressParams['provider_id'], string>>,
  Assert<Equal<EmailCapabilityReadiness, { type: 'ready' } | { type: 'unavailable'; reason: EmailReadinessReason } | { type: 'check_failed'; reason: EmailReadinessReason }>>,
  Assert<Equal<Awaited<ReturnType<typeof client.notification.message.get>>, Message>>,
  Assert<Equal<Message['preview'], EmailPreview | null>>,
  Assert<Equal<MessageSummary['preview'], EmailPreviewSummary | null>>,
  Assert<Missing<EmailPreviewSummary, 'html' | 'text'>>,
  Assert<Equal<Message['to'], string | null>>,
];
