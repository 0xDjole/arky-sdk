import { createArky } from "arky-sdk";
import type {
  Automation,
  AutomationFailure,
  AutomationFields,
  AutomationNodeInput,
  AutomationNodeType,
  AutomationNodeTypeInput,
  AutomationPhonePreviewChannel,
  AutomationPreview,
  AutomationRefusalCode,
  AutomationRun,
  AutomationRunStatus,
  AutomationStarter,
  AutomationStatus,
  AutomationSwitch,
  AutomationTriggerName,
  AutomationType,
  CreateAutomationParams,
  CreateEmailAddressParams,
  Days,
  Duration,
  EmailAddressReadiness,
  EmailContent,
  EmailRecipient,
  EmailTemplate,
  EpochMilliseconds,
  FlowEvent,
  FlowReentry,
  GetAutomationByKeyParams,
  InstagramNotSentReason,
  Message,
  MessageSummary,
  OptionalText,
  OutgoingPhoneLogin,
  OutgoingPhoneTried,
  PaginatedResponse,
  PhoneAttribution,
  PhoneChannel,
  PhoneContent,
  PhoneNotSentReason,
  PhoneRecipient,
  PhoneTemplate,
  Provider,
  PushContent,
  PushNotSentReason,
  PushRecipient,
  PushTemplate,
  ResendDomainStatus,
  UpdateAutomationParams,
  VisitTriggerFilter,
  WebhookEvent,
  WebhookEventName,
} from "arky-sdk";

type Assert<T extends true> = T;
type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;

const space_id = "5f0e7d93-2b46-4c18-9a7d-e1c3b5f82a06";
const network_space_id = "2d4f6a8c-0e1b-4c3d-8f5a-7b9c1d3e5f60";
const address_id = "4b6d8f0a-2e3a-4b7d-9f1c-3e5a7b9d1f2a";
const content = {
  en: { subject: "Welcome", preheader: { type: "none" }, html: "<p>Welcome {{code}}</p>", text: "Welcome {{code}}" },
} satisfies Record<string, EmailContent>;
const email: EmailTemplate = { sender_provider_id: address_id, from_name: "Shop", reply_to_provider_id: address_id, default_language: "en", content };
const phone: PhoneContent = { channels: [{ type: "sms", text: "See you at {{time}}" }] };
const phoneTemplate: PhoneTemplate = { default_language: "en", content: { en: phone } };
const pushTemplate: PushTemplate = { app_keys: ["doctor"], default_language: "en", content: { en: { title: "New message", body: "Somebody wrote" } } };
const signIn: CreateAutomationParams = {
  space_id,
  id: "3a5c7e9b-1d2f-4a6c-8e0b-2d4f6a8c0e1f",
  key: "sign-in-code",
  name: "Sign in code",
  type: "transactional",
  status: "active",
  nodes: [
    { key: "code", type: { type: "identity_code_email", node_key: "send" } },
    { key: "send", type: { type: "send_email", recipients: [{ type: "party" }], email, files: [], on_unsubscribed: "skip", next: { type: "end" } } },
  ],
};
const reminder: CreateAutomationParams = {
  space_id,
  id: "9b1d3f5a-7c2e-4a8b-b0d2-6f8a0c2e4b6d",
  key: "reminder",
  name: "Reminder",
  type: "flow",
  status: "paused",
  nodes: [
    { key: "reminder", type: { type: "order_booking_line_reminder", before: 86400, filters: [], exit_on: [], reentry: { type: "always" }, node_key: "sms" } },
    { key: "sms", type: { type: "send_phone", recipients: [{ type: "party" }], phone: phoneTemplate, on_unsubscribed: "skip", next: { type: "end" } } },
  ],
};
const recipients: EmailRecipient[] = [
  { type: "fixed_email", email: "owner@example.test", language: "en" },
  { type: "access", access_id: "5b7e2c94-1d38-4f60-a9e5-3c8d0f2b6a17", language: "bs" },
];
const client = createArky({ apiUrl: "https://automations.test" });
const tested: Promise<Message> = client.automation.test({ space_id, automation_id: signIn.id, id: "8e0a2c4e-6b7d-4f9a-b1c3-5d7f9b1d3f5a", node_key: "send", language: "en" });
const previewed: Promise<AutomationPreview> = client.automation.preview({ space_id, id: signIn.id, node_key: "send", language: "en" });
const starters: Promise<AutomationStarter[]> = client.automation.findStarters({ space_id });
const fields: Promise<AutomationFields> = client.automation.fields({ space_id });
const automationsPage: Promise<PaginatedResponse<Automation>> = client.automation.find({ space_id, index: "automations" });
const networkAutomations: Promise<PaginatedResponse<Automation>> = client.automation.find({ space_id: network_space_id, index: "automations" });
const byKey: Promise<Automation> = client.automation.getByKey({ space_id, key: "sign-in-code" });
const runs: Promise<PaginatedResponse<AutomationRun>> = client.automation.findRuns({ space_id, index: "automation_runs" });
const address: CreateEmailAddressParams = { space_id, id: address_id, email: "orders@example.test", provider_id: "6d8f0a2c-4e5b-4d9f-b1e3-5a7c9e1b3d4f" };
const sent: Promise<PaginatedResponse<MessageSummary>> = client.notification.message.find({ space_id, index: "messages" });
const ready: Promise<EmailAddressReadiness> = client.notification.emailAddress.getReadiness({ space_id, id: address.id });
void [phoneTemplate, pushTemplate, reminder, recipients, tested, previewed, starters, fields, automationsPage, networkAutomations, byKey, runs, sent, ready];

export type AutomationDiscoveryContracts = [
  Assert<Equal<Extract<PhoneNotSentReason, { type: "order_history_limit" }>, { type: "order_history_limit" }>>,
  Assert<Equal<Extract<PhoneNotSentReason, { type: "parent_login_not_in_plan" | "month_limit_exceeded" }>, { type: "parent_login_not_in_plan" } | { type: "month_limit_exceeded" }>>,
  Assert<Equal<Extract<PhoneNotSentReason, { type: "render_failed" | "recipient_unavailable" | "message_budget_reached" }>, { type: "render_failed" } | { type: "recipient_unavailable" } | { type: "message_budget_reached" }>>,
  Assert<Equal<Extract<AutomationRefusalCode, "AUTOMATION.MISSING" | "AUTOMATION.REMINDER_MISSING">, "AUTOMATION.MISSING" | "AUTOMATION.REMINDER_MISSING">>,
  Assert<Equal<keyof Automation, "id" | "space_id" | "key" | "name" | "type" | "status" | "nodes" | "created_at" | "updated_at">>,
  Assert<Equal<AutomationType, "transactional" | "flow" | "function" | "identity_batch" | "webhook">>,
  Assert<Equal<AutomationStatus, { type: "draft" } | { type: "active"; since: EpochMilliseconds } | { type: "paused"; since: EpochMilliseconds }>>,
  Assert<Equal<AutomationSwitch, "draft" | "active" | "paused">>,
  Assert<Equal<CreateAutomationParams["nodes"], AutomationNodeInput[]>>,
  Assert<Equal<CreateAutomationParams["type"], AutomationType>>,
  Assert<Equal<UpdateAutomationParams["nodes"], AutomationNodeInput[]>>,
  Assert<Equal<keyof UpdateAutomationParams, "space_id" | "id" | "expected_updated_at" | "key" | "name" | "status" | "nodes">>,
  Assert<Equal<AutomationNodeType["type"], AutomationNodeTypeInput["type"]>>,
  Assert<Equal<FlowReentry, { type: "once_while_active" } | { type: "always" }>>,
  Assert<Equal<Exclude<FlowEvent["type"], AutomationTriggerName>, "any_order_created" | "any_order_confirmed" | "any_order_booking_line_created" | "any_order_booking_line_confirmed" | "any_subscription_activated" | "any_record_created">>,
  Assert<Equal<PhoneContent, { channels: PhoneChannel[] }>>,
  Assert<Equal<PhoneChannel, { type: "viber"; text: string } | { type: "whats_app"; name: string; language: string; values: Record<string, string>; buttons: import("arky-sdk").WhatsAppButton[] } | { type: "sms"; text: string }>>,
  Assert<Equal<EmailContent["preheader"], OptionalText>>,
  Assert<Equal<PushContent, { title: string; body: string }>>,
  Assert<Equal<PhoneRecipient["type"], "party" | "assigned_identity" | "access" | "record_phone_field" | "record_identity_field">>,
  Assert<Equal<PushRecipient["type"], "party" | "assigned_identity" | "access" | "record_identity_field">>,
  Assert<Equal<Extract<AutomationNodeType, { type: "offer_reminder" }>["after"], Days>>,
  Assert<Equal<Extract<AutomationNodeType, { type: "daily_overview" }>["at"], Duration>>,
  Assert<Equal<Extract<AutomationNodeType, { type: "daily_overview" }>["timezone"], string>>,
  Assert<Equal<Extract<WebhookEventName, `order_product_${string}` | `order_booking_${string}`>, "order_product_line.created" | "order_product_line.updated" | "order_product_line.confirmed" | "order_product_line.cancelled" | "order_booking_line.created" | "order_booking_line.updated" | "order_booking_line.confirmed" | "order_booking_line.moved" | "order_booking_line.attended" | "order_booking_line.no_show" | "order_booking_line.cancelled" | "order_booking_line.reminder">>,
  Assert<Equal<PushNotSentReason["type"], "no_text" | "render_failed" | "recipient_suppressed" | "push_stopped" | "sender_unavailable" | "space_closing" | "space_unavailable" | "target_gone" | "send_before_passed" | "provider_rejected">>,
  Assert<Equal<InstagramNotSentReason["type"], "sender_unavailable" | "space_closing" | "space_unavailable" | "send_before_passed" | "recipient_unavailable" | "provider_rejected">>,
  Assert<Equal<Extract<AutomationNodeType, { type: "order_booking_line_reminder" }>["filters"], VisitTriggerFilter[]>>,
  Assert<Equal<keyof AutomationStarter, "automation_type" | "trigger_type" | "name" | "wording" | "allowed_fields" | "list_fields">>,
  Assert<Equal<AutomationStarter["trigger_type"], AutomationTriggerName>>,
  Assert<Equal<AutomationPreview["type"], "email" | "phone">>,
  Assert<Equal<AutomationPhonePreviewChannel, { type: "viber"; text: string } | { type: "whats_app"; text: string } | { type: "sms"; text: string }>>,
  Assert<Equal<AutomationRun["status"], AutomationRunStatus>>,
  Assert<Equal<AutomationFailure["type"], "number_missing" | "boolean_missing" | "render_failed" | "output_too_large" | "order_history_limit" | "file_too_large" | "media_limit_reached" | "lease_expired" | "sender_unavailable" | "login_refused" | "parent_login_not_in_plan" | "month_limit_exceeded" | "message_budget_reached" | "provider_monthly_quota_used_up" | "still_sending">>,
  Assert<Equal<keyof typeof client.notification, "message" | "emailAddress">>,
  Assert<Missing<typeof client, "messageBroadcast">>,
  Assert<Equal<keyof typeof client.automation, "find" | "findRuns" | "findStarters" | "fields" | "get" | "getByKey" | "getRun" | "cancelRun" | "create" | "update" | "delete" | "preview" | "test" | "run" | "sendBookingReminder" | "unsubscribe">>,
  Assert<Equal<Parameters<typeof client.automation.getByKey>[0], GetAutomationByKeyParams>>,
  Assert<Equal<GetAutomationByKeyParams, { space_id: string; key: string }>>,
  Assert<Missing<typeof client.automation, "query">>,
  Assert<Missing<typeof client.notification.message, "query">>,
  Assert<Missing<typeof client, "network">>,
  Assert<Missing<typeof client.space, "webhook">>,
  Assert<Equal<OutgoingPhoneLogin, { type: "viber"; provider_id: string; attribution: PhoneAttribution } | { type: "whats_app"; provider_id: string; attribution: PhoneAttribution } | { type: "sms"; provider_id: string; attribution: PhoneAttribution }>>,
  Assert<Equal<PhoneAttribution, { type: "own" } | { type: "parent"; space_id: string }>>,
  Assert<Equal<keyof OutgoingPhoneTried, "login" | "reason" | "at">>,
  Assert<Equal<keyof Provider, "id" | "space_id" | "type" | "status" | "created_at" | "updated_at">>,
  Assert<Equal<ResendDomainStatus, "not_started" | "pending" | "verified" | "partially_verified" | "partially_failed" | "failed" | "temporary_failure" | "unknown">>,
];
