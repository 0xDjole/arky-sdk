import type { Acting, OptionalText } from "./common";
import type { ProviderStatus } from "./spaceProvider";
import type { Days, Duration, EpochMilliseconds } from "./time";
import type { WebhookEvent } from "./webhook";

export type MessageType =
  | { type: "identity_code_email"; message_rule_id: string; sender_provider_id: string }
  | { type: "identity_code_phone"; message_rule_id: string; identity_id: string | null; language: string; tried: OutgoingPhoneTried[]; next: OutgoingPhoneLogin[] }
  | { type: "identity_pin_locked_phone"; message_rule_id: string; identity_id: string | null; language: string; tried: OutgoingPhoneTried[]; next: OutgoingPhoneLogin[] }
  | { type: "space_identity_access_invite_phone"; message_rule_id: string; identity_id: string | null; language: string; tried: OutgoingPhoneTried[]; next: OutgoingPhoneLogin[] }
  | { type: "company_identity_access_invite_phone"; message_rule_id: string; identity_id: string | null; language: string; tried: OutgoingPhoneTried[]; next: OutgoingPhoneLogin[] }
  | { type: "space_identity_access_invite_email"; message_rule_id: string; sender_provider_id: string }
  | { type: "identity_pin_locked_email"; message_rule_id: string; sender_provider_id: string }
  | { type: "event_email"; message_rule_id: string; sender_provider_id: string; event_id: string }
  | { type: "event_phone"; message_rule_id: string; event_id: string; identity_id: string | null; language: string; tried: OutgoingPhoneTried[]; next: OutgoingPhoneLogin[] }
  | { type: "order_booking_line_reminder_email"; message_rule_id: string; sender_provider_id: string; order_id: string; order_line_id: string; starts_at: EpochMilliseconds }
  | { type: "order_booking_line_reminder_phone"; message_rule_id: string; order_id: string; order_line_id: string; starts_at: EpochMilliseconds; identity_id: string | null; language: string; tried: OutgoingPhoneTried[]; next: OutgoingPhoneLogin[] }
  | { type: "order_booking_line_recall_email"; message_rule_id: string; sender_provider_id: string; order_id: string; order_line_id: string; starts_at: EpochMilliseconds }
  | { type: "order_booking_line_recall_phone"; message_rule_id: string; order_id: string; order_line_id: string; starts_at: EpochMilliseconds; identity_id: string | null; language: string; tried: OutgoingPhoneTried[]; next: OutgoingPhoneLogin[] }
  | { type: "order_booking_line_after_visit_email"; message_rule_id: string; sender_provider_id: string; order_id: string; order_line_id: string; starts_at: EpochMilliseconds }
  | { type: "order_booking_line_after_visit_phone"; message_rule_id: string; order_id: string; order_line_id: string; starts_at: EpochMilliseconds; identity_id: string | null; language: string; tried: OutgoingPhoneTried[]; next: OutgoingPhoneLogin[] }
  | { type: "order_created_copy_email"; message_rule_id: string; sender_provider_id: string; order_id: string }
  | { type: "order_payment_link_phone"; message_rule_id: string; order_id: string; identity_id: string | null; language: string; tried: OutgoingPhoneTried[]; next: OutgoingPhoneLogin[] }
  | { type: "conversation_message_email"; message_rule_id: string; sender_provider_id: string }
  | { type: "conversation_message_phone"; identity_id: string | null; language: string; tried: OutgoingPhoneTried[]; next: OutgoingPhoneLogin[] }
  | { type: "conversation_message_instagram"; identity_id: string; provider_id: string }
  | { type: "broadcast_email"; broadcast_id: string; sender_provider_id: string }
  | { type: "broadcast_phone"; broadcast_id: string; identity_id: string | null; language: string; tried: OutgoingPhoneTried[]; next: OutgoingPhoneLogin[] }
  | { type: "broadcast_test_email"; broadcast_id: string; sender_provider_id: string }
  | { type: "message_rule_test_email"; message_rule_id: string; sender_provider_id: string }
  | { type: "webhook"; message_rule_id: string; event_id: string; event_type: string }
  | { type: "push"; message_rule_id: string; event_id: string; identity_id: string; acting: Acting; session_id: string; provider_id: string; notice: PushNoticeType; language: string }
  | { type: "order_booking_line_reminder_push"; message_rule_id: string; order_id: string; order_line_id: string; starts_at: EpochMilliseconds; identity_id: string; acting: Acting; session_id: string; provider_id: string; notice: PushNoticeType; language: string };

export type MessageTypeName = MessageType["type"];

export interface OutgoingEmailRecovery {
  retry_until: EpochMilliseconds;
  acceptance_uncertain: boolean;
}

export type PhoneAttribution = { type: "own" } | { type: "parent"; space_id: string };

export type OutgoingPhoneLogin =
  | { type: "viber"; provider_id: string; attribution: PhoneAttribution }
  | { type: "whats_app"; provider_id: string; attribution: PhoneAttribution }
  | { type: "sms"; provider_id: string; attribution: PhoneAttribution };

export interface OutgoingPhoneTried {
  login: OutgoingPhoneLogin;
  code: string;
  at: EpochMilliseconds;
}

export type PhoneDelivery =
  | { type: "pending" }
  | { type: "delivered"; at: EpochMilliseconds }
  | { type: "failed"; code: string; at: EpochMilliseconds };

export type PhoneNotSentReason =
  | { type: "recipient_suppressed" }
  | { type: "no_text" }
  | { type: "render_failed" }
  | { type: "sender_unavailable" }
  | { type: "space_closing" }
  | { type: "space_unavailable" }
  | { type: "send_before_passed" }
  | { type: "order_history_limit" }
  | { type: "parent_login_not_in_plan" }
  | { type: "month_limit_exceeded" }
  | { type: "recipient_unavailable" }
  | { type: "message_budget_reached" }
  | { type: "provider_rejected"; code: string };

export type InstagramNotSentReason =
  | { type: "sender_unavailable" }
  | { type: "space_closing" }
  | { type: "space_unavailable" }
  | { type: "send_before_passed" }
  | { type: "provider_rejected"; code: string };

export type PushNotSentReason =
  | { type: "no_text" }
  | { type: "push_stopped" }
  | { type: "sender_unavailable" }
  | { type: "space_closing" }
  | { type: "space_unavailable" }
  | { type: "target_gone" }
  | { type: "send_before_passed" }
  | { type: "provider_rejected"; code: string };

export type PushNoticeType =
  | { type: "order_booking_line_confirmed"; order_id: string }
  | { type: "order_booking_line_moved"; order_id: string }
  | { type: "order_booking_line_cancelled"; order_id: string }
  | { type: "order_booking_line_reminder"; order_id: string }
  | { type: "subscription_action_required"; grant_id: string }
  | { type: "conversation_message"; conversation_id: string };

export type WebhookUnacknowledgedReason =
  | { type: "webhook_unavailable" }
  | { type: "space_closing" }
  | { type: "space_unavailable" }
  | { type: "refused"; message: string }
  | { type: "no_acknowledgement"; last_reason: string };

export type MessageStatus =
  | { type: "waiting" }
  | { type: "sending"; attempt: number; deadline_at: EpochMilliseconds; recovery: OutgoingEmailRecovery }
  | { type: "retrying"; attempt: number; next_at: EpochMilliseconds; reason: string; recovery: OutgoingEmailRecovery }
  | { type: "sent"; provider_email_id: string; at: EpochMilliseconds }
  | { type: "not_sent"; reason: string; at: EpochMilliseconds }
  | { type: "unknown"; at: EpochMilliseconds }
  | { type: "phone_waiting"; login: OutgoingPhoneLogin }
  | { type: "phone_sending"; login: OutgoingPhoneLogin; deadline_at: EpochMilliseconds }
  | { type: "phone_accepted"; login: OutgoingPhoneLogin; provider_message_id: string; at: EpochMilliseconds; delivery: PhoneDelivery }
  | { type: "phone_not_sent"; reason: PhoneNotSentReason; at: EpochMilliseconds }
  | { type: "phone_unknown"; login: OutgoingPhoneLogin; at: EpochMilliseconds }
  | { type: "webhook_waiting" }
  | { type: "webhook_sending"; attempt: number; deadline_at: EpochMilliseconds }
  | { type: "webhook_retrying"; attempt: number; next_at: EpochMilliseconds; reason: string }
  | { type: "webhook_acknowledged"; at: EpochMilliseconds }
  | { type: "webhook_unacknowledged"; reason: WebhookUnacknowledgedReason; at: EpochMilliseconds }
  | { type: "push_waiting"; attempt: number; next_at: EpochMilliseconds }
  | { type: "push_sending"; attempt: number; deadline_at: EpochMilliseconds }
  | { type: "push_sent"; provider_message_id: string; at: EpochMilliseconds }
  | { type: "push_not_sent"; reason: PushNotSentReason; at: EpochMilliseconds }
  | { type: "push_unknown"; at: EpochMilliseconds }
  | { type: "instagram_waiting"; provider_id: string }
  | { type: "instagram_sending"; provider_id: string; deadline_at: EpochMilliseconds }
  | { type: "instagram_sent"; provider_id: string; provider_message_id: string; at: EpochMilliseconds }
  | { type: "instagram_not_sent"; reason: InstagramNotSentReason; at: EpochMilliseconds }
  | { type: "instagram_unknown"; provider_id: string; at: EpochMilliseconds };

export type EmailFailureType = "hard_bounce" | "soft_bounce" | "rejected" | "other";

export interface EmailFailure {
  type: EmailFailureType;
  reason: string;
}

export type EmailDeliveryReport =
  | { type: "delivered"; at: EpochMilliseconds }
  | { type: "delayed"; reason: OptionalText; at: EpochMilliseconds }
  | { type: "bounced"; failure: EmailFailure; at: EpochMilliseconds }
  | { type: "failed"; reason: string; at: EpochMilliseconds }
  | { type: "suppressed"; reason: string; at: EpochMilliseconds };

export type EmailDeliveryState = { type: "pending" } | EmailDeliveryReport;

export type EmailComplaint = { type: "none" } | { type: "complained"; at: EpochMilliseconds };

export type EmailNotSentReason =
  | { type: "sender_unavailable" }
  | { type: "sender_name_too_long" }
  | { type: "recipient_suppressed" }
  | { type: "space_closing" }
  | { type: "space_unavailable" }
  | { type: "send_before_passed" }
  | { type: "retries_exhausted" }
  | { type: "provider_daily_quota_used_up" }
  | { type: "provider_monthly_quota_used_up" }
  | { type: "order_history_limit" }
  | { type: "parent_login_not_in_plan" }
  | { type: "month_limit_exceeded" }
  | { type: "render_failed"; detail: string }
  | { type: "provider_refused"; detail: string }
  | { type: "provider_call_not_started"; detail: string };

export interface EmailPreviewSummary {
  from_email: string;
  from_name: string;
  reply_to_email: string;
  rendered_language: string;
  subject: string;
}

export interface EmailPreview extends EmailPreviewSummary {
  html: string;
  text: string;
}

export interface MessageSummary {
  id: string;
  space_id: string;
  type: MessageType;
  to: string | null;
  delivery_report: EmailDeliveryReport | null;
  complained_at: EpochMilliseconds | null;
  preview: EmailPreviewSummary | null;
  send_before: EpochMilliseconds | null;
  status: MessageStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface Message {
  id: string;
  space_id: string;
  type: MessageType;
  to: string | null;
  delivery_report: EmailDeliveryReport | null;
  complained_at: EpochMilliseconds | null;
  preview: EmailPreview | null;
  send_before: EpochMilliseconds | null;
  status: MessageStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface EmailContent {
  subject: string;
  preheader: OptionalText;
  html: string;
  text: string;
}

export interface MessageRuleEmail {
  sender_provider_id: string;
  from_name: string;
  reply_to_provider_id: string;
  default_language: string;
  content: Record<string, EmailContent>;
}

export type PhoneChannel =
  | { type: "viber"; name: string; values: Record<string, string> }
  | { type: "whats_app"; name: string; values: Record<string, string> }
  | { type: "sms"; text: string };

export interface PhoneContent {
  channels: PhoneChannel[];
}

export interface PushContent {
  title: string;
  body: string;
}

export type BookingAlertPushRecipient = { type: "access"; access_id: string } | { type: "assigned_identity" };

export type AlertEmailRecipient =
  | { type: "access"; access_id: string; language: string }
  | { type: "email"; email: string; language: string };

export interface AlertPhoneRecipient {
  access_id: string;
  language: string;
}

export type BookingAlertEmailRecipient = AlertEmailRecipient | { type: "assigned_identity" };

export type BookingAlertPhoneRecipient =
  | { type: "access"; access_id: string; language: string }
  | { type: "assigned_identity" };

export type MessageServices = { type: "all" } | { type: "ids"; booking_service_ids: string[] };

export type WebhookCollections = { type: "all" } | { type: "ids"; collection_ids: string[] };

export type WebhookKeys = { type: "all" } | { type: "keys"; keys: string[] };

export interface MessageRulePhone {
  default_language: string;
  content: Record<string, PhoneContent>;
}

export interface SmsContent {
  text: string;
}

export interface MessageRuleSms {
  default_language: string;
  content: Record<string, SmsContent>;
}

export type CartConfirmationEmail =
  | { type: "code"; code: MessageRuleEmail }
  | { type: "link"; link: MessageRuleEmail }
  | { type: "both"; code: MessageRuleEmail; link: MessageRuleEmail };

export type CartConfirmationPhone =
  | { type: "code"; code: MessageRulePhone }
  | { type: "link"; link: MessageRulePhone }
  | { type: "both"; code: MessageRulePhone; link: MessageRulePhone };

export interface MessageRulePush {
  app_keys: string[];
  default_language: string;
  content: Record<string, PushContent>;
}

export type MessageRuleType =
  | { type: "identity_code_email"; email: MessageRuleEmail }
  | { type: "identity_code_phone"; phone: MessageRulePhone }
  | { type: "identity_channel_changed_email"; email: MessageRuleEmail }
  | { type: "identity_channel_changed_phone"; phone: MessageRulePhone }
  | { type: "identity_pin_locked_email"; email: MessageRuleEmail }
  | { type: "identity_pin_locked_phone"; sms: MessageRuleSms }
  | { type: "space_identity_access_invite_email"; email: MessageRuleEmail }
  | { type: "space_identity_access_invite_phone"; sms: MessageRuleSms }
  | { type: "identity_access_invite_email"; email: MessageRuleEmail }
  | { type: "identity_access_invite_phone"; sms: MessageRuleSms }
  | { type: "identity_access_changed_email"; email: MessageRuleEmail }
  | { type: "identity_access_changed_phone"; sms: MessageRuleSms }
  | { type: "company_identity_access_invite_email"; email: MessageRuleEmail }
  | { type: "company_identity_access_invite_phone"; sms: MessageRuleSms }
  | { type: "company_identity_access_notice_email"; email: MessageRuleEmail }
  | { type: "offer_sent_email"; email: MessageRuleEmail }
  | { type: "offer_revised_email"; email: MessageRuleEmail }
  | { type: "offer_reminder_email"; after: Days; email: MessageRuleEmail }
  | { type: "order_created_email"; email: MessageRuleEmail }
  | { type: "cart_confirmation_requested_email"; email: CartConfirmationEmail }
  | { type: "cart_confirmation_requested_phone"; phone: CartConfirmationPhone }
  | { type: "order_first_confirmed_email"; email: MessageRuleEmail }
  | { type: "order_confirmed_alert_email"; recipients: AlertEmailRecipient[]; email: MessageRuleEmail }
  | { type: "order_confirmed_alert_phone"; recipients: AlertPhoneRecipient[]; sms: MessageRuleSms }
  | { type: "order_cancelled_email"; email: MessageRuleEmail }
  | { type: "order_payment_link_phone"; phone: MessageRulePhone }
  | { type: "order_booking_line_confirmed_email"; email: MessageRuleEmail }
  | { type: "order_booking_line_confirmed_phone"; phone: MessageRulePhone }
  | { type: "order_booking_line_confirmed_push"; push: MessageRulePush }
  | { type: "order_booking_line_confirmed_alert_email"; recipients: BookingAlertEmailRecipient[]; email: MessageRuleEmail }
  | { type: "order_booking_line_confirmed_alert_phone"; recipients: BookingAlertPhoneRecipient[]; sms: MessageRuleSms }
  | { type: "order_booking_line_confirmed_alert_push"; recipients: BookingAlertPushRecipient[]; push: MessageRulePush }
  | { type: "order_booking_line_moved_alert_email"; recipients: BookingAlertEmailRecipient[]; email: MessageRuleEmail }
  | { type: "order_booking_line_moved_alert_phone"; recipients: BookingAlertPhoneRecipient[]; sms: MessageRuleSms }
  | { type: "order_booking_line_moved_alert_push"; recipients: BookingAlertPushRecipient[]; push: MessageRulePush }
  | { type: "order_booking_line_reminder_email"; before: Duration; services: MessageServices; email: MessageRuleEmail }
  | { type: "order_booking_line_reminder_phone"; before: Duration; services: MessageServices; phone: MessageRulePhone }
  | { type: "order_booking_line_reminder_push"; before: Duration; services: MessageServices; push: MessageRulePush }
  | { type: "order_booking_line_after_visit_email"; after: Duration; services: MessageServices; email: MessageRuleEmail }
  | { type: "order_booking_line_after_visit_phone"; after: Duration; services: MessageServices; phone: MessageRulePhone }
  | { type: "order_booking_line_recall_email"; after_visit: Days; services: MessageServices; email: MessageRuleEmail }
  | { type: "order_booking_line_recall_phone"; after_visit: Days; services: MessageServices; phone: MessageRulePhone }
  | { type: "order_booking_line_cancelled_email"; email: MessageRuleEmail }
  | { type: "order_booking_line_cancelled_phone"; phone: MessageRulePhone }
  | { type: "order_booking_line_cancelled_push"; push: MessageRulePush }
  | { type: "order_booking_line_cancelled_alert_email"; recipients: BookingAlertEmailRecipient[]; email: MessageRuleEmail }
  | { type: "order_booking_line_cancelled_alert_phone"; recipients: BookingAlertPhoneRecipient[]; sms: MessageRuleSms }
  | { type: "order_booking_line_cancelled_alert_push"; recipients: BookingAlertPushRecipient[]; push: MessageRulePush }
  | { type: "fulfillment_ready_email"; email: MessageRuleEmail }
  | { type: "fulfillment_dispatched_email"; email: MessageRuleEmail }
  | { type: "fulfillment_delivered_email"; email: MessageRuleEmail }
  | { type: "refund_succeeded_email"; email: MessageRuleEmail }
  | { type: "return_requested_email"; email: MessageRuleEmail }
  | { type: "return_requested_alert_email"; recipients: AlertEmailRecipient[]; email: MessageRuleEmail }
  | { type: "return_approved_email"; email: MessageRuleEmail }
  | { type: "return_declined_email"; email: MessageRuleEmail }
  | { type: "payment_refund_needs_allocation_alert_email"; recipients: AlertEmailRecipient[]; email: MessageRuleEmail }
  | { type: "payment_refund_returned_alert_email"; recipients: AlertEmailRecipient[]; email: MessageRuleEmail }
  | { type: "payment_dispute_lost_alert_email"; recipients: AlertEmailRecipient[]; email: MessageRuleEmail }
  | { type: "invoice_counter_held_alert_email"; recipients: AlertEmailRecipient[]; email: MessageRuleEmail }
  | { type: "invoice_outside_number_waiting_alert_email"; recipients: AlertEmailRecipient[]; email: MessageRuleEmail }
  | { type: "invoice_issue_blocked_alert_email"; recipients: AlertEmailRecipient[]; email: MessageRuleEmail }
  | { type: "fiscal_receipt_refused_alert_email"; recipients: AlertEmailRecipient[]; email: MessageRuleEmail }
  | { type: "fiscal_receipt_unknown_alert_email"; recipients: AlertEmailRecipient[]; email: MessageRuleEmail }
  | { type: "fiscal_receipt_deadline_alert_email"; recipients: AlertEmailRecipient[]; email: MessageRuleEmail }
  | { type: "fiscal_advance_open_alert_email"; recipients: AlertEmailRecipient[]; email: MessageRuleEmail }
  | { type: "fiscal_credit_after_receipt_alert_email"; recipients: AlertEmailRecipient[]; email: MessageRuleEmail }
  | { type: "fiscal_device_not_ready_alert_email"; recipients: AlertEmailRecipient[]; email: MessageRuleEmail }
  | { type: "fiscal_certificate_expiring_alert_email"; recipients: AlertEmailRecipient[]; email: MessageRuleEmail }
  | { type: "subscription_renewal_upcoming_email"; email: MessageRuleEmail }
  | { type: "subscription_payment_failed_email"; email: MessageRuleEmail }
  | { type: "subscription_cancellation_accepted_email"; email: MessageRuleEmail }
  | { type: "subscription_action_required_email"; email: MessageRuleEmail }
  | { type: "subscription_action_required_phone"; phone: MessageRulePhone }
  | { type: "subscription_action_required_push"; push: MessageRulePush }
  | { type: "conversation_message_email"; email: MessageRuleEmail }
  | { type: "conversation_message_notice_email"; email: MessageRuleEmail }
  | { type: "conversation_message_notice_phone"; phone: MessageRulePhone }
  | { type: "conversation_message_notice_push"; push: MessageRulePush }
  | { type: "conversation_message_alert_email"; recipients: AlertEmailRecipient[]; email: MessageRuleEmail }
  | { type: "conversation_message_alert_push"; access_ids: string[]; push: MessageRulePush }
  | { type: "record_created_email"; collection_id: string; email_field_id: string; email: MessageRuleEmail }
  | { type: "record_created_alert_email"; collection_id: string; recipients: AlertEmailRecipient[]; email: MessageRuleEmail }
  | { type: "record_updated_email"; collection_id: string; email_field_id: string; email: MessageRuleEmail }
  | { type: "record_field_updated_email"; collection_id: string; watched_field_id: string; email_field_id: string; email: MessageRuleEmail }
  | { type: "daily_overview_alert_email"; timezone: string; at: Duration; recipients: AlertEmailRecipient[]; email: MessageRuleEmail }
  | { type: "webhook"; events: WebhookEvent[]; url: string; headers: Record<string, string>; secret: string };

export type MessageRuleTypeName = MessageRuleType["type"];

export type MessageRuleStatus = { type: "active"; since: EpochMilliseconds } | { type: "paused" };

export type MessageRuleSwitch = "active" | "paused";

export type MessageRuleWording = "main" | "code" | "link";

export interface MessageRule {
  id: string;
  space_id: string;
  key: string;
  type:
    | Exclude<MessageRuleType, { type: "webhook" }>
    | {
        type: "webhook";
        events: WebhookEvent[];
        encrypted_url: string;
        encrypted_headers: Record<string, string>;
        encrypted_secret: string;
      };
  status: MessageRuleStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type MessageRuleStarterWording =
  | { type: "email"; content: EmailContent }
  | { type: "code_and_link_email"; code: EmailContent; link: EmailContent }
  | { type: "phone"; content: PhoneContent }
  | { type: "code_and_link_phone"; code: PhoneContent; link: PhoneContent }
  | { type: "sms"; content: SmsContent }
  | { type: "push"; content: PushContent }
  | { type: "none" };

export interface MessageRuleStarter {
  type: MessageRuleTypeName;
  name: string;
  wording: MessageRuleStarterWording;
  allowed_fields: string[];
  list_fields: string[];
}

export type MessageRulePhonePreviewChannel =
  | { type: "viber"; text: string }
  | { type: "whats_app"; text: string }
  | { type: "sms"; text: string };

export type MessageRulePreview =
  | { type: "email"; language: string; subject: string; html: string; text: string }
  | { type: "phone"; language: string; channels: MessageRulePhonePreviewChannel[] };

export type MessageRuleRefusalCode =
  | "MESSAGE_RULE.ALERT_RECIPIENT_COUNT"
  | "MESSAGE_RULE.ALERT_RECIPIENT_DUPLICATE"
  | "MESSAGE_RULE.ALERT_RECIPIENT_SPACE_ADDRESS"
  | "MESSAGE_RULE.COLLECTION_FIELD_IN_USE"
  | "MESSAGE_RULE.COLLECTION_FIELD_INVALID"
  | "MESSAGE_RULE.COUNT_LIMIT"
  | "MESSAGE_RULE.DATE_PATTERN"
  | "MESSAGE_RULE.KEY_TAKEN"
  | "MESSAGE_RULE.LANGUAGE_LIMIT"
  | "MESSAGE_RULE.LANGUAGE_MISSING"
  | "MESSAGE_RULE.LIMIT"
  | "MESSAGE_RULE.MEDIA_NOT_IN_SPACE"
  | "MESSAGE_RULE.MISSING"
  | "MESSAGE_RULE.NOT_ACTIVE"
  | "MESSAGE_RULE.ORDER_CREATED_MISSING"
  | "MESSAGE_RULE.PAYMENT_LINK_MISSING"
  | "MESSAGE_RULE.PHONE_CHANNELS_NONE"
  | "MESSAGE_RULE.REMINDER_MISSING"
  | "MESSAGE_RULE.TYPE_CHANGED"
  | "MESSAGE_RULE.TYPE_TAKEN"
  | "MESSAGE_RULE.WEBHOOK_LIMIT"
  | "MESSAGE_RULE.WORDING_UNAVAILABLE"
  | "MESSAGE_RULE.WRONG_SUPPORT_OPERATION"
  | "MESSAGE_RULE.WRONG_TYPE";

export type ReminderSkipReason = "no_contact" | "suppressed" | "not_set_up" | "expired";

export type ReminderResult =
  | { type: "sent"; outgoing_message_ids: string[] }
  | { type: "skipped"; reason: ReminderSkipReason };

export interface SendBookingReminderParams {
  space_id: string;
  order_id: string;
  order_booking_item_id: string;
  message_rule_id: string;
}

export interface EmailAddress {
  id: string;
  space_id: string;
  provider_id: string;
  email: string;
  delegated: boolean;
  status: ProviderStatus;
  updated_at: EpochMilliseconds;
}

export interface ParentEmailDomain {
  provider_id: string;
  domain: string;
}

export type EmailReadinessReason =
  | "domain_absent"
  | "sending_disabled"
  | "sending_unverified"
  | "receiving_disabled"
  | "receiving_unverified"
  | "provider_refused"
  | "daily_quota_used_up"
  | "monthly_quota_used_up"
  | "rate_limited"
  | "no_answer"
  | "request_not_built";

export type EmailCapabilityReadiness =
  | { type: "ready" }
  | { type: "unavailable"; reason: EmailReadinessReason }
  | { type: "check_failed"; reason: EmailReadinessReason };

export interface EmailAddressReadiness {
  sending: EmailCapabilityReadiness;
  receiving: EmailCapabilityReadiness;
}

interface FindMessagesFilters {
  space_id: string;
  to?: string;
  message_rule_id?: string;
  broadcast_id?: string;
  limit?: number;
  cursor?: string | null;
}

export type FindMessagesParams =
  | (FindMessagesFilters & { type?: MessageTypeName; order_id?: never })
  | (FindMessagesFilters & { type: "order_created_copy_email"; order_id: string });

export type MessageFindParams =
  | (FindMessagesFilters & { index: string; type?: MessageTypeName; order_id?: never })
  | (FindMessagesFilters & { index: string; type: "order_created_copy_email"; order_id: string });

export interface GetMessageParams {
  space_id: string;
  id: string;
}

export interface FindSpaceMessageRulesParams {
  space_id: string;
  type?: MessageRuleTypeName;
  limit?: number;
  cursor?: string | null;
}

export interface MessageRuleFindParams extends FindSpaceMessageRulesParams {
  index: string;
}

export interface FindSpaceMessageRuleStartersParams {
  space_id: string;
}

export interface GetSpaceMessageRuleParams {
  space_id: string;
  id: string;
}

export interface GetSpaceMessageRuleByKeyParams {
  space_id: string;
  key: string;
}

export interface CreateSpaceMessageRuleParams {
  space_id: string;
  id: string;
  key: string;
  type: MessageRuleType;
  status: MessageRuleSwitch;
}

export interface UpdateSpaceMessageRuleParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key: string;
  type: MessageRuleType;
  status: MessageRuleSwitch;
}

export interface DeleteSpaceMessageRuleParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface PreviewSpaceMessageRuleParams {
  space_id: string;
  id: string;
  language: string;
  wording: MessageRuleWording;
}

export interface TestSpaceMessageRuleParams {
  space_id: string;
  message_rule_id: string;
  id: string;
  language: string;
  wording: MessageRuleWording;
}

export interface FindEmailAddressesParams {
  space_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface GetEmailAddressParams {
  space_id: string;
  id: string;
}

export interface CreateEmailAddressParams {
  space_id: string;
  id: string;
  email: string;
  provider_id: string;
}

export interface DeleteEmailAddressParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface GetEmailAddressReadinessParams {
  space_id: string;
  id: string;
}

export interface FindEmailAddressParentDomainsParams {
  space_id: string;
}
