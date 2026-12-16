import { findField, formatMinor, formatPrice, getFieldTextValue, getImageUrl } from "arky-sdk";
import type { CatalogItem, ClientProduct, Media } from "arky-sdk";
import { arky } from "./setup.js";

const page = await arky.commerce.catalog.find({
  index: "storefront-eu",
  include_price: true,
  types: ["product"],
  query: "coffee",
  limit: 24,
});

const productIds = page.items.flatMap((item) => (item.item.type === "product" ? [item.item.product_id] : []));
const { items: products } = await arky.commerce.catalog.findProductsByIds({ ids: productIds });
const productById = new Map<string, ClientProduct>(products.map((item) => [item.id, item]));

const imageIds = [
  ...new Set(
    products.flatMap((item) => {
      const image = findField(item, "image");
      return image?.type.type === "media" ? [image.type.media_id] : [];
    }),
  ),
];
const images = await Promise.all(imageIds.map((id) => arky.media.get({ id })));
const imageById = new Map<string, Media>(images.map((image) => [image.id, image]));

function startingPrice(item: CatalogItem): string {
  const summary = item.price_summary;
  return summary ? formatMinor(summary.min_amount, item.currency, "en") : "";
}

function productRow(item: CatalogItem) {
  const detail = item.item.type === "product" ? productById.get(item.item.product_id) : undefined;
  const image = detail ? findField(detail, "image") : undefined;
  return {
    name: detail ? getFieldTextValue(findField(detail, "name"), "en") : item.id,
    image: image?.type.type === "media" ? getImageUrl(imageById.get(image.type.media_id), "medium") : null,
    price: startingPrice(item),
    href: detail ? `/products/${detail.slugs.en}` : `/products/${item.id}`,
  };
}

console.log(page.items.map(productRow), page.cursor);

const product = await arky.commerce.catalog.getProduct({ slug: "classic" });
const variant = await arky.commerce.catalog.getProductVariant({
  product_id: product.id,
  id: "0195f7c2-6a4b-7d8e-9f01-23456789abcd",
  include_price: true,
});
console.log(
  getFieldTextValue(findField(product, "name"), "en"),
  variant.price ? { price_id: variant.price.price_id, variant_id: variant.id, price: formatPrice(variant.price, "en") } : null,
);
