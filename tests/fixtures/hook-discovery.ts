import { createArky } from "arky-sdk";
import type { Automation, AutomationNodeInput, SecretInput, WebhookEvent, WebhookRecordFields } from "arky-sdk";

type True<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;

declare const arky: ReturnType<typeof createArky>;
type WebhookTrigger = Extract<AutomationNodeInput["type"], { type: "webhook_events" }>;
type WebhookStep = Extract<AutomationNodeInput["type"], { type: "send_webhook" }>;
const hookTrigger: WebhookTrigger = {
  type: "webhook_events",
  events: [{ type: "record.updated", collections: { type: "all" }, records: { type: "keys", keys: ["guide"] }, fields: { type: "all" } }],
  node_key: "deliver",
};
const hookStep: WebhookStep = {
  type: "send_webhook",
  url: "https://hooks.example.test/arky",
  headers: { "x-shop": { type: "replace", value: "one" } },
  secret: { type: "replace", value: "whsec_test" },
};
const webhooks: Promise<{ items: Automation[]; cursor: string | null }> = arky.automation.find({
  space_id: "space",
  index: "automations",
  limit: 20,
});
const created: Promise<Automation> = arky.automation.create({
  space_id: "space",
  id: "3c5e7a9b-1d2f-4a6c-8e0b-2d4f6a8c0e1f",
  key: "record-hook",
  type: "webhook",
  status: "active",
  nodes: [{ key: "events", type: hookTrigger }, { key: "deliver", type: hookStep }],
});
const scoped: WebhookEvent = { type: "record.updated", collections: { type: "all" }, records: { type: "keys", keys: ["guide"] }, fields: { type: "all" } };
const createdRecord: WebhookEvent = { type: "record.created", collections: { type: "ids", collection_ids: ["collection"] }, records: { type: "all" }, fields: { type: "none" } };
const updatedRecord: WebhookEvent = { type: "record.updated", collections: { type: "all" }, records: { type: "all" }, fields: { type: "selected", field_ids: ["field"] } };
const removedRecord: WebhookEvent = { type: "record.deleted", collections: { type: "ids", collection_ids: [] }, records: { type: "all" }, fields: { type: "none" } };
const subscription: WebhookEvent = { type: "subscription.payment_method_changed" };
const conversation: WebhookEvent = { type: "conversation_message.created" };
const priceEvent: WebhookEvent = { type: "price.updated" };
void [webhooks, created, scoped, createdRecord, updatedRecord, removedRecord, subscription, conversation, priceEvent];

export type HookDiscoveryContracts = [
  True<Missing<typeof arky.space, "buildHook" | "webhook">>,
  True<"find" extends keyof typeof arky.automation ? true : false>,
  True<Equal<keyof WebhookTrigger, "type" | "events" | "node_key">>,
  True<Equal<keyof WebhookStep, "type" | "url" | "headers" | "secret">>,
  True<Equal<WebhookTrigger["events"], WebhookEvent[]>>,
  True<Equal<WebhookStep["headers"], Record<string, SecretInput>>>,
  True<"event" extends keyof WebhookEvent ? false : true>,
  True<Equal<Extract<WebhookEvent, { type: "record.created" }>["collections"], { type: "all" } | { type: "ids"; collection_ids: string[] }>>,
  True<Equal<Extract<WebhookEvent, { type: "record.created" }>["fields"], WebhookRecordFields>>,
  True<Equal<Extract<WebhookEvent, { type: "record.updated" }>["collections"], { type: "all" } | { type: "ids"; collection_ids: string[] }>>,
  True<Equal<Extract<WebhookEvent, { type: "record.deleted" }>["collections"], { type: "all" } | { type: "ids"; collection_ids: string[] }>>,
  True<Equal<Extract<WebhookEvent["type"], `record.${string}`>, "record.created" | "record.updated" | "record.deleted">>,
  True<Equal<Extract<WebhookEvent["type"], `conversation${string}`>, "conversation.created" | "conversation.updated" | "conversation_message.created">>,
  True<Equal<Extract<WebhookEvent["type"], `access_offering.${string}` | `price.${string}`>, "access_offering.created" | "access_offering.updated" | "access_offering.deleted" | "price.created" | "price.updated" | "price.deleted">>,
  True<Equal<Extract<WebhookEvent["type"], `booking_offering.${string}`>, "booking_offering.created" | "booking_offering.updated" | "booking_offering.deleted">>,
  True<Equal<Extract<WebhookEvent["type"], `subscription.${string}`>,
    | "subscription.activated" | "subscription.paused" | "subscription.resumed"
    | "subscription.blocked" | "subscription.cancelled" | "subscription.renewed" | "subscription.payment_failed"
    | "subscription.switched" | "subscription.renewal_skipped"
    | "subscription.payment_method_changed">>,
  True<Equal<Extract<WebhookEvent["type"], `package.${string}` | `package_item${string}` | `package_member.${string}`>, never>>,
  True<Equal<Extract<WebhookEvent["type"], `fiscal_receipt.${string}` | `invoice.${string}` | `credit_note.${string}`>,
    | "fiscal_receipt.done" | "fiscal_receipt.refused" | "fiscal_receipt.unknown"
    | "invoice.issued" | "invoice.outside_number_removed" | "invoice.discarded" | "invoice.reversed"
    | "credit_note.issued" | "credit_note.outside_number_removed">>,
];
