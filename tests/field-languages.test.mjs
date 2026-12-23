import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";
import { recordFetch } from "./helpers/arky-fixtures.mjs";

const spaceId = "5c9e1a37-8d24-4f60-b3a5-0e7f2c4d6b18";

test("collections keep each field's languages and network space references", async (context) => {
  const id = "3f9b2d64-8a17-4c05-9e2b-6d1a4c8f0e35";
  const fields = [
    { id: "a35bc883-e98c-4fa9-94a2-8cbb7c3ac755", parent: { type: "top_level" }, key: "name", label: { en: "Name" },
      type: { type: "localized_text", languages: ["EN", "bs-ba", "sr-latn"], required: true } },
    { id: "3173f32a-61a0-44c8-8d7b-e17bfa11e097", parent: { type: "top_level" }, key: "description", label: { en: "Description" },
      type: { type: "localized_markdown", languages: ["de"], required: false } },
    { id: "c968971d-c5dd-470e-afd0-8d524b090a98", parent: { type: "top_level" }, key: "store", label: { en: "Store" },
      type: { type: "space", required: true, unique: false, on_delete: "refuse" } },
  ];
  const canonical = fields.map((field, position) => ({ ...structuredClone(field), space_id: spaceId, collection_id: id, position, created_at: 1, updated_at: 1 }));
  canonical[0].type.languages = ["en", "bs-BA", "sr-Latn"];
  const calls = recordFetch(context, () => ({ id, fields: canonical, updated_at: 2 }));
  const api = createArky({ apiUrl: "https://spaces.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const read = await api.content.collection.update({ space_id: spaceId, id, expected_updated_at: 1, fields });
  assert.deepEqual(read.fields, canonical);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["PUT", `/v1/spaces/${spaceId}/collections/${id}`, { expected_updated_at: 1, fields }],
  ]);
});
