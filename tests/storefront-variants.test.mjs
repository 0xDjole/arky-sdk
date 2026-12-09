import assert from "node:assert/strict";
import test from "node:test";
import { createClient } from "../dist/client.js";
import { apiUrl, fixedIdFactories, ids, storefrontIdentity, recordFetch } from "./helpers/arky-fixtures.mjs";

const clientBase = `/v1/client/tenants/${storefrontIdentity.tenantId}`;
const channelScope = { tenant_id: storefrontIdentity.tenantId, sales_channel_id: storefrontIdentity.salesChannelId, market_id: ids.market };

function clientApi() {
  return createClient({ ...fixedIdFactories, apiUrl });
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
  const client = clientApi();
  const selection = { ...channelScope, package_item_id: ids.packageItem, package_id: ids.package, company_location_id: ids.companyLocation, include_price: true, limit: 1 };
  const first = await client.commerce.packageItem.findPrices(selection);
  assert.deepEqual(first, { items: [], cursor: "next-page" });
  const next = await client.commerce.packageItem.findPrices({ ...selection, cursor: first.cursor });
  assert.equal(next.items[0].sellable.variant_id, "variant/one");
  const exact = await client.commerce.productVariant.get({ ...channelScope, product_id: "product/one", id: "variant/one", package_id: ids.package, company_location_id: ids.companyLocation, include_price: true });
  assert.equal(exact.price.unit_price.amount, 0);
  assert.equal(exact.package_item_id, ids.packageItem);
  assert.equal(calls[0].path, `${clientBase}/package-items/${ids.packageItem}/prices`);
  assert.equal(calls[1].query.cursor, "next-page");
  assert.equal(calls[2].path, `${clientBase}/products/product%2Fone/variants/variant%2Fone`);
  for (const call of calls) {
    assert.equal(call.query.sales_channel_id, ids.channel);
    assert.equal(call.query.market_id, ids.market);
    assert.equal(call.query.package_id, ids.package);
    assert.equal("company_id" in call.query, false);
    assert.equal(call.query.company_location_id, ids.companyLocation);
    assert.equal(call.query.include_price, "true");
    assert.equal("tenant_id" in call.query, false);
    assert.equal(call.headers.get("x-arky-tenant-id"), null);
    assert.equal(call.headers.get("x-arky-sales-channel-id"), null);
  }
  assert.equal("find" in client.commerce.productVariant, false);
});

test("every client browse read sends the one named package, and only priced reads name include_price", async (context) => {
  let sink = [];
  const calls = sink;
  recordFetch(context, (call) => {
    sink.push(call.url);
    const page = call.path.endsWith("/package-items") || call.path.endsWith("/prices") || call.path.endsWith("/availability");
    return page ? { items: [], cursor: null } : { id: "exact", package_item_id: ids.packageItem, price: null };
  });
  const client = clientApi();
  const scope = { ...channelScope, package_id: ids.package, company_id: "company" };
  await client.commerce.packageItem.find({ ...scope, selection: { sort: "package_order" }, limit: 10 });
  await client.commerce.product.get({ id: "product", ...scope, include_price: true });
  await client.commerce.packageItem.findPrices({ package_item_id: "item", ...scope, include_price: true, limit: 10 });
  await client.commerce.productVariant.get({ product_id: "product", id: "variant", ...scope });
  await client.commerce.bookingService.get({ id: "service", ...scope, include_price: true });
  await client.commerce.bookingService.getAvailability({ booking_service_id: "service", from: 1, to: 2, limit: 5, ...scope });
  await client.commerce.bookingOffering.get({ id: "offering", ...scope, include_price: true });
  await client.commerce.bookingResource.get({ id: "resource", offering_id: "offering", ...scope });
  await client.commerce.package.get({ id: "monthly", ...scope });
  await client.commerce.packageOffering.get({ id: "family", ...scope });
  await client.commerce.packageItem.getByParent({ item: { type: "booking_service", booking_service_id: "service" }, ...scope });
  assert.deepEqual(calls.map((call) => call.pathname), [
    `${clientBase}/package-items`,
    `${clientBase}/products/product`,
    `${clientBase}/package-items/item/prices`,
    `${clientBase}/products/product/variants/variant`,
    `${clientBase}/booking-services/service`,
    `${clientBase}/booking-services/availability`,
    `${clientBase}/booking-offerings/offering`,
    `${clientBase}/booking-resources/resource`,
    `${clientBase}/packages/monthly`,
    `${clientBase}/package-offerings/family`,
    `${clientBase}/package-items/by-parent`,
  ]);
  for (const call of calls) {
    assert.equal(call.searchParams.get("sales_channel_id"), ids.channel, call.pathname);
    assert.equal(call.searchParams.get("market_id"), ids.market, call.pathname);
    assert.equal(call.searchParams.get("package_id"), ids.package, call.pathname);
    assert.equal(call.searchParams.get("company_id"), "company", call.pathname);
    assert.equal(call.searchParams.has("company_location_id"), false, call.pathname);
  }
  assert.deepEqual(calls.map((call) => call.searchParams.get("include_price")), [null, null, "true", null, null, null, "true", null, null, null, null]);
  assert.deepEqual(JSON.parse(calls[0].searchParams.get("selection")), { sort: "package_order" });
  const unscoped = [];
  sink = unscoped;
  await client.commerce.product.get({ ...channelScope, id: "product", package_id: ids.package, include_price: true });
  await client.commerce.bookingService.get({ ...channelScope, slug: "service", package_id: ids.package });
  assert.equal(unscoped.length, 2);
  assert.ok(unscoped.every((call) => call.searchParams.get("package_id") === ids.package));
  assert.throws(() => client.commerce.product.get(channelScope), /needs its id or its slug/);
  assert.throws(() => client.commerce.bookingService.get({ ...channelScope, key: "service" }), /needs its id or its slug/);
});

test("a client reads the products of several ids in one request under its package, and a page names no cursor", async (context) => {
  const product = { id: ids.product, key: "classic", package_item_id: ids.packageItem };
  const calls = recordFetch(context, () => ({ items: [product], cursor: null }));
  const client = clientApi();
  assert.deepEqual(await client.commerce.product.findByIds({ ...channelScope, ids: [ids.product, ids.otherPackage], package_id: ids.package, company_id: ids.company }), { items: [product], cursor: null });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].path, `${clientBase}/products`);
  assert.deepEqual(JSON.parse(calls[0].query.ids), [ids.product, ids.otherPackage]);
  assert.equal(calls[0].query.sales_channel_id, ids.channel);
  assert.equal(calls[0].query.market_id, ids.market);
  assert.equal(calls[0].query.package_id, ids.package);
  assert.equal(calls[0].query.company_id, ids.company);
  assert.equal("tenant_id" in calls[0].query, false);
  assert.equal("find" in client.commerce.product, false);
});
