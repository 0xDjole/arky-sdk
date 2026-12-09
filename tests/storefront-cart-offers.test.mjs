import assert from "node:assert/strict";
import test from "node:test";
import { createClient } from "../dist/client.js";
import { accessToken, apiUrl, errorResponse, fixedIdFactories, ids, storefrontIdentity, recordFetch, SessionStorage, signedInStorage } from "./helpers/arky-fixtures.mjs";

const companyId = "818c5383-222b-4151-b4e0-59d173b0b74c";
const locationId = "ec210872-363d-4823-ae6c-f7cde628d7e1";
const clientBase = `/v1/client/tenants/${storefrontIdentity.tenantId}`;

function signedIn(options = {}) {
  const storage = signedInStorage();
  const client = createClient({ ...fixedIdFactories, apiUrl, sessionStorage: storage, ...options });
  assert.equal(client.isAuthenticated, true);
  return { client, storage };
}

function storedValues(storage) {
  return [...storage.values.entries()];
}

test("offer discovery sends exactly one company location or company id with its continuation, and no cart credential, channel or caller routing", async (context) => {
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
    params: { tenant_id: "forged-tenant", identity_id: "forged-user", market_id: "forged-market", cart_token: "private-query-token" },
    onSuccess: () => { successCalls += 1; },
  };
  const params = { tenant_id: storefrontIdentity.tenantId, company_location_id: locationId };
  const before = storedValues(storage);
  const first = await client.commerce.cart.findOffers(params, options);
  assert.deepEqual(first, { items: [], cursor });
  const next = { ...params, limit: 100, cursor: first.cursor };
  assert.deepEqual(await client.commerce.cart.findOffers(next, options), { items: [], cursor: null });
  await client.commerce.cart.findOffers({ tenant_id: storefrontIdentity.tenantId, company_id: companyId }, options);
  assert.equal(calls.length, 3);
  assert.equal(successCalls, 0);
  assert.deepEqual(params, { tenant_id: storefrontIdentity.tenantId, company_location_id: locationId });
  assert.deepEqual(calls.map((call) => call.query), [
    { company_location_id: locationId },
    { company_location_id: locationId, limit: "100", cursor },
    { company_id: companyId },
  ]);
  for (const call of calls) {
    assert.equal(call.method, "GET");
    assert.equal(call.path, `${clientBase}/carts/offers`);
    assert.equal(call.body, null);
    assert.equal(call.signal, controller.signal);
    assert.equal(call.headers.get("x-arky-tenant-id"), null);
    assert.equal(call.headers.get("x-arky-sales-channel-id"), null);
    assert.equal(call.headers.get("x-arky-market"), null);
    assert.equal(call.headers.get("x-arky-locale"), null);
    assert.equal(call.headers.has("x-arky-sales-channel"), false);
    assert.equal(call.headers.get("authorization"), `Bearer ${accessToken}`);
    assert.equal(call.headers.has("x-arky-cart-token"), false);
  }
  assert.deepEqual(storedValues(storage), before);
});

test("an offer page keeps every returned cart without selecting one or reading another page", async (context) => {
  const page = { items: [{ id: ids.cart }, { id: ids.otherCart }], cursor: "another-opaque-page" };
  const calls = recordFetch(context, () => page);
  const { client, storage } = signedIn();
  const before = storedValues(storage);
  assert.deepEqual(await client.commerce.cart.findOffers({ tenant_id: storefrontIdentity.tenantId, company_location_id: locationId, limit: 2 }), page);
  assert.equal(calls.length, 1);
  assert.deepEqual(storedValues(storage), before);
  assert.equal(storage.keys("arky:selected-cart:").length, 0);
  assert.equal(calls[0].headers.has("x-arky-sales-channel"), false);
});

test("offer discovery needs exactly one canonical company or company location id and a bounded page size before any request", async (context) => {
  const calls = recordFetch(context, () => {
    throw new Error("Invalid discovery must not make a request");
  });
  const { client } = signedIn();
  const valid = { tenant_id: storefrontIdentity.tenantId, company_location_id: locationId };
  for (const invalid of [
    { tenant_id: storefrontIdentity.tenantId },
    { tenant_id: storefrontIdentity.tenantId, company_id: companyId, company_location_id: locationId },
    { tenant_id: storefrontIdentity.tenantId, company_id: companyId, company_location_id: undefined },
    { tenant_id: storefrontIdentity.tenantId, company_id: "selected" },
    { tenant_id: storefrontIdentity.tenantId, company_location_id: "default" },
    { tenant_id: storefrontIdentity.tenantId, company_id: companyId.toUpperCase() },
    { tenant_id: storefrontIdentity.tenantId, company_location_id: locationId.toUpperCase() },
    ...[0, 101, -1, 1.5, "25"].map((limit) => ({ ...valid, limit })),
    ...[0, 101].map((limit) => ({ tenant_id: storefrontIdentity.tenantId, company_id: companyId, limit })),
  ]) {
    await assert.rejects(client.commerce.cart.findOffers(invalid), TypeError);
  }
  assert.equal(calls.length, 0);
});

for (const status of [403, 409, 503]) {
  test(`a ${status} offer read keeps the selected cart and never falls back to creating one`, async (context) => {
    const calls = recordFetch(context, () => errorResponse(status, "CART.OFFERS_UNAVAILABLE", "Offer discovery unavailable"));
    const storage = new SessionStorage(signedInStorage().initial);
    storage.setItem("arky:selected-cart:retained", JSON.stringify({ version: 3, id: ids.cart }));
    const client = createClient({ ...fixedIdFactories, apiUrl, sessionStorage: storage });
    const before = storedValues(storage);
    await assert.rejects(client.commerce.cart.findOffers({ tenant_id: storefrontIdentity.tenantId, company_location_id: locationId }), (error) => error.statusCode === status);
    assert.deepEqual(calls.map(({ method, path }) => [method, path]), [["GET", `${clientBase}/carts/offers`]]);
    assert.deepEqual(storedValues(storage), before);
  });
}
