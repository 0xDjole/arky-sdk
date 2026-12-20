import { marketSeller } from "./helpers/arky-fixtures.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";
import { apiUrl, errorResponse, fixedIdFactories, storefrontIdentity, recordFetch } from "./helpers/arky-fixtures.mjs";

const TENANT_ID = "5c9e1a37-8d24-4f60-b3a5-0e7f2c4d6b18";
const OTHER_TENANT_ID = "a0d6f2b8-3e51-4c79-9f24-7b1e5a3c8d60";
const marketId = "4e8b2d61-7c35-4a09-9f1e-2b6d8a0c3e57";

function arky() {
  return createArky({ apiUrl: "https://api.example.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
}

function tenant() {
  return arky().space;
}

test("market changes use the named tenant, an app-picked id and the version, without routing fields in the body", async (context) => {
  let failure = null;
  const calls = recordFetch(context, () => failure ? errorResponse(failure, "MARKET.REFUSED", "failed") : { id: marketId });
  const api = tenant().market;
  const create = { id: marketId, key: "europe", currency: "eur", tax_mode: "inclusive", seller: marketSeller(), fields: [], countries: ["BA"] };
  const update = { expected_updated_at: 123, payment_option_ids: ["5b8c1e47-3d29-4a6f-9c15-7e0d2f4a8b31"] };
  for (const space_id of [TENANT_ID, OTHER_TENANT_ID]) {
    await api.create({ space_id, ...create });
    await api.update({ space_id, id: marketId, ...update });
    await api.delete({ space_id, id: marketId, expected_updated_at: 124 });
    assert.deepEqual(calls.slice(-3).map(({ method, path, query, body }) => [method, path, query, body]), [
      ["POST", `/v1/tenants/${space_id}/markets`, {}, create],
      ["PUT", `/v1/tenants/${space_id}/markets/${marketId}`, {}, update],
      ["DELETE", `/v1/tenants/${space_id}/markets/${marketId}`, { expected_updated_at: "124" }, null],
    ]);
    assert.equal("tax_mode" in calls.at(-2).body, false);
  }
  for (const space_id of [undefined, "default", "selected"]) {
    await assert.rejects(async () => api.create({ space_id, ...create }), TypeError);
    await assert.rejects(async () => api.update({ space_id, id: marketId, ...update }), TypeError);
    await assert.rejects(async () => api.delete({ space_id, id: marketId, expected_updated_at: 124 }), TypeError);
  }
  await assert.rejects(async () => api.create({ space_id: TENANT_ID, ...create, id: "europe" }), {
    name: "TypeError",
    message: "The market id must be a canonical UUID v4 picked by the app",
  });
  assert.equal(calls.length, 6);
  for (const status of [403, 409, 503]) {
    failure = status;
    const before = calls.length;
    await assert.rejects(api.create({ space_id: TENANT_ID, ...create }), (error) => error.statusCode === status);
    await assert.rejects(api.update({ space_id: TENANT_ID, id: marketId, ...update }), (error) => error.statusCode === status);
    await assert.rejects(api.delete({ space_id: TENANT_ID, id: marketId, expected_updated_at: 124 }), (error) => error.statusCode === status);
    assert.equal(calls.length - before, 3);
  }
});

for (const [owner, path, index, params] of [
  ["market", "markets", "markets", { key: "trade", currency: "eur", sort_field: "updated_at", sort_direction: "asc", limit: 1, cursor: "previous" }],
  ["location", "locations", "locations", { key: "warehouse", status: "archived", sort_field: "updated_at", sort_direction: "asc", limit: 1, cursor: "previous" }],
  ["paymentOption", "payment-options", "payment_options", { key: "cards", type_name: "stripe", status: "disabled", sort_field: "updated_at", sort_direction: "asc", limit: 1, cursor: "previous" }],
]) {
  test(`${owner} queries one bounded page with its filters and keeps the continuation`, async (context) => {
    let failure = null;
    const calls = recordFetch(context, () => failure ? errorResponse(failure) : { items: [], cursor: "next" });
    const client = arky();
    assert.deepEqual(await client.space[owner].find({ space_id: TENANT_ID, index, ...params }), { items: [], cursor: "next" });
    assert.equal(calls.length, 1);
    assert.equal(calls[0].method, "POST");
    assert.equal(calls[0].path, `/v1/tenants/${TENANT_ID}/${path}/query`);
    assert.deepEqual(calls[0].body, { index, ...params });
    for (const status of [403, 409, 503]) {
      failure = status;
      await assert.rejects(client.space[owner].find({ space_id: TENANT_ID, index, ...params }), (error) => error.statusCode === status);
    }
  });
}

test("exact configuration reads never fall back to a search or a create", async (context) => {
  let failure = null;
  const calls = recordFetch(context, () => failure ? errorResponse(failure) : { id: "exact" }, { answerMarkets: false });
  const api = tenant();
  await api.market.getByKey({ space_id: TENANT_ID, key: "trade" });
  await api.location.getByKey({ space_id: TENANT_ID, key: "warehouse" });
  await api.market.get({ space_id: TENANT_ID, id: marketId });
  await api.location.get({ space_id: TENANT_ID, id: "location-id" });
  await api.paymentOption.getByKey({ space_id: TENANT_ID, key: "processor" });
  await api.paymentOption.get({ space_id: TENANT_ID, id: "exact" });
  assert.deepEqual(calls.map((call) => call.path), [
    `/v1/tenants/${TENANT_ID}/markets/by-key/trade`,
    `/v1/tenants/${TENANT_ID}/locations/by-key/warehouse`,
    `/v1/tenants/${TENANT_ID}/markets/${marketId}`,
    `/v1/tenants/${TENANT_ID}/locations/location-id`,
    `/v1/tenants/${TENANT_ID}/payment-options/key/processor`,
    `/v1/tenants/${TENANT_ID}/payment-options/exact`,
  ]);
  assert.ok(calls.every((call) => call.url.search === "" && call.method === "GET"));
  assert.equal("getByType" in api.paymentOption, false);
  for (const status of [404, 409, 503]) {
    failure = status;
    const before = calls.length;
    await assert.rejects(api.paymentOption.getByKey({ space_id: TENANT_ID, key: "processor" }), (error) => error.statusCode === status);
    await assert.rejects(api.market.getByKey({ space_id: TENANT_ID, key: "trade" }), (error) => error.statusCode === status);
    assert.equal(calls.length - before, 2);
  }
});

test("client markets and locations are queried in pages within the named tenant", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: "next" }));
  const client = createArky({ ...fixedIdFactories, apiUrl });
  const space_id = storefrontIdentity.spaceId;
  for (const [owner, path, index] of [["market", "markets", "markets"], ["location", "locations", "locations"]]) {
    const params = { key: "trade", sort_field: "updated_at", limit: 1, cursor: "previous", sort_direction: "asc" };
    assert.deepEqual(await client.space[owner].find({ space_id, index, ...params }), { items: [], cursor: "next" });
    const call = calls.at(-1);
    assert.equal(call.method, "POST");
    assert.equal(call.path, `/v1/tenants/${space_id}/${path}/query`);
    assert.deepEqual(call.body, { index, ...params });
    assert.equal(call.headers.get("authorization"), null);
  }
  assert.equal(calls.length, 2);
});
