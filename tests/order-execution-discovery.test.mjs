import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";
import {
  FulfillmentSelectionError,
  fulfillmentExecution,
  fulfillmentLineQuantity,
  fulfillmentLineUnits,
  fulfillmentTrackings,
  isFulfillmentOnHold,
  isFulfillmentScheduled,
  isFulfillmentUnfinished,
  selectFulfillmentSplitUnits,
} from "../dist/utils.js";
import { apiUrl, factoryId, ids, recordFetch } from "./helpers/arky-fixtures.mjs";

const space_id = ids.space;
const now = 1_700_000_000_000;
const address = { name: null, company: null, street1: "1 Main Street", street2: null, city: "Sarajevo", state: null, postal_code: "71000", country: "BA", phone: null, email: null };
const execution = { executed_at: now, timing: { type: "on_time" } };
const tracking = { carrier: "X Express", number: "XE1042", url: { type: "text", text: "https://example.test/XE1042" } };

const orderProduct = (overrides = {}) => ({
  id: factoryId(1),
  space_id,
  fulfillment_id: factoryId(10),
  position: 0,
  type: {
    type: "order_product",
    order_line_id: ids.line,
    order_unit_spans: [{ first_unit: 10, quantity: 10 }],
    cancelled_units: [{ first_unit: 6, quantity: 1 }],
    moved_units: [{ first_unit: 2, quantity: 2 }],
    ...overrides,
  },
  selected_units: [],
  lot_reference: { type: "none" },
  created_at: now,
  updated_at: now,
});

const rentalIssue = (overrides = {}) => ({
  id: factoryId(2),
  space_id,
  fulfillment_id: factoryId(10),
  position: 1,
  type: {
    type: "rental_issue",
    rental_id: factoryId(20),
    grant_version_id: factoryId(21),
    status: { type: "included" },
    ...overrides,
  },
  selected_units: [],
  lot_reference: { type: "none" },
  created_at: now,
  updated_at: now,
});

const rentalReplacement = () => ({
  id: factoryId(3),
  space_id,
  fulfillment_id: factoryId(10),
  position: 0,
  type: { type: "rental_replacement", rental_id: factoryId(20), grant_version_id: factoryId(21) },
  selected_units: [],
  lot_reference: { type: "none" },
  created_at: now,
  updated_at: now,
});

const fulfillment = (overrides = {}) => ({
  id: factoryId(10),
  space_id,
  location_id: factoryId(40),
  type: { type: "manual_delivery", order_id: ids.order, order_delivery_id: factoryId(30), timing: { type: "asap" }, trackings: [] },
  holds: [],
  status: { type: "open" },
  lines: [orderProduct()],
  order_number: "1042",
  contact: { email: null, first_name: "Amra", last_name: null, phone: null, buyer: { type: "identity", identity_id: ids.user } },
  place_of_sale: { type: "none" },
  created_at: now,
  updated_at: now,
  ...overrides,
});

test("order execution queries keep empty continuations, the order filter and exact read routes", async (context) => {
  const cursor = "next:/+==";
  const work = fulfillment();
  const items = [{
    fulfillment_line_id: factoryId(1), order_number: "1042", product_id: ids.product, product_key: "stock-item",
    variant_id: ids.variant, variant_key: "default", variant_sku: null, document_item: { type: "none" }, quantity: 7,
    inventory_requirements: [{ inventory_item_id: factoryId(2), quantity: 7 }],
  }];
  const replies = [{ items: [], cursor }, { items: [], cursor: null }, work, items];
  const calls = recordFetch(context, () => replies.shift());
  const arky = createArky({ apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const api = arky.commerce.fulfillment;
  const scope = { order_ids: [ids.order, ids.otherOrder], on_hold: true, limit: 20 };
  assert.deepEqual(await api.find({ space_id, index: "fulfillments", ...scope }), { items: [], cursor });
  assert.equal(calls.length, 1);
  assert.deepEqual(await api.find({ space_id, index: "fulfillments", ...scope, cursor }), { items: [], cursor: null });
  assert.deepEqual(await api.get({ space_id, fulfillment_id: "fulfillment/id" }), work);
  assert.deepEqual(await api.findItems({ space_id, fulfillment_id: "fulfillment/id" }), items);
  assert.deepEqual(calls[0].body, { index: "fulfillments", ...scope });
  assert.deepEqual(calls[1].body, { index: "fulfillments", ...scope, cursor });
  assert.deepEqual(calls.map((call) => [call.method, call.path]), [
    ["POST", `/v1/spaces/${space_id}/fulfillments/query`],
    ["POST", `/v1/spaces/${space_id}/fulfillments/query`],
    ["GET", `/v1/spaces/${space_id}/fulfillments/fulfillment%2Fid`],
    ["GET", `/v1/spaces/${space_id}/fulfillments/fulfillment%2Fid/items`],
  ]);
  assert.ok([2, 3].every((index) => calls[index].url.search === ""));
  await assert.rejects(async () => api.find({ space_id: "selected/space", index: "fulfillments", ...scope }), TypeError);
  await assert.rejects(async () => api.get({ fulfillment_id: "fulfillment/id" }), TypeError);
  assert.equal(calls.length, 4);
  assert.equal("fulfillmentJob" in arky.commerce, false);
});

test("a line holds the units that were neither moved to another fulfillment nor cancelled, and a rented machine is one unit", () => {
  const line = orderProduct();
  const before = structuredClone(line);
  assert.deepEqual(fulfillmentLineUnits(line), [{ first_unit: 0, quantity: 2 }, { first_unit: 4, quantity: 2 }, { first_unit: 7, quantity: 3 }]);
  assert.equal(fulfillmentLineQuantity(line), 7);
  assert.deepEqual(line, before);
  assert.deepEqual(fulfillmentLineUnits(rentalIssue()), [{ first_unit: 0, quantity: 1 }]);
  for (const status of [{ type: "moved" }, { type: "cancelled" }]) assert.deepEqual(fulfillmentLineUnits(rentalIssue({ status })), []);
  assert.deepEqual(fulfillmentLineUnits(rentalReplacement()), [{ first_unit: 0, quantity: 1 }]);
  assert.equal(fulfillmentLineQuantity(orderProduct({ cancelled_units: [{ first_unit: 0, quantity: 10 }], moved_units: [] })), 0);
});

test("line units handle sparse and large assignments without expanding them", () => {
  const sparse = orderProduct({
    order_unit_spans: [{ first_unit: 5, quantity: 2 }, { first_unit: 11, quantity: 1 }],
    moved_units: [{ first_unit: 0, quantity: 1 }],
    cancelled_units: [{ first_unit: 2, quantity: 1 }],
  });
  assert.deepEqual(fulfillmentLineUnits(sparse), [{ first_unit: 1, quantity: 1 }]);
  const large = fulfillment({
    lines: [orderProduct({ order_unit_spans: [{ first_unit: 0, quantity: 2_000_000_000 }], moved_units: [], cancelled_units: [] })],
  });
  assert.deepEqual(selectFulfillmentSplitUnits(large, factoryId(1), 1_000_000_000), {
    fulfillment_line_id: factoryId(1),
    unit_spans: [{ first_unit: 0, quantity: 1_000_000_000 }],
  });
});

test("line units refuse invalid, uncoalesced, overlapping and over-fragmented ranges", () => {
  const line = (overrides) => orderProduct({ moved_units: [], cancelled_units: [], ...overrides });
  for (const order_unit_spans of [
    [{ first_unit: 4_294_967_295, quantity: 1 }],
    [{ first_unit: 10, quantity: 2 }, { first_unit: 12, quantity: 8 }],
    [{ first_unit: 12, quantity: 8 }, { first_unit: 10, quantity: 1 }],
    [{ first_unit: -1, quantity: 1 }],
    [{ first_unit: 0, quantity: 0 }],
    [{ first_unit: 0.5, quantity: 1 }],
  ]) {
    assert.throws(() => fulfillmentLineUnits(line({ order_unit_spans })), /coalesced/);
  }
  const many = Array.from({ length: 1001 }, (_, index) => ({ first_unit: index * 2, quantity: 1 }));
  assert.throws(() => fulfillmentLineUnits(line({ order_unit_spans: many })), /supported bound/);
  assert.throws(() => fulfillmentLineUnits(line({ moved_units: [{ first_unit: 0, quantity: 1 }], cancelled_units: [{ first_unit: 0, quantity: 1 }] })), /disagree/);
  assert.throws(() => fulfillmentLineUnits(line({ cancelled_units: [{ first_unit: 10, quantity: 1 }] })), /disagree/);
});

test("splitting picks the first remaining units of a line and leaves the fulfillment as it was", () => {
  const work = fulfillment({ lines: [orderProduct(), rentalIssue()] });
  const before = structuredClone(work);
  assert.deepEqual(selectFulfillmentSplitUnits(work, factoryId(1), 5), {
    fulfillment_line_id: factoryId(1),
    unit_spans: [{ first_unit: 0, quantity: 2 }, { first_unit: 4, quantity: 2 }, { first_unit: 7, quantity: 1 }],
  });
  assert.deepEqual(selectFulfillmentSplitUnits(work, factoryId(2), 1), {
    fulfillment_line_id: factoryId(2),
    unit_spans: [{ first_unit: 0, quantity: 1 }],
  });
  assert.deepEqual(work, before);
  assert.throws(() => selectFulfillmentSplitUnits(work, factoryId(1), 8), /exceeds/);
  assert.throws(() => selectFulfillmentSplitUnits(work, factoryId(2), 2), /exceeds/);
  assert.throws(() => selectFulfillmentSplitUnits(work, factoryId(9), 1), FulfillmentSelectionError);
  for (const quantity of [0, -1, 1.5, Infinity, NaN]) {
    assert.throws(() => selectFulfillmentSplitUnits(work, factoryId(1), quantity), FulfillmentSelectionError);
  }
});

test("only a fulfillment that is still in the building can be split, and a replacement never", () => {
  for (const status of [{ type: "open" }, { type: "packed" }, { type: "ready", ready_at: now }]) {
    const work = fulfillment({ status });
    assert.equal(isFulfillmentUnfinished(work), true);
    assert.deepEqual(selectFulfillmentSplitUnits(work, factoryId(1), 1).unit_spans, [{ first_unit: 0, quantity: 1 }]);
  }
  for (const status of [
    { type: "dispatched", execution },
    { type: "delivered", execution, delivered_at: now },
    { type: "collected", execution },
    { type: "cancelled", cancelled_at: now },
  ]) {
    const work = fulfillment({ status });
    assert.equal(isFulfillmentUnfinished(work), false);
    assert.throws(() => selectFulfillmentSplitUnits(work, factoryId(1), 1), /no units to split/);
  }
  const replacement = fulfillment({
    type: { type: "rental_replacement", predecessor_inventory_unit_id: factoryId(50), predecessor_fulfillment_line_id: factoryId(51), predecessor_unit_index: 0, overlap_authorized: false },
    lines: [rentalReplacement()],
  });
  assert.throws(() => selectFulfillmentSplitUnits(replacement, factoryId(3), 1), /can't be split/);
});

test("execution, trackings, waiting time and holds are read from the fulfillment itself", () => {
  assert.equal(fulfillmentExecution(fulfillment()), null);
  assert.equal(fulfillmentExecution(fulfillment({ status: { type: "cancelled", cancelled_at: now } })), null);
  for (const status of [
    { type: "dispatched", dispatched_at: now, timing: execution.timing },
    { type: "delivered", dispatched_at: now, delivered_at: now, timing: execution.timing },
    { type: "collected", collected_at: now, timing: execution.timing },
  ]) {
    assert.deepEqual(fulfillmentExecution(fulfillment({ status })), execution);
  }
  const location_id = factoryId(40);
  assert.deepEqual(fulfillmentTrackings(fulfillment({ type: { type: "manual_delivery", order_id: ids.order, order_delivery_id: factoryId(30), timing: { type: "asap" }, trackings: [tracking] } })), [tracking]);
  assert.deepEqual(fulfillmentTrackings(fulfillment({ type: { type: "automatic_delivery", order_id: ids.order, order_delivery_id: factoryId(30), timing: { type: "asap" }, trackings: [tracking] } })), [tracking]);
  assert.deepEqual(fulfillmentTrackings(fulfillment({ type: { type: "pickup", order_id: ids.order, order_delivery_id: factoryId(30), timing: { type: "asap" } } })), []);

  const later = fulfillment({
    type: { type: "manual_delivery", order_id: ids.order, order_delivery_id: factoryId(30), timing: { type: "window", window: { from: now + 1, to: now + 10 } }, trackings: [] },
  });
  assert.equal(isFulfillmentScheduled(later, now), true);
  assert.equal(isFulfillmentScheduled(later, now + 1), false);
  assert.equal(isFulfillmentScheduled(fulfillment(), now), false);
  assert.equal(isFulfillmentScheduled({ ...later, status: { type: "cancelled", cancelled_at: now } }, now), false);

  const holds = [{ id: factoryId(60), reason: { type: "awaiting_payment" }, created_at: now }];
  assert.equal(isFulfillmentOnHold(fulfillment()), false);
  assert.equal(isFulfillmentOnHold(fulfillment({ holds })), true);
  assert.equal(isFulfillmentOnHold(fulfillment({ holds, status: { type: "cancelled", cancelled_at: now } })), false);
});
