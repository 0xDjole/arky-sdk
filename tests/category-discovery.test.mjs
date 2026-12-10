import assert from "node:assert/strict";
import test from "node:test";
import { createAdmin, createClient } from "../dist/index.js";
import { initialize } from "../dist/client.js";
import { fixedIdFactories, SessionStorage, storefrontIdentity } from "./helpers/arky-fixtures.mjs";

const TENANT_ID = "4b6e2a91-0c5d-4f37-8a2e-1d9c7b3f5e08";
const CATEGORY_ID = "1f3b5d7e-9a2c-4e6b-8d0f-2a4c6e8b0d1f";
const clientTenantId = "5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19";

test("Category discovery keeps native filters and paged children across both clients", async (context) => {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ url: new URL(url), method: init.method, body: init.body });
    return new Response(JSON.stringify({ items: [], cursor: "category:+/=" }), { headers: { "content-type": "application/json" } });
  });
  const admin = createAdmin({ apiUrl: "https://category.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const client = createClient({ ...fixedIdFactories, apiUrl: "https://category.test", sessionStorage: new SessionStorage() });
  const filters = { parent_id: "parent", ids: ["first", "second"], key: "topics", status: "active", query: "topics", limit: 1, sort_field: "key", sort_direction: "asc", created_at_from: 0, created_at_to: 2 };
  const page = await admin.category.find({ tenant_id: TENANT_ID, ...filters });
  assert.deepEqual(page, { items: [], cursor: "category:+/=" });
  await admin.category.find({ tenant_id: TENANT_ID, ...filters, cursor: page.cursor });
  assert.equal(calls[0].url.pathname, `/v1/tenants/${TENANT_ID}/categories`);
  assert.equal(calls[0].url.searchParams.has("tenant_id"), false);
  assert.deepEqual(JSON.parse(calls[0].url.searchParams.get("ids")), filters.ids);
  for (const [key, value] of Object.entries(filters).filter(([key]) => key !== "ids")) {
    assert.equal(calls[0].url.searchParams.get(key), String(value));
  }
  assert.equal(calls[1].url.searchParams.get("cursor"), page.cursor);
  for (const [api, tenantId] of [[admin, TENANT_ID], [client, clientTenantId]]) {
    const children = await api.category.findChildren({ tenant_id: tenantId, id: "parent", limit: 1 });
    assert.deepEqual(children, { items: [], cursor: "category:+/=" });
    await api.category.findChildren({ tenant_id: tenantId, id: "parent", limit: 1, cursor: children.cursor });
    assert.equal(calls.at(-1).url.searchParams.get("cursor"), children.cursor);
    assert.equal(calls.at(-1).url.searchParams.get("limit"), "1");
    assert.equal(calls.at(-1).url.searchParams.has("id"), false);
    assert.equal(calls.at(-1).url.searchParams.has("tenant_id"), false);
  }
  assert.equal(calls[2].url.pathname, `/v1/tenants/${TENANT_ID}/categories/parent/children`);
  assert.equal(calls[4].url.pathname, `/v1/client/tenants/${clientTenantId}/categories/parent/children`);
  assert.ok(calls.every((call) => call.method === "GET" && call.body === undefined));
});

test("Category writes carry the app-picked id, tagged statuses and the version, keeping path identities out of the body", async (context) => {
  const calls = [];
  const root = { id: CATEGORY_ID, tenant_id: TENANT_ID, type: { type: "product" }, key: "topics", parent_id: null, slugs: { en: "topics" }, blocks: [], schema: [], status: { type: "active" }, created_at: 1, updated_at: 1 };
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    const body = init.body ? JSON.parse(init.body) : undefined;
    calls.push({ url: new URL(url), method: init.method, body });
    if (init.method === "DELETE") return new Response(JSON.stringify({ ...root, status: { type: "deleting" } }), { headers: { "content-type": "application/json" } });
    return new Response(JSON.stringify({ ...root, ...body, type: root.type }), { headers: { "content-type": "application/json" } });
  });
  const api = createAdmin({ apiUrl: "https://category.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" }).category;
  const create = { id: CATEGORY_ID, type: "product", key: "topics", parent_id: null, slugs: { en: "topics" }, blocks: [], schema: [] };
  assert.deepEqual(await api.create({ tenant_id: TENANT_ID, ...create }), root);
  assert.equal(calls[0].url.pathname, `/v1/tenants/${TENANT_ID}/categories`);
  assert.deepEqual(calls[0].body, create);
  const updated = await api.update({ id: CATEGORY_ID, tenant_id: TENANT_ID, expected_updated_at: 1, status: { type: "archived" } });
  assert.deepEqual(updated.status, { type: "archived" });
  assert.deepEqual(calls[1].body, { expected_updated_at: 1, status: { type: "archived" } });
  assert.equal(calls[1].url.pathname, `/v1/tenants/${TENANT_ID}/categories/${CATEGORY_ID}`);
  const deleting = await api.delete({ tenant_id: TENANT_ID, id: CATEGORY_ID, expected_updated_at: 2 });
  assert.deepEqual(deleting.status, { type: "deleting" });
  assert.equal(calls[2].url.search, "?expected_updated_at=2");
  assert.equal(calls[2].body, undefined);
  for (const id of [undefined, "topics", CATEGORY_ID.toUpperCase()]) {
    await assert.rejects(async () => api.create({ tenant_id: TENANT_ID, ...create, id }), TypeError);
  }
  assert.equal(calls.length, 3);
});

test("client category reads go by id or by slug and kind on the plain route and by key and kind only through by-key", async (context) => {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ url: new URL(url), headers: new Headers(init.headers) });
    return new Response(JSON.stringify({ id: CATEGORY_ID }), { headers: { "content-type": "application/json" } });
  });
  const client = createClient({ ...fixedIdFactories, apiUrl: "https://category.test" });
  await client.category.get({ tenant_id: clientTenantId, id: CATEGORY_ID });
  await client.category.get({ tenant_id: clientTenantId, slug: "teme/sve", type: "product" });
  await client.category.getByKey({ tenant_id: clientTenantId, type: "product", key: "topics" });
  await client.category.getByKey({ tenant_id: clientTenantId, type: "standard_tenant", key: "a/b c" });
  assert.deepEqual(calls.map((call) => call.url.pathname + call.url.search), [
    `/v1/client/tenants/${clientTenantId}/categories/${CATEGORY_ID}`,
    `/v1/client/tenants/${clientTenantId}/categories/teme%2Fsve?type=product`,
    `/v1/client/tenants/${clientTenantId}/categories/by-key/topics?type=product`,
    `/v1/client/tenants/${clientTenantId}/categories/by-key/a%2Fb%20c?type=standard_tenant`,
  ]);
  for (const call of calls) assert.equal(call.headers.get("x-arky-locale"), null);
  assert.throws(() => client.category.get({ tenant_id: clientTenantId, key: "topics" }), /id or its slug; a key is read with getByKey/);
  assert.equal(calls.length, 4);
});

test("a missing category on the plain route is a 404 and the SDK does not retry it as a key", async (context) => {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url) => {
    calls.push(new URL(url).pathname);
    return new Response(JSON.stringify({ message: "Category not found", error: "CATEGORY.NOT_FOUND", status_code: 404 }), { status: 404, headers: { "content-type": "application/json" } });
  });
  const client = createClient({ ...fixedIdFactories, apiUrl: "https://category.test" });
  await assert.rejects(client.category.get({ tenant_id: clientTenantId, slug: "topics", type: "product" }), (error) => error.statusCode === 404 && error.code === "CATEGORY.NOT_FOUND");
  assert.deepEqual(calls, [`/v1/client/tenants/${clientTenantId}/categories/topics`]);
});

test("category answers on a record name each schema field by its id, never by its key", async (context) => {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ url: new URL(url), method: init.method, body: init.body ? JSON.parse(init.body) : undefined });
    return new Response(JSON.stringify({ id: CATEGORY_ID }), { headers: { "content-type": "application/json" } });
  });
  const admin = createAdmin({ apiUrl: "https://category.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const productId = "6a8c0e2f-4b5d-4f7a-9c1e-3d5f7b9a1c2e";
  const categories = [{
    category_id: CATEGORY_ID,
    fields: [
      { type: "select_one", field_id: "f-size", option_key: "large" },
      { type: "select_many", field_id: "f-tags", option_keys: ["organic", "local"] },
      { type: "number", field_id: "f-weight", value: 1.5 },
      { type: "boolean", field_id: "f-fragile", value: false },
      { type: "geo_location", field_id: "f-origin", value: { lat: 43.8563, lon: 18.4131 } },
    ],
  }];
  await admin.commerce.product.update({ tenant_id: TENANT_ID, id: productId, expected_updated_at: 1, categories });
  await admin.identities.update({ tenant_id: TENANT_ID, id: productId, expected_updated_at: 2, categories });
  assert.deepEqual(calls.map(({ method, url, body }) => [method, url.pathname, body]), [
    ["PUT", `/v1/tenants/${TENANT_ID}/products/${productId}`, { expected_updated_at: 1, categories }],
    ["PATCH", `/v1/tenants/${TENANT_ID}/identities/${productId}`, { expected_updated_at: 2, categories }],
  ]);
  for (const call of calls) {
    for (const field of call.body.categories[0].fields) {
      assert.equal(typeof field.field_id, "string");
      assert.equal("key" in field, false);
    }
  }
});

test("category slug and id reads forward explicit language, request locale, and initialized store locale", async (context) => {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ url: new URL(url), headers: new Headers(init.headers) });
    return new Response(JSON.stringify({ id: CATEGORY_ID }), { headers: { "content-type": "application/json" } });
  });
  const client = createClient({ ...fixedIdFactories, apiUrl: "https://category.test" });
  await client.category.get({ tenant_id: clientTenantId, slug: "usluge", type: "product", language: "bs" });
  await client.category.get({ tenant_id: clientTenantId, slug: "services", type: "product" }, { locale: "en" });
  const store = initialize(
    { ...storefrontIdentity, tenantId: clientTenantId },
    { ...fixedIdFactories, apiUrl: "https://category.test", locale: "de" },
  );
  await store.category.get({ slug: "produkte", type: "product" });
  await store.category.get({ slug: "services", type: "product", language: "hr" });
  await store.category.get({ id: CATEGORY_ID });
  assert.deepEqual(
    calls.map((call) => [call.url.pathname + call.url.search, call.headers.get("x-arky-locale")]),
    [
      [`/v1/client/tenants/${clientTenantId}/categories/usluge?type=product&language=bs`, null],
      [`/v1/client/tenants/${clientTenantId}/categories/services?type=product&language=en`, null],
      [`/v1/client/tenants/${clientTenantId}/categories/produkte?type=product&language=de`, null],
      [`/v1/client/tenants/${clientTenantId}/categories/services?type=product&language=hr`, null],
      [`/v1/client/tenants/${clientTenantId}/categories/${CATEGORY_ID}?language=de`, null],
    ],
  );
});
