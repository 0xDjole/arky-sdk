import assert from "node:assert/strict";
import test from "node:test";
import { createStorefront } from "../dist/storefront.js";
import { formatPrice, getPriceAmount, formatMinor } from "../dist/utils.js";
import { fixedIdFactories } from "./helpers/arky-fixtures.mjs";

const storefrontIdentity = { tenantId: "5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19", salesChannelId: "e5a8c2d7-3b91-4f06-9d4e-1c7b6a0f3e28" };
const companyId = "8f9a5793-561f-4655-8f6b-42f5d6ded326";
const locationId = "5d7f1c39-8a24-4e60-b9d3-2e6c0a8f4b17";
const packageId = "e4c8a2f6-1b73-4d95-a0e7-5f2c9b6d3a18";
const packageItemId = "5a8d2f61-3b7e-4c09-9f14-6d2b8e0a4c73";
const selectedPrice = {
  price_id: "2c9e4a7b-5d31-4f86-a0b2-7e3c9d1f5a64",
  tax_mode: "inclusive",
  unit_price: { currency: "bam", amount: 2500 },
  compare_at: 3000,
  priced_at: 1788862721000,
};

function storefront() {
  return createStorefront(storefrontIdentity, { visitorIdentity: { identity_id: "6c1f4e2a-9b37-4d85-a0c6-2e7b9d1f3a58", session_id: "8f2b6d41-3c95-4e07-b1a8-7d4c0e9f2b63" }, ...fixedIdFactories,
    apiUrl: "https://api.example.test",
    locale: "bs",
    market: "bih",
  });
}

function recordCalls(context, answer) {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ url: new URL(url), headers: new Headers(init.headers), method: init.method });
    return new Response(JSON.stringify(answer), { status: 200, headers: { "content-type": "application/json" } });
  });
  return calls;
}

function assertStorefrontHeaders(calls) {
  for (const call of calls) {
    assert.equal(call.headers.get("x-arky-tenant-id"), storefrontIdentity.tenantId);
    assert.equal(call.headers.get("x-arky-sales-channel-id"), storefrontIdentity.salesChannelId);
    assert.equal(call.headers.get("x-arky-market"), "bih");
    assert.equal(call.headers.has("x-arky-sales-channel"), false);
    assert.equal(call.headers.get("x-arky-locale"), "bs");
    assert.equal(call.headers.get("authorization"), null);
    assert.equal(call.url.searchParams.has("tenant_id"), false);
  }
}

for (const [owner, route] of [["product", "products"], ["bookingService", "booking-services"]]) {
  test(`${owner} detail forwards the package and buyer context, answers its item and never asks for a price`, async (context) => {
    const record = { id: "sellable", package_item_id: packageItemId };
    const calls = recordCalls(context, record);
    const api = storefront().eshop[owner];
    const identifier = "package/item?literal";
    assert.deepEqual(await api.get({ id: identifier, package_id: packageId, company_id: companyId, include_price: true }), record);
    await api.get({ slug: "the-slug", package_id: packageId, company_location_id: locationId });
    assert.deepEqual(calls.map((call) => [call.url.pathname, Object.fromEntries(call.url.searchParams)]), [
      [`/v1/storefront/${route}/package%2Fitem%3Fliteral`, { package_id: packageId, company_id: companyId }],
      [`/v1/storefront/${route}/the-slug`, { package_id: packageId, company_location_id: locationId }],
    ]);
    assert.equal("find" in api, false);
    assertStorefrontHeaders(calls);
  });

  test(`${owner} reads a key only through the by-key route, with the same package context`, async (context) => {
    const record = { id: "sellable", package_item_id: packageItemId };
    const calls = recordCalls(context, record);
    const api = storefront().eshop[owner];
    assert.deepEqual(await api.getByKey({ key: "classic-x1", package_id: packageId, company_location_id: locationId }), record);
    await api.getByKey({ key: "with/slash", package_id: packageId });
    await api.get({ slug: "classic-x1", package_id: packageId });
    assert.deepEqual(calls.map((call) => [call.url.pathname, Object.fromEntries(call.url.searchParams)]), [
      [`/v1/storefront/${route}/by-key/classic-x1`, { package_id: packageId, company_location_id: locationId }],
      [`/v1/storefront/${route}/by-key/with%2Fslash`, { package_id: packageId }],
      [`/v1/storefront/${route}/classic-x1`, { package_id: packageId }],
    ]);
    assertStorefrontHeaders(calls);
  });
}

test("a variant and a booking offering keep their server-selected price when the caller asks for it", async (context) => {
  const record = { id: "sellable", package_item_id: packageItemId, price: selectedPrice };
  const calls = recordCalls(context, record);
  const client = storefront();
  assert.deepEqual(
    await client.eshop.productVariant.get({ product_id: "product/1", id: "variant/1", package_id: packageId, company_location_id: locationId, include_price: true }),
    record,
  );
  assert.deepEqual(await client.eshop.bookingOffering.get({ id: "offering/1", package_id: packageId, include_price: false }), record);
  await client.eshop.bookingOffering.get({ id: "offering/2", package_id: packageId, company_id: companyId });
  assert.deepEqual(calls.map((call) => [call.url.pathname, Object.fromEntries(call.url.searchParams)]), [
    ["/v1/storefront/products/product%2F1/variants/variant%2F1", { package_id: packageId, company_location_id: locationId, include_price: "true" }],
    ["/v1/storefront/booking-offerings/offering%2F1", { package_id: packageId, include_price: "false" }],
    ["/v1/storefront/booking-offerings/offering%2F2", { package_id: packageId, company_id: companyId }],
  ]);
  assertStorefrontHeaders(calls);
});

test("the storefront tenant exposes the by-key reads next to get", async () => {
  const { initialize } = await import("../dist/storefront.js");
  const store = initialize(storefrontIdentity, { visitorIdentity: { identity_id: "6c1f4e2a-9b37-4d85-a0c6-2e7b9d1f3a58", session_id: "8f2b6d41-3c95-4e07-b1a8-7d4c0e9f2b63" }, ...fixedIdFactories, apiUrl: "https://api.example.test", locale: "bs" });
  assert.equal(typeof store.eshop.product.getByKey, "function");
  assert.equal(typeof store.eshop.bookingService.getByKey, "function");
  assert.equal(typeof store.category.getByKey, "function");
  assert.equal(typeof store.eshop.packageItem.findPrices, "function");
});

test("the storefront has no separate digital product package", () => {
  const client = storefront();
  assert.equal("digital" in client.eshop, false);
  assert.equal("digitalProduct" in client.eshop, false);
});

test("price formatting consumes one resolved amount in the explicit locale without selecting another tier, list or buyer", () => {
  assert.equal(getPriceAmount(selectedPrice), 2500);
  assert.equal(formatPrice(selectedPrice, "bs"), formatMinor(2500, "bam", "bs"));
  assert.equal(formatPrice(selectedPrice, "en-US"), formatMinor(2500, "bam", "en-US"));
  const zero = { ...selectedPrice, unit_price: { currency: "jpy", amount: 0 } };
  assert.equal(getPriceAmount(zero), 0);
  assert.equal(formatPrice(zero, "ja"), formatMinor(0, "jpy", "ja"));
  for (const missing of [null, undefined]) {
    assert.equal(getPriceAmount(missing), null);
    assert.equal(formatPrice(missing, "en"), "");
  }
  for (const amount of [-1, 1.2, Number.NaN, Number.MAX_SAFE_INTEGER + 1]) {
    const invalid = { ...selectedPrice, unit_price: { currency: "bam", amount } };
    assert.equal(getPriceAmount(invalid), null);
    assert.equal(formatPrice(invalid, "en"), "");
  }
});
