import type { Acting, OptionalText } from "./common";
import type { OnUnsubscribed } from "./automation";
import type { ProviderStatus } from "./spaceProvider";
import type { EpochMilliseconds } from "./time";

export type SuppressionPolicy = { type: "bypass" } | { type: "space" } | { type: "identity_batch" };

export type EmailReplyHandling = { type: "allow" } | { type: "ignore" };

export type PhoneFallback = { type: "move_on" } | { type: "hold" };

export type PhoneRecipientCheck =
  | { type: "skip" }
  | { type: "alert"; access_ids: string[]; assigned: boolean }
  | { type: "customer_number" };

export type OutgoingEmailIdentity =
  | { type: "none" }
  | { type: "identity"; identity_id: string }
  | { type: "delegate"; identity_id: string; delegate_identity_id: string }
  | { type: "assigned_identity"; identity_id: string }
  | { type: "access"; identity_id: string; access_id: string };

export type OutgoingPhoneIdentity =
  | { type: "none" }
  | { type: "identity"; identity_id: string }
  | { type: "customer_number"; identity_id: string }
  | { type: "delegate"; identity_id: string; delegate_identity_id: string }
  | { type: "assigned_identity"; identity_id: string }
  | { type: "access"; identity_id: string; access_id: string };

export type MessageSource =
  | { type: "identity_code"; automation_id: string; trigger_node_id: string; automation_node_id: string }
  | { type: "automation"; automation_id: string; trigger_node_id: string; automation_node_id: string }
  | {
      type: "flow";
      automation_id: string;
      trigger_node_id: string;
      automation_node_id: string;
      automation_run_id: string;
    }
  | {
      type: "order_flow";
      automation_id: string;
      trigger_node_id: string;
      automation_node_id: string;
      automation_run_id: string;
      order_id: string;
    }
  | { type: "order_copy"; automation_id: string; trigger_node_id: string; automation_node_id: string; order_id: string }
  | {
      type: "order_payment_link";
      automation_id: string;
      trigger_node_id: string;
      automation_node_id: string;
      order_id: string;
      conversation_id: string;
    }
  | {
      type: "identity_batch";
      automation_id: string;
      trigger_node_id: string;
      automation_node_id: string;
      automation_run_id: string;
    }
  | { type: "conversation"; conversation_id: string; conversation_message_id: string }
  | {
      type: "conversation_email";
      conversation_id: string;
      conversation_message_id: string;
      automation_node_id: string;
    }
  | { type: "automation_test"; automation_id: string; automation_node_id: string }
  | { type: "space_ownership_transfer"; space_id: string }
  | { type: "email_login_refused"; provider_id: string };

export type MessageType =
  | {
      type: "email";
      identity: OutgoingEmailIdentity;
      sender_provider_id: string;
      on_unsubscribed: OnUnsubscribed;
      language: string;
      media_ids: string[];
    }
  | {
      type: "phone";
      on_unsubscribed: OnUnsubscribed;
      identity: OutgoingPhoneIdentity;
      language: string;
      tried: OutgoingPhoneTried[];
      next: OutgoingPhoneLogin[];
    }
  | {
      type: "push";
      identity_id: string;
      acting: Acting;
      session_id: string;
      provider_id: string;
      notice: PushNoticeType;
      on_unsubscribed: OnUnsubscribed;
      language: string;
    }
  | { type: "instagram"; identity_id: string; provider_id: string }
  | { type: "webhook"; event_id: string; event_type: string };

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

export type PhoneTriedReason =
  | { type: "provider_rejected"; code: string }
  | { type: "delivery_failed"; code: string }
  | { type: "rate_limited" }
  | { type: "no_answer" }
  | { type: "claim_expired" }
  | { type: "sender_unavailable" }
  | { type: "viber_template_mismatch" }
  | { type: "parent_login_not_in_plan" }
  | { type: "month_limit_exceeded" }
  | { type: "message_budget_reached" };

export interface OutgoingPhoneTried {
  login: OutgoingPhoneLogin;
  reason: PhoneTriedReason;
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
  | { type: "test_store_recipient_not_allowed" }
  | { type: "provider_rejected"; code: string };

export type InstagramNotSentReason =
  | { type: "sender_unavailable" }
  | { type: "space_closing" }
  | { type: "space_unavailable" }
  | { type: "send_before_passed" }
  | { type: "recipient_unavailable" }
  | { type: "provider_rejected"; code: string };

export type PushNotSentReason =
  | { type: "no_text" }
  | { type: "render_failed" }
  | { type: "recipient_suppressed" }
  | { type: "push_stopped" }
  | { type: "sender_unavailable" }
  | { type: "space_closing" }
  | { type: "space_unavailable" }
  | { type: "target_gone" }
  | { type: "send_before_passed" }
  | { type: "provider_rejected"; code: string };

export type PushNoticeType =
  | { type: "order"; order_id: string }
  | { type: "subscription"; grant_id: string }
  | { type: "conversation"; conversation_id: string }
  | { type: "record"; collection_id: string; record_id: string }
  | { type: "general" };

export type EmailRetryReason =
  | { type: "rate_limited" }
  | { type: "provider_daily_quota_used_up" }
  | { type: "no_answer" }
  | { type: "login_refused" }
  | { type: "claim_expired" };

export type WebhookRetryReason =
  | { type: "status"; code: number }
  | { type: "no_answer" }
  | { type: "connection_failed" }
  | { type: "address_unresolved" }
  | { type: "not_started" }
  | { type: "claim_expired" };

export type WebhookUnacknowledgedReason =
  | { type: "webhook_unavailable" }
  | { type: "space_closing" }
  | { type: "space_unavailable" }
  | { type: "address_not_allowed" }
  | { type: "invalid_header" }
  | { type: "invalid_secret" }
  | { type: "send_before_passed" }
  | { type: "no_acknowledgement"; last: WebhookRetryReason };

export type MessageStatus =
  | { type: "waiting" }
  | {
      type: "sending";
      deadline_at: EpochMilliseconds;
      retry_until: EpochMilliseconds;
      acceptance_uncertain: boolean;
    }
  | {
      type: "retrying";
      attempt: number;
      next_at: EpochMilliseconds;
      reason: EmailRetryReason;
      retry_until: EpochMilliseconds;
      acceptance_uncertain: boolean;
    }
  | { type: "sent"; provider_message_id: string; at: EpochMilliseconds }
  | { type: "not_sent"; reason: EmailNotSentReason; at: EpochMilliseconds }
  | { type: "unknown"; at: EpochMilliseconds }
  | { type: "phone_waiting"; login: OutgoingPhoneLogin }
  | { type: "phone_sending"; login: OutgoingPhoneLogin; deadline_at: EpochMilliseconds }
  | { type: "phone_accepted"; login: OutgoingPhoneLogin; provider_message_id: string; at: EpochMilliseconds; delivery: PhoneDelivery }
  | { type: "phone_not_sent"; reason: PhoneNotSentReason; at: EpochMilliseconds }
  | { type: "phone_unknown"; login: OutgoingPhoneLogin; at: EpochMilliseconds }
  | { type: "webhook_waiting" }
  | { type: "webhook_sending"; deadline_at: EpochMilliseconds }
  | { type: "webhook_retrying"; attempt: number; next_at: EpochMilliseconds; reason: WebhookRetryReason }
  | { type: "webhook_acknowledged"; at: EpochMilliseconds }
  | { type: "webhook_unacknowledged"; reason: WebhookUnacknowledgedReason; at: EpochMilliseconds }
  | { type: "push_waiting" }
  | { type: "push_sending"; deadline_at: EpochMilliseconds }
  | { type: "push_retrying"; attempt: number; next_at: EpochMilliseconds }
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
  | { type: "bounced"; failure_type: EmailFailureType; reason: string; at: EpochMilliseconds }
  | { type: "failed"; reason: string; at: EpochMilliseconds }
  | { type: "suppressed"; reason: string; at: EpochMilliseconds };

export type EmailDeliveryState = { type: "pending" } | EmailDeliveryReport;

export type EmailComplaint = { type: "none" } | { type: "complained"; at: EpochMilliseconds };

export type EmailNotSentReason =
  | { type: "sender_unavailable" }
  | { type: "login_refused" }
  | { type: "recipient_unavailable" }
  | { type: "address_not_confirmed" }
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
  | { type: "file_too_large" }
  | { type: "file_missing" }
  | { type: "test_store_recipient_not_allowed" }
  | { type: "render_failed"; detail: string }
  | { type: "provider_rejected"; detail: string }
  | { type: "provider_call_not_started" };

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
  source: MessageSource;
  type: MessageType;
  to: string | null;
  delivery: EmailDeliveryState | null;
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
  source: MessageSource;
  type: MessageType;
  to: string | null;
  delivery: EmailDeliveryState | null;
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

export type WhatsAppButton =
  | { type: "url"; index: number; text: string }
  | { type: "copy_code"; index: number; code: string }
  | { type: "quick_reply"; index: number; payload: string };

export type PhoneChannel =
  | { type: "viber"; text: string }
  | { type: "whats_app"; name: string; language: string; values: Record<string, string>; buttons: WhatsAppButton[] }
  | { type: "sms"; text: string };

export interface PhoneContent {
  channels: PhoneChannel[];
}

export interface PushContent {
  title: string;
  body: string;
}

export type WebhookCollections = { type: "all" } | { type: "ids"; collection_ids: string[] };

export type WebhookKeys = { type: "all" } | { type: "keys"; keys: string[] };

export type ReminderSkipReason = "no_contact" | "suppressed" | "not_set_up" | "expired" | "already_sent";

export type ReminderResult =
  | { type: "sent"; outgoing_message_ids: string[] }
  | { type: "skipped"; reason: ReminderSkipReason };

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
  | "provider_rejected"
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

export interface FindMessagesParams {
  space_id: string;
  to?: string;
  type?: MessageTypeName;
  automation_id?: string;
  automation_node_id?: string;
  automation_run_id?: string;
  order_id?: string;
  limit?: number;
  cursor?: string | null;
}

export interface MessageFindParams extends FindMessagesParams {
  index: string;
}

export interface GetMessageParams {
  space_id: string;
  id: string;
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
