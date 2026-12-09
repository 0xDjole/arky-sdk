import { ArkyApiError } from "arky-sdk/client";
import { arky } from "./setup.js";

arky.session.subscribe((session) => {
  console.log(session?.type === "signed_in" ? `signed in as ${session.identity_id}` : "not signed in");
});

await arky.identity.requestCode({ channel: { type: "email", email: "ana@example.com", language: "en" } });

const step = await arky.identity.verify({ code: "123456" }).catch((error: unknown) => {
  if (error instanceof ArkyApiError && (error.code === "SIGN_IN.CODE_INVALID" || error.code === "SIGN_IN.ATTEMPTS_EXHAUSTED")) {
    console.log("show the CMS text for", error.code);
    return null;
  }
  throw error;
});

if (step?.type === "pin_needed") {
  console.log(step.pin.type === "choose" ? "show the CMS text that asks for a new PIN" : "show the CMS text that asks for the PIN");
  await arky.identity.enterPin({ pin: "4821" }).catch((error: unknown) => {
    if (error instanceof ArkyApiError && (error.code === "SIGN_IN.PIN_INVALID" || error.code === "SIGN_IN.PIN_LOCKED")) {
      console.log("show the CMS text for", error.code);
      return null;
    }
    throw error;
  });
}

if (arky.session.get()?.type === "signed_in") {
  const me = await arky.identity.getMe();
  if (me) {
    await arky.identity.updateMe({
      expected_updated_at: me.user.updated_at,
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
  }

  const { items: orders } = await arky.commerce.order.find({ limit: 20 });
  console.log(orders.map((order) => order.number));

  const signedOut = await arky.identity.logout();
  if (signedOut.type === "unconfirmed") console.log("show the CMS text for a sign-out Arky didn't confirm");
}
