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
    { type: "entry.updated", collections: { type: "all" }, entries: { type: "keys", keys: ["guide"] } },
    { type: "form_submission.created", forms: { type: "ids", form_ids: ["form-one", "form-two"] } },
    { type: "order.created" },
    { type: "package_member.renewed" },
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

test("the webhook event list carries the ten package member events and none of the retired subscription or hand-kept member events", () => {
  const memberEvents = [
    "package_member.activated",
    "package_member.paused",
    "package_member.blocked",
    "package_member.resumed",
    "package_member.cancelled",
    "package_member.renewed",
    "package_member.payment_failed",
    "package_member.switched",
    "package_member.renewal_skipped",
    "package_member.payment_method_changed",
  ];
  assert.equal(WEBHOOK_UNIT_EVENT_TYPES.length, 130);
  for (const added of ["promotion_code.updated", "credit_note.outside_number_removed"]) assert.ok(WEBHOOK_UNIT_EVENT_TYPES.includes(added), added);
  assert.equal(new Set(WEBHOOK_UNIT_EVENT_TYPES).size, WEBHOOK_UNIT_EVENT_TYPES.length);
  assert.deepEqual(WEBHOOK_UNIT_EVENT_TYPES.filter((event) => event.startsWith("package_member.")), memberEvents);
  for (const kept of ["package.created", "package.updated"]) assert.ok(WEBHOOK_UNIT_EVENT_TYPES.includes(kept), kept);
  for (const retired of ["package.member_added", "package.member_removed"]) assert.equal(WEBHOOK_UNIT_EVENT_TYPES.includes(retired), false, retired);
  for (const added of ["refund.created", "refund.failed", "fulfillment.dispatched", "order_booking_item.attended", "product_variant.created", "package_item_price.deleted", "inventory_level.updated", "promotion.created", "company_location.created", "package.deleted"]) {
    assert.ok(WEBHOOK_UNIT_EVENT_TYPES.includes(added), added);
  }
  for (const retired of ["order.refunded", "fulfillment.sent", "order_booking_item.completed", "package_member.next_purchase_skipped", "tenant.created", "member.updated", "price.created", "price.updated", "price.deleted"]) {
    assert.equal(WEBHOOK_UNIT_EVENT_TYPES.includes(retired), false, retired);
  }
  assert.deepEqual(WEBHOOK_UNIT_EVENT_TYPES.filter((event) => event.startsWith("subscription.")), []);
});

test("the webhook event list carries the conversation, package, item, access and offering events in the Server's order", () => {
  const added = [
    "conversation.created", "conversation.updated", "conversation_message.created",
    "package.created", "package.updated", "package.deleted",
    "package_item.created", "package_item.updated", "package_item.deleted",
    "package_access.created", "package_access.deleted",
    "booking_offering.created", "booking_offering.updated", "booking_offering.deleted",
    "package_offering.created", "package_offering.updated", "package_offering.deleted",
  ];
  assert.equal(added.length, 17);
  for (const event of added) assert.ok(WEBHOOK_UNIT_EVENT_TYPES.includes(event), event);
  assert.deepEqual(WEBHOOK_UNIT_EVENT_TYPES.slice(0, 3), ["conversation.created", "conversation.updated", "conversation_message.created"]);
  const after = (anchor, events) => {
    const start = WEBHOOK_UNIT_EVENT_TYPES.indexOf(anchor) + 1;
    assert.deepEqual(WEBHOOK_UNIT_EVENT_TYPES.slice(start, start + events.length), events, anchor);
  };
  after("product_variant.deleted", added.slice(3, 11));
  after("booking_service.deleted", added.slice(11, 14));
  after("tenant.updated", added.slice(14));
  assert.equal(WEBHOOK_UNIT_EVENT_TYPES.filter((event) => event === "package.created").length, 1);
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
