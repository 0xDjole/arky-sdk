import assert from "node:assert/strict";
import test from "node:test";

import { createAdmin } from "../dist/admin.js";
import { createClient, initialize } from "../dist/client.js";
import {
  accessToken,
  apiUrl,
  errorResponse,
  fixedIdFactories,
  ids,
  recordFetch,
  SessionStorage,
  signedInStorage,
  storefrontIdentity,
} from "./helpers/arky-fixtures.mjs";

const collectionId = "65b1c04a-e82f-42d6-9173-54fd2e29a860";
const recordId = "c247b1d6-90a4-42b8-8651-a39d4d5eabf0";
const mediaId = "7c814c0e-f20d-4479-a5e8-681fbab490c5";
const apiToken = `arky_api_${"a".repeat(42)}A`;
const recordsPath = `/v1/tenants/${ids.tenant}/records`;

function admin() {
  return createAdmin({ apiUrl, apiToken });
}

function chart(overrides = {}) {
  return {
    id: recordId,
    tenant_id: ids.tenant,
    collection_id: collectionId,
    key: { type: "key", key: recordId },
    fields: [{ id: ids.line, key: "patient", type: { type: "identity", identity_id: ids.user } }],
    status: { type: "active" },
    created_at: 1,
    updated_at: 1,
    validation_errors: [],
    access: "write",
    ...overrides,
  };
}

test("a record that names a person is written and read through the one record family, by its collection and key", async (context) => {
  const calls = recordFetch(context, (call) => call.method === "DELETE" ? { deleted: true } : chart());
  const api = admin().content.record;
  const fields = chart().fields;
  const key = { type: "key", key: recordId };
  await api.create({ tenant_id: ids.tenant, id: recordId, collection_id: collectionId, key, fields, status: { type: "draft" } });
  await api.get({ tenant_id: ids.tenant, id: recordId });
  await api.update({ tenant_id: ids.tenant, id: recordId, expected_updated_at: 6, fields, status: { type: "active" } });
  await api.delete({ tenant_id: ids.tenant, id: recordId, expected_updated_at: 7 });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", recordsPath, {}, { id: recordId, collection_id: collectionId, key, fields, status: { type: "draft" } }],
    ["GET", `${recordsPath}/${recordId}`, {}, null],
    ["PUT", `${recordsPath}/${recordId}`, {}, { expected_updated_at: 6, fields, status: { type: "active" } }],
    ["DELETE", `${recordsPath}/${recordId}`, { expected_updated_at: "7" }, null],
  ]);
  assert.ok(calls.every((call) => call.headers.get("authorization") === `Bearer ${apiToken}`));
});

test("a record import sends app-picked rows for one collection in one call and answers each row's outcome", async (context) => {
  const otherRecordId = "2d6f9b14-8a37-4c05-b1e2-7f4a0c8d5e96";
  const fields = chart().fields;
  const rows = [
    { id: recordId, key: { type: "key", key: "chart-1" }, fields, status: { type: "draft" } },
    { id: otherRecordId, key: { type: "key", key: "chart-2" }, fields },
  ];
  const result = {
    rows_total: 2,
    records_created: 1,
    rows_existing: 1,
    rows_failed: 0,
    rows: [
      { row: 0, record_id: recordId, outcome: { type: "created" } },
      { row: 1, record_id: otherRecordId, outcome: { type: "existing" } },
    ],
  };
  const calls = recordFetch(context, () => result);
  const api = admin().content.record;
  assert.deepEqual(await api.import({ tenant_id: ids.tenant, collection_id: collectionId, rows }), result);
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `${recordsPath}/import`, {}, { collection_id: collectionId, rows }],
  ]);
  await assert.rejects(async () => api.import({ tenant_id: ids.tenant, collection_id: collectionId, rows: [{ ...rows[1], id: "chart-2" }] }), TypeError);
  assert.equal(calls.length, 1);
});

test("a record is finished on create or update, withdrawn and finished again without persisted actors", async (context) => {
  const finished = chart({ status: { type: "final", finalized_at: 10 }, updated_at: 10 });
  const withdrawn = chart({ status: { type: "withdrawn", finalized_at: 10, withdrawn_at: 20 }, updated_at: 20 });
  const calls = recordFetch(context, (call) => call.body?.status?.type === "withdrawn" ? withdrawn : finished);
  const api = admin().content.record;
  const fields = chart().fields;
  const key = { type: "key", key: recordId };
  assert.deepEqual((await api.create({ tenant_id: ids.tenant, id: recordId, collection_id: collectionId, key, fields, status: { type: "final" } })).status, finished.status);
  assert.deepEqual((await api.update({ tenant_id: ids.tenant, id: recordId, expected_updated_at: 10, status: { type: "withdrawn" } })).status, withdrawn.status);
  assert.deepEqual((await api.update({ tenant_id: ids.tenant, id: recordId, expected_updated_at: 20, status: { type: "final" } })).status, finished.status);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", recordsPath, { id: recordId, collection_id: collectionId, key, fields, status: { type: "final" } }],
    ["PUT", `${recordsPath}/${recordId}`, { expected_updated_at: 10, status: { type: "withdrawn" } }],
    ["PUT", `${recordsPath}/${recordId}`, { expected_updated_at: 20, status: { type: "final" } }],
  ]);
});

test("a collection's records are a page of that collection: all of them, one status, or one person's", async (context) => {
  const calls = recordFetch(context, (_call, count) => ({ items: [chart()], cursor: count === 1 ? "person:+/=" : null }));
  const collection = admin().content.collection;
  const page = await collection.findRecords({ tenant_id: ids.tenant, id: collectionId, identity_id: ids.user, limit: 2 });
  await collection.findRecords({ tenant_id: ids.tenant, id: collectionId, identity_id: ids.user, limit: 2, cursor: page.cursor });
  await collection.findRecords({ tenant_id: ids.tenant, id: collectionId, status: "draft" });
  await collection.findRecords({ tenant_id: ids.tenant, id: collectionId });
  const path = `/v1/tenants/${ids.tenant}/collections/${collectionId}/records`;
  assert.deepEqual(calls.map(({ method, path, query }) => [method, path, query]), [
    ["GET", path, { identity_id: ids.user, limit: "2" }],
    ["GET", path, { identity_id: ids.user, limit: "2", cursor: "person:+/=" }],
    ["GET", path, { status: "draft" }],
    ["GET", path, {}],
  ]);
});

test("staff print a record through its own call with no body, and read one file it names by the file and variant", async (context) => {
  const link = { url: "https://private.example.test/object?signature=limited", expires_at: 1_900_000_300_000 };
  const calls = recordFetch(context, (call) => call.path.endsWith("/print") ? chart() : link);
  const api = admin().content.record;
  assert.deepEqual(await api.print({ tenant_id: ids.tenant, id: recordId }), chart());
  assert.deepEqual(await api.fileLink({ tenant_id: ids.tenant, id: recordId, media_id: mediaId, variant: "original" }), link);
  await api.fileLink({ tenant_id: ids.tenant, id: recordId, media_id: mediaId, variant: "thumbnail" });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `${recordsPath}/${recordId}/print`, {}, null],
    ["GET", `${recordsPath}/${recordId}/files/${mediaId}`, { variant: "original" }, null],
    ["GET", `${recordsPath}/${recordId}/files/${mediaId}`, { variant: "thumbnail" }, null],
  ]);
  for (const media_id of [undefined, "scan", mediaId.toUpperCase()]) {
    await assert.rejects(async () => api.fileLink({ tenant_id: ids.tenant, id: recordId, media_id, variant: "original" }), TypeError);
  }
  assert.equal(calls.length, 3);
});

test("a signed-in person creates and reads a file of a record the site opens to them, with their own session", async (context) => {
  const link = { url: "https://private.example.test/user?signature=limited", expires_at: 1_900_000_300_000 };
  const record = { id: recordId, tenant_id: ids.tenant, collection_id: collectionId, key: { type: "none" }, fields: chart().fields, created_at: 1, updated_at: 1 };
  const calls = recordFetch(context, (call) => call.path.includes("/files/") ? link : record);
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, sessionStorage: signedInStorage() });
  assert.deepEqual(await store.content.record.create({ id: recordId, collection_id: collectionId, fields: chart().fields, language: "en" }), record);
  assert.deepEqual(await store.content.record.get({ id: recordId }), record);
  assert.deepEqual(await store.content.record.fileLink({ id: recordId, media_id: mediaId, variant: "small" }), link);
  assert.deepEqual(calls.map(({ method, path, query }) => [method, path, query]), [
    ["POST", `/v1/client/tenants/${ids.tenant}/records`, {}],
    ["GET", `/v1/client/tenants/${ids.tenant}/records/${recordId}`, {}],
    ["GET", `/v1/client/tenants/${ids.tenant}/records/${recordId}/files/${mediaId}`, { variant: "small" }],
  ]);
  for (const call of calls) {
    assert.equal(call.headers.get("authorization"), `Bearer ${accessToken}`);
    assert.equal(call.headers.get("x-arky-tenant-id"), null);
    assert.equal(call.headers.get("x-arky-sales-channel-id"), null);
  }
});

test("a record the site does not open answers the Server's 404, and nothing else is tried", async (context) => {
  const calls = recordFetch(context, () => errorResponse(404, "RECORD.NOT_FOUND", "Record not found"));
  const client = createClient({ ...fixedIdFactories, apiUrl, sessionStorage: new SessionStorage() });
  await assert.rejects(client.content.record.get({ tenant_id: ids.tenant, id: recordId }), { code: "RECORD.NOT_FOUND", statusCode: 404 });
  await assert.rejects(client.content.record.fileLink({ tenant_id: ids.tenant, id: recordId, media_id: mediaId, variant: "original" }), { code: "RECORD.NOT_FOUND", statusCode: 404 });
  assert.deepEqual(calls.map((call) => call.path), [
    `/v1/client/tenants/${ids.tenant}/records/${recordId}`,
    `/v1/client/tenants/${ids.tenant}/records/${recordId}/files/${mediaId}`,
  ]);
  assert.ok(calls.every((call) => !call.headers.has("authorization")));
  assert.equal(client.hasSession, false);
});

test("the tenant's audit log is read by record, collection or member", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: "next" }));
  const api = admin().tenant.auditLog;
  assert.deepEqual(Object.keys(api), ["find"]);
  for (const target of [{ subject_type: "record", subject_id: recordId }, { subject_type: "collection", subject_id: collectionId }, { identity_id: ids.member }]) {
    assert.deepEqual(await api.find({ tenant_id: ids.tenant, ...target, limit: 100, cursor: "kept" }), { items: [], cursor: "next" });
    assert.equal(calls.at(-1).path, `/v1/tenants/${ids.tenant}/audit-logs`);
    assert.deepEqual(calls.at(-1).query, { ...target, limit: "100", cursor: "kept" });
  }
});
