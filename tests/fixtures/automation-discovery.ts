import { createArky } from "arky-sdk";
import type {
  Automation,
  AutomationAudience,
  AutomationAudienceFields,
  AutomationClass,
  AutomationExitReason,
  AutomationPhonePreviewChannel,
  AutomationPreview,
  AutomationRefusalCode,
  AutomationRun,
  AutomationRunStatus,
  AutomationStarter,
  AutomationStatus,
  AutomationStepInput,
  AutomationStepType,
  AutomationStepTypeInput,
  AutomationSwitch,
  AutomationTriggerInput,
  AutomationTriggerType,
  AutomationTriggerTypeName,
  CreateAutomationParams,
  CreateEmailAddressParams,
  Days,
  Duration,
  EmailAddressReadiness,
  EmailContent,
  EmailRecipient,
  EmailTemplate,
  EpochMilliseconds,
  FlowExitEvent,
  FlowReentry,
  GetAutomationByKeyParams,
  InstagramNotSentReason,
  Message,
  MessageServices,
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
  status: "active",
  triggers: [{ key: "code", entry_step_key: "send", type: { type: "identity_code_email" } }],
  steps: [{ key: "send", type: { type: "send_email", recipients: [{ type: "subject" }], email, next: { type: "end" } } }],
};
const reminder: CreateAutomationParams = {
  space_id,
  id: "9b1d3f5a-7c2e-4a8b-b0d2-6f8a0c2e4b6d",
  key: "reminder",
  status: "paused",
  triggers: [{ key: "reminder", entry_step_key: "sms", type: { type: "order_booking_line_reminder", before: 86400, services: { type: "all" }, exit_on: [], reentry: "always" } }],
  steps: [{ key: "sms", type: { type: "send_phone", recipients: [{ type: "subject" }], phone: phoneTemplate, next: { type: "end" } } }],
};
const recipients: EmailRecipient[] = [
  { type: "fixed_email", email: "owner@example.test", language: "en" },
  { type: "access", access_id: "5b7e2c94-1d38-4f60-a9e5-3c8d0f2b6a17", language: "bs" },
];
const client = createArky({ apiUrl: "https://automations.test" });
const tested: Promise<Message> = client.automation.test({ space_id, automation_id: signIn.id, id: "8e0a2c4e-6b7d-4f9a-b1c3-5d7f9b1d3f5a", step_key: "send", language: "en" });
const previewed: Promise<AutomationPreview> = client.automation.preview({ space_id, id: signIn.id, step_key: "send", language: "en" });
const starters: Promise<AutomationStarter[]> = client.automation.findStarters({ space_id });
const fields: Promise<AutomationAudienceFields> = client.automation.fields({ space_id });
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
  Assert<Equal<keyof Automation, "id" | "space_id" | "key" | "class" | "status" | "triggers" | "steps" | "created_at" | "updated_at">>,
  Assert<Equal<AutomationClass, "template" | "webhook" | "audience" | "flow">>,
  Assert<Equal<AutomationStatus, { type: "draft" } | { type: "active"; since: EpochMilliseconds } | { type: "paused" } | { type: "completed"; at: EpochMilliseconds }>>,
  Assert<Equal<AutomationSwitch, "draft" | "active" | "paused">>,
  Assert<Equal<CreateAutomationParams["triggers"], AutomationTriggerInput[]>>,
  Assert<Equal<CreateAutomationParams["steps"], AutomationStepInput[]>>,
  Assert<Equal<UpdateAutomationParams["triggers"], AutomationTriggerInput[]>>,
  Assert<Equal<keyof UpdateAutomationParams, "space_id" | "id" | "expected_updated_at" | "key" | "status" | "triggers" | "steps">>,
  Assert<Equal<AutomationTriggerType["type"], AutomationTriggerTypeName>>,
  Assert<Equal<AutomationStepType["type"], AutomationStepTypeInput["type"]>>,
  Assert<Equal<FlowReentry, "once_while_active" | "always">>,
  Assert<Equal<FlowExitEvent["type"], "order_confirmed" | "order_cancelled" | "booking_moved" | "booking_cancelled" | "subscription_cancelled" | "record_created" | "unsubscribed">>,
  Assert<Equal<PhoneContent, { channels: PhoneChannel[] }>>,
  Assert<Equal<PhoneChannel, { type: "viber"; name: string; values: Record<string, string> } | { type: "whats_app"; name: string; values: Record<string, string> } | { type: "sms"; text: string }>>,
  Assert<Equal<EmailContent["preheader"], OptionalText>>,
  Assert<Equal<PushContent, { title: string; body: string }>>,
  Assert<Equal<PhoneRecipient["type"], "subject" | "assigned_identity" | "access" | "record_phone_field">>,
  Assert<Equal<PushRecipient["type"], "subject" | "assigned_identity" | "access">>,
  Assert<Equal<AutomationAudience["type"], "subscribers" | "identities">>,
  Assert<Equal<Extract<AutomationTriggerType, { type: "offer_reminder" }>["after"], Days>>,
  Assert<Equal<Extract<AutomationTriggerType, { type: "daily_overview" }>["at"], Duration>>,
  Assert<Equal<Extract<AutomationTriggerType, { type: "daily_overview" }>["timezone"], string>>,
  Assert<Equal<Extract<WebhookEventName, `order_product_${string}` | `order_booking_${string}`>, "order_product_line.created" | "order_product_line.updated" | "order_product_line.confirmed" | "order_product_line.cancelled" | "order_booking_line.created" | "order_booking_line.updated" | "order_booking_line.confirmed" | "order_booking_line.attended" | "order_booking_line.no_show" | "order_booking_line.cancelled" | "order_booking_line.reminder">>,
  Assert<Equal<PushNotSentReason["type"], "no_text" | "push_stopped" | "sender_unavailable" | "space_closing" | "space_unavailable" | "target_gone" | "send_before_passed" | "provider_rejected">>,
  Assert<Equal<InstagramNotSentReason["type"], "sender_unavailable" | "space_closing" | "space_unavailable" | "send_before_passed" | "provider_rejected">>,
  Assert<Equal<MessageServices, { type: "all" } | { type: "ids"; booking_service_ids: string[] }>>,
  Assert<Equal<keyof AutomationStarter, "type" | "class" | "name" | "wording" | "allowed_fields" | "list_fields">>,
  Assert<Equal<AutomationStarter["type"], AutomationTriggerTypeName>>,
  Assert<Equal<AutomationPreview["type"], "email" | "phone">>,
  Assert<Equal<AutomationPhonePreviewChannel, { type: "viber"; text: string } | { type: "whats_app"; text: string } | { type: "sms"; text: string }>>,
  Assert<Equal<AutomationRun["status"], AutomationRunStatus>>,
  Assert<Equal<AutomationExitReason["type"], "exit_event" | "automation_paused" | "automation_updated" | "automation_deleted" | "identity_merged" | "identity_erased" | "space_unavailable" | "cancelled_by_operator">>,
  Assert<Equal<keyof typeof client.notification, "message" | "emailAddress">>,
  Assert<Missing<typeof client, "messageBroadcast">>,
  Assert<Equal<keyof typeof client.automation, "find" | "findRuns" | "findStarters" | "fields" | "get" | "getByKey" | "getRun" | "cancelRun" | "create" | "update" | "delete" | "preview" | "test" | "send" | "sendBookingReminder" | "unsubscribe">>,
  Assert<Equal<Parameters<typeof client.automation.getByKey>[0], GetAutomationByKeyParams>>,
  Assert<Equal<GetAutomationByKeyParams, { space_id: string; key: string }>>,
  Assert<Missing<typeof client.automation, "query">>,
  Assert<Missing<typeof client.notification.message, "query">>,
  Assert<Missing<typeof client, "network">>,
  Assert<Missing<typeof client.space, "webhook">>,
  Assert<Equal<OutgoingPhoneLogin, { type: "viber"; provider_id: string; attribution: PhoneAttribution } | { type: "whats_app"; provider_id: string; attribution: PhoneAttribution } | { type: "sms"; provider_id: string; attribution: PhoneAttribution }>>,
  Assert<Equal<PhoneAttribution, { type: "own" } | { type: "parent"; space_id: string }>>,
  Assert<Equal<keyof OutgoingPhoneTried, "login" | "code" | "at">>,
  Assert<Equal<keyof Provider, "id" | "space_id" | "type" | "status" | "created_at" | "updated_at">>,
  Assert<Equal<ResendDomainStatus, "not_started" | "pending" | "verified" | "partially_verified" | "partially_failed" | "failed" | "temporary_failure" | "unknown">>,
];
