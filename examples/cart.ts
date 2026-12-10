import { findField, getFieldTextValue } from "arky-sdk/client";
import { arky, buyer } from "./setup.js";

export const cart = arky.commerce.cart({ buyer });

cart.item_count.subscribe((count) => console.log("items in the cart", count));
cart.status.subscribe((status) => {
  if (status.error) console.log("show the CMS text for", status.error.code);
});

const product = await arky.commerce.product.get({ slug: "classic" });
const { items: choices } = await arky.commerce.catalog.findPrices({ target_type: "product_variant", product_id: product.id });
const [choice] = choices;

await cart.ensure();
if (choice?.target.type === "product_variant") {
  await cart.addProduct({
    variant_id: choice.target.variant_id,
    quantity: 1,
    price: { price_id: choice.id },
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
      name: getFieldTextValue(findField(quoted.product, "name"), "en"),
      sku: quoted.snapshot.variant_sku,
      quantity: quoted.quantity,
    },
  ];
});
console.log(rows, quote.totals.total, quote.currency);

if (line) await cart.removeItem({ line_item_id: line.id });
