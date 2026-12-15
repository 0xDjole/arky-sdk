import assert from "node:assert/strict";
import test from "node:test";
import { readdir, readFile } from "node:fs/promises";

import { createAdmin } from "../dist/admin.js";
import { initialize as initializeFromRoot } from "../dist/index.js";
import { createClient, initialize } from "../dist/client.js";
import {
  apiUrl,
  cartRecord,
  errorResponse,
  fixedIdFactories,
  idFactories,
  ids,
  placedAcceptance,
  placedOrder,
  storefrontIdentity,
  quoteRecord,
  recordFetch,
  visitorStorage,
  visitorToken,
} from "./helpers/arky-fixtures.mjs";

const clientBase = `/v1/client/tenants/${ids.tenant}`;

const productLine = {
  type: "product",
  id: ids.line,
  variant_id: ids.variant,
  quantity: 1,
  record_id: null,
  price: { price_id: ids.price },
};

const scope = { buyer: { type: "identity" } };

function checkoutCart() {
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, market: "ita", locale: "it", sessionStorage: visitorStorage() });
  const cart = store.commerce.cart(scope);
  cart.cart.set(cartRecord({ line_items: [productLine] }));
  cart.quote_result.set(quoteRecord());
  return cart;
}

function cardPayment() {
  return { type: "payment_option", payment_option_id: ids.paymentOption, return_url: "https://shop.example.test/checkout/complete", save_payment_method: { type: "dont_save" } };
}

test("initialize is the root API and exposes the module facade without tenant switching", () => {
  const rootStore = initializeFromRoot(storefrontIdentity, { ...idFactories, locale: "it" });
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, locale: "it", market: "ita" });
  for (const facade of [rootStore, store]) {
    const cart = facade.commerce.cart(scope);
    assert.equal(typeof facade.content.record.get, "function");
    assert.equal(typeof facade.content.record.find, "function");
    assert.equal(typeof facade.media.find, "function");
    assert.equal(typeof facade.content.record.getByKey, "function");
    assert.equal(typeof facade.content.record.create, "function");
    assert.equal(typeof facade.content.record.fileLink, "function");
    assert.equal(facade.content.record.getBySlug, undefined);
    assert.equal(facade.content.record.fileLinks, undefined);
    assert.equal(facade.userEntries, undefined);
    assert.equal(facade.sharedEntries, undefined);
    assert.equal("forms" in facade, false);
    assert.equal(typeof facade.actions.track, "function");
    assert.equal("category" in facade, false);
    assert.equal(typeof facade.commerce.cart, "function");
    assert.equal(typeof cart.load, "function");
    assert.equal(typeof cart.addSubscription, "function");
    assert.equal(typeof facade.commerce.order.resumePayment, "function");
    assert.equal(typeof facade.commerce.accessOffering.get, "function");
    assert.equal(typeof facade.commerce.catalog.getAccess, "function");
    assert.equal(typeof facade.commerce.catalog.findItems, "function");
    assert.equal(typeof facade.commerce.bookingOffering.get, "function");
    assert.equal(typeof facade.commerce.subscription.find, "function");
    assert.equal(typeof facade.commerce.minimumProgress.get, "function");
    for (const call of ["openAnonymous", "ensureSession", "requestCode", "verify", "enterPin", "requestChannelCode", "verifyChannel", "removeChannel", "refresh", "logout", "getMe", "updateMe", "exportMe", "resubscribe", "unsubscribe"]) {
      assert.equal(typeof facade.identity[call], "function", call);
    }
    for (const call of ["createIdentity", "find", "get", "invite", "findInvites", "acceptInvite", "resendInvite", "setStatus", "delete"]) {
      assert.equal(typeof facade.delegates[call], "function", call);
    }
    assert.equal(typeof facade.setActAs, "function");
    for (const removed of ["identify", "useTenantKey", "guardian", "updateChannel", "addContact", "verifyContact", "removeLogin"]) assert.equal(removed in facade.identity, false, removed);
    assert.equal(typeof facade.setContext, "function");
    assert.equal(typeof facade.commerce.checkoutFlow, "function");
    assert.equal(typeof facade.commerce.bookingCalendar, "function");
    assert.equal(typeof facade.content.load, "function");
    assert.equal(typeof facade.newsletter.join, "function");
    assert.equal(typeof facade.newsletter.requestCode, "function");
    for (const removed of [
      "getTenantId", "forTenant", "marketForLocale", "audiences", "packages", "package_members", "cms", "crm",
      "subscription_plans", "subscription_offerings", "setSalesChannel", "getSalesChannel", "sales_channel_key", "withContext",
      "setMarket", "setLocale", "utils", "ensureSession",
    ]) {
      assert.equal(removed in facade, false, removed);
    }
    for (const removed of ["subscriptionPlan", "subscriptionOffering", "carts", "state"]) assert.equal(removed in facade.commerce, false, removed);
    for (const owner of ["product", "bookingService"]) {
      assert.equal("find" in facade.commerce[owner], false, `${owner}.find`);
    }
    assert.equal(typeof facade.commerce.productVariant.find, "function");
    assert.equal(typeof facade.commerce.productVariant.findByIds, "function");
    assert.equal(typeof facade.commerce.productVariant.getById, "function");
    assert.equal(typeof facade.commerce.bookingService.findByIds, "function");
    assert.equal(typeof facade.commerce.bookingOffering.find, "function");
    assert.equal(typeof facade.commerce.bookingResource.find, "function");
    for (const removed of ["addSubscriptionPlan", "subscription_plan_items", "payment", "paymentAction", "clearLocal"]) assert.equal(removed in cart, false, removed);
    assert.equal(facade.commerce.cart(scope), cart);
    assert.equal(facade.commerce.checkoutFlow(scope).cart, cart);
    assert.equal(facade.commerce.bookingCalendar(scope).scope, cart.scope);
    assert.equal("category" in facade.content, false);
    assert.equal("state" in facade.content, false);
    assert.equal("digital" in facade.commerce, false);
    assert.equal(facade.session.get(), null);
    assert.equal(facade.isAuthenticated, false);
  }
  assert.equal(store.getLocale(), "it");
  assert.equal(store.getMarket(), "ita");
});

test("client reference batches use their typed endpoints with the ids JSON-encoded", async (context) => {
  const calls = recordFetch(context, (call) => (call.path.endsWith("/media") ? [] : { items: [], cursor: null }));
  const client = createClient({ ...fixedIdFactories, apiUrl });
  assert.deepEqual(await client.media.find({ tenant_id: ids.tenant, ids: ["media-1", "media-2"] }), []);
  await client.content.record.find({ tenant_id: ids.tenant, ids: ["record-1"] });
  assert.deepEqual(calls.map((call) => [call.method, call.path, JSON.parse(call.query.ids)]), [
    ["GET", `${clientBase}/media`, ["media-1", "media-2"]],
    ["GET", `${clientBase}/records`, ["record-1"]],
  ]);
});

test("market and locale stay independent, a market change clears the cart view, and the client identity fixes the channel", () => {
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, locale: "it", market: "ita" });
  store.setContext({ locale: "en" });
  assert.equal(store.getLocale(), "en");
  assert.equal(store.getMarket(), "ita");
  const cart = store.commerce.cart(scope);
  cart.cart.set(cartRecord({ line_items: [productLine] }));
  store.setContext({ market: "ita", locale: "bs" });
  assert.equal(store.getLocale(), "bs");
  assert.equal(cart.cart.get().id, ids.cart);
  store.setContext({ market: "bih" });
  assert.equal(store.getMarket(), "bih");
  assert.equal(cart.cart.get(), null);
  for (const removed of ["setSalesChannel", "getSalesChannel"]) assert.equal(removed in store, false, removed);
});

test("checkout from the tenant sends the reviewed cart through client routes with visitor authorization and no routing headers", async (context) => {
  const calls = recordFetch(context, (call) => call.path === `${clientBase}/carts/accept` ? placedAcceptance() : placedOrder());
  const cart = checkoutCart();
  await assert.rejects(cart.checkout({ order_id: "order-1", order_token: "arky_ot_" + "A".repeat(43), contact_email: null, payment: cardPayment() }), /needs the app's order id/);
  await assert.rejects(cart.checkout({ order_id: ids.order, contact_email: null, payment: cardPayment() }), /both its order_id and order_token/);
  assert.equal(calls.length, 0);
  const contact = { email: "buyer@example.test", language: "it" };
  await assert.rejects(cart.checkout({ order_id: ids.order, order_token: "arky_ot_" + "A".repeat(43), contact_email: "buyer@example.test", payment: cardPayment() }), /contact email and language/);
  assert.equal(calls.length, 0);
  const answer = await cart.checkout({ order_id: ids.order, order_token: "arky_ot_" + "A".repeat(43), contact_email: contact, payment: cardPayment() });
  assert.deepEqual(answer, placedAcceptance());
  assert.deepEqual(calls.map((call) => [call.method, call.path]), [
    ["POST", `${clientBase}/carts/accept`],
    ["GET", `${clientBase}/orders/${ids.order}`],
  ]);
  assert.deepEqual(calls[0].body, {
    order_id: ids.order,
    order_token: "arky_ot_" + "A".repeat(43),
    cart_id: ids.cart,
    expected_updated_at: cartRecord().updated_at,
    presentation_digest: quoteRecord().presentation_digest,
    contact_email: contact,
    payment: cardPayment(),
  });
  assert.equal(calls[1].body, null);
  for (const call of calls) {
    assert.equal(call.headers.get("authorization"), `Bearer ${visitorToken}`);
    assert.equal(call.headers.get("x-arky-tenant-id"), null);
    assert.equal(call.headers.get("x-arky-sales-channel-id"), null);
    assert.equal(call.headers.get("x-arky-locale"), null);
    assert.equal(call.headers.get("x-arky-market"), null);
    assert.equal(call.href.includes("tenant_id"), false);
  }
  assert.equal(cart.cart.get(), null);
  assert.equal("last_order" in cart, false, "the placed order is the checkout's answer, or the checkout flow's placed state");
  assert.equal(answer.order_id, ids.order);
  assert.equal(answer.number, "1001");
});

test("checkout from the tenant sends the contact names only when the page gives them", async (context) => {
  const calls = recordFetch(context, (call) => call.path === `${clientBase}/carts/accept` ? placedAcceptance({ order_id: call.body.order_id }) : placedOrder({ id: call.path.split("/").at(-1) }));
  const contact = { email: "buyer@example.test", language: "it" };
  const named = checkoutCart();
  await named.checkout({ order_id: ids.order, order_token: "arky_ot_" + "A".repeat(43), contact_email: contact, contact_name: { type: "name", first_name: "Ana", last_name: "Horvat" }, payment: cardPayment() });
  const unnamed = checkoutCart();
  await unnamed.checkout({ order_id: ids.otherOrder, order_token: "arky_ot_" + "C".repeat(42) + "A", contact_email: contact, payment: cardPayment() });
  const accepts = calls.filter((call) => call.path === `${clientBase}/carts/accept`);
  assert.equal(accepts.length, 2);
  assert.deepEqual(accepts[0].body.contact_name, { type: "name", first_name: "Ana", last_name: "Horvat" });
  assert.equal("contact_name" in accepts[1].body, false);
  assert.deepEqual(accepts[1].body.contact_email, contact);
});

test("a free checkout needs no payment option and still clears the stale cart state", async (context) => {
  recordFetch(context, (call) => call.path === `${clientBase}/carts/accept` ? placedAcceptance({ number: "1000" }) : placedOrder({ number: "1000" }));
  const cart = checkoutCart();
  cart.quote_result.set(quoteRecord({ totals: { subtotal: 0, delivery: 0, discount: 0, tax: 0, total: 0 } }));
  const answer = await cart.checkout({ order_id: ids.order, order_token: "arky_ot_" + "A".repeat(43), contact_email: null, payment: { type: "free" } });
  assert.equal(answer.type, "placed");
  assert.equal(cart.cart.get(), null);
  assert.deepEqual(cart.product_items.get(), []);
  assert.equal(answer.number, "1000");
  assert.equal(cart.quote_result.get(), null);
});

test("checkout refuses before posting without a reviewed, ready quote for this cart", async (context) => {
  const calls = recordFetch(context, () => placedAcceptance());
  const cart = checkoutCart();
  const input = { order_id: ids.order, order_token: "arky_ot_" + "A".repeat(43), contact_email: null, payment: cardPayment() };
  cart.quote_result.set(null);
  await assert.rejects(cart.checkout(input), /Quote the cart before checkout/);
  cart.quote_result.set(quoteRecord({ cart_id: ids.otherCart }));
  await assert.rejects(cart.checkout(input), /Quote the cart before checkout/);
  cart.quote_result.set(quoteRecord({ ready: false, blockers: [{ type: "billing_address_required" }] }));
  await assert.rejects(cart.checkout(input), /The quote isn't ready/);
  assert.equal(calls.length, 0);
  assert.equal(cart.status.get().processing_checkout, false);
});

test("outside a browser a lost checkout keeps no recovery state, and the retry sends the same app-picked order id", async (context) => {
  let accepts = 0;
  const calls = recordFetch(context, (call) => {
    if (call.path !== `${clientBase}/carts/accept`) return placedOrder();
    accepts += 1;
    if (accepts === 1) throw new TypeError("response connection was lost");
    return placedAcceptance();
  });
  const cart = checkoutCart();
  const input = { order_id: ids.order, order_token: "arky_ot_" + "A".repeat(43), contact_email: null, payment: cardPayment() };
  await assert.rejects(cart.checkout(input), /connection was lost/);
  assert.equal(await cart.pendingCheckout(), null);
  assert.deepEqual(await cart.checkout(input), placedAcceptance());
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body?.order_id ?? null]), [
    ["POST", `${clientBase}/carts/accept`, ids.order],
    ["POST", `${clientBase}/carts/accept`, ids.order],
    ["GET", `${clientBase}/orders/${ids.order}`, null],
  ]);
});

test("a refused checkout is propagated once and leaves the cart in place", async (context) => {
  const calls = recordFetch(context, () => errorResponse(422, "CART.NOT_READY", "Pick shipping first"));
  const cart = checkoutCart();
  await assert.rejects(cart.checkout({ order_id: ids.order, order_token: "arky_ot_" + "A".repeat(43), contact_email: null, payment: cardPayment() }), (error) => error.statusCode === 422 && error.code === "CART.NOT_READY");
  assert.equal(calls.length, 1);
  assert.equal(cart.cart.get().id, ids.cart);
  assert.deepEqual(cart.status.get().error, { code: "CART.NOT_READY", message: "Pick shipping first" });
});

test("a card checkout hands back the embedded Stripe action without navigating", async (context) => {
  const action = { type: "stripe_embedded_checkout", publishable_key: "pk_test_order", client_secret: "cs_order_secret_exact", expires_at: 1_800_000_000_000, runs_on: { type: "provider" } };
  recordFetch(context, (call) => call.path === `${clientBase}/carts/accept` ? placedAcceptance({ payment_id: ids.payment, payment_action: action }) : placedOrder());
  const cart = checkoutCart();
  const answer = await cart.checkout({ order_id: ids.order, order_token: "arky_ot_" + "A".repeat(43), contact_email: null, payment: cardPayment() });
  assert.deepEqual(answer.payment_action, action);
  assert.equal("account_id" in answer.payment_action, false);
  assert.equal(answer.payment_id, ids.payment);
});

test("payment resume asks the placed order for its payment action, and payments are read exactly", async (context) => {
  const calls = recordFetch(context, (call) => call.path.endsWith("/payment-action") ? { type: "none" } : call.path.endsWith("/payments") ? [] : { id: ids.payment });
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  assert.deepEqual(await store.commerce.order.resumePayment({ order_id: ids.order }), { type: "none" });
  await store.commerce.order.getPayment({ order_id: ids.order, payment_id: ids.payment });
  assert.deepEqual(await store.commerce.order.findPayments({ order_id: ids.order }), []);
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body]), [
    ["POST", `${clientBase}/orders/${ids.order}/payment-action`, null],
    ["GET", `${clientBase}/orders/${ids.order}/payments/${ids.payment}`, null],
    ["GET", `${clientBase}/orders/${ids.order}/payments`, null],
  ]);
  assert.ok(calls.every((call) => call.headers.get("authorization") === `Bearer ${visitorToken}`));
  assert.equal("checkout" in createClient({ ...fixedIdFactories, apiUrl }).commerce, false);
});

test("payment resume carries the client's own return page, and a saved-card confirmation comes back as its own action", async (context) => {
  const action = { type: "stripe_card_confirmation", publishable_key: "pk_test_saved", client_secret: "pi_saved_secret_x", stripe_payment_method_id: "pm_saved", runs_on: { type: "provider" } };
  const calls = recordFetch(context, () => action);
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  const admin = createAdmin({ apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  assert.deepEqual(await store.commerce.order.resumePayment({ order_id: ids.order, return_url: "https://shop.example.test/orders/paid" }), action);
  assert.deepEqual(await admin.commerce.order.resumePayment({ tenant_id: ids.tenant, order_id: ids.order, return_url: "https://admin.example.test/back" }), action);
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body]), [
    ["POST", `${clientBase}/orders/${ids.order}/payment-action`, { return_url: "https://shop.example.test/orders/paid" }],
    ["POST", `/v1/tenants/${ids.tenant}/orders/${ids.order}/payment-action`, { return_url: "https://admin.example.test/back" }],
  ]);
});

test("a client assigns several experiments in one call and reads each result by its key", async (context) => {
  const answer = {
    items: [
      { key: "hero", result: { type: "assigned", identity_id: ids.picked, experiment_id: ids.picked, experiment_key: "hero", variant_key: "b" } },
      { key: "pricing", result: { type: "inactive" } },
    ],
  };
  const calls = recordFetch(context, () => answer);
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  assert.deepEqual(await store.experiments.useMany({ keys: ["hero", "pricing"] }), answer);
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.query, call.body]), [
    ["POST", `${clientBase}/experiments/use`, {}, { keys: ["hero", "pricing"] }],
  ]);
  assert.equal(calls[0].headers.get("authorization"), `Bearer ${visitorToken}`);
});

test("reporting the same display retries its chosen identity, variant and original ID", async (context) => {
  const shown = { id: ids.order, identity_id: ids.picked, experiment_id: ids.cart, variant_key: "b" };
  const calls = recordFetch(context, () => ({ ...shown, state: { type: "seen" } }));
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  await store.experiments.recordExposure(shown);
  await store.experiments.recordExposure(shown);
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body]), [
    ["POST", `${clientBase}/experiments/exposures`, shown],
    ["POST", `${clientBase}/experiments/exposures`, shown],
  ]);
});

test("client order, payment, return and cart reads are typed as the buyer's copies", async () => {
  const directory = new URL("../dist/", import.meta.url);
  const names = (await readdir(directory)).filter((name) => name.endsWith(".d.ts"));
  const declarations = (await Promise.all(names.map((name) => readFile(new URL(name, directory), "utf8")))).join("\n");
  for (const name of ["ClientOrder", "ClientPayment", "ClientReturn", "ClientCart", "ClientCheckoutAcceptance", "ClientPaymentMethod"]) {
    assert.match(declarations, new RegExp(`interface ${name}\\b|type ${name}\\b`), name);
  }
  assert.match(declarations, /Promise<ClientOrder>/);
  assert.match(declarations, /Promise<ClientReturnDetail>|Promise<ClientReturn>/);
});
