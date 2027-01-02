import { ArkyApiError, recordField, recordLink } from "arky-sdk";
import { store } from "./setup.js";

const collection = await store.content.collection.getByKey({ key: "contact" });

try {
  const id = crypto.randomUUID();
  const record = await store.content.collectionRecord.create({
    id,
    collection_id: collection.id,
    key: id,
    fields: [
      recordField("email", { type: "email", value: "ana@example.com" }),
      recordField("message", { type: "text", value: "Is this one still made?" }),
      recordField("product", recordLink("product", "9c4e1a7b-5d38-4f62-8b0a-2e6d9f3c7a51")),
    ],
    status: { type: "active", unpublish: { type: "never" } },
    language: "en",
  });
  console.log("sent", record.id);
} catch (error) {
  if (error instanceof ArkyApiError && error.code === "RECORD.CHALLENGE_REQUIRED") {
    console.log("solve the challenge widget and submit again");
  } else {
    throw error;
  }
}
