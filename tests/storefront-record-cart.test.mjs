import assert from "node:assert/strict";
import test from "node:test";

import { initialize } from "../dist/index.js";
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
const scope = { party: userBuyer };

const contactCollection = {
  id: ids.form,
  space_id: ids.space,
  key: "contact-form",
  fields: [
    { id: "6f8b3e1a-7c4d-4902-b8e5-1a9d3c7e5f20", space_id: ids.space, collection_id: ids.form, parent: { type: "top_level" }, position: 0, created_at: 1, updated_at: 1, key: "name", label: { it: "Nome" }, type: { type: "text", required: true, min_length: 1, max_length: 100, pattern: null } },
    { id: "9e1a4c2d-8f3b-4a65-9c12-4d7e8b0a3f15", space_id: ids.space, collection_id: ids.form, parent: { type: "top_level" }, position: 1, created_at: 1, updated_at: 1, key: "age", label: { it: "Età" }, type: { type: "number", required: false, min: 0, max: 120 } },
    { id: "2c7f9d14-5a8b-4e31-b064-8e2d1a9c5b73", space_id: ids.space, collection_id: ids.form, parent: { type: "top_level" }, position: 2, created_at: 1, updated_at: 1, key: "member", label: { it: "Socio" }, type: { type: "boolean", required: false } },
    {
      id: "4b6d8f1a-3c5e-4a7b-9d0f-2e4c6a8b1d3f",
      space_id: ids.space,
      collection_id: ids.form,
      parent: { type: "top_level" },
      position: 3,
      created_at: 1,
      updated_at: 1,
      key: "topics",
      label: { it: "Argomenti" },
      type: { type: "select_many", required: false, options: [{ key: "sales", label: { it: "Vendite" } }], min_selected: null, max_selected: 5 },
    },
  ],
  challenge: { type: "turnstile", site_key: "0x4AAAAAAA" },
  administered: false,
  created_at: 1,
  updated_at: 1,
};

const clientBase = `/v1/spaces/${storefrontIdentity.spaceId}`;

function storedSessionOf(storage) {
  const [key] = storage.keys("arky_identity_session:v10:");
  return key ? JSON.parse(storage.getItem(key)) : null;
}

test("the space loads its setup and confirms the selected market before it exposes currency and payment options", async (context) => {
  const setupRecord = { key: "bottega", payment_options: [], sign_in: [] };
  const market = { id: ids.market, key: "ita", currency: "eur", tax_mode: "exclusive", payment_option_ids: [ids.paymentOption] };
  let marketKey = "ita";
  const calls = recordFetch(context, (call) => {
    if (call.path === `${clientBase}/setup`) return setupRecord;
    if (call.path === `${clientBase}/markets/by-key/ita`) return { ...market, key: marketKey };
    throw new Error(`Unexpected setup request: ${call.method} ${call.path}`);
  }, { answerMarkets: false });
  const space = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, market: "ita", locale: "it", sessionStorage: visitorStorage() });
  assert.deepEqual(await space.space.load(), setupRecord);
  assert.deepEqual(space.market.get(), market);
  assert.equal(space.currency.get(), "eur");
  assert.equal("allowed_payment_option_ids" in space, false);
  assert.deepEqual(space.setup.get(), setupRecord);
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [
    ["GET", `${clientBase}/setup`],
    ["GET", `${clientBase}/markets/by-key/ita`],
  ]);
  for (const call of calls) {
    assert.equal(call.headers.get("x-arky-market"), null);
    assert.equal(call.headers.get("x-arky-locale"), null);
    assert.equal(call.headers.get("x-arky-space-id"), null);
    assert.equal(call.headers.get("x-arky-sales-channel-id"), null);
  }
  marketKey = "deu";
  const other = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, market: "ita", sessionStorage: visitorStorage() });
  await assert.rejects(other.space.load(), /didn't confirm the selected key/);
  assert.equal(other.market.get(), null);
  assert.equal(other.currency.get(), null);
  assert.equal(other.setup.get(), null);
});

test("a fresh visitor's first cart load sends nothing, and a create opens the anonymous session once and selects the new cart", async (context) => {
  const storage = new SessionStorage();
  const line = { id: ids.line, price_id: ids.price, record_ids: [ids.submission], type: { type: "product", product_id: ids.product, variant_id: ids.variant, quantity: 2 } };
  const cart = cartRecord({ lines: [line] });
  const calls = recordFetch(context, (call) => {
    if (call.path === `/v1/spaces/${ids.space}/auth/anonymous`) return visitorSession();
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
  assert.deepEqual(firstCart.product_lines.get(), [line]);
  assert.equal(firstCart.item_count.get(), 2);

  const reloaded = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, market: "ita", sessionStorage: storage });
  assert.equal(reloaded.hasSession, true);
  const reloadedCart = reloaded.commerce.cart(scope);
  assert.equal((await reloadedCart.load()).id, ids.cart);
  assert.deepEqual(reloadedCart.cart.get(), cart);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${ids.space}/auth/anonymous`, { action: { type: "checkout" } }],
    ["POST", `${clientBase}/carts`, { id: ids.cart, party: userBuyer, market_id: ids.market, place_of_sale: { type: "none" } }],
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
  assert.equal(stored.version, 10);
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
  const space = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, market: "ita", sessionStorage: visitorStorage() });
  const cart = space.commerce.cart(scope);
  await cart.create({ id: ids.cart });
  const loading = cart.load();
  await new Promise((resolve) => setImmediate(resolve));
  space.setContext({ market: "deu" });
  releaseRead();
  await assert.rejects(loading, (error) => error.name === "CartError" && error.code === "context_changed" && /changed during the cart operation/.test(error.message));
  assert.equal(cart.cart.get(), null);
});

test("a collection is read without a session, and content.collectionRecord.create opens the create_record anonymous session first and sends JSON with no routing headers", async (context) => {
  const storage = new SessionStorage();
  const space = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, locale: "it", market: "ita", sessionStorage: storage });
  const fields = [
    { id: "d2f4a6c8-0e1b-4d3f-8a5c-7e9b1d3f5a7c", key: "name", type: { type: "text", value: "Jane" } },
    { id: "e3a5b7d9-1f2c-4e4a-9b6d-8f0c2e4a6b8d", key: "age", type: { type: "number", value: 32 } },
    { id: "f4b6c8e0-2a3d-4f5b-8c7e-9a1d3f5b7c9e", key: "member", type: { type: "boolean", value: false } },
  ];
  const calls = recordFetch(context, (call) => {
    if (call.method === "GET" && call.path === `${clientBase}/collections/by-key/contact-form`) return contactCollection;
    if (call.path === `/v1/spaces/${ids.space}/auth/anonymous`) return visitorSession();
    if (call.path === `${clientBase}/records`) {
      return {
        id: call.body.id,
        space_id: ids.space,
        collection_id: ids.form,
        key: call.body.key,
        fields: call.body.fields.map((field, index) => ({ ...field, schema_field_id: contactCollection.fields[index].id, unique_reference: false })),
        status: { type: "active" },
        created_at: 2,
        updated_at: 2,
      };
    }
    throw new Error(`Unexpected record request: ${call.method} ${call.path}`);
  });
  const collection = await space.content.collection.getByKey({ key: "contact-form" });
  assert.equal(collection.challenge.type, "turnstile");
  const created = await space.content.collectionRecord.create({
    id: ids.submission,
    collection_id: collection.id,
    key: ids.submission,
    fields,
    language: "it",
    challenge_token: "turnstile-token",
  });
  assert.equal(created.id, ids.submission);
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [
    ["GET", `${clientBase}/collections/by-key/contact-form`],
    ["POST", `/v1/spaces/${ids.space}/auth/anonymous`],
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
    key: ids.submission,
    fields,
    language: "it",
    challenge_token: "turnstile-token",
  });
  assert.equal(calls.some((call) => call.href.includes("space_id")), false);
  assert.equal(storedSessionOf(storage).version, 10);
});
