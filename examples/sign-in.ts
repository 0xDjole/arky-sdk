import { ArkyApiError } from "arky-sdk";
import { store } from "./setup.js";

store.session.subscribe((session) => {
  console.log(session?.type === "signed_in" ? `signed in as ${session.identity_id}` : "not signed in");
});

await store.auth.requestCode({ channel: { type: "email", email: "ana@example.com", language: "en" }, sms_only: false });

const step = await store.auth.verify({ code: "123456" }).catch((error: unknown) => {
  if (error instanceof ArkyApiError && (error.code === "SIGN_IN.CODE_INVALID" || error.code === "SIGN_IN.ATTEMPTS_EXHAUSTED")) {
    console.log("show the CMS text for", error.code);
    return null;
  }
  throw error;
});

if (step?.type === "pin_needed") {
  console.log(step.pin.type === "choose" ? "show the CMS text that asks for a new PIN" : "show the CMS text that asks for the PIN");
  await store.auth.enterPin({ pin: "4821" }).catch((error: unknown) => {
    if (error instanceof ArkyApiError && (error.code === "SIGN_IN.PIN_INVALID" || error.code === "SIGN_IN.PIN_LOCKED")) {
      console.log("show the CMS text for", error.code);
      return null;
    }
    throw error;
  });
}

if (store.session.get()?.type === "signed_in") {
  const me = await store.me.getMe();
  if (!me) throw new Error("Signed-in session has no loaded identity");
  await store.me.updateProfile({
    expected_updated_at: me.updated_at,
    addresses: [
      {
        id: crypto.randomUUID(),
        type: "default_shipping_and_billing",
        address: {
          name: "Ana Horvat",
          company: null,
          street1: "Main Street 1",
          street2: null,
          city: "Zagreb",
          state: null,
          postal_code: "10000",
          country: "HR",
          phone: "+385 1 234 567",
          email: "ana@example.com",
        },
      },
    ],
  });

  const { items: orders } = await store.commerce.order.find({ index: "my-orders", limit: 20 });
  console.log(orders.map((order) => order.number));

  const signedOut = await store.auth.logout();
  if (signedOut.type === "unconfirmed") console.log("show the CMS text for a sign-out Arky didn't confirm");
}
