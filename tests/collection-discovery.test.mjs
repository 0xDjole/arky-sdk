import assert from "node:assert/strict";
import test from "node:test";
import { childFields, collectionFieldInput, createArky, topLevelFields } from "../dist/index.js";
import { fixedIdFactories } from "./helpers/arky-fixtures.mjs";

const SPACE_ID = "7a3f9e21-5c84-4d06-b2e9-0f1d6c8a4b73";
const COLLECTION_ID = "2c4e6a8b-0d1f-4a3c-9e5b-7d9f1b3d5e6a";
const RECORD_ID = "3d5f7b9c-1e2a-4b4d-8f6c-8e0a2c4e6f7b";
const HEADING_ID = "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d";
const headingFields = [{ id: HEADING_ID, parent: { type: "top_level" }, key: "heading", label: { en: "Heading" }, type: { type: "localized_text", required: true, languages: ["en"] } }];
function storedFieldType(type) {
  switch (type.type) {
    case "object":
      return { type: "object", required: type.required, fields: { type: "none" } };
    case "text":
      return { type: "text", required: type.required, length: { type: "none" }, pattern: { type: "none" } };
    default:
      return type;
  }
}
const storedFields = (fields) => fields.map((field, position) => ({ ...field, type: storedFieldType(field.type), space_id: SPACE_ID, collection_id: COLLECTION_ID, position, created_at: 1, updated_at: 1 }));
const storefrontIdentity = { spaceId: "5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19", salesChannelId: "e5a8c2d7-3b91-4f06-9d4e-1c7b6a0f3e28" };

function admin() {
  return createArky({ apiUrl: "https://content-contract.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA", ...fixedIdFactories });
}

test("Collection query retains native filters and empty-page continuation while collection.find is removed", async (context) => {
  const calls = [];
  const collection = { id: COLLECTION_ID, space_id: SPACE_ID, key: "guides", fields: [], status: { type: "archived" }, audit: { type: "none" }, access: "write", administered: false, created_at: 1, updated_at: 2 };
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ url: new URL(url), method: init.method, body: init.body ? JSON.parse(String(init.body)) : null });
    return new Response(JSON.stringify(calls.length === 1 ? { items: [], cursor: "next:+/=" } : { items: [collection], cursor: null }), { headers: { "content-type": "application/json" } });
  });
  const arky = admin();
  const filters = { key: "guides", query: "guide", status: "archived", sort_field: "key", sort_direction: "asc", limit: 1, created_at_from: 0, created_at_to: 2 };
  const first = await arky.content.collection.find({ space_id: SPACE_ID, index: "collections", ...filters });
  assert.deepEqual(first, { items: [], cursor: "next:+/=" });
  assert.deepEqual(await arky.content.collection.find({ space_id: SPACE_ID, index: "collections", ...filters, cursor: first.cursor }), { items: [collection], cursor: null });
  assert.equal(calls.length, 2);
  for (const call of calls) {
    assert.equal(call.method, "POST");
    assert.equal(call.url.pathname, `/v1/spaces/${SPACE_ID}/collections/query`);
    assert.equal(call.body.index, "collections");
  }
  assert.equal(calls[0].body.cursor, undefined);
  assert.equal(calls[1].body.cursor, "next:+/=");
});

test("Collection writes carry the app-picked id, one flat list of fields and tagged editorial status with the version", async (context) => {
  const calls = [];
  const billing = "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5f";
  const fields = [
    ...headingFields,
    { id: billing, parent: { type: "top_level" }, key: "billing", label: { en: "Billing" }, type: { type: "object", required: false, min_fields: null, max_fields: null } },
    { id: "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c60", parent: { type: "field", parent_field_id: billing }, key: "city", label: { en: "City" }, type: { type: "text", required: true, min_length: null, max_length: null, pattern: null } },
    { id: "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5e", parent: { type: "top_level" }, key: "product", label: { en: "Product" }, type: { type: "product", required: true, unique: true, on_delete: "delete_record" } },
  ];
  const collection = { id: COLLECTION_ID, space_id: SPACE_ID, key: "guides", fields: storedFields(fields), status: { type: "active" }, audit: { type: "none" }, access: "write", administered: false, created_at: 1, updated_at: 1 };
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    const body = init.body ? JSON.parse(init.body) : undefined;
    calls.push({ url: new URL(url), method: init.method, body });
    return new Response(JSON.stringify({ ...collection, ...body, fields: collection.fields }), { headers: { "content-type": "application/json" } });
  });
  const api = admin().content.collection;
  const created = await api.create({ space_id: SPACE_ID, id: COLLECTION_ID, key: "guides", fields });
  assert.deepEqual(created, collection);
  assert.deepEqual(topLevelFields(created.fields).map((field) => field.key), ["heading", "billing", "product"]);
  assert.deepEqual(childFields(created.fields, billing).map((field) => field.key), ["city"]);
  assert.deepEqual(created.fields.map(collectionFieldInput), fields);
  const updated = await api.update({ space_id: SPACE_ID, id: COLLECTION_ID, expected_updated_at: 1, status: { type: "archived" } });
  assert.deepEqual(updated.status, { type: "archived" });
  await api.getByKey({ space_id: SPACE_ID, key: "guides/all" });
  await api.get({ space_id: SPACE_ID, id: COLLECTION_ID });
  assert.deepEqual(calls.map(({ method, url, body }) => [method, url.pathname, body]), [
    ["POST", `/v1/spaces/${SPACE_ID}/collections`, { id: COLLECTION_ID, key: "guides", fields }],
    ["PUT", `/v1/spaces/${SPACE_ID}/collections/${COLLECTION_ID}`, { expected_updated_at: 1, status: { type: "archived" } }],
    ["GET", `/v1/spaces/${SPACE_ID}/collections/by-key/guides%2Fall`, undefined],
    ["GET", `/v1/spaces/${SPACE_ID}/collections/${COLLECTION_ID}`, undefined],
  ]);
  await assert.rejects(async () => api.create({ space_id: SPACE_ID, id: "guides", key: "guides", fields }), TypeError);
  await assert.rejects(async () => api.getByKey({ key: "guides" }), TypeError);
  assert.equal(calls.length, 4);
});

test("Collection embeddings can only be configured on a named search index", async (context) => {
  const fetch = context.mock.method(globalThis, "fetch", () => assert.fail("unexpected collection request"));
  const api = admin().content.collection;
  const target = { space_id: SPACE_ID, id: COLLECTION_ID };
  for (const embedding of [null, { type: "none" }, { type: "enabled", provider_id: RECORD_ID, field_keys: ["title"] }]) {
    await assert.rejects(async () => api.create({ ...target, key: "guides", fields: [], embedding }), /named search index/);
    await assert.rejects(async () => api.update({ ...target, expected_updated_at: 1, embedding }), /named search index/);
  }
  assert.equal(fetch.mock.callCount(), 0);
});

test("a deleting collection's cleanup is a live read that answers each state with the references that block it", async (context) => {
  const reference = { table: "record", id: RECORD_ID, path: "fields.0.value" };
  const states = [
    { type: "running" },
    { type: "stopped_at_record", record_id: RECORD_ID, blocked_by: [reference] },
    { type: "stopped_at_collection", blocked_by: [{ table: "access_rule", id: "5b8c1e47-3d29-4a6f-9c15-7e0d2f4a8b31", path: "type.filters.0.collection_ids.0" }] },
  ];
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ url: new URL(url), method: init.method ?? "GET", body: init.body });
    return new Response(JSON.stringify(states[calls.length - 1]), { headers: { "content-type": "application/json" } });
  });
  const api = admin().content.collection;
  for (const state of states) assert.deepEqual(await api.getCleanup({ space_id: SPACE_ID, id: COLLECTION_ID }), state);
  assert.deepEqual(calls.map(({ method, url, body }) => [method, url.pathname, url.search, body]), Array(3).fill(["GET", `/v1/spaces/${SPACE_ID}/collections/${COLLECTION_ID}/cleanup`, "", undefined]));
  await assert.rejects(async () => api.getCleanup({ id: COLLECTION_ID }), TypeError);
  assert.equal(calls.length, 3);
});

test("a cleanup read of a live collection comes back as the Server's not-deleting refusal", async (context) => {
  context.mock.method(globalThis, "fetch", async () => new Response(JSON.stringify({ message: "The collection isn't being deleted", error: "COLLECTION.NOT_DELETING", status_code: 409, validation_errors: [] }), { status: 409, headers: { "content-type": "application/json" } }));
  await assert.rejects(admin().content.collection.getCleanup({ space_id: SPACE_ID, id: COLLECTION_ID }), (error) => error.statusCode === 409 && error.code === "COLLECTION.NOT_DELETING");
});

test("Record query preserves Field predicates, native ordering and opaque continuations while content.record is removed", async (context) => {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ url: new URL(url), method: init.method, body: init.body ? JSON.parse(String(init.body)) : null });
    return new Response(JSON.stringify({ items: [], cursor: "record:+/=" }), { headers: { "content-type": "application/json" } });
  });
  const filters = {
    collection_id: COLLECTION_ID, query: "heading",
    filters: [{ type: "localized_text", key: "heading", locale: "en", values: ["Exact title"] }, { type: "identity", key: "patient", identity_ids: [RECORD_ID] }],
    sort_field: "key", sort_direction: "desc", limit: 1,
  };
  const arky = admin();
  assert.equal("record" in arky.content, false);
  const page = await arky.content.collectionRecord.find({ space_id: storefrontIdentity.spaceId, index: "records", ...filters });
  assert.deepEqual(page, { items: [], cursor: "record:+/=" });
  await arky.content.collectionRecord.find({ space_id: storefrontIdentity.spaceId, index: "records", ...filters, cursor: page.cursor });
  assert.equal(calls.length, 2);
  assert.equal(calls[0].method, "POST");
  assert.equal(calls[0].url.pathname, `/v1/spaces/${storefrontIdentity.spaceId}/collections/${COLLECTION_ID}/records/query`);
  const { collection_id: _cid, ...flatFilters } = filters;
  assert.deepEqual(calls[0].body, { index: "records", ...flatFilters });
  assert.equal(calls[1].body.cursor, "record:+/=");
});

test("a record is read by its key within its collection without x-arky routing headers", async (context) => {
  const calls = [];
  const record = { id: RECORD_ID, space_id: SPACE_ID, collection_id: COLLECTION_ID, key: "guide", fields: [], status: { type: "active" }, access: "write", created_at: 1, updated_at: 1 };
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ url: new URL(url), headers: new Headers(init.headers) });
    return new Response(JSON.stringify(record), { headers: { "content-type": "application/json" } });
  });
  const client = admin();
  assert.equal("getBySlug" in client.content.collectionRecord, false);
  assert.deepEqual(await client.content.collectionRecord.getByKey({ space_id: storefrontIdentity.spaceId, collection_id: COLLECTION_ID, key: "guide" }), record);
  assert.deepEqual(await client.content.collectionRecord.getByKey({ space_id: SPACE_ID, collection_id: COLLECTION_ID, key: "guide" }), record);
  assert.deepEqual(calls.map(({ url }) => [url.pathname, Object.fromEntries(url.searchParams)]), [
    [`/v1/spaces/${storefrontIdentity.spaceId}/collection-records/by-key/guide`, { collection_id: COLLECTION_ID }],
    [`/v1/spaces/${SPACE_ID}/collection-records/by-key/guide`, { collection_id: COLLECTION_ID }],
  ]);
  for (const call of calls) {
    assert.equal(call.headers.has("x-arky-locale"), false);
    assert.equal(call.headers.has("x-arky-space-id"), false);
  }
  for (const collection_id of [undefined, "guides"]) {
    await assert.rejects(async () => client.content.collectionRecord.getByKey({ space_id: storefrontIdentity.spaceId, collection_id, key: "guide" }), TypeError);
  }
  assert.equal(calls.length, 2);
});

test("Record writes use the app-picked id, send the required key and Field[] with tagged status and exact collection.findRecords reads", async (context) => {
  const calls = [];
  const fields = [{ id: "b1b1b1b1-0000-4000-8000-000000000001", key: "heading", type: { type: "localized_text", value: { en: "guide" } } }];
  const storedFields = [{ ...fields[0], schema_field_id: HEADING_ID, unique_reference: false }];
  const record = { id: RECORD_ID, collection_id: COLLECTION_ID, space_id: SPACE_ID, key: "guide", fields: storedFields, status: { type: "draft" }, created_at: 1, updated_at: 1, validation_errors: [], access: "write" };
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ url: new URL(url), method: init.method, body: init.body ? JSON.parse(init.body) : undefined });
    if (init.method === "DELETE") return new Response(JSON.stringify({ deleted: true }), { headers: { "content-type": "application/json" } });
    return new Response(JSON.stringify(init.method === "GET" ? { items: [record], cursor: null } : record), { headers: { "content-type": "application/json" } });
  });
  const api = admin().content.collectionRecord;
  await api.create({ space_id: SPACE_ID, id: RECORD_ID, collection_id: COLLECTION_ID, key: "guide", fields });
  assert.deepEqual(calls[0].body, { id: RECORD_ID, collection_id: COLLECTION_ID, key: "guide", fields });
  assert.deepEqual((await api.update({ space_id: SPACE_ID, id: RECORD_ID, expected_updated_at: 1, status: { type: "draft" } })).status, { type: "draft" });
  assert.equal(calls[1].method, "PATCH");
  assert.equal(calls[1].url.pathname, `/v1/spaces/${SPACE_ID}/collection-records/${RECORD_ID}`);
  assert.deepEqual(calls[1].body, { expected_updated_at: 1, status: { type: "draft" } });
  assert.deepEqual(await admin().content.collection.findRecords({ space_id: SPACE_ID, id: COLLECTION_ID, limit: 10 }), { items: [record], cursor: null });
  assert.equal(calls[2].url.pathname, `/v1/spaces/${SPACE_ID}/collections/${COLLECTION_ID}/records`);
  assert.equal(calls[2].url.searchParams.get("limit"), "10");
  assert.deepEqual(await api.delete({ space_id: SPACE_ID, id: RECORD_ID, expected_updated_at: 2 }), { deleted: true });
  assert.equal(calls[3].url.search, "?expected_updated_at=2");
  await assert.rejects(async () => api.create({ space_id: SPACE_ID, id: "guide", collection_id: COLLECTION_ID, key: "guide", fields: [] }), TypeError);
  assert.equal(calls.length, 4);
});
