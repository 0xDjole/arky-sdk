import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";
import { apiUrl, factoryOrderToken, fixedIdFactories, ids, recordFetch, visitorStorage } from "./helpers/arky-fixtures.mjs";

const confirmationId = "6b2d8f14-3a97-4c5e-b1f0-9d7e2a4c6b38";
const clientBase = `/v1/spaces/${ids.space}`;

test("a client's confirmation challenge and link acceptance send only the confirmation's own fields", async (context) => {
  const calls = recordFetch(context, () => ({}));
  const cart = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() }).commerce.cart;
  const payment = { type: "free" };
  const purchase_order = { type: "none" };
  await cart.issueCode({ space_id: ids.space, id: ids.cart, confirmation_id: confirmationId, method: { type: "phone_link" }, language: "bs" });
  await cart.acceptLink({ space_id: ids.space, token: "link-token", sales_channel_id: ids.channel, continuation: null, order_id: ids.order, order_token: factoryOrderToken, expected_updated_at: 1, presentation_digest: "digest", language: "bs", purchase_order, payment });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${clientBase}/carts/${ids.cart}/confirmation/challenges`, { confirmation_id: confirmationId, method: { type: "phone_link" }, language: "bs" }],
    ["POST", `${clientBase}/carts/links/link-token/accept`, { continuation: null, order_id: ids.order, order_token: factoryOrderToken, expected_updated_at: 1, presentation_digest: "digest", language: "bs", purchase_order, payment }],
  ]);
  assert.equal("requestLinkCode" in cart, false);
});

test("a page opened fresh from a cart link previews and accepts it with the sales channel and market it names", async (context) => {
  const calls = recordFetch(context, () => ({}));
  const cart = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() }).commerce.cart;
  const payment = { type: "free" };
  const accepted = { token: "link-token", continuation: null, order_id: ids.order, order_token: factoryOrderToken, expected_updated_at: 1, presentation_digest: "digest", language: "bs", purchase_order: { type: "none" }, payment };
  await cart.previewLink({ space_id: ids.space, token: "link-token", sales_channel_id: ids.channel, market_id: ids.market, language: "bs" });
  await cart.acceptLink({ space_id: ids.space, sales_channel_id: ids.channel, market_id: ids.market, ...accepted });
  await cart.previewLink({ space_id: ids.space, token: "link-token", sales_channel_id: ids.channel, language: "bs" });
  await cart.acceptLink({ space_id: ids.space, sales_channel_id: ids.channel, ...accepted });
  assert.deepEqual(calls.map(({ method, path, url }) => [method, path, url.search]), [
    ["GET", `${clientBase}/carts/links/link-token`, `?sales_channel_id=${ids.channel}&market_id=${ids.market}&language=bs`],
    ["POST", `${clientBase}/carts/links/link-token/accept`, `?sales_channel_id=${ids.channel}&market_id=${ids.market}&language=bs`],
    ["GET", `${clientBase}/carts/links/link-token`, `?sales_channel_id=${ids.channel}&language=bs`],
    ["POST", `${clientBase}/carts/links/link-token/accept`, `?sales_channel_id=${ids.channel}&language=bs`],
  ]);
  for (const call of calls.filter(({ method }) => method === "POST")) {
    const { token, ...body } = accepted;
    assert.deepEqual(call.body, body);
  }
});

test("a cart link call names its sales channel itself and is refused before sending without one", async (context) => {
  const calls = recordFetch(context, () => ({}));
  const cart = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() }).commerce.cart;
  assert.throws(() => cart.previewLink({ space_id: ids.space, token: "link-token", language: "bs" }), TypeError);
  await assert.rejects(
    cart.acceptLink({ space_id: ids.space, token: "link-token", continuation: null, order_id: ids.order, order_token: factoryOrderToken, expected_updated_at: 1, presentation_digest: "digest", language: "bs", purchase_order: { type: "none" }, payment: { type: "free" } }),
    TypeError,
  );
  assert.deepEqual(calls.filter(({ path }) => path.includes("/carts/links/")), []);
});

test("staff issue a cart confirmation challenge with the confirmation, its method and its language", async (context) => {
  const calls = recordFetch(context, () => ({}));
  const admin = createArky({ apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  await admin.commerce.cart.issueCode({ space_id: ids.space, id: ids.cart, confirmation_id: confirmationId, method: { type: "email_code" }, language: "bs" });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${ids.space}/carts/${ids.cart}/confirmation/challenges`, { confirmation_id: confirmationId, method: { type: "email_code" }, language: "bs" }],
  ]);
});
