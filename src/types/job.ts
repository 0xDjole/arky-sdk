import type { ProviderEffectError } from "./common";
import type { MigrationProgress, MigrationSegment } from "./accessOffering";
import type { EpochMilliseconds } from "./time";

export type IncomingEmailWaitReason =
  | { type: "space_archived" }
  | { type: "login_missing" }
  | { type: "login_refused" }
  | { type: "rate_limited" }
  | { type: "provider_daily_quota_used_up" }
  | { type: "provider_monthly_quota_used_up" }
  | { type: "provider_rejected" }
  | { type: "no_answer" }
  | { type: "address_removed" }
  | { type: "no_inbox_takes_it" }
  | { type: "several_conversations_fit" }
  | { type: "another_email_answered" }
  | { type: "not_saved" }
  | { type: "not_tried_in_time" };

export type IncomingMessageWaitReason =
  | { type: "login_missing" }
  | { type: "number_moved" }
  | { type: "no_inbox_takes_it" }
  | { type: "not_saved" };

export type IncomingPaymentWaitReason =
  | { type: "login_missing" }
  | { type: "login_refused" }
  | { type: "no_answer" }
  | { type: "payment_missing" }
  | { type: "another_payment" }
  | { type: "not_saved" }
  | { type: "not_tried_in_time" };

export type JobTypeName =
  | "access_plan_migration"
  | "incoming_payment"
  | "incoming_email"
  | "incoming_message"
  | "call_cleanup";

export type MigrationCursor = { type: "start" } | { type: "after"; cursor: string };

export type AccessPlanMigrationStatus =
  | { type: "running"; cursor: MigrationCursor }
  | { type: "paused"; cursor: MigrationCursor }
  | { type: "approval_changed"; cursor: MigrationCursor }
  | { type: "completed"; at: EpochMilliseconds }
  | { type: "stopped"; at: EpochMilliseconds };

export type ReportedPayment =
  | { type: "none" }
  | { type: "payment"; payment_id: string }
  | { type: "charge"; stripe_charge_id: string }
  | { type: "payment_with_charge"; payment_id: string; stripe_charge_id: string };

export type IncomingPaymentReport =
  | { type: "stripe"; payment: ReportedPayment }
  | { type: "monri"; payment_id: string };

export type IncomingPhone =
  | { type: "sms"; from: string }
  | { type: "whats_app"; from: string }
  | { type: "instagram"; from_igsid: string };

export type CallCopy =
  | { type: "phone_recording"; provider_recording_id: string }
  | { type: "eleven_labs_conversation"; provider_conversation_id: string };

export interface AccessPlanMigration {
  type: "access_plan_migration";
  access_plan_id: string;
  by_identity_id: string;
  segments: MigrationSegment[];
  progress: MigrationProgress;
  status: AccessPlanMigrationStatus;
}

export interface AccessPlanMigrationJob {
  id: string;
  space_id: string;
  type: AccessPlanMigration;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type JobType =
  | (AccessPlanMigration & { access_offering_id: string })
  | {
      type: "incoming_payment";
      payment_option_id: string;
      report: IncomingPaymentReport;
      received_at: EpochMilliseconds;
      attempts: number;
      reason: IncomingPaymentWaitReason;
    }
  | {
      type: "incoming_email";
      provider_id: string;
      from: string;
      recipients: string[];
      received_at: EpochMilliseconds;
      attempts: number;
      reason: IncomingEmailWaitReason;
    }
  | {
      type: "incoming_message";
      provider_id: string;
      message: IncomingPhone;
      received_at: EpochMilliseconds;
      attempts: number;
      reason: IncomingMessageWaitReason;
    }
  | {
      type: "call_cleanup";
      provider_id: string;
      conversation_message_id: string;
      copy: CallCopy;
      attempts: number;
      error: ProviderEffectError;
    };

export interface Job {
  id: string;
  space_id: string;
  type: JobType;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface FindJobsParams {
  space_id: string;
  type?: JobTypeName;
  limit?: number;
  cursor?: string | null;
}

export interface GetJobParams {
  space_id: string;
  id: string;
}

export interface ChangeJobParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}
