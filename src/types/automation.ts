import type { OptionalText } from "./common";
import type { EmailContent, MessageServices, PhoneContent, PushContent } from "./notification";
import type { RecordCondition } from "./permission";
import type { Weekday } from "./product";
import type { Days, Duration, EpochMilliseconds } from "./time";
import type { WebhookEvent } from "./webhook";

export type AutomationClass = "template" | "webhook" | "audience" | "flow";

export type AutomationStatus =
  | { type: "draft" }
  | { type: "active"; since: EpochMilliseconds }
  | { type: "paused" }
  | { type: "completed"; at: EpochMilliseconds };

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

export type AutomationAudienceTarget =
  | { type: "access"; access_id: string }
  | { type: "access_offering"; access_offering_id: string };

export type AutomationAudienceCondition =
  | { type: "ordered_product"; product_id: string }
  | { type: "booked_service"; booking_service_id: string }
  | { type: "ordered_within"; within: Days; timezone: string }
  | { type: "not_ordered_within"; within: Days; timezone: string };

export type AutomationAudience =
  | {
      type: "subscribers";
      include: AutomationAudienceTarget[];
      exclude: AutomationAudienceTarget[];
      conditions: AutomationAudienceCondition[];
    }
  | { type: "identities"; conditions: AutomationAudienceCondition[] };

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

export type AutomationTriggerType =
  | { type: "identity_code_email" }
  | { type: "identity_code_phone" }
  | { type: "identity_channel_changed_email" }
  | { type: "identity_channel_changed_phone" }
  | { type: "identity_pin_locked_email" }
  | { type: "identity_pin_locked_phone" }
  | { type: "space_identity_access_invite_email" }
  | { type: "space_identity_access_invite_phone" }
  | { type: "identity_access_invite_email" }
  | { type: "identity_access_invite_phone" }
  | { type: "company_identity_access_invite_email" }
  | { type: "company_identity_access_invite_phone" }
  | { type: "cart_confirmation_code_email" }
  | { type: "cart_confirmation_code_phone" }
  | { type: "cart_confirmation_link_email" }
  | { type: "cart_confirmation_link_phone" }
  | { type: "offer_sent_email" }
  | { type: "offer_revised_email" }
  | { type: "order_receipt_email" }
  | { type: "order_payment_link_phone" }
  | { type: "conversation_reply_email" }
  | { type: "webhook_events"; events: WebhookEvent[] }
  | { type: "identity_created"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "identity_access_changed"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "company_identity_access_notice"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "cart_abandoned"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "offer_reminder"; after: Days; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "order_created"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "order_first_confirmed"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "order_confirmed"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "order_cancelled"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "order_booking_line_confirmed"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "order_booking_line_moved"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "order_booking_line_cancelled"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "order_booking_line_attended"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "order_booking_line_no_show"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | {
      type: "order_booking_line_reminder";
      before: Duration;
      services: MessageServices;
      exit_on: FlowExitEvent[];
      reentry: FlowReentry;
    }
  | {
      type: "order_booking_line_after_visit";
      after: Duration;
      services: MessageServices;
      exit_on: FlowExitEvent[];
      reentry: FlowReentry;
    }
  | {
      type: "order_booking_line_recall";
      after_visit: Days;
      services: MessageServices;
      exit_on: FlowExitEvent[];
      reentry: FlowReentry;
    }
  | { type: "fulfillment_ready"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "fulfillment_dispatched"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "fulfillment_delivered"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "return_requested"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "return_approved"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "return_declined"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "refund_succeeded"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "payment_refund_needs_allocation"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "payment_refund_returned"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "payment_dispute_lost"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "invoice_counter_held"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "invoice_outside_number_waiting"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "invoice_issue_blocked"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "fiscal_receipt_refused"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "fiscal_receipt_unknown"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "fiscal_receipt_deadline"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "fiscal_advance_open"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "fiscal_credit_after_receipt"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "fiscal_device_not_ready"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "fiscal_certificate_expiring"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "subscription_renewal_upcoming"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "subscription_payment_failed"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "subscription_cancellation_accepted"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "subscription_action_required"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "conversation_message_notice"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "conversation_message_alert"; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "record_created"; collection_id: string; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | { type: "record_updated"; collection_id: string; exit_on: FlowExitEvent[]; reentry: FlowReentry }
  | {
      type: "record_field_updated";
      collection_id: string;
      watched_field_id: string;
      exit_on: FlowExitEvent[];
      reentry: FlowReentry;
    }
  | { type: "daily_overview"; timezone: string; at: Duration }
  | { type: "daily_schedule"; timezone: string; at: Duration }
  | { type: "weekly_schedule"; weekday: Weekday; timezone: string; at: Duration }
  | { type: "monthly_schedule"; day: number; timezone: string; at: Duration }
  | { type: "manual_audience"; audience: AutomationAudience }
  | { type: "scheduled_audience"; send_at: EpochMilliseconds; audience: AutomationAudience }
  | { type: "weekly_audience"; weekday: Weekday; timezone: string; at: Duration; audience: AutomationAudience }
  | { type: "monthly_audience"; day: number; timezone: string; at: Duration; audience: AutomationAudience };

export type AutomationTriggerTypeName = AutomationTriggerType["type"];

export interface AutomationTrigger {
  id: string;
  space_id: string;
  automation_id: string;
  key: string;
  entry_automation_step_id: string;
  since: EpochMilliseconds;
  type: AutomationTriggerType;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface AutomationTriggerInput {
  key: string;
  entry_step_key: string;
  type: AutomationTriggerType;
}

export type AutomationNext =
  | { type: "end" }
  | { type: "step"; automation_step_id: string };

export type AutomationStepNextInput =
  | { type: "end" }
  | { type: "step"; step_key: string };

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

export type AutomationStepType =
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
  | { type: "branch_record"; conditions: RecordCondition[]; yes: AutomationNext; no: AutomationNext }
  | { type: "branch_access"; access_id: string; yes: AutomationNext; no: AutomationNext }
  | { type: "send_email"; recipients: EmailRecipient[]; email: EmailTemplate; next: AutomationNext }
  | { type: "send_phone"; recipients: PhoneRecipient[]; phone: PhoneTemplate; next: AutomationNext }
  | { type: "send_push"; recipients: PushRecipient[]; push: PushTemplate; next: AutomationNext }
  | {
      type: "send_webhook";
      encrypted_url: string;
      encrypted_headers: Record<string, string>;
      encrypted_secret: string;
      previous_secret: WebhookSecretGrace;
      next: AutomationNext;
    };

export type AutomationStepTypeName = AutomationStepType["type"];

export type AutomationStepTypeInput =
  | { type: "delay"; duration: Duration; next: AutomationStepNextInput }
  | {
      type: "wait_for_order_confirmed";
      timeout: Duration;
      matched: AutomationStepNextInput;
      timed_out: AutomationStepNextInput;
    }
  | {
      type: "wait_for_order_cancelled";
      timeout: Duration;
      matched: AutomationStepNextInput;
      timed_out: AutomationStepNextInput;
    }
  | {
      type: "wait_for_booking_moved";
      timeout: Duration;
      matched: AutomationStepNextInput;
      timed_out: AutomationStepNextInput;
    }
  | {
      type: "wait_for_booking_cancelled";
      timeout: Duration;
      matched: AutomationStepNextInput;
      timed_out: AutomationStepNextInput;
    }
  | {
      type: "wait_for_subscription_cancelled";
      timeout: Duration;
      matched: AutomationStepNextInput;
      timed_out: AutomationStepNextInput;
    }
  | {
      type: "wait_for_record_created";
      collection_id: string;
      timeout: Duration;
      matched: AutomationStepNextInput;
      timed_out: AutomationStepNextInput;
    }
  | {
      type: "wait_for_unsubscribed";
      timeout: Duration;
      matched: AutomationStepNextInput;
      timed_out: AutomationStepNextInput;
    }
  | { type: "branch_record"; conditions: RecordCondition[]; yes: AutomationStepNextInput; no: AutomationStepNextInput }
  | { type: "branch_access"; access_id: string; yes: AutomationStepNextInput; no: AutomationStepNextInput }
  | { type: "send_email"; recipients: EmailRecipient[]; email: EmailTemplate; next: AutomationStepNextInput }
  | { type: "send_phone"; recipients: PhoneRecipient[]; phone: PhoneTemplate; next: AutomationStepNextInput }
  | { type: "send_push"; recipients: PushRecipient[]; push: PushTemplate; next: AutomationStepNextInput }
  | {
      type: "send_webhook";
      url: string;
      headers: Record<string, string>;
      secret: string;
      next: AutomationStepNextInput;
    };

export interface AutomationStep {
  id: string;
  space_id: string;
  automation_id: string;
  key: string;
  position: number;
  type: AutomationStepType;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface AutomationStepInput {
  key: string;
  type: AutomationStepTypeInput;
}

export interface Automation {
  id: string;
  space_id: string;
  key: string;
  class: AutomationClass;
  status: AutomationStatus;
  triggers: AutomationTrigger[];
  steps: AutomationStep[];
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
  | { type: "identity"; identity_id: string }
  | { type: "company"; company_id: string }
  | { type: "anonymous_email"; email: string }
  | { type: "anonymous_phone"; number: string }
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
  | { type: "audience_batch"; started_at: EpochMilliseconds };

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
  | { type: "running"; automation_step_id: string }
  | { type: "waiting"; automation_step_id: string; wake_at: EpochMilliseconds }
  | { type: "waiting_for_event"; automation_step_id: string; event: FlowExitEvent; timeout_at: EpochMilliseconds }
  | { type: "audience_sending"; cursor: OptionalText; sent_count: number; failed_count: number }
  | { type: "completed"; at: EpochMilliseconds; sent_count: number; failed_count: number }
  | { type: "exited"; reason: AutomationExitReason; at: EpochMilliseconds }
  | { type: "failed"; automation_step_id: string; reason: string; at: EpochMilliseconds };

export interface AutomationRun {
  id: string;
  space_id: string;
  automation_id: string;
  trigger_id: string;
  subject: AutomationSubject;
  exit_on: FlowExitEvent[];
  status: AutomationRunStatus;
  values: Record<string, string>;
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
  type: AutomationTriggerTypeName;
  class: AutomationClass;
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

export interface AutomationAudienceChannelFields {
  allowed_fields: string[];
  list_fields: string[];
}

export interface AutomationAudienceFields {
  email: AutomationAudienceChannelFields;
  phone: AutomationAudienceChannelFields;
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

export interface GetAutomationAudienceFieldsParams {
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
  status: AutomationSwitch;
  triggers: AutomationTriggerInput[];
  steps: AutomationStepInput[];
}

export interface UpdateAutomationParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key: string;
  status: AutomationSwitch;
  triggers: AutomationTriggerInput[];
  steps: AutomationStepInput[];
}

export interface DeleteAutomationParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface PreviewAutomationParams {
  space_id: string;
  id: string;
  step_key: string;
  language: string;
}

export interface TestAutomationParams {
  space_id: string;
  automation_id: string;
  id: string;
  step_key: string;
  language: string;
}

export interface SendAutomationParams {
  space_id: string;
  id: string;
}

export interface UnsubscribeAutomationParams {
  token: string;
}

export interface SendBookingReminderParams {
  space_id: string;
  order_id: string;
  order_booking_item_id: string;
  automation_trigger_id: string;
}

export type AutomationRefusalCode =
  | "AUTOMATION.KEY_TAKEN"
  | "AUTOMATION.TRIGGER_TYPE_TAKEN"
  | "AUTOMATION.CLASS_CHANGED"
  | "AUTOMATION.COUNT_LIMIT"
  | "AUTOMATION.LIMIT"
  | "AUTOMATION.WEBHOOK_LIMIT"
  | "AUTOMATION.RECIPIENT_COUNT"
  | "AUTOMATION.RECIPIENT_DUPLICATE"
  | "AUTOMATION.PHONE_CHANNELS_NONE"
  | "AUTOMATION.COLLECTION_FIELD_IN_USE"
  | "AUTOMATION.COLLECTION_FIELD_INVALID"
  | "AUTOMATION.ORDER_CREATED_MISSING"
  | "AUTOMATION.WRONG_CLASS"
  | "AUTOMATION.WRONG_SUPPORT_OPERATION"
  | "AUTOMATION.LANGUAGE_LIMIT"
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
  | "AUTOMATION.AUDIENCE_LIMIT"
  | "AUTOMATION.CYCLE"
  | "AUTOMATION.STEP_MISSING"
  | "AUTOMATION.RUN_NOT_ACTIVE";
