import assert from "node:assert/strict";
import test from "node:test";
import { readdir, readFile } from "node:fs/promises";

import { createArky, initialize } from "../dist/index.js";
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

const spaceBase = `/v1/spaces/${ids.space}`;

const productLine = {
  id: ids.line,
  price_id: ids.price,
  record_ids: [],
  type: { type: "product", product_id: ids.product, variant_id: ids.variant, quantity: 1 },
};

const scope = { buyer: { type: "identity" } };

function checkoutCart() {
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, market: "ita", locale: "it", sessionStorage: visitorStorage() });
  const cart = store.commerce.cart(scope);
  cart.cart.set(cartRecord({ lines: [productLine] }));
  cart.quote_result.set(quoteRecord());
  return cart;
}

function cardPayment() {
  return { type: "payment_option", payment_option_id: ids.paymentOption, return_url: "https://shop.example.test/checkout/complete", save_payment_method: { type: "dont_save" } };
}

test("initialize exposes the unified store facade without space switching or removed discovery methods", () => {
  const rootStore = initialize(storefrontIdentity, { ...idFactories, locale: "it" });
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, locale: "it", market: "ita" });
  for (const facade of [rootStore, store]) {
    const cart = facade.commerce.cart(scope);
    assert.equal("query" in facade, false);
    assert.equal(typeof facade.live.subscribe, "function");
    assert.equal(typeof facade.content.collectionRecord.find, "function");
    assert.equal(typeof facade.content.collectionRecord.get, "function");
    assert.equal(typeof facade.content.collectionRecord.getByKey, "function");
    assert.equal(typeof facade.content.collectionRecord.create, "function");
    assert.equal(typeof facade.content.collectionRecord.fileLink, "function");
    assert.equal(typeof facade.media.get, "function");
    assert.equal("query" in facade.content.collectionRecord, false);
    assert.equal("find" in facade.media, false);
    assert.equal("record" in facade.content, false);
    for (const call of ["update", "findLinked"]) assert.equal(typeof facade.content.collectionRecord[call], "function", call);
    assert.equal(typeof facade.content.loadLinked, "function");
    assert.equal(facade.userEntries, undefined);
    assert.equal(facade.sharedEntries, undefined);
    assert.equal("forms" in facade, false);
    assert.equal(typeof facade.actions.track, "function");
    assert.equal("category" in facade, false);
    assert.equal(typeof facade.commerce.cart, "function");
    assert.equal(typeof cart.load, "function");
    for (const call of ["addLine", "removeLine", "setProductQuantity", "setLineRecords"]) assert.equal(typeof cart[call], "function", call);
    assert.equal(typeof facade.commerce.order.resumePayment, "function");
    assert.equal(typeof facade.commerce.accessOffering.get, "function");
    assert.equal(typeof facade.commerce.catalog.getAccess, "function");
    assert.equal(typeof facade.commerce.catalog.find, "function");
    assert.equal("findItems" in facade.commerce.catalog, false);
    assert.equal(typeof facade.commerce.bookingService.find, "function");
    assert.equal(typeof facade.commerce.bookingResource.find, "function");
    assert.equal(typeof facade.commerce.order.find, "function");
    assert.equal(typeof facade.commerce.subscription.find, "function");
    for (const call of ["find", "findByOrder", "findByRental"]) assert.equal(typeof facade.commerce.return[call], "function", `return.${call}`);
    assert.equal(typeof facade.commerce.rental.find, "function");
    assert.equal(typeof facade.commerce.library.findGrants, "function");
    assert.equal(typeof facade.companies.find, "function");
    assert.equal(typeof facade.companies.location.find, "function");
    assert.equal(typeof facade.companies.identityAccess.find, "function");
    assert.equal(typeof facade.support.inboxConversation.find, "function");
    assert.equal(typeof facade.support.inboxConversation.redeemInvite, "function");
    assert.equal(typeof facade.support.call.startWebrtc, "function");
    assert.equal(typeof facade.space.findChildren, "function");
    assert.equal(typeof facade.space.location.find, "function");
    assert.equal(typeof facade.space.market.find, "function");
    assert.equal(typeof facade.commerce.bookingOffering.get, "function");
    assert.equal(typeof facade.commerce.minimumProgress.get, "function");
    for (const call of ["openAnonymous", "ensureSession", "requestCode", "verify", "enterPin", "refresh", "logout"]) {
      assert.equal(typeof facade.auth[call], "function", call);
    }
    for (const call of ["requestCode", "verify", "remove"]) {
      assert.equal(typeof facade.auth.channel[call], "function", `auth.channel.${call}`);
    }
    for (const call of ["getMe", "updateProfile", "export", "delete", "resubscribe", "unsubscribe"]) {
      assert.equal(typeof facade.me[call], "function", `me.${call}`);
    }
    assert.equal(typeof facade.me.cartConfirmations.find, "function");
    assert.equal(typeof facade.loadCatalogAccess, "function");
    assert.equal(facade.catalog_access.get(), null);
    assert.equal(typeof facade.content.resolveFields, "function");
    assert.equal("identity" in facade, false);
    assert.equal("getProduct" in facade.commerce.catalog, false);
    for (const call of ["createIdentity", "find", "get", "invite", "findInvites", "acceptInvite", "resendInvite", "delete"]) {
      assert.equal(typeof facade.delegates[call], "function", call);
    }
    assert.equal("setStatus" in facade.delegates, false);
    assert.equal(typeof facade.setActAs, "function");
    for (const removed of ["identify", "useSpaceKey", "guardian", "updateChannel", "addContact", "verifyContact", "removeLogin"]) assert.equal(removed in facade.auth, false, removed);
    assert.equal(typeof facade.setContext, "function");
    assert.equal(typeof facade.commerce.checkoutFlow, "function");
    assert.equal(typeof facade.commerce.bookingCalendar, "function");
    assert.equal(typeof facade.content.load, "function");
    assert.equal(typeof facade.newsletter.join, "function");
    assert.equal(typeof facade.newsletter.requestCode, "function");
    for (const removed of [
      "getSpaceId", "forSpace", "marketForLocale", "audiences", "packages", "package_members", "cms", "crm",
      "subscription_plans", "subscription_offerings", "setSalesChannel", "getSalesChannel", "sales_channel_key", "withContext",
      "setMarket", "setLocale", "utils", "ensureSession", "tenant", "broadcast",
    ]) {
      assert.equal(removed in facade, false, removed);
    }
    for (const removed of ["subscriptionPlan", "subscriptionOffering", "carts", "state"]) assert.equal(removed in facade.commerce, false, removed);
    for (const owner of ["product"]) {
      assert.equal("find" in facade.commerce[owner], false, `${owner}.find`);
    }
    assert.equal(typeof facade.commerce.productVariant.find, "function");
    assert.equal(typeof facade.commerce.productVariant.findByIds, "function");
    assert.equal(typeof facade.commerce.productVariant.getById, "function");
    assert.equal(typeof facade.commerce.bookingService.findByIds, "function");
    assert.equal(typeof facade.commerce.bookingOffering.find, "function");
    for (const removed of ["addSubscriptionPlan", "subscription_plan_items", "addProduct", "addBooking", "addSubscription", "removeItem", "product_items", "payment", "paymentAction", "clearLocal"]) assert.equal(removed in cart, false, removed);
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

test("store.commerce.catalog.find forwards straight to /catalog-items/query without injecting parameters and resets stale 409 cursors once", async (context) => {
  const staleError = () => errorResponse(409, "INDEX.STALE_CURSOR", "Cursor stale");
  const page = { items: [{ id: ids.product }], cursor: null };
  let attempt = 0;
  const calls = recordFetch(context, () => {
    attempt += 1;
    if (attempt === 1) return staleError();
    return page;
  });
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, market: "ita", locale: "it", sessionStorage: visitorStorage() });
  const result = await store.commerce.catalog.find({ index: "storefront-eu", types: ["product"], cursor: "stale-token", limit: 12 });
  assert.deepEqual(result, page);
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body]), [
    ["POST", `${spaceBase}/catalog-items/query`, { index: "storefront-eu", types: ["product"], cursor: "stale-token", limit: 12 }],
    ["POST", `${spaceBase}/catalog-items/query`, { index: "storefront-eu", types: ["product"], cursor: null, limit: 12 }],
  ]);
  for (const call of calls) {
    assert.equal("sales_channel_id" in call.body, false);
    assert.equal("market_id" in call.body, false);
    assert.equal("language" in call.body, false);
    assert.equal("tier" in call.body, false);
    assert.equal("context" in call.body, false);
  }
});

test("market and locale stay independent, a market change clears the cart view, and the client identity fixes the channel", () => {
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, locale: "it", market: "ita" });
  store.setContext({ locale: "en" });
  assert.equal(store.getLocale(), "en");
  assert.equal(store.getMarket(), "ita");
  const cart = store.commerce.cart(scope);
  cart.cart.set(cartRecord({ lines: [productLine] }));
  store.setContext({ market: "ita", locale: "bs" });
  assert.equal(store.getLocale(), "bs");
  assert.equal(cart.cart.get().id, ids.cart);
  store.setContext({ market: "bih" });
  assert.equal(store.getMarket(), "bih");
  assert.equal(cart.cart.get(), null);
  for (const removed of ["setSalesChannel", "getSalesChannel"]) assert.equal(removed in store, false, removed);
});

test("checkout from the space sends the reviewed cart through unified /v1/spaces/{space_id} routes with visitor authorization and no routing headers", async (context) => {
  const calls = recordFetch(context, (call) => call.path === `${spaceBase}/carts/accept` ? placedAcceptance() : placedOrder());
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
    ["POST", `${spaceBase}/carts/accept`],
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
  for (const call of calls) {
    assert.equal(call.headers.get("authorization"), `Bearer ${visitorToken}`);
    assert.equal(call.headers.get("x-arky-space-id"), null);
    assert.equal(call.headers.get("x-arky-sales-channel-id"), null);
    assert.equal(call.headers.get("x-arky-locale"), null);
    assert.equal(call.headers.get("x-arky-market"), null);
    assert.equal(call.href.includes("space_id"), false);
  }
  assert.equal(cart.cart.get(), null);
  assert.equal("last_order" in cart, false, "the placed order is the checkout's answer, or the checkout flow's placed state");
  assert.equal(answer.order_id, ids.order);
  assert.equal(answer.number, "1001");
});

test("checkout from the space sends the contact names only when the page gives them", async (context) => {
  const calls = recordFetch(context, (call) => call.path === `${spaceBase}/carts/accept` ? placedAcceptance({ order_id: call.body.order_id }) : placedOrder({ id: call.path.split("/").at(-1) }));
  const contact = { email: "buyer@example.test", language: "it" };
  const named = checkoutCart();
  await named.checkout({ order_id: ids.order, order_token: "arky_ot_" + "A".repeat(43), contact_email: contact, contact_name: { type: "name", first_name: "Ana", last_name: "Horvat" }, payment: cardPayment() });
  const unnamed = checkoutCart();
  await unnamed.checkout({ order_id: ids.otherOrder, order_token: "arky_ot_" + "C".repeat(42) + "A", contact_email: contact, payment: cardPayment() });
  const accepts = calls.filter((call) => call.path === `${spaceBase}/carts/accept`);
  assert.equal(accepts.length, 2);
  assert.deepEqual(accepts[0].body.contact_name, { type: "name", first_name: "Ana", last_name: "Horvat" });
  assert.equal("contact_name" in accepts[1].body, false);
  assert.deepEqual(accepts[1].body.contact_email, contact);
});

test("a free checkout needs no payment option and still clears the stale cart state", async (context) => {
  recordFetch(context, (call) => call.path === `${spaceBase}/carts/accept` ? placedAcceptance({ number: "1000" }) : placedOrder({ number: "1000" }));
  const cart = checkoutCart();
  cart.quote_result.set(quoteRecord({ totals: { subtotal: 0, delivery: 0, discount: 0, tax: 0, total: 0 } }));
  const answer = await cart.checkout({ order_id: ids.order, order_token: "arky_ot_" + "A".repeat(43), contact_email: null, payment: { type: "free" } });
  assert.equal(answer.type, "placed");
  assert.equal(cart.cart.get(), null);
  assert.deepEqual(cart.product_lines.get(), []);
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
    if (call.path !== `${spaceBase}/carts/accept`) return placedOrder();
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
    ["POST", `${spaceBase}/carts/accept`, ids.order],
    ["POST", `${spaceBase}/carts/accept`, ids.order],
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
  recordFetch(context, (call) => call.path === `${spaceBase}/carts/accept` ? placedAcceptance({ payment_id: ids.payment, payment_action: action }) : placedOrder());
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
    ["POST", `${spaceBase}/orders/${ids.order}/payment-action`, null],
    ["GET", `${spaceBase}/orders/${ids.order}/payments/${ids.payment}`, null],
    ["GET", `${spaceBase}/orders/${ids.order}/payments`, null],
  ]);
  assert.ok(calls.every((call) => call.headers.get("authorization") === `Bearer ${visitorToken}`));
  assert.equal("checkout" in createArky({ ...fixedIdFactories, apiUrl }).commerce, false);
});

test("payment resume carries the client's own return page, and a saved-card confirmation comes back as its own action", async (context) => {
  const action = { type: "stripe_card_confirmation", publishable_key: "pk_test_saved", client_secret: "pi_saved_secret_x", stripe_payment_method_id: "pm_saved", runs_on: { type: "provider" } };
  const calls = recordFetch(context, () => action);
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  const arky = createArky({ apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  assert.deepEqual(await store.commerce.order.resumePayment({ order_id: ids.order, return_url: "https://shop.example.test/orders/paid" }), action);
  assert.deepEqual(await arky.commerce.order.resumePayment({ space_id: ids.space, order_id: ids.order, return_url: "https://admin.example.test/back" }), action);
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body]), [
    ["POST", `${spaceBase}/orders/${ids.order}/payment-action`, { return_url: "https://shop.example.test/orders/paid" }],
    ["POST", `${spaceBase}/orders/${ids.order}/payment-action`, { return_url: "https://admin.example.test/back" }],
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
    ["POST", `${spaceBase}/experiments/use`, {}, { keys: ["hero", "pricing"] }],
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
    ["POST", `${spaceBase}/experiments/exposures`, shown],
    ["POST", `${spaceBase}/experiments/exposures`, shown],
  ]);
});

test("unified order, payment, record and cart types are emitted cleanly without split client duplicates, and only a return has a copy for the buyer", async () => {
  const directory = new URL("../dist/", import.meta.url);
  const names = (await readdir(directory)).filter((name) => name.endsWith(".d.ts"));
  const declarations = (await Promise.all(names.map((name) => readFile(new URL(name, directory), "utf8")))).join("\n");
  for (const name of ["Order", "Payment", "OrderPayments", "CollectionRecord", "Return", "ClientReturn", "Subscription", "ClientCart", "ClientCheckoutAcceptance", "ClientPaymentMethod"]) {
    assert.match(declarations, new RegExp(`interface ${name}\\b|type ${name}\\b`), name);
  }
  assert.equal(/\b(?:interface|type)\s+(?:ClientOrder|ClientPayment|ClientOrderPayments|ClientRecord|ClientSubscription)\b/.test(declarations), false);
});
