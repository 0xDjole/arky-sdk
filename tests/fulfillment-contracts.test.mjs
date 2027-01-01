import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";
import { recordFetch } from "./helpers/arky-fixtures.mjs";

const baseUrl = "https://api.example.test";
const spaceId = "6b0e4a28-9d73-4c15-a8f2-3e7c1d5b9a64";
const fulfillmentId = "8a3d5f17-1000-4b29-9e61-0c4f7a2d8b35";
const splitFulfillmentId = "4c7e2a91-5d38-4b06-a1f9-8e3c6b0d2a57";
const deskDevice = "2d7f9b14-6c38-4a05-9e21-8b4c0f6a3d57";
const revision = 1_700_000_000_000;

function commerce() {
  return createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" }).commerce;
}

const work = (overrides = {}) => ({
  id: fulfillmentId,
  space_id: spaceId,
  type: { type: "order_delivery", order_id: "order", order_delivery_id: "delivery", timing: { type: "asap" } },
  method: { type: "pickup", location_id: "location" },
  holds: [],
  status: { type: "open" },
  lines: [{
    id: "line",
    space_id: spaceId,
    fulfillment_id: fulfillmentId,
    position: 0,
    type: { type: "order_product", order_line_id: "order-line", order_unit_spans: [{ first_unit: 0, quantity: 5 }], cancelled_units: [], moved_units: [] },
    selected_units: [],
    lot_reference: { type: "none" },
    created_at: revision,
    updated_at: revision,
  }],
  order_number: "1042",
  contact: { email: null, first_name: null, last_name: null, phone: null, buyer: { type: "identity", identity_id: "buyer" } },
  place_of_sale: { type: "none" },
  created_at: revision,
  updated_at: revision,
  ...overrides,
});

test("warehouse slot resolution carries exact unit positions and returns the selected physical units", async (context) => {
  const lines = [{ fulfillment_line_id: "line", unit_spans: [{ first_unit: 2, quantity: 1 }] }];
  const slots = {
    fulfillment_id: "work/id",
    location_id: "location",
    updated_at: revision,
    slots: [{ fulfillment_line_id: "line", unit_index: 2, inventory_item_id: "item", inventory_item_key: "camera", inventory_unit: null }],
  };
  const calls = recordFetch(context, () => slots);
  assert.deepEqual(await commerce().fulfillment.getUnitSlots({ space_id: spaceId, fulfillment_id: "work/id", expected_updated_at: revision, lines }), slots);
  assert.deepEqual(calls.map(({ href, method, body }) => ({ href, method, body })), [
    { href: `${baseUrl}/v1/spaces/${spaceId}/fulfillments/work%2Fid/unit-slots`, method: "POST", body: { expected_updated_at: revision, lines } },
  ]);
});

test("a fulfillment is packed with exact unit selections and lot references, and packing is undone on the same fulfillment", async (context) => {
  const packed = work({ status: { type: "packed" } });
  const calls = recordFetch(context, () => packed);
  const api = commerce().fulfillment;
  const lines = [
    { fulfillment_line_id: "line", selected_units: [{ unit_index: 3, inventory_unit_id: "physical-unit" }], lot_reference: { type: "text", text: "lot-batch-42" } },
    { fulfillment_line_id: "other-line", selected_units: [], lot_reference: { type: "none" } },
  ];
  const request = { space_id: spaceId, fulfillment_id: fulfillmentId, expected_updated_at: revision, command: { type: "pack", lines }, fiscal_device_id: null };
  const before = structuredClone(request);
  assert.deepEqual(await api.execute(request), packed);
  await api.execute({ ...request, command: { type: "undo_packing" } });
  assert.deepEqual(request, before);
  assert.deepEqual(calls.map(({ href, method, body }) => ({ href, method, body })), [
    { href: `${baseUrl}/v1/spaces/${spaceId}/fulfillments/${fulfillmentId}/command`, method: "POST", body: { expected_updated_at: revision, command: { type: "pack", lines }, fiscal_device_id: null } },
    { href: `${baseUrl}/v1/spaces/${spaceId}/fulfillments/${fulfillmentId}/command`, method: "POST", body: { expected_updated_at: revision, command: { type: "undo_packing" }, fiscal_device_id: null } },
  ]);
  await assert.rejects(async () => api.execute({ ...request, space_id: undefined }), TypeError);
  assert.equal(calls.length, 2);
});

test("handing over carries the loaded version, the desk device and the command with its notification choice, tracking list and lot references", async (context) => {
  const calls = recordFetch(context, () => work());
  const api = commerce().fulfillment;
  assert.deepEqual(Object.keys(api).sort(), [
    "execute", "find", "findByOrder", "findByRental", "findItems", "get", "getPickupCash", "getUnitSlots", "markDelivered", "recordPickupCash", "undoDispatch", "updateTracking",
  ]);
  for (const removed of ["fulfillmentJob", "fulfillmentOrder", "fulfillmentPartner", "fulfillmentRoutingPolicy", "fulfillmentRouting", "shipment", "pickup", "shippingLabel", "shippingLabelRefund", "merchantDebit", "merchantDebitReversal", "invoice"]) {
    assert.equal(removed in commerce(), false, removed);
  }
  const tracking = { carrier: "Courier", number: "TRACK-42", url: { type: "text", text: "https://tracking.example.test/42" } };
  const commands = [
    { type: "ready", notify_party: false },
    { type: "ready", notify_party: true },
    { type: "fulfill", timing: { type: "on_time" }, notify_party: true, trackings: [tracking], lot_references: [{ fulfillment_line_id: "line", lot_reference: "batch-42" }] },
    { type: "fulfill", timing: { type: "late", reason: "User agreed to a later collection" }, notify_party: false, trackings: [], lot_references: [] },
    { type: "fulfill", timing: { type: "on_time" }, notify_party: true },
  ];
  for (const [index, command] of commands.entries()) {
    const fiscal_device_id = index % 2 === 0 ? deskDevice : null;
    const request = { space_id: spaceId, fulfillment_id: "fulfillment/id", expected_updated_at: revision, command, fiscal_device_id };
    const before = structuredClone(request);
    await api.execute(request);
    assert.deepEqual(request, before);
    assert.deepEqual(calls.at(-1).body, { expected_updated_at: revision, command, fiscal_device_id });
    assert.equal(calls.at(-1).method, "POST");
    assert.equal(calls.at(-1).href, `${baseUrl}/v1/spaces/${spaceId}/fulfillments/fulfillment%2Fid/command`);
    for (const moved of ["action", "notify_party", "trackings", "lot_references"]) assert.equal(moved in calls.at(-1).body, false, moved);
  }
  assert.equal("trackings" in calls.at(-1).body.command, false);
  assert.equal("lot_references" in calls.at(-1).body.command, false);
  await api.execute({ space_id: spaceId, fulfillment_id: "fulfillment/id", expected_updated_at: revision, command: commands[0], fiscal_device_id: deskDevice, cashier_name: "Ana Kovač", cashier_tax_id: "01234567890" });
  assert.deepEqual(calls.at(-1).body, { expected_updated_at: revision, command: commands[0], fiscal_device_id: deskDevice, cashier_name: "Ana Kovač", cashier_tax_id: "01234567890" });
  assert.equal(calls.length, commands.length + 1);
});

test("tracking changes and delivery confirmation carry the loaded version", async (context) => {
  const tracking = { carrier: "Courier", number: "TRACK-42", url: { type: "none" } };
  const delivered_at = revision + 1000;
  const calls = recordFetch(context, () => work());
  await commerce().fulfillment.updateTracking({ space_id: spaceId, fulfillment_id: "fulfillment/id", expected_updated_at: revision, trackings: [tracking] });
  await commerce().fulfillment.updateTracking({ space_id: spaceId, fulfillment_id: "fulfillment/id", expected_updated_at: revision + 1, trackings: [] });
  await commerce().fulfillment.markDelivered({ space_id: spaceId, fulfillment_id: "fulfillment/id", expected_updated_at: revision + 1, delivered_at, notify_party: true });
  assert.deepEqual(calls.map(({ href, method, body }) => ({ href, method, body })), [
    { href: `${baseUrl}/v1/spaces/${spaceId}/fulfillments/fulfillment%2Fid/tracking`, method: "POST", body: { expected_updated_at: revision, trackings: [tracking] } },
    { href: `${baseUrl}/v1/spaces/${spaceId}/fulfillments/fulfillment%2Fid/tracking`, method: "POST", body: { expected_updated_at: revision + 1, trackings: [] } },
    { href: `${baseUrl}/v1/spaces/${spaceId}/fulfillments/fulfillment%2Fid/delivered`, method: "POST", body: { expected_updated_at: revision + 1, delivered_at, notify_party: true } },
  ]);
});

test("warehouse commands carry the loaded version and the exact command, and a split brings the app-picked id of the new fulfillment", async (context) => {
  const calls = recordFetch(context, () => work());
  const api = commerce().fulfillment;
  const lines = [{ fulfillment_line_id: "line", unit_spans: [{ first_unit: 2, quantity: 3 }] }];
  const commands = [
    { type: "move", to_location_id: "destination" },
    { type: "split", fulfillment_id: splitFulfillmentId, to_location_id: "destination", lines },
    { type: "hand_back", note: "Staff will fulfill" },
    { type: "hold", note: "Awaiting user confirmation" },
    { type: "release_hold", hold_id: "hold/id" },
  ];
  for (const command of commands) {
    const request = { space_id: spaceId, fulfillment_id: "work/id", expected_updated_at: revision, command, fiscal_device_id: null };
    const before = structuredClone(request);
    await api.execute(request);
    assert.deepEqual(request, before);
    assert.deepEqual(calls.at(-1).body, { expected_updated_at: revision, command, fiscal_device_id: null });
    assert.equal(calls.at(-1).method, "POST");
    assert.equal(calls.at(-1).href, `${baseUrl}/v1/spaces/${spaceId}/fulfillments/work%2Fid/command`);
  }
  await assert.rejects(async () => api.execute({ space_id: spaceId, fulfillment_id: "work/id", expected_updated_at: revision, command: { ...commands[1], fulfillment_id: "split-1" }, fiscal_device_id: null }), {
    name: "TypeError",
    message: "The fulfillment id must be a canonical UUID v4 picked by the app",
  });
  assert.equal(calls.length, commands.length);
});

test("a pickup clerk records the collected cash as a payment on the fulfillment, with its version, the desk device and the app-picked payment id", async (context) => {
  const paymentId = "2d6f9b14-3a57-4c80-b1e2-7f4a8c0d5e93";
  const payment = {
    id: paymentId, space_id: spaceId, order_id: "order", payment_option_id: "option", payment_option_key: "cash", money: { amount: 4200, currency: "eur" },
    type: { type: "recorded", method: { type: "cash" }, reference: { type: "none" }, status: { type: "active" } }, holds: [], refunds: [], status: "paid", created_at: revision, updated_at: revision,
  };
  const calls = recordFetch(context, () => payment);
  const api = commerce().fulfillment;
  const request = {
    space_id: spaceId,
    fulfillment_id: "work/id",
    id: paymentId,
    expected_fulfillment_updated_at: revision,
    fiscal_device_id: deskDevice,
    money: { amount: 4200, currency: "eur" },
    reference: null,
  };
  const before = structuredClone(request);
  assert.deepEqual(await api.recordPickupCash(request), payment);
  await api.recordPickupCash({ ...request, fiscal_device_id: null, reference: "Till 2", cashier_name: "Ana Kovač", cashier_tax_id: "01234567890" });
  assert.deepEqual(request, before);
  assert.deepEqual(calls.map(({ href, method, body }) => ({ href, method, body })), [
    {
      href: `${baseUrl}/v1/spaces/${spaceId}/fulfillments/work%2Fid/cash-collections`,
      method: "POST",
      body: { id: paymentId, expected_fulfillment_updated_at: revision, fiscal_device_id: deskDevice, money: { amount: 4200, currency: "eur" }, reference: null },
    },
    {
      href: `${baseUrl}/v1/spaces/${spaceId}/fulfillments/work%2Fid/cash-collections`,
      method: "POST",
      body: { id: paymentId, expected_fulfillment_updated_at: revision, fiscal_device_id: null, money: { amount: 4200, currency: "eur" }, reference: "Till 2", cashier_name: "Ana Kovač", cashier_tax_id: "01234567890" },
    },
  ]);
  for (const call of calls) {
    for (const retired of ["payment_id", "expected_payment_updated_at"]) assert.equal(retired in call.body, false, retired);
  }
  await assert.rejects(async () => api.recordPickupCash({ ...request, id: "cash-1" }), {
    name: "TypeError",
    message: "The payment id must be a canonical UUID v4 picked by the app",
  });
  assert.equal(calls.length, 2);
});

test("a pickup clerk reads the cash a pickup still owes on its invoice from the fulfillment, or nothing", async (context) => {
  const due = { order_id: "5d1c7e93-2a46-4b08-9f3e-6c0a8d2b4e71", place_of_sale: { type: "location", location_id: "b63cf6d6-36d4-4c52-b385-52916e66d0b0" }, due: { amount: 4200, currency: "eur" } };
  const replies = [due, null];
  const calls = recordFetch(context, () => replies.shift());
  const api = commerce().fulfillment;
  const request = { space_id: spaceId, fulfillment_id: "work/id" };
  const before = structuredClone(request);
  assert.deepEqual(await api.getPickupCash(request), due);
  assert.equal(await api.getPickupCash(request), null);
  assert.deepEqual(request, before);
  assert.deepEqual(calls.map(({ href, method }) => ({ href, method })), [
    { href: `${baseUrl}/v1/spaces/${spaceId}/fulfillments/work%2Fid/cash-collections`, method: "GET" },
    { href: `${baseUrl}/v1/spaces/${spaceId}/fulfillments/work%2Fid/cash-collections`, method: "GET" },
  ]);
  assert.ok(calls.every((call) => call.body === null));
  await assert.rejects(async () => api.getPickupCash({ fulfillment_id: "work/id" }), TypeError);
  assert.equal(calls.length, 2);
});

test("a fulfillment read gives the order's contact and buyer as the Server derives them, with no recipient", async (context) => {
  const contact = {
    email: null,
    first_name: "Ana",
    last_name: null,
    phone: "+38761000000",
    buyer: { type: "company_location", company_id: "company", company_name: "Buyer Ltd", company_location_id: "location", company_location_name: "Depot" },
  };
  recordFetch(context, () => work({ contact }));
  const read = await commerce().fulfillment.get({ space_id: spaceId, fulfillment_id: fulfillmentId });
  assert.deepEqual(read.contact, contact);
  assert.equal("recipient" in read, false);
});

test("warehouse discovery sends the complete filter and leaves the continuation to the caller", async (context) => {
  const response = { items: [], cursor: "next:/+=" };
  const calls = recordFetch(context, (call) => call.path.endsWith("/items") ? [] : response);
  const api = commerce().fulfillment;
  const query = { order_ids: ["order"], rental_id: "rental", location_id: "warehouse", hold: "out_of_stock", inventory_item_id: "stock-item", status: "open", scheduled_from: revision, scheduled_to: revision + 86_400_000, sort_field: "scheduled_at", sort_direction: "asc", limit: 20, cursor: null };
  assert.deepEqual(await api.find({ space_id: spaceId, index: "fulfillments", ...query }), response);
  for (const status of ["packed", "ready", "dispatched", "delivered", "collected", "cancelled"]) {
    await api.find({ space_id: spaceId, index: "fulfillments", status });
    assert.deepEqual(calls.at(-1).body, { index: "fulfillments", status });
  }
  assert.deepEqual(await api.findItems({ space_id: spaceId, fulfillment_id: "work/id" }), []);
  assert.equal(calls[0].method, "POST");
  assert.equal(calls[0].path, `/v1/spaces/${spaceId}/fulfillments/query`);
  assert.deepEqual(calls[0].body, { index: "fulfillments", ...query });
  assert.deepEqual([calls.at(-1).method, calls.at(-1).path], ["GET", `/v1/spaces/${spaceId}/fulfillments/work%2Fid/items`]);
});
