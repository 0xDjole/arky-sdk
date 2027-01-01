import assert from "node:assert/strict";
import test from "node:test";
import { CartError, createArky, initialize } from "../dist/index.js";
import {
  apiUrl,
  cartRecord,
  errorResponse,
  ids,
  idFactories,
  marketRecord,
  storefrontIdentity,
  recordFetch,
  SessionStorage,
  visitorSession,
  visitorStorage,
} from "./helpers/arky-fixtures.mjs";

const clientBase = `/v1/spaces/${ids.space}`;
const user = { type: "identity" };
const germany = "1f0a4c7e-8b32-4d59-a6e1-3c9d7b5f2e80";
const austria = "7d2e9b41-6c05-4a38-9f7e-5b1c8d3a6f92";
const marketIds = { de: germany, at: austria };

function storefront(storage, options = {}) {
  return initialize(storefrontIdentity, { ...idFactories, apiUrl, locale: "en", market: "de", sessionStorage: storage, ...options });
}

function marketServer(context, respond = () => { throw new Error("Unexpected request"); }) {
  return recordFetch(context, (call) => {
    const key = call.path.match(new RegExp(`^${clientBase}/markets/by-key/(.+)$`))?.[1];
    if (key) return marketRecord(key, { id: marketIds[key] });
    if (call.path === `${clientBase}/carts`) {
      return {
        type: "created",
        cart: cartRecord({ id: call.body.id, party: call.body.party, market_id: call.body.market_id }),
        recovery_token: `token-${call.body.id}`,
      };
    }
    return respond(call);
  }, { answerMarkets: false });
}

test("an initialized client's cart names the context market's id, read once per market key, with no x-arky-market header", async (context) => {
  const storage = visitorStorage();
  const calls = marketServer(context);
  const api = storefront(storage);
  const companyLocationBuyer = { type: "company_location", company_location_id: ids.companyLocation, purchase_order: { type: "none" } };
  await api.commerce.cart({ party: user }).create({ id: ids.cart });
  await api.commerce.cart({ party: companyLocationBuyer }).create({ id: ids.otherCart });
  api.setContext({ market: "at" });
  await api.commerce.cart({ party: user }).create({ id: ids.thirdCart });
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body?.market_id ?? null, call.headers.get("x-arky-market")]), [
    ["GET", `${clientBase}/markets/by-key/de`, null, null],
    ["POST", `${clientBase}/carts`, germany, null],
    ["POST", `${clientBase}/carts`, germany, null],
    ["GET", `${clientBase}/markets/by-key/at`, null, null],
    ["POST", `${clientBase}/carts`, austria, null],
  ]);
  const selected = storage.keys("arky:selected-cart:v3:");
  assert.equal(selected.length, 3);
  assert.equal(selected.filter((key) => key.includes(`:${germany}:identity`)).length, 1);
  assert.equal(selected.filter((key) => key.includes(`:${germany}:${encodeURIComponent(`company_location:${ids.companyLocation}`)}`)).length, 1);
  assert.equal(selected.filter((key) => key.includes(`:${austria}:identity`)).length, 1);
});

test("two concurrent carts share one market read, and a failed read is tried again", async (context) => {
  let refuse = true;
  let reads = 0;
  const calls = recordFetch(context, (call) => {
    if (call.path.startsWith(`${clientBase}/markets/by-key/`)) {
      reads += 1;
      if (refuse) return errorResponse(503, "GENERAL.UNAVAILABLE", "Unavailable");
      return marketRecord("de", { id: germany });
    }
    return { type: "created", cart: cartRecord({ id: call.body.id, party: call.body.party, market_id: call.body.market_id }), recovery_token: "token" };
  }, { answerMarkets: false });
  const api = storefront(visitorStorage());
  await assert.rejects(api.commerce.cart({ party: user }).create({ id: ids.cart }), (error) => error.statusCode === 503);
  assert.equal(calls.filter((call) => call.path === `${clientBase}/carts`).length, 0);
  refuse = false;
  reads = 0;
  await Promise.all([
    api.commerce.cart({ party: user }).create({ id: ids.cart }),
    api.commerce.cart({ party: { type: "company_location", company_location_id: ids.companyLocation, purchase_order: { type: "none" } } }).create({ id: ids.otherCart }),
  ]);
  assert.equal(reads, 1);
});

test("a market read that answers another key, or a cart created in another market, is never selected", async (context) => {
  const storage = visitorStorage();
  recordFetch(context, () => marketRecord("other"), { answerMarkets: false });
  await assert.rejects(storefront(storage).commerce.cart({ party: user }).create({ id: ids.cart }), (error) => error instanceof CartError && error.code === "answer_mismatch");
  context.mock.restoreAll();
  recordFetch(context, (call) => {
    if (call.path.startsWith(`${clientBase}/markets/by-key/`)) return marketRecord("de", { id: germany });
    return { type: "created", cart: cartRecord({ id: call.body.id, market_id: austria }), recovery_token: "token" };
  }, { answerMarkets: false });
  await assert.rejects(storefront(storage).commerce.cart({ party: user }).create({ id: ids.cart }), /different market/);
  assert.deepEqual(storage.keys("arky:selected-cart:v3:"), []);
  assert.deepEqual(storage.keys("arky:cart-token:v1:"), []);
});

test("without a market in context, create refuses before sending, since a cart names its market", async (context) => {
  const calls = marketServer(context);
  const api = storefront(visitorStorage(), { market: undefined });
  await assert.rejects(api.commerce.cart({ party: user }).create({ id: ids.cart }), (error) => error instanceof CartError && error.code === "not_ready");
  assert.equal(calls.length, 0);
});

test("a reorder builds its cart in the passed market", async (context) => {
  const calls = marketServer(context, (call) => {
    assert.equal(call.path, `${clientBase}/carts/reorder`);
    return { cart: { type: "created", cart: cartRecord({ id: call.body.id, market_id: call.body.market_id }), recovery_token: "token" }, left_out: [] };
  });
  const client = createArky({ ...idFactories, apiUrl, sessionStorage: visitorStorage() });
  await client.commerce.cart.reorder({ space_id: ids.space, sales_channel_id: ids.channel, id: ids.otherCart, order_id: ids.order, party: user, market_id: germany });
  assert.deepEqual(calls.at(-1).query, { sales_channel_id: ids.channel, market_id: germany });
  assert.deepEqual(calls.at(-1).body, { id: ids.otherCart, order_id: ids.order, party: user, market_id: germany, place_of_sale: { type: "none" } });
});

test("a reorder with an API token names its channel, market and language in the query, and the Server's refusal comes back", async (context) => {
  const calls = recordFetch(context, () => errorResponse(403, "GENERAL.FORBIDDEN", "Forbidden"));
  const client = createArky({ apiUrl, apiToken: `arky_api_${"a".repeat(42)}A` });
  await assert.rejects(
    client.commerce.cart.reorder({ space_id: ids.space, sales_channel_id: ids.channel, id: ids.otherCart, order_id: ids.order, party: user, market_id: germany, language: "de" }),
    (error) => error.statusCode === 403 && error.code === "GENERAL.FORBIDDEN",
  );
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.query, call.body]), [
    ["POST", `${clientBase}/carts/reorder`, { sales_channel_id: ids.channel, market_id: germany, language: "de" }, { id: ids.otherCart, order_id: ids.order, party: user, market_id: germany, place_of_sale: { type: "none" } }],
  ]);
});

test("the current cart of one market is another market's empty slot, and a merged cart in another market is dropped", async (context) => {
  const storage = visitorStorage();
  const records = new Map();
  const calls = marketServer(context, (call) => records.get(call.path.split("/").at(-1)));
  const api = storefront(storage);
  await api.commerce.cart({ party: user }).create({ id: ids.cart });
  records.set(ids.cart, cartRecord({ id: ids.cart, market_id: germany }));
  assert.equal((await api.commerce.cart({ party: user }).load()).id, ids.cart);
  api.setContext({ market: "at" });
  assert.equal(await api.commerce.cart({ party: user }).load(), null);
  api.setContext({ market: "de" });
  records.set(ids.cart, cartRecord({ id: ids.cart, market_id: germany, status: { type: "merged", target_cart_id: ids.otherCart } }));
  records.set(ids.otherCart, cartRecord({ id: ids.otherCart, market_id: austria }));
  assert.equal(await api.commerce.cart({ party: user }).load(), null);
  assert.deepEqual(storage.keys("arky:selected-cart:v3:"), []);
  assert.equal(calls.filter((call) => call.path === `${clientBase}/carts/${ids.otherCart}`).length, 1);
});

test("a cart update names the market it moves to and carries each line with its price and its records", async (context) => {
  const line = { id: ids.line, price_id: ids.price, record_ids: [ids.submission], type: { type: "product", variant_id: ids.variant, quantity: 1 } };
  const calls = recordFetch(context, () => cartRecord());
  const client = createArky({ ...idFactories, apiUrl, sessionStorage: visitorStorage() });
  await client.commerce.cart.update({
    space_id: ids.space,
    id: ids.cart,
    expected_updated_at: 2,
    market_id: austria,
    lines: [line],
  });
  assert.deepEqual(calls[0].body, {
    expected_updated_at: 2,
    market_id: austria,
    lines: [line],
  });
});

test("the space makes its cart in the current market through the same read", async (context) => {
  const calls = marketServer(context);
  const arky = initialize(storefrontIdentity, { ...idFactories, apiUrl, locale: "en", market: "de", sessionStorage: visitorStorage() });
  const scope = { party: user };
  const german = arky.commerce.cart(scope);
  const created = await german.create({ id: ids.cart });
  assert.equal(created.market_id, germany);
  arky.setContext({ market: "at" });
  const austrian = arky.commerce.cart(scope);
  assert.notEqual(austrian, german);
  assert.deepEqual(austrian.scope, german.scope);
  assert.equal((await austrian.create({ id: ids.otherCart })).market_id, austria);
  assert.deepEqual(calls.filter((call) => call.method === "POST").map((call) => [call.body.id, call.body.market_id]), [
    [ids.cart, germany],
    [ids.otherCart, austria],
  ]);
});

test("a_market_change_while_the_anonymous_session_opens_reuses_it", async (context) => {
  let release;
  const held = new Promise((resolve) => {
    release = resolve;
  });
  let markStarted;
  const started = new Promise((resolve) => {
    markStarted = resolve;
  });
  const calls = recordFetch(context, async (call) => {
    if (call.path !== `/v1/spaces/${ids.space}/auth/anonymous`) throw new Error(`Unexpected request ${call.path}`);
    markStarted();
    await held;
    return visitorSession(ids.user, ids.session);
  });
  const api = storefront(new SessionStorage());
  const first = api.auth.openAnonymous({ type: "checkout" });
  await started;
  api.setContext({ market: "at" });
  const second = api.auth.openAnonymous({ type: "checkout" });
  release();
  const [answered, reused] = await Promise.all([first, second]);
  assert.equal(reused.id, answered.id);
  assert.equal(api.getMarket(), "at");
  assert.deepEqual(calls.map((call) => [call.path, call.headers.get("authorization")]), [[`/v1/spaces/${ids.space}/auth/anonymous`, null]]);
});

test("a client cart names its place of sale only when the page names one, on create, reorder and update", async (context) => {
  const place = { type: "location", location_id: "9b3e1d57-2c84-4a06-8f1e-6d2a7c0b3e95" };
  const calls = marketServer(context, (call) => {
    if (call.path === `${clientBase}/carts/reorder`) {
      return { cart: { type: "created", cart: cartRecord({ id: call.body.id, market_id: call.body.market_id }), recovery_token: "token" }, left_out: [] };
    }
    return cartRecord({ updated_at: 1_700_000_000_002, place_of_sale: call.body.place_of_sale ?? { type: "none" } });
  });
  const api = createArky({ ...idFactories, apiUrl, sessionStorage: visitorStorage() });
  await api.commerce.cart.create({ space_id: ids.space, sales_channel_id: ids.channel, id: ids.cart, party: user, market_id: germany, place_of_sale: place });
  await api.commerce.cart.create({ space_id: ids.space, sales_channel_id: ids.channel, id: ids.otherCart, party: user, market_id: germany });
  await api.commerce.cart.reorder({ space_id: ids.space, sales_channel_id: ids.channel, id: ids.thirdCart, order_id: ids.order, party: user, market_id: germany, place_of_sale: { type: "none" } });
  await api.commerce.cart.update({ space_id: ids.space, id: ids.cart, expected_updated_at: 1_700_000_000_001, place_of_sale: place });
  const writes = calls.filter((call) => call.method !== "GET");
  assert.deepEqual(writes.map((call) => [call.method, call.path]), [
    ["POST", `${clientBase}/carts`],
    ["POST", `${clientBase}/carts`],
    ["POST", `${clientBase}/carts/reorder`],
    ["PUT", `${clientBase}/carts/${ids.cart}`],
  ]);
  assert.deepEqual(writes[0].query, { sales_channel_id: ids.channel, market_id: germany });
  assert.deepEqual(writes[0].body, { id: ids.cart, party: user, market_id: germany, place_of_sale: place });
  assert.deepEqual(writes[1].body, { id: ids.otherCart, party: user, market_id: germany, place_of_sale: { type: "none" } });
  assert.deepEqual(writes[2].query, { sales_channel_id: ids.channel, market_id: germany });
  assert.deepEqual(writes[2].body, { id: ids.thirdCart, order_id: ids.order, party: user, market_id: germany, place_of_sale: { type: "none" } });
  assert.deepEqual(writes[3].body, { expected_updated_at: 1_700_000_000_001, place_of_sale: place });
});
