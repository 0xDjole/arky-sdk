import assert from "node:assert/strict";
import test from "node:test";
import { createArky, initialize } from "../dist/index.js";
import { accessToken, apiUrl, errorResponse, fixedIdFactories, ids, storefrontIdentity, recordFetch, SessionStorage, signedInStorage } from "./helpers/arky-fixtures.mjs";

const companyId = "818c5383-222b-4151-b4e0-59d173b0b74c";
const locationId = "ec210872-363d-4823-ae6c-f7cde628d7e1";
const clientBase = `/v1/spaces/${storefrontIdentity.spaceId}`;

function signedIn(options = {}) {
  const storage = signedInStorage();
  const client = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: storage, ...options });
  assert.equal(client.isAuthenticated, true);
  return { client, storage };
}

function storedValues(storage) {
  return [...storage.values.entries()];
}

test("offer query sends company location or company id with its continuation, and no cart credential, channel or caller routing", async (context) => {
  const cursor = "opaque/+ continuation==?";
  const calls = recordFetch(context, (_call, count) => ({ items: [], cursor: count === 1 ? cursor : null }));
  const { client, storage } = signedIn();
  const controller = new AbortController();
  let successCalls = 0;
  const options = {
    signal: controller.signal,
    headers: {
      Authorization: "Bearer forged-user",
      "X-Arky-Cart-Token": "private-recovery-token",
    },
    params: { space_id: "forged-space", identity_id: "forged-user", market_id: "forged-market", cart_token: "private-query-token" },
    onSuccess: () => { successCalls += 1; },
  };
  const params = { company_location_id: locationId };
  const before = storedValues(storage);
  const first = await client.commerce.cart.findOffers({ space_id: storefrontIdentity.spaceId, ...params }, options);
  assert.deepEqual(first, { items: [], cursor });
  const next = { ...params, limit: 100, cursor: first.cursor };
  assert.deepEqual(await client.commerce.cart.findOffers({ space_id: storefrontIdentity.spaceId, ...next }, options), { items: [], cursor: null });
  await client.commerce.cart.findOffers({ space_id: storefrontIdentity.spaceId, company_id: companyId }, options);
  assert.equal(calls.length, 3);
  assert.equal(successCalls, 0);
  assert.deepEqual(params, { company_location_id: locationId });
  assert.deepEqual(calls.map((call) => call.query), [
    { company_location_id: locationId },
    { company_location_id: locationId, limit: "100", cursor },
    { company_id: companyId },
  ]);
  for (const call of calls) {
    assert.equal(call.method, "GET");
    assert.equal(call.path, `${clientBase}/carts/offers`);
    assert.ok(call.signal instanceof AbortSignal);
    assert.equal(call.signal.aborted, false);
    assert.equal(call.headers.get("x-arky-space-id"), null);
    assert.equal(call.headers.get("x-arky-sales-channel-id"), null);
    assert.equal(call.headers.get("x-arky-market"), null);
    assert.equal(call.headers.get("x-arky-locale"), null);
    assert.equal(call.headers.has("x-arky-sales-channel"), false);
    assert.equal(call.headers.get("authorization"), `Bearer ${accessToken}`);
    assert.equal(call.headers.has("x-arky-cart-token"), false);
  }
  assert.deepEqual(storedValues(storage), before);
});

test("an offer query page keeps every returned cart without selecting one or reading another page", async (context) => {
  const page = { items: [{ id: ids.cart }, { id: ids.otherCart }], cursor: "another-opaque-page" };
  const calls = recordFetch(context, () => page);
  const { client, storage } = signedIn();
  const before = storedValues(storage);
  assert.deepEqual(await client.commerce.cart.findOffers({ space_id: storefrontIdentity.spaceId, company_location_id: locationId, limit: 2 }), page);
  assert.equal(calls.length, 1);
  assert.deepEqual(storedValues(storage), before);
  assert.equal(storage.keys("arky:selected-cart:").length, 0);
  assert.equal(calls[0].headers.has("x-arky-sales-channel"), false);
});

test("offer query rejects malformed envelopes, invalid space ids, or bad pagination before any request", async (context) => {
  const calls = recordFetch(context, () => {
    throw new Error("Invalid query must not make a request");
  });
  const { client } = signedIn();
  for (const invalid of [
    { space_id: storefrontIdentity.spaceId },
    { space_id: storefrontIdentity.spaceId, identity_id: ids.identity, company_id: companyId },
    { space_id: "default", company_location_id: locationId },
    { space_id: storefrontIdentity.spaceId, company_id: companyId, company_location_id: locationId },
    { space_id: storefrontIdentity.spaceId, company_id: companyId, limit: 0 },
    { space_id: storefrontIdentity.spaceId, company_id: companyId, limit: 1.5 },
    { space_id: storefrontIdentity.spaceId, company_location_id: locationId, cursor: "" },
  ]) {
    await assert.rejects(async () => client.commerce.cart.findOffers(invalid), TypeError);
  }
  assert.equal(calls.length, 0);
});

for (const status of [403, 409, 503]) {
  test(`a ${status} offer query keeps the selected cart and never falls back to creating one`, async (context) => {
    const calls = recordFetch(context, () => errorResponse(status, "CART.OFFERS_UNAVAILABLE", "Offer query unavailable"));
    const storage = new SessionStorage(signedInStorage().initial);
    storage.setItem("arky:selected-cart:retained", JSON.stringify({ version: 3, id: ids.cart }));
    const client = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: storage });
    const before = storedValues(storage);
    await assert.rejects(client.commerce.cart.findOffers({ space_id: storefrontIdentity.spaceId, company_location_id: locationId }), (error) => error.statusCode === status);
    assert.deepEqual(calls.map(({ method, path }) => [method, path]), [["GET", `${clientBase}/carts/offers`]]);
    assert.deepEqual(storedValues(storage), before);
  });
}

test("a store lists its own company offers in its active language and channel", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: null }));
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, locale: "bs", market: "market-a", sessionStorage: signedInStorage() });
  const cart = store.arky.commerce.cart;
  await cart.findOffers({ space_id: ids.space, company_id: ids.company, limit: 10, cursor: null });
  assert.deepEqual(calls.at(-1).query, { company_id: ids.company, limit: "10", sales_channel_id: ids.channel, language: "bs" });
  await assert.rejects(cart.findOffers({ space_id: ids.otherSpace, company_id: ids.company }), { code: "context_changed" });
  assert.equal(calls.length, 1);
});

test("staff cart discovery still requires an index and uses its own query", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: null }));
  const { client } = signedIn();
  await assert.rejects(async () => client.commerce.cart.find({ space_id: ids.space, index: "" }), TypeError);
  await client.commerce.cart.find({ space_id: ids.space, index: "carts", has_offer: true });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", clientBase + "/carts/query", { index: "carts", has_offer: true }],
  ]);
});
