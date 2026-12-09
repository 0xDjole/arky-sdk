import assert from "node:assert/strict";
import test from "node:test";

import { initialize } from "../dist/client.js";
import {
  apiUrl,
  cartRecord,
  checkoutRequest,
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
  return { type: "product", id, variant_id: variantId, quantity, form_submission_id: null, price: { package_id: ids.package, package_item_id: ids.packageItem, price_id: ids.price } };
}

function quoteLine(lineId, productId, variantId, profile) {
  return {
    type: "product",
    line_item_id: lineId,
    product_id: productId,
    product: { id: productId, key: `product-${productId.slice(0, 4)}`, blocks: [] },
    variant_id: variantId,
    shipping_profile_id: profile,
    quantity: 1,
    snapshot: { fulfillment: { type: profile === null ? "digital" : "physical" } },
  };
}

function store(createId = idFactories.createId) {
  return initialize(storefrontIdentity, { ...idFactories, createId, apiUrl, locale: "en", market: "hrv", sessionStorage: visitorStorage() });
}

test("eshop.cart gives one cart store per buyer and package, each with its own state", async (context) => {
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts") {
      return { type: "created", cart: cartRecord({ id: call.body.id, package_id: call.body.package_id, buyer: call.body.buyer }), recovery_token: `token-${call.body.id}` };
    }
    throw new Error(`Unexpected request ${call.path}`);
  });
  const arky = store(idSequence(factoryId(1), factoryId(2)));
  const retail = arky.commerce.cart({ buyer: user, package_id: ids.package });
  const company = arky.commerce.cart({ buyer: { type: "company", company_id: ids.company, purchase_order: { type: "none" } }, package_id: ids.package });
  assert.equal(arky.commerce.cart({ package_id: ids.package }), retail);
  assert.notEqual(company, retail);
  assert.notEqual(arky.commerce.cart({ buyer: user, package_id: ids.otherPackage }), retail);
  assert.deepEqual(retail.scope, { buyer: user, package_id: ids.package });

  assert.equal((await retail.ensure()).id, factoryId(1));
  assert.equal((await company.ensure()).id, factoryId(2));
  assert.equal(retail.cart.get().id, factoryId(1));
  assert.equal(company.cart.get().buyer.type, "company");
  assert.equal((await retail.ensure()).id, factoryId(1));
  assert.deepEqual(calls.map((call) => [call.body.id, call.body.buyer.type]), [
    [factoryId(1), "identity"],
    [factoryId(2), "company"],
  ]);
});

test("ensure keeps its cart id across a lost answer and loads an existing cart first", async (context) => {
  let lose = true;
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts") {
      if (lose) {
        lose = false;
        throw new TypeError("Lost response");
      }
      return { type: "created", cart: cartRecord({ id: call.body.id }), recovery_token: "token" };
    }
    if (call.path === `/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${factoryId(1)}`) return cartRecord({ id: factoryId(1) });
    throw new Error(`Unexpected request ${call.path}`);
  });
  const arky = store(idSequence(factoryId(1)));
  const cart = arky.commerce.cart({ buyer: user, package_id: ids.package });
  await assert.rejects(cart.ensure(), /Lost response/);
  assert.equal((await cart.ensure()).id, factoryId(1));
  cart.reset();
  assert.equal(cart.cart.get(), null);
  assert.equal((await cart.ensure()).id, factoryId(1));
  assert.deepEqual(calls.map((call) => [call.method, call.path]), [
    ["POST", "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts"],
    ["POST", "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts"],
    ["GET", `/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${factoryId(1)}`],
  ]);
  assert.equal(calls[0].body.id, calls[1].body.id);
});

test("addProduct takes its line id from the factory when none is given", async (context) => {
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts") return { type: "created", cart: cartRecord(), recovery_token: "token" };
    return cartRecord({ updated_at: 1_700_000_000_002, line_items: [productLine(call.body.product.id, ids.variant)] });
  });
  const arky = store(idSequence(factoryId(5)));
  const cart = arky.commerce.cart({ buyer: user, package_id: ids.package });
  await cart.create({ id: ids.cart });
  await cart.addProduct({ variant_id: ids.variant, quantity: 1, price: { package_id: ids.package, package_item_id: ids.packageItem, price_id: ids.price } });
  assert.equal(calls[1].body.product.id, factoryId(5));
  assert.equal(cart.item_count.get(), 1);
});

test("a cart write whose answer is lost drops the cart view, so ensure reads the cart again and the next write sends its current version", async (context) => {
  let server = cartRecord();
  let lose = true;
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts") return { type: "created", cart: server, recovery_token: "token" };
    if (call.method === "POST" && call.path === `/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}/product-items`) {
      server = { ...server, updated_at: server.updated_at + 1, line_items: [productLine(call.body.product.id, ids.variant)] };
      if (lose) {
        lose = false;
        throw new TypeError("Lost response");
      }
      return server;
    }
    if (call.method === "GET" && call.path === `/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}`) return server;
    if (call.method === "PUT" && call.path === `/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}`) {
      if (call.body.expected_updated_at !== server.updated_at) return errorResponse(409, "GENERAL.CONFLICT", "The cart changed");
      server = { ...server, updated_at: server.updated_at + 1, line_items: [productLine(factoryId(1), ids.variant, 2)] };
      return server;
    }
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  });
  const arky = store(idSequence(factoryId(1)));
  const scoped = arky.commerce.cart({ buyer: user, package_id: ids.package });
  await scoped.create({ id: ids.cart });

  await assert.rejects(scoped.addProduct({ variant_id: ids.variant, quantity: 1, price: { package_id: ids.package, package_item_id: ids.packageItem, price_id: ids.price } }), /Lost response/);
  assert.equal(scoped.cart.get(), null);
  assert.equal(scoped.quote_result.get(), null);
  assert.equal(scoped.status.get().error.code, "network");

  const fresh = await scoped.ensure();
  assert.equal(fresh.updated_at, 1_700_000_000_002);
  assert.deepEqual(fresh.line_items.map((line) => line.id), [factoryId(1)]);
  await scoped.setProductQuantity({ line_item_id: factoryId(1), quantity: 2 });
  assert.equal(scoped.cart.get().updated_at, 1_700_000_000_003);
  assert.equal(scoped.item_count.get(), 2);

  assert.deepEqual(calls.map((call) => [call.method, call.path]), [
    ["POST", "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts"],
    ["POST", `/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}/product-items`],
    ["GET", `/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}`],
    ["PUT", `/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}`],
  ]);
  assert.equal(calls[1].body.expected_updated_at, 1_700_000_000_001);
  assert.equal(calls[3].body.expected_updated_at, 1_700_000_000_002);
});

test("a write refused for a changed cart drops the view too, while a refused input keeps it", async (context) => {
  let answer = "invalid";
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts") return { type: "created", cart: cartRecord(), recovery_token: "token" };
    if (call.method === "PUT" && call.path === `/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}`) {
      return answer === "invalid"
        ? errorResponse(400, "GENERAL.BAD_REQUEST", "Unknown promotion code")
        : errorResponse(409, "GENERAL.CONFLICT", "The cart changed");
    }
    if (call.method === "GET" && call.path === `/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}`) return cartRecord({ updated_at: 1_700_000_000_005 });
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  });
  const arky = store(idSequence());
  const scoped = arky.commerce.cart({ buyer: user, package_id: ids.package });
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

test("shipTo groups shipped lines by shipping profile and keeps a group's choice only for the same address", async (context) => {
  const lineA = ids.line;
  const lineB = ids.otherLine;
  let current = cartRecord({
    line_items: [productLine(lineA, ids.variant, 2), productLine(lineB, otherVariant)],
    delivery_groups: [
      {
        id: ids.thirdCart,
        items: [{ line_item: { type: "product", line_item_id: lineA }, quantity: 2 }],
        destination: { type: "delivery", address: addressA },
        shipping: { type: "selected", shipping_method_id: ids.paymentOption, rate_id: ids.otherPaymentOption },
        timing: { type: "asap" },
      },
    ],
  });
  const quotes = [];
  const updates = [];
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts") return { type: "created", cart: current, recovery_token: "token" };
    if (call.path === `/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}/quote`) {
      quotes.push(call.path);
      return quoteRecord({ ready: false, lines: [quoteLine(lineA, ids.product, ids.variant, profileA), quoteLine(lineB, otherProduct, otherVariant, profileB)] });
    }
    if (call.method === "PUT" && call.path === `/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}`) {
      updates.push(call.body);
      current = { ...current, updated_at: current.updated_at + 1, delivery_groups: call.body.delivery_groups };
      return current;
    }
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  });
  const arky = store(idSequence(factoryId(1), factoryId(2)));
  const cart = arky.commerce.cart({ buyer: user, package_id: ids.package });
  await cart.create({ id: ids.cart });

  await cart.shipTo({ destination: { type: "delivery", address: addressA } });
  assert.equal(calls.some((call) => call.path.includes("/variants/")), false, "the quote names each line's shipping profile, so no variant is read");
  assert.deepEqual(updates[0].delivery_groups, [
    {
      id: ids.thirdCart,
      items: [{ line_item: { type: "product", line_item_id: lineA }, quantity: 2 }],
      destination: { type: "delivery", address: addressA },
      shipping: { type: "selected", shipping_method_id: ids.paymentOption, rate_id: ids.otherPaymentOption },
      timing: { type: "asap" },
    },
    {
      id: factoryId(1),
      items: [{ line_item: { type: "product", line_item_id: lineB }, quantity: 1 }],
      destination: { type: "delivery", address: addressA },
      shipping: { type: "unselected" },
      timing: { type: "asap" },
    },
  ]);

  await cart.shipTo({ destination: { type: "delivery", address: addressB } });
  assert.deepEqual(updates[1].delivery_groups.map((group) => [group.id, group.shipping, group.destination.address.street1]), [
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
  let current = cartRecord({ line_items: [productLine(lineA, ids.variant), productLine(lineB, otherVariant)], delivery_groups: [] });
  const updates = [];
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts") return { type: "created", cart: current, recovery_token: "token" };
    if (call.path === `/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}/quote`) return quoteRecord({ ready: false, lines });
    if (call.method === "PUT" && call.path === `/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}`) {
      updates.push(call.body);
      current = { ...current, updated_at: current.updated_at + 1, delivery_groups: call.body.delivery_groups };
      return current;
    }
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  });
  const cart = store(idSequence(factoryId(1), factoryId(2))).commerce.cart({ buyer: user, package_id: ids.package });
  await cart.create({ id: ids.cart });
  await cart.shipTo({ destination: { type: "delivery", address: addressA } });
  assert.deepEqual(updates[0].delivery_groups.map((group) => group.items.map((item) => item.line_item.line_item_id)), [[lineA]]);
  lines = [quoteLine(lineA, ids.product, ids.variant, profileA), { ...quoteLine(lineB, otherProduct, otherVariant, null), snapshot: { fulfillment: { type: "physical" } } }];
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
    if (call.path === "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts") {
      const created = cartRecord({ id: call.body.id, package_id: call.body.package_id, market_id: call.body.market_id, line_items: [productLine(ids.line, ids.variant)] });
      carts.set(created.id, created);
      return { type: "created", cart: created, recovery_token: `token-${created.id}` };
    }
    if (call.method === "GET" && carts.has(call.path.split("/").at(-1))) return carts.get(call.path.split("/").at(-1));
    if (call.path === "/v1/auth/logout") return true;
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  }, { answerMarkets: false });
  const arky = store(idSequence(factoryId(1), factoryId(2)));
  const scope = { buyer: user, package_id: ids.package };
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
  await arky.identity.logout();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(croatia.cart.get(), null);
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body?.market_id ?? null, call.headers.has("x-arky-market")]), [
    ["GET", `/v1/client/tenants/${ids.tenant}/markets/by-key/hrv`, null, false],
    ["POST", `/v1/client/tenants/${ids.tenant}/carts`, ids.market, false],
    ["GET", `/v1/client/tenants/${ids.tenant}/markets/by-key/bih`, null, false],
    ["POST", `/v1/client/tenants/${ids.tenant}/carts`, otherMarketId, false],
    ["GET", `/v1/client/tenants/${ids.tenant}/markets/by-key/hrv`, null, false],
    ["GET", `/v1/client/tenants/${ids.tenant}/carts/${factoryId(1)}`, null, false],
    ["POST", "/v1/auth/logout", null, false],
  ]);
});

test("the cart store of a scope is the one its checkout flow and booking calendar use, so every view sees the same cart", async (context) => {
  recordFetch(context, (call) => {
    if (call.path === "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts") return { type: "created", cart: cartRecord({ id: call.body.id }), recovery_token: "token" };
    if (call.path === `/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${factoryId(1)}/product-items`) {
      return cartRecord({ id: factoryId(1), updated_at: 1_700_000_000_002, line_items: [productLine(call.body.product.id, ids.variant)] });
    }
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  });
  const arky = store(idSequence(factoryId(1), factoryId(2)));
  const scope = { buyer: user, package_id: ids.package };
  const cart = arky.commerce.cart(scope);
  const checkout = arky.commerce.checkoutFlow(scope);
  const calendar = arky.commerce.bookingCalendar(scope);
  assert.equal(checkout.cart, cart);
  assert.equal(calendar.scope, cart.scope);
  assert.equal(arky.commerce.cart({ buyer: user, package_id: ids.package }), cart);
  await cart.ensure();
  await cart.addProduct({ variant_id: ids.variant, quantity: 1, price: { package_id: ids.package, package_item_id: ids.packageItem, price_id: ids.price } });
  assert.equal(checkout.state.get().cart.line_items.length, 1);
  assert.equal(checkout.cart.item_count.get(), 1);
  assert.equal("carts" in arky.commerce, false);
});

test("a signed-in shopper's token refresh during a cart write keeps the cart view and finishes the write", async (context) => {
  const refreshedAccess = `arky_access_${"n".repeat(43)}`;
  let server = cartRecord();
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/auth/refresh") return authToken(ids.user, ids.session, { access_token: refreshedAccess });
    if (call.path === "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts") return { type: "created", cart: server, recovery_token: "token" };
    if (call.path === `/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}/product-items`) {
      if (call.headers.get("authorization") !== `Bearer ${refreshedAccess}`) return errorResponse(401, "GENERAL.UNAUTHENTICATED", "The access token expired");
      server = { ...server, updated_at: server.updated_at + 1, line_items: [productLine(call.body.product.id, ids.variant)] };
      return server;
    }
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  });
  const arky = initialize(storefrontIdentity, { ...idFactories, createId: idSequence(factoryId(1)), apiUrl, locale: "en", market: "hrv", sessionStorage: signedInStorage() });
  const scoped = arky.commerce.cart({ buyer: user, package_id: ids.package });
  await scoped.create({ id: ids.cart });
  const written = await scoped.addProduct({ variant_id: ids.variant, quantity: 1, price: { package_id: ids.package, package_item_id: ids.packageItem, price_id: ids.price } });
  assert.deepEqual(written.line_items.map((line) => line.id), [factoryId(1)]);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(arky.client.session.id, ids.session);
  assert.equal(scoped.cart.get().id, ids.cart);
  assert.equal(scoped.item_count.get(), 1);
  assert.equal(scoped.status.get().error, null);
  assert.deepEqual(calls.map((call) => call.path), [
    "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts",
    `/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}/product-items`,
    "/v1/auth/refresh",
    `/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/${ids.cart}/product-items`,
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
    if (call.path === `/v1/tenants/${ids.tenant}/auth/anonymous`) return visitorSession(ids.otherUser, ids.otherSession, nextToken);
    if (call.path === "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/accept") throw new TypeError("Lost response");
    if (call.method === "POST" && call.path === "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts") {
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
  const cart = arky.commerce.cart({ buyer: user, package_id: ids.package });
  assert.equal((await cart.create()).id, ids.cart);
  const request = checkoutRequest({ cart_id: ids.cart });
  await arky.client.commerce.cart.retainCheckout({ tenant_id: ids.tenant, ...request, scope: cart.scope });
  await assert.rejects(arky.client.commerce.cart.recoverCheckout({ tenant_id: ids.tenant, scope: cart.scope }), /Lost response/);
  const keptKeys = [...durable.values.keys()].filter((key) => key.startsWith("arky:cart-checkout:v6:"));
  assert.equal(keptKeys.length, 1);
  assert.ok(keptKeys[0].includes(encodeURIComponent(ids.user)));
  const kept = durable.getItem(keptKeys[0]);
  assert.deepEqual(await arky.client.commerce.cart.pendingCheckout({ tenant_id: ids.tenant, scope: cart.scope }), request);

  assert.deepEqual(await arky.identity.logout(), { type: "revoked", session_id: ids.session });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(cart.cart.get(), null);
  const fresh = await cart.ensure();
  assert.equal(fresh.id, ids.otherCart);
  assert.equal(fresh.identity_id, ids.otherUser);
  assert.equal(await cart.pendingCheckout(), null);
  assert.equal(await arky.client.commerce.cart.pendingCheckout({ tenant_id: ids.tenant, scope: cart.scope }), null);
  assert.equal(durable.getItem(keptKeys[0]), kept);
  assert.deepEqual(calls.map((call) => [call.method, call.path]), [
    ["POST", "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts"],
    ["POST", "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts/accept"],
    ["POST", "/v1/auth/logout"],
    ["POST", `/v1/tenants/${ids.tenant}/auth/anonymous`],
    ["POST", "/v1/client/tenants/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts"],
  ]);
});

test("item_count counts each package's quantity the way it counts product units", () => {
  const cart = store().commerce.cart({ buyer: user, package_id: ids.package });
  const membership = {
    type: "package",
    id: ids.otherLine,
    package_id: ids.otherPackage,
    quantity: 3,
    choices: [],
    start: { type: "now" },
    deliveries: [],
    price: { package_id: ids.package, package_item_id: ids.packageItem, price_id: ids.otherPrice },
  };
  cart.cart.set(cartRecord({ line_items: [productLine(ids.line, ids.variant, 2), membership] }));
  assert.equal(cart.product_item_count.get(), 2);
  assert.equal(cart.package_items.get().length, 1);
  assert.equal(cart.item_count.get(), 5);
});

test("setBuyer keeps the cart in the buyer scope that selects it, and refuses another buyer before any request", async (context) => {
  const calls = recordFetch(context, (call) => {
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  });
  const personal = store().commerce.cart({ buyer: user, package_id: ids.package });
  personal.cart.set(cartRecord());
  await assert.rejects(personal.setBuyer({ buyer: { type: "company", company_id: ids.company } }), (error) => error.code === "not_ready");
  const location = store().commerce.cart({ buyer: { type: "company_location", company_location_id: ids.companyLocation }, package_id: ids.package });
  location.cart.set(cartRecord({ buyer: { type: "company_location", company_location_id: ids.companyLocation } }));
  await assert.rejects(location.setBuyer({ buyer: { type: "company_location", company_location_id: ids.otherCompanyLocation } }), (error) => error.code === "not_ready");
  await assert.rejects(location.setBuyer({ buyer: user }), (error) => error.code === "not_ready");
  assert.equal(calls.length, 0);
});
