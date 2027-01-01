import { createOrderToken, initialize, topLevelFields } from "arky-sdk";

export const store = initialize(
  { spaceId: "5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19", salesChannelId: "e5a8c2d7-3b91-4f06-9d4e-1c7b6a0f3e28" },
  {
    locale: "en",
    market: "eu",
    createSessionId: () => crypto.randomUUID(),
    createId: () => crypto.randomUUID(),
    createOrderToken,
  },
);

await store.space.load();
await store.commerce.catalog.getAccess();

export const party = { type: "identity" } as const;

const texts = await store.content.collection.getByKey({ key: "product_texts" });
const productField = topLevelFields(texts.fields).find((field) => field.key === "product");
if (!productField) throw new Error("The product_texts collection has no product field");

export const productTexts = { collection_id: texts.id, link_field_id: productField.id };
