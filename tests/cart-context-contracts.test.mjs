import assert from "node:assert/strict";
import test from "node:test";
import { cartSubscriptionLines, createArky, CartPresentationChangedError, initialize } from "../dist/index.js";
import {
  apiUrl,
  cartRecord,
  checkoutBody,
  checkoutRequest,
  factoryOrderToken,
  fixedIdFactories,
  ids,
  placedAcceptance,
  placedOrder,
  storefrontIdentity,
  quoteRecord,
  recordFetch,
  signedInStorage,
  visitorStorage,
  visitorToken,
} from "./helpers/arky-fixtures.mjs";

const SPACE_ID = ids.space;
const OTHER_SPACE_ID = ids.otherSpace;
const clientBase = `/v1/spaces/${SPACE_ID}`;
const subscriptionLineId = ids.otherLine;
const subscriptionLine = {
  id: subscriptionLineId, record_ids: [],
  type: {
    type: "subscription", price_id: ids.price, access_plan_id: ids.plan, target: { type: "self_party" },
    quantity: 1, minimum: { type: "negotiated", amount: 12000 }, choices: [], start: { type: "on_acceptance" }, deliveries: [],
  },
};
const savedSubscriptionLine = {
  ...subscriptionLine,
  type: { ...subscriptionLine.type, access_offering_id: ids.accessOffering, access_id: ids.access },
};
const companyBuyer = { type: "company_location", company_location_id: ids.companyLocation, purchase_order: { type: "number", number: "PO-7" } };
const locationId = "3d7b9f15-2a64-4c80-9e1b-5f8a2c6d0e93";
const doctorRuleId = "5e8a1c3f-7b24-4d96-8a0e-2c4f6b8d1e37";
const massageRuleId = "9f1b3d5e-6c28-4a70-b2d4-8e0a5c7f1b69";
const massageTherapistRuleId = "1d3f5b7a-8e40-4c62-9f1b-3a5c7e9d2b84";

function admin() {
  return createArky({ apiUrl: apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
}

function storefront(options = {}) {
  return createArky({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage(), ...options });
}

test("the exact source Cart Order read preserves the authoritative nullable response and sends no Cart capability", async (context) => {
  const responses = [placedOrder(), null, placedOrder(), null];
  const calls = recordFetch(context, () => responses.shift());
  const member = admin();
  const buyer = storefront();
  assert.deepEqual(await member.commerce.cart.getOrder({ space_id: SPACE_ID, id: ids.cart }), placedOrder());
  assert.equal(await member.commerce.cart.getOrder({ space_id: SPACE_ID, id: ids.cart }), null);
  assert.deepEqual(await buyer.commerce.cart.getOrder({ space_id: SPACE_ID, id: ids.cart }, { headers: { "x-arky-cart-token": "old-cart-recovery-capability" } }), placedOrder());
  assert.equal(await buyer.commerce.cart.getOrder({ space_id: SPACE_ID, id: ids.cart }), null);
  assert.deepEqual(calls.map(call => [call.method, call.path, call.body]), [
    ["GET", `/v1/spaces/${SPACE_ID}/carts/${ids.cart}/order`, null],
    ["GET", `/v1/spaces/${SPACE_ID}/carts/${ids.cart}/order`, null],
    ["GET", `${clientBase}/carts/${ids.cart}/order`, null],
    ["GET", `${clientBase}/carts/${ids.cart}/order`, null],
  ]);
  assert.equal(calls[2].headers.has("x-arky-cart-token"), false);
  assert.equal(calls[3].headers.has("x-arky-order-token"), false);
  await assert.rejects(buyer.commerce.cart.getOrder({ space_id: SPACE_ID, id: ids.cart, token: "old-cart-recovery-capability" }), TypeError);
  assert.equal(calls.length, 4);
});

test("Admin Cart commands send exactly the caller's ids, buyer, channel and market without inventing defaults", async (context) => {
  const calls = recordFetch(context, (call) => call.method === "POST" && call.path.endsWith("/carts")
    ? { type: "created", cart: cartRecord({ party: companyBuyer }), recovery_token: "cart-recovery-token" }
    : call.method === "GET" ? { items: [], cursor: null } : cartRecord());
  const create = {
    id: ids.cart,
    identity_id: ids.user,
    party: companyBuyer,
    sales_channel_id: ids.channel,
    market_id: ids.market,
  };
  const created = await admin().commerce.cart.create({ space_id: SPACE_ID, ...create });
  assert.equal(created.type, "created");
  assert.deepEqual(calls[0].body, create);
  assert.equal(calls[0].path, `/v1/spaces/${SPACE_ID}/carts`);
  await admin().commerce.cart.create({ space_id: SPACE_ID, ...create, market_id: ids.otherSpace });
  assert.equal(calls[1].body.market_id, ids.otherSpace);
  const patch = { expected_updated_at: 5, billing_address: null, party: { type: "identity" } };
  await admin().commerce.cart.update({ space_id: SPACE_ID, id: "cart/one", ...patch });
  assert.deepEqual(calls[2].body, patch);
  assert.equal(calls[2].method, "PUT");
  assert.equal(calls[2].path, `/v1/spaces/${SPACE_ID}/carts/cart%2Fone`);
  await admin().commerce.cart.addLine({ space_id: SPACE_ID, id: ids.cart, expected_updated_at: 6, line: subscriptionLine });
  assert.deepEqual(calls[3].body, { expected_updated_at: 6, line: subscriptionLine });
  assert.equal(calls[3].path, `/v1/spaces/${SPACE_ID}/carts/${ids.cart}/lines`);
  for (const removed of ["addProduct", "addBooking", "addSubscription", "removeItem"]) {
    assert.equal(removed in admin().commerce.cart, false, removed);
  }
  await admin().commerce.cart.find({ space_id: OTHER_SPACE_ID, index: "carts", statuses: ["active"], origins: ["space"] });
  assert.equal(calls[4].path, `/v1/spaces/${OTHER_SPACE_ID}/carts/query`);
  assert.deepEqual(calls[4].body, { index: "carts", statuses: ["active"], origins: ["space"] });
  assert.equal("setSpaceId" in admin(), false);
  for (const operation of [
    () => admin().commerce.cart.create({ space_id: SPACE_ID, ...create, id: undefined }),
    () => admin().commerce.cart.create({ space_id: SPACE_ID, ...create, id: "cart-one" }),
    () => admin().commerce.cart.create({ space_id: "space-one", ...create }),
    () => admin().commerce.cart.addLine({ space_id: SPACE_ID, id: ids.cart, expected_updated_at: 6, line: { ...subscriptionLine, id: "sub-line" } }),
    () => admin().commerce.cart.addLine({ space_id: SPACE_ID, id: ids.cart, expected_updated_at: 6, line: { record_ids: [], type: { type: "product", price_id: ids.price, variant_id: ids.variant, quantity: 1 } } }),
    () => admin().commerce.cart.addLine({ space_id: SPACE_ID, id: ids.cart, expected_updated_at: 6, line: { id: "booking-line", record_ids: [], type: { type: "booking", price_id: ids.price, booking_offering_id: ids.product, location_id: locationId, requested_interval: { from: 1, to: 2 }, guests: 1, picks: [], pass_session: { type: "none" }, checks: { type: "storefront" } } } }),
  ]) await assert.rejects(async () => operation(), TypeError);
  assert.equal(calls.length, 5);
});

test("a cart line of any type is added through one route and removed by its cart line id", async (context) => {
  const calls = recordFetch(context, () => cartRecord());
  const product = { id: ids.line, record_ids: [ids.submission], type: { type: "product", price_id: ids.price, variant_id: ids.variant, quantity: 2 } };
  const bookingType = {
    type: "booking", price_id: ids.otherPrice, booking_offering_id: ids.product,
    location_id: locationId, requested_interval: { from: 0, to: 60000 }, guests: 2, picks: [], pass_session: { type: "none" },
  };
  const adminBooking = { id: ids.credit, record_ids: [], type: { ...bookingType, checks: { type: "storefront" } } };
  const clientBooking = { id: ids.credit, record_ids: [], type: bookingType };
  const adminLines = [product, adminBooking, subscriptionLine];
  const clientLines = [product, clientBooking, subscriptionLine];
  const scope = { space_id: SPACE_ID, id: ids.cart };
  for (const [index, line] of adminLines.entries()) await admin().commerce.cart.addLine({ ...scope, expected_updated_at: index, line });
  await admin().commerce.cart.removeLine({ ...scope, expected_updated_at: 3, cart_line_id: ids.line });
  const client = storefront();
  for (const [index, line] of clientLines.entries()) await client.commerce.cart.addLine({ ...scope, expected_updated_at: index, line });
  await client.commerce.cart.removeLine({ ...scope, expected_updated_at: 3, cart_line_id: ids.line });
  const sentAdmin = [
    ...adminLines.map((line, index) => ["POST", `/v1/spaces/${SPACE_ID}/carts/${ids.cart}/lines`, { expected_updated_at: index, line }]),
    ["POST", `/v1/spaces/${SPACE_ID}/carts/${ids.cart}/lines/remove`, { expected_updated_at: 3, cart_line_id: ids.line }],
  ];
  const sentStorefront = [
    ...clientLines.map((line, index) => ["POST", `${clientBase}/carts/${ids.cart}/lines`, { expected_updated_at: index, line }]),
    ["POST", `${clientBase}/carts/${ids.cart}/lines/remove`, { expected_updated_at: 3, cart_line_id: ids.line }],
  ];
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [...sentAdmin, ...sentStorefront]);
});

test("Admin carts are created for an identity, a company, a company location or a location choice exactly as given", async (context) => {
  const buyers = [
    { type: "identity" },
    { type: "company", company_id: ids.company, purchase_order: { type: "none" } },
    { type: "company_location", company_location_id: ids.companyLocation, purchase_order: { type: "number", number: "PO-7" } },
    { type: "company_location_selection", company_id: ids.company, purchase_order: { type: "none" } },
  ];
  const calls = recordFetch(context, (call) => ({ type: "created", cart: cartRecord({ party: call.body.party }), recovery_token: "cart-recovery-token" }));
  for (const party of buyers) {
    const created = await admin().commerce.cart.create({ space_id: SPACE_ID, id: ids.cart, identity_id: ids.user, party, sales_channel_id: ids.channel, market_id: ids.market });
    assert.deepEqual(created.cart.party, party);
  }
  assert.deepEqual(calls.map((call) => call.body.party), buyers);
  assert.ok(calls.every((call) => call.body.sales_channel_id === ids.channel && call.path === `/v1/spaces/${SPACE_ID}/carts`));
});

test("a client location-choice cart is created for the company and then picks one of its locations with the cart version", async (context) => {
  const choice = { type: "company_location_selection", company_id: ids.company, purchase_order: { type: "none" } };
  const picked = { type: "company_location", company_location_id: ids.companyLocation, purchase_order: { type: "number", number: "PO-9" } };
  const calls = recordFetch(context, (call) => call.method === "POST"
    ? { type: "created", cart: cartRecord({ party: choice }), recovery_token: "cart-recovery-token" }
    : cartRecord({ party: picked, updated_at: 1_700_000_000_002 }));
  const client = storefront();
  await client.commerce.cart.create({ space_id: SPACE_ID, sales_channel_id: ids.channel, id: ids.cart, party: choice, market_id: ids.market });
  assert.deepEqual((await client.commerce.cart.update({ space_id: SPACE_ID, id: ids.cart, expected_updated_at: 1_700_000_000_001, party: picked })).party, picked);
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `${clientBase}/carts`, { sales_channel_id: ids.channel, market_id: ids.market }, { id: ids.cart, party: choice, market_id: ids.market, place_of_sale: { type: "none" } }],
    ["PUT", `${clientBase}/carts/${ids.cart}`, { sales_channel_id: ids.channel, market_id: ids.market }, { expected_updated_at: 1_700_000_000_001, party: picked }],
  ]);
  assert.equal(calls[1].headers.get("x-arky-cart-token"), "cart-recovery-token");
  for (const call of calls) assert.equal(call.headers.has("x-arky-sales-channel-id"), false);
});

test("Admin quotes carry only the language the caller names; the client has no configured language", async (context) => {
  const calls = recordFetch(context, () => quoteRecord());
  const client = createArky({ apiUrl: apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  assert.deepEqual(await client.commerce.cart.quote({ space_id: SPACE_ID, id: ids.cart, language: "en" }), quoteRecord());
  assert.deepEqual(calls[0].body, { language: "en" });
  assert.equal(calls[0].path, `/v1/spaces/${SPACE_ID}/carts/${ids.cart}/quote`);
  await client.commerce.cart.quote({ space_id: SPACE_ID, id: ids.cart });
  assert.deepEqual(calls[1].body, {});
  const purchase = {
    language: "bs",
    contact_email: "receipt@example.test",
    identity_id: ids.user,
    party: { type: "identity" },
    sales_channel_id: ids.channel,
    market_id: ids.market,
    lines: [subscriptionLine],
    deliveries: [],
    billing_address: null,
    promotion_codes: [],
  };
  await client.commerce.cart.quotePurchase({ space_id: SPACE_ID, ...purchase });
  assert.deepEqual(calls[2].body, purchase);
  assert.equal(calls[2].path, `/v1/spaces/${SPACE_ID}/orders/quote`);
  await client.commerce.cart.quoteFutureDeliveries({ space_id: SPACE_ID, id: ids.cart, language: "en", subscriptions: [] });
  assert.deepEqual(calls[3].body, { language: "en", subscriptions: [] });
  assert.equal(calls.length, 4);
  for (const call of calls) assert.equal(call.headers.has("x-arky-locale"), false);
});

test("client cart updates may switch the market and keep caller fields clean", async (context) => {
  const calls = recordFetch(context, () => cartRecord());
  await storefront().commerce.cart.update({
    id: ids.cart,
    expected_updated_at: 9,
    market_id: ids.market,
    identity_id: ids.otherUser,
    space_id: SPACE_ID,
    sales_channel_id: ids.channel,
    origin: { type: "space" },
  });
  assert.equal(calls[0].path, `${clientBase}/carts/${ids.cart}`);
  assert.equal(calls[0].method, "PUT");
  assert.deepEqual(calls[0].body, { expected_updated_at: 9, market_id: ids.market });
});

test("Cart find preserves combined predicates, ordering and empty-page continuation", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: "next-cart-page" }));
  const filters = {
    index: "carts", identity_id: ids.user, statuses: ["active", "abandoned"], origins: ["space", "client"],
    has_items: false, has_offer: true, sort_field: "updated_at", sort_direction: "asc", limit: 20,
  };
  const first = await admin().commerce.cart.find({ space_id: SPACE_ID, ...filters });
  assert.deepEqual(first, { items: [], cursor: "next-cart-page" });
  await admin().commerce.cart.find({ space_id: SPACE_ID, ...filters, cursor: first.cursor });
  for (const call of calls) {
    assert.equal(call.path, `/v1/spaces/${SPACE_ID}/carts/query`);
    assert.equal(call.method, "POST");
    assert.equal(call.body.index, "carts");
    assert.equal(call.body.identity_id, ids.user);
    assert.equal(call.body.has_items, false);
    assert.equal(call.body.has_offer, true);
    assert.equal(call.body.sort_field, "updated_at");
    assert.equal(call.body.sort_direction, "asc");
    assert.equal(call.body.limit, 20);
    assert.deepEqual(call.body.statuses, filters.statuses);
    assert.deepEqual(call.body.origins, filters.origins);
  }
  assert.equal(calls[1].body.cursor, first.cursor);
  context.mock.method(globalThis, "fetch", async () => Response.json({ message: "Search unavailable", status_code: 503 }, { status: 503 }));
  await assert.rejects(admin().commerce.cart.find({ space_id: SPACE_ID, ...filters }), (error) => error.statusCode === 503);
});

test("direct client quotes keep the cart's sales channel with its market", async (context) => {
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith("/carts")) return { type: "created", cart: cartRecord(), recovery_token: "cart-recovery-token" };
    return call.path.endsWith("/quote") ? quoteRecord() : [];
  });
  const client = storefront({ sessionStorage: signedInStorage() });
  const scope = { sales_channel_id: ids.channel, market_id: ids.market };
  const target = { space_id: SPACE_ID, id: ids.cart };
  await client.commerce.cart.create({ ...target, ...scope, party: { type: "identity" } });
  await client.commerce.cart.quote({ ...target, language: "bs" });
  await client.commerce.cart.quoteFutureDeliveries({ ...target, language: "bs", subscriptions: [] });
  assert.equal(calls.length, 3);
  for (const call of calls.slice(1)) {
    assert.deepEqual(call.query, { ...scope, language: "bs" });
    assert.equal("language" in call.body, false);
    assert.equal(call.headers.get("x-arky-cart-token"), "cart-recovery-token");
  }
});

test("a client's quote and delivery quote carry the language the caller names, never the one of the request options", async (context) => {
  const calls = recordFetch(context, (call) => call.path.endsWith("/quote") ? quoteRecord({ language: "en" }) : []);
  const client = storefront();
  await client.commerce.cart.quote({ space_id: SPACE_ID, id: ids.cart, language: "en" }, { locale: "it" });
  await client.commerce.cart.quote({ space_id: SPACE_ID, id: ids.cart, language: "bs", token: "explicit-cart-token" });
  await client.commerce.cart.quoteFutureDeliveries({ space_id: SPACE_ID, id: ids.cart, language: "en", subscriptions: [{ cart_line_id: subscriptionLineId, deliveries: [] }] }, { locale: "it" });
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.query, call.body]), [
    ["POST", `${clientBase}/carts/${ids.cart}/quote`, { language: "en" }, {}],
    ["POST", `${clientBase}/carts/${ids.cart}/quote`, { language: "bs" }, {}],
    ["POST", `${clientBase}/carts/${ids.cart}/future-delivery-quote`, { language: "en" }, { subscriptions: [{ cart_line_id: subscriptionLineId, deliveries: [] }] }],
  ]);
  for (const call of calls) {
    assert.equal(call.headers.get("x-arky-locale"), null);
  }
  assert.equal(calls[0].headers.get("x-arky-cart-token"), null);
  assert.equal(calls[1].headers.get("x-arky-cart-token"), "explicit-cart-token");
});

test("quotes carry the buyer's contact email and phone when the caller has them, and nothing when it has none", async (context) => {
  const calls = recordFetch(context, () => quoteRecord());
  await storefront().commerce.cart.quote({ space_id: SPACE_ID, id: ids.cart, language: "en", contact_email: "buyer@example.test", contact_phone: "+38761222333" });
  await storefront().commerce.cart.quote({ space_id: SPACE_ID, id: ids.cart, language: "en", contact_phone: "+38761222333" });
  await admin().commerce.cart.quote({ space_id: SPACE_ID, id: ids.cart, language: "bs", contact_phone: "+38761222333" });
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.query, call.body]), [
    ["POST", `${clientBase}/carts/${ids.cart}/quote`, { language: "en" }, { contact_email: "buyer@example.test", contact_phone: "+38761222333" }],
    ["POST", `${clientBase}/carts/${ids.cart}/quote`, { language: "en" }, { contact_phone: "+38761222333" }],
    ["POST", `/v1/spaces/${SPACE_ID}/carts/${ids.cart}/quote`, {}, { language: "bs", contact_phone: "+38761222333" }],
  ]);
});

test("Client Cart lines carry their own ids, price ids and record ids and strip invented prices and other browser authority", async (context) => {
  const calls = recordFetch(context, () => cartRecord());
  const client = storefront();
  const override = { allow_promotions: true, currency: "bam", amount: 1, reason: "browser" };
  const picks = [
    { type: "resource", rule_id: doctorRuleId, booking_resource_id: ids.user },
    { type: "offering", rule_id: massageRuleId, booking_offering_id: ids.otherLine, resources: [{ rule_id: massageTherapistRuleId, booking_resource_id: ids.otherUser }] },
  ];
  const passSession = { type: "from_grant", grant_id: ids.accessGrant, grant_item_id: ids.access };
  await client.commerce.cart.update({
    id: ids.cart, expected_updated_at: 3, identity_id: "spoof", space_id: SPACE_ID, origin: { type: "space" },
    sales_channel_id: ids.channel,
    party: { type: "identity" },
    lines: [
      { id: ids.line, record_ids: [], amount: 0, price_override: override, space_id: "spoof", type: { type: "product", price_id: ids.price, product_id: ids.product, variant_id: ids.variant, quantity: 2, price_override: override } },
      { id: ids.otherLine, record_ids: [ids.submission], type: { type: "product", price_id: ids.otherPrice, variant_id: ids.variant, quantity: 1 } },
      {
        id: ids.credit, record_ids: [],
        type: {
          type: "booking", price_id: ids.otherPrice, booking_offering_id: ids.product, location_id: locationId, requested_interval: { from: 0, to: 60000, timezone: "spoof" }, guests: 1,
          picks: [{ ...picks[0], units: 4 }, { ...picks[1], amount: 0, resources: [{ ...picks[1].resources[0], units: 4 }] }],
          pass_session: { ...passSession, unlimited: true }, price_override: override,
        },
      },
      { ...savedSubscriptionLine, id: ids.submission, price_override: override, type: { ...savedSubscriptionLine.type, price_override: override } },
    ],
  });
  assert.deepEqual(calls[0].body, {
    expected_updated_at: 3,
    party: { type: "identity" },
    lines: [
      { id: ids.line, record_ids: [], type: { type: "product", price_id: ids.price, variant_id: ids.variant, quantity: 2 } },
      { id: ids.otherLine, record_ids: [ids.submission], type: { type: "product", price_id: ids.otherPrice, variant_id: ids.variant, quantity: 1 } },
      { id: ids.credit, record_ids: [], type: { type: "booking", price_id: ids.otherPrice, booking_offering_id: ids.product, location_id: locationId, requested_interval: { from: 0, to: 60000 }, guests: 1, picks, pass_session: passSession } },
      { ...subscriptionLine, id: ids.submission },
    ],
  });
  const before = calls.length;
  const update = (line) => client.commerce.cart.update({ space_id: SPACE_ID, id: ids.cart, expected_updated_at: 3, lines: [line] });
  const product = { id: ids.line, record_ids: [], type: { type: "product", price_id: ids.price, variant_id: ids.variant, quantity: 1 } };
  const booking = { id: ids.line, record_ids: [], type: { type: "booking", price_id: ids.price, booking_offering_id: ids.product, location_id: locationId, requested_interval: { from: 0, to: 60000 }, guests: 1, picks: [], pass_session: { type: "none" } } };
  const { price_id: _price, ...unpricedType } = product.type;
  await assert.rejects(update({ ...product, type: unpricedType }), /The price id must be a canonical UUID v4/);
  await assert.rejects(update({ ...product, id: "line-1" }), /The cart line id must be a canonical UUID v4/);
  await assert.rejects(update({ ...product, type: { ...product.type, type: "digital_product" } }), /product, a booking or a subscription/);
  await assert.rejects(update({ ...booking, type: { ...booking.type, picks: [picks[0], { ...picks[0], booking_resource_id: ids.otherUser }] } }), /Each rule of a booking offering takes one pick/);
  await assert.rejects(update({ ...booking, type: { ...booking.type, picks: [{ ...picks[1], resources: [picks[1].resources[0], picks[1].resources[0]] }] } }), /Each rule of a booking offering takes one pick/);
  await assert.rejects(update({ ...booking, type: { ...booking.type, picks: [{ ...picks[0], rule_id: "doctor" }] } }), /The booking offering rule id must be a canonical UUID v4/);
  await assert.rejects(update({ ...booking, type: { ...booking.type, picks: [{ type: "any", rule_id: doctorRuleId }] } }), /names a resource or an offering/);
  assert.equal(calls.length, before);
  await client.commerce.cart.addLine({ space_id: SPACE_ID, id: "cart/one", expected_updated_at: 4, line: { ...subscriptionLine, price_override: override, space_id: "spoof" } });
  assert.equal(calls[1].path, `${clientBase}/carts/cart%2Fone/lines`);
  assert.deepEqual(calls[1].body, { expected_updated_at: 4, line: subscriptionLine });
  await assert.rejects(client.commerce.cart.addLine({ space_id: SPACE_ID, id: ids.cart, expected_updated_at: 4, line: { ...subscriptionLine, id: "sub-line" } }), TypeError);
  assert.equal(calls.length, 2);
  for (const removed of ["addProduct", "addBooking", "addSubscription", "removeItem"]) {
    assert.equal(removed in client.commerce.cart, false, removed);
  }
  for (const call of calls) {
    assert.equal(call.headers.get("authorization"), `Bearer ${visitorToken}`);
    assert.equal(call.headers.get("x-arky-market"), null);
    assert.equal(call.headers.has("x-arky-sales-channel-id"), false);
    assert.equal(call.headers.get("x-arky-locale"), null);
  }
});

test("checkout throws CartPresentationChangedError on 409 presentation change, the team's language in the body and the buyer's in the query", async (context) => {
  const calls = recordFetch(context, () => Response.json({ message: "Review the changed quote", error: "COMMERCE.PRESENTATION_CHANGED", status_code: 409, validation_errors: [], quote: quoteRecord() }, { status: 409 }));
  const request = checkoutRequest();
  await assert.rejects(admin().commerce.cart.checkout({ space_id: SPACE_ID, ...request, language: "bs" }), (error) => {
    assert.ok(error instanceof CartPresentationChangedError);
    assert.equal(error.name, "CartPresentationChangedError");
    assert.equal(error.statusCode, 409);
    assert.equal(error.code, "COMMERCE.PRESENTATION_CHANGED");
    assert.deepEqual(error.quote, quoteRecord());
    return true;
  });
  await assert.rejects(storefront().commerce.cart.checkout({ space_id: SPACE_ID, ...request }), (error) => {
    assert.ok(error instanceof CartPresentationChangedError);
    assert.deepEqual(error.quote, quoteRecord());
    return true;
  });
  assert.deepEqual(calls.map((call) => call.path), [`/v1/spaces/${SPACE_ID}/carts/accept`, `${clientBase}/carts/accept`]);
  assert.deepEqual(calls.map((call) => call.body), [{ ...request, language: "bs" }, checkoutBody(request)]);
  assert.deepEqual(calls.map((call) => call.query), [{}, { language: "en" }]);
  await assert.rejects(async () => admin().commerce.cart.checkout({ space_id: SPACE_ID, ...request, language: "bs", order_id: "order-1" }), TypeError);
  assert.equal(calls.length, 2);
});

test("initialize quotes and checks out a subscription-only cart through the reviewed quote and keeps the cart when asked", async (context) => {
  const current = cartRecord({ lines: [savedSubscriptionLine] });
  let quoted = quoteRecord({ ready: false });
  const calls = recordFetch(context, (call) => {
    if (call.path === `${clientBase}/carts`) return { type: "created", cart: current, recovery_token: "cart-recovery-token" };
    if (call.path.endsWith("/quote")) return quoted;
    if (call.path.endsWith("/carts/accept")) return placedAcceptance();
    if (call.method === "GET") return placedOrder();
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  });
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, locale: "bs", market: "bih", sessionStorage: visitorStorage() });
  const cart = store.commerce.cart({ party: { type: "identity" } });
  await cart.create({ id: ids.cart });
  assert.equal(cart.item_count.get(), 1);
  assert.deepEqual(cart.subscription_lines.get(), [savedSubscriptionLine]);
  assert.deepEqual(cartSubscriptionLines(current), [savedSubscriptionLine]);
  assert.deepEqual(cart.product_lines.get(), []);
  assert.deepEqual(cart.booking_lines.get(), []);
  const payment = { type: "free" };
  await assert.rejects(cart.checkout({ order_id: ids.order, order_token: "arky_ot_" + "A".repeat(43), contact_email: null, payment }), /Quote the cart before checkout/);
  await cart.quote();
  await assert.rejects(cart.checkout({ order_id: ids.order, order_token: "arky_ot_" + "A".repeat(43), contact_email: null, payment }), /quote isn't ready/);
  quoted = quoteRecord();
  assert.deepEqual(await cart.quote(), quoteRecord());
  assert.deepEqual(await cart.checkout({ order_id: ids.order, order_token: "arky_ot_" + "A".repeat(43), contact_email: null, payment, clear_after_checkout: false }), placedAcceptance());
  const accept = calls.find((call) => call.path.endsWith("/carts/accept"));
  assert.deepEqual(accept.body, {
    order_id: ids.order,
    order_token: "arky_ot_" + "A".repeat(43),
    cart_id: ids.cart,
    expected_updated_at: current.updated_at,
    presentation_digest: quoteRecord().presentation_digest,
    contact_email: null,
    contact_name: { type: "none" },
    purchase_order: { type: "none" },
    payment,
  });
  assert.equal(accept.query.language, "bs");
  assert.equal(accept.headers.get("x-arky-cart-token"), "cart-recovery-token");
  assert.equal(calls.filter((call) => call.path.endsWith("/quote")).every((call) => call.headers.get("x-arky-locale") === null && call.query.language === "bs"), true);
  assert.equal(calls.at(-1).path, `${clientBase}/carts/accept`);
  assert.deepEqual(cart.cart.get(), current);
  assert.equal("last_order" in cart, false);
});

test("Admin and client future delivery choices are quoted and saved with the explicit version", async (context) => {
  const choice = { id: ids.credit, access_rule_ids: [ids.variant], destination: { type: "pickup", location_id: ids.companyLocation } };
  const choices = [{ cart_line_id: subscriptionLineId, deliveries: [choice] }];
  const saved = [{ cart_line_id: subscriptionLineId, deliveries: [{ ...choice, shipping: { type: "unselected" } }] }];
  const offers = [{ cart_line_id: subscriptionLineId, occurrence: { type: "start", starts_at: 1 }, deliveries: [] }];
  const calls = recordFetch(context, (call) => call.method === "POST" ? offers : cartRecord());
  await admin().commerce.cart.quoteFutureDeliveries({ space_id: SPACE_ID, id: "cart/one", language: "bs", subscriptions: choices });
  await admin().commerce.cart.setFutureDeliveries({ space_id: SPACE_ID, id: "cart/one", expected_updated_at: 4, subscriptions: saved });
  const client = storefront();
  assert.deepEqual(await client.commerce.cart.quoteFutureDeliveries({ id: "cart/one", space_id: SPACE_ID, language: "bs", subscriptions: choices }), offers);
  await client.commerce.cart.setFutureDeliveries({ id: "cart/one", space_id: SPACE_ID, expected_updated_at: 4, subscriptions: saved });
  assert.deepEqual(calls.map((call) => [call.method, call.path]), [
    ["POST", `/v1/spaces/${SPACE_ID}/carts/cart%2Fone/future-delivery-quote`],
    ["PUT", `/v1/spaces/${SPACE_ID}/carts/cart%2Fone/future-deliveries`],
    ["POST", `${clientBase}/carts/cart%2Fone/future-delivery-quote`],
    ["PUT", `${clientBase}/carts/cart%2Fone/future-deliveries`],
  ]);
  assert.deepEqual(calls.map((call) => call.body), [
    { language: "bs", subscriptions: choices },
    { expected_updated_at: 4, subscriptions: saved },
    { subscriptions: choices },
    { expected_updated_at: 4, subscriptions: saved },
  ]);
  assert.deepEqual(calls[2].query, { language: "bs" });
  assert.equal(calls[2].headers.get("x-arky-locale"), null);
});

test("initialize saves future deliveries into the loaded cart and drops its stale quote", async (context) => {
  const updated = cartRecord({ updated_at: 1_700_000_000_009 });
  const choices = [{ cart_line_id: subscriptionLineId, deliveries: [] }];
  const calls = recordFetch(context, (call) => {
    if (call.path === `${clientBase}/carts`) return { type: "created", cart: cartRecord(), recovery_token: "token" };
    if (call.path.endsWith("/quote")) return quoteRecord();
    return updated;
  });
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, locale: "bs", market: "bih", sessionStorage: visitorStorage() });
  const cart = store.commerce.cart({ party: { type: "identity" } });
  await cart.create({ id: ids.cart });
  await cart.quote();
  assert.notEqual(cart.quote_result.get(), null);
  assert.deepEqual(await cart.setFutureDeliveries({ subscriptions: choices }), updated);
  assert.deepEqual(cart.cart.get(), updated);
  assert.equal(cart.quote_result.get(), null);
  assert.deepEqual(calls.at(-1).body, { expected_updated_at: cartRecord().updated_at, subscriptions: choices });
});

test("initialize refuses a late quote after the language changed and a late delivery quote after the market changed", async (context) => {
  let release;
  let started;
  let pending = new Promise((resolve) => { release = resolve; });
  let entered = new Promise((resolve) => { started = resolve; });
  recordFetch(context, (call) => {
    if (call.path === `${clientBase}/carts`) return { type: "created", cart: cartRecord(), recovery_token: "token" };
    if (call.path === `${clientBase}/markets/by-key/ita`) return { id: ids.market, key: "ita", currency: "eur", tax_mode: "inclusive", payment_option_ids: [] };
    started();
    return pending;
  });
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, locale: "bs", market: "bih", sessionStorage: visitorStorage() });
  const cart = store.commerce.cart({ party: { type: "identity" } });
  await cart.create({ id: ids.cart });
  const quote = cart.quote();
  await entered;
  store.setContext({ locale: "en" });
  release(Response.json(quoteRecord({ language: "bs" })));
  await assert.rejects(quote, /language changed while quoting/);
  assert.equal(cart.quote_result.get(), null);
  pending = new Promise((resolve) => { release = resolve; });
  entered = new Promise((resolve) => { started = resolve; });
  const deliveries = cart.quoteFutureDeliveries({ subscriptions: [] });
  await entered;
  store.setContext({ market: "ita" });
  release(Response.json([]));
  await assert.rejects(deliveries, /context changed during the cart operation/);
  assert.equal(cart.cart.get(), null);
});

test("quotes carry transient receipt email without forwarding identity or persisting the cart", async (context) => {
  const calls = recordFetch(context, () => quoteRecord());
  const contact_email = "guest@example.test";
  await admin().commerce.cart.quote({ space_id: SPACE_ID, id: ids.cart, language: "en", contact_email });
  await storefront().commerce.cart.quote({ space_id: SPACE_ID, id: ids.cart, language: "en", contact_email, identity_id: ids.otherUser });
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.query, call.body]), [
    ["POST", `/v1/spaces/${SPACE_ID}/carts/${ids.cart}/quote`, {}, { language: "en", contact_email }],
    ["POST", `${clientBase}/carts/${ids.cart}/quote`, { language: "en" }, { contact_email }],
  ]);
});

test("Order capability is sent only with the named Order request and never elevates queries or location reads", async (context) => {
  const token = "arky_ot_" + "A".repeat(43);
  const calls = recordFetch(context, () => ({}));
  const client = storefront();
  await client.commerce.order.get({ space_id: SPACE_ID, id: ids.order }, { order_token: token });
  await client.commerce.order.find({ space_id: SPACE_ID, index: "orders" }, { order_token: token });
  await client.space.getListing({ space_id: SPACE_ID }, { order_token: token });
  assert.equal(calls[0].headers.get("x-arky-order-token"), token);
  assert.equal(calls[1].headers.has("x-arky-order-token"), false);
  assert.equal(calls[2].headers.has("x-arky-order-token"), false);
  assert.equal(calls[0].headers.get("authorization"), calls[1].headers.get("authorization"));
  await assert.rejects(client.commerce.order.get({ space_id: SPACE_ID, id: ids.order }, { order_token: "bad" }), TypeError);
  assert.equal(calls.length, 3);
  await client.commerce.orderInvoice.get({ space_id: SPACE_ID, order_invoice_id: ids.credit, order_id: ids.order }, { order_token: token });
  await client.commerce.orderInvoice.get({ space_id: SPACE_ID, order_invoice_id: ids.credit }, { order_token: token });
  assert.deepEqual(calls.slice(3).map((call) => [call.path, call.headers.get("x-arky-order-token")]), [
    [`${clientBase}/orders/${ids.order}/invoices/${ids.credit}`, token],
    [`${clientBase}/order-invoices/${ids.credit}`, token],
  ]);
});


test("Explicit Order capability replaces every casing of a caller header without changing unrelated headers", async (context) => {
  const token = "arky_ot_" + "A".repeat(43);
  const other = "arky_ot_" + "C".repeat(42) + "A";
  const calls = recordFetch(context, () => ({}));
  await storefront().commerce.order.get({ space_id: SPACE_ID, id: ids.order }, {
    order_token: token,
    headers: { "x-arky-order-token": other, "x-ArKy-OrDeR-ToKeN": other, "X-Arky-Order-Token": other, "X-Receipt-Request": "retained" },
  });
  assert.equal(calls.length, 1);
  const headers = calls[0].headers;
  assert.equal(headers.get("x-arky-order-token") === token, true);
  assert.equal(headers.get("x-arky-order-token").includes(","), false);
  assert.equal(headers.get("x-receipt-request"), "retained");
  assert.equal(headers.get("authorization"), `Bearer ${visitorToken}`);
});

test("an admin cart, its change and a purchase quote name their place of sale as staff set it", async (context) => {
  const place = { type: "location", location_id: "9b3e1d57-2c84-4a06-8f1e-6d2a7c0b3e95" };
  const calls = recordFetch(context, (call) => (call.path.endsWith("/orders/quote") ? quoteRecord({ place_of_sale: place }) : { type: "created", cart: cartRecord({ place_of_sale: place }), recovery_token: "token" }));
  const api = admin().commerce.cart;
  const cart = { space_id: SPACE_ID, id: ids.cart, identity_id: ids.user, party: { type: "identity" }, sales_channel_id: ids.channel, market_id: ids.market };
  await api.create({ ...cart, place_of_sale: place });
  await api.update({ space_id: SPACE_ID, id: ids.cart, expected_updated_at: 1_700_000_000_001, place_of_sale: { type: "none" } });
  const purchase = { space_id: SPACE_ID, identity_id: ids.user, party: { type: "identity" }, sales_channel_id: ids.channel, market_id: ids.market, place_of_sale: place, lines: [], deliveries: [], billing_address: null, promotion_codes: [], language: "en" };
  assert.deepEqual((await api.quotePurchase(purchase)).place_of_sale, place);
  const { space_id: _cartSpace, ...cartBody } = cart;
  const { space_id: _purchaseSpace, ...purchaseBody } = purchase;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${SPACE_ID}/carts`, { ...cartBody, place_of_sale: place }],
    ["PUT", `/v1/spaces/${SPACE_ID}/carts/${ids.cart}`, { expected_updated_at: 1_700_000_000_001, place_of_sale: { type: "none" } }],
    ["POST", `/v1/spaces/${SPACE_ID}/orders/quote`, purchaseBody],
  ]);
});

test("authenticated staff sessions calling cart.create, allow_overbook/amend updates, and cashier checkout forward operator fields intact", async (context) => {
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith("/carts")) return { type: "created", cart: cartRecord(), recovery_token: "token" };
    if (call.path.endsWith("/carts/accept")) return placedAcceptance();
    return cartRecord();
  });
  const staff = createArky({ apiUrl, sessionStorage: signedInStorage() });
  const createParams = {
    space_id: SPACE_ID,
    id: ids.cart,
    identity_id: ids.user,
    party: { type: "identity" },
    sales_channel_id: ids.channel,
    market_id: ids.market,
    lines: [
      {
        id: ids.otherLine,
        price_id: ids.price,
        record_ids: [ids.submission],
        type: {
          type: "booking",
          booking_offering_id: ids.product,
          location_id: locationId,
          requested_interval: { from: 1_800_000_000_000, to: 1_800_003_600_000 },
          guests: 1,
          picks: [{ type: "resource", rule_id: doctorRuleId, booking_resource_id: ids.otherUser }],
          session: { type: "none" },
          allow_overbook: true,
        },
      },
    ],
    deliveries: [],
    billing_address: { name: null, company: null, street1: "Ferhadija 1", street2: null, city: "Sarajevo", state: null, postal_code: "71000", country: "BA", phone: null, email: null },
    promotion_codes: ["VIP10"],
  };
  const created = await staff.commerce.cart.create(createParams);
  assert.equal(created.type, "created");
  await staff.commerce.cart.update({
    space_id: SPACE_ID,
    id: ids.cart,
    expected_updated_at: 2,
    lines: createParams.lines,
  });
  await staff.commerce.cart.addLine({
    space_id: SPACE_ID,
    id: ids.cart,
    expected_updated_at: 3,
    line: createParams.lines[0],
  });
  const amended = { ...subscriptionLine, type: { ...subscriptionLine.type, start: { type: "amend", grant_id: ids.accessGrant, expected_updated_at: 10, reason: "Agreed by phone" } } };
  await staff.commerce.cart.addLine({
    space_id: SPACE_ID,
    id: ids.cart,
    expected_updated_at: 4,
    line: amended,
  });
  await staff.commerce.cart.checkout({
    space_id: SPACE_ID,
    order_id: ids.order,
    order_token: factoryOrderToken,
    cart_id: ids.cart,
    expected_updated_at: 5,
    presentation_digest: "digest",
    language: "bs",
    contact_email: { email: "buyer@example.test", language: "bs" },
    payment: { type: "free" },
    cashier_name: "Ana Cashier",
    cashier_tax_id: "01234567890",
  });
  assert.equal(calls.length, 5);
  const { space_id: _s, ...expectedCreate } = createParams;
  assert.deepEqual(calls[0].body, expectedCreate);
  assert.equal(calls[0].query.sales_channel_id, undefined);
  assert.equal(calls[1].body.lines[0].type.allow_overbook, true);
  assert.deepEqual(calls[2].body.line, createParams.lines[0]);
  assert.deepEqual(calls[3].body.line, amended);
  assert.equal(calls[4].body.cashier_name, "Ana Cashier");
  assert.equal(calls[4].body.cashier_tax_id, "01234567890");
  assert.equal(calls[4].body.language, "bs");
});

test("authenticated staff sessions calling cart.get, cart.update with sales_channel_id, and cart.quote stay free of storefront query injection", async (context) => {
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith("/quote")) return quoteRecord();
    return cartRecord({ sales_channel_id: ids.channel, market_id: ids.market });
  });
  const staff = createArky({ apiUrl, sessionStorage: signedInStorage() });
  await staff.commerce.cart.get({ space_id: SPACE_ID, id: ids.cart });
  await staff.commerce.cart.update({
    space_id: SPACE_ID,
    id: ids.cart,
    expected_updated_at: 2,
    sales_channel_id: ids.channel,
    market_id: ids.market,
    party: { type: "identity" },
  });
  await staff.commerce.cart.quote({ space_id: SPACE_ID, id: ids.cart, language: "bs" });
  assert.deepEqual(
    calls.map((call) => [call.method, call.path, call.query, call.headers.has("x-arky-cart-token")]),
    [
      ["GET", `/v1/spaces/${SPACE_ID}/carts/${ids.cart}`, {}, false],
      ["PUT", `/v1/spaces/${SPACE_ID}/carts/${ids.cart}`, {}, false],
      ["POST", `/v1/spaces/${SPACE_ID}/carts/${ids.cart}/quote`, {}, false],
    ],
  );
  assert.equal(calls[1].body.sales_channel_id, ids.channel);
  assert.equal(calls[1].body.market_id, ids.market);
  assert.deepEqual(calls[2].body, { language: "bs" });
});
