import assert from "node:assert/strict";
import test from "node:test";
import { createArky, initialize } from "../dist/index.js";
import { apiUrl, fixedIdFactories, ids, storefrontIdentity, recordFetch, visitorStorage, visitorToken } from "./helpers/arky-fixtures.mjs";

const SPACE_ID = "2f7b4d91-8c36-4a05-b1e9-6d3a0c8f5e27";
const OTHER_SPACE_ID = "a6c1e8f4-3b92-4d57-9e0a-5f2d7b1c8e46";
const returnId = "4d7e1b39-1000-4c62-8a15-9e3f6b0d2c74";
const lineId = "8c2a6e14-5b97-4d03-a1f8-3e6c9b0d7a52";
const disposeActionId = "2b6f0c84-7e19-4d35-a8c2-1f4e9b7d3a60";
const orderReturn = {
  type: "order_return",
  order_id: ids.order,
  lines: [{ id: lineId, order_line_id: ids.line, unit_spans: [{ first_unit: 1, quantity: 1 }], reason: "damaged", note: "Broken on arrival", components: [{ inventory_item_id: "item", quantity: 1 }] }],
};
const rentalReturn = {
  type: "rental_return",
  rental_id: "rental",
  lines: [{ id: lineId, inventory_unit_id: "unit", reason: "rental_ended", note: null }],
};

const clientBase = `/v1/spaces/${storefrontIdentity.spaceId}`;

function arky() {
  return createArky({ apiUrl: "https://api.example.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
}

function returns() {
  return arky().commerce.return;
}

test("a buyer's return is created under the app-picked id and read through unified routes", async (context) => {
  const retained = { id: returnId, status: { type: "requested" } };
  const calls = recordFetch(context, (call) => call.method === "POST" && call.path === `${clientBase}/returns/query` ? { items: [], cursor: "next" } : retained);
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  const request = { id: returnId, type: orderReturn, destination: { type: "undecided" } };
  const before = structuredClone(request);
  assert.deepEqual(await store.commerce.return.create(request), retained);
  assert.deepEqual(await store.commerce.return.find({ index: "returns", order_id: ids.order, limit: 10, cursor: "prior" }), { items: [], cursor: "next" });
  assert.deepEqual(await store.commerce.return.get({ return_id: "return/one" }), retained);
  await store.commerce.return.getOrderOptions({ order_id: ids.order });
  await store.commerce.return.findRentalOptions({ rental_id: "rental/one", limit: 5 });
  assert.deepEqual(request, before);
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.query]), [
    ["POST", `${clientBase}/returns`, {}],
    ["POST", `${clientBase}/returns/query`, {}],
    ["GET", `${clientBase}/returns/return%2Fone`, {}],
    ["GET", `${clientBase}/orders/${ids.order}/return-options`, {}],
    ["GET", `${clientBase}/rentals/rental%2Fone/return-options`, { limit: "5" }],
  ]);
  assert.deepEqual(calls[0].body, request);
  assert.deepEqual(calls[1].body, { index: "returns", order_id: ids.order, limit: 10, cursor: "prior" });
  await assert.rejects(store.commerce.return.create({ ...request, id: "return" }), TypeError);
  assert.equal(calls.length, 5);
  assert.ok(calls.every((call) => call.headers.get("authorization") === `Bearer ${visitorToken}` && !call.headers.has("x-arky-space-id") && !call.headers.has("x-arky-sales-channel-id")));
});

test("a buyer cancels a return or adds its parcel trackings with the exact version, through unified routes", async (context) => {
  const retained = { id: returnId, status: { type: "requested" }, updated_at: 7 };
  const calls = recordFetch(context, () => retained);
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  const trackings = [{ carrier: "DHL", number: "JD0123", url: { type: "text", text: "https://track.example.test/JD0123" } }];
  assert.deepEqual(await store.commerce.return.cancel({ id: returnId, expected_updated_at: 5 }), retained);
  assert.deepEqual(await store.commerce.return.updateTrackings({ id: "return/one", expected_updated_at: 6, trackings }), retained);
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.query, call.body]), [
    ["POST", `${clientBase}/returns/${returnId}/cancel`, {}, { expected_updated_at: 5 }],
    ["POST", `${clientBase}/returns/return%2Fone/trackings`, {}, { expected_updated_at: 6, trackings }],
  ]);
  assert.ok(calls.every((call) => call.headers.get("authorization") === `Bearer ${visitorToken}`));
});

test("return query carries every filter and keeps the empty continuation", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: "next" }));
  const client = arky();
  const api = client.commerce.return;
  const query = { order_id: ids.order, rental_id: "rental", destination_location_id: "warehouse", status: "open", limit: 20, sort_field: "updated_at", sort_direction: "desc" };
  assert.deepEqual(await api.find({ space_id: SPACE_ID, index: "returns", ...query }), { items: [], cursor: "next" });
  assert.equal(calls.length, 1);
  await api.find({ space_id: SPACE_ID, index: "returns", ...query, cursor: "next" });
  assert.equal(calls[0].path, `/v1/spaces/${SPACE_ID}/returns/query`);
  assert.deepEqual(calls[0].body, { index: "returns", ...query });
  assert.deepEqual(calls[1].body, { index: "returns", ...query, cursor: "next" });
  assert.equal(calls.length, 2);
  assert.deepEqual(Object.keys(api).sort(), ["cancel", "create", "credit", "execute", "find", "findByOrder", "findByRental", "findRentalOptions", "get", "getDestinationOptions", "getInspectionUnit", "getOrderOptions", "updateTrackings"]);
});

test("staff returns are created under the app-picked id, and every action goes to execute with the return version", async (context) => {
  const retained = { id: returnId, trackings: [], status: { type: "requested_to", location_id: "warehouse" } };
  const calls = recordFetch(context, () => retained);
  const api = returns();
  const create = { space_id: SPACE_ID, id: returnId, type: orderReturn, destination: { type: "decided", location_id: "warehouse" } };
  assert.deepEqual(await api.create(create), retained);
  await api.get({ space_id: OTHER_SPACE_ID, return_id: "return/id" });
  await api.create({ ...create, type: rentalReturn });
  const items = [{ line_id: lineId, inventory_item_id: "item", quantity: 1, inventory_unit_ids: [] }];
  const commands = [
    { type: "approve", destination: { type: "undecided" }, notify_party: true },
    { type: "decide", location_id: "warehouse" },
    { type: "decline", reason: "Outside the return window", notify_party: false },
    { type: "receive", items },
    { type: "dispose", change_id: disposeActionId, items: items.map((item) => ({ ...item, disposition: { type: "not_restocked", reason: "Broken seal" } })) },
    { type: "missing", items: [{ line_id: lineId, inventory_item_id: "item", quantity: 1 }] },
    { type: "tracking", trackings: [{ carrier: "DHL", number: "123", url: { type: "none" } }] },
    { type: "tracking", trackings: [] },
    { type: "cancel" },
  ];
  for (const command of commands) await api.execute({ space_id: SPACE_ID, return_id: returnId, expected_updated_at: 1_700_000_000_000, command });
  const { space_id: _space, ...createBody } = create;
  assert.deepEqual(calls[0].body, createBody);
  assert.equal(calls[0].path, `/v1/spaces/${SPACE_ID}/returns`);
  assert.equal(calls[1].path, `/v1/spaces/${OTHER_SPACE_ID}/returns/return%2Fid`);
  assert.deepEqual(calls[2].body, { ...createBody, type: rentalReturn });
  calls.slice(3).forEach((call, index) => {
    assert.equal(call.method, "POST");
    assert.equal(call.path, `/v1/spaces/${SPACE_ID}/returns/${returnId}/command`);
    assert.deepEqual(call.body, { expected_updated_at: 1_700_000_000_000, command: commands[index] });
  });
  await assert.rejects(async () => api.create({ ...create, id: "return" }), {
    name: "TypeError",
    message: "The return id must be a canonical UUID v4 picked by the app",
  });
  for (const change_id of [undefined, "dispose", disposeActionId.toUpperCase()]) {
    await assert.rejects(
      async () => api.execute({ space_id: SPACE_ID, return_id: returnId, expected_updated_at: 1_700_000_000_000, command: { type: "dispose", change_id, items: [] } }),
      { name: "TypeError", message: "The change id must be a canonical UUID v4 picked by the app" },
    );
  }
  assert.equal(calls.length, 3 + commands.length);
});

test("a return read answers each line's product with the return, and only staff read the received units and why goods weren't restocked", async (context) => {
  const read = (component, disposition) => ({
    id: returnId,
    space_id: SPACE_ID,
    type: {
      type: "order_return",
      order_id: ids.order,
      lines: [{
        id: lineId,
        order_line_id: ids.line,
        unit_spans: [{ first_unit: 1, quantity: 1 }],
        reason: "damaged",
        note: { type: "text", text: "Broken on arrival" },
        components: [{
          inventory_item_id: "item",
          expected: 1,
          received: 1,
          missing: 0,
          decisions: [{ quantity: 1, disposition, decided_at: 1_700_000_000_000 }],
          ...component,
        }],
      }],
    },
    requester: { type: "identity", identity_id: ids.user },
    trackings: [{ carrier: "DHL", number: "JD0123", url: { type: "none" } }],
    status: { type: "open", location_id: "warehouse" },
    created_at: 1_700_000_000_000,
    updated_at: 1_700_000_000_000,
    products: [
      { line_id: lineId, product: { id: "product", key: "espresso-beans" } },
      { line_id: "removed", product: null },
    ],
  });
  const named = read({ received_inventory_unit_ids: ["unit"] }, { type: "not_restocked", reason: "Broken seal" });
  const shown = read({}, { type: "not_restocked" });
  const calls = recordFetch(context, (call) => (call.path.startsWith(clientBase) ? shown : named));
  const staffRead = await returns().get({ space_id: SPACE_ID, return_id: returnId });
  assert.deepEqual(staffRead, named);
  assert.equal(staffRead.products[0].product.key, "espresso-beans");
  assert.equal(staffRead.products[1].product, null);
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  assert.deepEqual(await store.commerce.return.get({ return_id: returnId }), shown);
  assert.deepEqual(calls.map((call) => [call.method, call.path]), [
    ["GET", `/v1/spaces/${SPACE_ID}/returns/${returnId}`],
    ["GET", `${clientBase}/returns/${returnId}`],
  ]);
});

test("approving or declining a return needs an explicit user email choice and sends it as given", async (context) => {
  const calls = recordFetch(context, () => ({ id: returnId }));
  const api = returns();
  const version = { space_id: SPACE_ID, return_id: returnId, expected_updated_at: 9 };
  for (const command of [
    { type: "approve", destination: { type: "decided", location_id: "warehouse" } },
    { type: "decline", reason: "Outside the return window" },
    { type: "approve", destination: { type: "undecided" }, notify_party: "yes" },
  ]) {
    await assert.rejects(async () => api.execute({ ...version, command }), {
      name: "TypeError",
      message: "A return approval or decline requires an explicit notification choice",
    });
  }
  assert.equal(calls.length, 0);
  await api.execute({ ...version, command: { type: "approve", destination: { type: "decided", location_id: "warehouse" }, notify_party: false } });
  await api.execute({ ...version, command: { type: "decline", reason: "Seal broken", notify_party: true } });
  assert.deepEqual(calls.map((call) => call.body.command), [
    { type: "approve", destination: { type: "decided", location_id: "warehouse" }, notify_party: false },
    { type: "decline", reason: "Seal broken", notify_party: true },
  ]);
});

test("a return credit carries the app-picked credit id and the return version, and the option reads name their owner", async (context) => {
  const inspection = { space_id: SPACE_ID, return_id: returnId, line_id: lineId, inventory_item_id: "item", inventory_unit_id: "unit/1" };
  const calls = recordFetch(context, (call) => call.path.endsWith("/credit") ? { id: ids.credit } : call.path.includes("/inspection-units/") ? inspection : call.path.includes("/rentals/") ? { items: [], cursor: null } : { return_id: returnId });
  const api = returns();
  await api.credit({ space_id: SPACE_ID, return_id: returnId, id: ids.credit, expected_updated_at: 5, fiscal_device_id: "2d7f9b14-6c38-4a05-9e21-8b4c0f6a3d57", cashier_name: "Ana Kovač", cashier_tax_id: "01234567890" });
  await api.getDestinationOptions({ space_id: SPACE_ID, return_id: returnId });
  assert.deepEqual(await api.getInspectionUnit({ space_id: SPACE_ID, return_id: returnId, inventory_unit_id: "unit/1" }), inspection);
  await api.getOrderOptions({ space_id: SPACE_ID, order_id: ids.order });
  await api.findRentalOptions({ space_id: SPACE_ID, rental_id: "rental", limit: 3 });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `/v1/spaces/${SPACE_ID}/returns/${returnId}/credit`, {}, { id: ids.credit, expected_updated_at: 5, fiscal_device_id: "2d7f9b14-6c38-4a05-9e21-8b4c0f6a3d57", cashier_name: "Ana Kovač", cashier_tax_id: "01234567890" }],
    ["GET", `/v1/spaces/${SPACE_ID}/returns/${returnId}/destination-options`, {}, null],
    ["GET", `/v1/spaces/${SPACE_ID}/returns/${returnId}/inspection-units/unit%2F1`, {}, null],
    ["GET", `/v1/spaces/${SPACE_ID}/orders/${ids.order}/return-options`, {}, null],
    ["GET", `/v1/spaces/${SPACE_ID}/rentals/rental/return-options`, { limit: "3" }, null],
  ]);
  await assert.rejects(async () => api.credit({ space_id: SPACE_ID, return_id: returnId, id: "credit", expected_updated_at: 5 }), TypeError);
  assert.equal(calls.length, 5);
});
