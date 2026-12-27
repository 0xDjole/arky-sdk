import assert from "node:assert/strict";
import { File } from "node:buffer";
import test from "node:test";

import { createArky, initialize } from "../dist/index.js";
import { apiUrl as baseUrl, clientIdentity, fixedIdFactories, ids, recordFetch, visitorStorage, visitorToken } from "./helpers/arky-fixtures.mjs";

const spaceId = ids.space;
const clientBase = `/v1/spaces/${spaceId}`;
const mediaId = "0198f8f7-2f25-4a14-86bb-64efc56e1a11";

test("digital goods are products: catalog.find queries the catalog index and reads a product by id or by key in the same context", async (context) => {
  const calls = recordFetch(context, (call) => call.path === `${clientBase}/catalog-items/query` ? { items: [], cursor: "opaque-next" } : { id: ids.product });
  const client = createArky({ ...fixedIdFactories, apiUrl: baseUrl });
  const scope = { space_id: spaceId, sales_channel_id: ids.channel, market_id: ids.market };
  const buyer = { company_location_id: "8f9a5793-561f-4655-8f6b-42f5d6ded327" };
  assert.deepEqual(
    await client.commerce.catalog.find({
      space_id: spaceId,
      index: "storefront",
      ...buyer,
      include_price: true,
      types: ["product"],
      query: "Košulja linen",
      limit: 20,
      cursor: "opaque-current",
    }),
    { items: [], cursor: "opaque-next" },
  );
  await client.commerce.catalog.getProduct({ ...scope, id: ids.product, price_list_id: ids.priceList, ...buyer });
  await client.commerce.catalog.getProductByKey({ ...scope, key: "guide", price_list_id: ids.priceList, ...buyer });
  assert.equal(calls[0].method, "POST");
  assert.equal(calls[0].path, `${clientBase}/catalog-items/query`);
  assert.deepEqual(calls[0].body, {
    index: "storefront",
    ...buyer,
    include_price: true,
    types: ["product"],
    query: "Košulja linen",
    limit: 20,
    cursor: "opaque-current",
  });
  assert.equal(calls[1].path, `${clientBase}/catalog-items/products/${ids.product}`);
  assert.equal(calls[2].path, `${clientBase}/catalog-items/products/by-key/guide`);
  for (const call of calls.slice(1)) assert.deepEqual(call.query, { sales_channel_id: ids.channel, market_id: ids.market, price_list_id: ids.priceList, ...buyer });
  assert.equal("query" in client.commerce.catalog, false);
  assert.equal("findItems" in client.commerce.catalog, false);
  assert.equal("digital" in client.commerce, false);
});

test("Admin digital variants carry their private media ids, and a digital file is uploaded as private media under the app's id as multipart", async (context) => {
  const variant = {
    id: ids.variant, space_id: spaceId, product_id: ids.product, key: "file", sku: { type: "none" }, position: 0, barcode: { type: "none" }, document_item: { type: "none" },
    fulfillment: { type: "digital", media_ids: [mediaId] }, tax_category_id: ids.paymentOption,
    status: { type: "active" }, created_at: 1, updated_at: 1,
  };
  const media = {
    id: mediaId, space_id: spaceId, file_name: "guide.pdf",
    type: { type: "private_identity_pdf", identity_id: ids.member, original: { size_bytes: 9, sha256: "b".repeat(64) } },
    created_at: 3, updated_at: 3,
  };
  const responses = [variant, media];
  const calls = recordFetch(context, () => responses.shift());
  const admin = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const { space_id: _space, status: _status, created_at: _created, updated_at: _updated, ...create } = variant;
  assert.deepEqual(await admin.commerce.productVariant.create({ space_id: spaceId, ...create }), variant);
  const uploaded = await admin.media.create({ space_id: spaceId, id: mediaId, type: "private", file: new File(["protected"], "guide.pdf", { type: "application/pdf" }), alt: { type: "text", text: { en: "Guide" } } });
  assert.deepEqual(uploaded, media);
  assert.deepEqual(calls.map((call) => [call.path, call.method]), [
    [`/v1/spaces/${spaceId}/product-variants`, "POST"],
    [`/v1/spaces/${spaceId}/media/${mediaId}`, "PUT"],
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
  await assert.rejects(async () => admin.media.create({ space_id: spaceId, id: "media-1", type: "private", file: new File(["x"], "x.pdf") }), TypeError);
  await assert.rejects(async () => admin.media.create({ space_id: spaceId, type: "private", file: new File(["x"], "x.pdf") }), TypeError);
  assert.equal(calls.length, 2);
  for (const removed of ["digital", "digitalAsset"]) assert.equal(removed in admin.commerce, false, removed);
});

test("a digital variant's files are read through the variant, each opening a short-lived link, and the product is read by key", async (context) => {
  const file = { id: mediaId, file_name: "guide.txt", type: { type: "private_space_binary", mime_type: "text/plain", original: { size_bytes: 9, sha256: "a".repeat(64) } }, created_at: 1 };
  const link = { url: "https://files.example.test/guide", expires_at: 300_001 };
  const product = { id: ids.product, space_id: spaceId, key: "protected-guide", status: { type: "draft" }, created_at: 1, updated_at: 1 };
  const replies = [{ items: [file] }, link, product];
  const calls = recordFetch(context, () => replies.shift());
  const admin = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  assert.deepEqual(await admin.commerce.productVariant.findFiles({ space_id: spaceId, id: ids.variant }), { items: [file] });
  assert.deepEqual(await admin.commerce.productVariant.getFile({ space_id: spaceId, id: ids.variant, media_id: mediaId }), link);
  assert.deepEqual(await admin.commerce.product.getByKey({ space_id: spaceId, key: product.key }), product);
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.query]), [
    ["GET", `/v1/spaces/${spaceId}/product-variants/${ids.variant}/files`, {}],
    ["GET", `/v1/spaces/${spaceId}/product-variants/${ids.variant}/files/${mediaId}`, {}],
    ["GET", `/v1/spaces/${spaceId}/products/by-key/${product.key}`, {}],
  ]);
  await assert.rejects(async () => admin.commerce.productVariant.getFile({ space_id: spaceId, id: ids.variant, media_id: "guide" }), TypeError);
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
  const client = createArky({ ...fixedIdFactories, apiUrl: baseUrl, sessionStorage: visitorStorage() });
  const location = { space_id: spaceId, company_location_id: ids.companyLocation };
  const first = await client.commerce.library.findGrants({ space_id: spaceId, index: "digital_library_grants", company_location_id: ids.companyLocation, limit: 1 });
  assert.deepEqual(first, { items: [], cursor: "opaque-grant-position" });
  await client.commerce.library.findGrants({ space_id: spaceId, index: "digital_library_grants", company_location_id: ids.companyLocation, limit: 1, cursor: first.cursor });
  const product = await client.commerce.library.getProduct({ ...location, product_id: "product/encoded", limit: 10 });
  assert.equal(product.presentation, null);
  assert.equal(product.assets.cursor, "protected-file-position");
  const files = await client.commerce.library.findAssets({ ...location, product_id: "product/encoded", limit: 10, cursor: product.assets.cursor });
  assert.deepEqual(files, { items: [], cursor: "protected-file-position" });
  await client.commerce.library.download({ ...location, product_id: "product/encoded", media_id: "media/encoded", reference: "protected-reference" });
  assert.equal(calls.length, 5);
  assert.equal(calls[0].method, "POST");
  assert.equal(calls[0].path, `${clientBase}/digital-library-grants/query`);
  assert.deepEqual(calls[0].body, { index: "digital_library_grants", company_location_id: ids.companyLocation, limit: 1 });
  assert.equal(calls[1].method, "POST");
  assert.equal(calls[1].path, `${clientBase}/digital-library-grants/query`);
  assert.deepEqual(calls[1].body, { index: "digital_library_grants", company_location_id: ids.companyLocation, limit: 1, cursor: "opaque-grant-position" });
  for (const call of calls) {
    assert.equal(call.headers.get("authorization"), `Bearer ${visitorToken}`);
  }
  for (const call of calls.slice(2)) {
    assert.equal(call.method, "GET");
    assert.equal(call.query.company_location_id, ids.companyLocation);
    assert.equal("company_id" in call.query, false);
  }
  assert.equal(calls[2].path, `${clientBase}/digital-products/library/product%2Fencoded`);
  assert.equal(calls[2].query.product_id, undefined);
  assert.equal(calls[3].path, `${clientBase}/digital-products/library/product%2Fencoded/assets`);
  assert.equal(calls[3].query.limit, "10");
  assert.equal(calls[3].query.cursor, "protected-file-position");
  assert.equal(calls[4].path, `${clientBase}/digital-products/product%2Fencoded/assets/media%2Fencoded/download`);
  assert.equal(calls[4].query.reference, "protected-reference");
  for (const absent of ["order_id", "line_id", "product_id", "media_id"]) assert.equal(absent in calls[4].query, false, absent);
});

test("a company's library reads and downloads name the company alone", async (context) => {
  const calls = recordFetch(context, (call) => call.path.endsWith("/download")
    ? { url: "https://files.example.test/protected", expires_at: 10000, file_name: "guide.pdf", mime_type: "application/pdf" }
    : { items: [], cursor: null });
  const client = createArky({ ...fixedIdFactories, apiUrl: baseUrl, sessionStorage: visitorStorage() });
  const company = { space_id: spaceId, company_id: ids.company };
  await client.commerce.library.findGrants({ space_id: spaceId, index: "digital_library_grants", company_id: ids.company, limit: 5 });
  await client.commerce.library.findAssets({ ...company, product_id: ids.product, limit: 5 });
  await client.commerce.library.download({ ...company, product_id: ids.product, media_id: mediaId, reference: "r" });
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.query, call.body]), [
    ["POST", `${clientBase}/digital-library-grants/query`, {}, { index: "digital_library_grants", company_id: ids.company, limit: 5 }],
    ["GET", `${clientBase}/digital-products/library/${ids.product}/assets`, { company_id: ids.company, limit: "5" }, null],
    ["GET", `${clientBase}/digital-products/${ids.product}/assets/${mediaId}/download`, { company_id: ids.company, reference: "r" }, null],
  ]);
});

test("library downloads never go to the retired library path", async (context) => {
  const calls = recordFetch(context, () => ({ url: "https://files.example.test/protected", expires_at: 10000, file_name: "guide.pdf", mime_type: "application/pdf" }));
  const client = createArky({ ...fixedIdFactories, apiUrl: baseUrl, sessionStorage: visitorStorage() });
  await client.commerce.library.download({ space_id: spaceId, product_id: ids.product, media_id: mediaId, reference: "r" });
  assert.equal(calls[0].path, `${clientBase}/digital-products/${ids.product}/assets/${mediaId}/download`);
  assert.equal(calls[0].path.startsWith(`${clientBase}/library`), false);
  assert.deepEqual(calls[0].query, { reference: "r" });
});

test("buyers page their digital products through the scoped library without a staff grant search", async (context) => {
  const item = { product_id: ids.product, product_key: "guide" };
  const calls = recordFetch(context, (call) => call.query.cursor
    ? { items: [item], cursor: null }
    : { items: [], cursor: "next" });
  const store = initialize(clientIdentity, { ...fixedIdFactories, apiUrl: baseUrl, sessionStorage: visitorStorage() });
  const first = await store.commerce.library.findProducts({ limit: 20 });
  assert.deepEqual(first, { items: [], cursor: "next" });
  assert.deepEqual(await store.commerce.library.findProducts({ cursor: first.cursor, limit: 20 }), { items: [item], cursor: null });
  await store.commerce.library.findProducts({ company_id: ids.company });
  await store.commerce.library.findProducts({ company_location_id: ids.companyLocation });
  assert.deepEqual(calls.map((call) => call.query), [
    { limit: "20" },
    { limit: "20", cursor: "next" },
    { company_id: ids.company },
    { company_location_id: ids.companyLocation },
  ]);
  for (const call of calls) {
    assert.equal(call.method, "GET");
    assert.equal(call.path, `${clientBase}/digital-products/library`);
    assert.equal(call.headers.get("authorization"), `Bearer ${visitorToken}`);
  }
});
