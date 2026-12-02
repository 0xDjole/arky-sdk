import assert from "node:assert/strict";
import test from "node:test";
import { createAdmin } from "../dist/admin.js";
import { createStorefront } from "../dist/storefront.js";
import { apiUrl, factoryOrderToken, fixedIdFactories, ids, recordFetch, storefrontIdentity, visitorStorage } from "./helpers/arky-fixtures.mjs";

const turnstileToken = "XXXX.DUMMY.TOKEN.XXXX";
const confirmationId = "6b2d8f14-3a97-4c5e-b1f0-9d7e2a4c6b38";

test("a storefront's confirmation challenge, link acceptance and link-code request carry the network's Turnstile token", async (context) => {
  const calls = recordFetch(context, () => ({}));
  const cart = createStorefront(storefrontIdentity, { ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() }).eshop.cart;
  const payment = { type: "free" };
  await cart.issueChallenge({ id: ids.cart, confirmation_id: confirmationId, method: { type: "phone_link" }, language: "bs", turnstile_token: turnstileToken });
  await cart.acceptLink({ token: "link-token", continuation: null, turnstile_token: turnstileToken, order_id: ids.order, order_token: factoryOrderToken, expected_updated_at: 1, presentation_digest: "digest", language: "bs", payment });
  await cart.requestLinkCode({ continuation: "continuation", language: "bs", turnstile_token: null });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/storefront/carts/${ids.cart}/confirmation/challenges`, { confirmation_id: confirmationId, method: { type: "phone_link" }, language: "bs", turnstile_token: turnstileToken }],
    ["POST", "/v1/storefront/carts/links/link-token/accept", { continuation: null, turnstile_token: turnstileToken, order_id: ids.order, order_token: factoryOrderToken, expected_updated_at: 1, presentation_digest: "digest", language: "bs", payment }],
    ["POST", "/v1/storefront/carts/links/code", { continuation: "continuation", language: "bs", turnstile_token: null }],
  ]);
});

test("staff issue a cart confirmation challenge with the Turnstile token field the Server's body names", async (context) => {
  const calls = recordFetch(context, () => ({}));
  const admin = createAdmin({ apiUrl, memberToken: "arky_mt_ttttttttttttttttttttttttttttttttttttttttttA" });
  await admin.eshop.cart.issueChallenge({ tenant_id: ids.tenant, id: ids.cart, confirmation_id: confirmationId, method: { type: "email_code" }, language: "bs", turnstile_token: null });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/tenants/${ids.tenant}/carts/${ids.cart}/confirmation/challenges`, { confirmation_id: confirmationId, method: { type: "email_code" }, language: "bs", turnstile_token: null }],
  ]);
});
