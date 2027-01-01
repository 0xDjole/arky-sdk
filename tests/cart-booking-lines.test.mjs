import assert from "node:assert/strict";
import test from "node:test";

import { initialize } from "../dist/index.js";
import {
  apiUrl,
  cartRecord,
  factoryId,
  fixedIdFactories,
  ids,
  recordFetch,
  storefrontIdentity,
  visitorStorage,
} from "./helpers/arky-fixtures.mjs";

const clientBase = `/v1/spaces/${ids.space}`;
const doctorOffering = "6a1f2b3c-4d5e-4f60-8a7b-9c0d1e2f3a4b";
const nurseOffering = "7b2a3c4d-5e6f-4a71-9b8c-0d1e2f3a4b5c";
const doctorRule = "1d3f5b7a-8e40-4c62-9f1b-3a5c7e9d2b84";
const nurseRule = "9f1b3d5e-6c28-4a70-b2d4-8e0a5c7f1b69";
const roomRule = "5e8a1c3f-7b24-4d96-8a0e-2c4f6b8d1e37";
const branch = "ae5d6f7a-8b9c-4da4-8eb0-3a4b5c6d7e8f";
const doctorResource = "8c3b4d5e-6f7a-4b82-8c9d-1e2f3a4b5c6d";
const roomResource = "bf6e7a8b-9cad-4eb5-9fc1-4b5c6d7e8f90";

const picks = [
  { type: "resource", rule_id: doctorRule, booking_resource_id: doctorResource },
  {
    type: "offering",
    rule_id: nurseRule,
    booking_offering_id: nurseOffering,
    resources: [{ rule_id: roomRule, booking_resource_id: roomResource }],
  },
];
const visitType = {
  type: "booking",
  booking_offering_id: doctorOffering,
  location_id: branch,
  requested_interval: { from: 1_800_000_000_000, to: 1_800_001_800_000 },
  guests: 1,
  picks,
};
const visitInput = { id: ids.line, price_id: ids.price, type: visitType };
const visit = {
  ...visitInput,
  record_ids: [ids.submission],
  type: { ...visitType, pass_session: { type: "none" }, allow_overbook: false },
};
const coffee = {
  id: factoryId(7),
  price_id: ids.price,
  record_ids: [],
  type: { type: "product", product_id: ids.product, variant_id: ids.variant, quantity: 1 },
};

function storefront() {
  return initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() }).arky;
}

test("a client booking line names its branch, its guests and one pick for each rule, the resources inside a picked offering included", async (context) => {
  const calls = recordFetch(context, () => cartRecord({ updated_at: 1_700_000_000_002, lines: [visit] }));
  const client = storefront();
  await client.commerce.cart.addLine({
    space_id: ids.space,
    id: ids.cart,
    expected_updated_at: 1_700_000_000_002,
    line: { ...visitInput, type: { ...visitType, booking_type: { type: "main" } } },
  });
  assert.deepEqual(calls.map((call) => [call.method, call.path]), [["POST", `${clientBase}/carts/${ids.cart}/lines`]]);
  assert.deepEqual(calls[0].body, {
    expected_updated_at: 1_700_000_000_002,
    line: {
      ...visitInput,
      record_ids: [],
      type: { ...visitType, pass_session: { type: "none" }, allow_overbook: false },
    },
  }, "a key the line doesn't have never reaches the wire");
});

test("a booking line without its branch, its rules' picks or a real resource is refused before any request", async (context) => {
  const calls = recordFetch(context, () => cartRecord());
  const client = storefront();
  const [doctorPick, nursePick] = picks;
  for (const type of [
    { ...visitType, location_id: "branch" },
    { ...visitType, picks: null },
    { ...visitType, picks: [doctorPick, doctorPick] },
    { ...visitType, picks: [{ ...doctorPick, rule_id: "doctor" }] },
    { ...visitType, picks: [{ ...doctorPick, booking_resource_id: "room" }] },
    { ...visitType, picks: [{ ...nursePick, booking_offering_id: "nurse" }] },
    { ...visitType, picks: [{ ...nursePick, resources: undefined }] },
    { ...visitType, picks: [{ ...nursePick, resources: [nursePick.resources[0], nursePick.resources[0]] }] },
    { ...visitType, picks: [{ type: "any", rule_id: doctorRule }] },
  ]) {
    await assert.rejects(
      async () => client.commerce.cart.addLine({ space_id: ids.space, id: ids.cart, expected_updated_at: 1, line: { ...visitInput, type } }),
      TypeError,
    );
  }
  await assert.rejects(
    async () => client.commerce.cart.addLine({ space_id: ids.space, id: ids.cart, expected_updated_at: 1, line: { ...visitInput, price_id: "price" } }),
    TypeError,
  );
  assert.equal(calls.length, 0);
});

test("a store cart with a booking and its picks saves them unchanged when it saves the cart's lines again", async (context) => {
  const lines = [coffee, visit];
  const calls = recordFetch(context, (call) => {
    if (call.method === "POST" && call.path === `${clientBase}/carts`) {
      return { type: "created", cart: cartRecord({ id: call.body.id, lines }), recovery_token: "token" };
    }
    if (call.method === "PUT" && call.path === `${clientBase}/carts/${ids.cart}`) {
      return cartRecord({
        updated_at: 1_700_000_000_002,
        lines: lines.map((line) => (line.id === coffee.id ? { ...line, type: { ...line.type, quantity: 2 } } : line)),
      });
    }
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  });
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, locale: "en", market: "hrv", sessionStorage: visitorStorage() });
  const cart = store.commerce.cart({ buyer: { type: "identity" } });
  await cart.create({ id: ids.cart });
  await cart.setProductQuantity({ cart_line_id: coffee.id, quantity: 2 });
  const saved = calls.find((call) => call.method === "PUT");
  assert.ok(saved, "the quantity change saves the cart's lines");
  assert.deepEqual(saved.body.lines, [
    { id: coffee.id, price_id: ids.price, record_ids: [], type: { type: "product", variant_id: ids.variant, quantity: 2 } },
    { ...visitInput, record_ids: [ids.submission], type: { ...visitType, pass_session: { type: "none" }, allow_overbook: false } },
  ]);
  assert.equal(cart.booking_lines.get().length, 1);
  assert.equal(cart.item_count.get(), 3);
});
