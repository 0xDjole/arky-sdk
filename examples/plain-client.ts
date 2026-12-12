import { createClient, createOrderToken, readAllPages } from "arky-sdk/client";

const tenantId = "5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19";
const salesChannelId = "e5a8c2d7-3b91-4f06-9d4e-1c7b6a0f3e28";

const client = createClient({
  apiUrl: "https://api.arky.io",
  createSessionId: () => crypto.randomUUID(),
  createId: () => crypto.randomUUID(),
  createOrderToken,
});

const market = await client.tenant.market.getByKey({ tenant_id: tenantId, key: "eu" });
const access = await client.commerce.catalog.getAccess({ tenant_id: tenantId, sales_channel_id: salesChannelId, market_id: market.id });
const defaultTier = access.tiers.find((tier) => tier.tier === "default");
if (!defaultTier) throw new Error("The catalog is not open to this buyer");

const items = await readAllPages((cursor) =>
  client.commerce.catalog.findItems({
    tenant_id: tenantId,
    sales_channel_id: salesChannelId,
    market_id: market.id,
    tier: "default",
    include_price: true,
    selection: { types: ["product"], records: [], fields: [] },
    limit: 100,
    cursor,
  }),
);
const italian = await client.content.record.find({ tenant_id: tenantId, collection_id: "0f6a3c84-2d19-4e75-b8a1-5c9e7d3b2f60", limit: 20 }, { locale: "it" });

const [item] = items;
if (item?.item.type !== "product") throw new Error("The catalog lists no product");
const variant = await client.commerce.productVariant.get({
  tenant_id: tenantId,
  sales_channel_id: salesChannelId,
  market_id: market.id,
  tier: "default",
  product_id: item.item.product_id,
  id: "0195f7c2-6a4b-7d8e-9f01-23456789abcd",
  include_price: true,
});
if (!variant.price) throw new Error("The product variant has no price in this market");

const created = await client.commerce.cart.create({
  tenant_id: tenantId,
  sales_channel_id: salesChannelId,
  market_id: market.id,
  id: crypto.randomUUID(),
  buyer: { type: "identity" },
});
const cart = await client.commerce.cart.addProduct({
  tenant_id: tenantId,
  market_id: market.id,
  id: created.cart.id,
  expected_updated_at: created.cart.updated_at,
  product: {
    id: crypto.randomUUID(),
    variant_id: variant.id,
    quantity: 1,
    price: { price_id: variant.price.price_id },
  },
});
const quote = await client.commerce.cart.quote({ tenant_id: tenantId, id: cart.id, language: "en", contact_email: "ana@example.com" });
if (quote.ready && quote.suggested_payment_option_id) {
  const accepted = await client.commerce.cart.checkout({
    tenant_id: tenantId,
    cart_id: cart.id,
    expected_updated_at: cart.updated_at,
    presentation_digest: quote.presentation_digest,
    language: "en",
    contact_email: { email: "ana@example.com", language: "en" },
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
