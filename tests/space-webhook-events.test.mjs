import assert from "node:assert/strict";
import test from "node:test";
import { createArky, WEBHOOK_UNIT_EVENT_TYPES } from "../dist/index.js";
import { recordFetch } from "./helpers/arky-fixtures.mjs";

const spaceId = "3b21b61d-7162-414c-a73a-888ccbc57c3e";
const webhookId = "8a2c4e6b-0d1f-4a3c-9e5b-7d9f1b3d5f7a";

test("space webhook automations subscribe to price events by their Server names", async (context) => {
  for (const event of ["price.created", "price.updated", "price.deleted"]) {
    assert.ok(WEBHOOK_UNIT_EVENT_TYPES.includes(event), event);
  }
  for (const retired of ["package_item_price.created", "package_item_price.updated", "package_item_price.deleted"]) {
    assert.equal(WEBHOOK_UNIT_EVENT_TYPES.includes(retired), false, retired);
  }
  const calls = recordFetch(context, () => ({ id: webhookId }));
  const events = [{ type: "price.created" }, { type: "price.deleted" }];
  const triggers = [{ key: "events", entry_step_key: "deliver", type: { type: "webhook_events", events } }];
  const steps = [{ key: "deliver", type: { type: "send_webhook", url: "https://hooks.example.test/arky", headers: {}, secret: "whsec_contract", next: { type: "end" } } }];
  await createArky({ apiUrl: "https://webhooks.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" }).automation.create({
    space_id: spaceId,
    id: webhookId,
    key: "prices",
    status: "active",
    triggers,
    steps,
  });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${spaceId}/automations`, { id: webhookId, key: "prices", status: "active", triggers, steps }],
  ]);
});

test("space webhook rules subscribe to fulfillment events under the one name of a fulfillment", () => {
  for (const event of ["fulfillment.created", "fulfillment.held", "fulfillment.released", "fulfillment.moved", "fulfillment.ready", "fulfillment.dispatched", "fulfillment.delivered", "fulfillment.collected", "fulfillment.cancelled"]) {
    assert.ok(WEBHOOK_UNIT_EVENT_TYPES.includes(event), event);
  }
  assert.deepEqual(WEBHOOK_UNIT_EVENT_TYPES.filter((event) => event.startsWith("fulfillment_job.") || event.startsWith("shipment.")), []);
});

test("space webhook automations subscribe to fiscal receipt, invoice and credit note events by their Server names", async (context) => {
  const events = [
    { type: "fiscal_receipt.done" },
    { type: "fiscal_receipt.refused" },
    { type: "fiscal_receipt.unknown" },
    { type: "invoice.issued" },
    { type: "invoice.outside_number_removed" },
    { type: "invoice.discarded" },
    { type: "invoice.reversed" },
    { type: "credit_note.issued" },
  ];
  for (const { type } of events) assert.ok(WEBHOOK_UNIT_EVENT_TYPES.includes(type), type);
  const calls = recordFetch(context, () => ({ id: webhookId }));
  await createArky({ apiUrl: "https://webhooks.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" }).automation.create({
    space_id: spaceId,
    id: webhookId,
    key: "accounting",
    status: "active",
    triggers: [{ key: "events", entry_step_key: "deliver", type: { type: "webhook_events", events } }],
    steps: [{ key: "deliver", type: { type: "send_webhook", url: "https://hooks.example.test/accounting", headers: {}, secret: "whsec_contract", next: { type: "end" } } }],
  });
  assert.deepEqual(calls[0].body.triggers[0].type.events, events);
});
