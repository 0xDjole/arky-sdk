import { ArkyApiError } from "arky-sdk/storefront";
import { arky } from "./setup.js";

arky.session.subscribe((session) => {
  console.log(session?.type === "signed_in" ? `signed in as ${session.identity_id}` : "not signed in");
});

await arky.user.requestCode({ channel: { type: "email", email: "ana@example.com", language: "en" } });

const step = await arky.user.verify({ code: "123456" }).catch((error: unknown) => {
  if (error instanceof ArkyApiError && (error.code === "SIGN_IN.CODE_INVALID" || error.code === "SIGN_IN.ATTEMPTS_EXHAUSTED")) {
    console.log("show the CMS text for", error.code);
    return null;
  }
  throw error;
});

if (step?.type === "pin_needed") {
  console.log(step.pin.type === "choose" ? "show the CMS text that asks for a new PIN" : "show the CMS text that asks for the PIN");
  await arky.user.enterPin({ pin: "4821" }).catch((error: unknown) => {
    if (error instanceof ArkyApiError && (error.code === "SIGN_IN.PIN_INVALID" || error.code === "SIGN_IN.PIN_LOCKED")) {
      console.log("show the CMS text for", error.code);
      return null;
    }
    throw error;
  });
}

if (arky.session.get()?.type === "signed_in") {
  const me = await arky.user.getMe();
  if (me) {
    await arky.user.updateMe({
      expected_updated_at: me.user.updated_at,
      blocks: [{ id: crypto.randomUUID(), key: "first_name", type: "text", value: "Ana" }],
    });
  }

  const { items: orders } = await arky.eshop.order.find({ limit: 20 });
  console.log(orders.map((order) => order.number));

  const signedOut = await arky.user.logout();
  if (signedOut.type === "unconfirmed") console.log("show the CMS text for a sign-out Arky didn't confirm");
}
