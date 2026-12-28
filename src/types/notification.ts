import type { Acting, OptionalText } from "./common";
import type { AutomationRunRef } from "./automation";
import type { ProviderStatus } from "./spaceProvider";
import type { EpochMilliseconds } from "./time";

export type SuppressionPolicy = { type: "bypass" } | { type: "space" } | { type: "identity_batch" };

export type EmailReplyHandling = { type: "allow" } | { type: "ignore" };

export type PhoneFallback = { type: "move_on" } | { type: "hold" };

export type PhoneRecipientCheck =
  | { type: "skip" }
  | { type: "alert"; access_ids: string[]; assigned: boolean }
  | { type: "customer_number" };

export type MessageSource =
  | { type: "automation"; automation_id: string; trigger_node_id: string; automation_node_id: string; run: AutomationRunRef }
  | { type: "order_receipt_copy"; automation_id: string; trigger_node_id: string; automation_node_id: string }
  | { type: "conversation"; conversation_id: string; message_id: string }
  | { type: "conversation_email"; conversation_id: string; message_id: string; automation_node_id: string }
  | { type: "automation_test"; automation_id: string; automation_node_id: string };

export type MessageOrderRef = { type: "none" } | { type: "order"; order_id: string };

export type MessageLane = { type: "urgent" } | { type: "bulk" };

export type MessageType =
  | {
      type: "email";
      sender_provider_id: string;
      suppression: SuppressionPolicy;
      inbound_replies: EmailReplyHandling;
    }
  | {
      type: "phone";
      suppression: SuppressionPolicy;
      fallback: PhoneFallback;
      recipient_check: PhoneRecipientCheck;
      identity_id: string | null;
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
  | { type: "order"; order_id: string }
  | { type: "subscription"; grant_id: string }
  | { type: "conversation"; conversation_id: string }
  | { type: "record"; collection_id: string; record_id: string }
  | { type: "general" };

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
  source: MessageSource;
  order_ref: MessageOrderRef;
  lane: MessageLane;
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
  source: MessageSource;
  order_ref: MessageOrderRef;
  lane: MessageLane;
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

export type MessageServices = { type: "all" } | { type: "ids"; booking_service_ids: string[] };

export type WebhookCollections = { type: "all" } | { type: "ids"; collection_ids: string[] };

export type WebhookKeys = { type: "all" } | { type: "keys"; keys: string[] };

export type ReminderSkipReason = "no_contact" | "suppressed" | "not_set_up" | "expired";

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
