import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";
import { apiUrl, factoryOrderToken, fixedIdFactories, ids, recordFetch, visitorStorage, visitorToken } from "./helpers/arky-fixtures.mjs";

const SPACE_ID = "9d3e7b50-1a26-4f8c-b74e-0c5a2d9f6e13";

const shared = {
  company_location_id: ids.companyLocation,
  query: "ORD-2026",
  statuses: ["confirmed", "partially_cancelled"],
  sources: ["renewal"],
  product_statuses: ["confirmed"],
  booking_statuses: ["attended", "no_show"],
  product_ids: [ids.product],
  booking_service_ids: ["service"],
  booking_resource_ids: ["resource"],
  from: 0,
  to: 20,
  created_at_from: 0,
  created_at_to: 30,
  updated_at_from: 5,
  limit: 1,
  sort_field: "price",
  sort_direction: "asc",
};

test("order query keeps combined filters, chosen ordering, opaque continuation via order.find", async (context) => {
  const calls = recordFetch(context, (_call, count) => ({ items: [], cursor: count === 1 ? "order:+/=" : null }));
  const arky = createArky({ apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA", ...fixedIdFactories });
  const filters = { identity_id: ids.user, company_id: ids.company, grant_ids: [ids.accessGrant], delivery_steps: ["ready", "dispatched"], ...shared };
  const first = await arky.commerce.order.find({ space_id: SPACE_ID, index: "orders", ...filters });
  assert.deepEqual(first, { items: [], cursor: "order:+/=" });
  assert.deepEqual(await arky.commerce.order.find({ space_id: SPACE_ID, index: "orders", ...filters, cursor: first.cursor }), { items: [], cursor: null });
  assert.equal(calls.length, 2);
  assert.equal(calls[1].body.cursor, first.cursor);
  for (const call of calls) {
    assert.equal(call.path, `/v1/spaces/${SPACE_ID}/orders/query`);
    assert.equal(call.method, "POST");
    assert.equal(call.body.index, "orders");
    assert.equal(call.body.identity_id, ids.user);
    assert.equal(call.headers.get("authorization"), "Bearer arky_api_ttttttttttttttttttttttttttttttttttttttttttA");
  }
});

test("order reads go through unified space routes with session or token", async (context) => {
  const calls = recordFetch(context, (call) => call.path.endsWith("/fulfillments") ? { items: [], cursor: null } : { id: ids.order });
  const orders = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() }).commerce.order;
  await orders.get({ space_id: SPACE_ID, id: ids.order });
  assert.deepEqual(await orders.findFulfillments({ space_id: SPACE_ID, order_id: ids.order }), { items: [], cursor: null });
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [
    ["GET", `/v1/spaces/${SPACE_ID}/orders/${ids.order}`],
    ["GET", `/v1/spaces/${SPACE_ID}/orders/${ids.order}/fulfillments`],
  ]);
  for (const call of calls) assert.equal(call.headers.get("authorization"), `Bearer ${visitorToken}`);
});

test("staff query Orders and order booking lines and read invoices of several Orders, by number or by document time", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: null }));
  const arky = createArky({ apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const admin = arky.commerce.order;
  const invoices = arky.commerce.orderInvoice;
  const otherOrder = "4b6d8f0a-2c3e-4f5a-9b7c-1d3e5f7a9b2c";
  const branch = "5c7e9a1b-3d4f-4a6b-8c9d-2e4f6a8b0c3d";
  await admin.find({ space_id: SPACE_ID, index: "orders", statuses: ["confirmed"], product_ids: [ids.product] });
  await admin.findBookingItems({ space_id: SPACE_ID, index: "order_booking_lines", location_id: branch, not_invoiced: true, statuses: ["attended"], limit: 50 });
  await invoices.find({ space_id: SPACE_ID, order_ids: [ids.order, otherOrder] });
  await invoices.find({ space_id: SPACE_ID, number: "2026-00042" });
  await invoices.find({ space_id: SPACE_ID, document_at_from: 1_700_000_000_000, document_at_to: 1_700_086_400_000, limit: 20 });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `/v1/spaces/${SPACE_ID}/orders/query`, {}, { index: "orders", statuses: ["confirmed"], product_ids: [ids.product] }],
    ["POST", `/v1/spaces/${SPACE_ID}/orders/booking-lines/query`, {}, { index: "order_booking_lines", location_id: branch, not_invoiced: true, statuses: ["attended"], limit: 50 }],
    ["GET", `/v1/spaces/${SPACE_ID}/order-invoices/by-filter`, { order_ids: JSON.stringify([ids.order, otherOrder]) }, null],
    ["GET", `/v1/spaces/${SPACE_ID}/order-invoices/by-filter`, { number: "2026-00042" }, null],
    ["GET", `/v1/spaces/${SPACE_ID}/order-invoices/by-filter`, { document_at_from: "1700000000000", document_at_to: "1700086400000", limit: "20" }, null],
  ]);
  for (const removed of ["findBookingLines", "invoice"]) assert.equal(removed in admin, false, removed);
});

test("staff read a booking line's reminder outcomes and the products an Order's lines name, and a buyer reads the same products under the Order token", async (context) => {
  const products = [{ type: "found", id: ids.product, key: "milkpal" }, { type: "gone", id: ids.variant }];
  const calls = recordFetch(context, (call) => call.path.endsWith("/reminders") ? [{ automation_node_id: ids.line, result: null, sent_at: null }] : products);
  const admin = createArky({ apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" }).commerce.order;
  await admin.findBookingReminders({ space_id: SPACE_ID, order_id: ids.order, order_booking_item_id: ids.line });
  assert.deepEqual(await admin.findProducts({ space_id: SPACE_ID, order_id: ids.order, ids: [ids.product, ids.variant] }), products);
  const shop = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  const token = factoryOrderToken;
  assert.deepEqual(await shop.commerce.order.findProducts({ space_id: SPACE_ID, order_id: ids.order, ids: [ids.product] }, { order_token: token }), products);
  assert.deepEqual(calls.map(({ method, path, query }) => [method, path, query]), [
    ["GET", `/v1/spaces/${SPACE_ID}/orders/${ids.order}/booking-lines/${ids.line}/reminders`, {}],
    ["GET", `/v1/spaces/${SPACE_ID}/orders/${ids.order}/products`, { ids: JSON.stringify([ids.product, ids.variant]) }],
    ["GET", `/v1/spaces/${SPACE_ID}/orders/${ids.order}/products`, { ids: JSON.stringify([ids.product]) }],
  ]);
  assert.equal(calls[2].headers.get("x-arky-order-token"), token);
});
