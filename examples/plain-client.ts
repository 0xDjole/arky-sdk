import { createArky, createOrderToken, readAllPages } from "arky-sdk";

const spaceId = "5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19";
const salesChannelId = "e5a8c2d7-3b91-4f06-9d4e-1c7b6a0f3e28";

const arky = createArky({
  apiUrl: "https://api.arky.io",
  createSessionId: () => crypto.randomUUID(),
  createId: () => crypto.randomUUID(),
  createOrderToken,
});

const market = await arky.space.market.getByKey({ space_id: spaceId, key: "eu" });
const access = await arky.commerce.catalog.getAccess({
  space_id: spaceId,
  sales_channel_id: salesChannelId,
  market_id: market.id,
});
const defaultPriceList = access.price_lists.find((priceList) => priceList.key === "default");
if (!defaultPriceList) throw new Error("The catalog is not open to this buyer");

const items = await readAllPages((cursor) =>
  arky.commerce.catalog.find({
    space_id: spaceId,
    index: "storefront-eu",
    include_price: true,
    types: ["product"],
    limit: 100,
    cursor,
  }),
);
const italian = await arky.content.collection.findRecords({
  space_id: spaceId,
  id: "0f6a3c84-2d19-4e75-b8a1-5c9e7d3b2f60",
  limit: 20,
});

const [item] = items;
if (item?.item.type !== "product") throw new Error("The catalog lists no product");
const variant = await arky.commerce.catalog.getProductVariant({
  space_id: spaceId,
  sales_channel_id: salesChannelId,
  market_id: market.id,
  price_list_id: defaultPriceList.price_list_id,
  product_id: item.item.product_id,
  id: "0195f7c2-6a4b-7d8e-9f01-23456789abcd",
  include_price: true,
});
if (!variant.price) throw new Error("The product variant has no price in this market");

const created = await arky.commerce.cart.create({
  space_id: spaceId,
  sales_channel_id: salesChannelId,
  market_id: market.id,
  id: crypto.randomUUID(),
  party: { type: "identity" },
  place_of_sale: { type: "none" },
});
const cart = await arky.commerce.cart.addLine({
  space_id: spaceId,
  market_id: market.id,
  id: created.cart.id,
  expected_updated_at: created.cart.updated_at,
  line: {
    id: crypto.randomUUID(),
    record_ids: [],
    type: { type: "product", price_id: variant.price.price_id, variant_id: variant.id, quantity: 1 },
  },
});
const quote = await arky.commerce.cart.quote({
  space_id: spaceId,
  id: cart.id,
  language: "en",
  contact_email: "ana@example.com",
});
if (quote.ready && quote.suggested_payment_option_id) {
  const accepted = await arky.commerce.cart.checkout({
    space_id: spaceId,
    cart_id: cart.id,
    expected_updated_at: cart.updated_at,
    presentation_digest: quote.presentation_digest,
    language: "en",
    contact_email: { email: "ana@example.com", language: "en" },
    contact_name: { type: "none" },
    purchase_order: { type: "none" },
    payment: {
      type: "payment_option",
      payment_option_id: quote.suggested_payment_option_id,
      return_url: location.href,
      save_payment_method: { type: "dont_save" },
    },
  });
  console.log(accepted.type);
}
console.log(items.length, italian.items.length);
