import type { Days, Duration, EpochMilliseconds } from "./time";
import type { ProviderLogin } from "./common";
import type { IncomingWebhookResolution, IncomingWebhookStatusName } from "./payment";

export type OutgoingMessageTypeName =
  | "network_sign_in_email"
  | "user_sign_in_email"
  | "user_invite_email"
  | "tenant_admin_sign_in_email"
  | "tenant_admin_invite_email"
  | "event_email"
  | "event_sms"
  | "form_received_email"
  | "form_stage_changed_email"
  | "form_submission_alert_email"
  | "booking_reminder_email"
  | "booking_reminder_sms"
  | "booking_recall_email"
  | "booking_recall_sms"
  | "after_visit_email"
  | "after_visit_sms"
  | "receipt_resend_email"
  | "broadcast_email"
  | "broadcast_sms"
  | "template_test_email"
  | "support_reply_email"
  | "support_reply_sms"
  | "user_sign_in_sms"
  | "user_invite_sms";

export type OutgoingMessageType =
  | { type: "network_sign_in_email"; network_id: string; network_provider_id: string }
  | { type: "user_sign_in_email"; notification_id: string; email_address_id: string }
  | { type: "user_invite_email"; notification_id: string; email_address_id: string }
  | { type: "tenant_admin_sign_in_email"; notification_id: string; email_address_id: string }
  | { type: "tenant_admin_invite_email"; notification_id: string; email_address_id: string }
  | { type: "event_email"; notification_id: string; email_address_id: string; event_id: string }
  | {
      type: "event_sms";
      notification_id: string;
      event_id: string;
      tenant_id: string;
      identity_id: string;
      language: string;
    }
  | { type: "form_received_email"; form_id: string; email_address_id: string; event_id: string }
  | { type: "form_stage_changed_email"; form_id: string; email_address_id: string; event_id: string }
  | { type: "form_submission_alert_email"; form_id: string; email_address_id: string; event_id: string }
  | {
      type: "booking_reminder_email";
      notification_id: string;
      email_address_id: string;
      order_id: string;
      order_booking_line_item_id: string;
      starts_at: EpochMilliseconds;
    }
  | {
      type: "booking_reminder_sms";
      notification_id: string;
      order_id: string;
      order_booking_line_item_id: string;
      starts_at: EpochMilliseconds;
      tenant_id: string;
      identity_id: string;
      language: string;
    }
  | {
      type: "booking_recall_email";
      notification_id: string;
      email_address_id: string;
      order_id: string;
      order_booking_line_item_id: string;
    }
  | {
      type: "booking_recall_sms";
      notification_id: string;
      order_id: string;
      order_booking_line_item_id: string;
      tenant_id: string;
      identity_id: string;
      language: string;
    }
  | {
      type: "after_visit_email";
      notification_id: string;
      email_address_id: string;
      order_id: string;
      order_booking_line_item_id: string;
    }
  | {
      type: "after_visit_sms";
      notification_id: string;
      order_id: string;
      order_booking_line_item_id: string;
      tenant_id: string;
      identity_id: string;
      language: string;
    }
  | { type: "receipt_resend_email"; notification_id: string; email_address_id: string; order_id: string }
  | { type: "broadcast_email"; broadcast_id: string; email_address_id: string }
  | { type: "broadcast_sms"; broadcast_id: string; tenant_id: string; identity_id: string; language: string }
  | { type: "template_test_email"; email_address_id: string }
  | { type: "support_reply_email"; email_address_id: string }
  | { type: "support_reply_sms"; tenant_id: string; identity_id: string; language: string }
  | { type: "user_sign_in_sms"; notification_id: string; tenant_id: string; identity_id: string; language: string }
  | { type: "user_invite_sms"; notification_id: string; tenant_id: string; identity_id: string; language: string };

export interface OutgoingEmailRecovery {
  retry_until: EpochMilliseconds;
  acceptance_uncertain: boolean;
}

export type SmsDelivery =
  | { type: "pending" }
  | { type: "delivered"; at: EpochMilliseconds }
  | { type: "failed"; code: string; at: EpochMilliseconds };

export type SmsNotSentReason =
  | { type: "no_consent" }
  | { type: "suppressed" }
  | { type: "no_text" }
  | { type: "template_failed" }
  | { type: "sender_unavailable" }
  | { type: "tenant_unavailable" }
  | { type: "expired" }
  | { type: "order_history_limit" }
  | { type: "network_login_not_in_plan" }
  | { type: "month_limit_exceeded" }
  | { type: "provider_rejected"; code: string };

export type OutgoingMessageStatus =
  | { type: "waiting" }
  | { type: "sending"; attempt: number; until: EpochMilliseconds; recovery: OutgoingEmailRecovery }
  | { type: "retrying"; attempt: number; next_at: EpochMilliseconds; reason: string; recovery: OutgoingEmailRecovery }
  | { type: "sent"; provider_email_id: string; sent_at: EpochMilliseconds }
  | { type: "not_sent"; reason: string; at: EpochMilliseconds }
  | { type: "maybe_sent"; at: EpochMilliseconds }
  | { type: "sms_waiting"; login: ProviderLogin }
  | { type: "sms_sending"; login: ProviderLogin; deadline_at: EpochMilliseconds }
  | { type: "sms_accepted"; login: ProviderLogin; message_sid: string; at: EpochMilliseconds; delivery: SmsDelivery }
  | { type: "sms_not_sent"; reason: SmsNotSentReason; at: EpochMilliseconds }
  | { type: "sms_unknown"; login: ProviderLogin; at: EpochMilliseconds };

export type WebhookUnacknowledgedReason =
  | { type: "webhook_unavailable" }
  | { type: "tenant_closing" }
  | { type: "tenant_unavailable" }
  | { type: "refused"; message: string }
  | { type: "no_acknowledgement"; last_reason: string };

export type OutgoingWebhookStatus =
  | { type: "waiting" }
  | { type: "sending"; attempt: number; until: EpochMilliseconds }
  | { type: "retrying"; attempt: number; next_at: EpochMilliseconds; reason: string }
  | { type: "acknowledged"; at: EpochMilliseconds }
  | { type: "unacknowledged"; reason: WebhookUnacknowledgedReason; at: EpochMilliseconds };

export type EmailFailureType = "hard_bounce" | "soft_bounce" | "rejected" | "other";

export interface EmailFailure {
  type: EmailFailureType;
  reason: string;
}

export type EmailDeliveryReport =
  | { type: "delivered"; at: EpochMilliseconds }
  | { type: "delayed"; reason: string | null; at: EpochMilliseconds }
  | { type: "bounced"; failure: EmailFailure; at: EpochMilliseconds }
  | { type: "failed"; reason: string; at: EpochMilliseconds }
  | { type: "suppressed"; reason: string; at: EpochMilliseconds };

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

export interface OutgoingMessageSummary {
  id: string;
  type: OutgoingMessageType;
  to: string | null;
  delivery_report: EmailDeliveryReport | null;
  complained_at: EpochMilliseconds | null;
  preview: EmailPreviewSummary | null;
  send_before: EpochMilliseconds | null;
  status: OutgoingMessageStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface OutgoingMessage {
  id: string;
  type: OutgoingMessageType;
  to: string | null;
  delivery_report: EmailDeliveryReport | null;
  complained_at: EpochMilliseconds | null;
  preview: EmailPreview | null;
  send_before: EpochMilliseconds | null;
  status: OutgoingMessageStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface OutgoingWebhook {
  id: string;
  tenant_id: string;
  webhook_id: string;
  event_id: string;
  event_type: string;
  status: OutgoingWebhookStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface EmailContent {
  subject: string;
  preheader: string | null;
  html: string;
  text: string;
}

export interface EmailLayoutContent {
  html: string;
  text: string;
}

export interface Email {
  email_template_id: string;
  email_address_id: string;
  from_name: string;
  reply_to_address_id: string;
}

export type AlertRecipient =
  | { type: "tenant_role"; tenant_role_id: string; language: string }
  | { type: "email"; email: string; language: string };

export type EmailTemplateTypeName =
  | "user_sign_in"
  | "user_invite"
  | "tenant_admin_sign_in"
  | "user_email_verification"
  | "login_changed"
  | "order_received"
  | "first_order_placed"
  | "order_dispatched"
  | "order_delivered"
  | "order_ready_for_pickup"
  | "order_cancelled"
  | "order_refunded"
  | "booking_confirmed"
  | "booking_reminder"
  | "booking_cancelled"
  | "booking_recall"
  | "after_visit"
  | "offer_sent"
  | "offer_revised"
  | "offer_reminder"
  | "company_invite"
  | "company_access_notice"
  | "tenant_admin_invite"
  | "return_requested"
  | "return_approved"
  | "return_declined"
  | "renewal_upcoming"
  | "renewal_payment_failed"
  | "membership_cancelled"
  | "form_received"
  | "form_stage_changed"
  | "form_submission_alert"
  | "order_alert"
  | "return_alert"
  | "conversation_message_alert"
  | "conversation_message_notice"
  | "entry_shared"
  | "booking_cancelled_alert"
  | "booking_moved_alert"
  | "entry_added_alert"
  | "daily_overview_alert"
  | "invoice_counter_held_alert"
  | "outside_invoice_waiting_alert"
  | "invoice_issue_blocked_alert"
  | "fiscal_receipt_refused_alert"
  | "fiscal_receipt_unknown_alert"
  | "fiscal_receipt_deadline_alert"
  | "fiscal_refund_needs_allocation_alert"
  | "fiscal_advance_open_alert"
  | "fiscal_credit_after_receipt_alert"
  | "fiscal_refund_returned_alert"
  | "fiscal_dispute_lost_alert"
  | "fiscal_device_not_ready_alert"
  | "fiscal_certificate_expiring_alert"
  | "support_message"
  | "broadcast";

export type EmailTemplateType = { type: EmailTemplateTypeName };

export type SmsTemplateTypeName =
  | "user_sign_in"
  | "user_invite"
  | "login_changed"
  | "booking_confirmed"
  | "booking_reminder"
  | "booking_cancelled"
  | "booking_recall"
  | "after_visit"
  | "conversation_message_notice"
  | "entry_shared"
  | "broadcast";

export type SmsTemplateType = { type: SmsTemplateTypeName };

export type TemplateTypeName = "email" | "sms";

export type TemplateType =
  | {
      type: "email";
      purpose: EmailTemplateType;
      default_language: string;
      content: Record<string, EmailContent>;
      layout_id: string;
    }
  | { type: "sms"; purpose: SmsTemplateType; content: Record<string, string> };

export interface Template {
  id: string;
  tenant_id: string;
  key: string;
  name: string;
  type: TemplateType;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type TemplateSummaryType =
  | { type: "email"; purpose: EmailTemplateType; default_language: string; languages: string[]; layout_id: string }
  | { type: "sms"; purpose: SmsTemplateType; languages: string[] };

export interface TemplateSummary {
  id: string;
  tenant_id: string;
  key: string;
  name: string;
  type: TemplateSummaryType;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type TemplateStarter =
  | { type: "email"; purpose: EmailTemplateType; content: EmailContent }
  | { type: "sms"; purpose: SmsTemplateType; text: string };

export interface TemplateDefault {
  key: string;
  name: string;
  type: TemplateStarter;
  allowed_fields: string[];
  list_fields: string[];
}

export type TemplatePreview =
  | { type: "email"; language: string; subject: string; html: string; text: string }
  | { type: "sms"; language: string; text: string };

export type TemplatePreviewContent =
  | { type: "email"; content: EmailContent }
  | { type: "sms"; text: string };

export type TemplateContentChange =
  | {
      type: "email";
      default_language?: string;
      layout_id?: string;
      content?: Record<string, EmailContent>;
    }
  | { type: "sms"; content: Record<string, string> };

export type NotificationTypeName =
  | "user_sign_in_email"
  | "user_sign_in_sms"
  | "user_invite_email"
  | "user_invite_sms"
  | "tenant_admin_sign_in"
  | "user_email_verification"
  | "login_changed_email"
  | "login_changed_sms"
  | "tenant_admin_invite"
  | "company_invite"
  | "company_access_notice"
  | "order_received"
  | "first_order_placed"
  | "order_dispatched"
  | "order_delivered"
  | "order_ready_for_pickup"
  | "order_cancelled"
  | "order_refunded"
  | "offer_sent"
  | "offer_revised"
  | "offer_reminder"
  | "return_requested"
  | "return_approved"
  | "return_declined"
  | "renewal_upcoming"
  | "renewal_payment_failed"
  | "membership_cancelled"
  | "booking_confirmed_email"
  | "booking_confirmed_sms"
  | "booking_cancelled_email"
  | "booking_cancelled_sms"
  | "conversation_message_notice_email"
  | "conversation_message_notice_sms"
  | "entry_shared_email"
  | "entry_shared_sms"
  | "booking_reminder_email"
  | "booking_reminder_sms"
  | "booking_recall_email"
  | "booking_recall_sms"
  | "after_visit_email"
  | "after_visit_sms"
  | "order_alert"
  | "return_alert"
  | "conversation_message_alert"
  | "booking_cancelled_alert"
  | "booking_moved_alert"
  | "entry_added_alert"
  | "daily_overview_alert"
  | "invoice_counter_held_alert"
  | "outside_invoice_waiting_alert"
  | "invoice_issue_blocked_alert"
  | "fiscal_receipt_refused_alert"
  | "fiscal_receipt_unknown_alert"
  | "fiscal_receipt_deadline_alert"
  | "fiscal_refund_needs_allocation_alert"
  | "fiscal_advance_open_alert"
  | "fiscal_credit_after_receipt_alert"
  | "fiscal_refund_returned_alert"
  | "fiscal_dispute_lost_alert"
  | "fiscal_device_not_ready_alert"
  | "fiscal_certificate_expiring_alert";

export type NotificationServices =
  | { type: "all" }
  | { type: "ids"; booking_service_ids: string[] };

export type NotificationType =
  | { type: "user_sign_in_email"; email: Email }
  | { type: "user_sign_in_sms"; sms_template_id: string }
  | { type: "user_invite_email"; email: Email }
  | { type: "user_invite_sms"; sms_template_id: string }
  | { type: "tenant_admin_sign_in"; email: Email }
  | { type: "user_email_verification"; email: Email }
  | { type: "login_changed_email"; email: Email }
  | { type: "login_changed_sms"; sms_template_id: string }
  | { type: "tenant_admin_invite"; email: Email }
  | { type: "company_invite"; email: Email }
  | { type: "company_access_notice"; email: Email }
  | { type: "order_received"; email: Email }
  | { type: "first_order_placed"; email: Email }
  | { type: "order_dispatched"; email: Email }
  | { type: "order_delivered"; email: Email }
  | { type: "order_ready_for_pickup"; email: Email }
  | { type: "order_cancelled"; email: Email }
  | { type: "order_refunded"; email: Email }
  | { type: "offer_sent"; email: Email }
  | { type: "offer_revised"; email: Email }
  | { type: "offer_reminder"; email: Email; after: Days }
  | { type: "return_requested"; email: Email }
  | { type: "return_approved"; email: Email }
  | { type: "return_declined"; email: Email }
  | { type: "renewal_upcoming"; email: Email }
  | { type: "renewal_payment_failed"; email: Email }
  | { type: "membership_cancelled"; email: Email }
  | { type: "booking_confirmed_email"; email: Email }
  | { type: "booking_confirmed_sms"; sms_template_id: string }
  | { type: "booking_cancelled_email"; email: Email }
  | { type: "booking_cancelled_sms"; sms_template_id: string }
  | { type: "conversation_message_notice_email"; email: Email }
  | { type: "conversation_message_notice_sms"; sms_template_id: string }
  | { type: "entry_shared_email"; email: Email }
  | { type: "entry_shared_sms"; sms_template_id: string }
  | { type: "booking_reminder_email"; email: Email; before: Duration; services: NotificationServices; desk_id: string }
  | { type: "booking_reminder_sms"; sms_template_id: string; before: Duration; services: NotificationServices; desk_id: string }
  | { type: "booking_recall_email"; email: Email; after_visit: Days; services: NotificationServices }
  | { type: "booking_recall_sms"; sms_template_id: string; after_visit: Days; services: NotificationServices }
  | { type: "after_visit_email"; email: Email; after: Duration; services: NotificationServices }
  | { type: "after_visit_sms"; sms_template_id: string; after: Duration; services: NotificationServices }
  | { type: "order_alert"; email: Email; recipients: AlertRecipient[] }
  | { type: "return_alert"; email: Email; recipients: AlertRecipient[] }
  | { type: "conversation_message_alert"; email: Email; recipients: AlertRecipient[] }
  | { type: "booking_cancelled_alert"; email: Email; recipients: AlertRecipient[] }
  | { type: "booking_moved_alert"; email: Email; recipients: AlertRecipient[] }
  | { type: "entry_added_alert"; collections: AlertCollections; email: Email; recipients: AlertRecipient[] }
  | { type: "daily_overview_alert"; at: Duration; email: Email; recipients: AlertRecipient[] }
  | { type: "invoice_counter_held_alert"; email: Email; recipients: AlertRecipient[] }
  | { type: "outside_invoice_waiting_alert"; email: Email; recipients: AlertRecipient[] }
  | { type: "invoice_issue_blocked_alert"; email: Email; recipients: AlertRecipient[] }
  | { type: "fiscal_receipt_refused_alert"; email: Email; recipients: AlertRecipient[] }
  | { type: "fiscal_receipt_unknown_alert"; email: Email; recipients: AlertRecipient[] }
  | { type: "fiscal_receipt_deadline_alert"; email: Email; recipients: AlertRecipient[] }
  | { type: "fiscal_refund_needs_allocation_alert"; email: Email; recipients: AlertRecipient[] }
  | { type: "fiscal_advance_open_alert"; email: Email; recipients: AlertRecipient[] }
  | { type: "fiscal_credit_after_receipt_alert"; email: Email; recipients: AlertRecipient[] }
  | { type: "fiscal_refund_returned_alert"; email: Email; recipients: AlertRecipient[] }
  | { type: "fiscal_dispute_lost_alert"; email: Email; recipients: AlertRecipient[] }
  | { type: "fiscal_device_not_ready_alert"; email: Email; recipients: AlertRecipient[] }
  | { type: "fiscal_certificate_expiring_alert"; email: Email; recipients: AlertRecipient[] };

export type AlertCollections = { type: "all" } | { type: "ids"; collection_ids: string[] };

export type NotificationStatus = { type: "active"; since: EpochMilliseconds } | { type: "paused" };

export type ReminderSkipReason = "no_contact" | "no_consent" | "suppressed" | "not_set_up" | "expired";

export type ReminderResult =
  | { type: "sent"; outgoing_message_ids: string[] }
  | { type: "skipped"; reason: ReminderSkipReason };

export type NotificationSwitch = "active" | "paused";

export interface SendBookingReminderParams {
  tenant_id: string;
  order_id: string;
  order_booking_item_id: string;
  notification_id: string;
}

export interface Notification {
  id: string;
  tenant_id: string;
  type: NotificationType;
  status: NotificationStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type NotificationRefusalCode =
  | "NOTIFICATION.COUNT_LIMIT"
  | "NOTIFICATION.LIMIT"
  | "NOTIFICATION.TYPE_TAKEN"
  | "NOTIFICATION.TYPE_CHANGED"
  | "NOTIFICATION.ORDER_RECEIVED_MISSING"
  | "NOTIFICATION.ALERT_RECIPIENT_COUNT"
  | "NOTIFICATION.ALERT_RECIPIENT_DUPLICATE"
  | "NOTIFICATION.ALERT_RECIPIENT_LANGUAGE"
  | "NOTIFICATION.ALERT_RECIPIENT_TENANT_ADDRESS"
  | "NOTIFICATION.REMINDER_MISSING"
  | "NOTIFICATION.REMINDER_DESK_ELSEWHERE";

export interface EmailLayout {
  id: string;
  tenant_id: string;
  key: string;
  name: string;
  logo_media_id: string | null;
  content: Record<string, EmailLayoutContent>;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface EmailLayoutSummary {
  id: string;
  tenant_id: string;
  key: string;
  name: string;
  logo_media_id: string | null;
  languages: string[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface EmailAddress {
  id: string;
  tenant_id: string;
  login: ProviderLogin;
  email: string;
}

export type ProviderLoginInput = { type: "tenant"; tenant_provider_id: string } | { type: "network" };

export type NetworkTenantAddresses = { type: "off" } | { type: "domain"; domain: string };

export type EmailReadinessReason =
  | "domain_absent"
  | "sending_disabled"
  | "sending_unverified"
  | "receiving_disabled"
  | "receiving_unverified"
  | "webhook_missing"
  | "webhook_duplicated"
  | "webhook_disabled"
  | "webhook_events_missing"
  | "webhook_secret_mismatch"
  | "webhook_changed"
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

interface FindOutgoingMessagesFilters {
  tenant_id: string;
  to?: string;
  broadcast_id?: string;
  limit?: number;
  cursor?: string | null;
}

export type FindOutgoingMessagesParams =
  | (FindOutgoingMessagesFilters & { type?: OutgoingMessageTypeName; order_id?: never })
  | (FindOutgoingMessagesFilters & { type: "receipt_resend_email"; order_id: string });

export interface GetOutgoingMessageParams {
  tenant_id: string;
  id: string;
}

export interface FindOutgoingWebhooksParams {
  tenant_id: string;
  webhook_id?: string;
  limit?: number;
  cursor?: string | null;
}

export interface GetOutgoingWebhookParams {
  tenant_id: string;
  id: string;
}

interface FindTemplatesPage {
  tenant_id: string;
  ids?: never;
  limit?: number;
  cursor?: string | null;
}

export interface FindTemplatesByIdsParams {
  tenant_id: string;
  ids: string[];
  type?: never;
  purpose?: never;
  limit?: never;
  cursor?: never;
}

export type FindTemplatesParams =
  | (FindTemplatesPage & { type?: never; purpose?: never })
  | (FindTemplatesPage & { type: "email"; purpose?: EmailTemplateTypeName })
  | (FindTemplatesPage & { type: "sms"; purpose?: SmsTemplateTypeName })
  | FindTemplatesByIdsParams;

export interface GetTemplateParams {
  tenant_id: string;
  id: string;
}

export interface FindTemplateDefaultsParams {
  tenant_id: string;
}

export interface CreateTemplateParams {
  tenant_id: string;
  id: string;
  key: string;
  name: string;
  type: TemplateType;
}

export interface UpdateTemplateParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key?: string;
  name?: string;
  content?: TemplateContentChange;
}

export interface DeleteTemplateParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface PreviewTemplateParams {
  tenant_id: string;
  id: string;
  language: string;
  layout_id?: string;
  content?: TemplatePreviewContent;
}

export interface SendEmailTemplateTestParams {
  tenant_id: string;
  id: string;
  outgoing_message_id: string;
  language: string;
  email_address_id: string;
  from_name: string;
  reply_to_address_id: string;
}

export interface FindNotificationsParams {
  tenant_id: string;
  type?: NotificationTypeName;
  limit?: number;
  cursor?: string | null;
}

export interface GetNotificationParams {
  tenant_id: string;
  id: string;
}

export interface CreateNotificationParams {
  tenant_id: string;
  id: string;
  type: NotificationType;
  status: NotificationSwitch;
}

export interface UpdateNotificationParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  type: NotificationType;
  status: NotificationSwitch;
}

export interface DeleteNotificationParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface FindEmailLayoutsParams {
  tenant_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface GetEmailLayoutParams {
  tenant_id: string;
  id: string;
}

export interface CreateEmailLayoutParams {
  tenant_id: string;
  id: string;
  key: string;
  name: string;
  logo_media_id?: string | null;
  content: Record<string, EmailLayoutContent>;
}

export interface UpdateEmailLayoutParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key: string;
  name: string;
  logo_media_id: string | null;
  content: Record<string, EmailLayoutContent>;
}

export interface DeleteEmailLayoutParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface FindEmailAddressesParams {
  tenant_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface GetEmailAddressParams {
  tenant_id: string;
  id: string;
}

export interface CreateEmailAddressParams {
  tenant_id: string;
  id: string;
  email: string;
  login: ProviderLoginInput;
}

export interface DeleteEmailAddressParams {
  tenant_id: string;
  id: string;
}

export interface GetEmailAddressReadinessParams {
  tenant_id: string;
  id: string;
}

export interface GetEmailAddressNetworkDomainParams {
  tenant_id: string;
}

interface FindTenantResendEventsFilters {
  tenant_id: string;
  status: IncomingWebhookStatusName;
  limit?: number;
  cursor?: string | null;
}

export type FindTenantResendEventsParams =
  | (FindTenantResendEventsFilters & { tenant_provider_id: string; network_provider_id?: never })
  | (FindTenantResendEventsFilters & { network_provider_id: string; tenant_provider_id?: never });

export interface ResolveTenantResendEventParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  resolution: IncomingWebhookResolution;
  reason?: string | null;
}
