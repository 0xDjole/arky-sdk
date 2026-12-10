import { findField, formatMinor, formatPrice, getFieldTextValue, getImageUrl } from "arky-sdk/client";
import type { CatalogItem, Media } from "arky-sdk/client";
import { arky } from "./setup.js";

const page = await arky.commerce.catalog.findItems({
  include_price: true,
  selection: "products",
  query: "coffee",
  limit: 24,
});

const imageIds = page.items.flatMap((item) => {
  const image = findField(item, "image");
  return image?.type.type === "media" ? [image.type.media_id] : [];
});
const images = await arky.media.find({ ids: imageIds });
const imageById = new Map<string, Media>(images.map((image) => [image.id, image]));

function startingPrice(item: CatalogItem): string {
  const summary = item.price_summary;
  return summary ? formatMinor(summary.min_amount, item.currency, "en") : "";
}

function productRow(item: CatalogItem) {
  const image = findField(item, "image");
  return {
    name: getFieldTextValue(findField(item, "name"), "en"),
    image: image?.type.type === "media" ? getImageUrl(imageById.get(image.type.media_id), "medium") : null,
    price: startingPrice(item),
    href: `/products/${item.slugs.en}`,
  };
}

console.log(page.items.map(productRow), page.cursor);

const product = await arky.commerce.product.get({ slug: "classic" });
const { items: choices } = await arky.commerce.catalog.findPrices({
  target_type: "product_variant",
  product_id: product.id,
  include_price: true,
});
console.log(
  getFieldTextValue(findField(product, "name"), "en"),
  choices.map((choice) => ({
    price_id: choice.id,
    variant_id: choice.target.type === "product_variant" ? choice.target.variant_id : null,
    price: formatPrice(choice, "en"),
  })),
);
