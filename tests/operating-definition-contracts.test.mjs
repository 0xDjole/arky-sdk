import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";
import { recordFetch } from "./helpers/arky-fixtures.mjs";

const selectedTenantId = "74f46c74-7776-47f4-a249-a57b80af62bb";
const id = "030a5ec0-eccf-430c-8c0a-3a68c842de1f";
const marketId = "c383595f-8bcc-4dcd-9f0a-aaf0e31d7557";
const cursor = "opaque:page/+=binding";

for (const definition of [
  { path: ["space", "salesChannel"], route: "sales-channels", index: "sales-channels", filters: { key: "web" } },
  { path: ["space", "zone"], route: "zones", index: "zones", filters: { market_id: marketId } },
  { path: ["space", "taxCategory"], route: "tax-categories", index: "tax-categories", filters: { key: "reduced" } },
  { path: ["commerce", "accessOffering"], route: "access-offerings", index: "access-offerings", filters: { type: "subscription" } },
]) {
  test(`${definition.index} keep the empty-page continuation and the exact tenant and filters via entity .find`, async (context) => {
    const calls = recordFetch(context, (_call, count) => count === 1 ? { items: [], cursor } : { items: [{ id, space_id: selectedTenantId }], cursor: null });
    const arky = createArky({ apiUrl: "https://api.example.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
    const api = definition.path.reduce((owner, key) => owner[key], arky);
    const params = { ...definition.filters, limit: 20 };
    const first = await api.find({ space_id: selectedTenantId, index: definition.index, ...params });
    assert.deepEqual(first, { items: [], cursor });
    assert.equal(calls.length, 1);
    const second = await api.find({ space_id: selectedTenantId, index: definition.index, ...params, cursor: first.cursor });
    assert.deepEqual(second, { items: [{ id, space_id: selectedTenantId }], cursor: null });
    assert.equal(calls.length, 2);
    for (const [index, call] of calls.entries()) {
      assert.equal(call.method, "POST");
      assert.equal(call.path, `/v1/tenants/${selectedTenantId}/${definition.route}/query`);
      assert.deepEqual(call.body, {
        index: definition.index,
        ...definition.filters,
        limit: 20,
        ...(index === 0 ? {} : { cursor }),
      });
    }
    assert.deepEqual(params, { ...definition.filters, limit: 20 });
    await assert.rejects(async () => api.find({ space_id: "invalid", index: definition.index, ...definition.filters }), TypeError);
    assert.equal(calls.length, 2);
  });
}

test("the Arky client has no remembered tenant and no payment-terms definitions", () => {
  const arky = createArky({ apiUrl: "https://api.example.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  assert.equal("setTenantId" in arky, false);
  assert.equal("tenantId" in arky, false);
  assert.equal("paymentTerms" in arky.space, false);
  assert.equal("storefrontClient" in arky.space, false);
});
