import assert from "node:assert/strict";
import test from "node:test";
import { createAdmin, WEBHOOK_UNIT_EVENT_TYPES } from "../dist/admin.js";
import { recordFetch } from "./helpers/arky-fixtures.mjs";

const TENANT_ID = "e7b39c05-4a18-4d62-9f3e-8c1a5b2d7f90";
const hookId = "1c7e3a95-6b28-4d40-8f13-9a2e5c0d7b64";
const testId = "5d9b1f37-2a84-4c60-b3e7-8f1a6c4d0e29";

function admin() {
  return createAdmin({ apiUrl: "https://hooks.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
}

test("webhook rules are found among the tenant's message rules by type and keep the empty-page continuation", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: "opaque:+/=" }));
  const client = admin();
  assert.equal("buildHook" in client.tenant, false);
  assert.equal("webhook" in client.tenant, false);
  const api = client.notification.messageRule;
  const params = { tenant_id: TENANT_ID, type: "webhook", limit: 1 };
  const page = await api.find(params);
  assert.deepEqual(page, { items: [], cursor: "opaque:+/=" });
  assert.deepEqual(await api.find({ ...params, cursor: page.cursor }), page);
  assert.equal(calls.length, 2);
  for (const [index, call] of calls.entries()) {
    assert.equal(call.method, "GET");
    assert.equal(call.body, null);
    assert.equal(call.path, `/v1/tenants/${TENANT_ID}/message-rules`);
    assert.deepEqual(call.query, { type: "webhook", limit: "1", ...(index === 1 ? { cursor: "opaque:+/=" } : {}) });
  }
});

test("webhook rules keep scoped event types, carry the app-picked id and the version, and a test posts under the rule", async (context) => {
  const calls = recordFetch(context, (call) => call.method === "DELETE" ? true : { id: hookId, ...(call.body ?? {}) });
  const api = admin().notification.messageRule;
  const events = [
    { type: "record.updated", collections: { type: "all" }, records: { type: "keys", keys: ["guide"] } },
    { type: "order.created" },
    { type: "subscription.renewed" },
  ];
  const type = { type: "webhook", tenant_id: TENANT_ID, events, url: "https://receiver.test", headers: {}, secret: "secret" };
  const created = await api.create({ tenant_id: TENANT_ID, id: hookId, name: "Receiver", type, status: "active" });
  assert.deepEqual(created.type.events, events);
  await api.update({ tenant_id: TENANT_ID, id: hookId, expected_updated_at: 2, name: "Receiver", type, status: "paused" });
  await api.delete({ tenant_id: TENANT_ID, id: hookId, expected_updated_at: 3 });
  await api.test({ tenant_id: TENANT_ID, message_rule_id: hookId, id: testId, language: "en", wording: "main" });
  const base = `/v1/tenants/${TENANT_ID}/message-rules`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", base, {}, { id: hookId, name: "Receiver", type, status: "active" }],
    ["PUT", `${base}/${hookId}`, {}, { expected_updated_at: 2, name: "Receiver", type, status: "paused" }],
    ["DELETE", `${base}/${hookId}`, { expected_updated_at: "3" }, null],
    ["POST", `${base}/${hookId}/test`, {}, { id: testId, language: "en", wording: "main" }],
  ]);
  await assert.rejects(async () => api.create({ tenant_id: TENANT_ID, id: "hook", name: "Receiver", type, status: "active" }), TypeError);
  await assert.rejects(async () => api.test({ tenant_id: TENANT_ID, message_rule_id: hookId, id: "test", language: "en", wording: "main" }), {
    name: "TypeError",
    message: "The test message id must be a canonical UUID v4 picked by the app",
  });
  assert.equal(calls.length, 4);
});

test("the webhook event list carries the ten subscription events and access_offering and price events", () => {
  const subscriptionEvents = [
    "subscription.activated",
    "subscription.paused",
    "subscription.blocked",
    "subscription.resumed",
    "subscription.cancelled",
    "subscription.renewed",
    "subscription.payment_failed",
    "subscription.switched",
    "subscription.renewal_skipped",
    "subscription.payment_method_changed",
  ];
  assert.equal(WEBHOOK_UNIT_EVENT_TYPES.length, 122);
  for (const added of ["promotion_code.updated", "credit_note.outside_number_removed"]) assert.ok(WEBHOOK_UNIT_EVENT_TYPES.includes(added), added);
  assert.equal(new Set(WEBHOOK_UNIT_EVENT_TYPES).size, WEBHOOK_UNIT_EVENT_TYPES.length);
  assert.deepEqual(WEBHOOK_UNIT_EVENT_TYPES.filter((event) => event.startsWith("subscription.")), subscriptionEvents);
  for (const kept of ["access_offering.created", "access_offering.updated", "access_offering.deleted", "price.created", "price.updated", "price.deleted"]) {
    assert.ok(WEBHOOK_UNIT_EVENT_TYPES.includes(kept), kept);
  }
  for (const added of ["refund.created", "refund.failed", "fulfillment.dispatched", "order_booking_item.attended", "product_variant.created", "inventory_level.updated", "promotion.created", "company_location.created"]) {
    assert.ok(WEBHOOK_UNIT_EVENT_TYPES.includes(added), added);
  }
  for (const retired of ["order.refunded", "fulfillment.sent", "order_booking_item.completed", "package.created", "package_item_price.deleted", "package_member.renewed", "tenant.created", "member.updated", "category.created", "category.updated", "category.deleted"]) {
    assert.equal(WEBHOOK_UNIT_EVENT_TYPES.includes(retired), false, retired);
  }
});

test("the webhook event list carries the conversation, access_offering, access, price, and booking offering events in the Server's order", () => {
  const added = [
    "conversation.created", "conversation.updated", "conversation_message.created",
    "access_offering.created", "access_offering.updated", "access_offering.deleted",
    "price.created", "price.updated", "price.deleted",
    "booking_offering.created", "booking_offering.updated", "booking_offering.deleted",
  ];
  assert.equal(added.length, 12);
  for (const event of added) assert.ok(WEBHOOK_UNIT_EVENT_TYPES.includes(event), event);
  assert.deepEqual(WEBHOOK_UNIT_EVENT_TYPES.slice(0, 3), ["conversation.created", "conversation.updated", "conversation_message.created"]);
  const after = (anchor, events) => {
    const start = WEBHOOK_UNIT_EVENT_TYPES.indexOf(anchor) + 1;
    assert.deepEqual(WEBHOOK_UNIT_EVENT_TYPES.slice(start, start + events.length), events, anchor);
  };
  after("product_variant.deleted", added.slice(6, 9));
  after("tenant.updated", [...added.slice(3, 6), "access.created", "access.updated", "access.deleted"]);
  after("booking_service.deleted", added.slice(9, 12));
  assert.equal(WEBHOOK_UNIT_EVENT_TYPES.filter((event) => event === "access_offering.created").length, 1);
  for (const filtered of ["form_submission.created", "form_submission.stage_changed", "form_submission.deleted", "collection.created", "entry.updated"]) {
    assert.equal(WEBHOOK_UNIT_EVENT_TYPES.includes(filtered), false, filtered);
  }
});

test("the webhook event list carries the fiscal receipt, invoice and credit note events right after the order payment events, in the Server's order", () => {
  const added = [
    "fiscal_receipt.done",
    "fiscal_receipt.refused",
    "fiscal_receipt.unknown",
    "invoice.issued",
    "invoice.outside_number_removed",
    "invoice.discarded",
    "invoice.reversed",
    "credit_note.issued",
    "credit_note.outside_number_removed",
  ];
  const start = WEBHOOK_UNIT_EVENT_TYPES.indexOf("order.payment_failed") + 1;
  assert.deepEqual(WEBHOOK_UNIT_EVENT_TYPES.slice(start, start + added.length), added);
  assert.equal(WEBHOOK_UNIT_EVENT_TYPES[start + added.length], "refund.created");
});
