import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";
import { apiUrl, fixedIdFactories, storefrontIdentity, recordFetch, visitorStorage } from "./helpers/arky-fixtures.mjs";

const tenant = "75669224-5b13-4994-a4a7-98b0d3d90d89";
const id = "52718a47-c06b-49aa-b3a7-1ac29f9756a3";
const codeId = "d31aa72d-5d0e-4b7f-b757-aab89c610d27";

function arky() {
  return createArky({ apiUrl: "https://api.example.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
}

function commerce() {
  return arky().commerce;
}

test("promotion discovery keeps scoped filters, the opaque continuation and exact reads by key or code", async (context) => {
  const cursor = "opaque:/+=page";
  const policy = { id, space_id: tenant, key: "winter-sale", limit: { type: "unlimited" }, uses: 7, status: { type: "active" } };
  const code = { id: codeId, space_id: tenant, promotion_id: id, code: "WINTER_10", limit: { type: "limited", max_uses: 100 }, uses: 3, status: { type: "active" } };
  const replies = [
    { items: [], cursor }, { items: [policy], cursor: null }, policy,
    { items: [], cursor }, { items: [code], cursor: null }, code,
    new Response(JSON.stringify({ ...policy, status: { type: "deleting" } }), { status: 202, headers: { "content-type": "application/json" } }),
    Response.json({ message: "Not found", error: "GENERAL.NOT_FOUND", status_code: 404, validation_errors: [] }, { status: 404 }),
    new Response(JSON.stringify({ ...code, status: { type: "deleting" } }), { status: 202, headers: { "content-type": "application/json" } }),
    Response.json({ message: "Not found", error: "GENERAL.NOT_FOUND", status_code: 404, validation_errors: [] }, { status: 404 }),
  ];
  const calls = recordFetch(context, () => replies.shift());
  const client = arky();
  const api = client.commerce;
  const policyParams = { key: policy.key, status: "active", limit: 20 };
  const first = await api.promotion.find({ space_id: tenant, index: "promotions", ...policyParams });
  assert.deepEqual(first, { items: [], cursor });
  assert.equal(calls.length, 1);
  assert.deepEqual(await api.promotion.find({ space_id: tenant, index: "promotions", ...policyParams, cursor: first.cursor }), { items: [policy], cursor: null });
  assert.deepEqual(await api.promotion.getByKey({ space_id: tenant, key: policy.key }), policy);
  const codeParams = { promotion_id: id, code: code.code, status: "active", limit: 20 };
  const codePage = await api.promotionCode.find({ space_id: tenant, index: "promotion_codes", ...codeParams });
  assert.deepEqual(codePage, { items: [], cursor });
  assert.deepEqual(await api.promotionCode.find({ space_id: tenant, index: "promotion_codes", ...codeParams, cursor: codePage.cursor }), { items: [code], cursor: null });
  assert.deepEqual(await api.promotionCode.getByCode({ space_id: tenant, code: "WINTER/10" }), code);
  assert.equal((await api.promotion.delete({ space_id: tenant, id, expected_updated_at: 123 })).status.type, "deleting");
  await assert.rejects(api.promotion.delete({ space_id: tenant, id, expected_updated_at: 123 }), (error) => error.statusCode === 404 && error.code === "GENERAL.NOT_FOUND");
  assert.equal((await api.promotionCode.delete({ space_id: tenant, id: codeId, expected_updated_at: 456 })).status.type, "deleting");
  await assert.rejects(api.promotionCode.delete({ space_id: tenant, id: codeId, expected_updated_at: 456 }), (error) => error.statusCode === 404 && error.code === "GENERAL.NOT_FOUND");
  assert.equal(calls.length, 10);
  assert.ok(calls.every((call) => call.path.startsWith(`/v1/tenants/${tenant}/`) && call.headers.get("authorization") === "Bearer arky_api_ttttttttttttttttttttttttttttttttttttttttttA"));
  assert.deepEqual(calls[1].body, { index: "promotions", ...policyParams, cursor });
  assert.deepEqual(calls[4].body, { index: "promotion_codes", ...codeParams, cursor });
  assert.equal(calls[2].path, `/v1/tenants/${tenant}/promotions/by-key/${policy.key}`);
  assert.equal(calls[5].path, `/v1/tenants/${tenant}/promotion-codes/by-code/WINTER%2F10`);
  assert.equal(calls[2].url.search, "");
  assert.ok(calls.slice(6).every((call) => call.method === "DELETE"));
  assert.deepEqual(calls[6].query, { expected_updated_at: "123" });
  assert.deepEqual(calls[8].query, { expected_updated_at: "456" });
  assert.deepEqual(policyParams, { key: policy.key, status: "active", limit: 20 });
});

test("a promotion is created under the app-picked id and may target whole records on a schedule", async (context) => {
  const calls = recordFetch(context, () => ({ id }));
  const effect = { type: "item_percentage", id: "effect", target: { type: "records", record_ids: ["kitchen", "garden"] }, basis_points: 1000 };
  const create = {
    id,
    key: "warm-drinks",
    blocks: [],
    activation: { type: "codes" },
    conditions: [{ type: "minimum_subtotal", amounts: [{ amount: 2000, currency: "eur" }] }],
    effects: [effect],
    stacking: { type: "continue" },
    priority: 0,
    limit: { type: "limited", max_uses: 100 },
    buyer_limit: { type: "limited", max_uses: 1 },
    schedule: { type: "scheduled", starts_at: 1_800_000_000_000, ends_at: null },
    status: { type: "active" },
  };
  const { activation: _activation, ...editable } = create;
  await commerce().promotion.create({ space_id: tenant, ...create });
  await commerce().promotion.update({ space_id: tenant, ...editable, expected_updated_at: 2, limit: { type: "limited", max_uses: 200 }, buyer_limit: { type: "unlimited" }, stacking: { type: "stop_after" }, schedule: { type: "always" } });
  const { id: _id, ...updateBody } = { ...editable, expected_updated_at: 2, limit: { type: "limited", max_uses: 200 }, buyer_limit: { type: "unlimited" }, stacking: { type: "stop_after" }, schedule: { type: "always" } };
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/tenants/${tenant}/promotions`, create],
    ["PUT", `/v1/tenants/${tenant}/promotions/${id}`, updateBody],
  ]);
  assert.deepEqual(calls[0].body.activation, { type: "codes" });
  assert.equal("activation" in calls[1].body, false);
  assert.deepEqual(calls[0].body.buyer_limit, { type: "limited", max_uses: 1 });
  assert.deepEqual(calls[1].body.buyer_limit, { type: "unlimited" });
  assert.ok(calls.every((call) => !("max_uses_per_user" in call.body)));
  await assert.rejects(async () => commerce().promotion.create({ space_id: tenant, ...create, id: "warm-drinks" }), {
    name: "TypeError",
    message: "The promotion id must be a canonical UUID v4 picked by the app",
  });
  assert.equal(calls.length, 2);
});

test("an item quantity condition sends its target and both bounds, with an open maximum as null", async (context) => {
  const calls = recordFetch(context, () => ({ id }));
  const bounded = { type: "item_quantity", target: { type: "products", product_ids: [codeId] }, min_quantity: 2, max_quantity: 5 };
  const open = { type: "item_quantity", target: { type: "records", record_ids: ["kitchen"] }, min_quantity: 3, max_quantity: null };
  const create = {
    id,
    key: "bulk-coffee",
    blocks: [],
    activation: { type: "automatic" },
    conditions: [bounded, open],
    effects: [{ type: "item_percentage", id: "effect", target: { type: "products", product_ids: [codeId] }, basis_points: 500 }],
    stacking: { type: "stop_after" },
    priority: 0,
    limit: { type: "unlimited" },
    buyer_limit: { type: "unlimited" },
    schedule: { type: "always" },
    status: { type: "active" },
  };
  await commerce().promotion.create({ space_id: tenant, ...create });
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].body, create);
  assert.deepEqual(calls[0].body.conditions[1], { type: "item_quantity", target: { type: "records", record_ids: ["kitchen"] }, min_quantity: 3, max_quantity: null });
});

test("a promotion code is created under the app-picked id and edited by version", async (context) => {
  const calls = recordFetch(context, () => ({ id: codeId }));
  await commerce().promotionCode.create({ space_id: tenant, id: codeId, promotion_id: id, code: "WINTER_10", limit: { type: "limited", max_uses: 100 }, status: { type: "active" } });
  await commerce().promotionCode.update({ space_id: tenant, id: codeId, expected_updated_at: 3, code: "WINTER_10", limit: { type: "limited", max_uses: 200 }, status: { type: "archived" } });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/tenants/${tenant}/promotion-codes`, { id: codeId, promotion_id: id, code: "WINTER_10", limit: { type: "limited", max_uses: 100 }, status: { type: "active" } }],
    ["PUT", `/v1/tenants/${tenant}/promotion-codes/${codeId}`, { expected_updated_at: 3, code: "WINTER_10", limit: { type: "limited", max_uses: 200 }, status: { type: "archived" } }],
  ]);
  await assert.rejects(async () => commerce().promotionCode.create({ space_id: tenant, id: "WINTER_10", promotion_id: id, code: "WINTER_10", limit: { type: "unlimited" }, status: { type: "active" } }), TypeError);
  assert.equal(calls.length, 2);
});

test("a batch of promotion codes goes in one call under the promotion, each code with its own app-picked id, and refuses an invented id before sending", async (context) => {
  const otherCodeId = "6a2e9f14-3c57-4b08-9d61-2f8a4c7e0b93";
  const codes = [
    { id: codeId, code: "SPRING-A1", limit: { type: "limited", max_uses: 1 }, status: { type: "active" } },
    { id: otherCodeId, code: "SPRING-A2", limit: { type: "limited", max_uses: 1 }, status: { type: "active" } },
  ];
  const created = codes.map((code) => ({ ...code, space_id: tenant, promotion_id: id, uses: 0 }));
  const calls = recordFetch(context, () => created);
  assert.deepEqual(await commerce().promotionCode.createBatch({ space_id: tenant, promotion_id: id, codes }), created);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/tenants/${tenant}/promotions/${id}/codes/batch`, { codes }],
  ]);
  await assert.rejects(async () => commerce().promotionCode.createBatch({ space_id: tenant, promotion_id: id, codes: [{ ...codes[0], id: "SPRING-A1" }] }), TypeError);
  assert.equal(calls.length, 1);
});


test("fixed promotion transports currency alternatives, explicit item scope and the activation it was made with", async (context) => {
  const calls = recordFetch(context, () => ({ id }));
  const params = {
    space_id: tenant, id, key: "two-currencies", blocks: [], activation: { type: "codes" },
    conditions: [{ type: "minimum_subtotal", amounts: [{ amount: 100, currency: "eur" }, { amount: 200, currency: "bam" }] }],
    effects: [{ type: "item_fixed", id: codeId, target: { type: "product_variants", variant_ids: [codeId] },
      amounts: [{ amount: 10, currency: "eur" }, { amount: 20, currency: "bam" }], scope: { type: "once_per_order" } }],
    stacking: { type: "continue" }, priority: 1, limit: { type: "unlimited" }, buyer_limit: { type: "unlimited" },
    schedule: { type: "always" }, status: { type: "active" },
  };
  await commerce().promotion.create(params);
  const { space_id, ...body } = params;
  assert.deepEqual(calls[0].body, body);
  assert.deepEqual(calls[0].body.activation, { type: "codes" });
  assert.equal("money" in calls[0].body.effects[0], false);
  assert.equal("product_id" in calls[0].body.effects[0].target, false);
  assert.deepEqual(params.effects[0].amounts, [{ amount: 10, currency: "eur" }, { amount: 20, currency: "bam" }]);
});

test("a client reads a promotion's key and blocks by id with one request and no conditions or counters", async (context) => {
  const shown = { id, key: "winter-sale", blocks: [{ id: "8e2c4a61-7b39-4d05-9f1a-3c6e8b0d2f47", key: "headline", type: "text", value: "Winter sale" }] };
  const calls = recordFetch(context, () => shown);
  const client = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  const space_id = storefrontIdentity.spaceId;
  const clientBase = `/v1/tenants/${space_id}`;
  assert.deepEqual(await client.commerce.promotion.get({ space_id, id }), shown);
  await client.commerce.promotion.get({ space_id, id: "promotion/one" });
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body]), [
    ["GET", `${clientBase}/promotions/${id}`, null],
    ["GET", `${clientBase}/promotions/promotion%2Fone`, null],
  ]);
  for (const call of calls) {
    assert.equal(call.headers.get("x-arky-tenant-id"), null);
    assert.equal(call.headers.get("x-arky-sales-channel-id"), null);
    assert.equal(call.headers.get("x-arky-locale"), null);
  }
  assert.equal("query" in client, false);
});

test("promotion conditions name their lists as identity_ids, market_ids and the like, and promotions and codes are queried by ids", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: null }));
  const users = { type: "identity", identity_ids: ["0e2a4c6e-8b1d-4f3a-9c5e-7d9b1f3a5c7e"] };
  const markets = { type: "market", market_ids: ["1f3b5d7f-9c2e-4a4b-8d6f-8e0a2c4e6a8b"] };
  await commerce().promotion.update({ space_id: tenant, id, expected_updated_at: 4, conditions: [users, markets] });
  await commerce().promotion.find({ space_id: tenant, index: "promotions", ids: [id] });
  await commerce().promotionCode.find({ space_id: tenant, index: "promotion_codes", ids: [codeId] });
  assert.deepEqual(calls[0].body.conditions, [users, markets]);
  assert.deepEqual(calls.slice(1).map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/tenants/${tenant}/promotions/query`, { index: "promotions", ids: [id] }],
    ["POST", `/v1/tenants/${tenant}/promotion-codes/query`, { index: "promotion_codes", ids: [codeId] }],
  ]);
});
