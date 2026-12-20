import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";

const SELECTED_TENANT_ID = "1b9f4c7e-5a28-4d36-9e0b-7f3c2a8d6e51";

test("variant query forwards combined parent, exact SKU, lifecycle and ordering with empty-page continuation", async () => {
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url: new URL(url), init, body: init.body ? JSON.parse(init.body) : null });
    return new Response(JSON.stringify({ items: [], cursor: "continue-after-stale" }), { headers: { "content-type": "application/json" } });
  };
  try {
    const arky = createArky({ apiUrl: "https://api.example.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
    const input = { product_id: "product", sku: "a".repeat(255), status: "archived", sort_field: "updated_at", sort_direction: "asc", limit: 200, cursor: "previous" };
    assert.deepEqual(await arky.commerce.productVariant.find({ space_id: SELECTED_TENANT_ID, index: "product_variants", ...input }), { items: [], cursor: "continue-after-stale" });
    assert.equal(calls.length, 1);
    assert.equal(calls[0].init.method, "POST");
    assert.equal(calls[0].url.pathname, `/v1/tenants/${SELECTED_TENANT_ID}/product-variants/query`);
    assert.deepEqual(calls[0].body, { index: "product_variants", ...input });
  } finally { globalThis.fetch = original; }
});

test("variant deletion preserves the version and distinguishes accepted deletion from absence", async () => {
  const original = globalThis.fetch;
  const tenantId = "9d5fab61-155c-45a9-b350-ed604548b0bc";
  const id = "5b572371-c4fe-4a59-88c5-a8e704724b13";
  const expected = 1789822000000;
  const value = { id, space_id: tenantId, product_id: "467f22db-ff1f-4559-8558-2f27aa1a5aed", sku: { type: "none" },
    barcode: { type: "none" }, fields: [], document_item: { type: "none" }, position: 0, fulfillment: { type: "none" }, tax_category_id: "standard",
    status: { type: "deleting" }, created_at: expected - 1000, updated_at: expected + 1 };
  const calls = [];
  let status = 202;
  globalThis.fetch = async (input, init) => {
    calls.push({ url: new URL(input), init });
    return new Response(JSON.stringify(status === 404 ? { message: "Not found", error: "GENERAL.NOT_FOUND", status_code: 404, validation_errors: [] } : value), { status, headers: { "content-type": "application/json" } });
  };
  try {
    const api = createArky({ apiUrl: "https://api.example.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" }).commerce.productVariant;
    const params = { space_id: tenantId, id, expected_updated_at: expected };
    assert.deepEqual(await api.delete(params), value);
    assert.deepEqual(await api.delete(params), value);
    status = 404;
    await assert.rejects(api.delete(params), (error) => error.statusCode === 404);
    assert.equal(calls.length, 3);
    for (const { url, init } of calls) {
      assert.equal(init.method, "DELETE");
      assert.equal(url.pathname, `/v1/tenants/${tenantId}/product-variants/${id}`);
      assert.equal(url.searchParams.get("expected_updated_at"), String(expected));
      assert.equal(url.searchParams.has("space_id"), false);
      assert.equal(init.body, undefined);
    }
    for (const failure of [400, 403, 409, 503]) {
      let requests = 0;
      globalThis.fetch = async () => { requests += 1; return new Response(JSON.stringify({ message: "Cannot delete", error: "PRODUCT_VARIANT.REFUSED", status_code: failure, validation_errors: [] }), { status: failure, headers: { "content-type": "application/json" } }); };
      await assert.rejects(api.delete(params), (error) => error.statusCode === failure);
      assert.equal(requests, 1);
    }
  } finally { globalThis.fetch = original; }
});
