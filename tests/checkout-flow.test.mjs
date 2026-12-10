import assert from "node:assert/strict";
import test from "node:test";

import { CheckoutFlowError, initialize } from "../dist/client.js";
import { ExclusiveLockManager, MemoryStorage } from "./helpers/durable-request-fixtures.mjs";
import {
  apiUrl,
  cartRecord,
  accessToken,
  authToken,
  emailChannel,
  signedInUser,
  errorResponse,
  factoryId,
  ids,
  idFactories,
  idSequence,
  installGlobal,
  placedAcceptance,
  placedOrder,
  storefrontIdentity,
  quoteRecord,
  recordFetch,
  SessionStorage,
  signedInStorage,
  visitorSession,
  visitorStorage,
} from "./helpers/arky-fixtures.mjs";

const user = { type: "identity" };
const profile = "1b3d5f7a-9c2e-4a6b-8d0f-2e4a6c8e0b1d";
const address = { name: "Ana", company: null, street1: "Main 1", street2: null, city: "Zagreb", state: null, postal_code: "10000", country: "HR", phone: null, email: "ana@example.test" };
const offer = {
  shipping_method_id: ids.paymentOption,
  shipping_method_key: "courier",
  shipping_method_blocks: [],
  rate_id: ids.otherPaymentOption,
  amount: 500,
  free_shipping_applied: false,
  delivery_estimate: { type: "none" },
};
const line = { type: "product", id: ids.line, variant_id: ids.variant, quantity: 1, form_submission_id: null, price: { package_id: ids.package, package_item_id: ids.packageItem, price_id: ids.price } };
const ana = { email: "ana@example.test", language: "en" };
const refreshedAccess = `arky_access_${"n".repeat(43)}`;
const quoteLine = { type: "product", line_item_id: ids.line, product_id: ids.product, product: { id: ids.product, key: "product", blocks: [] }, variant_id: ids.variant, shipping_profile_id: profile, quantity: 1, snapshot: { fulfillment: { type: "physical" } } };

function browser(context) {
  installGlobal(context, "window", globalThis);
  installGlobal(context, "localStorage", new MemoryStorage());
  installGlobal(context, "navigator", { locks: new ExclusiveLockManager() });
}

function quoteFor(cart) {
  const group = cart.delivery_groups[0];
  if (!group) {
    return quoteRecord({ ready: false, lines: [quoteLine], blockers: [{ type: "units_without_delivery", line_item: { type: "product", line_item_id: ids.line }, quantity: 1 }] });
  }
  const delivery = {
    delivery_group_id: group.id,
    destination: group.destination,
    shipping_profile_id: profile,
    items: [],
    rental_items: [],
    timing: { type: "asap" },
    offers: [offer],
    unavailable: [],
    shipping: group.shipping,
    delivery_estimate: { type: "none" },
    money: null,
  };
  if (group.shipping.type === "unselected") {
    return quoteRecord({ ready: false, lines: [quoteLine], deliveries: [delivery], blockers: [{ type: "shipping_required", delivery_group_id: group.id }] });
  }
  return quoteRecord({ ready: true, lines: [quoteLine], deliveries: [delivery], blockers: [] });
}

function payment(status) {
  return {
    id: ids.payment,
    tenant_id: ids.tenant,
    order_id: ids.order,
    invoice_id: ids.credit,
    payment_option_id: ids.paymentOption,
    payment_option_key: "card",
    money: { amount: 3000, currency: "eur" },
    type: { type: "stripe_checkout", return_url: "https://shop.example.test", expires_at: 1, status: { type: status }, refunds: [], disputes: [] },
    holds: [],
    status,
    created_at: 1,
    updated_at: 1,
  };
}

function refreshed() {
  return authToken(ids.user, ids.session, { access_token: refreshedAccess });
}

function server(context, accept, paymentStatus = "paid", readPayment = () => payment(paymentStatus), cart = cartRecord({ line_items: [line] }), refresh = refreshed) {
  let current = cart;
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19") return { name: "Shop", timezone: "Europe/Zagreb", languages: ["en"], payment_options: [] };
    if (call.path === "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/markets/by-key/hrv") return { id: ids.market, key: "hrv", currency: "eur", payment_option_ids: [ids.paymentOption] };
    if (call.path === "/v1/auth/refresh") return refresh();
    if (call.path === `/v1/tenants/${ids.tenant}/auth/anonymous`) return visitorSession(ids.otherUser, ids.otherSession, `arky_access_${"w".repeat(43)}`);
    if (call.path === "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts") return { type: "created", cart: current, recovery_token: "token" };
    if (call.method === "GET" && call.path === `/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}`) return current;
    if (call.method === "PUT" && call.path === `/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}`) {
      current = {
        ...current,
        updated_at: current.updated_at + 1,
        delivery_groups: call.body.delivery_groups ?? current.delivery_groups,
        promotion_code_ids: call.body.promotion_codes ? call.body.promotion_codes.map(() => ids.credit) : current.promotion_code_ids,
      };
      return current;
    }
    if (call.path === `/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}/quote`) return quoteFor(current);
    if (call.path === "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/accept") return accept(call);
    if (call.path === `/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/orders/${ids.order}`) return placedOrder();
    if (call.path === `/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/orders/${ids.order}/payments/${ids.payment}`) return readPayment();
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  });
  return calls;
}

async function readyCheckout(sessionStorage = visitorStorage(), openedContact = null) {
  const arky = initialize(storefrontIdentity, {
    ...idFactories,
    createId: idSequence(factoryId(1), ids.order),
    createOrderToken: () => `arky_ot_${"C".repeat(42)}A`,
    apiUrl,
    locale: "en",
    market: "hrv",
    sessionStorage,
  });
  const checkout = arky.commerce.checkoutFlow({ buyer: user, package_id: ids.package });
  assert.equal(arky.commerce.checkoutFlow({ package_id: ids.package }), checkout);
  await checkout.cart.create({ id: ids.cart });
  checkout.cart.reset();
  let state = await checkout.open();
  assert.equal(state.step, "details");
  assert.deepEqual(state.contact_email, openedContact);
  assert.throws(() => checkout.setContact({ contact_email: { email: " ", language: "en" } }), (error) => error instanceof CheckoutFlowError && error.code === "not_ready");
  assert.throws(() => checkout.setContact({ contact_email: { email: "ana@example.test", language: " " } }), (error) => error instanceof CheckoutFlowError && error.code === "not_ready");
  checkout.setContact({ contact_email: { email: " ana@example.test ", language: " en " } });
  state = await checkout.shipTo({ destination: { type: "delivery", address } });
  assert.equal(state.step, "shipping");
  assert.equal(state.cart.delivery_groups[0].id, factoryId(1));
  state = await checkout.selectShipping({ delivery_group_id: factoryId(1), shipping_method_id: offer.shipping_method_id, rate_id: offer.rate_id });
  assert.equal(state.step, "payment");
  assert.equal(state.payment_option_id, ids.paymentOption);
  return { arky, checkout };
}

test("the headless checkout walks details, shipping and payment, then places with factory ids", async (context) => {
  browser(context);
  const calls = server(context, () => placedAcceptance({ payment_id: ids.payment }));
  const { checkout } = await readyCheckout();
  const state = await checkout.place({ return_url: (orderId) => `https://shop.example.test/order/${orderId}` });
  assert.equal(state.step, "placed");
  assert.equal(state.outcome, "paid");
  assert.equal(state.placed.order_id, ids.order);
  assert.equal(state.pending, null);
  assert.equal(state.error, null);
  const accept = calls.find((call) => call.path === "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/accept");
  assert.equal(accept.body.order_id, ids.order);
  assert.equal(accept.body.order_token, `arky_ot_${"C".repeat(42)}A`);
  assert.deepEqual(accept.body.contact_email, ana);
  assert.deepEqual(accept.body.contact_name, { type: "none" });
  assert.deepEqual(state.contact_name, { type: "none" });
  assert.deepEqual(accept.body.payment, {
    type: "payment_option",
    payment_option_id: ids.paymentOption,
    return_url: `https://shop.example.test/order/${ids.order}`,
    save_payment_method: { type: "dont_save" },
  });
  assert.equal(state.placed.payment_method_id, null);
  assert.equal(state.placed.payment_method_setup, null);
  await assert.rejects(checkout.selectShipping({ delivery_group_id: factoryId(9), shipping_method_id: offer.shipping_method_id, rate_id: offer.rate_id }), (error) => {
    assert.ok(error instanceof CheckoutFlowError);
    assert.equal(error.code, "not_ready");
    return true;
  });
});

test("a lost checkout answer leaves a pending checkout that recover places with the same order", async (context) => {
  browser(context);
  let lose = true;
  const calls = server(context, () => {
    if (lose) {
      lose = false;
      throw new TypeError("Lost response");
    }
    return placedAcceptance({ payment_id: ids.payment });
  });
  const { checkout } = await readyCheckout();
  await assert.rejects(checkout.place(), (error) => error instanceof CheckoutFlowError && error.code === "interrupted");
  let state = checkout.state.get();
  assert.equal(state.step, "paying");
  assert.equal(state.pending.order_id, ids.order);
  assert.equal(state.error.code, "interrupted");
  await assert.rejects(checkout.place(), (error) => error instanceof CheckoutFlowError && error.code === "pending");
  state = await checkout.recover();
  assert.equal(state.step, "placed");
  assert.equal(state.pending, null);
  const accepts = calls.filter((call) => call.path === "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/accept");
  assert.equal(accepts.length, 2);
  assert.deepEqual(accepts[0].body, accepts[1].body);
});

test("a changed presentation is a typed checkout error and shows the new quote", async (context) => {
  browser(context);
  const changed = quoteRecord({ presentation_digest: "e".repeat(64), totals: { subtotal: 2600, delivery: 500, discount: 0, tax: 0, total: 3100 } });
  server(context, () => new Response(JSON.stringify({ message: "Review", error: "COMMERCE.PRESENTATION_CHANGED", status_code: 409, validation_errors: [], quote: changed }), { status: 409, headers: { "content-type": "application/json" } }));
  const { checkout } = await readyCheckout();
  await assert.rejects(checkout.place(), (error) => error instanceof CheckoutFlowError && error.code === "presentation_changed");
  const state = checkout.state.get();
  assert.equal(state.quote.presentation_digest, "e".repeat(64));
  assert.equal(state.pending, null);
  assert.equal(state.placed, null);
});

test("a signed-in shopper's token refresh while placing keeps the checkout and reaches placed", async (context) => {
  browser(context);
  const calls = server(context, (call) =>
    call.headers.get("authorization") === `Bearer ${refreshedAccess}`
      ? placedAcceptance({ payment_id: ids.payment })
      : errorResponse(401, "GENERAL.UNAUTHENTICATED", "The access token expired"),
  );
  const { arky, checkout } = await readyCheckout(signedInStorage());
  const state = await checkout.place();
  assert.equal(state.step, "placed");
  assert.equal(state.error, null);
  assert.equal(state.placed.order_id, ids.order);
  assert.equal(arky.client.session.id, ids.session);
  assert.equal("last_order" in checkout.cart, false);
  const accepts = calls.filter((call) => call.path === "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/accept");
  assert.equal(accepts.length, 2);
  assert.deepEqual(accepts[0].body, accepts[1].body);
  assert.equal(calls.filter((call) => call.path === "/v1/auth/refresh").length, 1);
});

test("a signed-in shopper's token refresh that fails for a moment while placing keeps the session and the kept checkout, and recover places it", async (context) => {
  browser(context);
  let refreshes = 0;
  const calls = server(
    context,
    (call) =>
      call.headers.get("authorization") === `Bearer ${refreshedAccess}`
        ? placedAcceptance({ payment_id: ids.payment })
        : errorResponse(401, "GENERAL.UNAUTHENTICATED", "The access token expired"),
    "paid",
    undefined,
    undefined,
    () => {
      refreshes += 1;
      return refreshes === 1 ? errorResponse(503, "GENERAL.SERVICE_UNAVAILABLE", "Service temporarily unavailable") : refreshed();
    },
  );
  const { arky, checkout } = await readyCheckout(signedInStorage());
  await assert.rejects(checkout.place(), (error) => error instanceof CheckoutFlowError && error.code === "interrupted");
  let state = checkout.state.get();
  assert.equal(arky.client.isAuthenticated, true);
  assert.equal(arky.client.session.id, ids.session);
  assert.equal(state.step, "paying");
  assert.equal(state.pending.order_id, ids.order);
  assert.equal(state.error.code, "interrupted");
  state = await checkout.recover();
  assert.equal(state.step, "placed");
  assert.equal(state.pending, null);
  assert.equal(state.placed.order_id, ids.order);
  assert.equal(arky.client.session.id, ids.session);
  const accepts = calls.filter((call) => call.path === "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/accept");
  assert.deepEqual(accepts.map((call) => call.headers.get("authorization")), [
    `Bearer ${accessToken}`,
    `Bearer ${accessToken}`,
    `Bearer ${refreshedAccess}`,
  ]);
  assert.deepEqual(accepts[0].body, accepts[2].body);
  assert.equal(refreshes, 2);
});

for (const change of ["shopper", "market"]) {
  test(`changing the ${change} clears the previous checkout contact and placed order`, async (context) => {
    browser(context);
    server(context, () => placedAcceptance({ payment_id: ids.payment }));
    const { arky, checkout } = await readyCheckout();
    checkout.setContact({ contact_email: ana, contact_name: { type: "name", first_name: "Ana", last_name: "Horvat" } });
    await checkout.place();
    assert.deepEqual(checkout.state.get().contact_email, ana);
    assert.deepEqual(checkout.state.get().contact_name, { type: "name", first_name: "Ana", last_name: "Horvat" });
    assert.equal(checkout.state.get().placed.order_id, ids.order);
    if (change === "shopper") {
      await arky.identity.openAnonymous({ type: "checkout" });
    } else {
      arky.setContext({ market: "other-market" });
    }
    const state = checkout.state.get();
    assert.equal(state.step, "cart");
    assert.equal(state.cart, null);
    assert.equal(state.quote, null);
    assert.equal(state.contact_email, null);
    assert.deepEqual(state.contact_name, { type: "none" });
    assert.equal(state.destination, null);
    assert.equal(state.billing_address, null);
    assert.equal(state.payment_option_id, null);
    assert.equal(state.pending, null);
    assert.equal(state.placed, null);
    assert.equal(state.payment, null);
    assert.equal(state.outcome, null);
    assert.equal(state.error, null);
    assert.equal(state.busy, false);
  });
}

test("opening the first checkout opens its anonymous session once before loading the cart", async (context) => {
  browser(context);
  const calls = server(context, () => placedAcceptance({ payment_id: ids.payment }));
  const arky = initialize(storefrontIdentity, { ...idFactories, apiUrl, locale: "en", market: "hrv", sessionStorage: new SessionStorage() });
  const checkout = arky.commerce.checkoutFlow({ buyer: user, package_id: ids.package });
  const state = await checkout.open();
  assert.equal(state.step, "cart");
  assert.equal(state.cart, null);
  assert.equal(state.contact_email, null);
  assert.equal(state.error, null);
  assert.equal(arky.session.get().identity_id, ids.otherUser);
  assert.equal(calls.filter((call) => call.path === `/v1/tenants/${ids.tenant}/auth/anonymous`).length, 1);
});

test("a payment read finishing after the shopper changes cannot restore the previous checkout", async (context) => {
  browser(context);
  let enter;
  let release;
  let delay = false;
  const started = new Promise((resolve) => { enter = resolve; });
  const waiting = new Promise((resolve) => { release = resolve; });
  server(context, () => placedAcceptance({ payment_id: ids.payment }), "paid", async () => {
    if (delay) {
      enter();
      await waiting;
    }
    return payment("paid");
  });
  const { arky, checkout } = await readyCheckout();
  await checkout.place();
  delay = true;
  const reading = checkout.refreshPayment();
  await started;
  await arky.identity.openAnonymous({ type: "checkout" });
  release();
  await assert.rejects(reading, (error) => error instanceof CheckoutFlowError && error.code === "interrupted");
  const state = checkout.state.get();
  assert.equal(state.contact_email, null);
  assert.equal(state.placed, null);
  assert.equal(state.payment, null);
  assert.equal(state.error, null);
  assert.equal(state.busy, false);
});

test("a guest's quotes carry the contact email once it is set, so a promotion code capped per buyer counts that buyer", async (context) => {
  browser(context);
  const calls = server(context, () => placedAcceptance({ payment_id: ids.payment }));
  const { checkout } = await readyCheckout();
  let state = await checkout.setPromotionCodes({ promotion_codes: ["ONCE"] });
  assert.equal(state.error, null);
  assert.equal(state.step, "payment");
  state = await checkout.place();
  assert.equal(state.step, "placed");
  const quotes = calls.filter((call) => call.path.endsWith("/quote"));
  assert.deepEqual(quotes.map((call) => call.body.contact_email ?? null), [null, "ana@example.test", "ana@example.test", "ana@example.test", "ana@example.test"]);
});

test("a taken booking slot, a price that can't hold its fixed fee or a package that adds a second minimum shows on the cart step, not the shipping step", () => {
  const arky = initialize(storefrontIdentity, { ...idFactories, apiUrl, locale: "en", market: "hrv", sessionStorage: visitorStorage() });
  const checkout = arky.commerce.checkoutFlow({ buyer: user, package_id: ids.package });
  checkout.cart.cart.set(cartRecord({ line_items: [line] }));
  checkout.setContact({ contact_email: ana });
  for (const blocker of [
    { type: "booking_unavailable", line_item_id: ids.line, code: "BOOKING.SLOT_TAKEN" },
    { type: "tax_unavailable", line_item_id: ids.line, code: "TAX.FIXED_ABOVE_PRICE" },
    { type: "package_minimum_conflict", line_item_id: ids.line },
  ]) {
    checkout.cart.quote_result.set(quoteRecord({ ready: false, blockers: [blocker] }));
    assert.equal(checkout.state.get().step, "cart", blocker.type);
  }
  checkout.cart.quote_result.set(quoteRecord({ ready: false, blockers: [{ type: "shipping_required", delivery_group_id: ids.otherCart }] }));
  assert.equal(checkout.state.get().step, "shipping");
});

test("a package held by a package change waiting to take effect shows on the cart step, not the shipping step", () => {
  const arky = initialize(storefrontIdentity, { ...idFactories, apiUrl, locale: "en", market: "hrv", sessionStorage: visitorStorage() });
  const checkout = arky.commerce.checkoutFlow({ buyer: user, package_id: ids.package });
  checkout.cart.cart.set(cartRecord({ line_items: [line] }));
  checkout.setContact({ contact_email: ana });
  const scheduled = { type: "package_change_scheduled", line_item_id: ids.line };
  const shippingRequired = { type: "shipping_required", delivery_group_id: ids.otherCart };
  checkout.cart.quote_result.set(quoteRecord({ ready: false, blockers: [shippingRequired, scheduled] }));
  assert.equal(checkout.state.get().step, "cart");
  checkout.cart.quote_result.set(quoteRecord({ ready: false, blockers: [shippingRequired] }));
  assert.equal(checkout.state.get().step, "shipping");
});

test("a switch line whose change Arky refuses, or a cart none of its payment options can pay, shows on the cart step, not the details or shipping step", () => {
  const arky = initialize(storefrontIdentity, { ...idFactories, apiUrl, locale: "en", market: "hrv", sessionStorage: visitorStorage() });
  const checkout = arky.commerce.checkoutFlow({ buyer: user, package_id: ids.package });
  checkout.cart.cart.set(cartRecord({ line_items: [line] }));
  checkout.setContact({ contact_email: ana });
  const refused = { type: "package_change_refused", line_item_id: ids.line, code: "PACKAGE_MEMBER.HIGHER_PRICE" };
  const unpayable = { type: "payment_unavailable", code: "CART.CARD_REQUIRED" };
  const deliveryRequired = { type: "package_delivery_required", line_item_id: ids.line, package_item_id: ids.packageItem };
  const shippingRequired = { type: "shipping_required", delivery_group_id: ids.otherCart };
  for (const blocker of [refused, unpayable]) {
    checkout.cart.quote_result.set(quoteRecord({ ready: false, blockers: [blocker] }));
    assert.equal(checkout.state.get().step, "cart", blocker.type);
    checkout.cart.quote_result.set(quoteRecord({ ready: false, blockers: [shippingRequired, deliveryRequired, blocker] }));
    assert.equal(checkout.state.get().step, "cart", blocker.type);
  }
  checkout.cart.quote_result.set(quoteRecord({ ready: false, blockers: [shippingRequired, deliveryRequired] }));
  assert.equal(checkout.state.get().step, "details");
  checkout.cart.quote_result.set(quoteRecord({ ready: false, blockers: [shippingRequired] }));
  assert.equal(checkout.state.get().step, "shipping");
});

test("placing a package that a waiting package change holds is refused with its own code and keeps no checkout", async (context) => {
  browser(context);
  const code = "PACKAGE_MEMBER.CHANGE_SCHEDULED";
  const calls = server(context, () => errorResponse(409, code, "A package change that hasn't taken effect yet holds this offering; act after it takes effect or ends, or withdraw the change or cancel its order first"));
  const { checkout } = await readyCheckout();
  await assert.rejects(checkout.place(), (error) => {
    assert.ok(error instanceof CheckoutFlowError);
    assert.equal(error.code, "refused");
    assert.equal(error.cause.statusCode, 409);
    assert.equal(error.cause.code, code);
    return true;
  });
  const state = checkout.state.get();
  assert.equal(state.error.code, "refused");
  assert.equal(state.pending, null);
  assert.equal(state.placed, null);
  assert.equal(calls.filter((call) => call.path === "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/accept").length, 1);
});

test("a line whose price can't hold its fixed fee shows on the cart step, and a delivery that no longer fits its lines on the details step", () => {
  const arky = initialize(storefrontIdentity, { ...idFactories, apiUrl, locale: "en", market: "hrv", sessionStorage: visitorStorage() });
  const checkout = arky.commerce.checkoutFlow({ buyer: user, package_id: ids.package });
  checkout.cart.cart.set(cartRecord({ line_items: [line] }));
  checkout.setContact({ contact_email: ana });
  const taxUnavailable = { type: "tax_unavailable", line_item_id: ids.line, code: "TAX.FIXED_ABOVE_PRICE" };
  const deliveryUnavailable = { type: "delivery_unavailable", delivery_group_id: ids.otherCart, code: "CART.DELIVERY_WINDOW_PASSED" };
  const shippingRequired = { type: "shipping_required", delivery_group_id: ids.otherCart };
  checkout.cart.quote_result.set(quoteRecord({ ready: false, blockers: [taxUnavailable] }));
  assert.equal(checkout.state.get().step, "cart");
  checkout.cart.quote_result.set(quoteRecord({ ready: false, blockers: [taxUnavailable, deliveryUnavailable, shippingRequired] }));
  assert.equal(checkout.state.get().step, "cart");
  checkout.cart.quote_result.set(quoteRecord({ ready: false, blockers: [deliveryUnavailable] }));
  assert.equal(checkout.state.get().step, "details");
  checkout.cart.quote_result.set(quoteRecord({ ready: false, blockers: [shippingRequired, deliveryUnavailable] }));
  assert.equal(checkout.state.get().step, "details");
  checkout.cart.quote_result.set(quoteRecord({ ready: false, blockers: [shippingRequired] }));
  assert.equal(checkout.state.get().step, "shipping");
});

test("a company buyer without a tax ID the place's TaxCore receipts take shows on the details step, behind a line the cart step holds", () => {
  const company = { type: "company", company_id: ids.company, purchase_order: { type: "none" } };
  const arky = initialize(storefrontIdentity, { ...idFactories, apiUrl, locale: "en", market: "hrv", sessionStorage: visitorStorage() });
  const checkout = arky.commerce.checkoutFlow({ buyer: company, package_id: ids.package });
  checkout.cart.cart.set(cartRecord({ buyer: company, line_items: [line] }));
  checkout.setContact({ contact_email: ana });
  const taxIdRequired = { type: "fiscal_buyer_tax_id_required" };
  const shippingRequired = { type: "shipping_required", delivery_group_id: ids.otherCart };
  const taxUnavailable = { type: "tax_unavailable", line_item_id: ids.line, code: "TAX.FIXED_ABOVE_PRICE" };
  checkout.cart.quote_result.set(quoteRecord({ buyer: company, ready: false, blockers: [taxIdRequired] }));
  assert.equal(checkout.state.get().step, "details");
  checkout.cart.quote_result.set(quoteRecord({ buyer: company, ready: false, blockers: [shippingRequired, taxIdRequired] }));
  assert.equal(checkout.state.get().step, "details");
  checkout.cart.quote_result.set(quoteRecord({ buyer: company, ready: false, blockers: [taxUnavailable, taxIdRequired] }));
  assert.equal(checkout.state.get().step, "cart");
  checkout.cart.quote_result.set(quoteRecord({ buyer: company, ready: false, blockers: [shippingRequired] }));
  assert.equal(checkout.state.get().step, "shipping");
});

test("a card payment whose outcome is unknown ends the flow as placed and unconfirmed instead of waiting forever", async (context) => {
  browser(context);
  server(context, () => placedAcceptance({ payment_id: ids.payment }), "unknown");
  const { checkout } = await readyCheckout();
  const state = await checkout.place();
  assert.equal(state.step, "placed");
  assert.equal(state.outcome, "unconfirmed");
});

test("the flow keeps its checkout in its own cart scope, so the client's shared slot stays free", async (context) => {
  const storage = new MemoryStorage();
  installGlobal(context, "window", globalThis);
  installGlobal(context, "localStorage", storage);
  installGlobal(context, "navigator", { locks: new ExclusiveLockManager() });
  let lose = true;
  server(context, () => {
    if (lose) {
      lose = false;
      throw new TypeError("Lost response");
    }
    return placedAcceptance({ payment_id: ids.payment });
  });
  const { arky, checkout } = await readyCheckout();
  await assert.rejects(checkout.place(), (error) => error instanceof CheckoutFlowError && error.code === "interrupted");
  const shared = `arky:cart-checkout:v6:${encodeURIComponent(`client:${apiUrl}:${storefrontIdentity.tenantId}:${ids.user}`)}`;
  assert.equal(storage.getItem(shared), null);
  assert.ok(storage.getItem(`${shared}:${encodeURIComponent(`identity|${ids.package}|${ids.market}`)}`));
  assert.equal(await arky.client.commerce.cart.pendingCheckout({ tenant_id: storefrontIdentity.tenantId }), null);
  assert.equal((await arky.client.commerce.cart.pendingCheckout({ tenant_id: storefrontIdentity.tenantId, market_id: ids.market, scope: { buyer: user, package_id: ids.package } })).order_id, ids.order);
  assert.equal((await checkout.recover()).step, "placed");
});

function storageWithContact(contact) {
  return new SessionStorage(
    JSON.stringify({
      version: 9,
      session: {
        type: "signed_in",
        token: authToken(ids.user, ids.session),
        signed_in_with: { type: "email", email: contact.email },
        identity: signedInUser(ids.user, contact.email, { channels: [emailChannel(contact.email, contact.language)] }),
      },
    }),
  );
}

function contactCheckout(sessionStorage, locale) {
  const arky = initialize(storefrontIdentity, {
    ...idFactories,
    createId: idSequence(factoryId(1), ids.order),
    createOrderToken: () => `arky_ot_${"C".repeat(42)}A`,
    apiUrl,
    locale,
    market: "hrv",
    sessionStorage,
  });
  return arky.commerce.checkoutFlow({ buyer: user, package_id: ids.package });
}

test("opening the checkout names no contact: a billing email and a signed-in contact stay out until the page sets one", async (context) => {
  browser(context);
  const billed = cartRecord({ line_items: [line], billing_address: { ...address, email: " billing@example.test " } });
  const calls = server(context, () => placedAcceptance({ payment_id: ids.payment }), "paid", () => payment("paid"), billed);
  const checkout = contactCheckout(storageWithContact({ email: "user@example.test", language: "en" }), "hr");
  await checkout.cart.create({ id: ids.cart });
  checkout.cart.reset();
  let state = await checkout.open();
  assert.equal(state.contact_email, null);
  assert.deepEqual(state.contact_name, { type: "none" });
  assert.equal(state.step, "details");
  state = await checkout.shipTo({ destination: { type: "delivery", address } });
  state = await checkout.selectShipping({ delivery_group_id: factoryId(1), shipping_method_id: offer.shipping_method_id, rate_id: offer.rate_id });
  assert.equal(state.quote.ready, true);
  assert.equal(state.contact_email, null);
  assert.equal(state.step, "details");
  await assert.rejects(checkout.place(), (error) => error instanceof CheckoutFlowError && error.code === "not_ready");
  assert.equal(calls.some((call) => call.path === "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/accept"), false);
  checkout.setContact({ contact_email: ana });
  assert.equal(checkout.state.get().step, "payment");
  state = await checkout.open();
  assert.deepEqual(state.contact_email, ana);
  assert.equal(state.step, "payment");
  state = await checkout.place();
  assert.equal(state.step, "placed");
  const quotes = calls.filter((call) => call.path.endsWith("/quote"));
  assert.equal(quotes.length, 5);
  assert.ok(quotes.slice(0, 4).every((call) => !Object.hasOwn(call.body, "contact_email")));
  assert.deepEqual(quotes[4].query, { sales_channel_id: ids.channel, market_id: ids.market, language: "hr" });
  assert.deepEqual(quotes[4].body, { contact_email: "ana@example.test" });
  const accept = calls.find((call) => call.path === "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/accept");
  assert.deepEqual(accept.body.contact_email, ana);
});

test("a signed-in checkout whose saved language the tenant dropped sends the page language the page sets", async (context) => {
  browser(context);
  const calls = server(context, () => placedAcceptance({ payment_id: ids.payment }));
  const checkout = contactCheckout(storageWithContact({ email: "user@example.test", language: "fr" }), "en");
  await checkout.cart.create({ id: ids.cart });
  checkout.cart.reset();
  let state = await checkout.open();
  assert.equal(state.contact_email, null);
  assert.equal(state.step, "details");
  const pageContact = { email: "user@example.test", language: "en" };
  checkout.setContact({ contact_email: pageContact });
  state = await checkout.shipTo({ destination: { type: "delivery", address } });
  state = await checkout.selectShipping({ delivery_group_id: factoryId(1), shipping_method_id: offer.shipping_method_id, rate_id: offer.rate_id });
  assert.equal(state.step, "payment");
  state = await checkout.place();
  assert.equal(state.step, "placed");
  const accept = calls.find((call) => call.path === "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/accept");
  assert.deepEqual(accept.body.contact_email, pageContact);
  assert.deepEqual(state.contact_email, pageContact);
});

test("a contact name stays complete and can be cleared as a whole", async (context) => {
  browser(context);
  const calls = server(context, () => placedAcceptance({ payment_id: ids.payment }));
  const { checkout } = await readyCheckout();
  const name = { type: "name", first_name: "Ana", last_name: "Horvat" };
  checkout.setContact({ contact_email: ana, contact_name: name });
  assert.deepEqual(checkout.state.get().contact_name, name);
  assert.throws(() => checkout.setContact({ contact_email: ana, contact_name: { type: "name", first_name: "Ana" } }), /both first and last/);
  assert.throws(() => checkout.setContact({ contact_email: ana, contact_name: null }), /both first and last/);
  assert.deepEqual(checkout.state.get().contact_name, name);
  checkout.setContact({ contact_email: ana, contact_name: { type: "none" } });
  const state = await checkout.place();
  assert.equal(state.step, "placed");
  assert.deepEqual(state.contact_name, { type: "none" });
  const accept = calls.find((call) => call.path === "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/accept");
  assert.deepEqual(accept.body.contact_name, { type: "none" });
  assert.deepEqual(accept.body.contact_email, ana);
  for (const quote of calls.filter((call) => call.path.endsWith("/quote"))) assert.equal("contact_name" in quote.body, false);
});

test("both contact names the page sets are sent with the acceptance", async (context) => {
  browser(context);
  const calls = server(context, () => placedAcceptance({ payment_id: ids.payment }));
  const { checkout } = await readyCheckout();
  checkout.setContact({ contact_email: ana, contact_name: { type: "name", first_name: "Ana", last_name: "Horvat" } });
  const state = await checkout.place();
  assert.equal(state.step, "placed");
  assert.deepEqual(state.contact_name, { type: "name", first_name: "Ana", last_name: "Horvat" });
  const accept = calls.find((call) => call.path === "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/accept");
  assert.deepEqual(accept.body.contact_name, { type: "name", first_name: "Ana", last_name: "Horvat" });
});

const freeTotals = { subtotal: 0, delivery: 0, discount: 0, tax: 0, total: 0 };

test("a zero total placed with a card to save sends the payment option, and placed keeps the card setup to mount", async (context) => {
  browser(context);
  const methodId = "4e1b7c93-2a58-4d06-9f3e-7b0c5d2a8e16";
  const setup = {
    method: {
      id: methodId,
      tenant_id: ids.tenant,
      party: { type: "identity", identity_id: ids.user },
      payment_option_id: ids.paymentOption,
      consent: { accepted_at: 1, language: "en", terms: "Save my card for renewals" },
      type: { type: "stripe", setup: { type: "dedicated" }, status: { type: "requested" } },
      created_at: 1,
      updated_at: 1,
    },
    client_secret: "seti_secret_exact",
    publishable_key: "pk_test_setup",
    runs_on: { type: "provider" },
  };
  const calls = server(context, () => placedAcceptance({ payment_method_id: methodId, payment_method_setup: setup }));
  const { checkout } = await readyCheckout();
  checkout.cart.quote_result.set({ ...checkout.cart.quote_result.get(), totals: freeTotals });
  const terms = "Save my card for renewals";
  const state = await checkout.place({ return_url: (orderId) => `https://shop.example.test/order/${orderId}`, save_payment_method: true, payment_method_terms: terms });
  assert.equal(state.step, "placed");
  const accept = calls.find((call) => call.path === "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/accept");
  assert.deepEqual(accept.body.payment, {
    type: "payment_option",
    payment_option_id: ids.paymentOption,
    return_url: `https://shop.example.test/order/${ids.order}`,
    save_payment_method: { type: "save", terms },
  });
  assert.deepEqual(state.placed, {
    order_id: ids.order,
    number: "1001",
    payment_id: null,
    payment_action: { type: "none" },
    payment_method_id: methodId,
    payment_method_setup: setup,
  });
});

test("an order opened from its link is placed with no card setup to mount", async (context) => {
  browser(context);
  const token = `arky_ot_${"L".repeat(42)}A`;
  const calls = recordFetch(context, (call) => {
    if (call.path === `/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/orders/${ids.order}`) return placedOrder();
    if (call.path === `/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/orders/${ids.order}/payments`) return [];
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  });
  const arky = initialize(storefrontIdentity, { ...idFactories, apiUrl, locale: "en", market: "hrv", sessionStorage: visitorStorage() });
  const checkout = arky.commerce.checkoutFlow({ buyer: user, package_id: ids.package });
  const { state, url } = await checkout.openOrder({ order_id: ids.order, url: `https://shop.example.test/order/${ids.order}#order_token=${token}` });
  assert.equal(url, `https://shop.example.test/order/${ids.order}`);
  assert.equal(state.step, "placed");
  assert.deepEqual(state.placed, { order_id: ids.order, number: "1001", payment_id: null, payment_action: { type: "none" }, payment_method_id: null, payment_method_setup: null });
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.headers.get("x-arky-order-token")]), [
    ["GET", `/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/orders/${ids.order}`, token],
    ["GET", `/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/orders/${ids.order}/payments`, token],
  ]);
});

test("a zero total placed without a card to save is free", async (context) => {
  browser(context);
  const calls = server(context, () => placedAcceptance());
  const { checkout } = await readyCheckout();
  checkout.cart.quote_result.set({ ...checkout.cart.quote_result.get(), totals: freeTotals });
  const state = await checkout.place({ return_url: "https://shop.example.test/return", payment_method_terms: "Ignored without a saved card" });
  assert.equal(state.step, "placed");
  const accept = calls.find((call) => call.path === "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/accept");
  assert.deepEqual(accept.body.payment, { type: "free" });
  assert.equal(state.placed.payment_method_id, null);
  assert.equal(state.placed.payment_method_setup, null);
});

test("a line its place of sale can't supply or whose document Arky can't issue shows on the cart step, and such a delivery on the details step", () => {
  const arky = initialize(storefrontIdentity, { ...idFactories, apiUrl, locale: "en", market: "hrv", sessionStorage: visitorStorage() });
  const checkout = arky.commerce.checkoutFlow({ buyer: user, package_id: ids.package });
  checkout.cart.cart.set(cartRecord({ line_items: [line] }));
  checkout.setContact({ contact_email: ana });
  const shippingRequired = { type: "shipping_required", delivery_group_id: ids.otherCart };
  for (const blocker of [
    { type: "document_unavailable", line_item_id: ids.line, code: "DOCUMENT.NO_ITEM" },
    { type: "package_document_unavailable", line_item_id: ids.line, package_item_id: ids.packageItem, code: "DOCUMENT.RENTAL_UNSUPPORTED" },
    { type: "place_of_sale_jurisdiction", line_item_id: ids.line },
  ]) {
    checkout.cart.quote_result.set(quoteRecord({ ready: false, blockers: [shippingRequired, blocker] }));
    assert.equal(checkout.state.get().step, "cart", blocker.type);
  }
  for (const blocker of [
    { type: "delivery_document_unavailable", delivery_group_id: ids.otherCart, code: "DOCUMENT.ITEM_CODE_INVALID" },
    { type: "delivery_place_of_sale_jurisdiction", delivery_group_id: ids.otherCart },
  ]) {
    checkout.cart.quote_result.set(quoteRecord({ ready: false, blockers: [shippingRequired, blocker] }));
    assert.equal(checkout.state.get().step, "details", blocker.type);
  }
  checkout.cart.quote_result.set(quoteRecord({ ready: false, blockers: [shippingRequired] }));
  assert.equal(checkout.state.get().step, "shipping");
});

test("a fiscal branch shop names its place of sale on the new cart, and a missing one holds the details step until setPlaceOfSale", async (context) => {
  browser(context);
  const branch = "3c5e7a9b-1d2f-4a6c-8e0b-2d4f6a8c0e1f";
  const branchSale = { type: "tenant_location", tenant_location_id: branch };
  const carts = new Map();
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19") return { name: "Shop", timezone: "Europe/Sarajevo", languages: ["en"], payment_options: [] };
    if (call.method === "POST" && call.path === "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts") {
      const created = cartRecord({ id: call.body.id, package_id: call.body.package_id, line_items: [line], place_of_sale: call.body.place_of_sale ?? { type: "none" } });
      carts.set(created.id, created);
      return { type: "created", cart: created, recovery_token: "token" };
    }
    const id = call.path.split("/")[6];
    const current = carts.get(id);
    if (call.method === "GET" && call.path === `/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${id}`) return current;
    if (call.method === "PUT" && call.path === `/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${id}`) {
      const saved = { ...current, updated_at: current.updated_at + 1, place_of_sale: call.body.place_of_sale ?? current.place_of_sale };
      carts.set(id, saved);
      return saved;
    }
    if (call.path === `/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${id}/quote`) {
      return current.place_of_sale.type === "none"
        ? quoteRecord({ cart_id: id, ready: false, lines: [quoteLine], blockers: [{ type: "place_of_sale_required" }] })
        : quoteRecord({ cart_id: id, ready: true, lines: [quoteLine], blockers: [] });
    }
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  });
  const arky = initialize(storefrontIdentity, { ...idFactories, apiUrl, locale: "en", market: "hrv", sessionStorage: visitorStorage() });
  const checkout = arky.commerce.checkoutFlow({ buyer: user, package_id: ids.package });
  await checkout.cart.create({ id: ids.cart });
  checkout.setContact({ contact_email: ana });
  let state = await checkout.open();
  assert.deepEqual(state.quote.blockers, [{ type: "place_of_sale_required" }]);
  assert.equal(state.step, "details", "a missing place of sale is the page's details step, not shipping");
  state = await checkout.setPlaceOfSale({ place_of_sale: branchSale });
  assert.equal(state.step, "payment");
  assert.deepEqual(state.cart.place_of_sale, branchSale);
  const branchCart = arky.commerce.cart({ buyer: user, package_id: ids.otherPackage });
  await branchCart.create({ id: ids.otherCart, place_of_sale: branchSale });
  await branchCart.setPlaceOfSale({ place_of_sale: { type: "none" } });
  const creates = calls.filter((call) => call.method === "POST" && call.path === "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts");
  assert.equal("place_of_sale" in creates[0].body, false);
  assert.deepEqual(creates[1].body.place_of_sale, branchSale);
  const updates = calls.filter((call) => call.method === "PUT");
  assert.deepEqual(updates.map((call) => [call.path, call.body]), [
    [`/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}`, { expected_updated_at: 1_700_000_000_001, market_id: ids.market, place_of_sale: branchSale }],
    [`/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.otherCart}`, { expected_updated_at: 1_700_000_000_001, market_id: ids.market, place_of_sale: { type: "none" } }],
  ]);
});

test("a quote that saves the buyer's card places with the card saved under the wording the page passes, and refuses to place without it", async (context) => {
  browser(context);
  const calls = server(context, () => placedAcceptance({ payment_id: ids.payment }));
  const { checkout } = await readyCheckout();
  const quoted = checkout.cart.quote_result.get();
  checkout.cart.quote_result.set({ ...quoted, lines: [...quoted.lines, { type: "package", line_item_id: ids.otherLine, saves_card: true }] });
  await assert.rejects(checkout.place(), (error) => error instanceof CheckoutFlowError && error.code === "not_ready");
  await assert.rejects(checkout.place({ save_payment_method: false, payment_method_terms: "Save my card" }), (error) => error instanceof CheckoutFlowError && error.code === "not_ready");
  await assert.rejects(checkout.place({ payment_method_terms: "   " }), (error) => error instanceof CheckoutFlowError && error.code === "not_ready");
  assert.equal(calls.filter((call) => call.path === "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/accept").length, 0);
  const terms = "Save my card for the monthly plan";
  const state = await checkout.place({ payment_method_terms: terms });
  assert.equal(state.step, "placed");
  const accept = calls.find((call) => call.path === "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/accept");
  assert.deepEqual(accept.body.payment.save_payment_method, { type: "save", terms });
});

test("a placed checkout opens again on the cart, and reset leaves paying while keeping the contact", async (context) => {
  browser(context);
  server(context, () => placedAcceptance({ payment_id: ids.payment }));
  const { checkout } = await readyCheckout();
  let state = await checkout.place();
  assert.equal(state.step, "placed");
  state = await checkout.open();
  assert.equal(state.placed, null, "a finished order doesn't come back at the next checkout");
  assert.equal(state.step, "cart");
  context.mock.restoreAll();
  server(context, () => placedAcceptance({ payment_id: ids.payment }), "open");
  const paying = await readyCheckout();
  state = await paying.checkout.place();
  assert.equal(state.step, "paying");
  state = await paying.checkout.open();
  assert.equal(state.step, "paying", "an order still waiting for its payment stays until the page resets the flow");
  state = paying.checkout.reset();
  assert.equal(state.placed, null);
  assert.equal(state.payment, null);
  assert.equal(state.pending, null);
  assert.equal(state.step, "cart");
  assert.deepEqual(state.contact_email, ana);
});

test("every quote blocker has its step, and a blocker this SDK doesn't know yet holds the cart step", () => {
  const arky = initialize(storefrontIdentity, { ...idFactories, apiUrl, locale: "en", market: "hrv", sessionStorage: visitorStorage() });
  const checkout = arky.commerce.checkoutFlow({ buyer: user, package_id: ids.package });
  checkout.cart.cart.set(cartRecord({ line_items: [line] }));
  checkout.setContact({ contact_email: ana });
  const shippingRequired = { type: "shipping_required", delivery_group_id: ids.otherCart };
  for (const [blocker, step] of [
    [{ type: "documents_unavailable", code: "DOCUMENT.SELLER_MISSING" }, "cart"],
    [{ type: "payment_unavailable", code: "PAYMENT.NONE" }, "cart"],
    [{ type: "booking_session", line_item_id: ids.line, code: "BOOKING.SESSION_USED" }, "cart"],
    [{ type: "a_blocker_added_later", line_item_id: ids.line }, "cart"],
    [{ type: "place_of_sale_required" }, "details"],
    [{ type: "place_of_sale_not_active", tenant_location_id: ids.otherCart }, "details"],
    [{ type: "purchase_order_number_required" }, "details"],
    [{ type: "units_without_delivery", line_item: { type: "product", line_item_id: ids.line }, quantity: 1 }, "details"],
  ]) {
    checkout.cart.quote_result.set(quoteRecord({ ready: false, blockers: [shippingRequired, blocker] }));
    assert.equal(checkout.state.get().step, step, blocker.type);
  }
});
