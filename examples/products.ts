import { findField, formatMinor, formatPrice, getImageUrl } from "arky-sdk";
import type { CatalogItem, LoadedContent } from "arky-sdk";
import { store, productTexts } from "./setup.js";

const page = await store.commerce.catalog.find({
  index: "storefront-eu",
  include_price: true,
  types: ["product"],
  query: "coffee",
  limit: 24,
});

const productIds = page.items.flatMap((item) => (item.item.type === "product" ? [item.item.product_id] : []));
const texts = await store.content.loadLinked({ ...productTexts, target_ids: productIds });

function textsOf(item: CatalogItem): LoadedContent | undefined {
  return item.item.type === "product" ? texts[item.item.product_id]?.[0] : undefined;
}

function startingPrice(item: CatalogItem): string {
  const summary = item.price_summaries.find((range) => range.basis.type === "product_unit");
  return summary ? formatMinor(summary.min_amount, item.currency, "en") : "";
}

function productRow(item: CatalogItem) {
  const content = textsOf(item);
  return {
    name: content?.text("name") ?? item.id,
    image: getImageUrl(content?.media("image"), "medium"),
    price: startingPrice(item),
  };
}

console.log(page.items.map(productRow), page.cursor);

const addresses = await store.content.collection.getByKey({ key: "product_addresses" });
const { items: found } = await store.content.collectionRecord.find({
  collection_id: addresses.id,
  index: "product-addresses",
  values: ["en", "blue-linen"],
});
const target = findField(found[0], "product")?.type;
if (target?.type !== "product") throw new Error("No product has this address");

const variants = await store.commerce.productVariant.find({ product_id: target.product_id, include_price: true });
const { [target.product_id]: productPage = [] } = await store.content.loadLinked({
  ...productTexts,
  target_ids: [target.product_id],
});
console.log(
  productPage[0]?.text("name"),
  variants.items.map((variant) => ({
    key: variant.key,
    in_stock: variant.in_stock,
    price: variant.price ? formatPrice(variant.price, "en") : null,
  })),
);
