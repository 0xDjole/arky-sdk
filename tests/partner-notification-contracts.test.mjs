import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";
import { apiUrl, errorResponse, fixedIdFactories, ids, storefrontIdentity, quoteRecord, recordFetch, visitorStorage, visitorToken } from "./helpers/arky-fixtures.mjs";

const tenantId = "3b21b61d-7162-414c-a73a-888ccbc57c3e";
const notificationId = "d65211c1-743f-45fb-ab24-07221b1e3a7c";
const ruleId = "41d550d0-387b-4f24-b17a-87992ebcb3f9";

function admin() {
  return createArky({ apiUrl: "https://api.example.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
}

test("a staff offer is made from the reviewed quote for the buyer's contact, sent with its expiry and note and withdrawn by version", async (context) => {
  const calls = recordFetch(context, () => ({ id: ids.cart }));
  const offer = admin().commerce.cart.offer;
  const contact = { email: "buyer@example.test", language: "bs" };
  await offer.create({ space_id: tenantId, id: ids.cart, contact, expected_updated_at: 123, language: "bs", presentation_digest: "a".repeat(64), supersedes_cart_id: ids.otherCart });
  await offer.send({ space_id: tenantId, id: ids.cart, expected_updated_at: 124, expires_at: 1_900_000_000_000, note: "Prices hold for a week" });
  await offer.withdraw({ space_id: tenantId, id: ids.cart, expected_updated_at: 125 });
  const base = `/v1/tenants/${tenantId}/carts/${ids.cart}`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${base}/offer`, { contact, expected_updated_at: 123, language: "bs", presentation_digest: "a".repeat(64), supersedes_cart_id: ids.otherCart }],
    ["POST", `${base}/offer/send`, { expected_updated_at: 124, expires_at: 1_900_000_000_000, note: "Prices hold for a week" }],
    ["POST", `${base}/offer/withdraw`, { expected_updated_at: 125 }],
  ]);
  for (const removed of ["reviewFirstOrderTerms", "sealFirstOrderTerms", "withdrawFirstOrderTerms"]) assert.equal(removed in admin().commerce.cart, false, removed);
  assert.equal("repeat" in createArky({ ...fixedIdFactories, apiUrl }).commerce.cart, false);
});

test("staff see an offer's codes-only quote before making it, with the cart version and the offer language", async (context) => {
  const quote = quoteRecord({ cart_id: ids.cart, language: "bs", promotion_codes: [{ promotion_code_id: "code", code: "PARTNER5", promotion_id: "promotion", state: "applied" }] });
  const calls = recordFetch(context, (call) => call.path.endsWith("/offer/quote") ? quote : errorResponse(409, "COMMERCE.PRESENTATION_CHANGED", "The quote moved"));
  const offer = admin().commerce.cart.offer;
  assert.deepEqual(await offer.quote({ space_id: tenantId, id: ids.cart, expected_updated_at: 123, language: "bs" }), quote);
  await offer.quote({ space_id: tenantId, id: "cart/one", expected_updated_at: 124, language: "en" });
  await assert.rejects(offer.create({ space_id: tenantId, id: ids.cart, contact: { email: "buyer@example.test", language: "bs" }, expected_updated_at: 123, language: "bs", presentation_digest: "b".repeat(64), supersedes_cart_id: null }), (error) => error.statusCode === 409 && error.code === "COMMERCE.PRESENTATION_CHANGED");
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `/v1/tenants/${tenantId}/carts/${ids.cart}/offer/quote`, {}, { expected_updated_at: 123, language: "bs" }],
    ["POST", `/v1/tenants/${tenantId}/carts/cart%2Fone/offer/quote`, {}, { expected_updated_at: 124, language: "en" }],
    ["POST", `/v1/tenants/${tenantId}/carts/${ids.cart}/offer`, {}, { contact: { email: "buyer@example.test", language: "bs" }, expected_updated_at: 123, language: "bs", presentation_digest: "b".repeat(64), supersedes_cart_id: null }],
  ]);
  await assert.rejects(async () => offer.quote({ space_id: "tenant/one", id: ids.cart, expected_updated_at: 1, language: "bs" }), TypeError);
  assert.equal(calls.length, 3);
});

test("staff email matching is explicit merge and never reserve", () => {
  assert.equal("resolveOrReserveEmail" in admin().identities, false);
  assert.equal(typeof admin().identities.merge, "function");
});

test("message history and a message rule preview send only their own fields, and a queued message has no stop", async (context) => {
  const calls = recordFetch(context, (call) => call.method === "POST" && call.path.endsWith("/query") ? { items: [], cursor: "opaque:+/=" } : { id: notificationId });
  const api = admin().notification;
  const signal = new AbortController().signal;
  await api.outgoingMessage.find({ space_id: tenantId, index: "outgoing-deliveries", to: "buyer@example.test", type: "order_created_resend_email", order_id: ids.order, limit: 25, cursor: "opaque:+/=" }, { signal, headers: { "x-request-trace": "delivery-contract" } });
  await api.outgoingMessage.find({ space_id: tenantId, index: "outgoing-deliveries", type: "broadcast_phone", broadcast_id: ids.form });
  await api.outgoingMessage.find({ space_id: tenantId, index: "outgoing-deliveries", type: "webhook", message_rule_id: ruleId });
  await api.outgoingMessage.get({ space_id: tenantId, id: notificationId });
  await api.messageRule.preview({ space_id: tenantId, id: ruleId, language: "bs", wording: "main" });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `/v1/tenants/${tenantId}/outgoing-deliveries/query`, {}, { index: "outgoing-deliveries", to: "buyer@example.test", type: "order_created_resend_email", order_id: ids.order, limit: 25, cursor: "opaque:+/=" }],
    ["POST", `/v1/tenants/${tenantId}/outgoing-deliveries/query`, {}, { index: "outgoing-deliveries", type: "broadcast_phone", broadcast_id: ids.form }],
    ["POST", `/v1/tenants/${tenantId}/outgoing-deliveries/query`, {}, { index: "outgoing-deliveries", type: "webhook", message_rule_id: ruleId }],
    ["GET", `/v1/tenants/${tenantId}/outgoing-messages/${notificationId}`, {}, null],
    ["POST", `/v1/tenants/${tenantId}/message-rules/${ruleId}/preview`, {}, { language: "bs", wording: "main" }],
  ]);
  assert.equal(calls[0].signal, signal);
  assert.equal(calls[0].headers.get("x-request-trace"), "delivery-contract");
  for (const removed of ["save", "delivery", "preview", "stop", "cancel", "outgoingEmail", "template", "notification"]) assert.equal(removed in api, false, removed);
});

test("minimum progress is read for exactly one user, company or company location by staff and by the buyer", async (context) => {
  const month = (value) => ({ month: value, timezone: "Europe/Sarajevo", starts_at: 1, ends_at: 2, grant_id: null, progress: { type: "unavailable", reason: "no_minimum" } });
  const userProgress = { party: { type: "identity", identity_id: ids.user }, state: { type: "available", current: month("2026-11"), history: [month("2026-10")] } };
  const locationProgress = { party: { type: "company_location", company_location_id: ids.companyLocation }, state: { type: "unavailable", reason: "no_minimum" } };
  const companyProgress = { party: { type: "company", company_id: ids.company }, state: { type: "unavailable", reason: "per_location" } };
  const calls = recordFetch(context, (call) => "company_id" in call.query ? companyProgress : "identity_id" in call.query ? userProgress : locationProgress);
  assert.deepEqual(await admin().commerce.minimumProgress.get({ space_id: tenantId, company_location_id: ids.companyLocation }), locationProgress);
  assert.deepEqual(await admin().commerce.minimumProgress.get({ space_id: tenantId, company_id: ids.company }), companyProgress);
  const read = await admin().commerce.minimumProgress.get({ space_id: tenantId, identity_id: ids.user });
  assert.equal(read.state.current.month, "2026-11");
  assert.deepEqual(read.state.history.map((entry) => entry.month), ["2026-10"]);
  assert.equal("year" in read.state.current, false);
  const shop = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  assert.deepEqual(await shop.commerce.minimumProgress.get({ space_id: storefrontIdentity.spaceId, company_id: ids.company }), companyProgress);
  assert.deepEqual(await shop.commerce.minimumProgress.get({ space_id: storefrontIdentity.spaceId, company_location_id: ids.companyLocation }), locationProgress);
  const clientBase = `/v1/tenants/${storefrontIdentity.spaceId}`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `/v1/tenants/${tenantId}/minimum-progress`, { company_location_id: ids.companyLocation }, null],
    ["GET", `/v1/tenants/${tenantId}/minimum-progress`, { company_id: ids.company }, null],
    ["GET", `/v1/tenants/${tenantId}/minimum-progress`, { identity_id: ids.user }, null],
    ["GET", `${clientBase}/minimum-progress`, { company_id: ids.company }, null],
    ["GET", `${clientBase}/minimum-progress`, { company_location_id: ids.companyLocation }, null],
  ]);
  for (const call of calls.slice(3)) assert.equal(call.headers.get("authorization"), `Bearer ${visitorToken}`);
  assert.equal("minimumProgress" in admin().companies, false);
  assert.equal("minimumProgress" in shop.companies, false);
});

test("staff send one booking line's reminder at once by naming the reminder message rule", async (context) => {
  const answered = { type: "sent", outgoing_message_ids: [notificationId] };
  const calls = recordFetch(context, () => answered);
  const api = admin().notification.messageRule;
  assert.deepEqual(
    await api.sendBookingReminder({ space_id: tenantId, order_id: ids.order, order_booking_item_id: "line/one", message_rule_id: notificationId }),
    answered,
  );
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `/v1/tenants/${tenantId}/orders/${ids.order}/booking-items/line%2Fone/reminder`, {}, { message_rule_id: notificationId }],
  ]);
  assert.equal("notification" in admin().notification, false);
});
