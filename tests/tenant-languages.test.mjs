import assert from "node:assert/strict";
import test from "node:test";
import { createAdmin } from "../dist/admin.js";
import { recordFetch } from "./helpers/arky-fixtures.mjs";

const tenantId = "5c9e1a37-8d24-4f60-b3a5-0e7f2c4d6b18";

test("tenant languages go to the Server as the caller wrote them and come back as the Server's canonical tags", async (context) => {
  const tenant = { id: tenantId, key: "shop", timezone: "Europe/Sarajevo", languages: ["en", "bs-BA", "sr-Latn"], type: { type: "standard", network_tenant_id: "3f9b2d64-8a17-4c05-9e2b-6d1a4c8f0e35", identity_id: "a35bc883-e98c-4fa9-94a2-8cbb7c3ac755", domains: [], records: [] }, status: { type: "active" }, access_definitions: [], invoicing: { type: "none" }, created_at: 1, updated_at: 2 };
  const calls = recordFetch(context, () => tenant);
  const read = await createAdmin({ apiUrl: "https://tenants.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" }).tenant.update({ id: tenantId, expected_updated_at: 1, languages: ["EN", "bs-ba", "sr-latn"] });
  assert.deepEqual(read.languages, ["en", "bs-BA", "sr-Latn"]);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["PUT", `/v1/tenants/${tenantId}`, { expected_updated_at: 1, languages: ["EN", "bs-ba", "sr-latn"] }],
  ]);
});
