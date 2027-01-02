import { recordField } from "arky-sdk";
import { store, party, productTexts } from "./setup.js";

export const cart = store.commerce.cart({ party });

cart.item_count.subscribe((count) => console.log("items in the cart", count));
cart.status.subscribe((status) => {
  if (status.error) console.log("show the CMS text for", status.error.code);
});

const product = await store.commerce.product.getByKey({ key: "house-blend" });
const variant = await store.commerce.productVariant.get({
  product_id: product.id,
  id: "0195f7c2-6a4b-7d8e-9f01-23456789abcd",
  include_price: true,
});

await cart.ensure();
if (variant.price) {
  await cart.addLine({
    record_ids: [],
    type: { type: "product", price_id: variant.price.price_id, variant_id: variant.id, quantity: 1 },
  });
}

const [line] = cart.product_lines.get();
if (line) {
  await cart.setProductQuantity({ cart_line_id: line.id, quantity: 2 });
}

const quote = await cart.quote();
const products = quote.lines.flatMap((quoted) => (quoted.type === "product" ? [quoted] : []));
const texts = await store.content.loadLinked({
  ...productTexts,
  target_ids: products.map((quoted) => quoted.product_id),
});
const rows = products.map((quoted) => ({
  line_id: quoted.line_id,
  name: texts[quoted.product_id]?.[0]?.text("name") ?? quoted.product.key,
  sku: quoted.sku.type === "text" ? quoted.sku.text : null,
  quantity: quoted.quantity,
}));
console.log(rows, quote.totals.total, quote.currency);

const question = cart.forms.get().find(({ form, answered }) => form.type === "required_every_time" && !answered);
if (question) {
  const answerId = crypto.randomUUID();
  await store.content.collectionRecord.create({
    id: answerId,
    collection_id: question.form.collection_id,
    key: answerId,
    fields: [recordField("greeting", { type: "text", value: "Happy birthday" })],
    status: { type: "active", unpublish: { type: "never" } },
  });
  await cart.setLineRecords({ cart_line_id: question.line_id, record_ids: [answerId] });
}

if (line) await cart.removeLine({ cart_line_id: line.id });
