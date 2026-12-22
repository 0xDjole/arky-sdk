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
const roomOffering = "7b2a3c4d-5e6f-4a71-9b8c-0d1e2f3a4b5c";
const roomService = "8c3b4d5e-6f7a-4b82-8c9d-1e2f3a4b5c6d";
const nurseService = "9d4c5e6f-7a8b-4c93-9daf-2f3a4b5c6d7e";
const branch = "ae5d6f7a-8b9c-4da4-8eb0-3a4b5c6d7e8f";
const roomResource = "bf6e7a8b-9cad-4eb5-9fc1-4b5c6d7e8f90";
const price = { price_id: ids.price };

const visit = {
  type: "booking",
  id: ids.line,
  booking_offering_id: doctorOffering,
  location_id: branch,
  resource: { type: "any" },
  requested_interval: { from: 1_800_000_000_000, to: 1_800_001_800_000 },
  supplements: [
    {
      selected: true, from: 0, booking_service_id: roomService,
      booking_offering_id: roomOffering,
      resource: { type: "resource", booking_resource_id: roomResource },
      record_id: null,
      supplements: [{ selected: true, from: 0, booking_service_id: nurseService, booking_offering_id: roomOffering, resource: { type: "any" }, record_id: null, supplements: [] }],
    },
  ],
  capacity_units: 1,
  record_id: null,
  price,
  session: { type: "none" },
};
const coffee = { type: "product", id: factoryId(7), variant_id: ids.variant, quantity: 1, record_id: null, price };

function visitInput() {
  return {
    id: ids.line,
    booking_offering_id: doctorOffering,
    location_id: branch,
    resource: { type: "any" },
    requested_interval: { from: 1_800_000_000_000, to: 1_800_001_800_000 },
    supplements: [
      {
        from: 0, booking_service_id: roomService,
        resource: { type: "resource", booking_resource_id: roomResource },
        supplements: [{ from: 0, booking_service_id: nurseService, resource: { type: "any" }, supplements: [] }],
      },
    ],
    capacity_units: 1,
    price,
  };
}

function storefront() {
  return initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() }).arky;
}

test("a client booking line names its branch, its resource and its supplements, nested supplements included", async (context) => {
  const calls = recordFetch(context, () => cartRecord({ updated_at: 1_700_000_000_002, lines: [visit] }));
  const client = storefront();
  await client.commerce.cart.addBooking({ space_id: ids.space, id: ids.cart, expected_updated_at: 1_700_000_000_002, booking: { ...visitInput(), booking_type: { type: "main" } } });
  assert.deepEqual(calls.map((call) => [call.method, call.path]), [["POST", `${clientBase}/carts/${ids.cart}/booking-items`]]);
  assert.deepEqual(calls[0].body.booking, visitInput(), "an old booking_type never reaches the wire");
  assert.equal("booking_type" in calls[0].body.booking, false);
});

test("a booking line without its branch, its resource or its supplement list is refused before any request", async (context) => {
  const calls = recordFetch(context, () => cartRecord());
  const client = storefront();
  const input = visitInput();
  for (const booking of [
    { ...input, location_id: "branch" },
    { ...input, resource: undefined },
    { ...input, resource: { type: "resource", booking_resource_id: "room" } },
    { ...input, supplements: undefined },
    { ...input, supplements: [{ ...input.supplements[0], from: -60_000 }] },
    { ...input, supplements: [{ ...input.supplements[0], from: 30_000 }] },
    { ...input, supplements: [input.supplements[0], input.supplements[0]] },
    { ...input, supplements: [{ from: 0, booking_service_id: "room", resource: { type: "any" }, supplements: [] }] },
    { ...input, supplements: [{ from: 0, booking_service_id: roomService, resource: { type: "chosen" }, supplements: [] }] },
  ]) {
    await assert.rejects(async () => client.commerce.cart.addBooking({ space_id: ids.space, id: ids.cart, expected_updated_at: 1, booking }), TypeError);
  }
  assert.equal(calls.length, 0);
});

test("a store cart with a booking and its supplements saves them unchanged when it saves the cart's lines again", async (context) => {
  const lines = [coffee, visit];
  const calls = recordFetch(context, (call) => {
    if (call.method === "POST" && call.path === `${clientBase}/carts`) {
      return { type: "created", cart: cartRecord({ id: call.body.id, lines: lines }), recovery_token: "token" };
    }
    if (call.method === "PUT" && call.path === `${clientBase}/carts/${ids.cart}`) {
      return cartRecord({ updated_at: 1_700_000_000_002, lines: lines.map((line) => (line.id === coffee.id ? { ...line, quantity: 2 } : line)) });
    }
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  });
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, locale: "en", market: "hrv", sessionStorage: visitorStorage() });
  const cart = store.commerce.cart({ buyer: { type: "identity" } });
  await cart.create({ id: ids.cart });
  await cart.setProductQuantity({ line_id: coffee.id, quantity: 2 });
  const saved = calls.find((call) => call.method === "PUT");
  assert.ok(saved, "the quantity change saves the cart's lines");
  assert.deepEqual(saved.body.lines, [{ ...coffee, quantity: 2 }, { type: "booking", ...visitInput(), record_id: null, supplements: [
    {
      booking_offering_id: roomOffering, from: 0, booking_service_id: roomService,
      resource: { type: "resource", booking_resource_id: roomResource },
      record_id: null,
      supplements: [{ booking_offering_id: roomOffering, from: 0, booking_service_id: nurseService, resource: { type: "any" }, record_id: null, supplements: [] }],
    },
  ], session: { type: "none" } }]);
  assert.equal(saved.body.lines[1].supplements[0].booking_offering_id, roomOffering, "a saved choice keeps its accepted offering");
  assert.equal(cart.item_count.get(), 3);
});
