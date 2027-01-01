import { ArkyApiError, ArkyError, CartPresentationChangedError, isDefiniteRefusal } from "arky-sdk";
import { store } from "./setup.js";

export function errorKey(error: unknown): string {
  if (error instanceof CartPresentationChangedError) return `quote_changed:${error.quote.totals.total}`;
  if (error instanceof ArkyApiError) return error.code;
  if (error instanceof ArkyError) return `sdk.${error.name}.${error.code}`;
  if (error instanceof TypeError) return "bug";
  return "failed";
}

try {
  await store.auth.requestCode({ channel: { type: "email", email: "ana@example.com", language: "en" }, sms_only: false });
} catch (error) {
  console.log(errorKey(error), isDefiniteRefusal(error) ? "change the request first" : "the same request can be sent again");
}
