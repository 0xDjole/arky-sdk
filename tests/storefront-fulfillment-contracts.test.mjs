import assert from "node:assert/strict";
import test from "node:test";
import { createClient } from "../dist/client.js";
import { apiUrl, fixedIdFactories, ids, storefrontIdentity, recordFetch, visitorStorage, visitorToken } from "./helpers/arky-fixtures.mjs";

const clientBase = `/v1/client/tenants/${storefrontIdentity.tenantId}`;
const returnId = "6d3b9e14-7a28-4c50-b1f6-2e8a4d9c7b03";

test("a buyer reads their order's fulfillment timeline from one exact route", async (context) => {
  const timeline = [{
    fulfillment_job_id: "job",
    order_delivery_group_id: "group",
    method: { type: "delivery" },
    status: { type: "in_progress" },
    timing: { type: "asap" },
    shipments: [{ fulfillment_id: "shipment", status: { type: "dispatched", dispatched_at: 5 }, preparation_started_at: 4, updated_at: 5 }],
  }];
  const calls = recordFetch(context, (_call, count) => ({ items: timeline, cursor: count === 1 ? "jobs:1" : null }));
  const client = createClient({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  assert.deepEqual(await client.commerce.order.findFulfillments({ tenant_id: storefrontIdentity.tenantId, order_id: "order/one" }), { items: timeline, cursor: "jobs:1" });
  assert.deepEqual(await client.commerce.order.findFulfillments({ tenant_id: storefrontIdentity.tenantId, order_id: "order/one", limit: 1, cursor: "jobs:1" }), { items: timeline, cursor: null });
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.url.search]), [
    ["GET", `${clientBase}/orders/order%2Fone/fulfillments`, ""],
    ["GET", `${clientBase}/orders/order%2Fone/fulfillments`, "?limit=1&cursor=jobs%3A1"],
  ]);
  assert.equal(calls[0].headers.get("authorization"), `Bearer ${visitorToken}`);
});

test("a_user_shipment_carries_trackings", async (context) => {
  const trackings = [
    { carrier: "DHL", number: "JD014600003828", url: "https://dhl.example.test/track/JD014600003828" },
    { carrier: "Pošta", number: "RR123456789BA", url: null },
  ];
  const timeline = [{
    fulfillment_job_id: "job",
    order_delivery_group_id: "group",
    method: { type: "delivery" },
    status: { type: "in_progress" },
    timing: { type: "asap" },
    shipments: [{ fulfillment_id: "shipment", status: { type: "dispatched", dispatched_at: 5 }, trackings, preparation_started_at: 4, updated_at: 5 }],
    created_at: 1,
    updated_at: 5,
  }];
  recordFetch(context, () => ({ items: timeline, cursor: null }));
  const client = createClient({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  const { items: [fulfillment] } = await client.commerce.order.findFulfillments({ tenant_id: storefrontIdentity.tenantId, order_id: ids.order });
  assert.deepEqual(fulfillment.shipments[0].trackings, trackings);
});

test("a buyer's return names the drop-off location as decided only when one is chosen, and undecided otherwise", async (context) => {
  const calls = recordFetch(context, () => ({ id: returnId, status: { type: "requested", destination: { type: "undecided" } } }));
  const client = createClient({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  const request = {
    tenant_id: storefrontIdentity.tenantId,
    id: returnId,
    type: { type: "order", order_id: ids.order, lines: [{ id: "line", order_product_line_item_id: ids.line, unit_spans: [{ first_unit: 0, quantity: 1 }], reason: "damaged", items: [{ inventory_item_id: "stock-item", quantity: 1 }] }] },
    destination: { type: "undecided" },
  };
  await client.commerce.return.create(request);
  await client.commerce.return.create({ ...request, destination: { type: "decided", tenant_location_id: "warehouse" } });
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body.destination]), [
    ["POST", `${clientBase}/returns`, { type: "undecided" }],
    ["POST", `${clientBase}/returns`, { type: "decided", tenant_location_id: "warehouse" }],
  ]);
  const { tenant_id: _tenant, ...expectedBody } = request;
  assert.equal("destination_tenant_location_id" in calls[0].body, false);
  assert.deepEqual(calls[0].body, expectedBody);
});
