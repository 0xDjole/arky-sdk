import type { DataResidency, OptionalLanguage, OptionalText, Party, SecretInput } from "./common";
import type { EmailContent, PhoneContent, PushContent } from "./notification";
import type { RecordCondition } from "./permission";
import type { Weekday, WeeklyHours } from "./product";
import type { ProvedChannel } from "./session";
import type { Days, Duration, EpochMilliseconds } from "./time";
import type { WebhookEvent } from "./webhook";

export type AutomationType = "transactional" | "flow" | "function" | "identity_batch" | "webhook";

export type AutomationStatus =
  | { type: "draft" }
  | { type: "active"; since: EpochMilliseconds }
  | { type: "paused"; since: EpochMilliseconds };

export type AutomationSwitch = "draft" | "active" | "paused";

export interface EmailTemplate {
  sender_provider_id: string;
  from_name: string;
  reply_to_provider_id: string;
  default_language: string;
  content: Record<string, EmailContent>;
}

export interface PhoneTemplate {
  default_language: string;
  content: Record<string, PhoneContent>;
}

export interface PushTemplate {
  app_keys: string[];
  default_language: string;
  content: Record<string, PushContent>;
}

export type IdentityCondition =
  | { type: "has_any_access"; access_ids: string[] }
  | { type: "without_access"; access_ids: string[] }
  | { type: "ordered_any_product"; product_ids: string[] }
  | { type: "booked_any_service"; booking_service_ids: string[] }
  | { type: "ordered_within"; within: Days; timezone: string }
  | { type: "not_ordered_within"; within: Days; timezone: string };

export type JsonCondition =
  | { type: "equals"; path: string; json: string }
  | { type: "not_equals"; path: string; json: string }
  | { type: "greater_than"; path: string; value: number }
  | { type: "less_than"; path: string; value: number }
  | { type: "contains"; path: string; value: string }
  | { type: "exists"; path: string };

export type CerebrasEffort = "low" | "medium" | "high";

export type AnthropicEffort = "low" | "medium" | "high" | "xhigh" | "max";

export type OpenAiEffort = "none" | "low" | "medium" | "high" | "xhigh";

export type AiModel =
  | { type: "cerebras"; provider_id: string; model_id: string; effort: CerebrasEffort }
  | { type: "anthropic"; provider_id: string; model_id: string; effort: AnthropicEffort }
  | { type: "open_ai"; provider_id: string; model_id: string; effort: OpenAiEffort }
  | { type: "deepseek"; provider_id: string; model_id: string };

export type HttpMethod = "get" | "post" | "put" | "patch" | "delete";

export type JsonTransformValue =
  | { type: "string"; template: string }
  | { type: "number"; path: string }
  | { type: "boolean"; path: string }
  | { type: "copy"; path: string }
  | { type: "literal"; json: string };

export type HttpRequestBody =
  | { type: "none" }
  | { type: "json"; fields: Record<string, JsonTransformValue> };

export type HttpCallDestination =
  | { type: "url"; url: string }
  | { type: "provider"; provider_id: string; path_query: string };

export interface HttpCall {
  method: HttpMethod;
  destination: HttpCallDestination;
  body: HttpRequestBody;
}

export type AiResponseFormat = "text" | "json";

export type FlowReentry = { type: "once_while_active" } | { type: "always" };

export type FlowEvent =
  | { type: "order_updated" }
  | { type: "order_confirmed" }
  | { type: "order_payment_received" }
  | { type: "order_payment_failed" }
  | { type: "order_cancelled" }
  | { type: "order_booking_line_created" }
  | { type: "order_booking_line_updated" }
  | { type: "order_booking_line_confirmed" }
  | { type: "order_booking_line_moved" }
  | { type: "order_booking_line_attended" }
  | { type: "order_booking_line_no_show" }
  | { type: "order_booking_line_cancelled" }
  | { type: "order_product_line_created" }
  | { type: "order_product_line_updated" }
  | { type: "order_product_line_confirmed" }
  | { type: "order_product_line_cancelled" }
  | { type: "refund_created" }
  | { type: "refund_succeeded" }
  | { type: "refund_failed" }
  | { type: "invoice_issued" }
  | { type: "invoice_reversed" }
  | { type: "invoice_outside_number_removed" }
  | { type: "credit_note_issued" }
  | { type: "credit_note_outside_number_removed" }
  | { type: "fiscal_receipt_done" }
  | { type: "fiscal_receipt_refused" }
  | { type: "fiscal_receipt_unknown" }
  | { type: "fulfillment_created" }
  | { type: "fulfillment_opened" }
  | { type: "fulfillment_held" }
  | { type: "fulfillment_released" }
  | { type: "fulfillment_assigned" }
  | { type: "fulfillment_moved" }
  | { type: "fulfillment_ready" }
  | { type: "fulfillment_dispatched" }
  | { type: "fulfillment_delivered" }
  | { type: "fulfillment_collected" }
  | { type: "fulfillment_tracking_updated" }
  | { type: "fulfillment_cancelled" }
  | { type: "return_requested" }
  | { type: "return_opened" }
  | { type: "return_approved" }
  | { type: "return_location_chosen" }
  | { type: "return_declined" }
  | { type: "return_cancelled" }
  | { type: "return_received" }
  | { type: "return_decided" }
  | { type: "return_missing" }
  | { type: "return_tracking_updated" }
  | { type: "return_closed" }
  | { type: "rental_created" }
  | { type: "rental_updated" }
  | { type: "cart_updated" }
  | { type: "cart_abandoned" }
  | { type: "cart_converted" }
  | { type: "subscription_activated" }
  | { type: "subscription_renewed" }
  | { type: "subscription_renewal_skipped" }
  | { type: "subscription_payment_failed" }
  | { type: "subscription_payment_method_changed" }
  | { type: "subscription_paused" }
  | { type: "subscription_blocked" }
  | { type: "subscription_resumed" }
  | { type: "subscription_switched" }
  | { type: "subscription_cancellation_accepted" }
  | { type: "subscription_ended" }
  | { type: "identity_verified" }
  | { type: "identity_updated" }
  | { type: "delegate_grant_changed" }
  | { type: "messages_unsubscribed" }
  | { type: "company_updated" }
  | { type: "company_location_created" }
  | { type: "company_location_updated" }
  | { type: "company_grant_created" }
  | { type: "company_grant_updated" }
  | { type: "conversation_updated" }
  | { type: "conversation_message_received" }
  | { type: "conversation_reply_created" }
  | { type: "record_updated" }
  | { type: "record_field_updated"; watched_field_id: string }
  | { type: "any_order_created" }
  | { type: "any_order_confirmed" }
  | { type: "any_order_booking_line_created" }
  | { type: "any_order_booking_line_confirmed" }
  | { type: "any_subscription_activated" }
  | { type: "any_record_created"; collection_id: string };

export type FlowEventName = FlowEvent["type"];

export type OnUnsubscribed = "send" | "skip";

export type ExportPeriod = "yesterday" | "last_week" | "last_month" | "last_quarter" | "last_year";

export type EmailFile =
  | { type: "step"; automation_node_id: string }
  | { type: "media"; media_id: string };

export type EmailFileInput =
  | { type: "step"; node_key: string }
  | { type: "media"; media_id: string };

export type AutomationNext =
  | { type: "end" }
  | { type: "node"; automation_node_id: string };

export type AutomationNodeNextInput =
  | { type: "end" }
  | { type: "node"; node_key: string };

export type EmailRecipient =
  | { type: "party" }
  | { type: "assigned_identity" }
  | { type: "access"; access_id: string; language: string }
  | { type: "fixed_email"; email: string; language: string }
  | { type: "record_email_field"; field_id: string }
  | { type: "record_identity_field"; field_id: string };

export type PhoneRecipient =
  | { type: "party" }
  | { type: "assigned_identity" }
  | { type: "access"; access_id: string; language: string }
  | { type: "record_phone_field"; field_id: string }
  | { type: "record_identity_field"; field_id: string };

export type PushRecipient =
  | { type: "party" }
  | { type: "assigned_identity" }
  | { type: "access"; access_id: string }
  | { type: "record_identity_field"; field_id: string };

export type WebhookSecretGrace =
  | { type: "none" }
  | { type: "grace"; encrypted_secret: string; until: EpochMilliseconds };

export type AutomationTriggerName =
  | "identity_code_email"
  | "identity_code_phone"
  | "identity_channel_added_email"
  | "identity_channel_added_phone"
  | "identity_channel_removed_email"
  | "identity_channel_removed_phone"
  | "identity_pin_changed_email"
  | "identity_pin_changed_phone"
  | "identity_pin_locked_email"
  | "identity_pin_locked_phone"
  | "space_grant_invite_email"
  | "space_grant_invite_phone"
  | "delegate_grant_invite_email"
  | "delegate_grant_invite_phone"
  | "company_grant_invite_email"
  | "company_grant_invite_phone"
  | "cart_confirmation_code_email"
  | "cart_confirmation_code_phone"
  | "cart_confirmation_link_email"
  | "cart_confirmation_link_phone"
  | "offer_sent_email"
  | "offer_revised_email"
  | "order_copy_email"
  | "order_payment_link_phone"
  | "conversation_reply_email"
  | "manual"
  | "webhook_events"
  | "identity_created"
  | "identity_verified"
  | "identity_updated"
  | "identity_merged"
  | "login_refused"
  | "delegate_grant_changed"
  | "messages_unsubscribed"
  | "company_created"
  | "company_updated"
  | "company_location_created"
  | "company_location_updated"
  | "company_grant_created"
  | "company_grant_updated"
  | "company_grant_notice"
  | "cart_created"
  | "cart_updated"
  | "cart_abandoned"
  | "cart_converted"
  | "offer_reminder"
  | "order_created"
  | "order_updated"
  | "order_first_confirmed"
  | "order_confirmed"
  | "order_payment_received"
  | "order_payment_failed"
  | "order_cancelled"
  | "order_product_line_created"
  | "order_product_line_updated"
  | "order_product_line_confirmed"
  | "order_product_line_cancelled"
  | "order_booking_line_created"
  | "order_booking_line_updated"
  | "order_booking_line_confirmed"
  | "order_booking_line_moved"
  | "order_booking_line_cancelled"
  | "order_booking_line_attended"
  | "order_booking_line_no_show"
  | "order_booking_line_reminder"
  | "order_booking_line_after_visit"
  | "order_booking_line_recall"
  | "fulfillment_created"
  | "fulfillment_opened"
  | "fulfillment_held"
  | "fulfillment_released"
  | "fulfillment_assigned"
  | "fulfillment_moved"
  | "fulfillment_ready"
  | "fulfillment_dispatched"
  | "fulfillment_delivered"
  | "fulfillment_collected"
  | "fulfillment_tracking_updated"
  | "fulfillment_cancelled"
  | "return_requested"
  | "return_opened"
  | "return_approved"
  | "return_location_chosen"
  | "return_declined"
  | "return_cancelled"
  | "return_received"
  | "return_decided"
  | "return_missing"
  | "return_tracking_updated"
  | "return_closed"
  | "rental_created"
  | "rental_updated"
  | "refund_created"
  | "refund_succeeded"
  | "refund_failed"
  | "refund_needs_allocation"
  | "refund_returned"
  | "payment_hold_opened"
  | "payment_dispute_opened"
  | "payment_dispute_lost"
  | "invoice_counter_held"
  | "invoice_outside_number_waiting"
  | "invoice_outside_number_removed"
  | "invoice_issue_blocked"
  | "invoice_issued"
  | "invoice_reversed"
  | "credit_note_issued"
  | "credit_note_outside_number_removed"
  | "fiscal_receipt_done"
  | "fiscal_receipt_refused"
  | "fiscal_receipt_unknown"
  | "fiscal_receipt_deadline"
  | "fiscal_advance_open"
  | "fiscal_credit_after_receipt"
  | "fiscal_device_not_ready"
  | "fiscal_certificate_expiring"
  | "subscription_activated"
  | "subscription_renewal_upcoming"
  | "subscription_renewed"
  | "subscription_renewal_skipped"
  | "subscription_renewal_waiting"
  | "subscription_payment_failed"
  | "subscription_payment_method_changed"
  | "subscription_paused"
  | "subscription_blocked"
  | "subscription_resumed"
  | "subscription_switched"
  | "subscription_cancellation_accepted"
  | "subscription_ended"
  | "subscription_action_required"
  | "conversation_created"
  | "conversation_updated"
  | "conversation_message_received"
  | "conversation_reply_created"
  | "conversation_message_notice"
  | "conversation_message_alert"
  | "record_created"
  | "record_updated"
  | "record_field_updated"
  | "record_publication_failed"
  | "action_logged"
  | "daily_overview"
  | "daily_schedule"
  | "weekly_schedule"
  | "monthly_schedule"
  | "identity_batch_manual"
  | "identity_batch_scheduled"
  | "identity_batch_daily"
  | "identity_batch_weekly"
  | "identity_batch_monthly";

export type VisitTriggerFilter = { type: "services"; booking_service_ids: string[] };

type AutomationTriggerNodeVariants<TargetField extends Record<string, string>> =
  | ({ type: "identity_code_email" } & TargetField)
  | ({ type: "identity_code_phone" } & TargetField)
  | ({ type: "identity_channel_added_email" } & TargetField)
  | ({ type: "identity_channel_added_phone" } & TargetField)
  | ({ type: "identity_channel_removed_email" } & TargetField)
  | ({ type: "identity_channel_removed_phone" } & TargetField)
  | ({ type: "identity_pin_changed_email" } & TargetField)
  | ({ type: "identity_pin_changed_phone" } & TargetField)
  | ({ type: "identity_pin_locked_email" } & TargetField)
  | ({ type: "identity_pin_locked_phone" } & TargetField)
  | ({ type: "space_grant_invite_email" } & TargetField)
  | ({ type: "space_grant_invite_phone" } & TargetField)
  | ({ type: "delegate_grant_invite_email" } & TargetField)
  | ({ type: "delegate_grant_invite_phone" } & TargetField)
  | ({ type: "company_grant_invite_email" } & TargetField)
  | ({ type: "company_grant_invite_phone" } & TargetField)
  | ({ type: "cart_confirmation_code_email" } & TargetField)
  | ({ type: "cart_confirmation_code_phone" } & TargetField)
  | ({ type: "cart_confirmation_link_email" } & TargetField)
  | ({ type: "cart_confirmation_link_phone" } & TargetField)
  | ({ type: "offer_sent_email" } & TargetField)
  | ({ type: "offer_revised_email" } & TargetField)
  | ({ type: "order_copy_email" } & TargetField)
  | ({ type: "order_payment_link_phone" } & TargetField)
  | ({ type: "conversation_reply_email" } & TargetField)
  | ({ type: "manual" } & TargetField)
  | ({ type: "webhook_events"; events: WebhookEvent[] } & TargetField)
  | ({ type: "identity_created"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "identity_verified"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "identity_updated"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "identity_merged"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "delegate_grant_changed"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "messages_unsubscribed"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "company_created"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "company_updated"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "company_location_created"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "company_location_updated"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "company_grant_created"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "company_grant_updated"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "company_grant_notice"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "cart_created"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "cart_updated"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "cart_abandoned"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "cart_converted"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "offer_reminder"; after: Days; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "order_created"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "order_updated"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "order_first_confirmed"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "order_confirmed"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "order_payment_received"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "order_payment_failed"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "order_cancelled"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "order_product_line_created"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "order_product_line_updated"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "order_product_line_confirmed"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "order_product_line_cancelled"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "order_booking_line_created"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "order_booking_line_updated"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "order_booking_line_confirmed"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "order_booking_line_moved"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "order_booking_line_cancelled"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "order_booking_line_attended"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "order_booking_line_no_show"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({
      type: "order_booking_line_reminder";
      before: Duration;
      filters: VisitTriggerFilter[];
      exit_on: FlowEvent[];
      reentry: FlowReentry;
    } & TargetField)
  | ({
      type: "order_booking_line_after_visit";
      after: Duration;
      filters: VisitTriggerFilter[];
      exit_on: FlowEvent[];
      reentry: FlowReentry;
    } & TargetField)
  | ({
      type: "order_booking_line_recall";
      after: Days;
      filters: VisitTriggerFilter[];
      exit_on: FlowEvent[];
      reentry: FlowReentry;
    } & TargetField)
  | ({ type: "fulfillment_created"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "fulfillment_opened"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "fulfillment_held"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "fulfillment_released"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "fulfillment_assigned"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "fulfillment_moved"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "fulfillment_ready"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "fulfillment_dispatched"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "fulfillment_delivered"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "fulfillment_collected"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "fulfillment_tracking_updated"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "fulfillment_cancelled"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "return_requested"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "return_opened"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "return_approved"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "return_location_chosen"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "return_declined"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "return_cancelled"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "return_received"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "return_decided"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "return_missing"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "return_tracking_updated"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "return_closed"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "rental_created"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "rental_updated"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "refund_created"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "refund_succeeded"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "refund_failed"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "refund_needs_allocation"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "refund_returned"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "payment_hold_opened"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "payment_dispute_opened"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "payment_dispute_lost"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "invoice_counter_held"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "invoice_outside_number_waiting"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "invoice_outside_number_removed"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "invoice_issue_blocked"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "invoice_issued"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "invoice_reversed"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "credit_note_issued"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "credit_note_outside_number_removed"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "fiscal_receipt_done"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "fiscal_receipt_refused"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "fiscal_receipt_unknown"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "fiscal_receipt_deadline"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "fiscal_advance_open"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "fiscal_credit_after_receipt"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "fiscal_device_not_ready"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "fiscal_certificate_expiring"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "login_refused"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "subscription_activated"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "subscription_renewal_upcoming"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "subscription_renewed"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "subscription_renewal_skipped"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "subscription_renewal_waiting"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "subscription_payment_failed"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "subscription_payment_method_changed"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "subscription_paused"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "subscription_blocked"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "subscription_resumed"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "subscription_switched"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "subscription_cancellation_accepted"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "subscription_ended"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "subscription_action_required"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "conversation_created"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "conversation_updated"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "conversation_message_received"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "conversation_reply_created"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "conversation_message_notice"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "conversation_message_alert"; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "record_created"; collection_id: string; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "record_updated"; collection_id: string; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({
      type: "record_field_updated";
      collection_id: string;
      watched_field_id: string;
      exit_on: FlowEvent[];
      reentry: FlowReentry;
    } & TargetField)
  | ({ type: "record_publication_failed"; collection_id: string; exit_on: FlowEvent[]; reentry: FlowReentry } & TargetField)
  | ({
      type: "action_logged";
      action_key: OptionalText;
      exit_on: FlowEvent[];
      reentry: FlowReentry;
    } & TargetField)
  | ({ type: "daily_overview"; timezone: string; at: Duration } & TargetField)
  | ({ type: "daily_schedule"; timezone: string; at: Duration } & TargetField)
  | ({ type: "weekly_schedule"; weekday: Weekday; timezone: string; at: Duration } & TargetField)
  | ({ type: "monthly_schedule"; day: number; timezone: string; at: Duration } & TargetField)
  | ({ type: "identity_batch_manual"; conditions: IdentityCondition[] } & TargetField)
  | ({ type: "identity_batch_scheduled"; send_at: EpochMilliseconds; conditions: IdentityCondition[] } & TargetField)
  | ({ type: "identity_batch_daily"; timezone: string; at: Duration; conditions: IdentityCondition[] } & TargetField)
  | ({
      type: "identity_batch_weekly";
      weekday: Weekday;
      timezone: string;
      at: Duration;
      conditions: IdentityCondition[];
    } & TargetField)
  | ({ type: "identity_batch_monthly"; day: number; timezone: string; at: Duration; conditions: IdentityCondition[] } & TargetField);

type AutomationWaitNodeTypeName =
  | "wait_for_order_updated"
  | "wait_for_order_confirmed"
  | "wait_for_order_payment_received"
  | "wait_for_order_payment_failed"
  | "wait_for_order_cancelled"
  | "wait_for_order_booking_line_created"
  | "wait_for_order_booking_line_updated"
  | "wait_for_order_booking_line_confirmed"
  | "wait_for_order_booking_line_moved"
  | "wait_for_order_booking_line_attended"
  | "wait_for_order_booking_line_no_show"
  | "wait_for_order_booking_line_cancelled"
  | "wait_for_order_product_line_created"
  | "wait_for_order_product_line_updated"
  | "wait_for_order_product_line_confirmed"
  | "wait_for_order_product_line_cancelled"
  | "wait_for_refund_created"
  | "wait_for_refund_succeeded"
  | "wait_for_refund_failed"
  | "wait_for_invoice_issued"
  | "wait_for_invoice_reversed"
  | "wait_for_invoice_outside_number_removed"
  | "wait_for_credit_note_issued"
  | "wait_for_credit_note_outside_number_removed"
  | "wait_for_fiscal_receipt_done"
  | "wait_for_fiscal_receipt_refused"
  | "wait_for_fiscal_receipt_unknown"
  | "wait_for_fulfillment_created"
  | "wait_for_fulfillment_opened"
  | "wait_for_fulfillment_held"
  | "wait_for_fulfillment_released"
  | "wait_for_fulfillment_assigned"
  | "wait_for_fulfillment_moved"
  | "wait_for_fulfillment_ready"
  | "wait_for_fulfillment_dispatched"
  | "wait_for_fulfillment_delivered"
  | "wait_for_fulfillment_collected"
  | "wait_for_fulfillment_tracking_updated"
  | "wait_for_fulfillment_cancelled"
  | "wait_for_return_requested"
  | "wait_for_return_opened"
  | "wait_for_return_approved"
  | "wait_for_return_location_chosen"
  | "wait_for_return_declined"
  | "wait_for_return_cancelled"
  | "wait_for_return_received"
  | "wait_for_return_decided"
  | "wait_for_return_missing"
  | "wait_for_return_tracking_updated"
  | "wait_for_return_closed"
  | "wait_for_rental_created"
  | "wait_for_rental_updated"
  | "wait_for_cart_updated"
  | "wait_for_cart_abandoned"
  | "wait_for_cart_converted"
  | "wait_for_subscription_activated"
  | "wait_for_subscription_renewed"
  | "wait_for_subscription_renewal_skipped"
  | "wait_for_subscription_payment_failed"
  | "wait_for_subscription_payment_method_changed"
  | "wait_for_subscription_paused"
  | "wait_for_subscription_blocked"
  | "wait_for_subscription_resumed"
  | "wait_for_subscription_switched"
  | "wait_for_subscription_cancellation_accepted"
  | "wait_for_subscription_ended"
  | "wait_for_identity_verified"
  | "wait_for_identity_updated"
  | "wait_for_delegate_grant_changed"
  | "wait_for_messages_unsubscribed"
  | "wait_for_company_updated"
  | "wait_for_company_location_created"
  | "wait_for_company_location_updated"
  | "wait_for_company_grant_created"
  | "wait_for_company_grant_updated"
  | "wait_for_conversation_updated"
  | "wait_for_conversation_message_received"
  | "wait_for_conversation_reply_created"
  | "wait_for_record_updated"
  | "wait_for_any_order_created"
  | "wait_for_any_order_confirmed"
  | "wait_for_any_order_booking_line_created"
  | "wait_for_any_order_booking_line_confirmed"
  | "wait_for_any_subscription_activated";

type AutomationWaitVariants<Next> = {
  [K in AutomationWaitNodeTypeName]: {
    type: K;
    timeout: Duration;
    matched: Next;
    timed_out: Next;
  };
}[AutomationWaitNodeTypeName];

type AutomationSharedStepVariants<Next, File = EmailFile> =
  | { type: "delay"; duration: Duration; next: Next }
  | AutomationWaitVariants<Next>
  | {
      type: "wait_for_record_field_updated";
      watched_field_id: string;
      timeout: Duration;
      matched: Next;
      timed_out: Next;
    }
  | {
      type: "wait_for_any_record_created";
      collection_id: string;
      timeout: Duration;
      matched: Next;
      timed_out: Next;
    }
  | {
      type: "branch_working_hours";
      timezone: string;
      hours: WeeklyHours;
      open: Next;
      closed: Next;
    }
  | { type: "branch_record"; conditions: RecordCondition[]; yes: Next; no: Next }
  | { type: "branch_identity"; conditions: IdentityCondition[]; yes: Next; no: Next }
  | { type: "branch_json"; conditions: JsonCondition[]; yes: Next; no: Next }
  | { type: "export_invoices"; period: ExportPeriod; next: Next }
  | { type: "export_payments"; period: ExportPeriod; next: Next }
  | {
      type: "send_email";
      recipients: EmailRecipient[];
      email: EmailTemplate;
      files: File[];
      on_unsubscribed: OnUnsubscribed;
      next: Next;
    }
  | {
      type: "send_phone";
      recipients: PhoneRecipient[];
      phone: PhoneTemplate;
      on_unsubscribed: OnUnsubscribed;
      next: Next;
    }
  | { type: "send_push"; recipients: PushRecipient[]; push: PushTemplate; on_unsubscribed: OnUnsubscribed; next: Next }
  | {
      type: "call_http";
      requests: Record<string, HttpCall>;
      timeout: Duration;
      on_success: Next;
      on_failure: Next;
    }
  | {
      type: "call_ai";
      model: AiModel;
      system_prompt: OptionalText;
      prompt: string;
      response_format: AiResponseFormat;
      max_tokens: number;
      timeout: Duration;
      on_success: Next;
      on_failure: Next;
    }
  | { type: "transform_json"; fields: Record<string, JsonTransformValue>; next: Next };

export type AutomationNodeType =
  | AutomationTriggerNodeVariants<{ next_node_id: string }>
  | AutomationSharedStepVariants<AutomationNext>
  | {
      type: "send_webhook";
      encrypted_url: string;
      encrypted_headers: Record<string, string>;
      encrypted_secret: string;
      previous_secret: WebhookSecretGrace;
      residency: DataResidency;
    };

export type AutomationNodeTypeName = AutomationNodeType["type"];

export type AutomationNodeTypeInput =
  | AutomationTriggerNodeVariants<{ node_key: string }>
  | AutomationSharedStepVariants<AutomationNodeNextInput, EmailFileInput>
  | {
      type: "send_webhook";
      url: string;
      headers: Record<string, SecretInput>;
      secret: SecretInput;
      residency: DataResidency;
    };

export interface AutomationNode {
  id: string;
  space_id: string;
  automation_id: string;
  key: string;
  type: AutomationNodeType;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface AutomationNodeInput {
  key: string;
  type: AutomationNodeTypeInput;
}

export interface Automation {
  id: string;
  space_id: string;
  key: string;
  name: string;
  type: AutomationType;
  status: AutomationStatus;
  nodes: AutomationNode[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type OptionalParty =
  | { type: "none" }
  | { type: "identity"; identity_id: string }
  | { type: "company"; company_id: string }
  | { type: "company_location"; company_location_id: string };

export type AutomationSubject =
  | { type: "manual"; party: OptionalParty; input: string; http_depth: number }
  | { type: "scheduled"; at: EpochMilliseconds }
  | { type: "identity_batch" }
  | { type: "identity"; identity_id: string }
  | { type: "identity_channel_changed"; identity_id: string; address: ProvedChannel }
  | { type: "identity_pin_changed"; identity_id: string }
  | { type: "access_invite"; grant_id: string }
  | { type: "company_grant"; grant_id: string; company_id: string; identity_id: string }
  | { type: "delegate_grant"; grant_id: string; identity_id: string; delegate_identity_id: string }
  | { type: "cart"; cart_id: string; party: Party }
  | { type: "order"; order_id: string; party: Party; notify_party: boolean }
  | {
      type: "booking_line";
      order_id: string;
      order_line_id: string;
      party: Party;
      notify_party: boolean;
      notify_space: boolean;
    }
  | { type: "fulfillment"; fulfillment_id: string; order_id: string; party: Party; notify_party: boolean }
  | { type: "order_return"; return_id: string; order_id: string; party: Party; notify_party: boolean }
  | { type: "rental_return"; return_id: string; grant_id: string; party: Party; notify_party: boolean }
  | { type: "payment_dispute"; payment_id: string; order_id: string; party: Party; stripe_dispute_id: string }
  | { type: "refund"; refund_id: string; order_id: string; party: Party; notify_party: boolean }
  | { type: "invoice"; order_invoice_id: string; order_id: string; party: Party }
  | { type: "fiscal_receipt"; fiscal_receipt_id: string; order_id: string; party: Party }
  | { type: "fiscal_device"; fiscal_device_id: string; order_id: string; payment_id: string; party: Party }
  | { type: "provider"; provider_id: string }
  | { type: "subscription"; grant_id: string; party: Party; notify_party: boolean }
  | { type: "subscription_renewal_order"; grant_id: string; order_id: string; party: Party }
  | { type: "record"; collection_id: string; record_id: string; language: OptionalLanguage }
  | {
      type: "conversation_message_notice";
      conversation_id: string;
      conversation_message_id: string;
      identity_id: string;
    }
  | {
      type: "conversation_message_alert";
      conversation_id: string;
      conversation_message: { type: "none" } | { type: "message"; conversation_message_id: string };
    }
  | { type: "payment"; payment_id: string; order_id: string; party: Party; notify_party: boolean }
  | { type: "product_line"; order_id: string; order_line_id: string; party: Party; notify_party: boolean }
  | { type: "rental"; rental_id: string; grant_id: string; party: Party }
  | { type: "company"; company_id: string }
  | { type: "company_location"; company_id: string; company_location_id: string }
  | { type: "conversation"; conversation_id: string; party: OptionalParty }
  | { type: "conversation_message"; conversation_id: string; conversation_message_id: string; party: OptionalParty }
  | { type: "action"; action_id: string; identity_id: string };

export interface AiUsage {
  input_tokens: number;
  cache_read_tokens: number;
  output_tokens: number;
}

export type AutomationFailure =
  | { type: "number_missing"; key: string }
  | { type: "boolean_missing"; key: string }
  | { type: "render_failed"; key: string }
  | { type: "output_too_large" }
  | { type: "order_history_limit" }
  | { type: "file_too_large" }
  | { type: "media_limit_reached" }
  | { type: "lease_expired" }
  | { type: "sender_unavailable" }
  | { type: "login_refused" }
  | { type: "parent_login_not_in_plan" }
  | { type: "month_limit_exceeded" }
  | { type: "message_budget_reached" }
  | { type: "provider_monthly_quota_used_up" }
  | { type: "still_sending" };

export type AiFailure =
  | { type: "provider_unavailable" }
  | { type: "residency_refused" }
  | { type: "spend_limit_exceeded" }
  | { type: "render_failed" }
  | { type: "credential_mismatch" }
  | { type: "timeout" }
  | { type: "not_started" }
  | { type: "lease_expired" }
  | { type: "refused" }
  | { type: "max_tokens" }
  | { type: "invalid_json" }
  | { type: "no_answer" }
  | { type: "output_too_large" };

export type HttpFailure =
  | { type: "connection_required" }
  | { type: "provider_not_found" }
  | { type: "provider_unavailable" }
  | { type: "provider_type_mismatch" }
  | { type: "render_failed" }
  | { type: "invalid_header" }
  | { type: "address_blocked" }
  | { type: "address_unresolved" }
  | { type: "timeout" }
  | { type: "request_failed" }
  | { type: "refused"; status: number }
  | { type: "response_read_failed" }
  | { type: "output_too_large" }
  | { type: "lease_expired" };

export type AutomationOutput =
  | { type: "json"; automation_node_id: string; json: unknown }
  | { type: "email"; automation_node_id: string; template: EmailTemplate }
  | { type: "ai_text"; automation_node_id: string; text: string }
  | { type: "ai_json"; automation_node_id: string; json: unknown }
  | { type: "ai_failed"; automation_node_id: string; reason: AiFailure }
  | { type: "http_text"; automation_node_id: string; request_key: string; status: number; text: string }
  | { type: "http_json"; automation_node_id: string; request_key: string; status: number; json: unknown }
  | { type: "http_failed"; automation_node_id: string; request_key: string; reason: HttpFailure }
  | { type: "file"; automation_node_id: string; media_id: string; rows: number };

export type IdentityBatchHeldReason =
  | { type: "space_unavailable" }
  | { type: "sender_unavailable" }
  | { type: "login_refused" }
  | { type: "parent_login_not_in_plan" }
  | { type: "month_limit_exceeded" }
  | { type: "message_budget_reached" }
  | { type: "provider_monthly_quota_used_up" };

export type AutomationRunStatus =
  | { type: "identity_batch_sending"; cursor: OptionalText }
  | { type: "identity_batch_held"; cursor: OptionalText; reason: IdentityBatchHeldReason; since: EpochMilliseconds }
  | {
      type: "running_external";
      automation_node_id: string;
      claim_id: string;
      lease_until: EpochMilliseconds;
    }
  | { type: "waiting"; automation_node_id: string; wake_at: EpochMilliseconds }
  | { type: "waiting_for_event"; automation_node_id: string; timeout_at: EpochMilliseconds }
  | { type: "completed"; at: EpochMilliseconds }
  | { type: "exit_event"; event: FlowEvent; at: EpochMilliseconds }
  | { type: "automation_updated"; at: EpochMilliseconds }
  | { type: "automation_deleted"; at: EpochMilliseconds }
  | { type: "identity_merged"; at: EpochMilliseconds }
  | { type: "space_unavailable"; at: EpochMilliseconds }
  | { type: "cancelled_by_space"; at: EpochMilliseconds }
  | { type: "failed"; automation_node_id: string; reason: AutomationFailure; at: EpochMilliseconds };

export type AiToken =
  | { type: "input"; model: string; count: number }
  | { type: "cache_write"; model: string; count: number }
  | { type: "cache_read"; model: string; count: number }
  | { type: "output"; model: string; count: number };

export interface AutomationRun {
  id: string;
  space_id: string;
  automation_id: string;
  trigger_node_id: string;
  subject: AutomationSubject;
  status: AutomationRunStatus;
  outputs: AutomationOutput[];
  queued_count: number;
  refused_count: number;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type AutomationRunRef =
  | { type: "none" }
  | { type: "run"; automation_run_id: string };

export type AutomationStarterWording =
  | { type: "email"; content: EmailContent }
  | { type: "phone"; content: PhoneContent }
  | { type: "push"; content: PushContent }
  | { type: "none" };

export interface AutomationStarter {
  automation_type: AutomationType;
  trigger_type: AutomationTriggerName;
  name: string;
  wording: AutomationStarterWording;
  allowed_fields: string[];
  list_fields: string[];
}

export type AutomationPhonePreviewChannel =
  | { type: "viber"; text: string }
  | { type: "whats_app"; text: string }
  | { type: "sms"; text: string };

export type AutomationPreview =
  | { type: "email"; language: string; subject: string; html: string; text: string }
  | { type: "phone"; language: string; channels: AutomationPhonePreviewChannel[] };

export type AutomationUnsubscribeResult = "unsubscribed";

export interface AutomationUnsubscribeResponse {
  result: AutomationUnsubscribeResult;
}

export interface AutomationChannelFields {
  allowed_fields: string[];
  list_fields: string[];
}

export interface AutomationFields {
  email: AutomationChannelFields;
  phone: AutomationChannelFields;
}

export interface FindAutomationsParams {
  space_id: string;
  types?: AutomationType[];
  statuses?: AutomationSwitch[];
  search?: string;
  limit?: number;
  cursor?: string | null;
}

export interface AutomationFindParams extends FindAutomationsParams {
  index: string;
}

export interface FindAutomationRunsParams {
  space_id: string;
  automation_id?: string;
  limit?: number;
  cursor?: string | null;
}

export interface AutomationRunFindParams extends FindAutomationRunsParams {
  index: string;
}

export interface FindAutomationStartersParams {
  space_id: string;
}

export interface GetAutomationFieldsParams {
  space_id: string;
}

export interface GetAutomationParams {
  space_id: string;
  id: string;
}

export interface GetAutomationByKeyParams {
  space_id: string;
  key: string;
}

export interface GetAutomationRunParams {
  space_id: string;
  run_id: string;
}

export interface CancelAutomationRunParams {
  space_id: string;
  run_id: string;
}

export interface CreateAutomationParams {
  space_id: string;
  id: string;
  key: string;
  name: string;
  type: AutomationType;
  status: AutomationSwitch;
  nodes: AutomationNodeInput[];
}

export interface UpdateAutomationParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key: string;
  name: string;
  status: AutomationSwitch;
  nodes: AutomationNodeInput[];
}

export interface DeleteAutomationParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface PreviewAutomationParams {
  space_id: string;
  id: string;
  node_key: string;
  language: string;
}

export interface TestAutomationNodeParams {
  space_id: string;
  automation_id: string;
  id: string;
  node_key: string;
  language: string;
}

export interface TestAutomationFunctionParams {
  space_id: string;
  automation_id: string;
  input: unknown;
  party?: OptionalParty;
}

export type TestAutomationParams = TestAutomationNodeParams | TestAutomationFunctionParams;

export interface RunAutomationParams {
  space_id: string;
  automation_id: string;
  id?: string;
  input: unknown;
  party?: OptionalParty;
  challenge_token?: string;
}

export type RunAutomationResult =
  | { type: "no_output" }
  | { type: "output"; json: unknown }
  | { type: "run"; run: AutomationRun };

export type RunAutomationResultDetail = RunAutomationResult;

export interface FunctionRunResult {
  result: RunAutomationResult;
  outputs: AutomationOutput[];
}

export interface UnsubscribeAutomationParams {
  token: string;
}

export interface SendBookingReminderParams {
  space_id: string;
  order_id: string;
  order_booking_line_id: string;
  automation_node_id: string;
}
