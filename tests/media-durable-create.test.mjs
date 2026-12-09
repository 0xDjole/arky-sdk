import assert from "node:assert/strict";
import test from "node:test";

import { createAdmin } from "../dist/admin.js";
import { DurableRequestError, discardPendingMediaCreate, readPendingMediaCreate } from "../dist/utils.js";
import { ExclusiveLockManager } from "./helpers/durable-request-fixtures.mjs";
import { MemoryIndexedDbFactory } from "./helpers/indexeddb-fixture.mjs";
import { errorResponse, installGlobal, jsonResponse, recordFetch } from "./helpers/arky-fixtures.mjs";

const baseUrl = "https://api.example.test";
const tenantId = "a7349ac4-b21a-46f5-b706-a9fa32f13f6b";
const mediaId = "2b3026cf-a495-46a6-b34e-1514d80b0b0b";
const otherMediaId = "6d1f8a42-3c95-4e07-b2a8-9c4e1d7f3b60";
const storageKey = `arky:media-create:v4:${encodeURIComponent(tenantId)}:${mediaId}`;
const otherStorageKey = `arky:media-create:v4:${encodeURIComponent(tenantId)}:${otherMediaId}`;

function installBrowserState(context) {
  const indexedDB = new MemoryIndexedDbFactory();
  installGlobal(context, "indexedDB", indexedDB);
  installGlobal(context, "navigator", { locks: new ExclusiveLockManager() });
  installGlobal(context, "window", globalThis);
  return { indexedDB };
}

function admin() {
  return createAdmin({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
}

function media(id = mediaId, type = "public") {
  const image = (url) => ({ size_bytes: 4, sha256: "a".repeat(64), width_px: 1, height_px: 1, ...(type === "public" ? { url } : {}) });
  const content = { type: "image", format: "png", original: image("https://media.example.test/original"), thumbnail: image("https://media.example.test/thumbnail"), small: image("https://media.example.test/small"), medium: image("https://media.example.test/medium"), large: image("https://media.example.test/large") };
  return {
    id,
    tenant_id: tenantId,
    file_name: "asset.png",
    type: type === "public"
      ? { type: "public", generation_id: "generation", alt: {}, content }
      : { type: "private", actor: { type: "api_token", identity_id: "0f4c7a29-5e13-4d86-b2a7-6c9e1f3d5b80", api_token_id: "3e8a1c57-9b24-4d60-8f13-5c7e2a9d0b46" }, content },
    status: { type: "active" },
    created_at: 1,
    updated_at: 1,
  };
}

function asset(bytes = [1, 2, 3, 4]) {
  return new File([new Uint8Array(bytes)], "asset.png", { type: "image/png", lastModified: 1234 });
}

test("a media create keeps the exact file under its app-picked id after a lost response and replays it after a reload", async (context) => {
  const { indexedDB } = installBrowserState(context);
  const calls = recordFetch(context, (call) => {
    if (call.method === "PUT") throw new TypeError("response connection was lost");
    return errorResponse(404, "MEDIA.NOT_FOUND", "Not found");
  });
  await assert.rejects(admin().media.create({ tenant_id: tenantId, id: mediaId, file: asset(), type: "public" }), /connection was lost/);
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [
    ["PUT", `/v1/tenants/${tenantId}/media/${mediaId}`],
    ["GET", `/v1/tenants/${tenantId}/media/${mediaId}`],
  ]);
  const raw = indexedDB.peek("arky-durable-requests-v1", "media-create", storageKey);
  assert.equal(raw.storageKey, storageKey);
  assert.equal(raw.blob instanceof Blob, true);
  assert.equal(raw.blob.size, 4);
  assert.equal(raw.requestJson.includes("source_url"), false);
  assert.equal(JSON.parse(raw.requestJson).media_id, mediaId);

  const recovered = await readPendingMediaCreate(tenantId, mediaId);
  assert.equal(recovered.tenant_id, tenantId);
  assert.equal(recovered.id, mediaId);
  assert.equal(recovered.file.name, "asset.png");
  assert.equal(recovered.file.lastModified, 1234);
  assert.deepEqual([...new Uint8Array(await recovered.file.arrayBuffer())], [1, 2, 3, 4]);

  context.mock.restoreAll();
  const replays = recordFetch(context, () => media());
  assert.deepEqual(await admin().media.create(recovered), media());
  assert.equal(replays.length, 1);
  assert.equal(replays[0].href, `${baseUrl}/v1/tenants/${tenantId}/media/${mediaId}`);
  const replayed = replays[0].body.get("file");
  assert.equal(replayed.name, "asset.png");
  assert.deepEqual([...new Uint8Array(await replayed.arrayBuffer())], [1, 2, 3, 4]);
  assert.equal(await readPendingMediaCreate(tenantId, mediaId), null);
});

test("a URL import keeps its source only in IndexedDB and clears it once the exact read finds the media", async (context) => {
  const { indexedDB } = installBrowserState(context);
  const sourceUrl = "https://source.example.test/photo.png";
  const calls = recordFetch(context, (call) => {
    if (call.method === "PUT") throw new TypeError("response connection was lost");
    return media();
  });
  assert.deepEqual(await admin().media.create({ tenant_id: tenantId, id: mediaId, source_url: sourceUrl, type: "public" }), media());
  const put = calls.find((call) => call.method === "PUT");
  assert.equal(put.body.get("source_url"), sourceUrl);
  assert.equal(calls.filter((call) => call.method === "GET").length, 1);
  assert.equal(indexedDB.peek("arky-durable-requests-v1", "media-create", storageKey), null);
});

test("a refused create clears the saved request, so the next create with another file is sent", async (context) => {
  installBrowserState(context);
  let refuse = true;
  const calls = recordFetch(context, (call) => {
    if (call.method !== "PUT") throw new Error("A refusal needs no reconciliation read");
    return refuse ? errorResponse(422, "MEDIA.INVALID_INPUT", "The file isn't an image") : media(otherMediaId);
  });
  await assert.rejects(admin().media.create({ tenant_id: tenantId, id: mediaId, file: asset([1]), type: "public" }), (error) => error.statusCode === 422);
  assert.equal(await readPendingMediaCreate(tenantId, mediaId), null);
  refuse = false;
  assert.deepEqual(await admin().media.create({ tenant_id: tenantId, id: otherMediaId, file: asset([2]), type: "public" }), media(otherMediaId));
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [
    ["PUT", `/v1/tenants/${tenantId}/media/${mediaId}`],
    ["PUT", `/v1/tenants/${tenantId}/media/${otherMediaId}`],
  ]);
  assert.equal(await readPendingMediaCreate(tenantId, otherMediaId), null);
});

test("a different file can't start under the same id while an unclear create is still saved, while another media id runs independently", async (context) => {
  installBrowserState(context);
  let puts = 0;
  let failPut = true;
  recordFetch(context, (call) => {
    if (call.method === "PUT" && failPut) {
      puts += 1;
      throw new TypeError("response connection was lost");
    }
    if (call.method === "PUT") {
      puts += 1;
      return media(otherMediaId);
    }
    return errorResponse(404, "MEDIA.NOT_FOUND", "Not found");
  });
  await assert.rejects(admin().media.create({ tenant_id: tenantId, id: mediaId, file: asset([1]), type: "public" }), /connection was lost/);
  await assert.rejects(admin().media.create({ tenant_id: tenantId, id: mediaId, file: asset([2]), type: "public" }), /still keeps a different unresolved request/);
  failPut = false;
  assert.deepEqual(await admin().media.create({ tenant_id: tenantId, id: otherMediaId, file: asset([2]), type: "public" }), media(otherMediaId));
  assert.equal(puts, 2);
  assert.notEqual(await readPendingMediaCreate(tenantId, mediaId), null);
});

test("a_pending_media_create_can_be_discarded", async (context) => {
  const { indexedDB } = installBrowserState(context);
  let lose = true;
  const calls = recordFetch(context, (call) => {
    if (call.method === "PUT" && lose) throw new TypeError("response connection was lost");
    if (call.method === "PUT") return media(mediaId);
    return errorResponse(404, "MEDIA.NOT_FOUND", "Not found");
  });
  await assert.rejects(admin().media.create({ tenant_id: tenantId, id: mediaId, file: asset([1]), type: "public" }), /connection was lost/);
  await assert.rejects(admin().media.create({ tenant_id: tenantId, id: mediaId, file: asset([2]), type: "public" }), /still keeps a different unresolved request/);
  await discardPendingMediaCreate(tenantId, mediaId);
  assert.equal(await readPendingMediaCreate(tenantId, mediaId), null);
  assert.equal(indexedDB.peek("arky-durable-requests-v1", "media-create", storageKey), null);
  lose = false;
  assert.deepEqual(await admin().media.create({ tenant_id: tenantId, id: mediaId, file: asset([2]), type: "public" }), media(mediaId));
  indexedDB.databases.get("arky-durable-requests-v1").tenants.get("media-create").set(otherStorageKey, { storageKey: otherStorageKey, requestJson: "{", blob: null });
  await assert.rejects(admin().media.create({ tenant_id: tenantId, id: otherMediaId, file: asset([3]), type: "public" }), (error) => error instanceof DurableRequestError && error.code === "storage");
  await assert.rejects(readPendingMediaCreate(tenantId, otherMediaId), (error) => error instanceof DurableRequestError && error.code === "storage");
  await discardPendingMediaCreate(tenantId, otherMediaId);
  assert.equal(await readPendingMediaCreate(tenantId, otherMediaId), null);
  assert.deepEqual(calls.filter((call) => call.method === "PUT").map((call) => call.path), [
    `/v1/tenants/${tenantId}/media/${mediaId}`,
    `/v1/tenants/${tenantId}/media/${mediaId}`,
  ]);
});

test("a media create still being sent can't be discarded from another tab", async (context) => {
  installBrowserState(context);
  let releaseUpload;
  let markUploadEntered;
  const uploadEntered = new Promise((resolve) => {
    markUploadEntered = resolve;
  });
  const uploadGate = new Promise((resolve) => {
    releaseUpload = resolve;
  });
  recordFetch(context, async () => {
    markUploadEntered();
    await uploadGate;
    return media();
  });
  const first = admin().media.create({ tenant_id: tenantId, id: mediaId, file: asset(), type: "public" });
  await uploadEntered;
  await assert.rejects(discardPendingMediaCreate(tenantId), (error) => error instanceof DurableRequestError && error.code === "busy");
  releaseUpload();
  assert.deepEqual(await first, media());
  assert.equal(await readPendingMediaCreate(tenantId), null);
});

test("concurrent tabs send at most one media create", async (context) => {
  installBrowserState(context);
  let releaseUpload;
  let markUploadEntered;
  const uploadEntered = new Promise((resolve) => {
    markUploadEntered = resolve;
  });
  const uploadGate = new Promise((resolve) => {
    releaseUpload = resolve;
  });
  let puts = 0;
  recordFetch(context, async (call) => {
    if (call.method !== "PUT") return errorResponse(404, "MEDIA.NOT_FOUND", "Not found");
    puts += 1;
    markUploadEntered();
    await uploadGate;
    return media();
  });
  const first = admin().media.create({ tenant_id: tenantId, id: mediaId, file: asset(), type: "public" });
  await uploadEntered;
  await assert.rejects(admin().media.create({ tenant_id: tenantId, id: mediaId, file: asset(), type: "public" }), /already running in this or another tab/);
  releaseUpload();
  await first;
  assert.equal(puts, 1);
});

test("a browser create fails closed before sending without IndexedDB, and ids are checked first", async (context) => {
  installGlobal(context, "window", globalThis);
  installGlobal(context, "navigator", { locks: new ExclusiveLockManager() });
  installGlobal(context, "indexedDB", undefined);
  const calls = recordFetch(context, () => jsonResponse(media()));
  const source = { tenant_id: tenantId, id: mediaId, source_url: "https://source.example.test/photo.png", type: "public" };
  await assert.rejects(admin().media.create(source), /IndexedDB request storage is unavailable/);
  await assert.rejects(admin().media.create({ ...source, tenant_id: undefined }), { name: "TypeError", message: "A Tenant target must be an explicit canonical UUID-v4" });
  await assert.rejects(admin().media.create({ ...source, id: "photo" }), { name: "TypeError", message: "The media id must be a canonical UUID v4 picked by the app" });
  assert.equal(calls.length, 0);
});

test("a create outside the browser is one plain upload with nothing saved", async (context) => {
  const calls = recordFetch(context, () => media());
  assert.deepEqual(await admin().media.create({ tenant_id: tenantId, id: mediaId, file: asset(), alt: { en: "Logo" }, type: "public" }), media());
  assert.equal(calls.length, 1);
  assert.equal(calls[0].method, "PUT");
  assert.equal(calls[0].body.get("alt"), JSON.stringify({ en: "Logo" }));
  assert.equal(calls[0].body.get("file").name, "asset.png");
  assert.equal(calls[0].body.get("type"), "public");
});

test("a create on a phone, with neither Web Locks nor a document, is one plain upload with nothing saved", async (context) => {
  installGlobal(context, "window", globalThis);
  installGlobal(context, "navigator", { product: "ReactNative" });
  installGlobal(context, "indexedDB", undefined);
  const calls = recordFetch(context, () => media());
  assert.deepEqual(await admin().media.create({ tenant_id: tenantId, id: mediaId, file: asset(), type: "public" }), media());
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [["PUT", `/v1/tenants/${tenantId}/media/${mediaId}`]]);
  assert.equal(calls[0].body.get("file").name, "asset.png");
});

test("a create that names no type is refused before anything is sent or kept", async (context) => {
  const outside = recordFetch(context, () => media());
  const refusal = { name: "TypeError", message: 'A media file needs an explicit type, "public" or "private"' };
  for (const type of [undefined, "", "Public", "secret"]) {
    await assert.rejects(admin().media.create({ tenant_id: tenantId, id: mediaId, file: asset(), type }), refusal);
  }
  assert.equal(outside.length, 0);
  context.mock.restoreAll();

  const { indexedDB } = installBrowserState(context);
  const inBrowser = recordFetch(context, () => media());
  await assert.rejects(admin().media.create({ tenant_id: tenantId, id: mediaId, source_url: "https://source.example.test/photo.png" }), refusal);
  assert.equal(inBrowser.length, 0);
  assert.equal(indexedDB.peek("arky-durable-requests-v1", "media-create", storageKey), null);
});

test("a private media retry keeps its type with the exact file after a reload", async (context) => {
  installBrowserState(context);
  const first = recordFetch(context, (call) => call.method === "PUT"
    ? Promise.reject(new TypeError("response connection was lost"))
    : errorResponse(404, "GENERAL.NOT_FOUND", "Not found"));
  const request = { tenant_id: tenantId, id: mediaId, file: asset(), type: "private" };
  await assert.rejects(admin().media.create(request), /connection was lost/);
  assert.equal(first[0].body.get("type"), "private");
  const recovered = await readPendingMediaCreate(tenantId);
  assert.equal(recovered.type, "private");
  await assert.rejects(admin().media.create({ ...request, type: "public" }), /still keeps a different unresolved request/);
  assert.equal(first.length, 2);
  context.mock.restoreAll();
  const retries = recordFetch(context, () => media(mediaId, "private"));
  assert.deepEqual(await admin().media.create(recovered), media(mediaId, "private"));
  assert.equal(retries[0].body.get("type"), "private");
  assert.equal(await readPendingMediaCreate(tenantId), null);
});

test("an ambiguous private media create is not reconciled against a public file with the same id", async (context) => {
  installBrowserState(context);
  const calls = recordFetch(context, (call) => call.method === "PUT"
    ? Promise.reject(new TypeError("response connection was lost"))
    : media(mediaId, "public"));
  await assert.rejects(admin().media.create({ tenant_id: tenantId, id: mediaId, file: asset(), type: "private" }), /connection was lost/);
  assert.equal(calls.length, 2);
  assert.equal((await readPendingMediaCreate(tenantId)).type, "private");
});
