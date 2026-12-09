import assert from "node:assert/strict";
import test from "node:test";
import { createAdmin } from "../dist/admin.js";
import { createClient } from "../dist/client.js";
import { apiUrl, factoryOrderToken, fixedIdFactories, ids, recordFetch, visitorStorage } from "./helpers/arky-fixtures.mjs";

const confirmationId = "6b2d8f14-3a97-4c5e-b1f0-9d7e2a4c6b38";
const clientBase = `/v1/client/tenants/${ids.tenant}`;

test("a client's confirmation challenge and link acceptance send only the confirmation's own fields", async (context) => {
  const calls = recordFetch(context, () => ({}));
  const cart = createClient({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() }).commerce.cart;
  const payment = { type: "free" };
  await cart.issueChallenge({ tenant_id: ids.tenant, id: ids.cart, confirmation_id: confirmationId, method: { type: "phone_link" }, language: "bs" });
  await cart.acceptLink({ tenant_id: ids.tenant, token: "link-token", continuation: null, order_id: ids.order, order_token: factoryOrderToken, expected_updated_at: 1, presentation_digest: "digest", language: "bs", payment });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${clientBase}/carts/${ids.cart}/confirmation/challenges`, { confirmation_id: confirmationId, method: { type: "phone_link" }, language: "bs" }],
    ["POST", `${clientBase}/carts/links/link-token/accept`, { continuation: null, order_id: ids.order, order_token: factoryOrderToken, expected_updated_at: 1, presentation_digest: "digest", language: "bs", payment }],
  ]);
  assert.equal("requestLinkCode" in cart, false);
});

test("staff issue a cart confirmation challenge with the confirmation, its method and its language", async (context) => {
  const calls = recordFetch(context, () => ({}));
  const admin = createAdmin({ apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  await admin.commerce.cart.issueChallenge({ tenant_id: ids.tenant, id: ids.cart, confirmation_id: confirmationId, method: { type: "email_code" }, language: "bs" });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/tenants/${ids.tenant}/carts/${ids.cart}/confirmation/challenges`, { confirmation_id: confirmationId, method: { type: "email_code" }, language: "bs" }],
  ]);
});
