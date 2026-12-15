import assert from "node:assert/strict";
import test from "node:test";
import { createClient, initialize } from "../dist/client.js";
import { apiUrl, fixedIdFactories, idFactories, ids, storefrontIdentity, recordFetch } from "./helpers/arky-fixtures.mjs";

const clientBase = `/v1/client/tenants/${storefrontIdentity.tenantId}`;
const channelScope = { tenant_id: storefrontIdentity.tenantId, sales_channel_id: storefrontIdentity.salesChannelId, market_id: ids.market };

function clientApi() {
  return createClient({ ...fixedIdFactories, apiUrl });
}

test("a product variant read keeps the buyer context, encoded ids, and StorefrontPriceDto", async (context) => {
  const choice = {
    tier: "default",
    price_id: ids.price,
    tax_mode: "inclusive",
    unit_price: { amount: 0, currency: "usd" },
    compare_at: null,
    priced_at: 1,
  };
  const calls = recordFetch(context, () => ({ id: "variant/one", price: choice }));
  const client = clientApi();
  const exact = await client.commerce.productVariant.get({ ...channelScope, product_id: "product/one", id: "variant/one", tier: "default", company_location_id: ids.companyLocation, include_price: true });
  assert.equal(exact.price.unit_price.amount, 0);
  assert.equal(exact.price.price_id, ids.price);
  assert.equal(calls[0].path, `${clientBase}/products/product%2Fone/variants/variant%2Fone`);
  assert.equal(calls[0].query.sales_channel_id, ids.channel);
  assert.equal(calls[0].query.market_id, ids.market);
  assert.equal(calls[0].query.tier, "default");
  assert.equal("company_id" in calls[0].query, false);
  assert.equal(calls[0].query.company_location_id, ids.companyLocation);
  assert.equal(calls[0].query.include_price, "true");
  assert.equal("tenant_id" in calls[0].query, false);
  assert.equal(calls[0].headers.get("x-arky-tenant-id"), null);
  assert.equal(calls[0].headers.get("x-arky-sales-channel-id"), null);
});

test("every client browse read sends the named tier, and only priced reads name include_price", async (context) => {
  let sink = [];
  const calls = sink;
  recordFetch(context, (call) => {
    sink.push(call.url);
    const page = call.path.endsWith("/catalog-items") || call.path.endsWith("/availability") || call.path.endsWith("/access-offerings");
    return page ? { items: [], cursor: null } : { id: "exact", price: null };
  });
  const client = clientApi();
  const scope = { ...channelScope, tier: "default", company_id: "company" };
  const selection = { types: ["product"], records: [], fields: [] };
  await client.commerce.catalog.findItems({ ...scope, selection, limit: 10 });
  await client.commerce.product.get({ id: "product", ...scope, include_price: true });
  await client.commerce.productVariant.get({ product_id: "product", id: "variant", ...scope });
  await client.commerce.bookingService.get({ id: "service", ...scope, include_price: true });
  await client.commerce.bookingService.getAvailability({ booking_service_id: "service", from: 1, to: 2, limit: 5, ...scope });
  await client.commerce.bookingOffering.get({ id: "offering", ...scope, include_price: true });
  await client.commerce.bookingResource.get({ id: "resource", offering_id: "offering", ...scope });
  await client.commerce.accessOffering.get({ id: "monthly", ...scope });
  assert.deepEqual(calls.map((call) => call.pathname), [
    `${clientBase}/catalog-items`,
    `${clientBase}/products/product`,
    `${clientBase}/products/product/variants/variant`,
    `${clientBase}/booking-services/service`,
    `${clientBase}/booking-services/availability`,
    `${clientBase}/booking-offerings/offering`,
    `${clientBase}/booking-resources/resource`,
    `${clientBase}/access-offerings/monthly`,
  ]);
  for (const call of calls) {
    assert.equal(call.searchParams.get("sales_channel_id"), ids.channel, call.pathname);
    assert.equal(call.searchParams.get("market_id"), ids.market, call.pathname);
    if (!call.pathname.endsWith("/access-offerings/monthly")) {
      assert.equal(call.searchParams.get("tier"), "default", call.pathname);
      assert.equal(call.searchParams.get("company_id"), "company", call.pathname);
    }
    assert.equal(call.searchParams.has("company_location_id"), false, call.pathname);
  }
  assert.deepEqual(calls.map((call) => call.searchParams.get("include_price")), [null, null, null, null, null, "true", null, null]);
  assert.deepEqual(JSON.parse(calls[0].searchParams.get("selection")), selection);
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
  assert.deepEqual(await client.commerce.product.findByIds({ ...channelScope, ids: [ids.product, ids.otherProduct], tier: "default", company_id: ids.company }), { items: [product], cursor: null });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].path, `${clientBase}/products`);
  assert.deepEqual(JSON.parse(calls[0].query.ids), [ids.product, ids.otherProduct]);
  assert.equal(calls[0].query.sales_channel_id, ids.channel);
  assert.equal(calls[0].query.market_id, ids.market);
  assert.equal(calls[0].query.tier, "default");
  assert.equal(calls[0].query.company_id, ids.company);
  assert.equal("tenant_id" in calls[0].query, false);
  assert.equal("find" in client.commerce.product, false);
});

test("symmetric storefront productVariant, bookingService, and bookingOffering discovery routes forward scope and paging cleanly", async (context) => {
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith(`/product-variants/${ids.variant}`)) return { id: ids.variant, price: null };
    return { items: [], cursor: "next-cursor" };
  });
  const client = clientApi();
  const scope = { ...channelScope, tier: "default", language: "en", company_location_id: ids.companyLocation, include_price: true };

  await client.commerce.productVariant.find({ ...scope, product_id: "product/one", limit: 15, cursor: "c1" });
  await client.commerce.productVariant.findByIds({ ...scope, ids: [ids.variant] });
  await client.commerce.productVariant.getById({ ...scope, id: ids.variant });
  await client.commerce.bookingService.findByIds({ ...scope, ids: [ids.product] });
  await client.commerce.bookingOffering.find({ ...scope, booking_service_id: "service/one", limit: 10, cursor: "c2" });

  assert.deepEqual(
    calls.map((call) => [call.method, call.path, call.query]),
    [
      [
        "GET",
        `${clientBase}/products/product%2Fone/variants`,
        {
          sales_channel_id: ids.channel,
          market_id: ids.market,
          tier: "default",
          language: "en",
          company_location_id: ids.companyLocation,
          include_price: "true",
          limit: "15",
          cursor: "c1",
        },
      ],
      [
        "GET",
        `${clientBase}/product-variants`,
        {
          ids: JSON.stringify([ids.variant]),
          sales_channel_id: ids.channel,
          market_id: ids.market,
          tier: "default",
          language: "en",
          company_location_id: ids.companyLocation,
          include_price: "true",
        },
      ],
      [
        "GET",
        `${clientBase}/product-variants/${ids.variant}`,
        {
          sales_channel_id: ids.channel,
          market_id: ids.market,
          tier: "default",
          language: "en",
          company_location_id: ids.companyLocation,
          include_price: "true",
        },
      ],
      [
        "GET",
        `${clientBase}/booking-services`,
        {
          ids: JSON.stringify([ids.product]),
          sales_channel_id: ids.channel,
          market_id: ids.market,
          tier: "default",
          language: "en",
          company_location_id: ids.companyLocation,
          include_price: "true",
        },
      ],
      [
        "GET",
        `${clientBase}/booking-services/service%2Fone/offerings`,
        {
          sales_channel_id: ids.channel,
          market_id: ids.market,
          tier: "default",
          language: "en",
          company_location_id: ids.companyLocation,
          include_price: "true",
          limit: "10",
          cursor: "c2",
        },
      ],
    ],
  );

  const store = initialize(storefrontIdentity, { ...idFactories, apiUrl, locale: "en", market: "bih" });
  await store.commerce.productVariant.find({ product_id: ids.product, include_price: true, limit: 5 });
  await store.commerce.productVariant.findByIds({ ids: [ids.variant] });
  await store.commerce.productVariant.getById({ id: ids.variant });
  await store.commerce.bookingService.findByIds({ ids: [ids.product] });
  await store.commerce.bookingOffering.find({ booking_service_id: ids.product, limit: 5 });

  assert.equal(calls.some((call) => call.path === `${clientBase}/products/${ids.product}/variants`), true);
  assert.equal(calls.some((call) => call.path === `${clientBase}/booking-services/${ids.product}/offerings`), true);
});
