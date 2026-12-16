import assert from "node:assert/strict";
import test from "node:test";

import { createArky, initialize } from "../dist/index.js";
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

const queryPath = `/v1/tenants/${ids.tenant}/collections/${ids.form}/records/query`;

function intakeRecord(id, created_at) {
  return {
    id,
    space_id: ids.tenant,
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
  const arky = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: signedInStorage() });
  const first = await arky.content.record.find({ space_id: ids.tenant, collection_id: ids.form, index: "records", limit: 1 });
  assert.deepEqual(first, { items: [newer], cursor: "next:+/=" });
  assert.deepEqual(await arky.content.record.find({ space_id: ids.tenant, collection_id: ids.form, index: "records", limit: 1, cursor: first.cursor }), { items: [older], cursor: null });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", queryPath, {}, { index: "records", limit: 1 }],
    ["POST", queryPath, {}, { index: "records", limit: 1, cursor: "next:+/=" }],
  ]);
  for (const call of calls) {
    assert.equal(call.headers.get("authorization"), `Bearer ${accessToken}`);
  }
});

test("a visitor's record query is refused with 403 and keeps the visitor's session", async (context) => {
  const calls = recordFetch(context, () => errorResponse(403, "GENERAL.FORBIDDEN", "Forbidden"));
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, locale: "bs", sessionStorage: visitorStorage() });
  await assert.rejects(store.content.record.find({ collection_id: ids.form, index: "records" }), { statusCode: 403, code: "GENERAL.FORBIDDEN" });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [["POST", queryPath, { index: "records" }]]);
  assert.equal(calls[0].headers.get("authorization"), `Bearer ${visitorToken}`);
});
