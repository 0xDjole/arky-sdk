import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";
import { apiUrl, fixedIdFactories, ids, storefrontIdentity, recordFetch, visitorStorage, visitorToken } from "./helpers/arky-fixtures.mjs";

const clientBase = `/v1/spaces/${storefrontIdentity.spaceId}`;
const returnId = "6d3b9e14-7a28-4c50-b1f6-2e8a4d9c7b03";

const trackings = [
  { carrier: "DHL", number: "JD014600003828", url: { type: "text", text: "https://dhl.example.test/track/JD014600003828" } },
  { carrier: "Pošta", number: "RR123456789BA", url: { type: "none" } },
];

function userFulfillment(overrides = {}) {
  return {
    id: "3c5e7a9b-1d2f-4c68-8b0a-6e4f2d1c9b35",
    order_delivery_id: "7e9b1d3f-5a4c-4e86-9c2d-0f8a6b4c2e17",
    method: { type: "delivery" },
    status: { type: "dispatched", dispatched_at: 5 },
    timing: { type: "asap" },
    lines: [{ order_line_id: ids.line, unit_spans: [{ first_unit: 0, quantity: 2 }] }],
    trackings,
    created_at: 1,
    updated_at: 5,
    ...overrides,
  };
}

test("a buyer reads their order's fulfillments from one exact route, page by page", async (context) => {
  const waiting = userFulfillment({ id: ids.picked, status: { type: "preparing" }, lines: [{ order_line_id: ids.line, unit_spans: [{ first_unit: 2, quantity: 1 }] }], trackings: [] });
  const calls = recordFetch(context, (_call, count) => (count === 1 ? { items: [userFulfillment()], cursor: "next:1" } : { items: [waiting], cursor: null }));
  const client = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  assert.deepEqual(await client.commerce.order.findFulfillments({ space_id: storefrontIdentity.spaceId, order_id: "order/one" }), { items: [userFulfillment()], cursor: "next:1" });
  assert.deepEqual(await client.commerce.order.findFulfillments({ space_id: storefrontIdentity.spaceId, order_id: "order/one", limit: 1, cursor: "next:1" }), { items: [waiting], cursor: null });
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.url.search]), [
    ["GET", `${clientBase}/orders/order%2Fone/fulfillments`, ""],
    ["GET", `${clientBase}/orders/order%2Fone/fulfillments`, "?limit=1&cursor=next%3A1"],
  ]);
  assert.equal(calls[0].headers.get("authorization"), `Bearer ${visitorToken}`);
});

test("each buyer fulfillment names its own status, units and trackings", async (context) => {
  const statuses = [
    { type: "scheduled" },
    { type: "pending" },
    { type: "preparing" },
    { type: "ready_for_pickup", ready_at: 3 },
    { type: "dispatched", dispatched_at: 5 },
    { type: "delivered", dispatched_at: 5, delivered_at: 8 },
    { type: "collected", collected_at: 6 },
    { type: "cancelled", cancelled_at: 7 },
  ];
  const items = statuses.map((status) => userFulfillment({
    method: status.type === "ready_for_pickup" || status.type === "collected" ? { type: "pickup", location_id: ids.companyLocation } : { type: "delivery" },
    status,
    trackings: status.type === "dispatched" || status.type === "delivered" ? trackings : [],
  }));
  recordFetch(context, () => ({ items, cursor: null }));
  const client = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  const page = await client.commerce.order.findFulfillments({ space_id: storefrontIdentity.spaceId, order_id: ids.order });
  assert.deepEqual(page.items.map((fulfillment) => fulfillment.status), statuses);
  assert.deepEqual(page.items[4].trackings, trackings);
  assert.deepEqual(page.items[0].lines, [{ order_line_id: ids.line, unit_spans: [{ first_unit: 0, quantity: 2 }] }]);
  for (const fulfillment of page.items) assert.equal("shipments" in fulfillment, false);
});

test("a buyer's return names the drop-off location as decided only when one is chosen, and undecided otherwise", async (context) => {
  const calls = recordFetch(context, (call) => ({ id: returnId, status: call.body.destination.type === "decided" ? { type: "requested_to", location_id: call.body.destination.location_id } : { type: "requested" } }));
  const client = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  const request = {
    space_id: storefrontIdentity.spaceId,
    id: returnId,
    type: { type: "order_return", order_id: ids.order, lines: [{ id: "line", order_line_id: ids.line, unit_spans: [{ first_unit: 0, quantity: 1 }], reason: "damaged", components: [{ inventory_item_id: "stock-item", quantity: 1 }] }] },
    destination: { type: "undecided" },
  };
  assert.deepEqual((await client.commerce.return.create(request)).status, { type: "requested" });
  assert.deepEqual((await client.commerce.return.create({ ...request, destination: { type: "decided", location_id: "warehouse" } })).status, { type: "requested_to", location_id: "warehouse" });
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body.destination]), [
    ["POST", `${clientBase}/returns`, { type: "undecided" }],
    ["POST", `${clientBase}/returns`, { type: "decided", location_id: "warehouse" }],
  ]);
  const { space_id: _space, ...expectedBody } = request;
  assert.equal("destination_location_id" in calls[0].body, false);
  assert.deepEqual(calls[0].body, expectedBody);
});
