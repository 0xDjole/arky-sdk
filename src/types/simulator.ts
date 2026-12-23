import type { EpochMilliseconds } from "./time";

export interface SimulatedEmail {
  id: string;
  from: string;
  to: string[];
  cc: string[];
  bcc: string[];
  reply_to: string[];
  subject: string;
  html: string | null;
  text: string | null;
  headers: Record<string, string>;
  tags: { name: string; value: string }[];
  message_id: string;
  last_event: string;
  idempotency_key: string | null;
  created_at: EpochMilliseconds;
}

export type SimulatorStripeOperation =
  | "create_checkout_session"
  | "read_checkout_session"
  | "expire_checkout_session"
  | "create_customer"
  | "create_setup_intent"
  | "read_setup_intent"
  | "create_card_charge"
  | "read_payment_intent"
  | "cancel_payment_intent"
  | "create_refund"
  | "read_refund"
  | "list_refunds"
  | "read_account"
  | "deliver_webhook";

export type SimulatorMonriOperation =
  | "create_payment_session"
  | "charge_saved_card"
  | "refund"
  | "deliver_webhook";

export type SimulatorResendOperation =
  | "send_email"
  | "list_received_emails"
  | "get_received_email"
  | "list_received_attachments"
  | "download_attachment"
  | "list_domains"
  | "get_domain"
  | "get_suppression"
  | "delete_suppression"
  | "deliver_webhook";

export type SimulatorTwilioOperation =
  | "read_account"
  | "send_sms"
  | "find_phone_number"
  | "update_phone_number"
  | "update_call"
  | "fetch_recording"
  | "delete_recording"
  | "deliver_webhook";

export type SimulatorElevenLabsOperation = "register_call" | "delete_conversation" | "create_single_use_token" | "deliver_webhook";

export type SimulatorAnthropicOperation = "create_message" | "deliver_webhook";

export type SimulatorOpenAiOperation = "create_response" | "create_embeddings" | "deliver_webhook";

export type SimulatorCroatiaCisOperation = "submit_fiscal_receipt" | "deliver_webhook";

export type SimulatorOfsCloudOperation = "issue_fiscal_invoice" | "look_up_fiscal_invoice" | "deliver_webhook";

export type SimulatorInstagramOperation = "send_instagram" | "deliver_webhook";

export type SimulatorPlannedOperation =
  | { provider: "stripe"; operation: SimulatorStripeOperation }
  | { provider: "monri"; operation: SimulatorMonriOperation }
  | { provider: "resend"; operation: SimulatorResendOperation }
  | { provider: "twilio"; operation: SimulatorTwilioOperation }
  | { provider: "eleven_labs"; operation: SimulatorElevenLabsOperation }
  | { provider: "croatia_cis"; operation: SimulatorCroatiaCisOperation }
  | { provider: "ofs_cloud"; operation: SimulatorOfsCloudOperation }
  | { provider: "anthropic"; operation: SimulatorAnthropicOperation }
  | { provider: "open_ai"; operation: SimulatorOpenAiOperation }
  | { provider: "cerebras"; operation: "chat_completions" | "deliver_webhook" }
  | { provider: "instagram"; operation: SimulatorInstagramOperation }
  | { provider: "whats_app"; operation: "deliver_webhook" }
  | { provider: "viber"; operation: "deliver_webhook" }
  | { provider: "dns"; operation: "deliver_webhook" }
  | { provider: "push"; operation: "deliver_webhook" };

export type SimulatorProvider = SimulatorPlannedOperation["provider"];

export type SimulatorPlannedMatching =
  | { type: "any" }
  | { type: "to"; address: string }
  | { type: "payment"; payment_id: string };

export type SimulatorPlannedResult =
  | { type: "refused"; message: string }
  | { type: "rate_limited"; retry_after_seconds: number }
  | { type: "unavailable" }
  | { type: "lost_response" }
  | { type: "delayed"; delay_ms: number }
  | { type: "declined" }
  | { type: "missing_link" }
  | { type: "expired_link" }
  | { type: "daily_quota_exceeded" }
  | { type: "monthly_quota_exceeded" }
  | { type: "stopped" }
  | { type: "number_missing" }
  | { type: "answer_for_another_message" }
  | { type: "temporary_error" }
  | { type: "not_a_user" };

export type SimulatorPlannedOutcome = SimulatorPlannedOperation & {
  id: string;
  matching: SimulatorPlannedMatching;
  outcome: SimulatorPlannedResult;
  created_at: EpochMilliseconds;
};

export interface SimulatorPaymentControlParams {
  space_id: string;
  payment_id: string;
}

export interface FindSimulatedEmailsParams {
  space_id: string;
  to?: string;
  limit?: number;
  cursor?: string | null;
}

export interface SimulatedSms {
  id: string;
  from: string;
  to: string;
  body: string;
  status: string;
  error_code: string | null;
  created_at: EpochMilliseconds;
}

export interface FindSimulatedSmsParams {
  space_id: string;
  to?: string;
  limit?: number;
  cursor?: string | null;
}

export type SimulatedCallStatus =
  | "ringing"
  | "in-progress"
  | "completed"
  | "busy"
  | "no-answer"
  | "failed"
  | "canceled";

export type SimulatedCallAudio =
  | { type: "none" }
  | { type: "stream"; url: string; parameters: Record<string, string> };

export interface SimulatedCall {
  id: string;
  from: string | null;
  to: string;
  status: SimulatedCallStatus;
  audio: SimulatedCallAudio;
  created_at: EpochMilliseconds;
}

export interface StartSimulatedCallParams {
  space_id: string;
  to: string;
  from: string | null;
}

export interface GetSimulatedCallParams {
  space_id: string;
  call_sid: string;
}

export interface SetSimulatedCallStatusParams {
  space_id: string;
  call_sid: string;
  status: SimulatedCallStatus;
  duration_seconds: number | null;
}

export interface SimulatedCallConversation {
  id: string;
  call_id: string | null;
  from: string | null;
  to: string;
  status: "in-progress" | "done" | "deleted";
  voice_id: string | null;
  max_duration_seconds: number | null;
  created_at: EpochMilliseconds;
}

export interface FindSimulatedCallConversationsParams {
  space_id: string;
  call_id?: string;
  limit?: number;
  cursor?: string | null;
}

export interface SimulateCallTurnParams {
  space_id: string;
  conversation_id: string;
  message: string;
  abort_after_chunks?: number;
}

export interface SimulatedCallTurn {
  text: string;
  answered: number | null;
  aborted: boolean;
}

export interface SimulatedTranscriptLine {
  role: "agent" | "user";
  message: string;
  time_in_call_secs: number;
}

export interface FinishSimulatedCallConversationParams {
  space_id: string;
  conversation_id: string;
  transcript: SimulatedTranscriptLine[];
}

export type CreateSimulatorPlannedOutcomeParams = SimulatorPlannedOperation & {
  space_id: string;
  id: string;
  matching: SimulatorPlannedMatching;
  outcome: SimulatorPlannedResult;
};

export interface FindSimulatorPlannedOutcomesParams {
  space_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface RemoveSimulatorPlannedOutcomeParams {
  space_id: string;
  id: string;
}

export interface SimulatorPlannedOutcomeRemoval {
  deleted: boolean;
}
