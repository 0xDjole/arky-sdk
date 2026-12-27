import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { QueryClient } from "@tanstack/react-query";
import { createArky, initialize } from "../dist/index.js";
import { ARKY_METHOD_TYPES, createArkyReact } from "../dist/react.js";
import { apiUrl, errorResponse, factoryId, fixedIdFactories, ids, recordFetch, signedInStorage, storefrontIdentity } from "./helpers/arky-fixtures.mjs";

const admin = () => createArky({ apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
const space_id = ids.space;
const base = `/v1/spaces/${space_id}`;

test("staff create, inspect and delete unified lookup and search indexes by exact ID", async (context) => {
  const { index } = admin();
  const indexesPath = `${base}/indexes`;
  const collection_id = factoryId(2);
  const provider_id = factoryId(9);
  const definitions = [
    {
      id: factoryId(12),
      key: "schemas",
      type: { type: "collection_search" },
      replaces: { type: "replaces", index_id: factoryId(13) },
      status: { type: "ready" },
    },
    {
      id: factoryId(1),
      key: "by-author-date",
      type: { type: "record_lookup", collection_id, field_ids: [factoryId(3), factoryId(4)], unique: false },
      replaces: { type: "none" },
      status: { type: "building", replaces: { type: "none" }, claim_id: factoryId(20), upper_bound: { type: "none" }, cursor: { type: "after", key: "k" }, processed: 32, attempt: 1 },
    },
    {
      id: factoryId(3),
      key: "staff-posts",
      type: {
        type: "staff_record_search",
        collection_id,
        embedding: { type: "embedded", config: { fields: [factoryId(3), factoryId(4)], provider_id, model: "text-embedding-3-large", dimensions: 3072 } },
      },
      replaces: { type: "replaces", index_id: factoryId(4) },
      status: { type: "queued", replaces: { type: "replaces", index_id: factoryId(4) }, attempt: 0 },
    },
    {
      id: factoryId(5),
      key: "by-status-key",
      type: { type: "product_lookup", fields: ["status", "key"], unique: true },
      replaces: { type: "replaces", index_id: factoryId(6) },
      status: { type: "failed", reason: { type: "duplicate_values", item_ids: [ids.product, ids.otherProduct] }, cleanup: { type: "waiting", attempt: 1 } },
    },
    {
      id: factoryId(7),
      key: "catalog-products",
      type: {
        type: "product_search",
        fields: ["key"],
        links: [{ collection_id, link_field_id: factoryId(10), field_ids: [factoryId(3)], parent_field_ids: [factoryId(8)] }],
        embedding: { type: "embedded", config: { fields: ["key", `${collection_id}.${factoryId(10)}.${factoryId(3)}`], provider_id, model: "text-embedding-3-small", dimensions: 512 } },
      },
      status: { type: "ready" },
    },
  ];
  const calls = recordFetch(context, ({ method, path, body: requestBody }) => {
    if (method === "DELETE") return { deleted: true };
    const { body, status } = (() => {
      const match = definitions.find((entry) => (path === indexesPath ? entry.id === requestBody?.id : path === `${indexesPath}/${entry.id}`));
      return { body: match, status: match.status };
    })();
    const { replaces: _replaces, status: _ignored, ...stored } = body;
    return {
      space_id,
      ...stored,
      created_at: 1,
      updated_at: 2,
      status: method === "POST" ? { type: "queued", replaces: requestBody.replaces ?? { type: "none" }, attempt: 0 } : status,
    };
  });
  assert.deepEqual(Object.keys(index).sort(), ["available", "create", "delete", "find", "get", "getByKey"]);
  for (const entry of definitions) {
    const { status, ...requestBody } = entry;
    const queued = await index.create({ space_id, ...requestBody });
    assert.deepEqual(queued.status, { type: "queued", replaces: entry.replaces ?? { type: "none" }, attempt: 0 });
    assert.deepEqual(queued.type, entry.type);
    assert.equal("replaces" in queued, false);
    const current = await index.get({ space_id, id: entry.id });
    assert.deepEqual(current.status, status);
    assert.deepEqual(await index.delete({ space_id, id: entry.id, expected_updated_at: current.updated_at }), { deleted: true });
  }
  assert.deepEqual(
    calls.map(({ method, path, url, body }) => [method, path + url.search, body]),
    definitions.flatMap(({ status: _status, ...entry }) => [
      ["POST", indexesPath, entry],
      ["GET", `${indexesPath}/${entry.id}`, null],
      ["DELETE", `${indexesPath}/${entry.id}?expected_updated_at=2`, null],
    ]),
  );
});

test("entity .find sends flat lookup tuples, search filters and cursors in POST /v1/spaces/{space_id}/<entity>/query", async (context) => {
  const client = admin();
  const collection_id = factoryId(9);
  const page = { items: [{ id: factoryId(1) }], cursor: "opaque:/+==" };
  const calls = recordFetch(context, () => page);
  const recordLookup = {
    collection_id,
    index: "by-author-date",
    values: [ids.user, { gt: "2025-01-01" }],
    direction: "desc",
    limit: 1,
  };
  const productLookup = {
    index: "by-status-date",
    values: ["active", { gte: 180, lt: 300 }],
  };
  const next = { ...recordLookup, cursor: page.cursor };
  const productSearch = {
    index: "catalog-products",
    query: "silk",
    status: "active",
    sort_field: "updated_at",
    sort_direction: "desc",
    created_at_from: 100,
    created_at_to: 200,
    limit: 3,
    cursor: null,
    records: [
      { type: "linked_to", record_ids: [factoryId(2)], include_descendants: true },
      { type: "text", collection_id, link_field_id: factoryId(10), field_id: factoryId(3), values: ["silk"] },
      { type: "number", collection_id, link_field_id: factoryId(10), field_id: factoryId(4), operation: "greater_than", value: 10 },
    ],
  };
  const recordSearch = {
    collection_id,
    index: "staff-posts",
    query: "silk",
    filters: [{ type: "text", key: "fabric", values: ["silk"] }, { type: "product", key: "product", product_ids: [ids.product] }],
  };
  assert.deepEqual(await client.content.collectionRecord.find({ space_id, ...recordLookup }, { headers: { "X-Trace-Id": "lookup" } }), page);
  assert.equal(calls[0].headers.get("X-Trace-Id"), "lookup");
  await client.content.collectionRecord.find({ space_id, ...next });
  assert.deepEqual(await client.commerce.product.find({ space_id, ...productLookup }), page);
  assert.deepEqual(await client.commerce.product.find({ space_id, ...productSearch }), page);
  await client.content.collectionRecord.find({ space_id, ...recordSearch });
  const { collection_id: _cid1, ...recordLookupBody } = recordLookup;
  const { collection_id: _cid2, ...nextBody } = next;
  const { collection_id: _cid3, ...recordSearchBody } = recordSearch;
  assert.deepEqual(
    calls.map(({ method, path, body }) => [method, path, body]),
    [
      ["POST", `${base}/collections/${collection_id}/records/query`, recordLookupBody],
      ["POST", `${base}/collections/${collection_id}/records/query`, nextBody],
      ["POST", `${base}/products/query`, productLookup],
      ["POST", `${base}/products/query`, productSearch],
      ["POST", `${base}/collections/${collection_id}/records/query`, recordSearchBody],
    ],
  );
  for (const call of calls) {
    assert.equal("context" in call.body, false);
    assert.equal("params" in call.body, false);
  }
});

test("removed central query methods and legacy per-resource index managers are absent", () => {
  const instance = admin();
  assert.equal("query" in instance, false);
  assert.equal("query" in instance.me, false);
  assert.equal(instance.content.collectionIndex, undefined);
  assert.equal(instance.commerce.productIndex, undefined);
  assert.equal(instance.commerce.catalogIndex, undefined);
  assert.equal(instance.space.index, undefined);
  assert.equal(instance.content.collection.query, undefined);
  assert.equal(instance.content.collectionRecord.query, undefined);
  assert.equal(instance.content.record, undefined);
  assert.equal(instance.commerce.product.query, undefined);
  assert.equal(instance.commerce.catalog.query, undefined);
  assert.equal(instance.commerce.catalog.findItems, undefined);
});

test("index.create, index.delete, index.available and flat .find validate inputs before sending", async (context) => {
  const instance = admin();
  const calls = recordFetch(context, () => ({ items: [], cursor: null }));
  await assert.rejects(
    async () => instance.index.create({ space_id, id: factoryId(1), key: "k", type: null }),
    TypeError,
  );
  await assert.rejects(
    async () => instance.index.create({ space_id, id: factoryId(1), key: " ", type: { type: "collection_search" } }),
    TypeError,
  );
  await assert.rejects(
    async () => instance.index.create({ space_id, id: "bad", key: "k", type: { type: "collection_search" } }),
    TypeError,
  );
  await assert.rejects(async () => instance.index.delete({ space_id, id: "by-brand", expected_updated_at: 1 }), TypeError);
  await assert.rejects(async () => instance.index.available({ space_id, target: " " }), TypeError);
  await assert.rejects(
    async () => instance.index.available({ space_id, target: "records", collection_id: "bad" }),
    TypeError,
  );

  for (const request of [
    null,
    { space_id, index: "" },
    { space_id, index: " spaced" },
    { space_id, index: "items", limit: 0 },
    { space_id, index: "items", limit: -1 },
    { space_id, index: "items", limit: 0.5 },
    { space_id, index: "items", limit: Infinity },
    { space_id, index: "items", cursor: "" },
    { space_id, index: "items", cursor: " padded" },
    { space_id, index: "items", values: ["a"], cursor: null },
  ]) {
    await assert.rejects(async () => instance.commerce.product.find(request), TypeError);
  }
  await assert.rejects(async () => instance.me.findSpaces({ index: " " }), TypeError);
  await assert.rejects(async () => instance.me.findBookings({ space_id: "bad", index: "orders" }), TypeError);
  assert.equal(calls.length, 0);
});

test("owners list indexes and query available indexes by target via /indexes and /indexes/available", async (context) => {
  const { index } = admin();
  const cursor = "opaque:+/==";
  const stored = { space_id, created_at: 100, updated_at: 200 };
  const page = {
    items: [
      { ...stored, id: factoryId(1), key: "articles", type: { type: "record_search", collection_id: factoryId(2), embedding: { type: "none" } }, status: { type: "queued", replaces: { type: "none" }, attempt: 0 } },
      { ...stored, id: factoryId(3), key: "by-status", type: { type: "product_lookup", fields: ["status"], unique: false }, status: { type: "ready" } },
    ],
    cursor,
  };
  const end = { items: [], cursor: null };
  const availableProducts = [{ id: factoryId(4), key: "catalog", type: "product_search" }];
  const calls = recordFetch(context, ({ path }, n) => {
    if (path.endsWith("/indexes/available")) return availableProducts;
    return n === 1 ? page : end;
  });

  assert.deepEqual(await index.find({ space_id }, { headers: { "X-Trace-Id": "list" } }), page);
  assert.equal(calls[0].headers.get("X-Trace-Id"), "list");
  assert.deepEqual(await index.find({ space_id, cursor }), end);
  for (const status of ["queued", "building", "ready", "failed", "removing"]) {
    assert.deepEqual(await index.find({ space_id, status, limit: 1 }), end);
  }
  assert.deepEqual(await index.available({ space_id, target: "products" }), availableProducts);
  assert.deepEqual(
    await index.available({ space_id, target: "records", collection_id: factoryId(2) }, { headers: { "X-Trace-Id": "records" } }),
    availableProducts,
  );
  assert.equal(calls.at(-1).headers.get("X-Trace-Id"), "records");
  assert.deepEqual(
    calls.slice(-2).map(({ method, path, query }) => [method, path, query]),
    [
      ["GET", `${base}/indexes/available`, { target: "products" }],
      ["GET", `${base}/indexes/available`, { target: "records", collection_id: factoryId(2) }],
    ],
  );
});

test("catalog callers can handle stale pages without a silent first-page retry", async (context) => {
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, market: "ita", locale: "it" });
  const calls = recordFetch(context, () => errorResponse(409, "INDEX.STALE_CURSOR", "Stale cursor"));
  const params = { index: "catalog-main", query: "silk", cursor: "stale-cursor" };
  await assert.rejects(
    store.commerce.catalog.find(params, { resetStaleCursor: false, headers: { "X-Trace-Id": "restart" } }),
    (error) => error.statusCode === 409 && error.code === "INDEX.STALE_CURSOR",
  );
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].body, params);
  assert.deepEqual(calls[0].query, {});
  assert.equal(calls[0].headers.get("X-Trace-Id"), "restart");
});

test("store.commerce.catalog.find forwards params verbatim without sales_channel_id, market_id or language injection and restarts once on 409", async (context) => {
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, market: "ita", locale: "it" });
  assert.equal("query" in store, false);
  const client = createArky({ ...fixedIdFactories, apiUrl });
  const page = { items: [{ id: factoryId(1) }], cursor: "opaque.cursor" };
  let attempt = 0;
  const calls = recordFetch(context, () => {
    attempt += 1;
    if (attempt === 2) return errorResponse(409, "INDEX.STALE_CURSOR", "Stale cursor");
    return page;
  });

  const catalogParams = { index: "catalog-main", query: "silk", mode: "hybrid", limit: 12, cursor: null };
  assert.deepEqual(await client.commerce.catalog.find({ space_id, ...catalogParams }), page);
  assert.deepEqual(await store.commerce.catalog.find({ index: "catalog-main", query: "silk", cursor: "stale-cursor" }), page);
  assert.deepEqual(
    calls.map(({ method, path, body }) => [method, path, body]),
    [
      ["POST", `${base}/catalog-items/query`, catalogParams],
      ["POST", `${base}/catalog-items/query`, { index: "catalog-main", query: "silk", cursor: "stale-cursor" }],
      ["POST", `${base}/catalog-items/query`, { index: "catalog-main", query: "silk", cursor: null }],
    ],
  );
  for (const call of calls) {
    assert.equal("sales_channel_id" in call.body, false);
    assert.equal("market_id" in call.body, false);
    assert.equal("tier" in call.body, false);
    assert.equal("language" in call.body, false);
    assert.equal("context" in call.body, false);
  }
});

test("store.content.loadRecords hydrates record pages from POST /collections/{collection_id}/records/query and rejects malformed pages", async (context) => {
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, market: "ita", locale: "it" });
  const collection_id = factoryId(9);
  const record = { id: factoryId(8), space_id, collection_id, key: "summer", fields: [], status: { type: "active" }, access: "read", created_at: 1, updated_at: 1 };
  const calls = recordFetch(context, (_, n) => {
    if (n === 1) return { items: [record], cursor: null };
    if (n === 2) return { items: [], cursor: "next" };
    return { items: "bad", cursor: null };
  });

  const loaded = await store.content.loadRecords(
    { collection_id, index: "booking-link-by-slug", values: ["summer"] },
    { locale: "en" },
  );
  assert.equal(loaded.cursor, null);
  assert.deepEqual(loaded.items[0].record, record);
  assert.equal(loaded.items[0].locale, "en");
  assert.equal(calls[0].method, "POST");
  assert.equal(calls[0].path, `${base}/collections/${collection_id}/records/query`);
  assert.deepEqual(calls[0].body, { index: "booking-link-by-slug", values: ["summer"] });

  await assert.rejects(
    store.content.loadRecords({ collection_id, index: "news", cursor: "next" }, { locale: "en" }),
    { code: "answer_mismatch" },
  );
  await assert.rejects(
    store.content.loadRecords({ collection_id, index: "news" }, { locale: "en" }),
    { code: "answer_mismatch" },
  );
});

test("staff bind a catalog_item_search index to its sales channel, market, tier and languages, and React hooks classify entity methods", async (context) => {
  const { index } = admin();
  const client = createArky({ apiUrl, ...fixedIdFactories, sessionStorage: signedInStorage() });
  assert.equal("query" in ARKY_METHOD_TYPES, false);
  assert.equal("me.query" in ARKY_METHOD_TYPES, false);
  assert.equal(ARKY_METHOD_TYPES["index.find"], "read");
  assert.equal(ARKY_METHOD_TYPES["index.available"], "read");

  const { ArkyProvider, useArky } = createArkyReact();
  const inspectHooks = (instance, queryClient = new QueryClient()) => {
    let seen;
    function Probe() {
      seen = useArky();
      return null;
    }
    renderToString(createElement(ArkyProvider, { client: instance, queryClient }, createElement(Probe)));
    return seen;
  };
  const adminHooks = inspectHooks(admin());
  assert.deepEqual(Object.keys(adminHooks.index.available).sort(), ["key", "options", "useQuery"]);
  assert.deepEqual(Object.keys(adminHooks.index.find).sort(), [
    "infiniteKey", "infiniteOptions", "key", "options", "useInfiniteQuery", "useQuery",
  ]);
  assert.deepEqual(Object.keys(adminHooks.index.get).sort(), ["key", "options", "useQuery"]);
  assert.deepEqual(Object.keys(adminHooks.index.create).sort(), ["options", "useMutation"]);
  assert.deepEqual(Object.keys(adminHooks.index.delete).sort(), ["options", "useMutation"]);

  const clientHooks = inspectHooks(client);
  assert.equal("query" in clientHooks, false);
  assert.equal("query" in clientHooks.me, false);
  const queryInput = {
    space_id,
    index: "catalog-main",
    query: "silk",
    mode: "hybrid",
  };
  assert.deepEqual(
    clientHooks.commerce.catalog.find.options(queryInput).queryKey,
    clientHooks.commerce.catalog.find.key(queryInput),
  );

  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, market: "ita", locale: "it" });
  const storeHooks = inspectHooks(store);
  assert.equal("query" in storeHooks, false);
  assert.deepEqual(
    storeHooks.commerce.catalog.find.options({ index: "catalog-main", query: "linen" }).queryKey,
    storeHooks.commerce.catalog.find.key({ index: "catalog-main", query: "linen" }),
  );
  assert.notDeepEqual(
    storeHooks.commerce.catalog.find.key({ index: "catalog-main", query: "linen" }),
    storeHooks.commerce.catalog.find.key({ index: "catalog-main", query: "linen" }, { locale: "en" }),
  );

  const collection_id = factoryId(1);
  const parent_field_id = factoryId(2);
  const provider_id = factoryId(3);
  const idA = factoryId(4);
  const idB = factoryId(5);
  const replaced_id = factoryId(6);
  const link_field_id = factoryId(7);
  const field_id = factoryId(8);
  const title = `${collection_id}.${link_field_id}.${field_id}`;
  const indexesPath = `${base}/indexes`;
  const definitions = [
    {
      id: idA,
      key: "catalog-main",
      replaces: { type: "replaces", index_id: replaced_id },
      type: {
        type: "catalog_item_search",
        sales_channel_id: ids.channel,
        market_id: ids.market,
        price_list_id: ids.priceList,
        language: { type: "language", language: "it" },
        fields: ["key", title],
        links: [{ collection_id, link_field_id, field_ids: [field_id], parent_field_ids: [parent_field_id] }],
        embedding: { type: "embedded", config: { fields: [title], provider_id, model: "text-embedding-3-small", dimensions: 512 } },
      },
    },
    {
      id: idB,
      key: "catalog-minimal",
      type: {
        type: "catalog_item_search",
        sales_channel_id: ids.channel,
        market_id: ids.market,
        price_list_id: ids.otherPriceList,
        language: { type: "all" },
        fields: [],
        links: [],
        embedding: { type: "none" },
      },
    },
  ];
  const calls = recordFetch(context, ({ method, path, body }) => {
    if (method === "DELETE") return { deleted: true };
    if (path === indexesPath && method === "GET") {
      return {
        items: [
          {
            space_id,
            id: idA,
            key: "catalog-main",
            type: definitions[0].type,
            status: { type: "ready" },
            created_at: 10,
            updated_at: 20,
          },
        ],
        cursor: null,
      };
    }
    if (path === `${indexesPath}/available`) {
      return [{ id: idA, key: "catalog-main", type: "catalog_item_search" }];
    }
    const id = method === "POST" ? body.id : path.split("/").at(-1);
    const { replaces: _replaces, ...stored } = definitions.find((entry) => entry.id === id);
    return {
      space_id,
      ...stored,
      status: method === "POST" ? { type: "queued", replaces: body.replaces ?? { type: "none" }, attempt: 0 } : { type: "ready" },
      created_at: 10,
      updated_at: 20,
    };
  });

  for (const body of definitions) {
    const queued = await index.create({ space_id, ...body });
    assert.equal(queued.status.type, "queued");
    assert.equal("replaces" in queued, false);
    assert.deepEqual(queued.type, body.type);
    const ready = await index.get({ space_id, id: body.id });
    assert.equal(ready.status.type, "ready");
    assert.deepEqual(await index.delete({ space_id, id: body.id, expected_updated_at: ready.updated_at }), { deleted: true });
  }
  assert.deepEqual(
    await index.available({ space_id, target: "catalog_items" }, { headers: { "X-Trace-Id": "catalog-avail" } }),
    [{ id: idA, key: "catalog-main", type: "catalog_item_search" }],
  );
  const registry = await index.find({ space_id });
  assert.deepEqual(registry.items[0].type, definitions[0].type);
  assert.equal(calls.at(-2).headers.get("X-Trace-Id"), "catalog-avail");
  assert.deepEqual(
    calls.map(({ method, path, query, body }) => [method, path, query, body]),
    [
      ["POST", indexesPath, {}, definitions[0]],
      ["GET", `${indexesPath}/${idA}`, {}, null],
      ["DELETE", `${indexesPath}/${idA}`, { expected_updated_at: "20" }, null],
      ["POST", indexesPath, {}, definitions[1]],
      ["GET", `${indexesPath}/${idB}`, {}, null],
      ["DELETE", `${indexesPath}/${idB}`, { expected_updated_at: "20" }, null],
      ["GET", `${indexesPath}/available`, { target: "catalog_items" }, null],
      ["GET", indexesPath, {}, null],
    ],
  );
});
