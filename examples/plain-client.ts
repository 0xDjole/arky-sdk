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
const packages = await client.commerce.package.find({ tenant_id: tenantId, sales_channel_id: salesChannelId, market_id: market.id });
const package_id = packages[0]?.id;
if (!package_id) throw new Error("No package is open to this buyer");

const items = await readAllPages((cursor) =>
  client.commerce.packageItem.find({
    tenant_id: tenantId,
    sales_channel_id: salesChannelId,
    market_id: market.id,
    package_id,
    include_price: true,
    selection: { types: ["product"] },
    limit: 100,
    cursor,
  }),
);
const italian = await client.content.record.find({ tenant_id: tenantId, collection_id: "0f6a3c84-2d19-4e75-b8a1-5c9e7d3b2f60", limit: 20 }, { locale: "it" });

const [item] = items;
if (!item) throw new Error("The package lists no product");
const { items: choices } = await client.commerce.packageItem.findPrices({
  tenant_id: tenantId,
  sales_channel_id: salesChannelId,
  market_id: market.id,
  package_item_id: item.package_item_id,
  package_id,
});
const [choice] = choices;
if (choice?.sellable.type !== "product_variant") throw new Error("The product has no price in this package");

const created = await client.commerce.cart.create({
  tenant_id: tenantId,
  sales_channel_id: salesChannelId,
  market_id: market.id,
  id: crypto.randomUUID(),
  buyer: { type: "identity" },
  package_id,
});
const cart = await client.commerce.cart.addProduct({
  tenant_id: tenantId,
  market_id: market.id,
  id: created.cart.id,
  expected_updated_at: created.cart.updated_at,
  product: {
    id: crypto.randomUUID(),
    variant_id: choice.sellable.variant_id,
    quantity: 1,
    price: { package_id, package_item_id: item.package_item_id, price_id: choice.price_id },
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
