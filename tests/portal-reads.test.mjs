import assert from "node:assert/strict";
import test from "node:test";

import { createClient, initialize } from "../dist/client.js";
import {
  accessToken,
  apiUrl,
  errorResponse,
  fixedIdFactories,
  ids,
  recordFetch,
  signedInStorage,
  storefrontIdentity,
  visitorStorage,
  visitorToken,
} from "./helpers/arky-fixtures.mjs";

const recordsPath = `/v1/client/tenants/${ids.tenant}/records`;

function intakeRecord(id, created_at) {
  return {
    id,
    tenant_id: ids.tenant,
    collection_id: ids.form,
    key: id,
    schema: [],
    fields: [{ id: "6f8b3e1a-7c4d-4902-b8e5-1a9d3c7e5f20", key: "note", type: { type: "text", value: "Nalaz" } }],
    status: { type: "active" },
    created_at,
    updated_at: created_at,
  };
}

test("a signed-in user pages their own records, newest first, under their own session", async (context) => {
  const newer = intakeRecord(ids.submission, 9);
  const older = intakeRecord(ids.picked, 5);
  const calls = recordFetch(context, (_call, count) => (count === 1 ? { items: [newer], cursor: "next:+/=" } : { items: [older], cursor: null }));
  const records = createClient({ ...fixedIdFactories, apiUrl, sessionStorage: signedInStorage() }).content.record;
  const first = await records.find({ tenant_id: ids.tenant, collection_id: ids.form, limit: 1 });
  assert.deepEqual(first, { items: [newer], cursor: "next:+/=" });
  assert.deepEqual(await records.find({ tenant_id: ids.tenant, collection_id: ids.form, limit: 1, cursor: first.cursor }), { items: [older], cursor: null });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", recordsPath, { collection_id: ids.form, limit: "1" }, null],
    ["GET", recordsPath, { collection_id: ids.form, limit: "1", cursor: "next:+/=" }, null],
  ]);
  for (const call of calls) {
    assert.equal(call.headers.get("authorization"), `Bearer ${accessToken}`);
    for (const named of ["identity_id", "tenant_id", "sort_field"]) assert.equal(named in call.query, false, named);
  }
});

test("a visitor's record list is refused with 403 and keeps the visitor's session", async (context) => {
  const calls = recordFetch(context, () => errorResponse(403, "GENERAL.FORBIDDEN", "Forbidden"));
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, locale: "bs", sessionStorage: visitorStorage() });
  await assert.rejects(store.content.record.find({ collection_id: ids.form }), { statusCode: 403, code: "GENERAL.FORBIDDEN" });
  assert.deepEqual(calls.map(({ method, path, query }) => [method, path, query]), [["GET", recordsPath, { collection_id: ids.form }]]);
  assert.equal(calls[0].headers.get("authorization"), `Bearer ${visitorToken}`);
});
