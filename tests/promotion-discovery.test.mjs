import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";
import { apiUrl, fixedIdFactories, storefrontIdentity, recordFetch, visitorStorage } from "./helpers/arky-fixtures.mjs";

const space = "75669224-5b13-4994-a4a7-98b0d3d90d89";
const id = "52718a47-c06b-49aa-b3a7-1ac29f9756a3";
const codeId = "d31aa72d-5d0e-4b7f-b757-aab89c610d27";
const effectId = "7c9e1b3d-5f2a-4c4e-8b6d-0a2c4e6f8b1d";

function arky() {
  return createArky({ apiUrl: "https://api.example.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
}

function commerce() {
  return arky().commerce;
}

test("promotion discovery keeps scoped filters, the opaque continuation and exact reads by key or code", async (context) => {
  const cursor = "opaque:/+=page";
  const policy = {
    id,
    space_id: space,
    key: "winter-sale",
    activation: { type: "codes" },
    limit: { type: "unlimited" },
    buyer_limit: { type: "unlimited" },
    effects: [{ id: effectId, type: { type: "order_percentage", basis_points: 1000 } }],
    stacking: { type: "continue" },
    priority: 0,
    schedule: { type: "always" },
    status: { type: "active" },
    uses: 7,
    created_at: 1,
    updated_at: 123,
  };
  const code = { id: codeId, space_id: space, promotion_id: id, code: "WINTER_10", limit: { type: "limited", max_uses: 100 }, uses: 3, status: { type: "active" }, created_at: 1, updated_at: 456 };
  const replies = [
    { items: [], cursor }, { items: [policy], cursor: null }, policy,
    { items: [], cursor }, { items: [code], cursor: null }, code,
    new Response(JSON.stringify({ ...policy, status: { type: "deleting" } }), { status: 202, headers: { "content-type": "application/json" } }),
    Response.json({ message: "Not found", error: "GENERAL.NOT_FOUND", status_code: 404, validation_errors: [] }, { status: 404 }),
    code,
    Response.json({ message: "Not found", error: "GENERAL.NOT_FOUND", status_code: 404, validation_errors: [] }, { status: 404 }),
  ];
  const calls = recordFetch(context, () => replies.shift());
  const client = arky();
  const api = client.commerce;
  const policyParams = { query: "winter", key: policy.key, status: "active", limit: 20 };
  const first = await api.promotion.find({ space_id: space, index: "promotions", ...policyParams });
  assert.deepEqual(first, { items: [], cursor });
  assert.equal(calls.length, 1);
  assert.deepEqual(await api.promotion.find({ space_id: space, index: "promotions", ...policyParams, cursor: first.cursor }), { items: [policy], cursor: null });
  assert.deepEqual(await api.promotion.getByKey({ space_id: space, key: policy.key }), policy);
  const codeParams = { promotion_id: id, code: code.code, status: "active", limit: 20 };
  const codePage = await api.promotionCode.find({ space_id: space, index: "promotion_codes", ...codeParams });
  assert.deepEqual(codePage, { items: [], cursor });
  assert.deepEqual(await api.promotionCode.find({ space_id: space, index: "promotion_codes", ...codeParams, cursor: codePage.cursor }), { items: [code], cursor: null });
  assert.deepEqual(await api.promotionCode.getByCode({ space_id: space, code: "WINTER/10" }), code);
  assert.equal((await api.promotion.delete({ space_id: space, id, expected_updated_at: 123 })).status.type, "deleting");
  await assert.rejects(api.promotion.delete({ space_id: space, id, expected_updated_at: 123 }), (error) => error.statusCode === 404 && error.code === "GENERAL.NOT_FOUND");
  assert.deepEqual(await api.promotionCode.delete({ space_id: space, id: codeId, expected_updated_at: 456 }), code);
  await assert.rejects(api.promotionCode.delete({ space_id: space, id: codeId, expected_updated_at: 456 }), (error) => error.statusCode === 404 && error.code === "GENERAL.NOT_FOUND");
  assert.equal(calls.length, 10);
  assert.ok(calls.every((call) => call.path.startsWith(`/v1/spaces/${space}/`) && call.headers.get("authorization") === "Bearer arky_api_ttttttttttttttttttttttttttttttttttttttttttA"));
  assert.deepEqual(calls[1].body, { index: "promotions", ...policyParams, cursor });
  assert.deepEqual(calls[4].body, { index: "promotion_codes", ...codeParams, cursor });
  assert.equal(calls[2].path, `/v1/spaces/${space}/promotions/by-key/${policy.key}`);
  assert.equal(calls[5].path, `/v1/spaces/${space}/promotion-codes/by-code/WINTER%2F10`);
  assert.equal(calls[2].url.search, "");
  assert.ok(calls.slice(6).every((call) => call.method === "DELETE"));
  assert.deepEqual(calls[6].query, { expected_updated_at: "123" });
  assert.deepEqual(calls[8].query, { expected_updated_at: "456" });
  assert.deepEqual(policyParams, { query: "winter", key: policy.key, status: "active", limit: 20 });
});

test("promotions are narrowed by how they start, stack and rank, codes by how they begin, and both are sorted by the caller's choice", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: null }));
  const promotions = [
    { index: "promotions", activation: "codes", stacking: "stop_after", priority: 10, sort_field: "priority", sort_direction: "asc" },
    { index: "promotions", activation: "automatic", stacking: "continue", priority: 0, sort_field: "updated_at", sort_direction: "desc" },
  ];
  const codes = [
    { index: "promotion_codes", query: "WIN", promotion_id: id, sort_field: "code", sort_direction: "asc" },
    { index: "promotion_codes", query: "WIN", sort_field: "updated_at", sort_direction: "desc" },
  ];
  for (const filters of promotions) await commerce().promotion.find({ space_id: space, ...filters });
  for (const filters of codes) await commerce().promotionCode.find({ space_id: space, ...filters });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ...promotions.map((filters) => ["POST", `/v1/spaces/${space}/promotions/query`, filters]),
    ...codes.map((filters) => ["POST", `/v1/spaces/${space}/promotion-codes/query`, filters]),
  ]);
});

test("a promotion is created under the app-picked id with the amount it takes off, and who gets it stays on the access rules", async (context) => {
  const calls = recordFetch(context, () => ({ id }));
  const chosenRecords = {
    type: "records",
    collection_id: "3e5a7c9b-1d2f-4b4c-8a6e-0f2b4d6c8e1a",
    link_field_id: "4f6b8d0c-2e3a-4c5d-9b7f-1a3c5e7d9f2b",
    field_id: "5a7c9e1d-3f4b-4d6e-8c8a-2b4d6f8e0a3c",
    record_ids: ["6b8d0f2e-4a5c-4e7f-9d9b-3c5e7a9f1b4d", "7c9e1a3f-5b6d-4f8a-8e0c-4d6f8b0a2c5e"],
  };
  const create = {
    id,
    key: "warm-drinks",
    activation: { type: "codes" },
    limit: { type: "limited", max_uses: 100 },
    buyer_limit: { type: "limited", max_uses: 1 },
    effects: [{ id: effectId, type: { type: "item_percentage", target: chosenRecords, basis_points: 1000 } }],
    stacking: { type: "continue" },
    priority: 0,
    schedule: { type: "from", starts_at: 1_800_000_000_000 },
    status: { type: "active" },
  };
  const { id: _id, activation: _activation, ...editable } = create;
  const change = {
    ...editable,
    expected_updated_at: 2,
    limit: { type: "limited", max_uses: 200 },
    buyer_limit: { type: "unlimited" },
    stacking: { type: "stop_after" },
    schedule: { type: "window", starts_at: 1_800_000_000_000, ends_at: 1_800_086_400_000 },
  };
  await commerce().promotion.create({ space_id: space, ...create });
  await commerce().promotion.update({ space_id: space, id, ...change });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${space}/promotions`, create],
    ["PUT", `/v1/spaces/${space}/promotions/${id}`, change],
  ]);
  for (const call of calls) {
    for (const removed of ["conditions", "fields", "blocks"]) assert.equal(removed in call.body, false, removed);
  }
  await assert.rejects(async () => commerce().promotion.create({ space_id: space, ...create, id: "warm-drinks" }), {
    name: "TypeError",
    message: "The promotion id must be a canonical UUID v4 picked by the app",
  });
  assert.equal(calls.length, 2);
});

test("every effect of a promotion goes out as its own flat kind", async (context) => {
  const calls = recordFetch(context, () => ({ id }));
  const products = { type: "products", product_ids: [codeId] };
  const amounts = [{ amount: 10, currency: "eur" }, { amount: 20, currency: "bam" }];
  const effects = [
    { type: "item_percentage", target: products, basis_points: 500 },
    { type: "item_fixed_per_unit", target: { type: "product_variants", variant_ids: [codeId] }, amounts },
    { type: "item_fixed_once_per_order", target: { type: "access", access_ids: [codeId] }, amounts },
    { type: "order_percentage", basis_points: 700 },
    { type: "order_fixed", amounts },
    { type: "delivery_percentage", basis_points: 10_000 },
    { type: "delivery_fixed", amounts },
    { type: "buy_x_get_y", buy: { target: products, quantity: 2 }, get: { target: { type: "all_eligible_items" }, quantity: 1, basis_points: 10_000 } },
  ].map((type, index) => ({ id: `${index}c9e1b3d-5f2a-4c4e-8b6d-0a2c4e6f8b1d`, type }));
  await commerce().promotion.create({
    space_id: space,
    id,
    key: "all-kinds",
    activation: { type: "automatic" },
    limit: { type: "unlimited" },
    buyer_limit: { type: "unlimited" },
    effects,
    stacking: { type: "stop_after" },
    priority: 1,
    schedule: { type: "always" },
    status: { type: "draft" },
  });
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].body.effects, effects);
});

test("the access rule that applies promotions names them and the conditions its holders must meet", async (context) => {
  const accessId = "0e2a4c6e-8b1d-4f3a-9c5e-7d9b1f3a5c7e";
  const products = { type: "products", product_ids: [codeId] };
  const rule = {
    id: "1f3b5d7f-9c2e-4a4b-8d6f-8e0a2c4e6a8b",
    type: {
      type: "apply_promotions",
      promotion_ids: [id],
      conditions: [
        { type: "signed_in" },
        { type: "identity", identity_ids: ["2a4c6e8a-0d3f-4b5c-9e7a-9f1b3d5f7b9c"] },
        { type: "market", market_ids: ["3b5d7f9b-1e4a-4c6d-8f8b-0a2c4e6a8c0d"] },
        { type: "minimum_subtotal", amounts: [{ amount: 100, currency: "eur" }, { amount: 200, currency: "bam" }] },
        { type: "item_quantity_at_least", target: products, min: 3 },
        { type: "item_quantity_between", target: products, min: 2, max: 5 },
      ],
    },
  };
  const calls = recordFetch(context, () => ({ id: accessId }));
  await arky().access.create({ space_id: space, id: accessId, key: "regulars", conditions: [], rules: [rule] });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${space}/access`, { id: accessId, key: "regulars", conditions: [], rules: [rule] }],
  ]);
});

test("a promotion code is created under the app-picked id and edited by version", async (context) => {
  const calls = recordFetch(context, () => ({ id: codeId }));
  await commerce().promotionCode.create({ space_id: space, id: codeId, promotion_id: id, code: "WINTER_10", limit: { type: "limited", max_uses: 100 }, status: { type: "active" } });
  await commerce().promotionCode.update({ space_id: space, id: codeId, expected_updated_at: 3, code: "WINTER_10", limit: { type: "limited", max_uses: 200 }, status: { type: "archived" } });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${space}/promotion-codes`, { id: codeId, promotion_id: id, code: "WINTER_10", limit: { type: "limited", max_uses: 100 }, status: { type: "active" } }],
    ["PUT", `/v1/spaces/${space}/promotion-codes/${codeId}`, { expected_updated_at: 3, code: "WINTER_10", limit: { type: "limited", max_uses: 200 }, status: { type: "archived" } }],
  ]);
  await assert.rejects(async () => commerce().promotionCode.create({ space_id: space, id: "WINTER_10", promotion_id: id, code: "WINTER_10", limit: { type: "unlimited" }, status: { type: "active" } }), TypeError);
  assert.equal(calls.length, 2);
});

test("a batch of promotion codes goes in one call under the promotion, each code with its own app-picked id, and refuses an invented id before sending", async (context) => {
  const otherCodeId = "6a2e9f14-3c57-4b08-9d61-2f8a4c7e0b93";
  const codes = [
    { id: codeId, code: "SPRING-A1", limit: { type: "limited", max_uses: 1 }, status: { type: "active" } },
    { id: otherCodeId, code: "SPRING-A2", limit: { type: "limited", max_uses: 1 }, status: { type: "active" } },
  ];
  const created = codes.map((code) => ({ ...code, space_id: space, promotion_id: id, uses: 0, created_at: 1, updated_at: 1 }));
  const calls = recordFetch(context, () => created);
  assert.deepEqual(await commerce().promotionCode.createBatch({ space_id: space, promotion_id: id, codes }), created);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${space}/promotions/${id}/codes/batch`, { codes }],
  ]);
  await assert.rejects(async () => commerce().promotionCode.createBatch({ space_id: space, promotion_id: id, codes: [{ ...codes[0], id: "SPRING-A1" }] }), TypeError);
  assert.equal(calls.length, 1);
});

test("a client reads a promotion's key by id with one request and no effects or counters", async (context) => {
  const shown = { id, key: "winter-sale" };
  const calls = recordFetch(context, () => shown);
  const client = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  const space_id = storefrontIdentity.spaceId;
  const clientBase = `/v1/spaces/${space_id}`;
  assert.deepEqual(await client.commerce.promotion.get({ space_id, id }), shown);
  await client.commerce.promotion.get({ space_id, id: "promotion/one" });
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body]), [
    ["GET", `${clientBase}/promotions/${id}`, null],
    ["GET", `${clientBase}/promotions/promotion%2Fone`, null],
  ]);
  for (const call of calls) {
    assert.equal(call.headers.get("x-arky-space-id"), null);
    assert.equal(call.headers.get("x-arky-sales-channel-id"), null);
    assert.equal(call.headers.get("x-arky-locale"), null);
  }
  assert.equal("query" in client, false);
});
