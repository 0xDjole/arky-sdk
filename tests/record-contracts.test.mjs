import assert from "node:assert/strict";
import { File } from "node:buffer";
import test from "node:test";

import { createArky, initialize } from "../dist/index.js";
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
  visitorSession,
  visitorToken,
} from "./helpers/arky-fixtures.mjs";

const collectionId = "65b1c04a-e82f-42d6-9173-54fd2e29a860";
const recordId = "c247b1d6-90a4-42b8-8651-a39d4d5eabf0";
const mediaId = "7c814c0e-f20d-4479-a5e8-681fbab490c5";
const patientFieldId = "4b7d9f1e-2c60-4a85-9e3b-6f8a0c2d4e57";
const patientFields = [{ id: ids.line, key: "patient", type: { type: "identity", identity_id: ids.user } }];
const apiToken = `arky_api_${"a".repeat(42)}A`;
const recordsPath = `/v1/spaces/${ids.space}/collection-records`;

function admin() {
  return createArky({ apiUrl, apiToken });
}

function chart(overrides = {}) {
  return {
    id: recordId,
    space_id: ids.space,
    collection_id: collectionId,
    key: recordId,
    fields: [{ id: ids.line, schema_field_id: patientFieldId, key: "patient", type: { type: "identity", identity_id: ids.user }, unique_reference: true }],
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
  const api = admin().content.collectionRecord;
  const key = recordId;
  await api.create({ space_id: ids.space, id: recordId, collection_id: collectionId, key, fields: patientFields, status: { type: "draft" } });
  await api.get({ space_id: ids.space, id: recordId });
  await api.getByKey({ space_id: ids.space, collection_id: collectionId, key: "chart/1" });
  await api.update({ space_id: ids.space, id: recordId, expected_updated_at: 6, fields: patientFields, status: { type: "active" } });
  await api.delete({ space_id: ids.space, id: recordId, expected_updated_at: 7 });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", recordsPath, {}, { id: recordId, collection_id: collectionId, key, fields: patientFields, status: { type: "draft" } }],
    ["GET", `${recordsPath}/${recordId}`, {}, null],
    ["GET", `${recordsPath}/by-key/chart%2F1`, { collection_id: collectionId }, null],
    ["PATCH", `${recordsPath}/${recordId}`, {}, { expected_updated_at: 6, fields: patientFields, status: { type: "active" } }],
    ["DELETE", `${recordsPath}/${recordId}`, { expected_updated_at: "7" }, null],
  ]);
  assert.ok(calls.every((call) => call.headers.get("authorization") === `Bearer ${apiToken}`));
  assert.equal("record" in admin().content, false);
});

test("a record change names only the fields it fills and the fields it empties", async (context) => {
  const calls = recordFetch(context, () => chart());
  const api = admin().content.collectionRecord;
  const note = { id: ids.otherLine, key: "note", type: { type: "text", value: "Left early" } };
  await api.update({ space_id: ids.space, id: recordId, expected_updated_at: 6, fields: [note] });
  await api.update({ space_id: ids.space, id: recordId, expected_updated_at: 7, clear_field_ids: [patientFieldId] });
  await api.update({ space_id: ids.space, id: recordId, expected_updated_at: 8, key: "chart-renamed" });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["PATCH", `${recordsPath}/${recordId}`, { expected_updated_at: 6, fields: [note] }],
    ["PATCH", `${recordsPath}/${recordId}`, { expected_updated_at: 7, clear_field_ids: [patientFieldId] }],
    ["PATCH", `${recordsPath}/${recordId}`, { expected_updated_at: 8, key: "chart-renamed" }],
  ]);
});

test("the records linked to many items come back per item, a hundred items a request, each item asked once", async (context) => {
  const targets = Array.from({ length: 205 }, (_, index) => `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`);
  const linked = (targetId) => ({ target_id: targetId, records: [chart({ fields: [{ id: ids.line, schema_field_id: patientFieldId, key: "patient", type: { type: "identity", identity_id: targetId }, unique_reference: true }] })] });
  const calls = recordFetch(context, (call) => call.body.target_ids.map(linked));
  const api = admin().content.collectionRecord;
  const answer = await api.findLinked({ space_id: ids.space, collection_id: collectionId, link_field_id: patientFieldId, target_ids: [...targets, targets[0], targets[204]] });
  assert.deepEqual(answer.map((entry) => entry.target_id), targets);
  assert.equal(answer[204].records[0].fields[0].type.identity_id, targets[204]);
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body.target_ids.length]), [
    ["POST", `${recordsPath}/linked`, 100],
    ["POST", `${recordsPath}/linked`, 100],
    ["POST", `${recordsPath}/linked`, 5],
  ]);
  assert.deepEqual(calls[2].body, { collection_id: collectionId, link_field_id: patientFieldId, target_ids: targets.slice(200) });
  assert.deepEqual(await api.findLinked({ space_id: ids.space, collection_id: collectionId, link_field_id: patientFieldId, target_ids: [] }), []);
  await assert.rejects(api.findLinked({ space_id: ids.space, collection_id: collectionId, link_field_id: patientFieldId, target_ids: ["patient-1"] }), TypeError);
  await assert.rejects(api.findLinked({ space_id: ids.space, collection_id: collectionId, link_field_id: "patient", target_ids: [ids.user] }), TypeError);
  assert.equal(calls.length, 3);
});

test("a record import sends app-picked rows for one collection in one call and answers each row's outcome", async (context) => {
  const otherRecordId = "2d6f9b14-8a37-4c05-b1e2-7f4a0c8d5e96";
  const rows = [
    { id: recordId, key: "chart-1", fields: patientFields, status: { type: "draft" } },
    { id: otherRecordId, key: "chart-2", fields: patientFields },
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
  const api = admin().content.collectionRecord;
  assert.deepEqual(await api.import({ space_id: ids.space, collection_id: collectionId, rows }), result);
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `${recordsPath}/import`, {}, { collection_id: collectionId, rows }],
  ]);
  await assert.rejects(async () => api.import({ space_id: ids.space, collection_id: collectionId, rows: [{ ...rows[1], id: "chart-2" }] }), TypeError);
  assert.equal(calls.length, 1);
});

test("a record is finished on create or update, withdrawn and finished again without persisted actors", async (context) => {
  const finished = chart({ status: { type: "final", finalized_at: 10 }, updated_at: 10 });
  const withdrawn = chart({ status: { type: "withdrawn", finalized_at: 10, withdrawn_at: 20 }, updated_at: 20 });
  const calls = recordFetch(context, (call) => call.body?.status?.type === "withdrawn" ? withdrawn : finished);
  const api = admin().content.collectionRecord;
  const key = recordId;
  assert.deepEqual((await api.create({ space_id: ids.space, id: recordId, collection_id: collectionId, key, fields: patientFields, status: { type: "final" } })).status, finished.status);
  assert.deepEqual((await api.update({ space_id: ids.space, id: recordId, expected_updated_at: 10, status: { type: "withdrawn" } })).status, withdrawn.status);
  assert.deepEqual((await api.update({ space_id: ids.space, id: recordId, expected_updated_at: 20, status: { type: "final" } })).status, finished.status);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", recordsPath, { id: recordId, collection_id: collectionId, key, fields: patientFields, status: { type: "final" } }],
    ["PATCH", `${recordsPath}/${recordId}`, { expected_updated_at: 10, status: { type: "withdrawn" } }],
    ["PATCH", `${recordsPath}/${recordId}`, { expected_updated_at: 20, status: { type: "final" } }],
  ]);
});

test("a record's values, picks from other records and links to a product or a person are sent as given", async (context) => {
  const calls = recordFetch(context, () => chart());
  const api = admin();
  const productId = "6a8c0e2f-4b5d-4f7a-9c1e-3d5f7b9a1c2e";
  const fields = [
    { id: "0d2f4b6a-8c1e-4a3b-9d5f-7e9a1c3b5d70", key: "size", type: { type: "select_one", option_key: "large" } },
    { id: "0d2f4b6a-8c1e-4a3b-9d5f-7e9a1c3b5d71", key: "tags", type: { type: "select_many", option_keys: ["organic", "local"] } },
    { id: "0d2f4b6a-8c1e-4a3b-9d5f-7e9a1c3b5d72", key: "weight", type: { type: "number", value: 1.5 } },
    { id: "0d2f4b6a-8c1e-4a3b-9d5f-7e9a1c3b5d73", key: "fragile", type: { type: "boolean", value: false } },
    { id: "0d2f4b6a-8c1e-4a3b-9d5f-7e9a1c3b5d74", key: "origin", type: { type: "geo_location", value: { lat: 43.8563, lon: 18.4131 } } },
    { id: "0d2f4b6a-8c1e-4a3b-9d5f-7e9a1c3b5d75", key: "product", type: { type: "product", product_id: productId } },
    { id: "0d2f4b6a-8c1e-4a3b-9d5f-7e9a1c3b5d76", key: "maker", type: { type: "identity", identity_id: ids.user } },
    { id: "0d2f4b6a-8c1e-4a3b-9d5f-7e9a1c3b5d77", key: "group", type: { type: "record", record_id: ids.form } },
  ];
  await api.content.collectionRecord.create({ space_id: ids.space, id: recordId, collection_id: collectionId, key: "tea-details", fields });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", recordsPath, { id: recordId, collection_id: collectionId, key: "tea-details", fields }],
  ]);
});

test("a collection's records are a page of that collection: all of them, one status, or one person's", async (context) => {
  const calls = recordFetch(context, (_call, count) => ({ items: [chart()], cursor: count === 1 ? "person:+/=" : null }));
  const collection = admin().content.collection;
  const page = await collection.findRecords({ space_id: ids.space, id: collectionId, identity_id: ids.user, limit: 2 });
  await collection.findRecords({ space_id: ids.space, id: collectionId, identity_id: ids.user, limit: 2, cursor: page.cursor });
  await collection.findRecords({ space_id: ids.space, id: collectionId, status: "draft" });
  await collection.findRecords({ space_id: ids.space, id: collectionId });
  await collection.findRecords({ space_id: ids.space, id: collectionId, identity_id: ids.user, identity_key: "guardian" });
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, locale: "en", market: "bih", sessionStorage: new SessionStorage(visitorSession(visitorToken)) });
  await store.content.collection.findRecords({ id: collectionId, identity_id: ids.user, identity_key: "guardian" });
  const path = `/v1/spaces/${ids.space}/collections/${collectionId}/records`;
  assert.deepEqual(calls.map(({ method, path, query }) => [method, path, query]), [
    ["GET", path, { identity_id: ids.user, limit: "2" }],
    ["GET", path, { identity_id: ids.user, limit: "2", cursor: "person:+/=" }],
    ["GET", path, { status: "draft" }],
    ["GET", path, {}],
    ["GET", path, { identity_id: ids.user, identity_key: "guardian" }],
    ["GET", path, { identity_id: ids.user, identity_key: "guardian" }],
  ]);
});

test("staff print a record through its own call with no body, and read one file it names by the file and variant", async (context) => {
  const link = { url: "https://private.example.test/object?signature=limited", expires_at: 1_900_000_300_000 };
  const calls = recordFetch(context, (call) => call.path.endsWith("/print") ? chart() : link);
  const api = admin().content.collectionRecord;
  assert.deepEqual(await api.print({ space_id: ids.space, id: recordId }), chart());
  assert.deepEqual(await api.fileLink({ space_id: ids.space, id: recordId, media_id: mediaId, variant: "original" }), link);
  await api.fileLink({ space_id: ids.space, id: recordId, media_id: mediaId, variant: "thumbnail" });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `${recordsPath}/${recordId}/print`, {}, null],
    ["GET", `${recordsPath}/${recordId}/files/${mediaId}`, { variant: "original" }, null],
    ["GET", `${recordsPath}/${recordId}/files/${mediaId}`, { variant: "thumbnail" }, null],
  ]);
  for (const media_id of [undefined, "scan", mediaId.toUpperCase()]) {
    await assert.rejects(async () => api.fileLink({ space_id: ids.space, id: recordId, media_id, variant: "original" }), TypeError);
  }
  assert.equal(calls.length, 3);
});

test("a signed-in person creates and reads a file of a record the site opens to them, with their own session", async (context) => {
  const link = { url: "https://private.example.test/user?signature=limited", expires_at: 1_900_000_300_000 };
  const record = { id: recordId, space_id: ids.space, collection_id: collectionId, key: recordId, fields: chart().fields, status: { type: "active" }, access: "fill", created_at: 1, updated_at: 1 };
  const calls = recordFetch(context, (call) => call.path.includes("/files/") ? link : record);
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, sessionStorage: signedInStorage() });
  assert.deepEqual(await store.content.collectionRecord.create({ id: recordId, collection_id: collectionId, key: recordId, fields: patientFields, language: "en" }), record);
  assert.deepEqual(await store.content.collectionRecord.get({ id: recordId }), record);
  assert.deepEqual(await store.content.collectionRecord.fileLink({ id: recordId, media_id: mediaId, variant: "small" }), link);
  assert.deepEqual(calls.map(({ method, path, query }) => [method, path, query]), [
    ["POST", `/v1/spaces/${ids.space}/collection-records`, {}],
    ["GET", `/v1/spaces/${ids.space}/collection-records/${recordId}`, {}],
    ["GET", `/v1/spaces/${ids.space}/collection-records/${recordId}/files/${mediaId}`, { variant: "small" }],
  ]);
  for (const call of calls) {
    assert.equal(call.headers.get("authorization"), `Bearer ${accessToken}`);
    assert.equal(call.headers.get("x-arky-space-id"), null);
    assert.equal(call.headers.get("x-arky-sales-channel-id"), null);
  }
});

test("a record the site does not open answers the Server's 404, and nothing else is tried", async (context) => {
  const calls = recordFetch(context, () => errorResponse(404, "RECORD.NOT_FOUND", "Record not found"));
  const client = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: new SessionStorage() });
  await assert.rejects(client.content.collectionRecord.get({ space_id: ids.space, id: recordId }), { code: "RECORD.NOT_FOUND", statusCode: 404 });
  await assert.rejects(client.content.collectionRecord.fileLink({ space_id: ids.space, id: recordId, media_id: mediaId, variant: "original" }), { code: "RECORD.NOT_FOUND", statusCode: 404 });
  assert.deepEqual(calls.map((call) => call.path), [
    `/v1/spaces/${ids.space}/collection-records/${recordId}`,
    `/v1/spaces/${ids.space}/collection-records/${recordId}/files/${mediaId}`,
  ]);
  assert.ok(calls.every((call) => !call.headers.has("authorization")));
  assert.equal(client.hasSession, false);
});

test("the space's audit log is read via space.auditLog.find by record, collection or member", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: "next" }));
  const client = admin();
  for (const params of [
    { subject_type: "record", subject_id: recordId, limit: 100, cursor: "kept" },
    { subject_type: "collection", subject_id: collectionId, limit: 100, cursor: "kept" },
    { identity_id: ids.member, limit: 100, cursor: "kept" },
  ]) {
    assert.deepEqual(await client.space.auditLog.find({ space_id: ids.space, index: "audit_logs", ...params }), { items: [], cursor: "next" });
    assert.equal(calls.at(-1).path, `/v1/spaces/${ids.space}/audit-logs/query`);
    assert.deepEqual(calls.at(-1).body, { index: "audit_logs", ...params });
  }
});

test("client media.create opens a visitor session before PUT, falling back to start_conversation if create_record is disallowed", async (context) => {
  const uploadedMedia = {
    id: mediaId,
    space_id: ids.space,
    file_name: "upload.pdf",
    type: { type: "private_identity_pdf", identity_id: ids.user, original: { size_bytes: 4, sha256: "a".repeat(64) } },
    created_at: 1,
    updated_at: 1,
  };
  const anonymousPath = `/v1/spaces/${ids.space}/auth/anonymous`;
  const mediaPath = `/v1/spaces/${ids.space}/media/${mediaId}`;

  const directCalls = recordFetch(context, (call) => call.path === anonymousPath ? visitorSession(ids.user, ids.session) : uploadedMedia);
  const directClient = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: new SessionStorage() });
  const file = new File(["data"], "upload.pdf", { type: "application/pdf" });
  assert.deepEqual(await directClient.media.create({ space_id: ids.space, id: mediaId, type: "private", file }), uploadedMedia);
  assert.deepEqual(directCalls.map((call) => [call.method, call.path, call.body instanceof FormData ? "FormData" : call.body]), [
    ["POST", anonymousPath, { action: { type: "create_record" } }],
    ["PUT", mediaPath, "FormData"],
  ]);
  assert.equal(directCalls[1].headers.get("authorization"), `Bearer ${visitorToken}`);

  const chatCalls = recordFetch(context, (call) => {
    if (call.path === anonymousPath && call.body?.action?.type === "create_record") {
      return errorResponse(403, "ANONYMOUS_SESSION.NOT_ALLOWED", "Chat only");
    }
    if (call.path === anonymousPath && call.body?.action?.type === "start_conversation") {
      return visitorSession(ids.user, ids.session);
    }
    return uploadedMedia;
  });
  const chatClient = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: new SessionStorage() });
  assert.deepEqual(await chatClient.media.create({ space_id: ids.space, id: mediaId, type: "private", file }), uploadedMedia);
  assert.deepEqual(chatCalls.map((call) => [call.method, call.path, call.body instanceof FormData ? "FormData" : call.body]), [
    ["POST", anonymousPath, { action: { type: "create_record" } }],
    ["POST", anonymousPath, { action: { type: "start_conversation" } }],
    ["PUT", mediaPath, "FormData"],
  ]);
  assert.equal(chatCalls[2].headers.get("authorization"), `Bearer ${visitorToken}`);

  const signedInCalls = recordFetch(context, () => uploadedMedia);
  const signedInClient = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: signedInStorage() });
  assert.deepEqual(await signedInClient.media.create({ space_id: ids.space, id: mediaId, type: "private", file }), uploadedMedia);
  assert.deepEqual(signedInCalls.map((call) => [call.method, call.path]), [["PUT", mediaPath]]);
  assert.equal(signedInCalls[0].headers.get("authorization"), `Bearer ${accessToken}`);
});
