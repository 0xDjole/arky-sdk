import assert from "node:assert/strict";
import test from "node:test";

import { initialize } from "../dist/index.js";
import {
  apiUrl,
  cartRecord,
  checkoutRequest,
  storedCheckoutRequest,
  authToken,
  errorResponse,
  factoryId,
  ids,
  idFactories,
  idSequence,
  installGlobal,
  marketRecord,
  storefrontIdentity,
  quoteRecord,
  recordFetch,
  signedInStorage,
  visitorSession,
  visitorStorage,
} from "./helpers/arky-fixtures.mjs";
import { ExclusiveLockManager, MemoryStorage } from "./helpers/durable-request-fixtures.mjs";

const user = { type: "identity" };
const profileA = "1b3d5f7a-9c2e-4a6b-8d0f-2e4a6c8e0b1d";
const profileB = "7c9e1a3b-5d7f-4b2a-9e4c-6a8c0e2a4b6d";
const otherVariant = "4e6a8c0d-2b4f-4c6e-8a0c-2e4a6c8e0a2c";
const otherProduct = "8a0c2e4a-6c8e-4a2c-9e6a-0c2e4a6c8e0a";
const addressA = { name: "Ana", company: null, street1: "Main 1", street2: null, city: "Zagreb", state: null, postal_code: "10000", country: "HR", phone: null, email: "ana@example.test" };
const addressB = { ...addressA, street1: "Side 2" };

function productLine(id, variantId, quantity = 1) {
  return { id, record_ids: [], type: { type: "product", price_id: ids.price, product_id: ids.product, variant_id: variantId, quantity } };
}

function productInput(variantId, quantity = 1) {
  return { record_ids: [], type: { type: "product", price_id: ids.price, variant_id: variantId, quantity } };
}

function quoteLine(lineId, productId, variantId, profile) {
  return {
    type: "product",
    line_id: lineId,
    product_id: productId,
    product: { id: productId, key: `product-${productId.slice(0, 4)}` },
    variant_id: variantId,
    shipping_profile_id: profile,
    quantity: 1,
    record_ids: [],
    forms: [],
    sku: { type: "none" },
    price: { type: "listed", price_id: ids.price },
    compare_at: null,
    fulfillment: profile === null ? { type: "none" } : { type: "physical", inventory_requirements: [], without_stock: { type: "sold" } },
    grant_draws: [],
    allocations: [],
    awaiting_tax: [],
    totals: { subtotal: 2500, discount: 0, tax: 0, total: 2500 },
  };
}

function store(createId = idFactories.createId) {
  return initialize(storefrontIdentity, { ...idFactories, createId, apiUrl, locale: "en", market: "hrv", sessionStorage: visitorStorage() });
}

test("commerce.cart gives one cart store per buyer, each with its own state", async (context) => {
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts") {
      return { type: "created", cart: cartRecord({ id: call.body.id, party: call.body.party }), recovery_token: `token-${call.body.id}` };
    }
    throw new Error(`Unexpected request ${call.path}`);
  });
  const arky = store(idSequence(factoryId(1), factoryId(2)));
  const retail = arky.commerce.cart({ party: user });
  const company = arky.commerce.cart({ party: { type: "company", company_id: ids.company, purchase_order: { type: "none" } } });
  assert.equal(arky.commerce.cart({}), retail);
  assert.notEqual(company, retail);
  assert.deepEqual(retail.scope, { party: user });

  assert.equal((await retail.ensure()).id, factoryId(1));
  assert.equal((await company.ensure()).id, factoryId(2));
  assert.equal(retail.cart.get().id, factoryId(1));
  assert.equal(company.cart.get().party.type, "company");
  assert.equal((await retail.ensure()).id, factoryId(1));
  assert.deepEqual(calls.map((call) => [call.body.id, call.body.party.type]), [
    [factoryId(1), "identity"],
    [factoryId(2), "company"],
  ]);
});

test("ensure keeps its cart id across a lost answer and loads an existing cart first", async (context) => {
  let lose = true;
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts") {
      if (lose) {
        lose = false;
        throw new TypeError("Lost response");
      }
      return { type: "created", cart: cartRecord({ id: call.body.id }), recovery_token: "token" };
    }
    if (call.path === `/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${factoryId(1)}`) return cartRecord({ id: factoryId(1) });
    throw new Error(`Unexpected request ${call.path}`);
  });
  const arky = store(idSequence(factoryId(1)));
  const cart = arky.commerce.cart({ party: user });
  await assert.rejects(cart.ensure(), /Lost response/);
  assert.equal((await cart.ensure()).id, factoryId(1));
  cart.reset();
  assert.equal(cart.cart.get(), null);
  assert.equal((await cart.ensure()).id, factoryId(1));
  assert.deepEqual(calls.map((call) => [call.method, call.path]), [
    ["POST", "/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts"],
    ["POST", "/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts"],
    ["GET", `/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${factoryId(1)}`],
  ]);
  assert.equal(calls[0].body.id, calls[1].body.id);
});

test("addLine takes its line id from the factory when none is given", async (context) => {
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts") return { type: "created", cart: cartRecord(), recovery_token: "token" };
    return cartRecord({ updated_at: 1_700_000_000_002, lines: [productLine(call.body.line.id, ids.variant)] });
  });
  const arky = store(idSequence(factoryId(5)));
  const cart = arky.commerce.cart({ party: user });
  await cart.create({ id: ids.cart });
  await cart.addLine(productInput(ids.variant));
  assert.deepEqual(calls[1].body.line, { id: factoryId(5), record_ids: [], type: { type: "product", price_id: ids.price, variant_id: ids.variant, quantity: 1 } });
  assert.equal(cart.item_count.get(), 1);
});

test("a cart write whose answer is lost drops the cart view, so ensure reads the cart again and the next write sends its current version", async (context) => {
  let server = cartRecord();
  let lose = true;
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts") return { type: "created", cart: server, recovery_token: "token" };
    if (call.method === "POST" && call.path === `/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}/lines`) {
      server = { ...server, updated_at: server.updated_at + 1, lines: [productLine(call.body.line.id, ids.variant)] };
      if (lose) {
        lose = false;
        throw new TypeError("Lost response");
      }
      return server;
    }
    if (call.method === "GET" && call.path === `/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}`) return server;
    if (call.method === "PUT" && call.path === `/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}`) {
      if (call.body.expected_updated_at !== server.updated_at) return errorResponse(409, "GENERAL.CONFLICT", "The cart changed");
      server = { ...server, updated_at: server.updated_at + 1, lines: [productLine(factoryId(1), ids.variant, 2)] };
      return server;
    }
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  });
  const arky = store(idSequence(factoryId(1)));
  const scoped = arky.commerce.cart({ party: user });
  await scoped.create({ id: ids.cart });

  await assert.rejects(scoped.addLine(productInput(ids.variant)), /Lost response/);
  assert.equal(scoped.cart.get(), null);
  assert.equal(scoped.quote_result.get(), null);
  assert.equal(scoped.status.get().error.code, "network");

  const fresh = await scoped.ensure();
  assert.equal(fresh.updated_at, 1_700_000_000_002);
  assert.deepEqual(fresh.lines.map((line) => line.id), [factoryId(1)]);
  await scoped.setProductQuantity({ cart_line_id: factoryId(1), quantity: 2 });
  assert.equal(scoped.cart.get().updated_at, 1_700_000_000_003);
  assert.equal(scoped.item_count.get(), 2);

  assert.deepEqual(calls.map((call) => [call.method, call.path]), [
    ["POST", "/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts"],
    ["POST", `/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}/lines`],
    ["GET", `/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}`],
    ["PUT", `/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}`],
  ]);
  assert.equal(calls[1].body.expected_updated_at, 1_700_000_000_001);
  assert.equal(calls[3].body.expected_updated_at, 1_700_000_000_002);
  assert.deepEqual(calls[3].body.lines, [{ id: factoryId(1), record_ids: [], type: { type: "product", price_id: ids.price, variant_id: ids.variant, quantity: 2 } }]);
});

test("a write refused for a changed cart drops the view too, while a refused input keeps it", async (context) => {
  let answer = "invalid";
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts") return { type: "created", cart: cartRecord(), recovery_token: "token" };
    if (call.method === "PUT" && call.path === `/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}`) {
      return answer === "invalid"
        ? errorResponse(400, "GENERAL.BAD_REQUEST", "Unknown promotion code")
        : errorResponse(409, "GENERAL.CONFLICT", "The cart changed");
    }
    if (call.method === "GET" && call.path === `/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}`) return cartRecord({ updated_at: 1_700_000_000_005 });
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  });
  const arky = store(idSequence());
  const scoped = arky.commerce.cart({ party: user });
  await scoped.create({ id: ids.cart });

  await assert.rejects(scoped.setPromotionCodes({ promotion_codes: ["NOPE"] }), /Unknown promotion code/);
  assert.deepEqual(scoped.status.get().error, { code: "GENERAL.BAD_REQUEST", message: "Unknown promotion code" });
  assert.equal(scoped.cart.get().updated_at, 1_700_000_000_001);
  assert.equal((await scoped.ensure()).updated_at, 1_700_000_000_001);

  answer = "conflict";
  await assert.rejects(scoped.setPromotionCodes({ promotion_codes: ["SAVE10"] }), /The cart changed/);
  assert.equal(scoped.cart.get(), null);
  assert.equal((await scoped.ensure()).updated_at, 1_700_000_000_005);
  assert.deepEqual(calls.map((call) => call.method), ["POST", "PUT", "PUT", "GET"]);
});

test("shipTo makes one delivery for each shipping profile and keeps a delivery's choice only for the same address", async (context) => {
  const lineA = ids.line;
  const lineB = ids.otherLine;
  let current = cartRecord({
    lines: [productLine(lineA, ids.variant, 2), productLine(lineB, otherVariant)],
    deliveries: [
      {
        id: ids.thirdCart,
        allocations: [{ type: "product", cart_line_id: lineA, quantity: 2 }],
        destination: { type: "delivery", address: addressA },
        shipping: { type: "selected", shipping_rate_id: ids.otherPaymentOption },
        timing: { type: "asap" },
      },
    ],
  });
  const quotes = [];
  const updates = [];
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts") return { type: "created", cart: current, recovery_token: "token" };
    if (call.path === `/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}/quote`) {
      quotes.push(call.path);
      return quoteRecord({ ready: false, lines: [quoteLine(lineA, ids.product, ids.variant, profileA), quoteLine(lineB, otherProduct, otherVariant, profileB)] });
    }
    if (call.method === "PUT" && call.path === `/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}`) {
      updates.push(call.body);
      current = { ...current, updated_at: current.updated_at + 1, deliveries: call.body.deliveries };
      return current;
    }
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  });
  const arky = store(idSequence(factoryId(1), factoryId(2)));
  const cart = arky.commerce.cart({ party: user });
  await cart.create({ id: ids.cart });

  await cart.shipTo({ destination: { type: "delivery", address: addressA } });
  assert.equal(calls.some((call) => call.path.includes("/variants/")), false, "the quote names each line's shipping profile, so no variant is read");
  assert.deepEqual(updates[0].deliveries, [
    {
      id: ids.thirdCart,
      allocations: [{ type: "product", cart_line_id: lineA, quantity: 2 }],
      destination: { type: "delivery", address: addressA },
      shipping: { type: "selected", shipping_rate_id: ids.otherPaymentOption },
      timing: { type: "asap" },
    },
    {
      id: factoryId(1),
      allocations: [{ type: "product", cart_line_id: lineB, quantity: 1 }],
      destination: { type: "delivery", address: addressA },
      shipping: { type: "unselected" },
      timing: { type: "asap" },
    },
  ]);

  await cart.shipTo({ destination: { type: "delivery", address: addressB } });
  assert.deepEqual(updates[1].deliveries.map((delivery) => [delivery.id, delivery.shipping, delivery.destination.address.street1]), [
    [ids.thirdCart, { type: "unselected" }, "Side 2"],
    [factoryId(1), { type: "unselected" }, "Side 2"],
  ]);
  assert.equal(updates.length, 2);
  assert.equal(quotes.length, 2);
  assert.equal(calls.some((call) => call.path.includes("/variants/")), false);
});

test("shipTo leaves a line the quote doesn't ship out of the deliveries and refuses a shipped line that names no shipping profile", async (context) => {
  const lineA = ids.line;
  const lineB = ids.otherLine;
  let lines = [quoteLine(lineA, ids.product, ids.variant, profileA), quoteLine(lineB, otherProduct, otherVariant, null)];
  let current = cartRecord({ lines: [productLine(lineA, ids.variant), productLine(lineB, otherVariant)], deliveries: [] });
  const updates = [];
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts") return { type: "created", cart: current, recovery_token: "token" };
    if (call.path === `/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}/quote`) return quoteRecord({ ready: false, lines });
    if (call.method === "PUT" && call.path === `/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}`) {
      updates.push(call.body);
      current = { ...current, updated_at: current.updated_at + 1, deliveries: call.body.deliveries };
      return current;
    }
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  });
  const cart = store(idSequence(factoryId(1), factoryId(2))).commerce.cart({ party: user });
  await cart.create({ id: ids.cart });
  await cart.shipTo({ destination: { type: "delivery", address: addressA } });
  assert.deepEqual(updates[0].deliveries.map((delivery) => delivery.allocations.map((allocation) => allocation.cart_line_id)), [[lineA]]);
  lines = [quoteLine(lineA, ids.product, ids.variant, profileA), { ...quoteLine(lineB, otherProduct, otherVariant, profileB), shipping_profile_id: null }];
  await assert.rejects(cart.shipTo({ destination: { type: "delivery", address: addressA } }), (error) => error.code === "not_ready");
  assert.equal(updates.length, 1);
  assert.equal(calls.some((call) => call.path.includes("/variants/")), false);
});

test("the market changes while a scoped cart has items, each market keeps its own cart store, and a sign-out clears every scope", async (context) => {
  const otherMarketId = "d28e4a91-7b3c-4f06-9a5d-3e1c8b0f2d74";
  const carts = new Map();
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith("/markets/by-key/hrv")) return marketRecord("hrv");
    if (call.path.endsWith("/markets/by-key/bih")) return { ...marketRecord("bih"), id: otherMarketId };
    if (call.path === "/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts") {
      const created = cartRecord({ id: call.body.id, market_id: call.body.market_id, lines: [productLine(ids.line, ids.variant)] });
      carts.set(created.id, created);
      return { type: "created", cart: created, recovery_token: `token-${created.id}` };
    }
    if (call.method === "GET" && carts.has(call.path.split("/").at(-1))) return carts.get(call.path.split("/").at(-1));
    if (call.path === "/v1/auth/logout") return true;
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  }, { answerMarkets: false });
  const arky = store(idSequence(factoryId(1), factoryId(2)));
  const scope = { party: user };
  const croatia = arky.commerce.cart(scope);
  assert.equal((await croatia.ensure()).id, factoryId(1));
  assert.equal(croatia.item_count.get(), 1);
  arky.setContext({ market: "bih" });
  assert.equal(arky.getMarket(), "bih");
  assert.equal(croatia.cart.get(), null);
  const bosnia = arky.commerce.cart(scope);
  assert.notEqual(bosnia, croatia);
  assert.equal(arky.commerce.checkoutFlow(scope).cart, bosnia);
  assert.equal(arky.commerce.bookingCalendar(scope).scope, bosnia.scope);
  await assert.rejects(croatia.ensure(), (error) => error.code === "context_changed");
  await assert.rejects(croatia.pendingCheckout(), (error) => error.code === "context_changed");
  assert.equal((await bosnia.ensure()).id, factoryId(2));
  arky.setContext({ market: "hrv" });
  assert.equal(arky.commerce.cart(scope), croatia);
  assert.equal((await croatia.ensure()).id, factoryId(1));
  assert.equal(croatia.item_count.get(), 1);
  await arky.auth.logout();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(croatia.cart.get(), null);
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body?.market_id ?? null, call.headers.has("x-arky-market")]), [
    ["GET", `/v1/spaces/${ids.space}/markets/by-key/hrv`, null, false],
    ["POST", `/v1/spaces/${ids.space}/carts`, ids.market, false],
    ["GET", `/v1/spaces/${ids.space}/markets/by-key/bih`, null, false],
    ["POST", `/v1/spaces/${ids.space}/carts`, otherMarketId, false],
    ["GET", `/v1/spaces/${ids.space}/markets/by-key/hrv`, null, false],
    ["GET", `/v1/spaces/${ids.space}/carts/${factoryId(1)}`, null, false],
    ["POST", "/v1/auth/logout", null, false],
  ]);
});

test("the cart store of a scope is the one its checkout flow and booking calendar use, so every view sees the same cart", async (context) => {
  recordFetch(context, (call) => {
    if (call.path === "/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts") return { type: "created", cart: cartRecord({ id: call.body.id }), recovery_token: "token" };
    if (call.path === `/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${factoryId(1)}/lines`) {
      return cartRecord({ id: factoryId(1), updated_at: 1_700_000_000_002, lines: [productLine(call.body.line.id, ids.variant)] });
    }
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  });
  const arky = store(idSequence(factoryId(1), factoryId(2)));
  const scope = { party: user };
  const cart = arky.commerce.cart(scope);
  const checkout = arky.commerce.checkoutFlow(scope);
  const calendar = arky.commerce.bookingCalendar(scope);
  assert.equal(checkout.cart, cart);
  assert.equal(calendar.scope, cart.scope);
  assert.equal(arky.commerce.cart({ party: user }), cart);
  await cart.ensure();
  await cart.addLine(productInput(ids.variant));
  assert.equal(checkout.state.get().cart.lines.length, 1);
  assert.equal(checkout.cart.item_count.get(), 1);
  assert.equal("carts" in arky.commerce, false);
});

test("a signed-in shopper's token refresh during a cart write keeps the cart view and finishes the write", async (context) => {
  const refreshedAccess = `arky_access_${"n".repeat(43)}`;
  let server = cartRecord();
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/auth/refresh") return authToken(ids.user, ids.session, { access_token: refreshedAccess });
    if (call.path === "/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts") return { type: "created", cart: server, recovery_token: "token" };
    if (call.path === `/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}/lines`) {
      if (call.headers.get("authorization") !== `Bearer ${refreshedAccess}`) return errorResponse(401, "GENERAL.UNAUTHENTICATED", "The access token expired");
      server = { ...server, updated_at: server.updated_at + 1, lines: [productLine(call.body.line.id, ids.variant)] };
      return server;
    }
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  });
  const arky = initialize(storefrontIdentity, { ...idFactories, createId: idSequence(factoryId(1)), apiUrl, locale: "en", market: "hrv", sessionStorage: signedInStorage() });
  const scoped = arky.commerce.cart({ party: user });
  await scoped.create({ id: ids.cart });
  const written = await scoped.addLine(productInput(ids.variant));
  assert.deepEqual(written.lines.map((line) => line.id), [factoryId(1)]);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(arky.arky.session.id, ids.session);
  assert.equal(scoped.cart.get().id, ids.cart);
  assert.equal(scoped.item_count.get(), 1);
  assert.equal(scoped.status.get().error, null);
  assert.deepEqual(calls.map((call) => call.path), [
    "/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts",
    `/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}/lines`,
    "/v1/auth/refresh",
    `/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}/lines`,
  ]);
});

test("after_logout_another_user_gets_a_new_cart", async (context) => {
  const durable = new MemoryStorage();
  installGlobal(context, "window", globalThis);
  installGlobal(context, "localStorage", durable);
  installGlobal(context, "navigator", { locks: new ExclusiveLockManager() });
  const nextToken = `arky_access_${"b".repeat(43)}`;
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/auth/logout") return true;
    if (call.path === `/v1/spaces/${ids.space}/auth/anonymous`) return visitorSession(ids.otherUser, ids.otherSession, nextToken);
    if (call.path === "/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/accept") throw new TypeError("Lost response");
    if (call.method === "POST" && call.path === "/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts") {
      const owner = call.headers.get("authorization") === `Bearer ${nextToken}` ? ids.otherUser : ids.user;
      return { type: "created", cart: cartRecord({ id: call.body.id, identity_id: owner }), recovery_token: `token-${call.body.id}` };
    }
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  });
  const arky = initialize(storefrontIdentity, {
    ...idFactories,
    createId: idSequence(ids.cart, ids.otherCart),
    apiUrl,
    locale: "en",
    market: "hrv",
    sessionStorage: visitorStorage(),
  });
  const cart = arky.commerce.cart({ party: user });
  assert.equal((await cart.create()).id, ids.cart);
  const request = checkoutRequest({ cart_id: ids.cart });
  await arky.arky.commerce.cart.retainCheckout({ space_id: ids.space, ...request, scope: cart.scope });
  await assert.rejects(arky.arky.commerce.cart.recoverCheckout({ space_id: ids.space, scope: cart.scope }), /Lost response/);
  const keptKeys = [...durable.values.keys()].filter((key) => key.startsWith("arky:cart-checkout:v7:"));
  assert.equal(keptKeys.length, 1);
  assert.ok(keptKeys[0].includes(encodeURIComponent(storefrontIdentity.spaceId)));
  const kept = durable.getItem(keptKeys[0]);
  assert.deepEqual(await arky.arky.commerce.cart.pendingCheckout({ space_id: ids.space, scope: cart.scope }), storedCheckoutRequest(request));

  assert.deepEqual(await arky.auth.logout(), { type: "revoked", session_id: ids.session });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(cart.cart.get(), null);
  const fresh = await cart.ensure();
  assert.equal(fresh.id, ids.otherCart);
  assert.equal(fresh.identity_id, ids.otherUser);
  assert.equal(await cart.pendingCheckout(), null);
  assert.equal(await arky.arky.commerce.cart.pendingCheckout({ space_id: ids.space, scope: cart.scope }), null);
  assert.equal(durable.getItem(keptKeys[0]), kept);
  assert.deepEqual(calls.map((call) => [call.method, call.path]), [
    ["POST", "/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts"],
    ["POST", "/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/accept"],
    ["POST", "/v1/auth/logout"],
    ["POST", `/v1/spaces/${ids.space}/auth/anonymous`],
    ["POST", "/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts"],
  ]);
});

test("item_count counts each subscription's quantity the way it counts product units", () => {
  const cart = store().commerce.cart({ party: user });
  const subscription = {
    id: ids.otherLine,
    price_id: ids.otherPrice,
    record_ids: [],
    type: {
      type: "subscription",
      access_offering_id: ids.accessOffering,
      access_plan_id: ids.plan,
      access_id: ids.access,
      target: { type: "self_party" },
      quantity: 3,
      minimum: { type: "from_plan" },
      choices: [],
      start: { type: "on_acceptance" },
      deliveries: [],
    },
  };
  cart.cart.set(cartRecord({ lines: [productLine(ids.line, ids.variant, 2), subscription] }));
  assert.equal(cart.product_item_count.get(), 2);
  assert.equal(cart.subscription_lines.get().length, 1);
  assert.equal(cart.product_lines.get().length, 1);
  assert.equal(cart.item_count.get(), 5);
});

test("setParty keeps the cart in the buyer scope that selects it, and refuses another buyer before any request", async (context) => {
  const calls = recordFetch(context, (call) => {
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  });
  const personal = store().commerce.cart({ party: user });
  personal.cart.set(cartRecord());
  await assert.rejects(personal.setParty({ party: { type: "company", company_id: ids.company, purchase_order: { type: "none" } } }), (error) => error.code === "not_ready");
  const location = store().commerce.cart({ party: { type: "company_location", company_location_id: ids.companyLocation, purchase_order: { type: "none" } } });
  location.cart.set(cartRecord({ party: { type: "company_location", company_location_id: ids.companyLocation, purchase_order: { type: "none" } } }));
  await assert.rejects(location.setParty({ party: { type: "company_location", company_location_id: ids.otherCompanyLocation, purchase_order: { type: "none" } } }), (error) => error.code === "not_ready");
  await assert.rejects(location.setParty({ party: user }), (error) => error.code === "not_ready");
  assert.equal(calls.length, 0);
});

test("the quote names the forms each line still needs, and setLineRecords gives one line its answers without touching the others", async (context) => {
  const required = { type: "required_every_time", collection_id: ids.form, link_field_id: ids.picked };
  const optional = { type: "optional", collection_id: ids.submission, link_field_id: ids.member };
  let current = cartRecord({ lines: [productLine(ids.line, ids.variant, 2), productLine(ids.otherLine, otherVariant)] });
  const calls = recordFetch(context, (call) => {
    if (call.path === `/v1/spaces/${ids.space}/carts`) return { type: "created", cart: current, recovery_token: "token" };
    if (call.path === `/v1/spaces/${ids.space}/carts/${ids.cart}/quote`) {
      const answered = current.lines[0].record_ids.length > 0;
      return quoteRecord({
        ready: answered,
        blockers: answered ? [] : [{ type: "record_required", line_id: ids.line, collection_id: ids.form }],
        lines: [
          { ...quoteLine(ids.line, ids.product, ids.variant, null), forms: [{ form: required, answered }, { form: optional, answered: false }] },
          quoteLine(ids.otherLine, otherProduct, otherVariant, null),
        ],
      });
    }
    if (call.method === "PUT" && call.path === `/v1/spaces/${ids.space}/carts/${ids.cart}`) {
      current = { ...current, updated_at: current.updated_at + 1, lines: current.lines.map((line, index) => ({ ...line, record_ids: call.body.lines[index].record_ids })) };
      return current;
    }
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  });
  const cart = store(idSequence()).commerce.cart({ party: user });
  await cart.create({ id: ids.cart });
  assert.deepEqual(cart.forms.get(), []);
  await cart.quote();
  assert.deepEqual(cart.forms.get(), [
    { line_id: ids.line, form: required, answered: false },
    { line_id: ids.line, form: optional, answered: false },
  ]);
  await cart.setLineRecords({ cart_line_id: ids.line, record_ids: [ids.submission] });
  assert.deepEqual(calls.at(-1).body, {
    market_id: ids.market,
    expected_updated_at: 1_700_000_000_001,
    lines: [
      { id: ids.line, record_ids: [ids.submission], type: { type: "product", price_id: ids.price, variant_id: ids.variant, quantity: 2 } },
      { id: ids.otherLine, record_ids: [], type: { type: "product", price_id: ids.price, variant_id: otherVariant, quantity: 1 } },
    ],
  });
  assert.deepEqual(cart.forms.get(), []);
  await cart.quote();
  assert.equal(cart.forms.get()[0].answered, true);
  await assert.rejects(cart.setLineRecords({ cart_line_id: ids.picked, record_ids: [] }), (error) => error.code === "not_ready");
  assert.equal(calls.length, 4);
});
