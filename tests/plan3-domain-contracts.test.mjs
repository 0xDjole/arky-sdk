import assert from "node:assert/strict";
import test from "node:test";
import { createArky, epochMilliseconds } from "../dist/index.js";
import { ids, recordFetch } from "./helpers/arky-fixtures.mjs";

const spaceId = "4f2a9c61-7e3b-4d85-a0c9-1b6e8d3f5a27";
const apiUrl = "https://plan3.test";
const admin = () => createArky({ apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });

test("collections expose retention backfill and collection records expose aggregate queries", async (context) => {
  const calls = recordFetch(context, (call) =>
    call.path.endsWith("/backfill")
      ? { updated: 7, cursor: null }
      : { items: [{ group_key: "clinic", count: 3, average: "12.5" }], cursor: null },
  );
  const client = admin();
  const backfill = await client.content.collection.backfillRetention({
    space_id: spaceId,
    id: ids.form,
    limit: 50,
    cursor: null,
  });
  const agg = await client.content.collectionRecord.aggregate({
    space_id: spaceId,
    collection_id: ids.form,
    index: "record_counts",
    group_keys: ["clinic"],
    limit: 10,
  });
  assert.deepEqual(backfill, { updated: 7, cursor: null });
  assert.deepEqual(agg, { items: [{ group_key: "clinic", count: 3, average: "12.5" }], cursor: null });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${spaceId}/collections/${ids.form}/retention/backfill`, { limit: 50, cursor: null }],
    ["POST", `/v1/spaces/${spaceId}/collections/${ids.form}/records/aggregate`, { index: "record_counts", group_keys: ["clinic"], limit: 10 }],
  ]);
});

test("media.update forwards focal_point and space providers forward EU residency regions", async (context) => {
  const calls = recordFetch(context, () => ({ id: ids.member }));
  const client = admin();
  await client.media.update({
    space_id: spaceId,
    id: ids.product,
    expected_updated_at: epochMilliseconds(1),
    alt: { type: "none" },
    focal_point: { type: "point", x_permille: 450, y_permille: 300 },
  });
  await client.space.provider.connectOpenAi({ space_id: spaceId, id: ids.member, api_key: "sk-test", region: "eu" });
  await client.space.provider.connectTwilio({ space_id: spaceId, id: ids.member, account_sid: "AC123", auth_token: "tok", region: "ie1" });
  await client.space.provider.connectInfobip({
    space_id: spaceId,
    id: ids.member,
    api_key: "ib-key",
    base_url: "https://eu.api.infobip.com",
    calls_configuration_id: "cfg",
    sip_trunk_id: "sip",
    region: "eu_residency",
  });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["PATCH", `/v1/spaces/${spaceId}/media/${ids.product}`, { expected_updated_at: 1, alt: { type: "none" }, focal_point: { type: "point", x_permille: 450, y_permille: 300 } }],
    ["POST", `/v1/spaces/${spaceId}/space-providers/openai`, { id: ids.member, api_key: "sk-test", region: "eu" }],
    ["POST", `/v1/spaces/${spaceId}/space-providers/twilio`, { id: ids.member, account_sid: "AC123", auth_token: "tok", region: "ie1" }],
    ["POST", `/v1/spaces/${spaceId}/space-providers/infobip`, { id: ids.member, api_key: "ib-key", base_url: "https://eu.api.infobip.com", calls_configuration_id: "cfg", sip_trunk_id: "sip", region: "eu_residency" }],
  ]);
});

test("prices create, update, and batch send typed PriceType payloads without stale top-level changes", async (context) => {
  const calls = recordFetch(context, () => [{ type: "saved", price: { id: ids.price } }]);
  const client = admin();
  const type = {
    type: "product_variant",
    product_id: ids.product,
    variant_id: ids.variant,
    pricing: {
      type: "volume",
      amount: 2000,
      compare_at: { type: "none" },
      breaks: [{ min_quantity: 5, amount: 1800, compare_at: { type: "compare_at", amount: 2000 } }],
    },
    deposit: { type: "percentage", basis_points: 2500 },
    changes: [],
  };
  await client.commerce.price.create({
    space_id: spaceId,
    id: ids.price,
    price_list_id: ids.priceList,
    market_id: ids.market,
    type,
    schedule: { type: "always" },
    status: { type: "active" },
    position: 0,
  });
  await client.commerce.price.update({
    space_id: spaceId,
    id: ids.price,
    expected_updated_at: epochMilliseconds(2),
    type,
    schedule: { type: "always" },
    status: { type: "active" },
    position: 1,
  });
  await client.commerce.price.batch({
    space_id: spaceId,
    operations: [
      {
        type: "create",
        price: {
          id: ids.price,
          price_list_id: ids.priceList,
          market_id: ids.market,
          type,
          schedule: { type: "always" },
          status: { type: "active" },
          position: 0,
        },
      },
      { type: "delete", id: ids.otherPaymentOption, expected_updated_at: epochMilliseconds(4) },
    ],
  });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${spaceId}/prices`, { id: ids.price, price_list_id: ids.priceList, market_id: ids.market, type, schedule: { type: "always" }, status: { type: "active" }, position: 0 }],
    ["PUT", `/v1/spaces/${spaceId}/prices/${ids.price}`, { expected_updated_at: 2, type, schedule: { type: "always" }, status: { type: "active" }, position: 1 }],
    ["POST", `/v1/spaces/${spaceId}/prices/batch`, {
      operations: [
        { type: "create", price: { id: ids.price, price_list_id: ids.priceList, market_id: ids.market, type, schedule: { type: "always" }, status: { type: "active" }, position: 0 } },
        { type: "delete", id: ids.otherPaymentOption, expected_updated_at: 4 },
      ],
    }],
  ]);
});

test("unblockEmail allows omitting email when anonymized, orders.find forwards scope, and orders.checkoutPayment posts /payments/checkout", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: null }));
  const client = admin();
  await client.identities.messageSuppression.unblockEmail({
    space_id: spaceId,
    id: ids.member,
    expected_updated_at: epochMilliseconds(3),
    note: "customer requested",
  });
  await client.commerce.order.find({
    space_id: spaceId,
    index: "orders",
    scope: "own",
    limit: 5,
  });
  await client.commerce.order.checkoutPayment({
    space_id: spaceId,
    order_id: ids.order,
    id: ids.paymentOption,
    payment_option_id: ids.otherPaymentOption,
    return_url: "https://shop.test/return",
  });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${spaceId}/message-suppressions/${ids.member}/unblock-email`, { expected_updated_at: 3, note: "customer requested" }],
    ["POST", `/v1/spaces/${spaceId}/orders/query`, { index: "orders", scope: "own", limit: 5 }],
    ["POST", `/v1/spaces/${spaceId}/orders/${ids.order}/payments/checkout`, { id: ids.paymentOption, payment_option_id: ids.otherPaymentOption, return_url: "https://shop.test/return" }],
  ]);
});
