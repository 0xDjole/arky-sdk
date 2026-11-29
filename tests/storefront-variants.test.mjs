import assert from "node:assert/strict";
import test from "node:test";
import { createStorefront } from "../dist/storefront.js";
import { apiUrl, fixedIdFactories, ids, storefrontIdentity, recordFetch } from "./helpers/arky-fixtures.mjs";

function storefront() {
  return createStorefront(storefrontIdentity, { visitorIdentity: { identity_id: "6c1f4e2a-9b37-4d85-a0c6-2e7b9d1f3a58", session_id: "8f2b6d41-3c95-4e07-b1a8-7d4c0e9f2b63" }, ...fixedIdFactories, apiUrl });
}

test("a product's prices page through its item and an exact variant read keeps the buyer context and encoded ids", async (context) => {
  const choice = {
    price_id: ids.price,
    sellable: { type: "product_variant", variant_id: "variant/one" },
    content: { sku: "S-1", blocks: [], basis: { type: "product_unit" }, placement: { type: "none" } },
    price: null,
  };
  const responses = [
    { items: [], cursor: "next-page" },
    { items: [choice], cursor: null },
    { id: "variant/one", package_item_id: ids.packageItem, price: { price_id: ids.price, unit_price: { amount: 0, currency: "usd" } } },
  ];
  const calls = recordFetch(context, () => responses.shift());
  const client = storefront();
  const selection = { package_item_id: ids.packageItem, package_id: ids.package, company_location_id: ids.companyLocation, include_price: true, limit: 1 };
  const first = await client.eshop.packageItem.findPrices(selection);
  assert.deepEqual(first, { items: [], cursor: "next-page" });
  const next = await client.eshop.packageItem.findPrices({ ...selection, cursor: first.cursor });
  assert.equal(next.items[0].sellable.variant_id, "variant/one");
  const exact = await client.eshop.productVariant.get({ product_id: "product/one", id: "variant/one", package_id: ids.package, company_location_id: ids.companyLocation, include_price: true });
  assert.equal(exact.price.unit_price.amount, 0);
  assert.equal(exact.package_item_id, ids.packageItem);
  assert.equal(calls[0].path, `/v1/storefront/package-items/${ids.packageItem}/prices`);
  assert.equal(calls[1].query.cursor, "next-page");
  assert.equal(calls[2].path, "/v1/storefront/products/product%2Fone/variants/variant%2Fone");
  for (const call of calls) {
    assert.equal(call.query.package_id, ids.package);
    assert.equal("company_id" in call.query, false);
    assert.equal(call.query.company_location_id, ids.companyLocation);
    assert.equal(call.query.include_price, "true");
    assert.equal("tenant_id" in call.query, false);
    assert.equal(call.headers.get("x-arky-tenant-id"), storefrontIdentity.tenantId);
    assert.equal(call.headers.get("x-arky-sales-channel-id"), storefrontIdentity.salesChannelId);
  }
  assert.equal("find" in client.eshop.productVariant, false);
});

test("every storefront browse read sends the one named package, and only priced reads name include_price", async (context) => {
  let sink = [];
  const calls = sink;
  recordFetch(context, (call) => {
    sink.push(call.url);
    const page = call.path.endsWith("/package-items") || call.path.endsWith("/prices") || call.path.endsWith("/availability");
    return page ? { items: [], cursor: null } : { id: "exact", package_item_id: ids.packageItem, price: null };
  });
  const client = storefront();
  const scope = { package_id: ids.package, company_id: "company" };
  await client.eshop.packageItem.find({ ...scope, selection: { sort: "package_order" }, limit: 10 });
  await client.eshop.product.get({ id: "product", ...scope, include_price: true });
  await client.eshop.packageItem.findPrices({ package_item_id: "item", ...scope, include_price: true, limit: 10 });
  await client.eshop.productVariant.get({ product_id: "product", id: "variant", ...scope });
  await client.eshop.bookingService.get({ id: "service", ...scope, include_price: true });
  await client.eshop.bookingService.getAvailability({ booking_service_id: "service", from: 1, to: 2, limit: 5, ...scope });
  await client.eshop.bookingOffering.get({ id: "offering", ...scope, include_price: true });
  await client.eshop.bookingResource.get({ id: "resource", offering_id: "offering", ...scope });
  await client.eshop.package.get({ id: "monthly", ...scope });
  await client.eshop.packageOffering.get({ id: "family", ...scope });
  await client.eshop.packageItem.getByParent({ item: { type: "booking_service", booking_service_id: "service" }, ...scope });
  assert.deepEqual(calls.map((call) => call.pathname), [
    "/v1/storefront/package-items",
    "/v1/storefront/products/product",
    "/v1/storefront/package-items/item/prices",
    "/v1/storefront/products/product/variants/variant",
    "/v1/storefront/booking-services/service",
    "/v1/storefront/booking-services/availability",
    "/v1/storefront/booking-offerings/offering",
    "/v1/storefront/booking-resources/resource",
    "/v1/storefront/packages/monthly",
    "/v1/storefront/package-offerings/family",
    "/v1/storefront/package-items/by-parent",
  ]);
  for (const call of calls) {
    assert.equal(call.searchParams.get("package_id"), ids.package, call.pathname);
    assert.equal(call.searchParams.get("company_id"), "company", call.pathname);
    assert.equal(call.searchParams.has("company_location_id"), false, call.pathname);
  }
  assert.deepEqual(calls.map((call) => call.searchParams.get("include_price")), [null, null, "true", null, null, null, "true", null, null, null, null]);
  assert.deepEqual(JSON.parse(calls[0].searchParams.get("selection")), { sort: "package_order" });
  const unscoped = [];
  sink = unscoped;
  await client.eshop.product.get({ id: "product", package_id: ids.package, include_price: true });
  await client.eshop.bookingService.get({ slug: "service", package_id: ids.package });
  assert.equal(unscoped.length, 2);
  assert.ok(unscoped.every((call) => call.searchParams.get("package_id") === ids.package));
  assert.throws(() => client.eshop.product.get({}), /needs its id or its slug/);
  assert.throws(() => client.eshop.bookingService.get({ key: "service" }), /needs its id or its slug/);
});

test("a storefront reads the products of several ids in one request under its package, and a page names no cursor", async (context) => {
  const product = { id: ids.product, key: "classic", package_item_id: ids.packageItem };
  const calls = recordFetch(context, () => ({ items: [product], cursor: null }));
  const client = storefront();
  assert.deepEqual(await client.eshop.product.findByIds({ ids: [ids.product, ids.otherPackage], package_id: ids.package, company_id: ids.company }), { items: [product], cursor: null });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].path, "/v1/storefront/products");
  assert.deepEqual(JSON.parse(calls[0].query.ids), [ids.product, ids.otherPackage]);
  assert.equal(calls[0].query.package_id, ids.package);
  assert.equal(calls[0].query.company_id, ids.company);
  assert.equal("tenant_id" in calls[0].query, false);
  assert.equal("find" in client.eshop.product, false);
});
