import assert from "node:assert/strict";
import test from "node:test";
import { createClient } from "../dist/client.js";
import { apiUrl, fixedIdFactories, ids, storefrontIdentity, recordFetch } from "./helpers/arky-fixtures.mjs";

const clientBase = `/v1/client/tenants/${storefrontIdentity.tenantId}`;
const channelScope = { tenant_id: storefrontIdentity.tenantId, sales_channel_id: storefrontIdentity.salesChannelId, market_id: ids.market };

function clientApi() {
  return createClient({ ...fixedIdFactories, apiUrl });
}

test("a product's prices page through catalog and an exact variant read keep the buyer context and encoded ids", async (context) => {
  const choice = {
    id: ids.price,
    tenant_id: ids.tenant,
    sales_channel_id: ids.channel,
    market_id: ids.market,
    tier: "default",
    target: { type: "product_variant", product_id: "product/one", variant_id: "variant/one" },
    tax_mode: "inclusive",
    unit_price: { amount: 0, currency: "usd" },
    comparison: { type: "none" },
    schedule: [],
    status: { type: "active" },
    created_at: 1,
    updated_at: 1,
  };
  const responses = [
    { items: [], cursor: "next-page" },
    { items: [choice], cursor: null },
    { id: "variant/one", price: choice },
  ];
  const calls = recordFetch(context, () => responses.shift());
  const client = clientApi();
  const selection = { ...channelScope, target_type: "product_variant", product_id: "product/one", tier: "default", company_location_id: ids.companyLocation, include_price: true, limit: 1 };
  const first = await client.commerce.catalog.findPrices(selection);
  assert.deepEqual(first, { items: [], cursor: "next-page" });
  const next = await client.commerce.catalog.findPrices({ ...selection, cursor: first.cursor });
  assert.equal(next.items[0].target.variant_id, "variant/one");
  const exact = await client.commerce.productVariant.get({ ...channelScope, product_id: "product/one", id: "variant/one", tier: "default", company_location_id: ids.companyLocation, include_price: true });
  assert.equal(exact.price.unit_price.amount, 0);
  assert.equal(calls[0].path, `${clientBase}/prices`);
  assert.equal(calls[1].query.cursor, "next-page");
  assert.equal(calls[2].path, `${clientBase}/products/product%2Fone/variants/variant%2Fone`);
  for (const call of calls) {
    assert.equal(call.query.sales_channel_id, ids.channel);
    assert.equal(call.query.market_id, ids.market);
    assert.equal(call.query.tier, "default");
    assert.equal("company_id" in call.query, false);
    assert.equal(call.query.company_location_id, ids.companyLocation);
    assert.equal(call.query.include_price, "true");
    assert.equal("tenant_id" in call.query, false);
    assert.equal(call.headers.get("x-arky-tenant-id"), null);
    assert.equal(call.headers.get("x-arky-sales-channel-id"), null);
  }
  assert.equal("find" in client.commerce.productVariant, false);
});

test("every client browse read sends the named tier, and only priced reads name include_price", async (context) => {
  let sink = [];
  const calls = sink;
  recordFetch(context, (call) => {
    sink.push(call.url);
    const page = call.path.endsWith("/catalog-items") || call.path.endsWith("/prices") || call.path.endsWith("/availability") || call.path.endsWith("/role-groups");
    return page ? { items: [], cursor: null } : { id: "exact", price: null };
  });
  const client = clientApi();
  const scope = { ...channelScope, tier: "default", company_id: "company" };
  await client.commerce.catalog.findItems({ ...scope, selection: "products", limit: 10 });
  await client.commerce.product.get({ id: "product", ...scope, include_price: true });
  await client.commerce.catalog.findPrices({ target_type: "product_variant", product_id: "product", ...scope, include_price: true, limit: 10 });
  await client.commerce.productVariant.get({ product_id: "product", id: "variant", ...scope });
  await client.commerce.bookingService.get({ id: "service", ...scope, include_price: true });
  await client.commerce.bookingService.getAvailability({ booking_service_id: "service", from: 1, to: 2, limit: 5, ...scope });
  await client.commerce.bookingOffering.get({ id: "offering", ...scope, include_price: true });
  await client.commerce.bookingResource.get({ id: "resource", offering_id: "offering", ...scope });
  await client.commerce.roleGroup.get({ id: "monthly", ...scope });
  await client.commerce.catalog.getItemByParent({ item: { type: "booking_service", booking_service_id: "service" }, ...scope });
  assert.deepEqual(calls.map((call) => call.pathname), [
    `${clientBase}/catalog-items`,
    `${clientBase}/products/product`,
    `${clientBase}/prices`,
    `${clientBase}/products/product/variants/variant`,
    `${clientBase}/booking-services/service`,
    `${clientBase}/booking-services/availability`,
    `${clientBase}/booking-offerings/offering`,
    `${clientBase}/booking-resources/resource`,
    `${clientBase}/role-groups/monthly`,
    `${clientBase}/catalog-items/by-parent`,
  ]);
  for (const call of calls) {
    assert.equal(call.searchParams.get("sales_channel_id"), ids.channel, call.pathname);
    assert.equal(call.searchParams.get("market_id"), ids.market, call.pathname);
    if (!call.pathname.endsWith("/role-groups/monthly")) {
      assert.equal(call.searchParams.get("tier"), "default", call.pathname);
      assert.equal(call.searchParams.get("company_id"), "company", call.pathname);
    }
    assert.equal(call.searchParams.has("company_location_id"), false, call.pathname);
  }
  assert.deepEqual(calls.map((call) => call.searchParams.get("include_price")), [null, null, "true", null, null, null, "true", null, null, null]);
  assert.equal(calls[0].searchParams.get("selection"), "products");
  const unscoped = [];
  sink = unscoped;
  await client.commerce.product.get({ ...channelScope, id: "product", tier: "wholesale", include_price: true });
  await client.commerce.bookingService.get({ ...channelScope, slug: "service", tier: "wholesale" });
  assert.equal(unscoped.length, 2);
  assert.ok(unscoped.every((call) => call.searchParams.get("tier") === "wholesale"));
  assert.throws(() => client.commerce.product.get(channelScope), /needs its id or its slug/);
  assert.throws(() => client.commerce.bookingService.get({ ...channelScope, key: "service" }), /needs its id or its slug/);
});

test("a client reads the products of several ids in one request, and a page names no cursor", async (context) => {
  const product = { id: ids.product, key: "classic" };
  const calls = recordFetch(context, () => ({ items: [product], cursor: null }));
  const client = clientApi();
  assert.deepEqual(await client.commerce.product.findByIds({ ...channelScope, ids: [ids.product, ids.otherPackage], tier: "default", company_id: ids.company }), { items: [product], cursor: null });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].path, `${clientBase}/products`);
  assert.deepEqual(JSON.parse(calls[0].query.ids), [ids.product, ids.otherPackage]);
  assert.equal(calls[0].query.sales_channel_id, ids.channel);
  assert.equal(calls[0].query.market_id, ids.market);
  assert.equal(calls[0].query.tier, "default");
  assert.equal(calls[0].query.company_id, ids.company);
  assert.equal("tenant_id" in calls[0].query, false);
  assert.equal("find" in client.commerce.product, false);
});
