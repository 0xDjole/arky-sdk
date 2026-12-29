import type { OptionalText, SecretInput } from "./common";
import type { EmailContent, PhoneContent, PushContent } from "./notification";
import type { RecordCondition } from "./permission";
import type { Weekday, WeeklyHours } from "./product";
import type { Days, Duration, EpochMilliseconds } from "./time";
import type { WebhookEvent } from "./webhook";

export type AutomationType = "transactional" | "flow" | "function" | "identity_batch" | "webhook";

export type AutomationStatus =
  | { type: "draft" }
  | { type: "active"; since: EpochMilliseconds }
  | { type: "paused" };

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
  | { type: "ordered_product"; product_id: string }
  | { type: "booked_service"; booking_service_id: string }
  | { type: "ordered_within"; within: Days; timezone: string }
  | { type: "not_ordered_within"; within: Days; timezone: string };

export type JsonCondition =
  | { type: "equals"; path: string; json: string }
  | { type: "not_equals"; path: string; json: string }
  | { type: "greater_than"; path: string; value: number }
  | { type: "less_than"; path: string; value: number }
  | { type: "contains"; path: string; value: string }
  | { type: "exists"; path: string }
  | { type: "is_true"; path: string }
  | { type: "is_false"; path: string };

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

export type FlowReentry = "once_while_active" | "always";

export type FlowExitEvent =
  | { type: "order_confirmed" }
  | { type: "order_cancelled" }
  | { type: "booking_moved" }
  | { type: "booking_cancelled" }
  | { type: "subscription_cancelled" }
  | { type: "record_created"; collection_id: string }
  | { type: "unsubscribed" };

export type FlowExitEventName = FlowExitEvent["type"];

export type AutomationNext =
  | { type: "end" }
  | { type: "node"; automation_node_id: string };

export type AutomationNodeNextInput =
  | { type: "end" }
  | { type: "node"; node_key: string };

export type EmailRecipient =
  | { type: "subject" }
  | { type: "assigned_identity" }
  | { type: "access"; access_id: string; language: string }
  | { type: "fixed_email"; email: string; language: string }
  | { type: "record_email_field"; field_id: string };

export type PhoneRecipient =
  | { type: "subject" }
  | { type: "assigned_identity" }
  | { type: "access"; access_id: string; language: string }
  | { type: "record_phone_field"; field_id: string };

export type PushRecipient =
  | { type: "subject" }
  | { type: "assigned_identity" }
  | { type: "access"; access_id: string };

export type WebhookSecretGrace =
  | { type: "none" }
  | { type: "grace"; encrypted_secret: string; until: EpochMilliseconds };

export type AutomationTriggerName =
  | "identity_code_email"
  | "identity_code_phone"
  | "identity_channel_changed_email"
  | "identity_channel_changed_phone"
  | "identity_pin_locked_email"
  | "identity_pin_locked_phone"
  | "space_identity_access_invite_email"
  | "space_identity_access_invite_phone"
  | "identity_access_invite_email"
  | "identity_access_invite_phone"
  | "company_identity_access_invite_email"
  | "company_identity_access_invite_phone"
  | "cart_confirmation_code_email"
  | "cart_confirmation_code_phone"
  | "cart_confirmation_link_email"
  | "cart_confirmation_link_phone"
  | "offer_sent_email"
  | "offer_revised_email"
  | "order_receipt_email"
  | "order_payment_link_phone"
  | "conversation_reply_email"
  | "manual"
  | "webhook_events"
  | "identity_created"
  | "identity_access_changed"
  | "company_identity_access_notice"
  | "cart_abandoned"
  | "offer_reminder"
  | "order_created"
  | "order_first_confirmed"
  | "order_confirmed"
  | "order_cancelled"
  | "order_booking_line_confirmed"
  | "order_booking_line_moved"
  | "order_booking_line_cancelled"
  | "order_booking_line_attended"
  | "order_booking_line_no_show"
  | "order_booking_line_reminder"
  | "order_booking_line_after_visit"
  | "order_booking_line_recall"
  | "fulfillment_ready"
  | "fulfillment_dispatched"
  | "fulfillment_delivered"
  | "return_requested"
  | "return_approved"
  | "return_declined"
  | "refund_succeeded"
  | "payment_refund_needs_allocation"
  | "payment_refund_returned"
  | "payment_dispute_lost"
  | "invoice_counter_held"
  | "invoice_outside_number_waiting"
  | "invoice_issue_blocked"
  | "fiscal_receipt_refused"
  | "fiscal_receipt_unknown"
  | "fiscal_receipt_deadline"
  | "fiscal_advance_open"
  | "fiscal_credit_after_receipt"
  | "fiscal_device_not_ready"
  | "fiscal_certificate_expiring"
  | "subscription_renewal_upcoming"
  | "subscription_payment_failed"
  | "subscription_cancellation_accepted"
  | "subscription_action_required"
  | "conversation_message_notice"
  | "conversation_message_alert"
  | "record_created"
  | "record_updated"
  | "record_field_updated"
  | "daily_overview"
  | "daily_schedule"
  | "weekly_schedule"
  | "monthly_schedule"
  | "identity_batch_manual"
  | "identity_batch_scheduled"
  | "identity_batch_daily"
  | "identity_batch_weekly"
  | "identity_batch_monthly";

type AutomationTriggerNodeVariants<TargetField extends Record<string, string>> =
  | ({ type: "identity_code_email" } & TargetField)
  | ({ type: "identity_code_phone" } & TargetField)
  | ({ type: "identity_channel_changed_email" } & TargetField)
  | ({ type: "identity_channel_changed_phone" } & TargetField)
  | ({ type: "identity_pin_locked_email" } & TargetField)
  | ({ type: "identity_pin_locked_phone" } & TargetField)
  | ({ type: "space_identity_access_invite_email" } & TargetField)
  | ({ type: "space_identity_access_invite_phone" } & TargetField)
  | ({ type: "identity_access_invite_email" } & TargetField)
  | ({ type: "identity_access_invite_phone" } & TargetField)
  | ({ type: "company_identity_access_invite_email" } & TargetField)
  | ({ type: "company_identity_access_invite_phone" } & TargetField)
  | ({ type: "cart_confirmation_code_email" } & TargetField)
  | ({ type: "cart_confirmation_code_phone" } & TargetField)
  | ({ type: "cart_confirmation_link_email" } & TargetField)
  | ({ type: "cart_confirmation_link_phone" } & TargetField)
  | ({ type: "offer_sent_email" } & TargetField)
  | ({ type: "offer_revised_email" } & TargetField)
  | ({ type: "order_receipt_email" } & TargetField)
  | ({ type: "order_payment_link_phone" } & TargetField)
  | ({ type: "conversation_reply_email" } & TargetField)
  | ({ type: "manual" } & TargetField)
  | ({ type: "webhook_events"; events: WebhookEvent[] } & TargetField)
  | ({ type: "identity_created"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "identity_access_changed"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "company_identity_access_notice"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "cart_abandoned"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "offer_reminder"; after: Days; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "order_created"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "order_first_confirmed"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "order_confirmed"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "order_cancelled"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "order_booking_line_confirmed"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "order_booking_line_moved"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "order_booking_line_cancelled"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "order_booking_line_attended"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "order_booking_line_no_show"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({
      type: "order_booking_line_reminder";
      before: Duration;
      exit_on: FlowExitEvent[];
      reentry: FlowReentry;
    } & TargetField)
  | ({
      type: "order_booking_line_reminder_for_services";
      before: Duration;
      booking_service_ids: string[];
      exit_on: FlowExitEvent[];
      reentry: FlowReentry;
    } & TargetField)
  | ({
      type: "order_booking_line_after_visit";
      after: Duration;
      exit_on: FlowExitEvent[];
      reentry: FlowReentry;
    } & TargetField)
  | ({
      type: "order_booking_line_after_visit_for_services";
      after: Duration;
      booking_service_ids: string[];
      exit_on: FlowExitEvent[];
      reentry: FlowReentry;
    } & TargetField)
  | ({
      type: "order_booking_line_recall";
      after_visit: Days;
      exit_on: FlowExitEvent[];
      reentry: FlowReentry;
    } & TargetField)
  | ({
      type: "order_booking_line_recall_for_services";
      after_visit: Days;
      booking_service_ids: string[];
      exit_on: FlowExitEvent[];
      reentry: FlowReentry;
    } & TargetField)
  | ({ type: "fulfillment_ready"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "fulfillment_dispatched"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "fulfillment_delivered"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "return_requested"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "return_approved"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "return_declined"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "refund_succeeded"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "payment_refund_needs_allocation"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "payment_refund_returned"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "payment_dispute_lost"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "invoice_counter_held"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "invoice_outside_number_waiting"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "invoice_issue_blocked"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "fiscal_receipt_refused"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "fiscal_receipt_unknown"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "fiscal_receipt_deadline"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "fiscal_advance_open"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "fiscal_credit_after_receipt"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "fiscal_device_not_ready"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "fiscal_certificate_expiring"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "subscription_renewal_upcoming"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "subscription_payment_failed"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "subscription_cancellation_accepted"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "subscription_action_required"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "conversation_message_notice"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "conversation_message_alert"; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "record_created"; collection_id: string; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({ type: "record_updated"; collection_id: string; exit_on: FlowExitEvent[]; reentry: FlowReentry } & TargetField)
  | ({
      type: "record_field_updated";
      collection_id: string;
      watched_field_id: string;
      exit_on: FlowExitEvent[];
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

export type AutomationNodeType =
  | AutomationTriggerNodeVariants<{ automation_node_id: string }>
  | { type: "delay"; duration: Duration; next: AutomationNext }
  | { type: "wait_for_order_confirmed"; timeout: Duration; matched: AutomationNext; timed_out: AutomationNext }
  | { type: "wait_for_order_cancelled"; timeout: Duration; matched: AutomationNext; timed_out: AutomationNext }
  | { type: "wait_for_booking_moved"; timeout: Duration; matched: AutomationNext; timed_out: AutomationNext }
  | { type: "wait_for_booking_cancelled"; timeout: Duration; matched: AutomationNext; timed_out: AutomationNext }
  | { type: "wait_for_subscription_cancelled"; timeout: Duration; matched: AutomationNext; timed_out: AutomationNext }
  | {
      type: "wait_for_record_created";
      collection_id: string;
      timeout: Duration;
      matched: AutomationNext;
      timed_out: AutomationNext;
    }
  | { type: "wait_for_unsubscribed"; timeout: Duration; matched: AutomationNext; timed_out: AutomationNext }
  | {
      type: "branch_working_hours";
      timezone: string;
      hours: WeeklyHours;
      open: AutomationNext;
      closed: AutomationNext;
    }
  | { type: "branch_record"; conditions: RecordCondition[]; yes: AutomationNext; no: AutomationNext }
  | { type: "branch_identity"; conditions: IdentityCondition[]; yes: AutomationNext; no: AutomationNext }
  | { type: "branch_json"; conditions: JsonCondition[]; yes: AutomationNext; no: AutomationNext }
  | { type: "send_email"; recipients: EmailRecipient[]; email: EmailTemplate; next: AutomationNext }
  | { type: "send_phone"; recipients: PhoneRecipient[]; phone: PhoneTemplate; next: AutomationNext }
  | { type: "send_push"; recipients: PushRecipient[]; push: PushTemplate; next: AutomationNext }
  | {
      type: "send_webhook";
      encrypted_url: string;
      encrypted_headers: Record<string, string>;
      encrypted_secret: string;
      previous_secret: WebhookSecretGrace;
    }
  | {
      type: "call_http";
      requests: Record<string, HttpCall>;
      timeout: Duration;
      on_success: AutomationNext;
      on_failure: AutomationNext;
    }
  | {
      type: "call_ai";
      model: AiModel;
      system_prompt: OptionalText;
      prompt: string;
      response_format: AiResponseFormat;
      max_tokens: number;
      timeout: Duration;
      on_success: AutomationNext;
      on_failure: AutomationNext;
    }
  | { type: "transform_json"; fields: Record<string, JsonTransformValue>; next: AutomationNext };

export type AutomationNodeTypeName = AutomationNodeType["type"];

export type AutomationNodeTypeInput =
  | AutomationTriggerNodeVariants<{ node_key: string }>
  | { type: "delay"; duration: Duration; next: AutomationNodeNextInput }
  | {
      type: "wait_for_order_confirmed";
      timeout: Duration;
      matched: AutomationNodeNextInput;
      timed_out: AutomationNodeNextInput;
    }
  | {
      type: "wait_for_order_cancelled";
      timeout: Duration;
      matched: AutomationNodeNextInput;
      timed_out: AutomationNodeNextInput;
    }
  | {
      type: "wait_for_booking_moved";
      timeout: Duration;
      matched: AutomationNodeNextInput;
      timed_out: AutomationNodeNextInput;
    }
  | {
      type: "wait_for_booking_cancelled";
      timeout: Duration;
      matched: AutomationNodeNextInput;
      timed_out: AutomationNodeNextInput;
    }
  | {
      type: "wait_for_subscription_cancelled";
      timeout: Duration;
      matched: AutomationNodeNextInput;
      timed_out: AutomationNodeNextInput;
    }
  | {
      type: "wait_for_record_created";
      collection_id: string;
      timeout: Duration;
      matched: AutomationNodeNextInput;
      timed_out: AutomationNodeNextInput;
    }
  | {
      type: "wait_for_unsubscribed";
      timeout: Duration;
      matched: AutomationNodeNextInput;
      timed_out: AutomationNodeNextInput;
    }
  | {
      type: "branch_working_hours";
      timezone: string;
      hours: WeeklyHours;
      open: AutomationNodeNextInput;
      closed: AutomationNodeNextInput;
    }
  | { type: "branch_record"; conditions: RecordCondition[]; yes: AutomationNodeNextInput; no: AutomationNodeNextInput }
  | {
      type: "branch_identity";
      conditions: IdentityCondition[];
      yes: AutomationNodeNextInput;
      no: AutomationNodeNextInput;
    }
  | { type: "branch_json"; conditions: JsonCondition[]; yes: AutomationNodeNextInput; no: AutomationNodeNextInput }
  | { type: "send_email"; recipients: EmailRecipient[]; email: EmailTemplate; next: AutomationNodeNextInput }
  | { type: "send_phone"; recipients: PhoneRecipient[]; phone: PhoneTemplate; next: AutomationNodeNextInput }
  | { type: "send_push"; recipients: PushRecipient[]; push: PushTemplate; next: AutomationNodeNextInput }
  | {
      type: "send_webhook";
      url: string;
      headers: Record<string, SecretInput>;
      secret: SecretInput;
    }
  | {
      type: "call_http";
      requests: Record<string, HttpCall>;
      timeout: Duration;
      on_success: AutomationNodeNextInput;
      on_failure: AutomationNodeNextInput;
    }
  | {
      type: "call_ai";
      model: AiModel;
      system_prompt: OptionalText;
      prompt: string;
      response_format: AiResponseFormat;
      max_tokens: number;
      timeout: Duration;
      on_success: AutomationNodeNextInput;
      on_failure: AutomationNodeNextInput;
    }
  | { type: "transform_json"; fields: Record<string, JsonTransformValue>; next: AutomationNodeNextInput };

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
  type: AutomationType;
  status: AutomationStatus;
  nodes: AutomationNode[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type SubjectParty =
  | { type: "none" }
  | { type: "identity"; identity_id: string }
  | { type: "company"; company_id: string }
  | { type: "company_location"; company_location_id: string };

export type AutomationSubject =
  | { type: "space" }
  | { type: "manual"; party: SubjectParty }
  | { type: "identity"; identity_id: string }
  | { type: "company"; company_id: string }
  | { type: "anonymous_email"; email: string }
  | { type: "anonymous_phone"; number: string }
  | { type: "erased" }
  | { type: "cart"; cart_id: string; party: SubjectParty }
  | { type: "order"; order_id: string; party: SubjectParty }
  | { type: "booking_line"; order_id: string; order_line_id: string; party: SubjectParty; starts_at: EpochMilliseconds }
  | { type: "fulfillment"; fulfillment_id: string; order_id: string; party: SubjectParty }
  | { type: "return"; return_id: string; order_id: string; party: SubjectParty }
  | { type: "payment"; payment_id: string; order_id: string }
  | { type: "refund"; refund_id: string; payment_id: string; order_id: string }
  | { type: "invoice"; order_invoice_id: string; order_id: string }
  | { type: "fiscal_receipt"; fiscal_receipt_id: string }
  | { type: "fiscal_device"; fiscal_device_id: string }
  | { type: "subscription"; grant_id: string; party: SubjectParty }
  | { type: "record"; collection_id: string; record_id: string }
  | { type: "conversation"; conversation_id: string; party: SubjectParty }
  | { type: "identity_batch"; started_at: EpochMilliseconds };

export type AutomationExitReason =
  | { type: "exit_event"; event: FlowExitEvent }
  | { type: "automation_paused" }
  | { type: "automation_updated" }
  | { type: "automation_deleted" }
  | { type: "identity_merged" }
  | { type: "identity_erased" }
  | { type: "space_unavailable" }
  | { type: "cancelled_by_operator" };

export type AutomationRunStatus =
  | { type: "running"; automation_node_id: string }
  | {
      type: "running_external";
      automation_node_id: string;
      claim_id: string;
      lease_until: EpochMilliseconds;
    }
  | { type: "waiting"; automation_node_id: string; wake_at: EpochMilliseconds }
  | { type: "waiting_for_event"; automation_node_id: string; event: FlowExitEvent; timeout_at: EpochMilliseconds }
  | { type: "identity_batch_sending"; cursor: OptionalText; sent_count: number; failed_count: number }
  | { type: "completed"; at: EpochMilliseconds; sent_count: number; failed_count: number }
  | { type: "exited"; reason: AutomationExitReason; at: EpochMilliseconds }
  | { type: "failed"; automation_node_id: string; reason: string; at: EpochMilliseconds };

export interface AutomationRun {
  id: string;
  space_id: string;
  automation_id: string;
  trigger_node_id: string;
  subject: AutomationSubject;
  request_hash?: OptionalText;
  exit_on: FlowExitEvent[];
  status: AutomationRunStatus;
  values: Record<string, string>;
  outputs: Record<string, unknown>;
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
  type: AutomationType;
  status: AutomationSwitch;
  nodes: AutomationNodeInput[];
}

export interface UpdateAutomationParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key: string;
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

export interface TestAutomationParams {
  space_id: string;
  automation_id: string;
  id: string;
  node_key: string;
  language: string;
}

export interface RunAutomationParams {
  space_id: string;
  automation_id: string;
  id?: string;
  input: unknown;
  party?: SubjectParty;
}

export interface FunctionRunResult {
  output: unknown;
  outputs?: Record<string, unknown>;
}

export type RunAutomationResult = FunctionRunResult | AutomationRun;

export interface UnsubscribeAutomationParams {
  token: string;
}

export interface SendBookingReminderParams {
  space_id: string;
  order_id: string;
  order_booking_item_id: string;
  automation_node_id: string;
}

export type AutomationRefusalCode =
  | "AUTOMATION.KEY_TAKEN"
  | "AUTOMATION.TRIGGER_TYPE_TAKEN"
  | "AUTOMATION.TYPE_CHANGED"
  | "AUTOMATION.COUNT_LIMIT"
  | "AUTOMATION.LIMIT"
  | "AUTOMATION.WEBHOOK_LIMIT"
  | "AUTOMATION.RECIPIENT_COUNT"
  | "AUTOMATION.RECIPIENT_DUPLICATE"
  | "AUTOMATION.PHONE_CHANNELS_NONE"
  | "AUTOMATION.COLLECTION_FIELD_IN_USE"
  | "AUTOMATION.COLLECTION_FIELD_INVALID"
  | "AUTOMATION.ORDER_CREATED_MISSING"
  | "AUTOMATION.WRONG_TYPE"
  | "AUTOMATION.WRONG_SUPPORT_OPERATION"
  | "AUTOMATION.LANGUAGE_LIMIT"
  | "AUTOMATION.LANGUAGE_MISSING"
  | "AUTOMATION.TEMPLATE_MISSING"
  | "AUTOMATION.MEDIA_NOT_IN_SPACE"
  | "AUTOMATION.DATE_PATTERN"
  | "AUTOMATION.WORDING_UNAVAILABLE"
  | "AUTOMATION.NOT_ACTIVE"
  | "AUTOMATION.MISSING"
  | "AUTOMATION.REMINDER_MISSING"
  | "AUTOMATION.PAYMENT_LINK_MISSING"
  | "AUTOMATION.EDIT_LOCKED"
  | "AUTOMATION.SEND_AT_PAST"
  | "AUTOMATION.SENDER_NOT_READY"
  | "AUTOMATION.IDENTITY_BATCH_LIMIT"
  | "AUTOMATION.CYCLE"
  | "AUTOMATION.NODE_MISSING"
  | "AUTOMATION.RUN_NOT_ACTIVE"
  | "AUTOMATION.TIMEOUT"
  | "AUTOMATION.STEP_BUDGET_EXCEEDED"
  | "AUTOMATION.OUTPUT_LIMIT"
  | "AUTOMATION.INPUT_INVALID"
  | "AUTOMATION.RATE_LIMITED"
  | "AUTOMATION.OVERLOADED"
  | "AUTOMATION.FUNCTION_FAILED";
