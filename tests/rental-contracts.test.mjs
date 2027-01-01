import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";
import { apiUrl, fixedIdFactories, ids, storefrontIdentity, recordFetch, visitorStorage, visitorToken } from "./helpers/arky-fixtures.mjs";

const clientBase = `/v1/spaces/${storefrontIdentity.spaceId}`;
const SPACE_ID = "6c1e9a47-2b58-4d93-8f0a-3e7b5d2c9f14";
const OTHER_SPACE_ID = "d4a8f2c6-9e13-4b75-a06d-1c5e8b3f7a29";
const rentalId = "0b5e3a7c-2d48-4d1f-9a2e-6c8b4f0d3e57";
const otherRentalId = "7f3c1a85-4e29-4b60-a1d7-9c2e5b8f0a36";
const fulfillmentLineId = "2d8e4b61-9a37-4c05-8f1e-6b3d0a7c5e92";
const fulfillmentId = "9a1c5e37-6b28-4d40-b3f9-1e7d2c8a4b65";
const grantVersionId = "3b7d9f1a-5c26-4e80-9a4b-7d1f3c5e8a02";
const grantItemId = "8c2e4a6d-1f3b-4957-b8d0-2a4c6e9f1b73";
const now = 1_700_000_000_000;
const otherMemberId = "4e6a8c0d-2f1b-4d3e-9a5c-7b9d1f3e5a6c";

function arky() {
  return createArky({ apiUrl: "https://api.example.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
}

function commerce() {
  return arky().commerce;
}

test("rental query forwards its filters, keeps the empty continuation and reads the rented terms", async (context) => {
  const rental = { id: rentalId, space_id: OTHER_SPACE_ID, grant_id: ids.accessGrant, origin_order_id: ids.order, grant_version_id: grantVersionId, variant_id: ids.variant, status: { type: "active", grant_item_id: grantItemId }, created_at: now, updated_at: now };
  const detail = { rental, terms: { product_id: ids.product, variant_id: ids.variant, inventory_item_id: "unit-item", product_key: "classic", variant_sku: null }, product: null, units: [] };
  const calls = recordFetch(context, (_call, count) => count <= 2 ? { items: [], cursor: count === 1 ? "next:/+=" : null } : detail);
  const client = arky();
  const api = client.commerce.rental;
  const query = { grant_ids: [ids.accessGrant, otherMemberId], status: "ending_by_space", limit: 20, sort_field: "updated_at", sort_direction: "desc" };
  assert.deepEqual(await api.find({ space_id: SPACE_ID, index: "rentals", ...query }), { items: [], cursor: "next:/+=" });
  assert.deepEqual(await api.find({ space_id: SPACE_ID, index: "rentals", ...query, cursor: "next:/+=" }), { items: [], cursor: null });
  const got = await api.get({ space_id: OTHER_SPACE_ID, id: "rental/id" });
  assert.deepEqual(got, detail);
  assert.equal(got.rental.origin_order_id, ids.order);
  assert.deepEqual(calls.map((call) => [call.method, call.path]), [
    ["POST", `/v1/spaces/${SPACE_ID}/rentals/query`],
    ["POST", `/v1/spaces/${SPACE_ID}/rentals/query`],
    ["GET", `/v1/spaces/${OTHER_SPACE_ID}/rentals/rental%2Fid`],
  ]);
  assert.deepEqual(calls[0].body, { index: "rentals", ...query });
  assert.equal(calls[1].body.cursor, "next:/+=");
  assert.equal(calls[2].url.search, "");
  assert.deepEqual(Object.keys(api).sort(), ["execute", "find", "findByIds", "get"]);
  await assert.rejects(async () => api.get({ id: "rental/id" }), TypeError);
  assert.equal(calls.length, 3);
});

test("rental commands send the loaded version and the typed command, and a replacement brings its app-picked fulfillment ids", async (context) => {
  const calls = recordFetch(context, () => ({ id: rentalId, space_id: SPACE_ID, grant_id: ids.accessGrant, origin_order_id: ids.order, grant_version_id: grantVersionId, variant_id: ids.variant, status: { type: "active", grant_item_id: grantItemId }, created_at: now, updated_at: now }));
  const api = commerce().rental;
  const commands = [
    {
      type: "request_replacement",
      fulfillment_id: fulfillmentId,
      fulfillment_line_id: fulfillmentLineId,
      replacement: { predecessor_inventory_unit_id: "unit", predecessor_fulfillment_line_id: "delivered-line", predecessor_unit_index: 0, overlap_authorized: false },
      location_id: "location",
      method: { type: "delivery", destination: { name: null, company: null, street1: "Hauptstrasse 1", street2: null, city: "Berlin", state: null, postal_code: "10115", country: "DE", phone: null, email: null } },
    },
    { type: "end", reason: "User ended the agreement", return_due: { type: "never" } },
    { type: "end", reason: "Agreed collection date", return_due: { type: "at", at: 1_700_000_100_000 } },
    { type: "close" },
    { type: "resume" },
    { type: "cancel_issue", fulfillment_id: fulfillmentId, fulfillment_line_id: fulfillmentLineId },
  ];
  for (const command of commands) {
    const request = { space_id: SPACE_ID, id: rentalId, expected_updated_at: 1_700_000_000_000, command };
    const before = structuredClone(request);
    await api.execute(request);
    assert.deepEqual(request, before);
    assert.deepEqual(calls.at(-1).body, { expected_updated_at: 1_700_000_000_000, command });
    assert.equal("type" in calls.at(-1).body, false);
  }
  assert.equal(calls.length, commands.length);
  assert.ok(calls.every((call) => call.method === "POST" && call.path === `/v1/spaces/${SPACE_ID}/rentals/${rentalId}/command` && call.url.search === ""));
  const invented = { ...commands[0], fulfillment_id: "work" };
  await assert.rejects(async () => api.execute({ space_id: SPACE_ID, id: rentalId, expected_updated_at: 1, command: invented }), {
    name: "TypeError",
    message: "The fulfillment id must be a canonical UUID v4 picked by the app",
  });
  await assert.rejects(async () => api.execute({ space_id: SPACE_ID, id: rentalId, expected_updated_at: 1, command: { ...commands[0], fulfillment_line_id: "line" } }), {
    name: "TypeError",
    message: "The fulfillment line id must be a canonical UUID v4 picked by the app",
  });
  assert.equal(calls.length, commands.length);
});

test("rental physical work uses the fulfillment routes with exact unit selections", async (context) => {
  const calls = recordFetch(context, (call) => call.path.endsWith("/query") ? { items: [], cursor: null } : {});
  const api = arky().commerce.fulfillment;
  const slots = [{ fulfillment_line_id: fulfillmentLineId, unit_spans: [{ first_unit: 0, quantity: 1 }] }];
  const command = { type: "pack", lines: [{ fulfillment_line_id: fulfillmentLineId, selected_units: [{ unit_index: 0, inventory_unit_id: "unit" }], lot_reference: { type: "none" } }] };
  await api.find({ space_id: SPACE_ID, index: "fulfillments", rental_id: rentalId, limit: 5 });
  await api.getUnitSlots({ space_id: SPACE_ID, fulfillment_id: fulfillmentId, expected_updated_at: now, lines: slots });
  await api.execute({ space_id: SPACE_ID, fulfillment_id: fulfillmentId, expected_updated_at: now, command, fiscal_device_id: null });
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body]), [
    ["POST", `/v1/spaces/${SPACE_ID}/fulfillments/query`, { index: "fulfillments", rental_id: rentalId, limit: 5 }],
    ["POST", `/v1/spaces/${SPACE_ID}/fulfillments/${fulfillmentId}/unit-slots`, { expected_updated_at: now, lines: slots }],
    ["POST", `/v1/spaces/${SPACE_ID}/fulfillments/${fulfillmentId}/command`, { expected_updated_at: now, command, fiscal_device_id: null }],
  ]);
});

test("a rental that waits for its terms or never started reads as stored, and staff list rentals by those statuses", async (context) => {
  const waiting = { id: rentalId, space_id: SPACE_ID, grant_id: ids.accessGrant, origin_order_id: ids.order, grant_version_id: grantVersionId, variant_id: ids.variant, status: { type: "waiting" }, created_at: 1_700_000_000_000, updated_at: 1_700_000_000_000 };
  const withdrawn = { ...waiting, id: otherRentalId, status: { type: "withdrawn", withdrawn_at: 1_700_000_100_000 }, updated_at: 1_700_000_100_000 };
  const terms = { product_id: ids.product, variant_id: ids.variant, inventory_item_id: "unit-item", product_key: "milkpal", variant_sku: null };
  const shown = { product: null, variant_sku: null, units: [] };
  const machine = { id: rentalId, grant_id: ids.accessGrant, product_key: "milkpal", ...shown, created_at: 1_700_000_000_000 };
  const buyerWaiting = { ...machine, status: { type: "waiting" }, updated_at: 1_700_000_000_000 };
  const buyerWithdrawn = { ...machine, id: otherRentalId, status: { type: "withdrawn", withdrawn_at: 1_700_000_100_000 }, updated_at: 1_700_000_100_000 };
  const calls = recordFetch(context, (call) => {
    if (call.path === `/v1/spaces/${SPACE_ID}/rentals/query`) return { items: [{ ...(call.body.status === "waiting" ? waiting : withdrawn), ...shown }], cursor: null };
    if (call.path === `/v1/spaces/${SPACE_ID}/rentals/${rentalId}`) return { rental: waiting, terms, product: null, units: [] };
    if (call.path === `${clientBase}/rentals/query`) return { items: [buyerWaiting, buyerWithdrawn], cursor: null };
    return buyerWithdrawn;
  });
  const staff = arky();
  assert.deepEqual(await staff.commerce.rental.find({ space_id: SPACE_ID, index: "rentals", status: "waiting" }), { items: [{ ...waiting, ...shown }], cursor: null });
  assert.deepEqual(await staff.commerce.rental.find({ space_id: SPACE_ID, index: "rentals", status: "withdrawn" }), { items: [{ ...withdrawn, ...shown }], cursor: null });
  assert.deepEqual(await staff.commerce.rental.get({ space_id: SPACE_ID, id: rentalId }), { rental: waiting, terms, product: null, units: [] });
  const store = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  const listed = await store.commerce.rental.find({ space_id: storefrontIdentity.spaceId, index: "rentals", grant_ids: [ids.accessGrant], limit: 10 });
  assert.deepEqual(listed.items.map((item) => item.status), [{ type: "waiting" }, { type: "withdrawn", withdrawn_at: 1_700_000_100_000 }]);
  assert.deepEqual(await store.commerce.rental.get({ space_id: storefrontIdentity.spaceId, id: otherRentalId }), buyerWithdrawn);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${SPACE_ID}/rentals/query`, { index: "rentals", status: "waiting" }],
    ["POST", `/v1/spaces/${SPACE_ID}/rentals/query`, { index: "rentals", status: "withdrawn" }],
    ["GET", `/v1/spaces/${SPACE_ID}/rentals/${rentalId}`, null],
    ["POST", `${clientBase}/rentals/query`, { index: "rentals", grant_ids: [ids.accessGrant], limit: 10 }],
    ["GET", `${clientBase}/rentals/${otherRentalId}`, null],
  ]);
});

test("a buyer reads their own rentals of one subscription through unified routes", async (context) => {
  const calls = recordFetch(context, (call) => call.path === `${clientBase}/rentals/query` ? { items: [], cursor: null } : { id: rentalId });
  const store = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  await store.commerce.rental.find({ space_id: storefrontIdentity.spaceId, index: "rentals", grant_ids: [ids.accessGrant], limit: 10 });
  await store.commerce.rental.get({ space_id: storefrontIdentity.spaceId, id: rentalId });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${clientBase}/rentals/query`, { index: "rentals", grant_ids: [ids.accessGrant], limit: 10 }],
    ["GET", `${clientBase}/rentals/${rentalId}`, null],
  ]);
  for (const call of calls) assert.equal(call.headers.get("authorization"), `Bearer ${visitorToken}`);
});

test("a buyer's rentals and a quote's rental line answer the rented machine's current product, null once it is gone", async (context) => {
  const machine = { id: ids.product, key: "milkpal" };
  const rental = { id: rentalId, grant_id: ids.accessGrant, product_key: "milkpal", product: machine, variant_sku: "GS-EQP-MILKPAL", status: { type: "active", grant_item_id: grantItemId }, units: [], created_at: 1_700_000_000_000, updated_at: 1_700_000_000_000 };
  const gone = { ...rental, id: otherRentalId, product_key: "retired", product: null };
  const rentalLine = {
    type: "rent_product", access_rule_id: ids.access, product_id: ids.product, product: machine, variant_id: ids.variant, quantity: 1,
    sku: { type: "text", text: "GS-EQP-MILKPAL" }, fulfillment: { type: "none" },
    money: { type: "awaiting_tax", unit_price: 0, discounts: [], waiting_for: "no_delivery" }, totals: { subtotal: 0, discount: 0, tax: 0, total: 0 },
  };
  const quote = { cart_id: ids.cart, lines: [{ type: "subscription", line_id: ids.line, items: [rentalLine] }] };
  const calls = recordFetch(context, (call) => call.path === `${clientBase}/rentals/query` ? { items: [rental, gone], cursor: null } : call.path.endsWith("/quote") ? quote : rental);
  const store = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  const listed = await store.commerce.rental.find({ space_id: storefrontIdentity.spaceId, index: "rentals", grant_ids: [ids.accessGrant], limit: 10 });
  assert.deepEqual(listed.items.map((item) => item.product), [machine, null]);
  const read = await store.commerce.rental.get({ space_id: storefrontIdentity.spaceId, id: rentalId });
  assert.deepEqual(read, rental);
  const quoted = await store.commerce.cart.quote({ space_id: storefrontIdentity.spaceId, id: ids.cart, language: "en" });
  assert.deepEqual(quoted.lines[0].items[0], rentalLine);
  assert.deepEqual(quoted.lines[0].items[0].product, machine);
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [
    ["POST", `${clientBase}/rentals/query`],
    ["GET", `${clientBase}/rentals/${rentalId}`],
    ["POST", `${clientBase}/carts/${ids.cart}/quote`],
  ]);
});

test("a subscription change's quote line states which rental continues with the units it keeps and ships and which rentals end with the units that come back, and every other subscription line states none", async (context) => {
  const grinder = "1c7e5a93-2b48-4d06-9f3e-8a5c1d7b2e40";
  const mill = "6f2d8b14-9c37-4e51-a0b6-3d9e7c2a5f18";
  const keptRental = "4e9a2c57-7d13-4b68-8e0f-2a6c9b3d1f75";
  const endingRental = "9b3f6d21-5e84-4a07-b2c9-7f1e4a8d6c30";
  const rentalChange = {
    items: [
      { access_rule_id: grinder, rental_id: keptRental, kept_quantity: 1, shipped_quantity: 1 },
      { access_rule_id: mill, rental_id: null, kept_quantity: 0, shipped_quantity: 1 },
    ],
    ending: [{ rental_id: endingRental, returned_quantity: 2 }],
  };
  const subscriptionLine = (lineId, start, change) => ({
    type: "subscription",
    line_id: lineId,
    start,
    items: [],
    deliveries: [],
    saves_card: false,
    rental_change: change,
  });
  const quote = {
    cart_id: ids.cart,
    lines: [
      subscriptionLine(
        ids.line,
        {
          type: "switch",
          grant_id: ids.subscription,
          policy: {
            to_access_plan_id: ids.plan,
            actor: "buyer",
            mode: { type: "one_time_on_confirmation" },
            commitment: "keep",
            usage: "continue_compatible",
          },
        },
        rentalChange,
      ),
      subscriptionLine(ids.otherLine, { type: "on_acceptance" }, null),
    ],
  };
  const sent = structuredClone(quote);
  const calls = recordFetch(context, () => quote);
  const store = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  const quoted = await store.commerce.cart.quote({ space_id: storefrontIdentity.spaceId, id: ids.cart, language: "en" });
  assert.deepEqual(quoted, sent);
  const [change, join] = quoted.lines;
  assert.deepEqual(change.rental_change, rentalChange);
  assert.deepEqual(change.rental_change.items.map((item) => [item.access_rule_id, item.rental_id, item.kept_quantity, item.shipped_quantity]), [
    [grinder, keptRental, 1, 1],
    [mill, null, 0, 1],
  ]);
  assert.deepEqual(change.rental_change.ending, [{ rental_id: endingRental, returned_quantity: 2 }]);
  assert.equal(join.rental_change, null);
  assert.equal("rental_change" in join, true);
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [["POST", `${clientBase}/carts/${ids.cart}/quote`]]);
});

test("the space team reads who ended a rental, manually with its reason or Arky with its cause, and finds each by its own status while the buyer reads one ending", async (context) => {
  const base = { id: rentalId, space_id: SPACE_ID, grant_id: ids.accessGrant, origin_order_id: ids.order, grant_version_id: grantVersionId, variant_id: ids.variant, product: null, variant_sku: null, units: [], created_at: 1_700_000_000_000, updated_at: 1_700_000_100_000 };
  const byMember = { ...base, status: { type: "ending_by_space", grant_item_id: grantItemId, requested_at: 1_700_000_100_000, reason: "User ended the agreement", return_due: { type: "at", at: 1_700_600_000_000 } } };
  const bySystem = { ...base, id: otherRentalId, status: { type: "ending_by_platform", grant_item_id: grantItemId, requested_at: 1_700_000_100_000, cause: { type: "subscription_ended" } } };
  const buyerEnding = { id: otherRentalId, grant_id: ids.accessGrant, product_key: "milkpal", product: null, variant_sku: null, units: [], status: { type: "ending", grant_item_id: grantItemId, requested_at: 1_700_000_100_000, return_due: { type: "never" } }, created_at: 1_700_000_000_000, updated_at: 1_700_000_100_000 };
  const calls = recordFetch(context, (call) => call.path.startsWith(`${clientBase}/rentals/`) ? buyerEnding : { items: [byMember, bySystem].filter((rental) => rental.status.type === call.body.status), cursor: null });
  const api = arky().commerce.rental;
  const manual = await api.find({ space_id: SPACE_ID, index: "rentals", status: "ending_by_space" });
  const platform = await api.find({ space_id: SPACE_ID, index: "rentals", status: "ending_by_platform" });
  assert.deepEqual(manual.items, [byMember]);
  assert.deepEqual(platform.items, [bySystem]);
  assert.deepEqual(platform.items[0].status.cause, { type: "subscription_ended" });
  assert.equal("return_due" in platform.items[0].status, false);
  assert.equal("revision_id" in manual.items[0], false);
  const store = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  assert.deepEqual((await store.commerce.rental.get({ space_id: storefrontIdentity.spaceId, id: otherRentalId })).status, { type: "ending", grant_item_id: grantItemId, requested_at: 1_700_000_100_000, return_due: { type: "never" } });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${SPACE_ID}/rentals/query`, { index: "rentals", status: "ending_by_space" }],
    ["POST", `/v1/spaces/${SPACE_ID}/rentals/query`, { index: "rentals", status: "ending_by_platform" }],
    ["GET", `${clientBase}/rentals/${otherRentalId}`, null],
  ]);
});

test("staff list closed rentals with each rental's product and units, and a closed rental keeps the ending it closed", async (context) => {
  const base = { id: rentalId, space_id: SPACE_ID, grant_id: ids.accessGrant, origin_order_id: ids.order, grant_version_id: grantVersionId, variant_id: ids.variant, product: null, variant_sku: null, units: [], created_at: 1_700_000_000_000, updated_at: 1_700_000_200_000 };
  const afterMember = { ...base, status: { type: "closed_by_space", grant_item_id: grantItemId, requested_at: 1_700_000_100_000, reason: "User ended the agreement", return_due: { type: "never" }, closed_at: 1_700_000_200_000 } };
  const afterSystem = { ...base, id: otherRentalId, status: { type: "closed_by_platform", grant_item_id: grantItemId, requested_at: 1_700_000_100_000, cause: { type: "access_changed" }, closed_at: 1_700_000_200_000 } };
  const calls = recordFetch(context, (call) => ({ items: [afterMember, afterSystem].filter((rental) => rental.status.type === call.body.status), cursor: null }));
  const api = arky().commerce.rental;
  assert.deepEqual((await api.find({ space_id: SPACE_ID, index: "rentals", status: "closed_by_space" })).items, [afterMember]);
  assert.deepEqual((await api.find({ space_id: SPACE_ID, index: "rentals", status: "closed_by_platform" })).items, [afterSystem]);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${SPACE_ID}/rentals/query`, { index: "rentals", status: "closed_by_space" }],
    ["POST", `/v1/spaces/${SPACE_ID}/rentals/query`, { index: "rentals", status: "closed_by_platform" }],
  ]);
});

test("staff and buyers query a company's or a branch's rentals by its id", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: null }));
  await arky().commerce.rental.find({ space_id: SPACE_ID, index: "rentals", company_location_id: ids.companyLocation, status: "active" });
  const store = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  await store.commerce.rental.find({ space_id: storefrontIdentity.spaceId, index: "rentals", company_id: ids.company, limit: 10 });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${SPACE_ID}/rentals/query`, { index: "rentals", company_location_id: ids.companyLocation, status: "active" }],
    ["POST", `${clientBase}/rentals/query`, { index: "rentals", company_id: ids.company, limit: 10 }],
  ]);
});
