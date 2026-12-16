import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";

const selectedTenantId = "74f46c74-7776-47f4-a249-a57b80af62bb";
const orderId = "030a5ec0-eccf-430c-8c0a-3a68c842de1f";
const creditId = "6a8c0e2f-4b5d-4e7a-9c1f-3e5a7c9e1b2d";
const cursor = "opaque:page/+=binding";

test("order credits keep exact Order scope and empty-page continuation", async (context) => {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ url: new URL(url), method: init.method ?? "GET" });
    return new Response(JSON.stringify({ items: [], cursor: calls.length === 1 ? cursor : null }), { status: 200, headers: { "content-type": "application/json" } });
  });
  const admin = createArky({ apiUrl: "https://api.example.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const query = { space_id: selectedTenantId, order_id: orderId };
  const first = await admin.commerce.order.reduction.find(query);
  assert.deepEqual(first, { items: [], cursor });
  assert.equal(calls.length, 1);
  assert.deepEqual(await admin.commerce.order.reduction.find({ ...query, limit: 25, cursor: first.cursor }), { items: [], cursor: null });
  assert.equal(calls.length, 2, "Continuation is explicit, not an automatic whole-history scan");
  for (const call of calls) {
    assert.equal(call.method, "GET");
    assert.equal(call.url.pathname, `/v1/tenants/${selectedTenantId}/reductions`);
  }
  assert.deepEqual(Object.fromEntries(calls[0].url.searchParams), { order_id: orderId });
  assert.deepEqual(Object.fromEntries(calls[1].url.searchParams), { order_id: orderId, limit: "25", cursor });
  assert.deepEqual(query, { space_id: selectedTenantId, order_id: orderId });
});

test("fulfillment jobs query keeps exact Order scope and empty-page continuation while fulfillmentJob.find is removed", async (context) => {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ url: new URL(url), method: init.method ?? "GET", body: init.body ? JSON.parse(init.body) : null });
    return new Response(JSON.stringify({ items: [], cursor: calls.length === 1 ? cursor : null }), { status: 200, headers: { "content-type": "application/json" } });
  });
  const admin = createArky({ apiUrl: "https://api.example.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const params = { order_id: orderId };
  const first = await admin.commerce.fulfillmentJob.find({ space_id: selectedTenantId, index: "fulfillment-jobs", ...params });
  assert.deepEqual(first, { items: [], cursor });
  assert.equal(calls.length, 1);
  assert.deepEqual(await admin.commerce.fulfillmentJob.find({ space_id: selectedTenantId, index: "fulfillment-jobs", ...params, limit: 100, cursor: first.cursor }), { items: [], cursor: null });
  assert.equal(calls.length, 2, "Continuation is explicit, not an automatic whole-history scan");
  for (const call of calls) {
    assert.equal(call.method, "POST");
    assert.equal(call.url.pathname, `/v1/tenants/${selectedTenantId}/fulfillment-jobs/query`);
  }
  assert.deepEqual(calls[0].body, { index: "fulfillment-jobs", order_id: orderId });
  assert.deepEqual(calls[1].body, { index: "fulfillment-jobs", order_id: orderId, limit: 100, cursor });
});

test("tenant-wide credit history needs no order, lists by last change, and credits are created under the app's id", async (context) => {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ url: new URL(url), method: init.method ?? "GET", body: init.body ? JSON.parse(init.body) : null });
    return new Response(JSON.stringify(init.method === "GET" ? { items: [], cursor: null } : { id: creditId }), { status: 200, headers: { "content-type": "application/json" } });
  });
  const admin = createArky({ apiUrl: "https://api.example.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  await admin.commerce.order.reduction.find({ space_id: selectedTenantId, sort_field: "updated_at", sort_direction: "desc", limit: 10 });
  const create = {
    id: creditId,
    reason: "Damaged in transit",
    targets: [
      { target: { type: "delivery", delivery_group_id: "4d2b8f61-9c37-4a05-b1e8-6f3a0c7d5e92" }, amount: { type: "part", subtotal_reduction: 500 } },
      { target: { type: "product", line_item_id: "8e1c5a93-2d47-4b06-9f3a-6e0b4d8c2a71", span: { first_unit: 0, quantity: 1 } }, amount: { type: "remaining" } },
    ],
    fiscal_device_id: "2d7f9b14-6c38-4a05-9e21-8b4c0f6a3d57",
  };
  await admin.commerce.order.reduction.create({ space_id: selectedTenantId, order_id: orderId, ...create });
  await admin.commerce.order.reduction.get({ space_id: selectedTenantId, order_id: orderId, reduction_id: creditId });
  await admin.commerce.order.reduction.void({ space_id: selectedTenantId, order_id: orderId, reduction_id: creditId, expected_updated_at: 5, reason: "Credit entered by mistake" });
  assert.deepEqual(calls.map(({ method, url, body }) => [method, url.pathname, url.search, body]), [
    ["GET", `/v1/tenants/${selectedTenantId}/reductions`, "?sort_field=updated_at&sort_direction=desc&limit=10", null],
    ["POST", `/v1/tenants/${selectedTenantId}/orders/${orderId}/reductions`, "", create],
    ["GET", `/v1/tenants/${selectedTenantId}/orders/${orderId}/reductions/${creditId}`, "", null],
    ["POST", `/v1/tenants/${selectedTenantId}/orders/${orderId}/reductions/${creditId}/void`, "", { expected_updated_at: 5, reason: "Credit entered by mistake" }],
  ]);
  assert.deepEqual(calls[1].body.targets[0], { target: { type: "delivery", delivery_group_id: "4d2b8f61-9c37-4a05-b1e8-6f3a0c7d5e92" }, amount: { type: "part", subtotal_reduction: 500 } });
  assert.deepEqual(calls[1].body.targets[1].amount, { type: "remaining" });
  await admin.commerce.order.reduction.create({ space_id: selectedTenantId, order_id: orderId, id: creditId, reason: "Goodwill", targets: [], fiscal_device_id: null });
  assert.deepEqual(calls[4].body, { id: creditId, reason: "Goodwill", targets: [], fiscal_device_id: null });
  await assert.rejects(async () => admin.commerce.order.reduction.create({ space_id: selectedTenantId, order_id: orderId, ...create, id: "credit-1" }), TypeError);
  assert.equal(calls.length, 5);
  assert.equal("orderReduction" in admin.commerce, false);
});

test("the staff order read carries the money left to credit and refund, as the credit and refund writes count it", async (context) => {
  const lineId = "8e1c5a93-2d47-4b06-9f3a-6e0b4d8c2a71";
  const allocationId = "1f3b5d7e-9a2c-4e6a-8b0d-2c4e6a8b0d1f";
  const shown = {
    type: "shown",
    reduction_left: [{ target: { type: "product", line_item_id: lineId, span: { first_unit: 0, quantity: 2 } }, subtotal: 100, total: 100 }],
    refund_allocation_maximums: [{ order_reduction_id: creditId, reduction_line_item_id: allocationId, target: { type: "product", line_item_id: lineId, span: { first_unit: 2, quantity: 1 } }, maximum: 100 }],
  };
  const answers = [{ id: orderId, money_left: shown }, { id: orderId, money_left: { type: "not_shown" } }];
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ url: new URL(url), method: init.method ?? "GET" });
    return new Response(JSON.stringify(answers[calls.length - 1]), { status: 200, headers: { "content-type": "application/json" } });
  });
  const admin = createArky({ apiUrl: "https://api.example.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  assert.deepEqual((await admin.commerce.order.get({ space_id: selectedTenantId, id: orderId })).money_left, shown);
  assert.deepEqual((await admin.commerce.order.get({ space_id: selectedTenantId, id: orderId })).money_left, { type: "not_shown" });
  assert.deepEqual(calls.map(({ method, url }) => [method, url.pathname, url.search]), [
    ["GET", `/v1/tenants/${selectedTenantId}/orders/${orderId}`, ""],
    ["GET", `/v1/tenants/${selectedTenantId}/orders/${orderId}`, ""],
  ]);
});
