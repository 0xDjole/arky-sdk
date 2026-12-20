import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";
import { recordFetch } from "./helpers/arky-fixtures.mjs";

const tenant = "75669224-5b13-4994-a4a7-98b0d3d90d89";
const product = "52718a47-c06b-49aa-b3a7-1ac29f9756a3";
const variant = "d31aa72d-5d0e-4b7f-b757-aab89c610d27";
const taxCategory = "296b1fa0-a628-48c5-8f76-14338a2e2606";

test("a product and its variants describe themselves with fields only and send exactly the server body", async (context) => {
  const calls = recordFetch(context, (_call, index) => index === 1 ? { id: product } : { id: variant });
  const api = createArky({ apiUrl: "https://api.example.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" }).commerce;
  const productFields = [{ id: "a3f1c6e2-7b84-4d05-9e2a-1c6b8d3f5a70", key: "size", type: { type: "localized_text", value: { en: "Large", bs: "Veliko" } } }];
  const variantFields = [{ id: "c8e2b4d6-1f37-4a95-8b0c-6d2e9f1a3b57", key: "grams", type: { type: "number", value: 250 } }];
  await api.product.create({ space_id: tenant, id: product, key: "classic", slugs: { en: "classic" }, fields: productFields, records: [] });
  await api.productVariant.create({ space_id: tenant, id: variant, product_id: product, sku: { type: "text", text: "CL-250" }, position: 0, barcode: { type: "text", text: "3871234567890" }, fields: variantFields, fulfillment: { type: "none" }, tax_category_id: taxCategory, document_item: { type: "none" } });
  await api.productVariant.update({ space_id: tenant, id: variant, expected_updated_at: 5, sku: { type: "none" }, position: 1, barcode: { type: "none" }, fields: [], fulfillment: { type: "none" }, tax_category_id: taxCategory, document_item: { type: "none" }, status: { type: "active" } });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/tenants/${tenant}/products`, { id: product, key: "classic", slugs: { en: "classic" }, fields: productFields, records: [] }],
    ["POST", `/v1/tenants/${tenant}/product-variants`, { id: variant, product_id: product, sku: { type: "text", text: "CL-250" }, position: 0, barcode: { type: "text", text: "3871234567890" }, fields: variantFields, fulfillment: { type: "none" }, tax_category_id: taxCategory, document_item: { type: "none" } }],
    ["PUT", `/v1/tenants/${tenant}/product-variants/${variant}`, { expected_updated_at: 5, sku: { type: "none" }, position: 1, barcode: { type: "none" }, fields: [], fulfillment: { type: "none" }, tax_category_id: taxCategory, document_item: { type: "none" }, status: { type: "active" } }],
  ]);
  for (const call of calls) {
    assert.equal("options" in call.body, false);
    assert.equal("options_valid" in call.body, false);
  }
});

test("a product import sends up to a thousand app-picked rows in one call and answers each row's outcome", async (context) => {
  const other = "8e3b1f52-6c94-4d07-a2e8-5b1d9c7f3a46";
  const rows = [
    { id: product, key: "classic", slugs: { en: "classic" }, fields: [], records: [], status: { type: "draft" } },
    {
      id: other, key: "seasonal", collection_id: null,
      prices: [{
        tier: "retail", market_id: "05d89014-66bc-483b-8f1c-213c4dfa6ea4",
        prices: [{
          variant_id: variant,
          price: {
            id: "8563594b-b589-4774-9666-72d225c2eb22", amount: 250, compare_at: { type: "none" },
            changes: [], schedule: { type: "always" }, status: { type: "active" },
          },
        }],
      }],
    },
  ];
  const result = {
    rows_total: 2,
    products_created: 1,
    rows_existing: 0,
    rows_failed: 1,
    rows: [
      { row: 0, product_id: product, outcome: { type: "created" } },
      { row: 1, product_id: other, outcome: { type: "failed", error: { error: "PRODUCT.KEY_TAKEN", message: "Key taken", status_code: 409, validation_errors: [] } } },
    ],
  };
  const calls = recordFetch(context, () => result);
  const api = createArky({ apiUrl: "https://api.example.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" }).commerce;
  assert.deepEqual(await api.product.import({ space_id: tenant, rows }), result);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [["POST", `/v1/tenants/${tenant}/products/import`, { rows }]]);
  await assert.rejects(async () => api.product.import({ space_id: tenant, rows: [{ ...rows[1], id: "seasonal" }] }), TypeError);
  assert.equal(calls.length, 1);
});

test("staff read product variants by ids in one request, and a physical variant's measure sits in its fulfillment", async (context) => {
  const physical = { type: "physical", shipping_profile_id: "1b3d5f7a-9c2e-4a6b-8d0f-2e4a6c8e0b1d", inventory_requirements: [{ inventory_item_id: "5a8d2f61-3b7e-4c09-9f14-6d2b8e0a4c73", quantity: 1 }], backorder: { type: "disallow" }, measure: { type: "counts", amount: 250, unit: { type: "gram" } } };
  const calls = recordFetch(context, (call) => (call.method === "POST" && call.path.endsWith("/query") ? { items: [{ id: variant, fulfillment: physical }], cursor: null } : { id: variant }));
  const arky = createArky({ apiUrl: "https://api.example.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const api = arky.commerce;
  const page = await api.productVariant.find({ space_id: tenant, index: "product_variants", ids: [variant] });
  assert.deepEqual(page.items[0].fulfillment.measure, { type: "counts", amount: 250, unit: { type: "gram" } });
  const create = { id: variant, product_id: product, sku: { type: "none" }, position: 0, barcode: { type: "none" }, fields: [], fulfillment: physical, tax_category_id: taxCategory, document_item: { type: "none" } };
  await api.productVariant.create({ space_id: tenant, ...create });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `/v1/tenants/${tenant}/product-variants/query`, {}, { index: "product_variants", ids: [variant] }],
    ["POST", `/v1/tenants/${tenant}/product-variants`, {}, create],
  ]);
  assert.equal("measure" in calls[1].body, false);
});
