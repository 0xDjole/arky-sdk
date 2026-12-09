import { findBlock, getBlockTextValue } from "arky-sdk/client";
import { arky, buyer, shopPackage } from "./setup.js";

export const cart = arky.commerce.cart({ buyer, package_id: shopPackage.id });

cart.item_count.subscribe((count) => console.log("items in the cart", count));
cart.status.subscribe((status) => {
  if (status.error) console.log("show the CMS text for", status.error.code);
});

const product = await arky.commerce.product.get({ slug: "classic", package_id: shopPackage.id });
const { items: choices } = await arky.commerce.packageItem.findPrices({ package_item_id: product.package_item_id, package_id: shopPackage.id });
const [choice] = choices;

await cart.ensure();
if (choice?.sellable.type === "product_variant") {
  await cart.addProduct({
    variant_id: choice.sellable.variant_id,
    quantity: 1,
    price: { package_id: shopPackage.id, package_item_id: product.package_item_id, price_id: choice.price_id },
  });
}

const [line] = cart.product_items.get();
if (line) {
  await cart.setProductQuantity({ line_item_id: line.id, quantity: 2 });
}

const quote = await cart.quote();
const rows = quote.lines.flatMap((quoted) => {
  if (quoted.type !== "product") return [];
  return [
    {
      line_item_id: quoted.line_item_id,
      name: getBlockTextValue(findBlock(quoted.product, "name"), "en"),
      sku: quoted.snapshot.variant_sku,
      quantity: quoted.quantity,
    },
  ];
});
console.log(rows, quote.totals.total, quote.currency);

if (line) await cart.removeItem({ line_item_id: line.id });
