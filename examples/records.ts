import { ArkyApiError } from "arky-sdk/client";
import { arky } from "./setup.js";

const collection = await arky.content.collection.getByKey({ key: "contact" });

try {
  const id = crypto.randomUUID();
  const record = await arky.content.record.create({
    id,
    collection_id: collection.id,
    key: id,
    fields: [
      { id: crypto.randomUUID(), key: "email", type: { type: "email", value: "ana@example.com" } },
      { id: crypto.randomUUID(), key: "message", type: { type: "text", value: "Hello" } },
    ],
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
