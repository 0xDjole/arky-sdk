import assert from "node:assert/strict";
import test from "node:test";
import { cartPackageItems, createAdmin, CartPresentationChangedError } from "../dist/index.js";
import { createClient, initialize } from "../dist/client.js";
import {
  apiUrl,
  cartRecord,
  checkoutRequest,
  fixedIdFactories,
  ids,
  placedAcceptance,
  placedOrder,
  storefrontIdentity,
  quoteRecord,
  recordFetch,
  visitorStorage,
  visitorToken,
} from "./helpers/arky-fixtures.mjs";

const TENANT_ID = ids.tenant;
const OTHER_TENANT_ID = ids.otherTenant;
const clientBase = `/v1/client/tenants/${TENANT_ID}`;
const packageLineId = ids.otherLine;
const priceRef = { package_id: ids.package, package_item_id: ids.packageItem, price_id: ids.price };
const packageSelection = { id: packageLineId, package_id: ids.product, target: { type: "commerce" }, quantity: 1, choices: [], start: { type: "on_acceptance" }, deliveries: [], price: priceRef };
const companyBuyer = { type: "company_location", company_location_id: ids.companyLocation, purchase_order: { type: "number", number: "PO-7" } };
const tenantLocationId = "3d7b9f15-2a64-4c80-9e1b-5f8a2c6d0e93";

function admin() {
  return createAdmin({ apiUrl: apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
}

function storefront(options = {}) {
  return createClient({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage(), ...options });
}

test("the exact source Cart Order read preserves the authoritative nullable response and sends no Cart capability", async (context) => {
  const responses = [placedOrder(), null, placedOrder(), null];
  const calls = recordFetch(context, () => responses.shift());
  const member = admin();
  const buyer = storefront();
  assert.deepEqual(await member.commerce.cart.getOrder({ tenant_id: TENANT_ID, id: ids.cart }), placedOrder());
  assert.equal(await member.commerce.cart.getOrder({ tenant_id: TENANT_ID, id: ids.cart }), null);
  assert.deepEqual(await buyer.commerce.cart.getOrder({ tenant_id: TENANT_ID, id: ids.cart }, { headers: { "x-arky-cart-token": "old-cart-recovery-capability" } }), placedOrder());
  assert.equal(await buyer.commerce.cart.getOrder({ tenant_id: TENANT_ID, id: ids.cart }), null);
  assert.deepEqual(calls.map(call => [call.method, call.path, call.body]), [
    ["GET", `/v1/tenants/${TENANT_ID}/carts/${ids.cart}/order`, null],
    ["GET", `/v1/tenants/${TENANT_ID}/carts/${ids.cart}/order`, null],
    ["GET", `${clientBase}/carts/${ids.cart}/order`, null],
    ["GET", `${clientBase}/carts/${ids.cart}/order`, null],
  ]);
  assert.equal(calls[2].headers.has("x-arky-cart-token"), false);
  assert.equal(calls[3].headers.has("x-arky-order-token"), false);
  await assert.rejects(buyer.commerce.cart.getOrder({ tenant_id: TENANT_ID, id: ids.cart, token: "old-cart-recovery-capability" }), TypeError);
  assert.equal(calls.length, 4);
});

test("Admin Cart commands send exactly the caller's ids, buyer, channel and package without inventing defaults", async (context) => {
  const calls = recordFetch(context, (call) => call.method === "POST" && call.path.endsWith("/carts")
    ? { type: "created", cart: cartRecord({ buyer: companyBuyer }), recovery_token: "cart-recovery-token" }
    : call.method === "GET" ? { items: [], cursor: null } : cartRecord());
  const create = {
    id: ids.cart,
    identity_id: ids.user,
    buyer: companyBuyer,
    sales_channel_id: ids.channel,
    package_id: ids.package,
    market_id: ids.market,
  };
  const created = await admin().commerce.cart.create({ tenant_id: TENANT_ID, ...create });
  assert.equal(created.type, "created");
  assert.deepEqual(calls[0].body, create);
  assert.equal(calls[0].path, `/v1/tenants/${TENANT_ID}/carts`);
  await admin().commerce.cart.create({ tenant_id: TENANT_ID, ...create, package_id: ids.otherPackage });
  assert.equal(calls[1].body.package_id, ids.otherPackage);
  assert.equal(calls[1].body.market_id, ids.market);
  const patch = { expected_updated_at: 5, billing_address: null, buyer: { type: "identity" } };
  await admin().commerce.cart.update({ tenant_id: TENANT_ID, id: "cart/one", ...patch });
  assert.deepEqual(calls[2].body, patch);
  assert.equal(calls[2].method, "PUT");
  assert.equal(calls[2].path, `/v1/tenants/${TENANT_ID}/carts/cart%2Fone`);
  await admin().commerce.cart.addPackage({ tenant_id: TENANT_ID, id: ids.cart, expected_updated_at: 6, package: packageSelection });
  assert.deepEqual(calls[3].body, { expected_updated_at: 6, package: packageSelection });
  assert.equal(calls[3].path, `/v1/tenants/${TENANT_ID}/carts/${ids.cart}/package-items`);
  assert.equal("addSubscriptionPlan" in admin().commerce.cart, false);
  await admin().commerce.cart.find({ tenant_id: OTHER_TENANT_ID, statuses: ["active"], origins: ["manual"] });
  assert.equal(calls[4].path, `/v1/tenants/${OTHER_TENANT_ID}/carts`);
  assert.deepEqual(JSON.parse(calls[4].query.statuses), ["active"]);
  assert.deepEqual(JSON.parse(calls[4].query.origins), ["manual"]);
  assert.equal("setTenantId" in admin(), false);
  for (const operation of [
    () => admin().commerce.cart.create({ tenant_id: TENANT_ID, ...create, id: undefined }),
    () => admin().commerce.cart.create({ tenant_id: TENANT_ID, ...create, id: "cart-one" }),
    () => admin().commerce.cart.create({ tenant_id: "tenant-one", ...create }),
    () => admin().commerce.cart.addPackage({ tenant_id: TENANT_ID, id: ids.cart, expected_updated_at: 6, package: { ...packageSelection, id: "package-line" } }),
    () => admin().commerce.cart.addProduct({ tenant_id: TENANT_ID, id: ids.cart, expected_updated_at: 6, product: { product_id: ids.product, variant_id: ids.variant, quantity: 1, price: priceRef } }),
    () => admin().commerce.cart.addBooking({ tenant_id: TENANT_ID, id: ids.cart, expected_updated_at: 6, booking: { id: "booking-line", booking_offering_id: ids.product, requested_interval: { from: 1, to: 2 }, capacity_units: 1, price: priceRef } }),
  ]) await assert.rejects(async () => operation(), TypeError);
  assert.equal(calls.length, 5);
});

test("Admin carts are created for an identity, a company, a company location or a location choice exactly as given", async (context) => {
  const buyers = [
    { type: "identity" },
    { type: "company", company_id: ids.company, purchase_order: { type: "none" } },
    { type: "company_location", company_location_id: ids.companyLocation, purchase_order: { type: "number", number: "PO-7" } },
    { type: "company_location_selection", company_id: ids.company, purchase_order: { type: "none" } },
  ];
  const calls = recordFetch(context, (call) => ({ type: "created", cart: cartRecord({ buyer: call.body.buyer }), recovery_token: "cart-recovery-token" }));
  for (const buyer of buyers) {
    const created = await admin().commerce.cart.create({ tenant_id: TENANT_ID, id: ids.cart, identity_id: ids.user, buyer, sales_channel_id: ids.channel, package_id: ids.package, market_id: ids.market });
    assert.deepEqual(created.cart.buyer, buyer);
  }
  assert.deepEqual(calls.map((call) => call.body.buyer), buyers);
  assert.ok(calls.every((call) => call.body.sales_channel_id === ids.channel && call.path === `/v1/tenants/${TENANT_ID}/carts`));
});

test("a client location-choice cart is created for the company and then picks one of its locations with the cart version", async (context) => {
  const choice = { type: "company_location_selection", company_id: ids.company, purchase_order: { type: "none" } };
  const picked = { type: "company_location", company_location_id: ids.companyLocation, purchase_order: { type: "number", number: "PO-9" } };
  const calls = recordFetch(context, (call) => call.method === "POST"
    ? { type: "created", cart: cartRecord({ buyer: choice }), recovery_token: "cart-recovery-token" }
    : cartRecord({ buyer: picked, updated_at: 1_700_000_000_002 }));
  const client = storefront();
  await client.commerce.cart.create({ tenant_id: TENANT_ID, sales_channel_id: ids.channel, id: ids.cart, buyer: choice, package_id: ids.package, market_id: ids.market });
  assert.deepEqual((await client.commerce.cart.update({ tenant_id: TENANT_ID, id: ids.cart, expected_updated_at: 1_700_000_000_001, buyer: picked })).buyer, picked);
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `${clientBase}/carts`, { sales_channel_id: ids.channel, market_id: ids.market }, { id: ids.cart, buyer: choice, package_id: ids.package, market_id: ids.market }],
    ["PUT", `${clientBase}/carts/${ids.cart}`, { sales_channel_id: ids.channel, market_id: ids.market }, { expected_updated_at: 1_700_000_000_001, buyer: picked }],
  ]);
  assert.equal(calls[1].headers.get("x-arky-cart-token"), "cart-recovery-token");
  for (const call of calls) assert.equal(call.headers.has("x-arky-sales-channel-id"), false);
});

test("Admin quotes carry only the language the caller names; the client has no configured language", async (context) => {
  const calls = recordFetch(context, () => quoteRecord());
  const client = createAdmin({ apiUrl: apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA", locale: "bs" });
  assert.deepEqual(await client.commerce.cart.quote({ tenant_id: TENANT_ID, id: ids.cart, language: "en" }), quoteRecord());
  assert.deepEqual(calls[0].body, { language: "en" });
  assert.equal(calls[0].path, `/v1/tenants/${TENANT_ID}/carts/${ids.cart}/quote`);
  await client.commerce.cart.quote({ tenant_id: TENANT_ID, id: ids.cart });
  assert.deepEqual(calls[1].body, {});
  const purchase = {
    language: "bs",
    contact_email: "receipt@example.test",
    identity_id: ids.user,
    buyer: { type: "identity" },
    sales_channel_id: ids.channel,
    package_id: ids.package,
    market_id: ids.market,
    line_items: [{ type: "package", ...packageSelection }],
    delivery_groups: [],
    billing_address: null,
    promotion_codes: [],
  };
  await client.commerce.cart.quotePurchase({ tenant_id: TENANT_ID, ...purchase });
  assert.deepEqual(calls[2].body, purchase);
  assert.equal(calls[2].path, `/v1/tenants/${TENANT_ID}/orders/quote`);
  await client.commerce.cart.quoteFutureDeliveries({ tenant_id: TENANT_ID, id: ids.cart, language: "en", packages: [] });
  assert.deepEqual(calls[3].body, { language: "en", packages: [] });
  assert.equal(calls.length, 4);
  for (const call of calls) assert.equal(call.headers.has("x-arky-locale"), false);
});

test("client cart updates may switch the package and market and never forward browser authority", async (context) => {
  const calls = recordFetch(context, () => cartRecord());
  await storefront().commerce.cart.update({
    id: ids.cart,
    expected_updated_at: 9,
    package_id: ids.otherPackage,
    market_id: ids.market,
    identity_id: ids.otherUser,
    tenant_id: TENANT_ID,
    sales_channel_id: ids.channel,
    origin: { type: "member" },
  });
  assert.equal(calls[0].path, `${clientBase}/carts/${ids.cart}`);
  assert.equal(calls[0].method, "PUT");
  assert.deepEqual(calls[0].body, { expected_updated_at: 9, package_id: ids.otherPackage, market_id: ids.market });
});

test("Cart discovery preserves combined predicates, ordering and empty-page continuation", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: "next-cart-page" }));
  const filters = {
    tenant_id: TENANT_ID, identity_id: ids.user, statuses: ["active", "abandoned"], origins: ["manual", "storefront"],
    has_items: false, has_offer: true, sort_field: "updated_at", sort_direction: "asc", limit: 20,
  };
  const first = await admin().commerce.cart.find(filters);
  assert.deepEqual(first, { items: [], cursor: "next-cart-page" });
  await admin().commerce.cart.find({ ...filters, cursor: first.cursor });
  for (const call of calls) {
    assert.equal(call.path, `/v1/tenants/${TENANT_ID}/carts`);
    assert.equal("tenant_id" in call.query, false);
    assert.equal(call.method, "GET");
    assert.equal(call.query.identity_id, ids.user);
    assert.equal(call.query.has_items, "false");
    assert.equal(call.query.has_offer, "true");
    assert.equal(call.query.sort_field, "updated_at");
    assert.equal(call.query.sort_direction, "asc");
    assert.equal(call.query.limit, "20");
    assert.deepEqual(JSON.parse(call.query.statuses), filters.statuses);
    assert.deepEqual(JSON.parse(call.query.origins), filters.origins);
  }
  assert.equal(calls[1].query.cursor, first.cursor);
  context.mock.method(globalThis, "fetch", async () => Response.json({ message: "Search unavailable", status_code: 503 }, { status: 503 }));
  await assert.rejects(admin().commerce.cart.find(filters), (error) => error.statusCode === 503);
});

test("client quote and delivery quote carry optional query language and send no x-arky-locale header", async (context) => {
  const calls = recordFetch(context, (call) => call.path.endsWith("/quote") ? quoteRecord({ language: "en" }) : []);
  const client = storefront();
  await client.commerce.cart.quote({ tenant_id: TENANT_ID, id: ids.cart, language: "en" });
  await client.commerce.cart.quote({ tenant_id: TENANT_ID, id: ids.cart, token: "explicit-cart-token" });
  await client.commerce.cart.quoteFutureDeliveries({ tenant_id: TENANT_ID, id: ids.cart, language: "en", packages: [{ cart_line_item_id: packageLineId, deliveries: [] }] });
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.query, call.body]), [
    ["POST", `${clientBase}/carts/${ids.cart}/quote`, { language: "en" }, {}],
    ["POST", `${clientBase}/carts/${ids.cart}/quote`, {}, {}],
    ["POST", `${clientBase}/carts/${ids.cart}/future-delivery-quote`, { language: "en" }, { packages: [{ cart_line_item_id: packageLineId, deliveries: [] }] }],
  ]);
  for (const call of calls) {
    assert.equal(call.headers.get("x-arky-locale"), null);
  }
  assert.equal(calls[0].headers.get("x-arky-cart-token"), null);
  assert.equal(calls[1].headers.get("x-arky-cart-token"), "explicit-cart-token");
});

test("quotes carry the buyer's contact email and phone when the caller has them, and nothing when it has none", async (context) => {
  const calls = recordFetch(context, () => quoteRecord());
  await storefront().commerce.cart.quote({ tenant_id: TENANT_ID, id: ids.cart, contact_email: "buyer@example.test", contact_phone: "+38761222333" });
  await storefront().commerce.cart.quote({ tenant_id: TENANT_ID, id: ids.cart, contact_phone: "+38761222333" });
  await admin().commerce.cart.quote({ tenant_id: TENANT_ID, id: ids.cart, language: "bs", contact_phone: "+38761222333" });
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body]), [
    ["POST", `${clientBase}/carts/${ids.cart}/quote`, { contact_email: "buyer@example.test", contact_phone: "+38761222333" }],
    ["POST", `${clientBase}/carts/${ids.cart}/quote`, { contact_phone: "+38761222333" }],
    ["POST", `/v1/tenants/${TENANT_ID}/carts/${ids.cart}/quote`, { language: "bs", contact_phone: "+38761222333" }],
  ]);
});

test("Client Cart lines carry their own ids and exact price references and strip invented prices and other browser authority", async (context) => {
  const calls = recordFetch(context, () => cartRecord());
  const client = storefront();
  const override = { allow_promotions: true, currency: "bam", amount: 1, reason: "browser" };
  await client.commerce.cart.update({
    id: ids.cart, expected_updated_at: 3, identity_id: "spoof", tenant_id: TENANT_ID, origin: { type: "member" },
    sales_channel_id: ids.channel,
    buyer: { type: "identity" },
    line_items: [
      { type: "product", id: ids.line, product_id: ids.product, variant_id: ids.variant, quantity: 2, price_override: override, price: { ...priceRef, spoof: true }, tenant_id: "spoof" },
      { type: "product", id: ids.otherLine, product_id: ids.product, variant_id: ids.variant, quantity: 1, price_override: override, record_id: ids.submission,
        price: { ...priceRef, price_id: ids.otherPrice, amount: 0 } },
      { type: "booking", id: ids.credit, booking_offering_id: ids.product, tenant_location_id: tenantLocationId, resource: { type: "any", spoof: true }, requested_interval: { from: 0, to: 60000, timezone: "spoof" }, add_ons: [], capacity_units: 1, price: { ...priceRef, price_id: ids.otherPrice, spoof: true }, price_override: override },
      { type: "package", ...packageSelection, id: ids.submission, price_override: override },
    ],
  });
  assert.deepEqual(calls[0].body, {
    expected_updated_at: 3,
    buyer: { type: "identity" },
    line_items: [
      { type: "product", id: ids.line, variant_id: ids.variant, quantity: 2, price: { package_id: ids.package, package_item_id: ids.packageItem, price_id: ids.price } },
      { type: "product", id: ids.otherLine, variant_id: ids.variant, quantity: 1, price: { ...priceRef, price_id: ids.otherPrice }, record_id: ids.submission },
      { type: "booking", id: ids.credit, booking_offering_id: ids.product, tenant_location_id: tenantLocationId, resource: { type: "any" }, requested_interval: { from: 0, to: 60000 }, add_ons: [], capacity_units: 1, price: { ...priceRef, price_id: ids.otherPrice } },
      { type: "package", ...packageSelection, id: ids.submission },
    ],
  });
  const before = calls.length;
  const product = { type: "product", id: ids.line, product_id: ids.product, variant_id: ids.variant, quantity: 1 };
  await assert.rejects(client.commerce.cart.update({ tenant_id: TENANT_ID, id: ids.cart, expected_updated_at: 3, line_items: [product] }), /names its exact price/);
  await assert.rejects(client.commerce.cart.update({ tenant_id: TENANT_ID, id: ids.cart, expected_updated_at: 3, line_items: [{ ...product, purchase: { type: "browser_grant" } }] }), /names its exact price/);
  await assert.rejects(client.commerce.cart.update({ tenant_id: TENANT_ID, id: ids.cart, expected_updated_at: 3, line_items: [{ ...product, id: "line-1", price: priceRef }] }), TypeError);
  await assert.rejects(client.commerce.cart.update({ tenant_id: TENANT_ID, id: ids.cart, expected_updated_at: 3, line_items: [{ ...product, type: "digital_product", price: priceRef }] }), /product, a booking or a package/);
  assert.equal(calls.length, before);
  await client.commerce.cart.addPackage({ tenant_id: TENANT_ID, id: "cart/one", expected_updated_at: 4, package: { ...packageSelection, price_override: override, tenant_id: "spoof" } });
  assert.equal(calls[1].path, `${clientBase}/carts/cart%2Fone/package-items`);
  assert.deepEqual(calls[1].body, { expected_updated_at: 4, package: packageSelection });
  await assert.rejects(client.commerce.cart.addPackage({ tenant_id: TENANT_ID, id: ids.cart, expected_updated_at: 4, package: { ...packageSelection, id: "package-line" } }), TypeError);
  assert.equal(calls.length, 2);
  assert.equal("addSubscriptionPlan" in client.commerce.cart, false);
  for (const call of calls) {
    assert.equal(call.headers.get("authorization"), `Bearer ${visitorToken}`);
    assert.equal(call.headers.get("x-arky-market"), null);
    assert.equal(call.headers.has("x-arky-sales-channel-id"), false);
    assert.equal(call.headers.get("x-arky-locale"), null);
  }
});

test("checkout: Admin names the order language and the client does not; a changed quote is typed for the client and coded for Admin", async (context) => {
  const calls = recordFetch(context, () => Response.json({ message: "Review the changed quote", error: "COMMERCE.PRESENTATION_CHANGED", status_code: 409, validation_errors: [], quote: quoteRecord() }, { status: 409 }));
  const request = checkoutRequest();
  await assert.rejects(admin().commerce.cart.checkout({ tenant_id: TENANT_ID, ...request, language: "bs" }), (error) => {
    assert.equal(error.name, "ApiError");
    assert.equal(error.statusCode, 409);
    assert.equal(error.code, "COMMERCE.PRESENTATION_CHANGED");
    assert.deepEqual(error.response.quote, quoteRecord());
    return true;
  });
  await assert.rejects(storefront().commerce.cart.checkout({ tenant_id: TENANT_ID, ...request }), (error) => {
    assert.ok(error instanceof CartPresentationChangedError);
    assert.deepEqual(error.quote, quoteRecord());
    return true;
  });
  assert.deepEqual(calls.map((call) => call.path), [`/v1/tenants/${TENANT_ID}/carts/accept`, `${clientBase}/carts/accept`]);
  assert.deepEqual(calls.map((call) => call.body), [{ ...request, language: "bs" }, request]);
  await assert.rejects(async () => admin().commerce.cart.checkout({ tenant_id: TENANT_ID, ...request, language: "bs", order_id: "order-1" }), TypeError);
  assert.equal(calls.length, 2);
});

test("initialize quotes and checks out a package-only cart through the reviewed quote and keeps the cart when asked", async (context) => {
  const current = cartRecord({ line_items: [{ type: "package", ...packageSelection }] });
  let quoted = quoteRecord({ ready: false });
  const calls = recordFetch(context, (call) => {
    if (call.path === `${clientBase}/carts`) return { type: "created", cart: current, recovery_token: "cart-recovery-token" };
    if (call.path.endsWith("/quote")) return quoted;
    if (call.path.endsWith("/carts/accept")) return placedAcceptance();
    if (call.method === "GET") return placedOrder();
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  });
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, locale: "bs", market: "bih", sessionStorage: visitorStorage() });
  const cart = store.commerce.cart({ buyer: { type: "identity" }, package_id: ids.package });
  await cart.create({ id: ids.cart });
  assert.equal(cart.item_count.get(), 1);
  const { type: _type, ...packageItem } = current.line_items[0];
  assert.deepEqual(cart.package_items.get(), [packageItem]);
  assert.deepEqual(cartPackageItems(current), [packageItem]);
  assert.deepEqual(cart.product_items.get(), []);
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
    payment,
  });
  assert.equal(accept.headers.get("x-arky-cart-token"), "cart-recovery-token");
  assert.equal(calls.filter((call) => call.path.endsWith("/quote")).every((call) => call.headers.get("x-arky-locale") === null && call.query.language === "bs"), true);
  assert.equal(calls.at(-1).path, `${clientBase}/orders/${ids.order}`);
  assert.deepEqual(cart.cart.get(), current);
  assert.equal("last_order" in cart, false);
});

test("Admin and client future delivery choices are quoted and saved with the explicit version", async (context) => {
  const choice = { id: ids.credit, package_item_ids: [ids.variant], destination: { type: "pickup", tenant_location_id: ids.companyLocation } };
  const choices = [{ cart_line_item_id: packageLineId, deliveries: [choice] }];
  const saved = [{ cart_line_item_id: packageLineId, deliveries: [{ ...choice, shipping: { type: "unselected" } }] }];
  const offers = [{ cart_line_item_id: packageLineId, occurrence: { type: "start", starts_at: 1 }, deliveries: [] }];
  const calls = recordFetch(context, (call) => call.method === "POST" ? offers : cartRecord());
  await admin().commerce.cart.quoteFutureDeliveries({ tenant_id: TENANT_ID, id: "cart/one", language: "bs", packages: choices });
  await admin().commerce.cart.setFutureDeliveries({ tenant_id: TENANT_ID, id: "cart/one", expected_updated_at: 4, packages: saved });
  const client = storefront();
  assert.deepEqual(await client.commerce.cart.quoteFutureDeliveries({ id: "cart/one", tenant_id: TENANT_ID, language: "bs", packages: choices }), offers);
  await client.commerce.cart.setFutureDeliveries({ id: "cart/one", tenant_id: TENANT_ID, expected_updated_at: 4, packages: saved });
  assert.deepEqual(calls.map((call) => [call.method, call.path]), [
    ["POST", `/v1/tenants/${TENANT_ID}/carts/cart%2Fone/future-delivery-quote`],
    ["PUT", `/v1/tenants/${TENANT_ID}/carts/cart%2Fone/future-deliveries`],
    ["POST", `${clientBase}/carts/cart%2Fone/future-delivery-quote`],
    ["PUT", `${clientBase}/carts/cart%2Fone/future-deliveries`],
  ]);
  assert.deepEqual(calls.map((call) => call.body), [
    { language: "bs", packages: choices },
    { expected_updated_at: 4, packages: saved },
    { packages: choices },
    { expected_updated_at: 4, packages: saved },
  ]);
  assert.equal(calls[2].query.language, "bs");
  assert.equal(calls[2].headers.get("x-arky-locale"), null);
});

test("initialize saves future deliveries into the loaded cart and drops its stale quote", async (context) => {
  const updated = cartRecord({ updated_at: 1_700_000_000_009 });
  const choices = [{ cart_line_item_id: packageLineId, deliveries: [] }];
  const calls = recordFetch(context, (call) => {
    if (call.path === `${clientBase}/carts`) return { type: "created", cart: cartRecord(), recovery_token: "token" };
    if (call.path.endsWith("/quote")) return quoteRecord();
    return updated;
  });
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, locale: "bs", market: "bih", sessionStorage: visitorStorage() });
  const cart = store.commerce.cart({ buyer: { type: "identity" }, package_id: ids.package });
  await cart.create({ id: ids.cart });
  await cart.quote();
  assert.notEqual(cart.quote_result.get(), null);
  assert.deepEqual(await cart.setFutureDeliveries({ packages: choices }), updated);
  assert.deepEqual(cart.cart.get(), updated);
  assert.equal(cart.quote_result.get(), null);
  assert.deepEqual(calls.at(-1).body, { expected_updated_at: cartRecord().updated_at, packages: choices });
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
  const cart = store.commerce.cart({ buyer: { type: "identity" }, package_id: ids.package });
  await cart.create({ id: ids.cart });
  const quote = cart.quote();
  await entered;
  store.setContext({ locale: "en" });
  release(Response.json(quoteRecord({ language: "bs" })));
  await assert.rejects(quote, /language changed while quoting/);
  assert.equal(cart.quote_result.get(), null);
  pending = new Promise((resolve) => { release = resolve; });
  entered = new Promise((resolve) => { started = resolve; });
  const deliveries = cart.quoteFutureDeliveries({ packages: [] });
  await entered;
  store.setContext({ market: "ita" });
  release(Response.json([]));
  await assert.rejects(deliveries, /context changed during the cart operation/);
  assert.equal(cart.cart.get(), null);
});

test("quotes carry transient receipt email without forwarding identity or persisting the cart", async (context) => {
  const calls = recordFetch(context, () => quoteRecord());
  const contact_email = "guest@example.test";
  await admin().commerce.cart.quote({ tenant_id: TENANT_ID, id: ids.cart, language: "en", contact_email });
  await storefront().commerce.cart.quote({ tenant_id: TENANT_ID, id: ids.cart, contact_email, identity_id: ids.otherUser });
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body]), [
    ["POST", `/v1/tenants/${TENANT_ID}/carts/${ids.cart}/quote`, { language: "en", contact_email }],
    ["POST", `${clientBase}/carts/${ids.cart}/quote`, { contact_email }],
  ]);
});

test("Order capability is sent only with the named Order request and never elevates lists or company access", async (context) => {
  const token = "arky_ot_" + "A".repeat(43);
  const calls = recordFetch(context, () => ({}));
  const client = storefront();
  await client.commerce.order.get({ tenant_id: TENANT_ID, id: ids.order }, { order_token: token });
  await client.commerce.order.find({ tenant_id: TENANT_ID }, { order_token: token });
  await client.companies.identityRoles.find({ tenant_id: TENANT_ID }, { order_token: token });
  assert.equal(calls[0].headers.get("x-arky-order-token"), token);
  assert.equal(calls[1].headers.has("x-arky-order-token"), false);
  assert.equal(calls[2].headers.has("x-arky-order-token"), false);
  assert.equal(calls[0].headers.get("authorization"), calls[1].headers.get("authorization"));
  await assert.rejects(client.commerce.order.get({ tenant_id: TENANT_ID, id: ids.order }, { order_token: "bad" }), TypeError);
  assert.equal(calls.length, 3);
});


test("Explicit Order capability replaces every casing of a caller header without changing unrelated headers", async (context) => {
  const token = "arky_ot_" + "A".repeat(43);
  const other = "arky_ot_" + "C".repeat(42) + "A";
  const calls = recordFetch(context, () => ({}));
  await storefront().commerce.order.get({ tenant_id: TENANT_ID, id: ids.order }, {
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
  const place = { type: "tenant_location", tenant_location_id: "9b3e1d57-2c84-4a06-8f1e-6d2a7c0b3e95" };
  const calls = recordFetch(context, (call) => (call.path.endsWith("/orders/quote") ? quoteRecord({ place_of_sale: place }) : { type: "created", cart: cartRecord({ place_of_sale: place }), recovery_token: "token" }));
  const api = admin().commerce.cart;
  const cart = { tenant_id: TENANT_ID, id: ids.cart, identity_id: ids.user, buyer: { type: "identity" }, sales_channel_id: ids.channel, package_id: ids.package, market_id: ids.market };
  await api.create({ ...cart, place_of_sale: place });
  await api.update({ tenant_id: TENANT_ID, id: ids.cart, expected_updated_at: 1_700_000_000_001, place_of_sale: { type: "none" } });
  const purchase = { tenant_id: TENANT_ID, identity_id: ids.user, buyer: { type: "identity" }, sales_channel_id: ids.channel, package_id: ids.package, market_id: ids.market, place_of_sale: place, line_items: [], delivery_groups: [], billing_address: null, language: "en" };
  assert.deepEqual((await api.quotePurchase(purchase)).place_of_sale, place);
  const { tenant_id: _cartTenant, ...cartBody } = cart;
  const { tenant_id: _purchaseTenant, ...purchaseBody } = purchase;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/tenants/${TENANT_ID}/carts`, { ...cartBody, place_of_sale: place }],
    ["PUT", `/v1/tenants/${TENANT_ID}/carts/${ids.cart}`, { expected_updated_at: 1_700_000_000_001, place_of_sale: { type: "none" } }],
    ["POST", `/v1/tenants/${TENANT_ID}/orders/quote`, purchaseBody],
  ]);
});
