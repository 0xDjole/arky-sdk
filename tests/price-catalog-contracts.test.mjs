import assert from "node:assert/strict";
import test from "node:test";
import { createArky, initialize } from "../dist/index.js";
import { fixedIdFactories, ids, recordFetch, storefrontIdentity } from "./helpers/arky-fixtures.mjs";

const baseUrl = "https://api.price-catalog.test";
const spaceId = "8ccad9a6-502e-440b-8373-b0fbaf36154c";
const salesChannelId = "4d2e8f10-6b37-4a95-9c12-7e3a5b0d8f14";
const marketId = "9c1d5e83-4a27-4f60-b8e2-6d3a0f7c1b94";
const targetMarketId = "0f4e8b26-7a13-4c95-b2e8-6f1a3d9c5e71";
const priceId = "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d";
const productId = "2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e";
const variantId = "3c4d5e6f-7a8b-4c9d-0e1f-2a3b4c5d6e7f";
const collectionId = "4d5e6f7a-8b9c-4d0e-9f2a-3b4c5d6e7f80";
const linkFieldId = "5e6f7a8b-9c0d-4e1f-8a3b-4c5d6e7f8091";
const fieldId = "6f7a8b9c-0d1e-4f2a-9b4c-5d6e7f8091a2";
const recordId = "66cdf635-85b5-44a3-ae67-e3f5678e7f15";

test("admin commerce price CRUD, batch, and copy hit exact routes", async (context) => {
  const price = {
    id: priceId,
    space_id: spaceId,
    price_list_id: ids.priceList,
    market_id: marketId,
    target: { type: "product_variant", product_id: productId, variant_id: variantId },
    amount: 2500,
    compare_at: { type: "none" },
    changes: [],
    schedule: { type: "always" },
    status: { type: "active" },
    position: 0,
    created_at: 1,
    updated_at: 2,
  };
  const calls = recordFetch(context, (call) => {
    if (call.method === "DELETE") return { deleted: true, id: priceId };
    if (call.path.endsWith("/prices/batch")) return [{ type: "deleted", id: priceId, deleted: true }];
    if (call.path.endsWith("/prices/copy")) return { copied: 1, skipped: 0, cursor: null };
    if (call.path.endsWith("/prices") && call.method === "GET") return { items: [price], cursor: null };
    return price;
  });

  const admin = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });

  await admin.commerce.price.find({
    space_id: spaceId,
    price_list_id: ids.priceList,
    market_id: marketId,
    parent: { type: "product", product_id: productId },
  });
  await admin.commerce.price.get({ space_id: spaceId, id: priceId });
  await admin.commerce.price.create({
    space_id: spaceId,
    id: priceId,
    price_list_id: ids.priceList,
    market_id: marketId,
    target: { type: "product_variant", product_id: productId, variant_id: variantId },
    amount: 2500,
    compare_at: { type: "none" },
    changes: [],
    schedule: { type: "always" },
    status: { type: "active" },
    position: 0,
  });
  await admin.commerce.price.update({
    space_id: spaceId,
    id: priceId,
    expected_updated_at: 2,
    amount: 2700,
    compare_at: { type: "compare_at", amount: 3000 },
    changes: [],
    schedule: { type: "always" },
    status: { type: "active" },
    position: 0,
  });
  assert.deepEqual(await admin.commerce.price.batch({
    space_id: spaceId,
    operations: [{ type: "delete", id: priceId, expected_updated_at: 2 }],
  }), [{ type: "deleted", id: priceId, deleted: true }]);
  await admin.commerce.price.copy({
    space_id: spaceId,
    source_market_id: marketId,
    source_price_list_id: ids.priceList,
    target_market_id: targetMarketId,
    target_price_list_id: ids.otherPriceList,
  });
  await admin.commerce.price.delete({ space_id: spaceId, id: priceId, expected_updated_at: 3 });

  assert.equal(calls[0].url.pathname, `/v1/spaces/${spaceId}/prices`);
  assert.deepEqual(Object.fromEntries(calls[0].url.searchParams), {
    price_list_id: ids.priceList,
    market_id: marketId,
    parent: JSON.stringify({ type: "product", product_id: productId }),
  });
  assert.equal(calls[1].url.pathname, `/v1/spaces/${spaceId}/prices/${priceId}`);
  assert.equal(calls[2].method, "POST");
  assert.equal(calls[2].url.pathname, `/v1/spaces/${spaceId}/prices`);
  assert.deepEqual(calls[2].body.changes, []);
  assert.equal(calls[3].method, "PUT");
  assert.equal("price_list_id" in calls[3].body, false);
  assert.equal("market_id" in calls[3].body, false);
  assert.equal("target" in calls[3].body, false);
  assert.deepEqual(calls[3].body.changes, []);
  assert.equal(calls[4].url.pathname, `/v1/spaces/${spaceId}/prices/batch`);
  assert.deepEqual(calls[4].body, { operations: [{ type: "delete", id: priceId, expected_updated_at: 2 }] });
  assert.equal(calls[5].url.pathname, `/v1/spaces/${spaceId}/prices/copy`);
  assert.equal(calls[5].body.source_price_list_id, ids.priceList);
  assert.equal(calls[5].body.target_price_list_id, ids.otherPriceList);
  assert.equal(calls[6].method, "DELETE");
  assert.equal(calls[6].url.pathname, `/v1/spaces/${spaceId}/prices/${priceId}`);
  assert.deepEqual(Object.fromEntries(calls[6].url.searchParams), { expected_updated_at: "3" });
});

test("client commerce catalog endpoints forward query scope cleanly without headers", async (context) => {
  const access = {
    space_id: spaceId,
    market_id: marketId,
    sales_channel_id: salesChannelId,
    price_lists: [{ price_list_id: ids.priceList, key: "retail", item_type: "product", level: { type: "buy", mode: { type: "instant" } } }],
  };
  const item = {
    id: productId,
    space_id: spaceId,
    market_id: marketId,
    price_list_id: ids.priceList,
    type: "product",
    item: { type: "product", product_id: productId },
    level: { type: "buy", mode: { type: "instant" } },
    currency: "usd",
    sort_position: 0,
    price_summaries: [{ basis: { type: "product_unit" }, min_amount: 1200, max_amount: 1500, price_count: 2 }],
  };
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith("/catalog-access")) return access;
    if (call.path.endsWith("/query")) return { items: [item], cursor: null };
    return { items: [], cursor: null };
  });

  const records = [
    { type: "linked_to", record_ids: [recordId], include_descendants: false },
    { type: "select_all", collection_id: collectionId, link_field_id: linkFieldId, field_id: fieldId, option_keys: ["wifi", "parking"] },
  ];
  const client = createArky({ apiUrl: baseUrl, ...fixedIdFactories });
  await client.commerce.catalog.getAccess({
    space_id: spaceId,
    sales_channel_id: salesChannelId,
    market_id: marketId,
  });
  await client.commerce.catalog.find({
    space_id: spaceId,
    index: "storefront",
    include_price: true,
    types: ["product"],
    records,
  });

  assert.equal(calls[0].url.pathname, `/v1/spaces/${spaceId}/catalog-access`);
  assert.deepEqual(Object.fromEntries(calls[0].url.searchParams), {
    sales_channel_id: salesChannelId,
    market_id: marketId,
  });
  assert.equal(calls[1].method, "POST");
  assert.equal(calls[1].url.pathname, `/v1/spaces/${spaceId}/catalog-items/query`);
  assert.deepEqual(calls[1].body, {
    index: "storefront",
    include_price: true,
    types: ["product"],
    records,
  });
  assert.equal("query" in client.commerce.catalog, false);
  assert.equal("findItems" in client.commerce.catalog, false);
  assert.equal("getItemByParent" in client.commerce.catalog, false);
  assert.equal("findPrices" in client.commerce.catalog, false);
  for (const call of calls) {
    assert.equal(call.headers.has("x-arky-space-id"), false);
    assert.equal(call.headers.has("x-arky-sales-channel-id"), false);
    assert.equal(call.headers.has("x-arky-market"), false);
  }
});

test("client and store catalog.find forward params straight to POST /v1/spaces/{space_id}/catalog-items/query with zero scope injection", async (context) => {
  const bookingServiceId = "77cdf635-85b5-44a3-ae67-e3f5678e7f16";
  const identityId = "99cdf635-85b5-44a3-ae67-e3f5678e7f18";
  const linkedField = { collection_id: collectionId, link_field_id: linkFieldId, field_id: fieldId };
  const item = {
    level: { type: "buy", mode: { type: "instant" } },
    id: productId,
    space_id: spaceId,
    market_id: marketId,
    price_list_id: ids.priceList,
    type: "product",
    item: { type: "product", product_id: productId },
    currency: "usd",
    sort_position: 0,
    price_summaries: [
      { basis: { type: "product_unit" }, min_amount: 1200, max_amount: 2500, price_count: 3, matching_min_amount: 1400 },
    ],
  };
  const calls = recordFetch(context, (call) => {
    if (call.method === "GET" && call.path === `/v1/spaces/${ids.space}/setup`) {
      return { key: "shop", payment_options: [], sign_in: [] };
    }
    return { items: [item], cursor: "next:/+==" };
  });

  const client = createArky({ apiUrl: baseUrl, ...fixedIdFactories });
  const fullBody = {
    company_id: ids.company,
    company_location_id: ids.companyLocation,
    include_price: true,
    buy_only: true,
    types: ["product", "booking_service"],
    records: [
      { type: "linked_to", record_ids: [recordId], include_descendants: true },
      { type: "reference", ...linkedField, ids: [identityId, bookingServiceId] },
    ],
    choices: [
      { type: "select_any", ...linkedField, option_keys: ["m"] },
      { type: "number", ...linkedField, operation: "less_than_or_equal", value: 40 },
    ],
    price: { min_amount: 1000, max_amount: 3000 },
    price_basis: { type: "booking_per_guest" },
    sort: "starting_price",
    direction: "asc",
    limit: 20,
    cursor: null,
  };
  const clientPage = await client.commerce.catalog.find(
    { space_id: spaceId, index: "catalog-main", ...fullBody },
    { headers: { "X-Trace-Id": "catalog-query" } },
  );
  assert.equal(clientPage.items[0].price_summaries[0].matching_min_amount, 1400);
  assert.equal(calls[0].method, "POST");
  assert.equal(calls[0].path, `/v1/spaces/${spaceId}/catalog-items/query`);
  assert.equal(calls[0].headers.get("X-Trace-Id"), "catalog-query");
  assert.deepEqual(calls[0].body, { index: "catalog-main", ...fullBody });

  const rankedParams = {
    mode: "hybrid",
    query: "blue silk",
    cursor: clientPage.cursor,
  };
  await client.commerce.catalog.find({ space_id: spaceId, index: "catalog-main", ...rankedParams });
  assert.deepEqual(calls[1].body, { index: "catalog-main", ...rankedParams });

  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl: baseUrl, market: "ita", locale: "it" });
  await store.commerce.catalog.find(
    { index: "catalog-main", mode: "semantic", query: "silk shirt" },
    { headers: { "X-Store-Trace": "before-setup" } },
  );
  assert.equal(calls[2].method, "POST");
  assert.equal(calls[2].path, `/v1/spaces/${ids.space}/catalog-items/query`);
  assert.equal(calls[2].headers.get("X-Store-Trace"), "before-setup");
  assert.deepEqual(calls[2].body, {
    index: "catalog-main",
    mode: "semantic",
    query: "silk shirt",
  });
  assert.equal("sales_channel_id" in calls[2].body, false);
  assert.equal("market_id" in calls[2].body, false);
  assert.equal("language" in calls[2].body, false);
  assert.equal("price_list_id" in calls[2].body, false);
  assert.equal("space_id" in calls[2].body, false);

  await store.space.load();
  await store.commerce.catalog.find({ index: "catalog-main", buy_only: true });
  const forwardedCall = calls.at(-1);
  assert.deepEqual(forwardedCall.body, {
    index: "catalog-main",
    buy_only: true,
  });
  assert.equal("sales_channel_id" in forwardedCall.body, false);
  assert.equal("market_id" in forwardedCall.body, false);
  assert.equal("language" in forwardedCall.body, false);
  assert.equal("price_list_id" in forwardedCall.body, false);
  assert.equal("space_id" in forwardedCall.body, false);
});

test("arky catalog.find and store catalog.find reject malformed payloads and invalid pagination before transport", async (context) => {
  const client = createArky({ apiUrl: baseUrl, ...fixedIdFactories });
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl: baseUrl, market: "ita", locale: "it" });
  const calls = recordFetch(context, () => assert.fail("unexpected request"));

  for (const invalid of [
    null,
    [],
    new Date(),
    { space_id: "not-uuid", index: "catalog" },
    { space_id: spaceId, index: "" },
    { space_id: spaceId, index: " catalog " },
  ]) {
    await assert.rejects(async () => client.commerce.catalog.find(invalid), TypeError);
  }
  const invalidParams = [
    { limit: 0 },
    { limit: 1.5 },
    { cursor: "" },
    { cursor: " next " },
  ];
  for (const params of invalidParams) {
    await assert.rejects(async () => client.commerce.catalog.find({ space_id: spaceId, index: "catalog", ...params }), TypeError);
  }

  for (const invalid of [
    null,
    [],
    new Date(),
    { index: "" },
    { index: " catalog " },
    { index: "catalog", limit: 0 },
    { index: "catalog", cursor: "" },
  ]) {
    await assert.rejects(async () => store.commerce.catalog.find(invalid), TypeError);
  }
  assert.equal(calls.length, 0);
});
