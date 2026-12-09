import { findField, formatMinor, formatPrice, getFieldTextValue, getImageUrl } from "arky-sdk/client";
import type { ClientPackageItem, Media } from "arky-sdk/client";
import { arky, shopPackage } from "./setup.js";

const page = await arky.commerce.packageItem.find({
  package_id: shopPackage.id,
  include_price: true,
  selection: { types: ["product"], text: "coffee" },
  limit: 24,
});

const imageIds = page.items.flatMap((item) => {
  const image = findField(item.content, "image");
  return image?.type.type === "media" ? [image.type.media_id] : [];
});
const images = await arky.media.find({ ids: imageIds });
const imageById = new Map<string, Media>(images.map((image) => [image.id, image]));

function startingPrice(item: ClientPackageItem): string {
  const summary = item.price_summary;
  return summary && item.currency ? formatMinor(summary.min_amount, item.currency, "en") : "";
}

function productRow(item: ClientPackageItem) {
  const image = findField(item.content, "image");
  return {
    name: getFieldTextValue(findField(item.content, "name"), "en"),
    image: image?.type.type === "media" ? getImageUrl(imageById.get(image.type.media_id), "medium") : null,
    price: startingPrice(item),
    href: `/products/${item.content.slugs.en}`,
  };
}

console.log(page.items.map(productRow), page.cursor);

const product = await arky.commerce.product.get({ slug: "classic", package_id: shopPackage.id });
const { items: choices } = await arky.commerce.packageItem.findPrices({
  package_item_id: product.package_item_id,
  package_id: shopPackage.id,
  include_price: true,
});
console.log(
  getFieldTextValue(findField(product, "name"), "en"),
  choices.map((choice) => ({
    price_id: choice.price_id,
    sku: choice.content.sku,
    size: getFieldTextValue(findField(choice.content, "size"), "en"),
    price: formatPrice(choice.price, "en"),
  })),
);
