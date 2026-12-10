import assert from "node:assert/strict";
import test from "node:test";

import { initialize } from "../dist/client.js";
import {
  apiUrl,
  cartRecord,
  fixedIdFactories,
  ids,
  storefrontIdentity,
  recordFetch,
  SessionStorage,
  visitorSession,
  visitorStorage,
  visitorToken,
} from "./helpers/arky-fixtures.mjs";

const userBuyer = { type: "identity" };
const scope = { buyer: userBuyer, package_id: ids.package };

const contactCollection = {
  id: ids.form,
  tenant_id: ids.tenant,
  key: "contact-form",
  schema: [
    { key: "name", label: { it: "Nome" }, type: { type: "text" }, min: 1, max: 100 },
    { key: "age", label: { it: "Età" }, type: { type: "number", unit: null }, min: 0, max: 120 },
    { key: "member", label: { it: "Socio" }, type: { type: "boolean" }, min: 0, max: 1 },
    { key: "topics", label: { it: "Argomenti" }, type: { type: "select", options: [{ key: "sales", label: { it: "Vendite" } }] }, min: 0, max: 5 },
  ],
  fields: [],
  challenge: { type: "turnstile", site_key: "0x4AAAAAAA" },
  created_at: 1,
  updated_at: 1,
};

const clientBase = `/v1/client/tenants/${storefrontIdentity.tenantId}`;

function storedSessionOf(storage) {
  const [key] = storage.keys("arky_identity_session:v9:");
  return key ? JSON.parse(storage.getItem(key)) : null;
}

test("the tenant loads its setup and confirms the selected market before it exposes currency and payment options", async (context) => {
  const setupRecord = { name: "Bottega", timezone: "Europe/Rome", languages: ["it", "en"], payment_options: [] };
  const market = { id: ids.market, key: "ita", currency: "eur", tax_mode: "exclusive", payment_option_ids: [ids.paymentOption] };
  let marketKey = "ita";
  const calls = recordFetch(context, (call) => {
    if (call.path === clientBase) return setupRecord;
    if (call.path === `${clientBase}/markets/by-key/ita`) return { ...market, key: marketKey };
    throw new Error(`Unexpected setup request: ${call.method} ${call.path}`);
  }, { answerMarkets: false });
  const tenant = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, market: "ita", locale: "it", sessionStorage: visitorStorage() });
  assert.deepEqual(await tenant.tenant.load(), setupRecord);
  assert.deepEqual(tenant.market.get(), market);
  assert.equal(tenant.currency.get(), "eur");
  assert.equal("allowed_payment_option_ids" in tenant, false);
  assert.deepEqual(tenant.setup.get(), setupRecord);
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [
    ["GET", clientBase],
    ["GET", `${clientBase}/markets/by-key/ita`],
  ]);
  for (const call of calls) {
    assert.equal(call.headers.get("x-arky-market"), null);
    assert.equal(call.headers.get("x-arky-locale"), null);
    assert.equal(call.headers.get("x-arky-tenant-id"), null);
    assert.equal(call.headers.get("x-arky-sales-channel-id"), null);
  }
  marketKey = "deu";
  const other = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, market: "ita", sessionStorage: visitorStorage() });
  await assert.rejects(other.tenant.load(), /didn't confirm the selected key/);
  assert.equal(other.market.get(), null);
  assert.equal(other.currency.get(), null);
  assert.equal(other.setup.get(), null);
});

test("a fresh visitor's first cart load sends nothing, and a create opens the anonymous session once and selects the new cart", async (context) => {
  const storage = new SessionStorage();
  const line = { type: "product", id: ids.line, variant_id: ids.variant, quantity: 2, record_id: ids.submission, price: { package_id: ids.package, package_item_id: ids.packageItem, price_id: ids.price } };
  const cart = cartRecord({ line_items: [line] });
  const calls = recordFetch(context, (call) => {
    if (call.path === `/v1/tenants/${ids.tenant}/auth/anonymous`) return visitorSession();
    if (call.method === "POST" && call.path === `${clientBase}/carts`) return { type: "created", cart, recovery_token: "cart-recovery-token" };
    if (call.method === "GET" && call.path === `${clientBase}/carts/${ids.cart}`) return cart;
    throw new Error(`Unexpected cart request: ${call.method} ${call.path}`);
  });
  const firstPage = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, market: "ita", sessionStorage: storage });
  const firstCart = firstPage.commerce.cart(scope);
  assert.equal(await firstCart.load(), null);
  assert.equal(firstCart.status.get().error, null);
  assert.equal(firstPage.hasSession, false);
  assert.deepEqual(calls, []);
  assert.equal((await firstCart.create({ id: ids.cart })).id, ids.cart);
  assert.equal(firstPage.hasSession, true);
  const { type: _type, ...productItem } = line;
  assert.deepEqual(firstCart.product_items.get(), [productItem]);
  assert.equal(firstCart.item_count.get(), 2);

  const reloaded = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, market: "ita", sessionStorage: storage });
  assert.equal(reloaded.hasSession, true);
  const reloadedCart = reloaded.commerce.cart(scope);
  assert.equal((await reloadedCart.load()).id, ids.cart);
  assert.deepEqual(reloadedCart.cart.get(), cart);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/tenants/${ids.tenant}/auth/anonymous`, { action: { type: "checkout" } }],
    ["POST", `${clientBase}/carts`, { id: ids.cart, buyer: userBuyer, package_id: ids.package, market_id: ids.market }],
    ["GET", `${clientBase}/carts/${ids.cart}`, null],
  ]);
  assert.deepEqual(calls[1].query, { sales_channel_id: ids.channel, market_id: ids.market });
  assert.equal(calls[0].headers.get("authorization"), null);
  assert.equal(calls[1].headers.get("authorization"), `Bearer ${visitorToken}`);
  assert.equal(calls[2].headers.get("authorization"), `Bearer ${visitorToken}`);
  assert.equal(calls[2].headers.get("x-arky-cart-token"), "cart-recovery-token");
  for (const call of calls) {
    assert.equal(call.headers.get("x-arky-market"), null);
    assert.equal(call.headers.has("x-arky-sales-channel"), false);
  }
  const stored = storedSessionOf(storage);
  assert.equal(stored.version, 9);
  assert.equal(stored.session.session.token, visitorToken);
});

test("a cart operation that starts with a session still refuses when the store context changes underneath it", async (context) => {
  let releaseRead;
  const reading = new Promise((resolve) => {
    releaseRead = resolve;
  });
  recordFetch(context, async (call) => {
    if (call.method === "POST" && call.path === `${clientBase}/carts`) return { type: "created", cart: cartRecord(), recovery_token: "cart-recovery-token" };
    if (call.method === "GET" && call.path === `${clientBase}/carts/${ids.cart}`) {
      await reading;
      return cartRecord();
    }
    throw new Error(`Unexpected cart request: ${call.method} ${call.path}`);
  });
  const tenant = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, market: "ita", sessionStorage: visitorStorage() });
  const cart = tenant.commerce.cart(scope);
  await cart.create({ id: ids.cart });
  const loading = cart.load();
  await new Promise((resolve) => setImmediate(resolve));
  tenant.setContext({ market: "deu" });
  releaseRead();
  await assert.rejects(loading, (error) => error.name === "CartError" && error.code === "context_changed" && /changed during the cart operation/.test(error.message));
  assert.equal(cart.cart.get(), null);
});

test("content.record.create reads the collection anonymously, opens the create_record anonymous session and sends JSON with no routing headers", async (context) => {
  const storage = new SessionStorage();
  const tenant = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, locale: "it", market: "ita", sessionStorage: storage });
  const fields = [
    { id: "6f8b3e1a-7c4d-4902-b8e5-1a9d3c7e5f20", key: "name", type: { type: "text", value: "Jane" } },
    { id: "9e1a4c2d-8f3b-4a65-9c12-4d7e8b0a3f15", key: "age", type: { type: "number", value: 32 } },
    { id: "2c7f9d14-5a8b-4e31-b064-8e2d1a9c5b73", key: "member", type: { type: "boolean", value: false } },
  ];
  const calls = recordFetch(context, (call) => {
    if (call.method === "GET" && call.path === `${clientBase}/collections/by-key/contact-form`) return contactCollection;
    if (call.path === `/v1/tenants/${ids.tenant}/auth/anonymous`) return visitorSession();
    if (call.path === `${clientBase}/records`) {
      return {
        id: call.body.id,
        tenant_id: ids.tenant,
        collection_id: ids.form,
        key: { type: "none" },
        fields: call.body.fields,
        status: { type: "active" },
        created_at: 2,
        updated_at: 2,
      };
    }
    throw new Error(`Unexpected record request: ${call.method} ${call.path}`);
  });
  const collection = await tenant.content.collection.getByKey({ key: "contact-form" });
  assert.equal(collection.challenge.type, "turnstile");
  const created = await tenant.content.record.create({
    id: ids.submission,
    collection_id: collection.id,
    fields,
    language: "it",
    challenge_token: "turnstile-token",
  });
  assert.equal(created.id, ids.submission);
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [
    ["GET", `${clientBase}/collections/by-key/contact-form`],
    ["POST", `/v1/tenants/${ids.tenant}/auth/anonymous`],
    ["POST", `${clientBase}/records`],
  ]);
  assert.equal(calls[0].headers.get("authorization"), null);
  assert.equal(calls[2].headers.get("authorization"), `Bearer ${visitorToken}`);
  assert.equal(calls[2].headers.get("x-arky-locale"), null);
  assert.equal(calls[2].headers.get("x-arky-market"), null);
  assert.deepEqual(calls[1].body, { action: { type: "create_record" } });
  assert.deepEqual(calls[2].body, {
    id: ids.submission,
    collection_id: ids.form,
    fields,
    language: "it",
    challenge_token: "turnstile-token",
  });
  assert.equal(calls.some((call) => call.href.includes("tenant_id")), false);
  assert.equal(storedSessionOf(storage).version, 9);
});
