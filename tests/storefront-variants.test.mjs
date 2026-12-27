import assert from "node:assert/strict";
import test from "node:test";
import { createArky, initialize } from "../dist/index.js";
import { apiUrl, fixedIdFactories, idFactories, ids, storefrontIdentity, recordFetch } from "./helpers/arky-fixtures.mjs";

const clientBase = `/v1/spaces/${storefrontIdentity.spaceId}`;
const channelScope = { space_id: storefrontIdentity.spaceId, sales_channel_id: storefrontIdentity.salesChannelId, market_id: ids.market };

function clientApi() {
  return createArky({ ...fixedIdFactories, apiUrl });
}

test("a product variant read keeps the buyer context, encoded ids, and the price it answers", async (context) => {
  const choice = {
    level: { type: "buy", mode: { type: "instant" } },
    price_list_id: ids.priceList,
    price_id: ids.price,
    tax_mode: "inclusive",
    unit_price: { amount: 0, currency: "usd" },
    compare_at: null,
    priced_at: 1,
  };
  const calls = recordFetch(context, () => ({ id: "variant/one", price: choice }));
  const client = clientApi();
  const exact = await client.commerce.catalog.getProductVariant({ ...channelScope, product_id: "product/one", id: "variant/one", price_list_id: ids.priceList, company_location_id: ids.companyLocation, include_price: true });
  assert.equal(exact.price.unit_price.amount, 0);
  assert.equal(exact.price.price_id, ids.price);
  assert.equal(calls[0].path, `${clientBase}/catalog-items/products/product%2Fone/variants/variant%2Fone`);
  assert.equal(calls[0].query.sales_channel_id, ids.channel);
  assert.equal(calls[0].query.market_id, ids.market);
  assert.equal(calls[0].query.price_list_id, ids.priceList);
  assert.equal("company_id" in calls[0].query, false);
  assert.equal(calls[0].query.company_location_id, ids.companyLocation);
  assert.equal(calls[0].query.include_price, "true");
  assert.equal("space_id" in calls[0].query, false);
  assert.equal(calls[0].headers.get("x-arky-space-id"), null);
  assert.equal(calls[0].headers.get("x-arky-sales-channel-id"), null);
});

test("every client browse read sends the named price_list_id, only priced reads name include_price, and none names a language", async (context) => {
  let sink = [];
  const calls = sink;
  recordFetch(context, (call) => {
    sink.push(call.url);
    const page = call.path.endsWith("/query") || call.path.endsWith("/availability") || call.path.endsWith("/access-offerings") || call.path.endsWith("/access-offerings/catalog");
    return page ? { items: [], cursor: null } : { id: "exact", price: null };
  });
  const client = clientApi();
  const scope = { ...channelScope, price_list_id: ids.priceList, company_id: "company" };
  await client.commerce.catalog.find({ space_id: ids.space, index: "storefront", company_id: "company", types: ["product"], limit: 10 });
  await client.commerce.catalog.getProduct({ id: "product", ...scope });
  await client.commerce.catalog.getProductVariant({ product_id: "product", id: "variant", ...scope });
  await client.commerce.catalog.getBookingService({ id: "service", ...scope });
  await client.commerce.catalog.getBookingServiceAvailability({ booking_service_id: "service", location_id: ids.companyLocation, from: 1, to: 2, limit: 5, ...scope });
  await client.commerce.catalog.getBookingOffering({ id: "offering", ...scope, include_price: true });
  await client.commerce.catalog.getBookingResource({ id: "resource", booking_offering_id: "offering", ...scope });
  await client.commerce.accessOffering.catalog.get({ id: "monthly", ...channelScope });
  assert.deepEqual(calls.map((call) => call.pathname), [
    `${clientBase}/catalog-items/query`,
    `${clientBase}/catalog-items/products/product`,
    `${clientBase}/catalog-items/products/product/variants/variant`,
    `${clientBase}/catalog-items/booking-services/service`,
    `${clientBase}/catalog-items/booking-services/availability`,
    `${clientBase}/catalog-items/booking-offerings/offering`,
    `${clientBase}/catalog-items/booking-resources/resource`,
    `${clientBase}/access-offerings/catalog/monthly`,
  ]);
  for (const call of calls.slice(1)) {
    assert.equal(call.searchParams.get("sales_channel_id"), ids.channel, call.pathname);
    assert.equal(call.searchParams.get("market_id"), ids.market, call.pathname);
    if (!call.pathname.endsWith("/access-offerings/catalog/monthly")) {
      assert.equal(call.searchParams.get("price_list_id"), ids.priceList, call.pathname);
      assert.equal(call.searchParams.get("company_id"), "company", call.pathname);
    }
    assert.equal(call.searchParams.has("company_location_id"), false, call.pathname);
    assert.equal(call.searchParams.has("language"), false, call.pathname);
  }
  assert.deepEqual(calls.map((call) => call.searchParams.get("include_price")), [null, null, null, null, null, "true", null, null]);
  const unscoped = [];
  sink = unscoped;
  await client.commerce.catalog.getProduct({ ...channelScope, id: "product", price_list_id: ids.otherPriceList });
  await client.commerce.catalog.getProductByKey({ ...channelScope, key: "winter hat", price_list_id: ids.otherPriceList });
  await client.commerce.catalog.getBookingServiceByKey({ ...channelScope, key: "service", price_list_id: ids.otherPriceList });
  assert.deepEqual(unscoped.map((call) => call.pathname), [
    `${clientBase}/catalog-items/products/product`,
    `${clientBase}/catalog-items/products/by-key/winter%20hat`,
    `${clientBase}/catalog-items/booking-services/by-key/service`,
  ]);
  assert.ok(unscoped.every((call) => call.searchParams.get("price_list_id") === ids.otherPriceList));
});

test("a client reads the products of several ids in one request, and a page names no cursor", async (context) => {
  const product = { id: ids.product, key: "classic" };
  const calls = recordFetch(context, () => ({ items: [product], cursor: null }));
  const client = clientApi();
  assert.deepEqual(await client.commerce.catalog.findProductsByIds({ ...channelScope, ids: [ids.product, ids.otherProduct], price_list_id: ids.priceList, company_id: ids.company }), { items: [product], cursor: null });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].path, `${clientBase}/catalog-items/products`);
  assert.deepEqual(JSON.parse(calls[0].query.ids), [ids.product, ids.otherProduct]);
  assert.equal(calls[0].query.sales_channel_id, ids.channel);
  assert.equal(calls[0].query.market_id, ids.market);
  assert.equal(calls[0].query.price_list_id, ids.priceList);
  assert.equal(calls[0].query.company_id, ids.company);
  assert.equal("space_id" in calls[0].query, false);
  assert.equal("query" in client, false);
});

test("symmetric storefront productVariant, bookingService, and bookingOffering discovery routes forward scope and paging cleanly", async (context) => {
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith(`/product-variants/${ids.variant}`)) return { id: ids.variant, price: null };
    return { items: [], cursor: "next-cursor" };
  });
  const client = clientApi();
  const scope = { ...channelScope, price_list_id: ids.priceList, company_location_id: ids.companyLocation, include_price: true };

  await client.commerce.catalog.findProductVariants({ ...scope, product_id: "product/one", limit: 15, cursor: "c1" });
  await client.commerce.catalog.findProductVariantsByIds({ ...scope, ids: [ids.variant] });
  await client.commerce.catalog.getProductVariantById({ ...scope, id: ids.variant });
  await client.commerce.catalog.findBookingServicesByIds({ ...scope, ids: [ids.product] });
  await client.commerce.catalog.findBookingServiceOfferings({ ...scope, booking_service_id: "service/one", limit: 10, cursor: "c2" });

  assert.deepEqual(
    calls.map((call) => [call.method, call.path, call.query]),
    [
      [
        "GET",
        `${clientBase}/catalog-items/products/product%2Fone/variants`,
        {
          sales_channel_id: ids.channel,
          market_id: ids.market,
          price_list_id: ids.priceList,
          company_location_id: ids.companyLocation,
          include_price: "true",
          limit: "15",
          cursor: "c1",
        },
      ],
      [
        "GET",
        `${clientBase}/catalog-items/product-variants`,
        {
          ids: JSON.stringify([ids.variant]),
          sales_channel_id: ids.channel,
          market_id: ids.market,
          price_list_id: ids.priceList,
          company_location_id: ids.companyLocation,
          include_price: "true",
        },
      ],
      [
        "GET",
        `${clientBase}/catalog-items/product-variants/${ids.variant}`,
        {
          sales_channel_id: ids.channel,
          market_id: ids.market,
          price_list_id: ids.priceList,
          company_location_id: ids.companyLocation,
          include_price: "true",
        },
      ],
      [
        "GET",
        `${clientBase}/catalog-items/booking-services`,
        {
          ids: JSON.stringify([ids.product]),
          sales_channel_id: ids.channel,
          market_id: ids.market,
          price_list_id: ids.priceList,
          company_location_id: ids.companyLocation,
          include_price: "true",
        },
      ],
      [
        "GET",
        `${clientBase}/catalog-items/booking-services/service%2Fone/offerings`,
        {
          sales_channel_id: ids.channel,
          market_id: ids.market,
          price_list_id: ids.priceList,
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
  await store.commerce.product.getByKey({ key: "classic" });

  assert.equal(calls.some((call) => call.path === `${clientBase}/catalog-items/products/${ids.product}/variants`), true);
  assert.equal(calls.some((call) => call.path === `${clientBase}/catalog-items/booking-services/${ids.product}/offerings`), true);
  assert.equal(calls.at(-1).path, `${clientBase}/catalog-items/products/by-key/classic`);
});
