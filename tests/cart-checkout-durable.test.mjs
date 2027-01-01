import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { ArkyError, CartPresentationChangedError, DurableRequestError } from "../dist/index.js";
import { createArky, initialize } from "../dist/index.js";
import { ExclusiveLockManager, MemoryStorage } from "./helpers/durable-request-fixtures.mjs";
import {
  apiUrl,
  cartRecord,
  checkoutBody,
  checkoutRequest,
  storedCheckoutRequest,
  fixedIdFactories,
  ids,
  idSequence,
  marketRecord,
  placedAcceptance,
  placedOrder,
  storefrontIdentity,
  quoteRecord,
  visitorStorage,
} from "./helpers/arky-fixtures.mjs";

const clientBase = `/v1/spaces/${ids.space}`;
const storageKey = `arky:cart-checkout:v7:${encodeURIComponent(`client:${ids.space}`)}`;
const request = checkoutRequest();
const originals = new Map(["fetch", "localStorage", "navigator", "window", "document"].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));

function install(name, value) {
  Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
}

function browser(storage = new MemoryStorage()) {
  const locks = new ExclusiveLockManager();
  install("window", globalThis);
  install("localStorage", storage);
  install("navigator", { locks });
  return { storage, locks };
}

function storefront() {
  return createArky({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
}

function capture(respond) {
  const calls = [];
  install("fetch", async (url, init = {}) => {
    const parsed = new URL(url);
    const call = { path: parsed.pathname, query: Object.fromEntries(parsed.searchParams), method: init.method, body: init.body ? JSON.parse(init.body) : null, headers: new Headers(init.headers) };
    calls.push(call);
    return respond(call, calls.length);
  });
  return calls;
}

function retained(storage) {
  const value = storage.getItem(storageKey);
  return value === null ? null : JSON.parse(JSON.parse(value).requestJson);
}

async function retainAndRecover(input = request, options) {
  const client = storefront();
  await client.commerce.cart.retainCheckout({ space_id: ids.space, ...input });
  return client.commerce.cart.recoverCheckout({ space_id: ids.space }, options);
}

function success(call) {
  if (call.method === "POST" && call.path === `${clientBase}/carts/accept`) return Response.json(placedAcceptance());
  if (call.method === "GET" && call.path === `${clientBase}/orders/${ids.order}`) return Response.json(placedOrder());
  throw new Error(`Recovery must not depend on a live Cart: ${call.method} ${call.path}`);
}

async function loseResponse(input = request) {
  const calls = capture(() => { throw new TypeError("response lost"); });
  await assert.rejects(retainAndRecover(input), /response lost/);
  assert.equal(calls.length, 1);
  return calls;
}

afterEach(() => {
  for (const [name, descriptor] of originals) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor);
    else delete globalThis[name];
  }
});

test("Cart checkout retention persists before POST and explicitly recovers the exact request after reload", async () => {
  const { storage } = browser();
  const stored = storedCheckoutRequest(request);
  const first = capture(() => {
    assert.deepEqual(retained(storage), stored);
    throw new TypeError("response lost");
  });
  assert.deepEqual(await storefront().commerce.cart.retainCheckout({ space_id: ids.space, ...request }), stored);
  assert.equal(first.length, 0);
  await assert.rejects(storefront().commerce.cart.recoverCheckout({ space_id: ids.space }), /response lost/);
  const kept = storage.getItem(storageKey);
  const fresh = storefront();
  assert.deepEqual(await fresh.commerce.cart.pendingCheckout({ space_id: ids.space }), stored);
  const calls = capture(success);
  assert.deepEqual(await fresh.commerce.cart.recoverCheckout({ space_id: ids.space }), placedAcceptance());
  assert.deepEqual(calls[0].body, first[0].body);
  assert.deepEqual(calls[0].body, checkoutBody(request));
  assert.deepEqual(calls[0].query, { language: "en" });
  assert.deepEqual(calls.map((call) => [call.method, call.path]), [
    ["POST", `${clientBase}/carts/accept`],
  ]);
  assert.equal(calls[0].headers.get("x-arky-locale"), null);
  assert.equal(kept.includes("client_secret"), false);
  assert.equal(storage.getItem(storageKey), null);
  assert.equal(await fresh.commerce.cart.recoverCheckout({ space_id: ids.space }), null);
  assert.equal(calls.length, 1);
});

test("a checkout sent again names the sales channel and the market of its cart, the same as the first time", async () => {
  browser();
  const lost = (call) => {
    if (call.path === `${clientBase}/carts`) return Response.json({ type: "created", cart: cartRecord({ id: call.body.id }), recovery_token: "cart-token" });
    throw new TypeError("response lost");
  };
  const place = { sales_channel_id: ids.channel, market_id: ids.market };
  const calls = capture(lost);
  const client = storefront();
  await client.commerce.cart.create({ space_id: ids.space, ...place, id: ids.cart, party: { type: "identity" } });
  const { order_id: _orderId, order_token: _orderToken, ...input } = request;
  await assert.rejects(client.commerce.cart.checkout({ space_id: ids.space, ...input }), /response lost/);
  await assert.rejects(client.commerce.cart.recoverCheckout({ space_id: ids.space }), /response lost/);
  const [first, again] = calls.filter((call) => call.path === `${clientBase}/carts/accept`);
  assert.deepEqual(first.query, { ...place, language: "en" });
  assert.deepEqual(again.query, first.query);
  assert.deepEqual(again.body, first.body);
});

test("a shop sends a kept checkout again under its own sales channel and market", async () => {
  browser();
  const calls = capture((call) => {
    if (call.path === `${clientBase}/markets/by-key/hrv`) return Response.json(marketRecord("hrv"));
    throw new TypeError("response lost");
  });
  const scope = { party: { type: "identity" } };
  const shop = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, locale: "en", market: "hrv", sessionStorage: visitorStorage() });
  await shop.arky.commerce.cart.retainCheckout({ space_id: ids.space, market_id: ids.market, ...request, scope });
  await assert.rejects(shop.commerce.cart(scope).recoverCheckout(), /response lost/);
  const again = calls.find((call) => call.path === `${clientBase}/carts/accept`);
  assert.deepEqual(again.query, { sales_channel_id: storefrontIdentity.salesChannelId, market_id: ids.market, language: "en" });
});

test("an unresolved checkout blocks every cart change and a new cart until it is recovered", async () => {
  browser();
  await loseResponse();
  const calls = capture(success);
  const cart = storefront().commerce.cart;
  const target = { space_id: ids.space, id: ids.cart, expected_updated_at: 1 };
  const product = { type: "product", variant_id: ids.variant, quantity: 1 };
  const booking = { type: "booking", booking_offering_id: ids.product, location_id: ids.companyLocation, requested_interval: { from: 1, to: 2 }, guests: 1 };
  const subscription = {
    type: "subscription", access_plan_id: ids.plan, target: { type: "self_party" }, quantity: 1, choices: [], start: { type: "on_acceptance" },
  };
  for (const mutate of [
    () => cart.create({ space_id: ids.space, sales_channel_id: ids.channel, market_id: ids.market, id: ids.otherCart, party: { type: "identity" } }),
    () => cart.reorder({ space_id: ids.space, sales_channel_id: ids.channel, market_id: ids.market, id: ids.otherCart, order_id: ids.otherOrder, party: { type: "identity" } }),
    () => cart.update({ space_id: ids.space, id: ids.cart, expected_updated_at: 1, promotion_codes: ["NEW"] }),
    () => cart.addLine({ ...target, line: { id: ids.otherLine, price_id: ids.price, type: product } }),
    () => cart.addLine({ ...target, line: { id: ids.otherLine, price_id: ids.price, type: booking } }),
    () => cart.addLine({ ...target, line: { id: ids.otherLine, price_id: ids.price, type: subscription } }),
    () => cart.removeLine({ ...target, cart_line_id: ids.line }),
    () => cart.clear({ space_id: ids.space, id: ids.cart, expected_updated_at: 1 }),
    () => cart.selectShippingMethod({ space_id: ids.space, id: ids.cart, expected_updated_at: 1, shipping_method_id: ids.product }),
    () => cart.setFutureDeliveries({ space_id: ids.space, id: ids.cart, expected_updated_at: 1, subscriptions: [] }),
  ]) await assert.rejects(mutate(), /Recover the unfinished cart checkout/);
  assert.equal(calls.length, 0);
  assert.deepEqual(await cart.pendingCheckout({ space_id: ids.space }), storedCheckoutRequest(request));
  assert.deepEqual(await cart.recoverCheckout({ space_id: ids.space }), placedAcceptance());
  assert.equal(await cart.pendingCheckout({ space_id: ids.space }), null);
});

test("checkout recovery sends the original page language as a query after a reload", async () => {
  const { storage } = browser();
  const calls = capture(success);
  const kept = { ...request, language: "bs" };
  await storefront().commerce.cart.retainCheckout({ space_id: ids.space, ...kept });
  assert.deepEqual(retained(storage), storedCheckoutRequest(kept));
  assert.deepEqual(await storefront().commerce.cart.recoverCheckout({ space_id: ids.space }, { locale: "it" }), placedAcceptance());
  assert.deepEqual(calls[0].query, { language: "bs" });
  assert.deepEqual(calls[0].body, checkoutBody(request));
  assert.equal(retained(storage), null);
});

test("direct checkout submits the caller's exact request, its language and market in the query, and creates no recovery state", async () => {
  const { storage } = browser();
  const calls = capture(success);
  assert.deepEqual(await storefront().commerce.cart.checkout({ ...request, language: "bs", market_id: ids.market, space_id: ids.space }, { locale: "it" }), placedAcceptance());
  assert.deepEqual(calls.map((call) => [call.method, call.path]), [["POST", `${clientBase}/carts/accept`]]);
  assert.deepEqual(calls[0].body, checkoutBody(request));
  assert.deepEqual(calls[0].query, { market_id: ids.market, language: "bs" });
  assert.equal(calls[0].headers.get("x-arky-locale"), null);
  assert.equal(storage.getItem(storageKey), null);
  assert.equal(await storefront().commerce.cart.pendingCheckout({ space_id: ids.space }), null);
});

test("checkout input the app did not decide explicitly fails before persisting or posting", async () => {
  const invalid = [
    { order_token: undefined }, { order_token: "arky_ot_" + "B".repeat(43) }, { order_id: undefined }, { order_id: "" }, { order_id: "order-1" }, { order_id: ids.order.toUpperCase() },
    { cart_id: undefined }, { cart_id: "cart-1" },
    { expected_updated_at: undefined }, { expected_updated_at: 1.5 }, { expected_updated_at: "1" },
    { presentation_digest: "" }, { presentation_digest: " digest" }, { presentation_digest: "d".repeat(257) },
    { language: undefined }, { language: "" }, { language: " en" }, { language: "e".repeat(36) },
    { contact_email: undefined }, { contact_email: "" }, { contact_email: "buyer@example.test" },
    { contact_email: { email: " buyer@example.test", language: "en" } }, { contact_email: { email: "buyer@example.test" } },
    { contact_email: { email: "buyer@example.test", language: "" } }, { contact_email: { email: "buyer@example.test", language: "en", name: "Ana" } },
    { payment: undefined }, { payment: { type: "card" } }, { payment: { type: "free", amount: 0 } },
    { payment: { type: "on_account", payment_option_id: "terms" } },
    { payment: { ...request.payment, payment_option_id: "card" } },
    { payment: { ...request.payment, return_url: "" } },
    { payment: { ...request.payment, save_payment_method: undefined } },
    { payment: { ...request.payment, save_payment_method: false } },
    { payment: { ...request.payment, payment_method_terms: null } },
    { contact_name: 5 }, { contact_name: null }, { contact_name: { first_name: "Ana", last_name: "Horvat" } }, { contact_name: { type: "name", first_name: "Ana" } }, { contact_name: { type: "name", last_name: "Horvat" } }, { contact_name: { type: "name", first_name: "", last_name: "Horvat" } }, { contact_name: { type: "none", first_name: "Ana" } }, { contact_first_name: "Ana", contact_last_name: "Horvat" },
  ];
  for (const change of invalid) {
    const { storage } = browser();
    const calls = capture(success);
    await assert.rejects(storefront().commerce.cart.checkout({ space_id: ids.space, ...request, ...change }));
    await assert.rejects(storefront().commerce.cart.retainCheckout({ space_id: ids.space, ...request, ...change }));
    assert.equal(calls.length, 0, JSON.stringify(change));
    assert.equal(storage.getItem(storageKey), null);
  }
});

test("a checkout with a wrong order token names the token as what is wrong", async () => {
  const { storage } = browser();
  const calls = capture(success);
  const wrongToken = { name: "TypeError", message: "order_token must be arky_ot_ and 32 random bytes in canonical base64url" };
  for (const order_token of ["", "arky_ot_short", "arky_ot_" + "B".repeat(43), "A".repeat(43)]) {
    await assert.rejects(storefront().commerce.cart.checkout({ space_id: ids.space, ...request, order_token }), wrongToken);
    await assert.rejects(storefront().commerce.cart.retainCheckout({ space_id: ids.space, ...request, order_token }), wrongToken);
  }
  assert.equal(calls.length, 0);
  assert.equal(storage.getItem(storageKey), null);
});

test("complete contact names are kept and posted, none and omission both default to none", async () => {
  for (const names of [{ contact_name: { type: "name", first_name: "Ana", last_name: "Horvat" } }, { contact_name: { type: "none" } }, {}]) {
    const { storage } = browser();
    const calls = capture(success);
    const input = { ...request, ...names };
    const stored = storedCheckoutRequest(input);
    await storefront().commerce.cart.retainCheckout({ space_id: ids.space, ...input });
    assert.deepEqual(retained(storage), stored);
    assert.deepEqual(await storefront().commerce.cart.recoverCheckout({ space_id: ids.space }), placedAcceptance());
    assert.deepEqual(calls[0].body, checkoutBody(input));
    assert.deepEqual(calls[0].body.contact_name, names.contact_name ?? { type: "none" });
    assert.deepEqual(calls[0].body.purchase_order, { type: "none" });
  }
});

test("free and on-account payment choices are kept exactly as chosen", async () => {
  for (const payment of [{ type: "free" }, { type: "on_account", payment_option_id: ids.otherPaymentOption }]) {
    const { storage } = browser();
    const calls = capture(success);
    const input = { ...request, contact_email: null, payment };
    await storefront().commerce.cart.retainCheckout({ space_id: ids.space, ...input });
    assert.deepEqual(retained(storage), storedCheckoutRequest(input));
    assert.deepEqual(await storefront().commerce.cart.recoverCheckout({ space_id: ids.space }), placedAcceptance());
    assert.deepEqual(calls[0].body, checkoutBody(input));
  }
});

test("every changed checkout field stays blocked after ambiguity without another POST", async () => {
  browser();
  await loseResponse();
  const calls = capture(success);
  for (const change of [
    { order_token: "arky_ot_" + "C".repeat(42) + "A" }, { order_id: ids.otherOrder }, { cart_id: ids.otherCart }, { expected_updated_at: 2 },
    { presentation_digest: "e".repeat(64) }, { language: "bs" }, { contact_email: null }, { contact_email: { email: "other@example.test", language: "en" } },
    { contact_email: { email: "buyer@example.test", language: "bs" } },
    { payment: { type: "free" } }, { payment: { ...request.payment, payment_option_id: ids.otherPaymentOption } },
    { payment: { ...request.payment, return_url: null } },
    { contact_name: { type: "name", first_name: "Ana", last_name: "Horvat" } },
    { purchase_order: { type: "number", number: "PO-1" } },
  ]) {
    await assert.rejects(storefront().commerce.cart.retainCheckout({ space_id: ids.space, ...request, ...change }), /still keeps a different unresolved request/);
  }
  assert.equal(calls.length, 0);
  assert.deepEqual(await storefront().commerce.cart.pendingCheckout({ space_id: ids.space }), storedCheckoutRequest(request));
});

test("unavailable or corrupt durable storage fails before checkout POST, while missing Web Locks fall back cleanly", async () => {
  for (const storage of [undefined, new MemoryStorage({ readError: new Error("denied") }), new MemoryStorage({ writeError: new Error("full") }), new MemoryStorage({ discardWrites: true })]) {
    browser(storage);
    install("localStorage", storage);
    const calls = capture(success);
    await assert.rejects(retainAndRecover());
    assert.equal(calls.length, 0);
  }
  for (const value of ["invalid", JSON.stringify({ requestJson: "invalid" }), JSON.stringify({ requestJson: JSON.stringify({ id: ids.cart }) })]) {
    const { storage } = browser();
    storage.seed(storageKey, value);
    const calls = capture(success);
    await assert.rejects(storefront().commerce.cart.recoverCheckout({ space_id: ids.space }));
    assert.equal(calls.length, 0);
    assert.equal(storage.getItem(storageKey), value);
  }
  const { storage } = browser();
  install("navigator", {});
  install("document", {});
  const calls = capture(success);
  const stored = storedCheckoutRequest(request);
  assert.deepEqual(await storefront().commerce.cart.retainCheckout({ space_id: ids.space, ...request }), stored);
  assert.deepEqual(await storefront().commerce.cart.pendingCheckout({ space_id: ids.space }), stored);
  assert.deepEqual(await storefront().commerce.cart.recoverCheckout({ space_id: ids.space }), placedAcceptance());
  assert.equal(storage.getItem(storageKey), null);
  assert.equal(calls.length, 1);
});

test("a concurrent tab cannot queue a duplicate checkout or read pending state through an active lock", async () => {
  const { locks } = browser();
  locks.held.add(`arky:durable-request:${storageKey}`);
  const calls = capture(success);
  for (const call of [
    () => storefront().commerce.cart.retainCheckout({ space_id: ids.space, ...request }),
    () => storefront().commerce.cart.recoverCheckout({ space_id: ids.space }),
    () => storefront().commerce.cart.pendingCheckout({ space_id: ids.space }),
  ]) {
    await assert.rejects(call(), (error) => error instanceof DurableRequestError && error.code === "busy");
  }
  assert.equal(calls.length, 0);
});

test("a definite refusal clears the kept request, while an authentication or authorization refusal, a timeout, a throttle or a server failure keeps it", async () => {
  for (const status of [400, 401, 403, 404, 409, 422, 408, 429, 500, 503]) {
    const { storage } = browser();
    const calls = capture(() => Response.json({ message: "Rejected", error: "CART.NOT_READY", status_code: status, validation_errors: [] }, { status }));
    await assert.rejects(retainAndRecover(), (error) => error.statusCode === status);
    assert.equal(calls.filter((call) => call.path.endsWith("/carts/accept")).length, 1);
    const definite = status < 500 && ![401, 403, 408, 429].includes(status);
    assert.equal(storage.getItem(storageKey) === null, definite, String(status));
  }
});

test("a changed quote on recovery throws the new quote and clears the kept request, so the cart is not stuck", async () => {
  const { storage } = browser();
  const quote = quoteRecord({ presentation_digest: "b".repeat(64) });
  const calls = capture(() => Response.json({ message: "Review the changed quote", error: "COMMERCE.PRESENTATION_CHANGED", status_code: 409, validation_errors: [], quote }, { status: 409 }));
  await assert.rejects(retainAndRecover(), (error) => {
    assert.ok(error instanceof CartPresentationChangedError);
    assert.equal(error.statusCode, 409);
    assert.equal(error.code, "COMMERCE.PRESENTATION_CHANGED");
    assert.deepEqual(error.quote, quote);
    return true;
  });
  assert.equal(calls.length, 1);
  assert.equal(storage.getItem(storageKey), null);
  const after = capture(() => Response.json({ id: ids.cart }));
  await storefront().commerce.cart.update({ space_id: ids.space, id: ids.cart, expected_updated_at: 1, promotion_codes: [] });
  assert.deepEqual(after.map((call) => [call.method, call.path, call.body]), [
    ["PUT", `${clientBase}/carts/${ids.cart}`, { expected_updated_at: 1, promotion_codes: [] }],
  ]);
});

test("a 503 on recovery keeps the request for the same retry", async () => {
  const { storage } = browser();
  const calls = capture(() => Response.json({ message: "Unavailable", status_code: 503 }, { status: 503 }));
  await assert.rejects(retainAndRecover(), (error) => error.statusCode === 503);
  assert.deepEqual(retained(storage), storedCheckoutRequest(request));
  assert.equal(calls.length, 1);
  const retry = capture(success);
  assert.deepEqual(await storefront().commerce.cart.recoverCheckout({ space_id: ids.space }), placedAcceptance());
  assert.deepEqual(retry[0].body, calls[0].body);
  assert.equal(storage.getItem(storageKey), null);
});

test("flat or incomplete presentation conflicts are not treated as reviewed quotes", async () => {
  for (const quote of [{ presentation_digest: "b".repeat(64) }, { ...quoteRecord(), lines: null }, { ...quoteRecord(), presentation_digest: "" }, null]) {
    browser();
    capture(() => Response.json({ message: "Review", error: "COMMERCE.PRESENTATION_CHANGED", status_code: 409, quote }, { status: 409 }));
    await assert.rejects(retainAndRecover(), (error) => !(error instanceof CartPresentationChangedError) && error.statusCode === 409 && error.code === "COMMERCE.PRESENTATION_CHANGED");
  }
});

test("malformed or aborted checkout responses retain the same request", async () => {
  for (const response of [
    () => new Response("not json", { headers: { "content-type": "application/json" } }),
    () => { throw new DOMException("aborted", "AbortError"); },
  ]) {
    const { storage } = browser();
    const calls = capture(response);
    await assert.rejects(retainAndRecover());
    assert.deepEqual(retained(storage), storedCheckoutRequest(request));
    assert.equal(calls.length, 1);
  }
});

test("a placed answer whose cart_id does not confirm this cart stays pending without notifying success", async () => {
  for (const placedResponse of [
    placedAcceptance({ cart_id: ids.otherCart }),
    placedAcceptance({ cart_id: "not-a-uuid" }),
    placedAcceptance({ cart_id: undefined }),
    placedAcceptance({ cart_id: null }),
  ]) {
    const { storage } = browser();
    let notified = 0;
    const calls = capture(() => Response.json(placedResponse));
    await assert.rejects(retainAndRecover(request, { onSuccess: () => { notified += 1; } }));
    await Promise.resolve();
    assert.equal(notified, 0);
    assert.deepEqual(retained(storage), storedCheckoutRequest(request));
    assert.equal(calls.length, 1);
  }
});

test("malformed checkout answers never clear the kept request", async () => {
  const invalid = [
    null, {}, { ...placedAcceptance(), type: "accepted" },
    { ...placedAcceptance(), type: undefined },
    { ...placedAcceptance(), order_id: ids.otherOrder },
    { ...placedAcceptance(), order_id: undefined },
    { ...placedAcceptance(), number: 1001 },
    { ...placedAcceptance(), payment_action: null },
    { ...placedAcceptance(), payment_action: "none" },
    { ...placedAcceptance(), payment_id: "payment-1" },
    { type: "already_subscribed" },
    { type: "already_subscribed", grant_id: "grant-1" },
    { type: "already_subscribed", grant_id: ids.accessGrant.toUpperCase() },
  ];
  for (const body of invalid) {
    const { storage } = browser();
    const calls = capture(() => Response.json(body));
    await assert.rejects(retainAndRecover(), /did not return the order|did not name the subscription/);
    assert.deepEqual(retained(storage), storedCheckoutRequest(request));
    assert.equal(calls.length, 1);
  }
});

test("an already_subscribed answer finishes the kept checkout without reading an order", async () => {
  const { storage } = browser();
  const answer = { type: "already_subscribed", grant_id: ids.accessGrant };
  let notified = 0;
  const calls = capture(() => Response.json(answer));
  assert.deepEqual(await retainAndRecover(request, { onSuccess: () => { notified += 1; } }), answer);
  await Promise.resolve();
  assert.equal(notified, 1);
  assert.deepEqual(calls.map((call) => [call.method, call.path]), [["POST", `${clientBase}/carts/accept`]]);
  assert.equal(storage.getItem(storageKey), null);
  const direct = capture(() => Response.json(answer));
  assert.deepEqual(await storefront().commerce.cart.checkout({ space_id: ids.space, ...request }), answer);
  assert.equal(direct.length, 1);
});

test("a placed card checkout exposes its payment action only after the order confirms and storage clears", async () => {
  const { storage } = browser();
  const answer = placedAcceptance({
    payment_id: ids.payment,
    payment_action: { type: "stripe_embedded_checkout", publishable_key: "pk_test_exact", client_secret: "cs_test_exact_secret_value", expires_at: 1_900_000_000_000, runs_on: { type: "provider" } },
  });
  let notified = 0;
  let storageAtSuccess = "not notified";
  const calls = capture((call) => {
    assert.equal(storage.getItem(storageKey).includes("client_secret"), false);
    return call.method === "GET" ? Response.json(placedOrder()) : Response.json(answer);
  });
  const accepted = await retainAndRecover(request, { onSuccess: () => { storageAtSuccess = storage.getItem(storageKey); notified += 1; } });
  await Promise.resolve();
  assert.deepEqual(accepted, answer);
  assert.equal(notified, 1);
  assert.equal(storageAtSuccess, null);
  assert.equal(calls.length, 1);
  assert.equal(storage.getItem(storageKey), null);
});

test("a placed Monri checkout keeps one order and exposes its card form action without browser persistence", async () => {
  const { storage } = browser();
  const answer = placedAcceptance({
    payment_id: ids.payment,
    payment_action: { type: "monri_components", environment: "test", authenticity_token: "test-token", client_secret: "test-session-secret", save_card: false, runs_on: { type: "provider" } },
  });
  const calls = capture(() => {
    const kept = storage.getItem(storageKey);
    assert.equal(kept.includes("client_secret"), false);
    assert.equal(kept.includes("authenticity_token"), false);
    return Response.json(answer);
  });
  assert.deepEqual(await retainAndRecover(), answer);
  assert.equal(storage.getItem(storageKey), null);
  assert.equal(calls.length, 1);
  assert.equal(calls.filter((call) => call.method === "POST").length, 1);
});

test("failed terminal storage clear does not notify success and retains recovery", async () => {
  const { storage } = browser(new MemoryStorage({ removeError: new Error("denied") }));
  let notified = 0;
  capture(success);
  await assert.rejects(retainAndRecover(request, { onSuccess: () => { notified += 1; } }), /could not be cleared/);
  await Promise.resolve();
  assert.equal(notified, 0);
  assert.notEqual(storage.getItem(storageKey), null);
});

test("saved-method consent survives lost responses and exact recovery", async () => {
  const { storage } = browser();
  const save = { type: "save", terms: "Save this card for later subscription charges." };
  const consentRequest = { ...request, payment: { ...request.payment, save_payment_method: save } };
  await loseResponse(consentRequest);
  assert.deepEqual(await storefront().commerce.cart.pendingCheckout({ space_id: ids.space }), storedCheckoutRequest(consentRequest));
  const calls = capture(success);
  await assert.rejects(storefront().commerce.cart.retainCheckout({ space_id: ids.space, ...consentRequest, payment: { ...consentRequest.payment, save_payment_method: { type: "save", terms: "Updated exact card wording." } } }), /still keeps a different unresolved request/);
  assert.equal(calls.length, 0);
  assert.deepEqual(await storefront().commerce.cart.recoverCheckout({ space_id: ids.space }), placedAcceptance());
  assert.deepEqual(calls[0].body.payment.save_payment_method, save);
  assert.equal("payment_method_terms" in calls[0].body.payment, false);
  assert.equal(storage.getItem(storageKey), null);
});

test("saving a payment method requires explicit well-formed consent before transport", async () => {
  for (const payment of [
    { ...request.payment, save_payment_method: "save" },
    { ...request.payment, save_payment_method: true },
    { ...request.payment, save_payment_method: { type: "save" } },
    { ...request.payment, save_payment_method: { type: "save", terms: null } },
    { ...request.payment, save_payment_method: { type: "dont_save", terms: "Save" } },
    ...["", "   ", "a".repeat(40_001), "ž".repeat(20_001)].map((terms) => ({ ...request.payment, save_payment_method: { type: "save", terms } })),
  ]) {
    const { storage } = browser();
    const calls = capture(success);
    await assert.rejects(storefront().commerce.cart.checkout({ space_id: ids.space, ...request, payment }));
    await assert.rejects(storefront().commerce.cart.retainCheckout({ space_id: ids.space, ...request, payment }));
    assert.equal(calls.length, 0);
    assert.equal(storage.getItem(storageKey), null);
  }
});

test("server-side checkout uses the caller's exact request without browser storage or an implicit retry", async () => {
  install("window", undefined);
  install("localStorage", undefined);
  const calls = capture(success);
  assert.deepEqual(await storefront().commerce.cart.checkout({ space_id: ids.space, ...request }), placedAcceptance());
  assert.deepEqual(calls[0].body, checkoutBody(request));
  assert.equal(calls.length, 1);
  assert.equal(await storefront().commerce.cart.pendingCheckout({ space_id: ids.space }), null);
  assert.equal(await storefront().commerce.cart.recoverCheckout({ space_id: ids.space }), null);
});

test("a phone app with neither Web Locks nor a document books on its cart and checks out under its own ids, keeping nothing", async () => {
  install("window", globalThis);
  install("navigator", { product: "ReactNative" });
  install("localStorage", undefined);
  const linePath = `${clientBase}/carts/${ids.cart}/lines`;
  const calls = capture((call) => (call.method === "POST" && call.path === linePath ? Response.json(cartRecord()) : success(call)));
  const cart = storefront().commerce.cart;
  const line = {
    id: ids.otherLine,
    price_id: ids.price,
    record_ids: [],
    type: {
      type: "booking",
      booking_offering_id: ids.product,
      location_id: ids.companyLocation,
      requested_interval: { from: 1_800_000_000_000, to: 1_800_003_600_000 },
      guests: 1,
      picks: [],
    },
  };
  assert.equal((await cart.addLine({ space_id: ids.space, id: ids.cart, expected_updated_at: 1, line })).id, ids.cart);
  assert.deepEqual(await cart.checkout({ space_id: ids.space, ...request }), placedAcceptance());
  assert.equal(await cart.pendingCheckout({ space_id: ids.space }), null);
  assert.equal(await cart.recoverCheckout({ space_id: ids.space }), null);
  const { order_id: _orderId, order_token: _orderToken, ...draft } = request;
  await assert.rejects(cart.checkout({ space_id: ids.space, ...draft }), (error) => error instanceof DurableRequestError && error.code === "storage");
  assert.deepEqual(calls.map((call) => [call.method, call.path]), [
    ["POST", linePath],
    ["POST", `${clientBase}/carts/accept`],
  ]);
  assert.deepEqual(calls[0].body, {
    expected_updated_at: 1,
    line: {
      ...line,
      type: { ...line.type, pass_session: { type: "none" }, allow_overbook: false },
    },
  });
});

test("each branch keeps its own checkout: a pending one blocks only its own cart and new or reordered carts in its scope", async () => {
  const { storage } = browser();
  const branchA = { party: { type: "company_location", company_location_id: ids.companyLocation, purchase_order: { type: "none" } } };
  const branchB = { party: { type: "company_location", company_location_id: ids.otherCompanyLocation, purchase_order: { type: "none" } } };
  const requestA = checkoutRequest({ cart_id: ids.cart, order_id: ids.order, order_token: `arky_ot_${"A".repeat(42)}A` });
  const requestB = checkoutRequest({ cart_id: ids.otherCart, order_id: ids.otherOrder, order_token: `arky_ot_${"B".repeat(42)}A` });
  const lost = capture(() => { throw new TypeError("response lost"); });
  const client = storefront();
  await client.commerce.cart.retainCheckout({ space_id: ids.space, ...requestA, scope: branchA });
  await assert.rejects(client.commerce.cart.recoverCheckout({ space_id: ids.space, scope: branchA }), /response lost/);
  assert.equal(lost.length, 1);
  assert.equal(storage.getItem(storageKey), null);

  const writes = capture((call) => {
    if (call.method === "PUT") return Response.json({ id: ids.otherCart });
    if (call.path === `${clientBase}/carts/accept`) return Response.json(placedAcceptance({ order_id: call.body.order_id, cart_id: call.body.cart_id }));
    return Response.json(placedOrder({ id: ids.otherOrder, source: { type: "session", cart_id: ids.otherCart, identity: { type: "confirmed" } } }));
  });
  await client.commerce.cart.update({ space_id: ids.space, id: ids.otherCart, expected_updated_at: 1, promotion_codes: [] });
  await assert.rejects(client.commerce.cart.update({ space_id: ids.space, id: ids.cart, expected_updated_at: 1, promotion_codes: [] }), (error) => error instanceof DurableRequestError && error.code === "pending");
  await assert.rejects(client.commerce.cart.create({ space_id: ids.space, sales_channel_id: ids.channel, id: ids.thirdCart, ...branchA }), (error) => error instanceof DurableRequestError && error.code === "pending");
  await assert.rejects(client.commerce.cart.reorder({ space_id: ids.space, sales_channel_id: ids.channel, id: ids.thirdCart, order_id: ids.otherOrder, ...branchA }), (error) => error instanceof DurableRequestError && error.code === "pending");
  await assert.rejects(client.commerce.cart.retainCheckout({ space_id: ids.space, ...requestA, order_id: ids.otherOrder, scope: branchB }), (error) => error instanceof DurableRequestError && error.code === "pending");
  await client.commerce.cart.retainCheckout({ space_id: ids.space, ...requestB, scope: branchB });
  assert.deepEqual(await client.commerce.cart.pendingCheckout({ space_id: ids.space, scope: branchA }), storedCheckoutRequest(requestA));
  assert.deepEqual(await client.commerce.cart.pendingCheckout({ space_id: ids.space, scope: branchB }), storedCheckoutRequest(requestB));
  assert.equal(await client.commerce.cart.pendingCheckout({ space_id: ids.space }), null);
  assert.equal((await client.commerce.cart.recoverCheckout({ space_id: ids.space, scope: branchB })).order_id, ids.otherOrder);
  assert.equal(await client.commerce.cart.pendingCheckout({ space_id: ids.space, scope: branchB }), null);
  assert.deepEqual(await client.commerce.cart.pendingCheckout({ space_id: ids.space, scope: branchA }), storedCheckoutRequest(requestA));
  assert.deepEqual(writes.map((call) => [call.method, call.path]), [
    ["PUT", `${clientBase}/carts/${ids.otherCart}`],
    ["POST", `${clientBase}/carts/accept`],
  ]);
});

test("each kept-checkout failure says what failed: bad input, a held lock, another kept request, a wrong answer or unreadable state", async () => {
  const { storage, locks } = browser();
  capture(success);
  await assert.rejects(storefront().commerce.cart.retainCheckout({ space_id: ids.space, ...request, order_id: "order-1" }), TypeError);
  locks.held.add(`arky:durable-request:${storageKey}`);
  await assert.rejects(storefront().commerce.cart.retainCheckout({ space_id: ids.space, ...request }), (error) => error instanceof DurableRequestError && error.code === "busy");
  locks.held.clear();
  await loseResponse();
  await assert.rejects(storefront().commerce.cart.retainCheckout({ space_id: ids.space, ...request, expected_updated_at: 2 }), (error) => error instanceof DurableRequestError && error.code === "pending");
  await assert.rejects(storefront().commerce.cart.update({ space_id: ids.space, id: ids.cart, expected_updated_at: 1 }), (error) => error instanceof DurableRequestError && error.code === "pending");
  capture(() => Response.json(placedAcceptance({ order_id: ids.otherOrder })));
  await assert.rejects(storefront().commerce.cart.recoverCheckout({ space_id: ids.space }), (error) => error instanceof DurableRequestError && error.code === "answer_mismatch");
  storage.seed(storageKey, JSON.stringify({ requestJson: JSON.stringify({ id: ids.cart }) }));
  await assert.rejects(storefront().commerce.cart.pendingCheckout({ space_id: ids.space }), (error) => error instanceof DurableRequestError && error.code === "storage");
  for (const code of ["busy", "storage"]) {
    const error = new DurableRequestError(code, "x");
    assert.equal(error instanceof ArkyError, true);
    assert.equal(error.code, code);
  }
});

function opened() {
  let open;
  const gate = new Promise((resolve) => {
    open = resolve;
  });
  return { gate, open };
}

function storedLine(id) {
  return { id, price_id: ids.price, record_ids: [], type: { type: "product", product_id: ids.product, variant_id: ids.variant, quantity: 1 } };
}

const lineToAdd = { price_id: ids.price, type: { type: "product", variant_id: ids.variant, quantity: 1 } };

function cartStoreServer({ write, read }) {
  return capture(async (call) => {
    if (call.path.startsWith(`${clientBase}/markets/by-key/`)) return Response.json(marketRecord(decodeURIComponent(call.path.split("/").at(-1))));
    if (call.method === "POST" && call.path === `${clientBase}/carts`) {
      return Response.json({ type: "created", cart: cartRecord({ id: call.body.id, party: call.body.party }), recovery_token: `token-${call.body.id}` });
    }
    if (call.method === "POST" && call.path === `${clientBase}/carts/${ids.cart}/lines`) {
      write.started.open();
      await write.release.gate;
      return Response.json(cartRecord({ updated_at: 1_700_000_000_002, lines: [storedLine(call.body.line.id)] }));
    }
    if (call.method === "GET" && call.path === `${clientBase}/carts/${ids.otherCart}`) {
      read.started.open();
      await read.release.gate;
      return Response.json(cartRecord({ id: ids.otherCart, party: { type: "company_location", company_location_id: ids.companyLocation, purchase_order: { type: "none" } }, updated_at: 1_700_000_000_009 }));
    }
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  });
}

function cartStore() {
  return initialize(storefrontIdentity, { ...fixedIdFactories, createId: idSequence(ids.line, ids.otherLine), apiUrl, locale: "en", market: "bih", sessionStorage: visitorStorage() });
}

test("a_write_refused_busy_leaves_the_running_writes_answer_in_view", async () => {
  browser();
  const write = { started: opened(), release: opened() };
  const calls = cartStoreServer({ write, read: { started: opened(), release: opened() } });
  const cart = cartStore().commerce.cart({ party: { type: "identity" } });
  await cart.create({ id: ids.cart });
  const first = cart.addLine(lineToAdd);
  await write.started.gate;
  await assert.rejects(cart.addLine(lineToAdd), (error) => error.code === "busy");
  write.release.open();
  const written = await first;
  assert.deepEqual(cart.cart.get(), written);
  assert.equal(cart.item_count.get(), 1);
  assert.equal(cart.status.get().syncing, false);
  assert.equal(cart.status.get().error, null);
  assert.equal(calls.filter((call) => call.path.endsWith("/lines")).length, 1);
});

test("a cart write refused by another cart's running write keeps the read it raced", async () => {
  browser();
  const write = { started: opened(), release: opened() };
  const read = { started: opened(), release: opened() };
  cartStoreServer({ write, read });
  const arky = cartStore();
  const shop = arky.commerce.cart({ party: { type: "identity" } });
  const club = arky.commerce.cart({ party: { type: "company_location", company_location_id: ids.companyLocation, purchase_order: { type: "none" } } });
  await shop.create({ id: ids.cart });
  await club.create({ id: ids.otherCart });
  const reading = club.load();
  await read.started.gate;
  const writing = shop.addLine(lineToAdd);
  await write.started.gate;
  await assert.rejects(club.addLine(lineToAdd), (error) => error instanceof DurableRequestError && error.code === "busy");
  read.release.open();
  assert.equal((await reading).updated_at, 1_700_000_000_009);
  assert.equal(club.cart.get().updated_at, 1_700_000_000_009);
  write.release.open();
  assert.equal((await writing).lines.length, 1);
});

test("a scoped branch checkout shares the scope lock with cart mutations so mutations cannot race an in-flight recovery", async () => {
  browser();
  const branchA = { party: { type: "company_location", company_location_id: ids.companyLocation, purchase_order: { type: "none" } } };
  const accept = { started: opened(), release: opened() };
  const calls = capture(async (call) => {
    if (call.method === "POST" && call.path === `${clientBase}/carts/accept`) {
      accept.started.open();
      await accept.release.gate;
      return Response.json(placedAcceptance());
    }
    if (call.method === "GET" && call.path === `${clientBase}/orders/${ids.order}`) {
      return Response.json(placedOrder());
    }
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  });
  const client = storefront();
  await client.commerce.cart.retainCheckout({ space_id: ids.space, ...request, scope: branchA });
  const recovering = client.commerce.cart.recoverCheckout({ space_id: ids.space, scope: branchA });
  await accept.started.gate;
  await assert.rejects(
    client.commerce.cart.update({ space_id: ids.space, id: ids.cart, expected_updated_at: 1, promotion_codes: [] }),
    (error) => error instanceof DurableRequestError && error.code === "busy",
  );
  await assert.rejects(
    client.commerce.cart.pendingCheckout({ space_id: ids.space, scope: branchA }),
    (error) => error instanceof DurableRequestError && error.code === "busy",
  );
  accept.release.open();
  assert.deepEqual(await recovering, placedAcceptance());
  assert.equal(await client.commerce.cart.pendingCheckout({ space_id: ids.space, scope: branchA }), null);
  assert.equal(calls.length, 1);
});

test("a one-context environment with polyfilled localStorage retains and recovers draft checkouts consistently", async () => {
  const storage = new MemoryStorage();
  install("window", globalThis);
  install("navigator", { product: "ReactNative" });
  install("localStorage", storage);
  const calls = capture(success);
  const client = createArky({
    ...fixedIdFactories,
    createId: idSequence(ids.order),
    createOrderToken: () => request.order_token,
    apiUrl,
    sessionStorage: visitorStorage(),
  });
  const { order_id: _orderId, order_token: _orderToken, ...draft } = request;
  assert.deepEqual(await client.commerce.cart.checkout({ space_id: ids.space, ...draft }), placedAcceptance());
  assert.equal(await client.commerce.cart.pendingCheckout({ space_id: ids.space }), null);
  assert.equal(storage.getItem(storageKey), null);
  assert.equal(calls.length, 1);
});
