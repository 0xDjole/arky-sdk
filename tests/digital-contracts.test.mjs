import assert from "node:assert/strict";
import { File } from "node:buffer";
import test from "node:test";

import { createAdmin } from "../dist/admin.js";
import { createStorefront } from "../dist/storefront.js";
import { apiUrl as baseUrl, fixedIdFactories, ids, jsonResponse, storefrontIdentity, recordFetch, visitorStorage, visitorToken } from "./helpers/arky-fixtures.mjs";

const tenantId = ids.tenant;
const mediaId = "0198f8f7-2f25-4a14-86bb-64efc56e1a11";

test("digital goods are products: storefront discovery searches the named package and reads a product by slug in the same context", async (context) => {
  const calls = recordFetch(context, (call) => call.path === "/v1/storefront/package-items" ? { items: [], cursor: "opaque-next" } : { id: ids.product, package_item_id: ids.packageItem });
  const storefront = createStorefront(storefrontIdentity, { ...fixedIdFactories, apiUrl: baseUrl, market: "us", locale: "en" });
  const buyer = { package_id: ids.package, company_location_id: "8f9a5793-561f-4655-8f6b-42f5d6ded327" };
  const selection = { types: ["product"], text: "Košulja linen", choice: { price: { min_amount: 0, max_amount: 500 } }, sort: "starting_price", direction: "desc" };
  assert.deepEqual(await storefront.eshop.packageItem.find({ ...buyer, include_price: true, selection, limit: 20, cursor: "opaque-current" }), { items: [], cursor: "opaque-next" });
  await storefront.eshop.product.get({ slug: "guide", ...buyer });
  const query = calls[0].url.searchParams;
  assert.equal(calls[0].path, "/v1/storefront/package-items");
  assert.equal(query.get("package_id"), ids.package);
  assert.deepEqual(JSON.parse(query.get("selection")), selection);
  assert.equal(query.get("include_price"), "true");
  assert.equal(query.get("limit"), "20");
  assert.equal(query.get("cursor"), "opaque-current");
  assert.equal(query.get("company_location_id"), buyer.company_location_id);
  assert.equal(query.has("company_id"), false);
  assert.equal(calls[1].path, "/v1/storefront/products/guide");
  assert.deepEqual(calls[1].query, buyer);
  assert.equal("find" in storefront.eshop.product, false);
  assert.equal("digital" in storefront.eshop, false);
});

test("Admin digital variants carry their private media ids, and a digital file is uploaded as private media under the app's id as multipart", async (context) => {
  const variant = {
    id: ids.variant, tenant_id: tenantId, product_id: ids.product, sku: null, position: 0, barcode: null, blocks: [],
    fulfillment: { type: "digital", media_ids: [mediaId] }, tax_category_id: ids.paymentOption,
    status: { type: "active" }, created_at: 1, updated_at: 1,
  };
  const media = {
    id: mediaId, tenant_id: tenantId, file_name: "guide.pdf",
    type: { type: "private", actor: { type: "api_token", identity_id: ids.member, api_token_id: ids.credit }, content: { type: "pdf", original: { size_bytes: 9, sha256: "b".repeat(64) } } },
    status: { type: "active" }, created_at: 3, updated_at: 3,
  };
  const responses = [variant, media];
  const calls = recordFetch(context, () => responses.shift());
  const admin = createAdmin({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const { tenant_id: _tenant, status: _status, created_at: _created, updated_at: _updated, ...create } = variant;
  assert.deepEqual(await admin.eshop.productVariant.create({ tenant_id: tenantId, ...create }), variant);
  const uploaded = await admin.media.create({ tenant_id: tenantId, id: mediaId, type: "private", file: new File(["protected"], "guide.pdf", { type: "application/pdf" }), alt: { en: "Guide" } });
  assert.deepEqual(uploaded, media);
  assert.deepEqual(calls.map((call) => [call.path, call.method]), [
    [`/v1/tenants/${tenantId}/product-variants`, "POST"],
    [`/v1/tenants/${tenantId}/media/${mediaId}`, "PUT"],
  ]);
  assert.deepEqual(calls[0].body, create);
  assert.deepEqual(calls[0].body.fulfillment, { type: "digital", media_ids: [mediaId] });
  assert.ok(calls[1].body instanceof FormData);
  assert.deepEqual([...calls[1].body.keys()].sort(), ["file", "type"]);
  assert.equal(calls[1].body.get("type"), "private");
  const uploadedFile = calls[1].body.get("file");
  assert.ok(uploadedFile instanceof File);
  assert.equal(uploadedFile.name, "guide.pdf");
  assert.equal(uploadedFile.type, "application/pdf");
  assert.equal(calls[1].headers.get("authorization"), "Bearer arky_api_ttttttttttttttttttttttttttttttttttttttttttA");
  assert.equal(calls[1].headers.get("content-type"), null);
  await assert.rejects(async () => admin.media.create({ tenant_id: tenantId, id: "media-1", type: "private", file: new File(["x"], "x.pdf") }), TypeError);
  await assert.rejects(async () => admin.media.create({ tenant_id: tenantId, type: "private", file: new File(["x"], "x.pdf") }), TypeError);
  assert.equal(calls.length, 2);
  for (const removed of ["digital", "digitalAsset"]) assert.equal(removed in admin.eshop, false, removed);
});

test("a digital variant's files are read through the variant, each opening a short-lived link, and the product is read by key", async (context) => {
  const file = { id: mediaId, file_name: "guide.txt", content: { type: "binary", mime_type: "text/plain", original: { size_bytes: 9, sha256: "a".repeat(64) } }, created_at: 1 };
  const link = { url: "https://files.example.test/guide", expires_at: 300_001 };
  const product = { id: ids.product, tenant_id: tenantId, key: "protected-guide", slugs: {}, blocks: [], categories: [], status: { type: "draft" }, created_at: 1, updated_at: 1 };
  const replies = [{ items: [file] }, link, product];
  const calls = recordFetch(context, () => replies.shift());
  const admin = createAdmin({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  assert.deepEqual(await admin.eshop.productVariant.findFiles({ tenant_id: tenantId, id: ids.variant }), { items: [file] });
  assert.deepEqual(await admin.eshop.productVariant.getFile({ tenant_id: tenantId, id: ids.variant, media_id: mediaId }), link);
  assert.deepEqual(await admin.eshop.product.getByKey({ tenant_id: tenantId, key: product.key }), product);
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.query]), [
    ["GET", `/v1/tenants/${tenantId}/product-variants/${ids.variant}/files`, {}],
    ["GET", `/v1/tenants/${tenantId}/product-variants/${ids.variant}/files/${mediaId}`, {}],
    ["GET", `/v1/tenants/${tenantId}/products/by-key/${product.key}`, {}],
  ]);
  await assert.rejects(async () => admin.eshop.productVariant.getFile({ tenant_id: tenantId, id: ids.variant, media_id: "guide" }), TypeError);
  assert.equal(calls.length, 3);
});

test("the digital library keeps empty-page continuation and names a location alone on every access read", async (context) => {
  const responses = [
    { items: [], cursor: "opaque-grant-position" },
    { items: [], cursor: null },
    { product_id: "product/encoded", presentation: null, assets: { items: [], cursor: "protected-file-position" } },
    { items: [], cursor: "protected-file-position" },
    { url: "https://files.example.test/protected", expires_at: 10000, file_name: "guide.pdf", mime_type: "application/pdf" },
  ];
  const calls = recordFetch(context, () => responses.shift());
  const storefront = createStorefront(storefrontIdentity, { ...fixedIdFactories, apiUrl: baseUrl, market: "us", locale: "en", sessionStorage: visitorStorage() });
  const location = { company_location_id: ids.companyLocation };
  const first = await storefront.eshop.library.find({ ...location, limit: 1 });
  assert.deepEqual(first, { items: [], cursor: "opaque-grant-position" });
  await storefront.eshop.library.find({ ...location, limit: 1, cursor: first.cursor });
  const product = await storefront.eshop.library.getProduct({ ...location, product_id: "product/encoded", limit: 10 });
  assert.equal(product.presentation, null);
  assert.equal(product.assets.cursor, "protected-file-position");
  const files = await storefront.eshop.library.findAssets({ ...location, product_id: "product/encoded", limit: 10, cursor: product.assets.cursor });
  assert.deepEqual(files, { items: [], cursor: "protected-file-position" });
  await storefront.eshop.library.download({ ...location, product_id: "product/encoded", media_id: "media/encoded", reference: "protected-reference" });
  assert.equal(calls.length, 5);
  for (const call of calls) {
    assert.equal(call.method, "GET");
    assert.equal(call.query.company_location_id, ids.companyLocation);
    assert.equal("company_id" in call.query, false);
    assert.equal(call.headers.get("authorization"), `Bearer ${visitorToken}`);
  }
  assert.equal(calls[0].path, "/v1/storefront/digital-products/library");
  assert.equal(calls[1].query.cursor, "opaque-grant-position");
  assert.equal(calls[2].path, "/v1/storefront/digital-products/library/product%2Fencoded");
  assert.equal(calls[2].query.product_id, undefined);
  assert.equal(calls[3].path, "/v1/storefront/digital-products/library/product%2Fencoded/assets");
  assert.equal(calls[3].query.limit, "10");
  assert.equal(calls[3].query.cursor, "protected-file-position");
  assert.equal(calls[4].path, "/v1/storefront/digital-products/product%2Fencoded/assets/media%2Fencoded/download");
  assert.equal(calls[4].query.reference, "protected-reference");
  for (const absent of ["order_id", "line_item_id", "product_id", "media_id"]) assert.equal(absent in calls[4].query, false, absent);
});

test("a company's library reads and downloads name the company alone", async (context) => {
  const calls = recordFetch(context, (call) => call.path.endsWith("/download")
    ? { url: "https://files.example.test/protected", expires_at: 10000, file_name: "guide.pdf", mime_type: "application/pdf" }
    : { items: [], cursor: null });
  const storefront = createStorefront(storefrontIdentity, { ...fixedIdFactories, apiUrl: baseUrl, sessionStorage: visitorStorage() });
  const company = { company_id: ids.company };
  await storefront.eshop.library.find({ ...company, limit: 5 });
  await storefront.eshop.library.findAssets({ ...company, product_id: ids.product, limit: 5 });
  await storefront.eshop.library.download({ ...company, product_id: ids.product, media_id: mediaId, reference: "r" });
  assert.deepEqual(calls.map((call) => [call.path, call.query]), [
    ["/v1/storefront/digital-products/library", { company_id: ids.company, limit: "5" }],
    [`/v1/storefront/digital-products/library/${ids.product}/assets`, { company_id: ids.company, limit: "5" }],
    [`/v1/storefront/digital-products/${ids.product}/assets/${mediaId}/download`, { company_id: ids.company, reference: "r" }],
  ]);
});

test("library downloads never go to the retired library path", async (context) => {
  const calls = recordFetch(context, () => ({ url: "https://files.example.test/protected", expires_at: 10000, file_name: "guide.pdf", mime_type: "application/pdf" }));
  const storefront = createStorefront(storefrontIdentity, { ...fixedIdFactories, apiUrl: baseUrl, sessionStorage: visitorStorage() });
  await storefront.eshop.library.download({ product_id: ids.product, media_id: mediaId, reference: "r" });
  assert.equal(calls[0].path, `/v1/storefront/digital-products/${ids.product}/assets/${mediaId}/download`);
  assert.equal(calls[0].path.startsWith("/v1/storefront/library"), false);
  assert.deepEqual(calls[0].query, { reference: "r" });
});
