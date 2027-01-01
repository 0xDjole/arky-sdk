import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";
import { apiUrl, errorResponse, fixedIdFactories, ids, storefrontIdentity, quoteRecord, recordFetch, visitorStorage, visitorToken } from "./helpers/arky-fixtures.mjs";

const spaceId = "3b21b61d-7162-414c-a73a-888ccbc57c3e";
const notificationId = "d65211c1-743f-45fb-ab24-07221b1e3a7c";
const ruleId = "41d550d0-387b-4f24-b17a-87992ebcb3f9";

function admin() {
  return createArky({ apiUrl: "https://api.example.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
}

test("a staff offer is made from the reviewed quote for the buyer's contact, sent with its expiry and note and withdrawn by version", async (context) => {
  const calls = recordFetch(context, () => ({ id: ids.cart }));
  const offer = admin().commerce.cart.offer;
  const contact = { email: "buyer@example.test", language: "bs" };
  await offer.create({ space_id: spaceId, id: ids.cart, contact, expected_updated_at: 123, language: "bs", presentation_digest: "a".repeat(64), supersession: { type: "supersedes", cart_id: ids.otherCart } });
  await offer.send({ space_id: spaceId, id: ids.cart, expected_updated_at: 124, expires: { type: "at", at: 1_900_000_000_000 }, note: { type: "text", text: "Prices hold for a week" } });
  await offer.withdraw({ space_id: spaceId, id: ids.cart, expected_updated_at: 125 });
  const base = `/v1/spaces/${spaceId}/carts/${ids.cart}`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${base}/offer`, { contact, expected_updated_at: 123, language: "bs", presentation_digest: "a".repeat(64), supersession: { type: "supersedes", cart_id: ids.otherCart } }],
    ["POST", `${base}/offer/send`, { expected_updated_at: 124, expires: { type: "at", at: 1_900_000_000_000 }, note: { type: "text", text: "Prices hold for a week" } }],
    ["POST", `${base}/offer/withdraw`, { expected_updated_at: 125 }],
  ]);
  for (const removed of ["reviewFirstOrderTerms", "sealFirstOrderTerms", "withdrawFirstOrderTerms"]) assert.equal(removed in admin().commerce.cart, false, removed);
  assert.equal("repeat" in createArky({ ...fixedIdFactories, apiUrl }).commerce.cart, false);
});

test("staff see an offer's codes-only quote before making it, with the cart version and the offer language", async (context) => {
  const quote = quoteRecord({ cart_id: ids.cart, language: "bs", promotion_codes: [{ promotion_code_id: "code", code: "PARTNER5", promotion_id: "promotion", state: "applied" }] });
  const calls = recordFetch(context, (call) => call.path.endsWith("/offer/quote") ? quote : errorResponse(409, "COMMERCE.PRESENTATION_CHANGED", "The quote moved"));
  const offer = admin().commerce.cart.offer;
  assert.deepEqual(await offer.quote({ space_id: spaceId, id: ids.cart, expected_updated_at: 123, language: "bs" }), quote);
  await offer.quote({ space_id: spaceId, id: "cart/one", expected_updated_at: 124, language: "en" });
  await assert.rejects(offer.create({ space_id: spaceId, id: ids.cart, contact: { email: "buyer@example.test", language: "bs" }, expected_updated_at: 123, language: "bs", presentation_digest: "b".repeat(64), supersession: { type: "none" } }), (error) => error.statusCode === 409 && error.code === "COMMERCE.PRESENTATION_CHANGED");
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `/v1/spaces/${spaceId}/carts/${ids.cart}/offer/quote`, {}, { expected_updated_at: 123, language: "bs" }],
    ["POST", `/v1/spaces/${spaceId}/carts/cart%2Fone/offer/quote`, {}, { expected_updated_at: 124, language: "en" }],
    ["POST", `/v1/spaces/${spaceId}/carts/${ids.cart}/offer`, {}, { contact: { email: "buyer@example.test", language: "bs" }, expected_updated_at: 123, language: "bs", presentation_digest: "b".repeat(64), supersession: { type: "none" } }],
  ]);
  await assert.rejects(async () => offer.quote({ space_id: "space/one", id: ids.cart, expected_updated_at: 1, language: "bs" }), TypeError);
  assert.equal(calls.length, 3);
});

test("staff email matching is explicit merge and never reserve", () => {
  assert.equal("resolveOrReserveEmail" in admin().identities, false);
  assert.equal(typeof admin().identities.merge, "function");
});

test("message history and an automation preview send only their own fields, and a queued message has no stop", async (context) => {
  const calls = recordFetch(context, (call) => call.method === "POST" && call.path.endsWith("/query") ? { items: [], cursor: "opaque:+/=" } : { id: notificationId });
  const client = admin();
  const api = client.notification;
  const controller = new AbortController();
  await api.message.find({ space_id: spaceId, index: "messages", to: "buyer@example.test", type: "email", order_id: ids.order, limit: 25, cursor: "opaque:+/=" }, { signal: controller.signal, headers: { "x-request-trace": "delivery-contract" } });
  await api.message.find({ space_id: spaceId, index: "messages", type: "phone", automation_id: ids.form, automation_run_id: ids.cart });
  await api.message.find({ space_id: spaceId, index: "messages", type: "webhook", automation_node_id: ruleId });
  await api.message.get({ space_id: spaceId, id: notificationId });
  await client.automation.preview({ space_id: spaceId, id: ruleId, node_key: "send", language: "bs" });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `/v1/spaces/${spaceId}/messages/query`, {}, { index: "messages", to: "buyer@example.test", type: "email", order_id: ids.order, limit: 25, cursor: "opaque:+/=" }],
    ["POST", `/v1/spaces/${spaceId}/messages/query`, {}, { index: "messages", type: "phone", automation_id: ids.form, automation_run_id: ids.cart }],
    ["POST", `/v1/spaces/${spaceId}/messages/query`, {}, { index: "messages", type: "webhook", automation_node_id: ruleId }],
    ["GET", `/v1/spaces/${spaceId}/messages/${notificationId}`, {}, null],
    ["POST", `/v1/spaces/${spaceId}/automations/${ruleId}/preview`, {}, { node_key: "send", language: "bs" }],
  ]);
  assert.ok(calls[0].signal instanceof AbortSignal);
  assert.equal(calls[0].signal.aborted, false);
  assert.equal(calls[0].headers.get("x-request-trace"), "delivery-contract");
  for (const removed of ["save", "delivery", "preview", "stop", "cancel", "outgoingEmail", "outgoingMessage", "template", "notification", "messageRule"]) assert.equal(removed in api, false, removed);
});

test("minimum progress is read for exactly one user, company or company location by staff and by the buyer", async (context) => {
  const month = (value) => ({ month: value, timezone: "Europe/Sarajevo", starts_at: 1, ends_at: 2, grant_id: null, progress: { type: "unavailable", reason: "no_minimum" } });
  const userProgress = { party: { type: "identity", identity_id: ids.user }, state: { type: "available", current: month("2026-11"), history: [month("2026-10")] } };
  const locationProgress = { party: { type: "company_location", company_location_id: ids.companyLocation }, state: { type: "unavailable", reason: "no_minimum" } };
  const companyProgress = { party: { type: "company", company_id: ids.company }, state: { type: "unavailable", reason: "per_location" } };
  const calls = recordFetch(context, (call) => "company_id" in call.query ? companyProgress : "identity_id" in call.query ? userProgress : locationProgress);
  assert.deepEqual(await admin().commerce.minimumProgress.get({ space_id: spaceId, company_location_id: ids.companyLocation }), locationProgress);
  assert.deepEqual(await admin().commerce.minimumProgress.get({ space_id: spaceId, company_id: ids.company }), companyProgress);
  const read = await admin().commerce.minimumProgress.get({ space_id: spaceId, identity_id: ids.user });
  assert.equal(read.state.current.month, "2026-11");
  assert.deepEqual(read.state.history.map((entry) => entry.month), ["2026-10"]);
  assert.equal("year" in read.state.current, false);
  const shop = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  assert.deepEqual(await shop.commerce.minimumProgress.get({ space_id: storefrontIdentity.spaceId, company_id: ids.company }), companyProgress);
  assert.deepEqual(await shop.commerce.minimumProgress.get({ space_id: storefrontIdentity.spaceId, company_location_id: ids.companyLocation }), locationProgress);
  const clientBase = `/v1/spaces/${storefrontIdentity.spaceId}`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `/v1/spaces/${spaceId}/minimum-progress`, { company_location_id: ids.companyLocation }, null],
    ["GET", `/v1/spaces/${spaceId}/minimum-progress`, { company_id: ids.company }, null],
    ["GET", `/v1/spaces/${spaceId}/minimum-progress`, { identity_id: ids.user }, null],
    ["GET", `${clientBase}/minimum-progress`, { company_id: ids.company }, null],
    ["GET", `${clientBase}/minimum-progress`, { company_location_id: ids.companyLocation }, null],
  ]);
  for (const call of calls.slice(3)) assert.equal(call.headers.get("authorization"), `Bearer ${visitorToken}`);
  assert.equal("minimumProgress" in admin().companies, false);
  assert.equal("minimumProgress" in shop.companies, false);
});

test("staff send one booking line's reminder at once by naming the reminder automation trigger", async (context) => {
  const answered = {
    automation_id: ruleId,
    automation_node_id: notificationId,
    result: { type: "sent", outgoing_message_ids: [notificationId] },
    sent_at: 1_700_000_000_000,
  };
  const calls = recordFetch(context, () => answered);
  const api = admin().automation;
  assert.deepEqual(
    await api.sendBookingReminder({ space_id: spaceId, order_id: ids.order, order_booking_line_id: "line/one", automation_node_id: notificationId }),
    answered,
  );
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `/v1/spaces/${spaceId}/orders/${ids.order}/booking-lines/line%2Fone/reminder`, {}, { automation_node_id: notificationId }],
  ]);
  assert.equal("notification" in admin().notification, false);
});
