import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";
import { ids, recordFetch } from "./helpers/arky-fixtures.mjs";

const space = "75669224-5b13-4994-a4a7-98b0d3d90d89";
const product = "52718a47-c06b-49aa-b3a7-1ac29f9756a3";
const variant = "d31aa72d-5d0e-4b7f-b757-aab89c610d27";
const taxCategory = "296b1fa0-a628-48c5-8f76-14338a2e2606";

test("a product is its key and status, a variant what is sold, and both are written with exactly the server body", async (context) => {
  const calls = recordFetch(context, (_call, index) => index === 1 ? { id: product } : { id: variant });
  const api = createArky({ apiUrl: "https://api.example.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" }).commerce;
  const variantBody = {
    key: "250g",
    sku: { type: "text", text: "CL-250" },
    barcodes: [{ type: "piece", code: "3871234567890" }],
    fulfillment: { type: "none" },
    tax_category_id: taxCategory,
    document_item: { type: "none" },
    position: 0,
  };
  const change = { ...variantBody, sku: { type: "none" }, barcodes: [], position: 1, status: { type: "active" } };
  await api.product.create({ space_id: space, id: product, key: "classic" });
  await api.productVariant.create({ space_id: space, id: variant, product_id: product, ...variantBody });
  await api.productVariant.update({ space_id: space, id: variant, expected_updated_at: 5, ...change });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${space}/products`, { id: product, key: "classic" }],
    ["POST", `/v1/spaces/${space}/product-variants`, { id: variant, product_id: product, ...variantBody }],
    ["PUT", `/v1/spaces/${space}/product-variants/${variant}`, { expected_updated_at: 5, ...change }],
  ]);
});

test("a product import sends up to a thousand app-picked rows in one call and answers each row's outcome", async (context) => {
  const other = "8e3b1f52-6c94-4d07-a2e8-5b1d9c7f3a46";
  const rows = [
    { id: product, key: "classic", position: 0, status: { type: "draft" }, revision: { type: "new" }, variants: [], prices: [] },
    {
      id: other, key: "seasonal", position: 1, status: { type: "active" }, revision: { type: "new" }, variants: [],
      prices: [{
        price_list_id: ids.priceList, market_id: "05d89014-66bc-483b-8f1c-213c4dfa6ea4",
        prices: [{
          variant_id: variant,
          price: {
            id: "8563594b-b589-4774-9666-72d225c2eb22",
            changes: [], status: { type: "active" }, revision: { type: "new" },
          },
        }],
      }],
    },
  ];
  const result = {
    rows_total: 2,
    products_created: 1,
    products_updated: 0,
    rows_existing: 0,
    rows_failed: 1,
    rows: [
      { row: 0, product_id: product, outcome: { type: "created" } },
      { row: 1, product_id: other, outcome: { type: "failed", error: { error: "PRODUCT.KEY_TAKEN", message: "Key taken", status_code: 409, validation_errors: [] } } },
    ],
  };
  const calls = recordFetch(context, () => result);
  const api = createArky({ apiUrl: "https://api.example.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" }).commerce;
  assert.deepEqual(await api.product.import({ space_id: space, rows }), result);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [["POST", `/v1/spaces/${space}/products/import`, { rows }]]);
  await assert.rejects(async () => api.product.import({ space_id: space, rows: [{ ...rows[1], id: "seasonal" }] }), TypeError);
  assert.equal(calls.length, 1);
});

test("staff list one product's variants, and a physical variant says how much one unit holds in its fulfillment", async (context) => {
  const physical = {
    type: "physical_grams",
    shipping_profile_id: "1b3d5f7a-9c2e-4a6b-8d0f-2e4a6c8e0b1d",
    inventory_requirements: [{ inventory_item_id: "5a8d2f61-3b7e-4c09-9f14-6d2b8e0a4c73", quantity: 1 }],
    without_stock: {
      type: "limited",
      limits: [{ type: "quantity", max_quantity: 5 }, { type: "until", until: 1_800_000_000_000 }],
    },
    grams_per_unit: 250,
  };
  const create = {
    id: variant,
    product_id: product,
    key: "250g",
    sku: { type: "none" },
    barcodes: [],
    fulfillment: physical,
    tax_category_id: taxCategory,
    document_item: { type: "none" },
    position: 0,
  };
  const stored = { ...create, space_id: space, status: { type: "active" }, created_at: 1, updated_at: 1 };
  const calls = recordFetch(context, (call) => (call.path.endsWith("/query") ? { items: [stored], cursor: null } : stored));
  const api = createArky({ apiUrl: "https://api.example.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" }).commerce;
  assert.deepEqual(await api.productVariant.find({ space_id: space, index: "product_variants", product_id: product }), { items: [stored], cursor: null });
  assert.deepEqual(await api.productVariant.create({ space_id: space, ...create }), stored);
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `/v1/spaces/${space}/product-variants/query`, {}, { index: "product_variants", product_id: product }],
    ["POST", `/v1/spaces/${space}/product-variants`, {}, create],
  ]);
});
