import assert from "node:assert/strict";
import test from "node:test";
import { initialize } from "../dist/index.js";
import { ExclusiveLockManager, MemoryStorage } from "./helpers/durable-request-fixtures.mjs";
import {
  apiUrl,
  cartRecord,
  checkoutRequest,
  storedCheckoutRequest,
  errorResponse,
  factoryOrderToken,
  fixedIdFactories,
  ids,
  installGlobal,
  marketRecord,
  placedAcceptance,
  placedOrder,
  storefrontIdentity,
  quoteRecord,
  recordFetch,
  visitorSession,
  visitorStorage,
} from "./helpers/arky-fixtures.mjs";

const userBuyer = { type: "identity" };
const productLine = {
  id: ids.line,
  price_id: ids.price,
  record_ids: [],
  type: { type: "product", product_id: ids.product, variant_id: ids.variant, quantity: 1 },
};
const otherVisitorToken = `arky_access_${"w".repeat(43)}`;

function otherBuyer() {
  return visitorSession(ids.otherUser, ids.otherSession, otherVisitorToken);
}

function gate() {
  let release;
  let enter;
  const waiting = new Promise((resolve) => {
    release = resolve;
  });
  const started = new Promise((resolve) => {
    enter = resolve;
  });
  return { release, enter, waiting, started };
}

const scope = { buyer: userBuyer };

function storeWithCart(options = {}) {
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, locale: "en", market: "market-a", sessionStorage: visitorStorage(), ...options });
  const cart = store.commerce.cart(scope);
  cart.cart.set(cartRecord({ lines: [productLine] }));
  return { store, cart };
}

test("the space saves deliveries exactly as given, with the loaded cart's id and version, and never makes up another delivery", async (context) => {
  const delivery = {
    id: "8b79e7c7-7e98-4962-a245-7836a7774054",
    allocations: [{ type: "product", cart_line_id: ids.line, quantity: 1 }],
    destination: { type: "pickup", location_id: "0d4f6a8c-2e1b-4c3d-9a5e-7f9b1d3c5e7a" },
    shipping: { type: "selected", shipping_rate_id: "aa785c79-bd77-423a-b405-03c98a81d379" },
    timing: { type: "window", window: { from: 1_800_000_000_000, to: 1_800_003_600_000 } },
  };
  let version = 1_700_000_000_001;
  const calls = recordFetch(context, (call) => {
    version += 1;
    return cartRecord({ lines: [productLine], deliveries: call.body.deliveries ?? [], updated_at: version });
  });
  const { store, cart } = storeWithCart();
  await cart.setDeliveries({ deliveries: [delivery] });
  assert.deepEqual(cart.cart.get().deliveries, [delivery]);
  await cart.setDeliveries({ deliveries: [] });
  await cart.setBillingAddress({ billing_address: null });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["PUT", `/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}`, { expected_updated_at: 1_700_000_000_001, market_id: ids.market, deliveries: [delivery] }],
    ["PUT", `/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}`, { expected_updated_at: 1_700_000_000_002, market_id: ids.market, deliveries: [] }],
    ["PUT", `/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}`, { expected_updated_at: 1_700_000_000_003, market_id: ids.market, billing_address: null }],
  ]);
});

test("promotion codes come from the reviewed quote with each code's state, drop with a language change, and are only sent when the buyer sets them", async (context) => {
  const promotions = [
    { promotion_id: "promotion", promotion_key: "spring", activation: { type: "code", promotion_code_id: "code", code: "SAVE10" } },
    { promotion_id: "automatic-promotion", promotion_key: "over-100", activation: { type: "automatic" } },
  ];
  const promotion_codes = [
    { promotion_code_id: "code", code: "SAVE10", promotion_id: "promotion", state: "applied" },
    { promotion_code_id: "stopped-code", code: "WELCOME5", promotion_id: "stopped-promotion", state: "stopped" },
    { promotion_code_id: "idle-code", code: "SHIPFREE", promotion_id: "idle-promotion", state: "not_applied" },
  ];
  const calls = recordFetch(context, (call) => call.path.endsWith("/quote") ? quoteRecord({ promotions, promotion_codes }) : cartRecord({ lines: [productLine], updated_at: 1_700_000_000_002 }));
  const { store, cart } = storeWithCart();
  assert.deepEqual(cart.promotion_codes.get(), []);
  await cart.quote();
  assert.deepEqual(cart.promotion_codes.get(), promotion_codes);
  assert.deepEqual(cart.promotion_codes.get().map(({ code, state }) => [code, state]), [["SAVE10", "applied"], ["WELCOME5", "stopped"], ["SHIPFREE", "not_applied"]]);
  store.setContext({ locale: "de" });
  assert.equal(cart.quote_result.get(), null);
  assert.deepEqual(cart.promotion_codes.get(), []);
  await cart.quote();
  assert.deepEqual(cart.promotion_codes.get(), promotion_codes);
  await cart.setBillingAddress({ billing_address: null });
  assert.equal(cart.quote_result.get(), null);
  await cart.setPromotionCodes({ promotion_codes: [] });
  const puts = calls.filter((call) => call.method === "PUT");
  assert.equal(Object.hasOwn(puts[0].body, "promotion_codes"), false);
  assert.deepEqual(puts[1].body, { expected_updated_at: 1_700_000_000_002, market_id: ids.market, promotion_codes: [] });
  const quotes = calls.filter((call) => call.path.endsWith("/quote"));
  assert.deepEqual(
    quotes.map((call) => [call.query, call.body, call.headers.has("x-arky-locale")]),
    [
      [{ sales_channel_id: ids.channel, market_id: ids.market, language: "en" }, {}, false],
      [{ sales_channel_id: ids.channel, market_id: ids.market, language: "de" }, {}, false],
    ],
  );
});

test("a load started while a cart is being created or a line is being added waits for that change, and the store keeps the new cart and its line", async (context) => {
  const writes = [gate(), gate()];
  let saved = null;
  const calls = recordFetch(context, async (call) => {
    if (call.method === "GET") return saved;
    const write = writes[call.path.endsWith("/lines") ? 1 : 0];
    write.enter();
    await write.waiting;
    if (call.path.endsWith("/lines")) {
      saved = cartRecord({ lines: [productLine], updated_at: 1_700_000_000_002 });
      return saved;
    }
    saved = cartRecord();
    return { type: "created", cart: saved, recovery_token: `token-${ids.cart}` };
  });
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, locale: "en", market: "market-a", sessionStorage: visitorStorage() });
  const cart = store.commerce.cart(scope);

  const creating = cart.create({ id: ids.cart });
  await writes[0].started;
  const loadDuringCreate = cart.load();
  writes[0].release();
  await creating;
  assert.equal((await loadDuringCreate)?.id, ids.cart);
  assert.equal(cart.cart.get()?.id, ids.cart);

  const adding = cart.addLine(productLine);
  await writes[1].started;
  const loadDuringAdd = cart.load();
  writes[1].release();
  assert.deepEqual((await adding).lines, [productLine]);
  assert.deepEqual((await loadDuringAdd)?.lines, [productLine]);
  assert.deepEqual(cart.cart.get()?.lines, [productLine]);
  assert.equal(cart.status.get().loading, false);

  const path = `/v1/spaces/${ids.space}/carts`;
  assert.deepEqual(calls.map((call) => [call.method, call.path]), [
    ["POST", path],
    ["GET", `${path}/${ids.cart}`],
    ["POST", `${path}/${ids.cart}/lines`],
    ["GET", `${path}/${ids.cart}`],
  ]);
});

test("a load goes on when the change it waited for was refused", async (context) => {
  const write = gate();
  const kept = cartRecord({ updated_at: 1_700_000_000_005 });
  recordFetch(context, async (call) => {
    if (call.method === "GET") return kept;
    if (call.path.endsWith("/carts")) return { type: "created", cart: cartRecord(), recovery_token: `token-${ids.cart}` };
    write.enter();
    await write.waiting;
    return errorResponse(409, "GENERAL.CONFLICT", "The cart changed; reload it");
  });
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, locale: "en", market: "market-a", sessionStorage: visitorStorage() });
  const cart = store.commerce.cart(scope);
  await cart.create({ id: ids.cart });
  const refused = assert.rejects(cart.addLine(productLine), (error) => error.code === "GENERAL.CONFLICT");
  await write.started;
  const loading = cart.load();
  write.release();
  await refused;
  assert.deepEqual(await loading, kept);
  assert.deepEqual(cart.cart.get(), kept);
});

test("a market change clears the selected cart view, and a late read for the old market can't reset the new load", async (context) => {
  const otherMarketId = "d28e4a91-7b3c-4f06-9a5d-3e1c8b0f2d74";
  const reads = new Map([[ids.cart, gate()], [ids.otherCart, gate()]]);
  const calls = recordFetch(context, async (call) => {
    if (call.path.endsWith("/markets/by-key/market-a")) return marketRecord("market-a");
    if (call.path.endsWith("/markets/by-key/market-b")) return { ...marketRecord("market-b"), id: otherMarketId };
    if (call.path === `/v1/spaces/${ids.space}/carts`) {
      const id = call.body.id;
      return { type: "created", cart: cartRecord({ id, market_id: call.body.market_id }), recovery_token: `token-${id}` };
    }
    const id = call.path.split("/").at(-1);
    reads.get(id).enter();
    await reads.get(id).waiting;
    return cartRecord({ id, market_id: id === ids.otherCart ? otherMarketId : ids.market });
  }, { answerMarkets: false });
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, locale: "en", market: "market-a", sessionStorage: visitorStorage() });
  const cart = store.commerce.cart(scope);
  await cart.create({ id: ids.cart });
  store.setContext({ market: "market-b" });
  const otherMarket = store.commerce.cart(scope);
  assert.notEqual(otherMarket, cart);
  await otherMarket.create({ id: ids.otherCart });
  store.setContext({ market: "market-a" });
  const first = cart.load();
  const rejected = assert.rejects(first, /changed during the cart operation/);
  await reads.get(ids.cart).started;
  store.setContext({ market: "market-b" });
  assert.equal(cart.cart.get(), null);
  const second = otherMarket.load();
  await reads.get(ids.otherCart).started;
  reads.get(ids.cart).release();
  await rejected;
  assert.equal(cart.cart.get(), null);
  assert.equal(otherMarket.status.get().loading, true);
  assert.equal(otherMarket.status.get().error, null);
  reads.get(ids.otherCart).release();
  assert.equal((await second).id, ids.otherCart);
  assert.equal(otherMarket.cart.get().id, ids.otherCart);
  assert.equal(otherMarket.status.get().loading, false);
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body?.market_id ?? null, call.headers.has("x-arky-market")]), [
    ["GET", `/v1/spaces/${ids.space}/markets/by-key/market-a`, null, false],
    ["POST", `/v1/spaces/${ids.space}/carts`, ids.market, false],
    ["GET", `/v1/spaces/${ids.space}/markets/by-key/market-b`, null, false],
    ["POST", `/v1/spaces/${ids.space}/carts`, otherMarketId, false],
    ["GET", `/v1/spaces/${ids.space}/markets/by-key/market-a`, null, false],
    ["GET", `/v1/spaces/${ids.space}/carts/${ids.cart}`, null, false],
    ["GET", `/v1/spaces/${ids.space}/markets/by-key/market-b`, null, false],
    ["GET", `/v1/spaces/${ids.space}/carts/${ids.otherCart}`, null, false],
  ]);
});

test("the market changes while a cart has items, the view clears, and the space has no sales channel to switch", () => {
  const { store, cart } = storeWithCart();
  for (const removed of ["setSalesChannel", "getSalesChannel", "sales_channel_key"]) assert.equal(removed in store, false, removed);
  store.setContext({ market: "market-b" });
  assert.equal(store.getMarket(), "market-b");
  assert.equal(cart.cart.get(), null);
  assert.equal(cart.item_count.get(), 0);
});

for (const change of ["buyer", "language"]) {
  test(`a quote finishing after a ${change} change can't become the reviewed quote`, async (context) => {
    const quote = gate();
    const calls = recordFetch(context, async (call) => {
      if (call.path === `/v1/spaces/${ids.space}/auth/anonymous`) return otherBuyer();
      quote.enter();
      await quote.waiting;
      return quoteRecord();
    });
    const { store, cart } = storeWithCart();
    const pending = cart.quote();
    const rejected = assert.rejects(pending, change === "buyer" ? /changed during the cart operation/ : /language changed while quoting/);
    await quote.started;
    if (change === "buyer") await store.auth.openAnonymous({ type: "checkout" });
    else store.setContext({ locale: "de" });
    quote.release();
    await rejected;
    assert.equal(cart.quote_result.get(), null);
    assert.equal(cart.status.get().fetching_quote, false);
    if (change === "buyer") {
      assert.equal(cart.cart.get(), null);
      assert.equal(cart.status.get().quote_error, null);
    } else {
      assert.equal(cart.cart.get().id, ids.cart);
      assert.equal(cart.status.get().quote_error.code, "context_changed");
      assert.match(cart.status.get().quote_error.message, /language changed while quoting/);
    }
    assert.equal(calls.filter((call) => call.path.endsWith("/carts/accept")).length, 0);
  });
}

test("a buyer or market change leaves an unresolved checkout request byte for byte, and another buyer never sees it", async (context) => {
  const durable = new MemoryStorage();
  installGlobal(context, "window", globalThis);
  installGlobal(context, "localStorage", durable);
  installGlobal(context, "navigator", { locks: new ExclusiveLockManager() });
  const calls = recordFetch(context, (call) => {
    if (call.path === `/v1/spaces/${ids.space}/auth/anonymous`) return otherBuyer();
    assert.equal(call.path, "/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/accept");
    throw new TypeError("response lost");
  });
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, locale: "en", market: "market-a", sessionStorage: visitorStorage() });
  const scoped = store.commerce.cart(scope);
  const request = checkoutRequest();
  await store.arky.commerce.cart.retainCheckout({ space_id: ids.space, ...request, scope });
  await assert.rejects(store.arky.commerce.cart.recoverCheckout({ space_id: ids.space, scope }), /response lost/);
  const pending = await store.arky.commerce.cart.pendingCheckout({ space_id: ids.space, scope });
  assert.deepEqual(pending, storedCheckoutRequest(request));
  const key = `arky:cart-checkout:v7:${encodeURIComponent(`client:${storefrontIdentity.spaceId}`)}:${encodeURIComponent("identity|")}`;
  const retained = durable.getItem(key);
  assert.ok(retained);
  store.setContext({ market: "market-b" });
  await store.auth.openAnonymous({ type: "checkout" });
  assert.equal(scoped.cart.get(), null);
  assert.equal(durable.getItem(key), retained);
  assert.equal(await store.commerce.cart(scope).pendingCheckout(), null);
  store.setContext({ market: "market-a" });
  assert.equal(await scoped.pendingCheckout(), null);
  assert.equal(durable.getItem(key), retained);
  assert.equal(calls.filter((call) => call.path.endsWith("/carts/accept")).length, 1);
});

test("initialized cart and confirmation calls send StorefrontScope query params and clean server bodies", async (context) => {
  const confirmationId = "6b2d8f14-3a97-4c5e-b1f0-9d7e2a4c6b38";
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith("/quote")) return quoteRecord({ language: "en" });
    if (call.path.endsWith("/future-delivery-quote")) return [];
    if (call.path.endsWith("/confirmation/precheck")) return { id: confirmationId };
    if (call.path.endsWith("/confirmation/review")) return { confirmation: { id: confirmationId }, quote: quoteRecord({ language: "en" }) };
    if (call.path.endsWith("/confirmation/challenges")) return { id: confirmationId };
    if (call.path.endsWith("/confirmation/code")) return { id: confirmationId };
    if (call.path.includes("/carts/links/")) return {};
    if (call.path.endsWith("/carts/accept")) return placedAcceptance();
    if (call.path.includes("/orders/")) return placedOrder();
    return cartRecord({ lines: [productLine], updated_at: 1_700_000_000_002 });
  });
  const store = initialize(storefrontIdentity, {
    ...fixedIdFactories,
    apiUrl,
    locale: "en",
    market: "market-a",
    sessionStorage: visitorStorage(),
  });
  const cart = store.commerce.cart(scope);
  cart.cart.set(cartRecord({ lines: [productLine] }));
  await cart.setBillingAddress({ billing_address: null });
  await cart.quote({ contact_email: "ana@example.test" });
  const deliveryChoice = [{ cart_line_id: ids.line, deliveries: [] }];
  await cart.quoteFutureDeliveries({ subscriptions: deliveryChoice });
  await store.arky.commerce.cart.precheck({ space_id: ids.space, id: ids.cart, market_id: ids.market, phone: null, email: "ana@example.test" });
  await store.arky.commerce.cart.review({
    space_id: ids.space,
    id: ids.cart,
    market_id: ids.market,
    expected_updated_at: 1_700_000_000_002,
    presentation_digest: "d".repeat(64),
    language: "en",
    phone: null,
    email: "ana@example.test",
  });
  await store.arky.commerce.cart.issueCode({
    space_id: ids.space,
    id: ids.cart,
    market_id: ids.market,
    confirmation_id: confirmationId,
    method: { type: "email_code" },
    language: "en",
  });
  await store.arky.commerce.cart.proveCode({
    space_id: ids.space,
    id: ids.cart,
    market_id: ids.market,
    confirmation_id: confirmationId,
    code: "123456",
    continuation: null,
  });
  await store.arky.commerce.cart.acceptLink({
    space_id: ids.space,
    token: "link-token",
    sales_channel_id: ids.channel,
    market_id: ids.market,
    continuation: null,
    order_id: ids.order,
    order_token: factoryOrderToken,
    expected_updated_at: 1_700_000_000_002,
    presentation_digest: "d".repeat(64),
    language: "en",
    purchase_order: { type: "none" },
    payment: { type: "free" },
  });
  await store.arky.commerce.cart.checkout({
    space_id: ids.space,
    ...checkoutRequest(),
    order_id: ids.order,
    order_token: factoryOrderToken,
    language: "en",
    market_id: ids.market,
  });
  const scopeCalls = calls.filter((call) => call.path.includes("/carts"));
  for (const call of scopeCalls) {
    assert.equal(call.query.sales_channel_id, ids.channel, call.path);
  }
  const quoteCall = calls.find((call) => call.path.endsWith("/quote"));
  assert.deepEqual(quoteCall.query, { sales_channel_id: ids.channel, market_id: ids.market, language: "en" });
  assert.deepEqual(quoteCall.body, { contact_email: "ana@example.test" });
  const futureQuoteCall = calls.find((call) => call.path.endsWith("/future-delivery-quote"));
  assert.deepEqual(futureQuoteCall.query, { sales_channel_id: ids.channel, market_id: ids.market, language: "en" });
  assert.deepEqual(futureQuoteCall.body, { subscriptions: deliveryChoice });
  assert.equal("language" in futureQuoteCall.body, false);
  const precheckCall = calls.find((call) => call.path.endsWith("/confirmation/precheck"));
  assert.deepEqual(precheckCall.query, { sales_channel_id: ids.channel, market_id: ids.market, language: "en" });
  assert.deepEqual(precheckCall.body, { phone: null, email: "ana@example.test" });
  const reviewCall = calls.find((call) => call.path.endsWith("/confirmation/review"));
  assert.equal("market_id" in reviewCall.body, false);
  const challengeCall = calls.find((call) => call.path.endsWith("/confirmation/challenges"));
  assert.equal("market_id" in challengeCall.body, false);
  const codeCall = calls.find((call) => call.path.endsWith("/confirmation/code"));
  assert.equal("market_id" in codeCall.body, false);
  const acceptCall = calls.find((call) => call.path.endsWith("/carts/accept"));
  assert.deepEqual(acceptCall.query, { sales_channel_id: ids.channel, market_id: ids.market, language: "en" });
  assert.equal("sales_channel_id" in acceptCall.body, false);
  assert.equal("market_id" in acceptCall.body, false);
  assert.equal("language" in acceptCall.body, false);
});
