import type { Days, Duration, EpochMilliseconds } from "./time";
import type { ProviderEventResolution, ProviderEventStatusName } from "./payment";
import type { WebhookEvent } from "./webhook";

export type OutgoingMessageType =
  | { type: "user_sign_in_email"; message_rule_id: string; email_address_id: string }
  | {
      type: "user_sign_in_phone";
      message_rule_id: string;
      tenant_id: string;
      identity_id: string;
      language: string;
      tried: OutgoingPhoneTried[];
      next: OutgoingPhoneLogin[];
    }
  | { type: "user_invite_email"; message_rule_id: string; email_address_id: string }
  | {
      type: "user_pin_locked_phone";
      message_rule_id: string;
      tenant_id: string;
      identity_id: string;
      language: string;
      tried: OutgoingPhoneTried[];
      next: OutgoingPhoneLogin[];
    }
  | {
      type: "user_invite_phone";
      message_rule_id: string;
      tenant_id: string;
      identity_id: string;
      language: string;
      tried: OutgoingPhoneTried[];
      next: OutgoingPhoneLogin[];
    }
  | { type: "member_invite_email"; message_rule_id: string; email_address_id: string }
  | { type: "event_email"; message_rule_id: string; email_address_id: string; event_id: string }
  | {
      type: "event_phone";
      message_rule_id: string;
      event_id: string;
      tenant_id: string;
      identity_id: string;
      language: string;
      tried: OutgoingPhoneTried[];
      next: OutgoingPhoneLogin[];
    }
  | {
      type: "order_booking_item_reminder_email";
      message_rule_id: string;
      email_address_id: string;
      order_id: string;
      order_booking_line_item_id: string;
      starts_at: EpochMilliseconds;
    }
  | {
      type: "order_booking_item_reminder_phone";
      message_rule_id: string;
      order_id: string;
      order_booking_line_item_id: string;
      starts_at: EpochMilliseconds;
      tenant_id: string;
      identity_id: string;
      language: string;
      tried: OutgoingPhoneTried[];
      next: OutgoingPhoneLogin[];
    }
  | {
      type: "order_booking_item_recall_email";
      message_rule_id: string;
      email_address_id: string;
      order_id: string;
      order_booking_line_item_id: string;
    }
  | {
      type: "order_booking_item_recall_phone";
      message_rule_id: string;
      order_id: string;
      order_booking_line_item_id: string;
      tenant_id: string;
      identity_id: string;
      language: string;
      tried: OutgoingPhoneTried[];
      next: OutgoingPhoneLogin[];
    }
  | {
      type: "order_booking_item_after_visit_email";
      message_rule_id: string;
      email_address_id: string;
      order_id: string;
      order_booking_line_item_id: string;
    }
  | {
      type: "order_booking_item_after_visit_phone";
      message_rule_id: string;
      order_id: string;
      order_booking_line_item_id: string;
      tenant_id: string;
      identity_id: string;
      language: string;
      tried: OutgoingPhoneTried[];
      next: OutgoingPhoneLogin[];
    }
  | { type: "order_created_resend_email"; message_rule_id: string; email_address_id: string; order_id: string }
  | { type: "conversation_message_email"; message_rule_id: string; email_address_id: string }
  | {
      type: "conversation_message_phone";
      tenant_id: string;
      identity_id: string;
      language: string;
      tried: OutgoingPhoneTried[];
      next: OutgoingPhoneLogin[];
    }
  | { type: "broadcast_email"; broadcast_id: string; email_address_id: string }
  | {
      type: "broadcast_phone";
      broadcast_id: string;
      tenant_id: string;
      identity_id: string;
      language: string;
      tried: OutgoingPhoneTried[];
      next: OutgoingPhoneLogin[];
    }
  | { type: "broadcast_test_email"; broadcast_id: string; email_address_id: string }
  | { type: "message_rule_test_email"; message_rule_id: string; email_address_id: string }
  | { type: "webhook"; tenant_id: string; message_rule_id: string; event_id: string; event_type: string }
  | { type: "network_user_code_email"; network_id: string; message_rule_id: string; provider_id: string }
  | {
      type: "network_user_code_phone";
      network_id: string;
      message_rule_id: string;
      language: string;
      tried: OutgoingPhoneTried[];
      next: OutgoingPhoneLogin[];
    }
  | { type: "network_user_invite_email"; network_id: string; message_rule_id: string; provider_id: string }
  | {
      type: "network_user_invite_phone";
      network_id: string;
      message_rule_id: string;
      language: string;
      tried: OutgoingPhoneTried[];
      next: OutgoingPhoneLogin[];
    }
  | {
      type: "network_user_login_changed_email";
      network_id: string;
      message_rule_id: string;
      provider_id: string;
    }
  | {
      type: "network_user_login_changed_phone";
      network_id: string;
      message_rule_id: string;
      language: string;
      tried: OutgoingPhoneTried[];
      next: OutgoingPhoneLogin[];
    }
  | {
      type: "network_user_pin_locked_phone";
      network_id: string;
      message_rule_id: string;
      language: string;
      tried: OutgoingPhoneTried[];
      next: OutgoingPhoneLogin[];
    }
  | { type: "network_identity_delegate_invite_email"; network_id: string; message_rule_id: string; provider_id: string }
  | {
      type: "network_identity_delegate_invite_phone";
      network_id: string;
      message_rule_id: string;
      language: string;
      tried: OutgoingPhoneTried[];
      next: OutgoingPhoneLogin[];
    }
  | { type: "network_identity_delegate_changed_email"; network_id: string; message_rule_id: string; provider_id: string }
  | {
      type: "network_identity_delegate_changed_phone";
      network_id: string;
      message_rule_id: string;
      language: string;
      tried: OutgoingPhoneTried[];
      next: OutgoingPhoneLogin[];
    };

export type OutgoingMessageTypeName = OutgoingMessageType["type"];

export interface OutgoingEmailRecovery {
  retry_until: EpochMilliseconds;
  acceptance_uncertain: boolean;
}

export type OutgoingPhoneLogin =
  | { type: "viber"; provider_id: string }
  | { type: "whats_app"; provider_id: string }
  | { type: "tenant_sms"; provider_id: string }
  | { type: "network_sms"; provider_id: string };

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
  | { type: "suppressed" }
  | { type: "no_text" }
  | { type: "render_failed" }
  | { type: "sender_unavailable" }
  | { type: "tenant_unavailable" }
  | { type: "expired" }
  | { type: "order_history_limit" }
  | { type: "network_login_not_in_plan" }
  | { type: "month_limit_exceeded" }
  | { type: "recipient_unavailable" }
  | { type: "message_budget_reached" }
  | { type: "provider_rejected"; code: string };

export type WebhookUnacknowledgedReason =
  | { type: "webhook_unavailable" }
  | { type: "tenant_closing" }
  | { type: "tenant_unavailable" }
  | { type: "refused"; message: string }
  | { type: "no_acknowledgement"; last_reason: string };

export type OutgoingMessageStatus =
  | { type: "waiting" }
  | { type: "sending"; attempt: number; until: EpochMilliseconds; recovery: OutgoingEmailRecovery }
  | { type: "retrying"; attempt: number; next_at: EpochMilliseconds; reason: string; recovery: OutgoingEmailRecovery }
  | { type: "sent"; provider_email_id: string; sent_at: EpochMilliseconds }
  | { type: "not_sent"; reason: string; at: EpochMilliseconds }
  | { type: "maybe_sent"; at: EpochMilliseconds }
  | { type: "phone_waiting"; login: OutgoingPhoneLogin }
  | { type: "phone_sending"; login: OutgoingPhoneLogin; deadline_at: EpochMilliseconds }
  | {
      type: "phone_accepted";
      login: OutgoingPhoneLogin;
      provider_message_id: string;
      at: EpochMilliseconds;
      delivery: PhoneDelivery;
    }
  | { type: "phone_not_sent"; reason: PhoneNotSentReason; at: EpochMilliseconds }
  | { type: "phone_unknown"; login: OutgoingPhoneLogin; at: EpochMilliseconds }
  | { type: "webhook_waiting" }
  | { type: "webhook_sending"; attempt: number; until: EpochMilliseconds }
  | { type: "webhook_retrying"; attempt: number; next_at: EpochMilliseconds; reason: string }
  | { type: "webhook_acknowledged"; at: EpochMilliseconds }
  | { type: "webhook_unacknowledged"; reason: WebhookUnacknowledgedReason; at: EpochMilliseconds };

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

export interface MessageRuleEmail {
  email_address_id: string;
  from_name: string;
  reply_to_address_id: string;
  email_layout_id: string;
  default_language: string;
  content: Record<string, EmailContent>;
}

export interface MessageRuleNetworkEmail {
  default_language: string;
  content: Record<string, EmailContent>;
}

export type ViberContent = { type: "none" } | { type: "approved"; name: string; values: Record<string, string> };

export type WhatsAppContent = { type: "none" } | { type: "approved"; name: string; values: Record<string, string> };

export type SmsContent = { type: "none" } | { type: "text"; text: string };

export interface PhoneContent {
  viber: ViberContent;
  whatsapp: WhatsAppContent;
  sms: SmsContent;
}

export type AlertEmailRecipient =
  | { type: "role"; role_id: string; language: string }
  | { type: "email"; email: string; language: string };

export type AlertPhoneRecipient = { type: "role"; role_id: string; language: string } | { type: "assigned_member" };

export type MessageServices = { type: "all" } | { type: "ids"; booking_service_ids: string[] };

export type MessageCollections = { type: "all" } | { type: "ids"; collection_ids: string[] };

export type MessageKeys = { type: "all" } | { type: "keys"; keys: string[] };

export interface MessageForms {
  form_ids: string[];
}

export type MessageRuleType =
  | { type: "user_sign_in_email"; tenant_id: string; email: MessageRuleEmail }
  | { type: "user_sign_in_phone"; tenant_id: string; content: Record<string, PhoneContent> }
  | { type: "user_invite_email"; tenant_id: string; email: MessageRuleEmail }
  | { type: "user_invite_phone"; tenant_id: string; content: Record<string, PhoneContent> }
  | { type: "user_verification_email"; tenant_id: string; email: MessageRuleEmail }
  | { type: "user_login_changed_email"; tenant_id: string; email: MessageRuleEmail }
  | { type: "user_login_changed_phone"; tenant_id: string; content: Record<string, PhoneContent> }
  | { type: "user_pin_locked_phone"; tenant_id: string; content: Record<string, PhoneContent> }
  | { type: "identity_delegate_invite_email"; tenant_id: string; email: MessageRuleEmail }
  | { type: "identity_delegate_invite_phone"; tenant_id: string; content: Record<string, PhoneContent> }
  | { type: "identity_delegate_changed_email"; tenant_id: string; email: MessageRuleEmail }
  | { type: "identity_delegate_changed_phone"; tenant_id: string; content: Record<string, PhoneContent> }
  | { type: "member_invite_email"; tenant_id: string; email: MessageRuleEmail }
  | { type: "company_membership_invite_email"; tenant_id: string; email: MessageRuleEmail }
  | { type: "company_membership_access_notice_email"; tenant_id: string; email: MessageRuleEmail }
  | { type: "offer_sent_email"; tenant_id: string; email: MessageRuleEmail }
  | { type: "offer_revised_email"; tenant_id: string; email: MessageRuleEmail }
  | { type: "offer_reminder_email"; tenant_id: string; after: Days; email: MessageRuleEmail }
  | { type: "order_created_email"; tenant_id: string; email: MessageRuleEmail }
  | { type: "cart_confirmation_requested_email"; tenant_id: string; code: MessageRuleEmail; link: MessageRuleEmail }
  | {
      type: "cart_confirmation_requested_phone";
      tenant_id: string;
      code: Record<string, PhoneContent>;
      link: Record<string, PhoneContent>;
    }
  | { type: "order_first_confirmed_email"; tenant_id: string; email: MessageRuleEmail }
  | {
      type: "order_confirmed_alert_email";
      tenant_id: string;
      recipients: AlertEmailRecipient[];
      email: MessageRuleEmail;
    }
  | {
      type: "order_confirmed_alert_phone";
      tenant_id: string;
      recipients: AlertPhoneRecipient[];
      content: Record<string, PhoneContent>;
    }
  | { type: "order_cancelled_email"; tenant_id: string; email: MessageRuleEmail }
  | { type: "order_booking_item_confirmed_email"; tenant_id: string; email: MessageRuleEmail }
  | { type: "order_booking_item_confirmed_phone"; tenant_id: string; content: Record<string, PhoneContent> }
  | {
      type: "order_booking_item_confirmed_alert_phone";
      tenant_id: string;
      recipients: AlertPhoneRecipient[];
      content: Record<string, PhoneContent>;
    }
  | {
      type: "order_booking_item_moved_alert_email";
      tenant_id: string;
      recipients: AlertEmailRecipient[];
      email: MessageRuleEmail;
    }
  | {
      type: "order_booking_item_reminder_email";
      tenant_id: string;
      before: Duration;
      services: MessageServices;
      desk_id: string;
      email: MessageRuleEmail;
    }
  | {
      type: "order_booking_item_reminder_phone";
      tenant_id: string;
      before: Duration;
      services: MessageServices;
      desk_id: string;
      content: Record<string, PhoneContent>;
    }
  | {
      type: "order_booking_item_after_visit_email";
      tenant_id: string;
      after: Duration;
      services: MessageServices;
      email: MessageRuleEmail;
    }
  | {
      type: "order_booking_item_after_visit_phone";
      tenant_id: string;
      after: Duration;
      services: MessageServices;
      content: Record<string, PhoneContent>;
    }
  | {
      type: "order_booking_item_recall_email";
      tenant_id: string;
      after_visit: Days;
      services: MessageServices;
      email: MessageRuleEmail;
    }
  | {
      type: "order_booking_item_recall_phone";
      tenant_id: string;
      after_visit: Days;
      services: MessageServices;
      content: Record<string, PhoneContent>;
    }
  | { type: "order_booking_item_cancelled_email"; tenant_id: string; email: MessageRuleEmail }
  | { type: "order_booking_item_cancelled_phone"; tenant_id: string; content: Record<string, PhoneContent> }
  | {
      type: "order_booking_item_cancelled_alert_email";
      tenant_id: string;
      recipients: AlertEmailRecipient[];
      email: MessageRuleEmail;
    }
  | { type: "fulfillment_ready_email"; tenant_id: string; email: MessageRuleEmail }
  | { type: "fulfillment_dispatched_email"; tenant_id: string; email: MessageRuleEmail }
  | { type: "fulfillment_delivered_email"; tenant_id: string; email: MessageRuleEmail }
  | { type: "refund_succeeded_email"; tenant_id: string; email: MessageRuleEmail }
  | { type: "return_requested_email"; tenant_id: string; email: MessageRuleEmail }
  | {
      type: "return_requested_alert_email";
      tenant_id: string;
      recipients: AlertEmailRecipient[];
      email: MessageRuleEmail;
    }
  | { type: "return_approved_email"; tenant_id: string; email: MessageRuleEmail }
  | { type: "return_declined_email"; tenant_id: string; email: MessageRuleEmail }
  | {
      type: "invoice_counter_held_alert_email";
      tenant_id: string;
      recipients: AlertEmailRecipient[];
      email: MessageRuleEmail;
    }
  | {
      type: "invoice_outside_number_waiting_alert_email";
      tenant_id: string;
      recipients: AlertEmailRecipient[];
      email: MessageRuleEmail;
    }
  | {
      type: "invoice_issue_blocked_alert_email";
      tenant_id: string;
      recipients: AlertEmailRecipient[];
      email: MessageRuleEmail;
    }
  | {
      type: "fiscal_receipt_refused_alert_email";
      tenant_id: string;
      recipients: AlertEmailRecipient[];
      email: MessageRuleEmail;
    }
  | {
      type: "fiscal_receipt_unknown_alert_email";
      tenant_id: string;
      recipients: AlertEmailRecipient[];
      email: MessageRuleEmail;
    }
  | {
      type: "fiscal_receipt_deadline_alert_email";
      tenant_id: string;
      recipients: AlertEmailRecipient[];
      email: MessageRuleEmail;
    }
  | {
      type: "fiscal_refund_needs_allocation_alert_email";
      tenant_id: string;
      recipients: AlertEmailRecipient[];
      email: MessageRuleEmail;
    }
  | {
      type: "fiscal_advance_open_alert_email";
      tenant_id: string;
      recipients: AlertEmailRecipient[];
      email: MessageRuleEmail;
    }
  | {
      type: "fiscal_credit_after_receipt_alert_email";
      tenant_id: string;
      recipients: AlertEmailRecipient[];
      email: MessageRuleEmail;
    }
  | {
      type: "fiscal_refund_returned_alert_email";
      tenant_id: string;
      recipients: AlertEmailRecipient[];
      email: MessageRuleEmail;
    }
  | {
      type: "fiscal_dispute_lost_alert_email";
      tenant_id: string;
      recipients: AlertEmailRecipient[];
      email: MessageRuleEmail;
    }
  | {
      type: "fiscal_device_not_ready_alert_email";
      tenant_id: string;
      recipients: AlertEmailRecipient[];
      email: MessageRuleEmail;
    }
  | {
      type: "fiscal_certificate_expiring_alert_email";
      tenant_id: string;
      recipients: AlertEmailRecipient[];
      email: MessageRuleEmail;
    }
  | { type: "package_member_renewal_upcoming_email"; tenant_id: string; email: MessageRuleEmail }
  | { type: "package_member_payment_failed_email"; tenant_id: string; email: MessageRuleEmail }
  | { type: "package_member_cancellation_accepted_email"; tenant_id: string; email: MessageRuleEmail }
  | { type: "conversation_message_email"; tenant_id: string; email: MessageRuleEmail }
  | { type: "conversation_message_notice_email"; tenant_id: string; email: MessageRuleEmail }
  | { type: "conversation_message_notice_phone"; tenant_id: string; content: Record<string, PhoneContent> }
  | {
      type: "conversation_message_alert_email";
      tenant_id: string;
      recipients: AlertEmailRecipient[];
      email: MessageRuleEmail;
    }
  | {
      type: "entry_created_alert_email";
      tenant_id: string;
      collections: MessageCollections;
      recipients: AlertEmailRecipient[];
      email: MessageRuleEmail;
    }
  | { type: "entry_shared_email"; tenant_id: string; email: MessageRuleEmail }
  | { type: "entry_shared_phone"; tenant_id: string; content: Record<string, PhoneContent> }
  | { type: "form_submission_created_email"; tenant_id: string; form_id: string; email: MessageRuleEmail }
  | {
      type: "form_submission_created_alert_email";
      tenant_id: string;
      form_id: string;
      recipients: AlertEmailRecipient[];
      email: MessageRuleEmail;
    }
  | { type: "form_submission_stage_changed_email"; tenant_id: string; form_id: string; email: MessageRuleEmail }
  | {
      type: "daily_overview_alert_email";
      tenant_id: string;
      at: Duration;
      recipients: AlertEmailRecipient[];
      email: MessageRuleEmail;
    }
  | {
      type: "webhook";
      tenant_id: string;
      events: WebhookEvent[];
      url: string;
      headers: Record<string, string>;
      secret: string;
    }
  | { type: "network_user_code_email"; network_id: string; email: MessageRuleNetworkEmail }
  | { type: "network_user_code_phone"; network_id: string; content: Record<string, PhoneContent> }
  | { type: "network_user_invite_email"; network_id: string; email: MessageRuleNetworkEmail }
  | { type: "network_user_invite_phone"; network_id: string; content: Record<string, PhoneContent> }
  | { type: "network_user_login_changed_email"; network_id: string; email: MessageRuleNetworkEmail }
  | { type: "network_user_login_changed_phone"; network_id: string; content: Record<string, PhoneContent> }
  | { type: "network_user_pin_locked_phone"; network_id: string; content: Record<string, PhoneContent> }
  | { type: "network_identity_delegate_invite_email"; network_id: string; email: MessageRuleNetworkEmail }
  | { type: "network_identity_delegate_invite_phone"; network_id: string; content: Record<string, PhoneContent> }
  | { type: "network_identity_delegate_changed_email"; network_id: string; email: MessageRuleNetworkEmail }
  | { type: "network_identity_delegate_changed_phone"; network_id: string; content: Record<string, PhoneContent> };

export type MessageRuleTypeName = MessageRuleType["type"];

export type TenantMessageRuleType = Extract<MessageRuleType, { tenant_id: string }>;

export type NetworkMessageRuleType = Extract<MessageRuleType, { network_id: string }>;

export type MessageRuleStatus = { type: "active"; since: EpochMilliseconds } | { type: "paused" };

export type MessageRuleSwitch = "active" | "paused";

export type MessageRuleWording = "main" | "code" | "link";

export interface MessageRule {
  id: string;
  name: string;
  type: MessageRuleType;
  status: MessageRuleStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type MessageRuleStarterWording =
  | { type: "email"; content: EmailContent }
  | { type: "code_and_link_email"; code: EmailContent; link: EmailContent }
  | { type: "phone"; content: PhoneContent }
  | { type: "code_and_link_phone"; code: PhoneContent; link: PhoneContent }
  | { type: "none" };

export interface MessageRuleStarter {
  type: MessageRuleTypeName;
  name: string;
  wording: MessageRuleStarterWording;
  allowed_fields: string[];
  list_fields: string[];
}

export type MessageRulePreview =
  | { type: "email"; language: string; subject: string; html: string; text: string }
  | { type: "phone"; language: string; viber: string | null; whatsapp: string | null; sms: string | null };

export type MessageRuleRefusalCode =
  | "MESSAGE_RULE.ALERT_RECIPIENT_COUNT"
  | "MESSAGE_RULE.ALERT_RECIPIENT_DUPLICATE"
  | "MESSAGE_RULE.ALERT_RECIPIENT_LANGUAGE"
  | "MESSAGE_RULE.ALERT_RECIPIENT_TENANT_ADDRESS"
  | "MESSAGE_RULE.ASSIGNED_MEMBER"
  | "MESSAGE_RULE.COUNT_LIMIT"
  | "MESSAGE_RULE.DATE_PATTERN"
  | "MESSAGE_RULE.LANGUAGE_LIMIT"
  | "MESSAGE_RULE.LANGUAGE_MISSING"
  | "MESSAGE_RULE.LAYOUT_LANGUAGE_MISSING"
  | "MESSAGE_RULE.LIMIT"
  | "MESSAGE_RULE.MEDIA_NOT_IN_TENANT"
  | "MESSAGE_RULE.MISSING"
  | "MESSAGE_RULE.NOT_ACTIVE"
  | "MESSAGE_RULE.ORDER_CREATED_MISSING"
  | "MESSAGE_RULE.PHONE_CHANNELS_NONE"
  | "MESSAGE_RULE.REMINDER_DESK_ELSEWHERE"
  | "MESSAGE_RULE.REMINDER_MISSING"
  | "MESSAGE_RULE.TENANT_CLOSING"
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
  tenant_id: string;
  order_id: string;
  order_booking_item_id: string;
  message_rule_id: string;
}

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
  provider_id: string;
  email: string;
}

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
  message_rule_id?: string;
  broadcast_id?: string;
  limit?: number;
  cursor?: string | null;
}

export type FindOutgoingMessagesParams =
  | (FindOutgoingMessagesFilters & { type?: OutgoingMessageTypeName; order_id?: never })
  | (FindOutgoingMessagesFilters & { type: "order_created_resend_email"; order_id: string });

export interface GetOutgoingMessageParams {
  tenant_id: string;
  id: string;
}

export interface FindTenantMessageRulesParams {
  tenant_id: string;
  type?: TenantMessageRuleType["type"];
  limit?: number;
  cursor?: string | null;
}

export interface FindTenantMessageRuleStartersParams {
  tenant_id: string;
}

export interface GetTenantMessageRuleParams {
  tenant_id: string;
  id: string;
}

export interface CreateTenantMessageRuleParams {
  tenant_id: string;
  id: string;
  name: string;
  type: TenantMessageRuleType;
  status: MessageRuleSwitch;
}

export interface UpdateTenantMessageRuleParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  name: string;
  type: TenantMessageRuleType;
  status: MessageRuleSwitch;
}

export interface DeleteTenantMessageRuleParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface PreviewTenantMessageRuleParams {
  tenant_id: string;
  id: string;
  language: string;
  wording: MessageRuleWording;
}

export interface TestTenantMessageRuleParams {
  tenant_id: string;
  message_rule_id: string;
  id: string;
  language: string;
  wording: MessageRuleWording;
}

export interface FindNetworkMessageRulesParams {
  network_id: string;
  type?: NetworkMessageRuleType["type"];
  limit?: number;
  cursor?: string | null;
}

export interface FindNetworkMessageRuleStartersParams {
  network_id: string;
}

export interface GetNetworkMessageRuleParams {
  network_id: string;
  id: string;
}

export interface CreateNetworkMessageRuleParams {
  network_id: string;
  id: string;
  name: string;
  type: NetworkMessageRuleType;
  status: MessageRuleSwitch;
}

export interface UpdateNetworkMessageRuleParams {
  network_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  name: string;
  type: NetworkMessageRuleType;
  status: MessageRuleSwitch;
}

export interface DeleteNetworkMessageRuleParams {
  network_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface PreviewNetworkMessageRuleParams {
  network_id: string;
  id: string;
  language: string;
  wording: MessageRuleWording;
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
  provider_id: string;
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
  status: ProviderEventStatusName;
  limit?: number;
  cursor?: string | null;
}

export type FindTenantResendEventsParams = FindTenantResendEventsFilters & { provider_id: string };

export interface ResolveTenantResendEventParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  resolution: ProviderEventResolution;
  reason?: string | null;
}
