import assert from "node:assert/strict";
import test from "node:test";
import { createArky, WEBHOOK_UNIT_EVENT_TYPES } from "../dist/index.js";
import { recordFetch } from "./helpers/arky-fixtures.mjs";

const SPACE_ID = "e7b39c05-4a18-4d62-9f3e-8c1a5b2d7f90";
const hookId = "1c7e3a95-6b28-4d40-8f13-9a2e5c0d7b64";
const testId = "5d9b1f37-2a84-4c60-b3e7-8f1a6c4d0e29";

function admin() {
  return createArky({ apiUrl: "https://hooks.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
}

test("webhook automations are queried via automation.find and keep the empty-page continuation", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: "opaque:+/=" }));
  const client = admin();
  assert.equal("buildHook" in client.space, false);
  assert.equal("webhook" in client.space, false);
  const api = client.automation;
  const params = { space_id: SPACE_ID, index: "automations", limit: 1 };
  const page = await api.find(params);
  assert.deepEqual(page, { items: [], cursor: "opaque:+/=" });
  assert.deepEqual(await api.find({ ...params, cursor: page.cursor }), page);
  assert.equal(calls.length, 2);
  for (const [index, call] of calls.entries()) {
    assert.equal(call.method, "POST");
    assert.equal(call.path, `/v1/spaces/${SPACE_ID}/automations/query`);
    assert.deepEqual(call.body, { index: "automations", limit: 1, ...(index === 1 ? { cursor: "opaque:+/=" } : {}) });
  }
});

test("webhook automations keep scoped event types, carry the app-picked id and the version, and a test posts under the automation", async (context) => {
  const calls = recordFetch(context, (call) => call.method === "DELETE" ? { deleted: true } : { id: hookId, ...(call.body ?? {}) });
  const api = admin().automation;
  const events = [
    { type: "record.updated", collections: { type: "all" }, records: { type: "keys", keys: ["guide"] }, fields: { type: "all" } },
    { type: "order.created" },
    { type: "subscription.renewed" },
  ];
  const triggers = [{ key: "events", entry_step_key: "deliver", type: { type: "webhook_events", events } }];
  const steps = [{ key: "deliver", type: { type: "send_webhook", url: "https://receiver.test", headers: {}, secret: "secret", next: { type: "end" } } }];
  const created = await api.create({ space_id: SPACE_ID, id: hookId, key: "receiver", status: "active", triggers, steps });
  assert.deepEqual(created.triggers[0].type.events, events);
  await api.update({ space_id: SPACE_ID, id: hookId, expected_updated_at: 2, key: "receiver", status: "paused", triggers, steps });
  await api.delete({ space_id: SPACE_ID, id: hookId, expected_updated_at: 3 });
  await api.test({ space_id: SPACE_ID, automation_id: hookId, id: testId, step_key: "deliver", language: "en" });
  const base = `/v1/spaces/${SPACE_ID}/automations`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", base, {}, { id: hookId, key: "receiver", status: "active", triggers, steps }],
    ["PUT", `${base}/${hookId}`, {}, { expected_updated_at: 2, key: "receiver", status: "paused", triggers, steps }],
    ["DELETE", `${base}/${hookId}`, { expected_updated_at: "3" }, null],
    ["POST", `${base}/${hookId}/test`, {}, { id: testId, step_key: "deliver", language: "en" }],
  ]);
  await assert.rejects(async () => api.create({ space_id: SPACE_ID, id: "hook", key: "receiver", status: "active", triggers, steps }), TypeError);
  await assert.rejects(async () => api.test({ space_id: SPACE_ID, automation_id: hookId, id: "test", step_key: "deliver", language: "en" }), {
    name: "TypeError",
    message: "The test message id must be a canonical UUID v4 picked by the app",
  });
  assert.equal(calls.length, 4);
});

test("the webhook event list carries the thirteen subscription events and access_offering and price events", () => {
  const subscriptionEvents = [
    "subscription.activated",
    "subscription.renewal_upcoming",
    "subscription.paused",
    "subscription.blocked",
    "subscription.resumed",
    "subscription.cancellation_accepted",
    "subscription.action_required",
    "subscription.ended",
    "subscription.renewed",
    "subscription.payment_failed",
    "subscription.switched",
    "subscription.renewal_skipped",
    "subscription.payment_method_changed",
  ];
  assert.equal(WEBHOOK_UNIT_EVENT_TYPES.length, 145);
  for (const added of ["promotion_code.updated", "credit_note.outside_number_removed", "payment_dispute.opened"]) assert.ok(WEBHOOK_UNIT_EVENT_TYPES.includes(added), added);
  assert.equal(new Set(WEBHOOK_UNIT_EVENT_TYPES).size, WEBHOOK_UNIT_EVENT_TYPES.length);
  assert.deepEqual(WEBHOOK_UNIT_EVENT_TYPES.filter((event) => event.startsWith("subscription.")), [
    ...subscriptionEvents.slice(0, 12),
    "subscription.renewal_waiting",
    ...subscriptionEvents.slice(12),
  ]);
  for (const kept of ["access_offering.created", "access_offering.updated", "access_offering.deleted", "price.created", "price.updated", "price.deleted"]) {
    assert.ok(WEBHOOK_UNIT_EVENT_TYPES.includes(kept), kept);
  }
  for (const added of ["refund.created", "refund.failed", "fulfillment.dispatched", "order_booking_line.attended", "order_product_line.created", "product_variant.created", "inventory_level.updated", "promotion.created", "company_location.created"]) {
    assert.ok(WEBHOOK_UNIT_EVENT_TYPES.includes(added), added);
  }
  for (const retired of ["order.refunded", "fulfillment.sent", "order_booking_item.attended", "order_booking_line.completed", "order_product_item.created", "package.created", "package_item_price.deleted", "package_member.renewed", "space.created", "member.updated", "category.created", "category.updated", "category.deleted"]) {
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
  after("space.updated", [...added.slice(3, 6), "access.created", "access.updated", "access.deleted"]);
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
    "fiscal_receipt.deadline",
    "fiscal_receipt.advance_open",
    "fiscal_receipt.credit_after_receipt",
    "fiscal_device.not_ready",
    "fiscal_certificate.expiring",
    "invoice.counter_held",
    "invoice.outside_number_waiting",
    "invoice.issue_blocked",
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
