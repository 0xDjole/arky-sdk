import assert from "node:assert/strict";
import test from "node:test";

import { createAdmin } from "../dist/admin.js";
import { createStorefront, getImageUrl, initialize } from "../dist/storefront.js";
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
const entryId = "c247b1d6-90a4-42b8-8651-a39d4d5eabf0";
const mediaId = "7c814c0e-f20d-4479-a5e8-681fbab490c5";
const memberToken = `arky_mt_${"a".repeat(42)}A`;
const entriesPath = `/v1/tenants/${ids.tenant}/entries`;

function admin() {
  return createAdmin({ apiUrl, memberToken });
}

function chart(overrides = {}) {
  return {
    id: entryId,
    tenant_id: ids.tenant,
    collection_id: collectionId,
    key: entryId,
    blocks: [{ type: "identity", id: ids.line, key: "patient", value: ids.user }],
    status: { type: "active" },
    created_at: 1,
    updated_at: 1,
    validation_errors: [],
    access: "write",
    ...overrides,
  };
}

test("an entry that names a person is written and read through the one entry family, by its collection and key", async (context) => {
  const calls = recordFetch(context, (call) => call.method === "DELETE" ? { deleted: true } : chart());
  const api = admin().content.entry;
  const blocks = chart().blocks;
  await api.create({ tenant_id: ids.tenant, id: entryId, collection_id: collectionId, key: entryId, blocks, status: { type: "draft" } });
  await api.get({ tenant_id: ids.tenant, id: entryId });
  await api.update({ tenant_id: ids.tenant, id: entryId, expected_updated_at: 6, blocks, status: { type: "active" } });
  await api.delete({ tenant_id: ids.tenant, id: entryId, expected_updated_at: 7 });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", entriesPath, {}, { id: entryId, collection_id: collectionId, key: entryId, blocks, status: { type: "draft" } }],
    ["GET", `${entriesPath}/${entryId}`, {}, null],
    ["PUT", `${entriesPath}/${entryId}`, {}, { expected_updated_at: 6, blocks, status: { type: "active" } }],
    ["DELETE", `${entriesPath}/${entryId}`, { expected_updated_at: "7" }, null],
  ]);
  assert.ok(calls.every((call) => call.headers.get("authorization") === `Bearer ${memberToken}`));
});

test("an entry is finished on create or update, withdrawn and finished again, and its status names who finished or withdrew it and when", async (context) => {
  const doctor = { type: "member", identity_id: ids.member };
  const finished = chart({ status: { type: "final", by: doctor, finalized_at: 10 }, updated_at: 10 });
  const withdrawn = chart({ status: { type: "withdrawn", finalized_by: doctor, finalized_at: 10, by: { type: "arky" }, withdrawn_at: 20 }, updated_at: 20 });
  const calls = recordFetch(context, (call) => call.body?.status?.type === "withdrawn" ? withdrawn : finished);
  const api = admin().content.entry;
  const blocks = chart().blocks;
  assert.deepEqual((await api.create({ tenant_id: ids.tenant, id: entryId, collection_id: collectionId, key: entryId, blocks, status: { type: "final" } })).status, finished.status);
  assert.deepEqual((await api.update({ tenant_id: ids.tenant, id: entryId, expected_updated_at: 10, status: { type: "withdrawn" } })).status, withdrawn.status);
  assert.deepEqual((await api.update({ tenant_id: ids.tenant, id: entryId, expected_updated_at: 20, status: { type: "final" } })).status, finished.status);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", entriesPath, { id: entryId, collection_id: collectionId, key: entryId, blocks, status: { type: "final" } }],
    ["PUT", `${entriesPath}/${entryId}`, { expected_updated_at: 10, status: { type: "withdrawn" } }],
    ["PUT", `${entriesPath}/${entryId}`, { expected_updated_at: 20, status: { type: "final" } }],
  ]);
  for (const call of calls) assert.equal("by" in call.body.status, false, "who finished an entry is the caller, never an input");
});

test("a collection's entries are a page of that collection: all of them, one status, or one person's", async (context) => {
  const calls = recordFetch(context, (_call, count) => ({ items: [chart()], cursor: count === 1 ? "person:+/=" : null }));
  const collection = admin().content.collection;
  const page = await collection.findEntries({ tenant_id: ids.tenant, id: collectionId, identity_id: ids.user, limit: 2 });
  await collection.findEntries({ tenant_id: ids.tenant, id: collectionId, identity_id: ids.user, limit: 2, cursor: page.cursor });
  await collection.findEntries({ tenant_id: ids.tenant, id: collectionId, status: "draft" });
  await collection.findEntries({ tenant_id: ids.tenant, id: collectionId });
  const path = `/v1/tenants/${ids.tenant}/collections/${collectionId}/entries`;
  assert.deepEqual(calls.map(({ method, path, query }) => [method, path, query]), [
    ["GET", path, { identity_id: ids.user, limit: "2" }],
    ["GET", path, { identity_id: ids.user, limit: "2", cursor: "person:+/=" }],
    ["GET", path, { status: "draft" }],
    ["GET", path, {}],
  ]);
});

test("staff print an entry through its own call with no body, and read one file it names by the file and variant", async (context) => {
  const link = { url: "https://private.example.test/object?signature=limited", expires_at: 1_900_000_300_000 };
  const calls = recordFetch(context, (call) => call.path.endsWith("/print") ? chart() : link);
  const api = admin().content.entry;
  assert.deepEqual(await api.print({ tenant_id: ids.tenant, id: entryId }), chart());
  assert.deepEqual(await api.fileLink({ tenant_id: ids.tenant, id: entryId, media_id: mediaId, variant: "original" }), link);
  await api.fileLink({ tenant_id: ids.tenant, id: entryId, media_id: mediaId });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `${entriesPath}/${entryId}/print`, {}, null],
    ["GET", `${entriesPath}/${entryId}/files/${mediaId}`, { variant: "original" }, null],
    ["GET", `${entriesPath}/${entryId}/files/${mediaId}`, {}, null],
  ]);
  for (const media_id of [undefined, "scan", mediaId.toUpperCase()]) {
    await assert.rejects(async () => api.fileLink({ tenant_id: ids.tenant, id: entryId, media_id }), TypeError);
  }
  assert.equal(calls.length, 3);
});

test("a signed-in person reads a file of an entry the site opens to them, with their own session", async (context) => {
  const link = { url: "https://private.example.test/user?signature=limited", expires_at: 1_900_000_300_000 };
  const entry = { id: entryId, tenant_id: ids.tenant, collection_id: collectionId, key: entryId, blocks: chart().blocks, created_at: 1, updated_at: 1 };
  const calls = recordFetch(context, (call) => call.path.includes("/files/") ? link : entry);
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, sessionStorage: signedInStorage() });
  assert.deepEqual(await store.content.entry.get({ id: entryId }), entry);
  assert.deepEqual(await store.content.entry.fileLink({ id: entryId, media_id: mediaId, variant: "small" }), link);
  assert.deepEqual(calls.map(({ method, path, query }) => [method, path, query]), [
    ["GET", `/v1/storefront/entries/${entryId}`, {}],
    ["GET", `/v1/storefront/entries/${entryId}/files/${mediaId}`, { variant: "small" }],
  ]);
  for (const call of calls) {
    assert.equal(call.headers.get("authorization"), `Bearer ${accessToken}`);
    assert.equal(call.headers.get("x-arky-tenant-id"), ids.tenant);
    assert.equal(call.headers.get("x-arky-sales-channel-id"), ids.channel);
  }
});

test("an entry the site does not open answers the Server's 404, and nothing else is tried", async (context) => {
  const calls = recordFetch(context, () => errorResponse(404, "ENTRY.NOT_FOUND", "Entry not found"));
  const client = createStorefront(storefrontIdentity, { ...fixedIdFactories, apiUrl, sessionStorage: new SessionStorage() });
  await assert.rejects(client.content.entry.get({ id: entryId }), { code: "ENTRY.NOT_FOUND", statusCode: 404 });
  await assert.rejects(client.content.entry.fileLink({ id: entryId, media_id: mediaId }), { code: "ENTRY.NOT_FOUND", statusCode: 404 });
  assert.deepEqual(calls.map((call) => call.path), [
    `/v1/storefront/entries/${entryId}`,
    `/v1/storefront/entries/${entryId}/files/${mediaId}`,
  ]);
  assert.ok(calls.every((call) => !call.headers.has("authorization")));
  assert.equal(client.hasSession, false);
});

test("the tenant's audit log is read by entry, collection or member", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: "next" }));
  const api = admin().tenant.auditLog;
  assert.deepEqual(Object.keys(api), ["find"]);
  for (const target of [{ subject_type: "entry", subject_id: entryId }, { subject_type: "collection", subject_id: collectionId }, { identity_id: ids.member }]) {
    assert.deepEqual(await api.find({ tenant_id: ids.tenant, ...target, limit: 100, cursor: "kept" }), { items: [], cursor: "next" });
    assert.equal(calls.at(-1).path, `/v1/tenants/${ids.tenant}/audit-logs`);
    assert.deepEqual(calls.at(-1).query, { ...target, limit: "100", cursor: "kept" });
  }
});

test("a media create sends its visibility, for a URL import and for a file", async (context) => {
  const calls = recordFetch(context, () => ({ id: mediaId, tenant_id: ids.tenant, visibility: "private" }));
  const api = admin().media;
  await api.create({ tenant_id: ids.tenant, id: mediaId, source_url: "https://source.example.test/scan.pdf", visibility: "private" });
  await api.create({ tenant_id: ids.tenant, id: mediaId, file: new File(["file"], "scan.pdf", { type: "application/pdf" }), visibility: "private" });
  assert.equal(calls.length, 2);
  assert.ok(calls.every((call) => call.method === "PUT" && call.path === `/v1/tenants/${ids.tenant}/media/${mediaId}`));
  assert.ok(calls.every((call) => call.body.get("visibility") === "private"));
  assert.equal(calls[0].body.get("source_url"), "https://source.example.test/scan.pdf");
  assert.equal(calls[1].body.get("file").name, "scan.pdf");
  assert.equal("createLarge" in api, false);
  assert.equal("limits" in api, false);
});

test("private media never produces a preview URL", () => {
  const file = { size_bytes: 10, sha256: "hash", url: null };
  const media = { visibility: "private", content: { type: "pdf", original: file } };
  assert.equal(getImageUrl(media), null);
  assert.equal(getImageUrl({ ...media, content: { type: "pdf", original: { ...file, url: "https://stale.example.test/file" } } }), null);
  assert.equal(getImageUrl({ ...media, visibility: "public", content: { type: "pdf", original: { ...file, url: "https://media.example.test/file" } } }), "https://media.example.test/file");
});
