import { marketSeller } from "./helpers/arky-fixtures.mjs";
import assert from "node:assert/strict";
import test from "node:test";

import { createArky, isSimulatedPayment as adminIsSimulatedPayment, mountCheckoutAction as adminMountCheckoutAction } from "../dist/index.js";
import { ids, jsonResponse, recordFetch } from "./helpers/arky-fixtures.mjs";

const spaceId = "1b7e4c92-6d35-4a18-8f02-9c3e5a7d1b46";
const optionId = "3c9d1f75-8a26-4e40-b7c1-2d6f8b0e4a93";
const providerId = "7f4a2d18-5c93-4b06-a1e8-6b0d3c9f2e75";
const planId = "9a1d6b34-2f87-4c5e-8d09-4e7b1c3a6f20";
const terms = { en: "Save this card for the space's agreed renewals." };
const body = { id: optionId, key: "card", fields: [], status: "active", saved_card_terms: terms };

function admin() {
  return createArky({ apiUrl: "https://api.example.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
}

function requests(calls) {
  return calls.map(({ method, path, query, body: sent }) => [method, path, query, sent]);
}

test("space.create names a test space's live parent and answers that type, and requestDeletion closes it the ordinary way", async (context) => {
  const space = { id: spaceId, key: "agent-test", type: { type: "standard_test", network_space_id: ids.network, standard_space_id: ids.space, status: { type: "active" } }, created_at: 1, updated_at: 2 };
  const calls = recordFetch(context, () => space);
  const create = {
    id: spaceId,
    type: { type: "standard_test", standard_space_id: ids.space },
    key: "agent-test",
    market: { id: ids.market, key: "eu", currency: "eur", tax_mode: "inclusive", seller: marketSeller() },
    sales_channel: { id: ids.channel, key: "web" },
  };
  const made = await admin().space.create(create);
  assert.equal(made.type.type, "standard_test");
  assert.equal(made.type.standard_space_id, ids.space);
  await admin().space.requestDeletion({ id: spaceId, confirmation: "Agent test space", expected_updated_at: 2 });
  assert.deepEqual(requests(calls), [
    ["POST", "/v1/spaces", {}, create],
    ["POST", `/v1/spaces/${spaceId}/deletion`, {}, { confirmation: "Agent test space", expected_updated_at: 2 }],
  ]);
});

test("SimulatedStripe and SimulatedMonri logins connect with a keyless call, and their card options name the login, key, fields, status and card wording", async (context) => {
  const stripeLogin = { id: providerId, space_id: spaceId, type: { type: "simulated_stripe", account_id: "acct_arky", livemode: false, publishable_key: "pk_test_arky_space", secret_key: "restricted", charges_enabled: true, account_checked_at: 2, webhook: { type: "awaiting_first_event", endpoint_id: "we_arky", enabled_events: [], previous_signing_secret: null } }, status: "active", created_at: 1, updated_at: 2 };
  const monriLogin = { ...stripeLogin, type: { type: "simulated_monri", environment: "test" } };
  const simulatedStripe = { id: optionId, space_id: spaceId, key: "card", fields: [], status: "active", type: { type: "simulated_stripe", provider_id: providerId, provider_status: "active", provider_updated_at: 2, account_id: "acct_arky", livemode: false, publishable_key: "pk_test_arky_space", charges_enabled: true, account_checked_at: 2, webhook: { type: "awaiting_first_event", endpoint_id: "we_arky", enabled_events: [], previous_signing_secret: null }, saved_card_terms: terms }, created_at: 1, updated_at: 2 };
  const simulatedMonri = { ...simulatedStripe, type: { type: "simulated_monri", provider_id: providerId, provider_status: "active", provider_updated_at: 2, environment: "test", saved_card_terms: terms } };
  const calls = recordFetch(context, (call) => call.path.includes("/space-providers/")
    ? (call.path.endsWith("/simulated-stripe") ? stripeLogin : monriLogin)
    : (call.path.endsWith("/simulated-stripe") ? simulatedStripe : simulatedMonri));
  const providers = admin().space.provider;
  const options = admin().space.paymentOption;
  for (const removed of ["simulatedStripe", "simulatedMonri"]) assert.equal(removed in options, false, removed);
  assert.deepEqual(await providers.connectSimulatedStripe({ space_id: spaceId, id: providerId }), stripeLogin);
  assert.deepEqual(await providers.connectSimulatedMonri({ space_id: spaceId, id: providerId }), monriLogin);
  const params = { space_id: spaceId, provider_id: providerId, ...body };
  assert.deepEqual(await options.createSimulatedStripe(params), simulatedStripe);
  assert.deepEqual(await options.createSimulatedMonri(params), simulatedMonri);
  assert.deepEqual(requests(calls), [
    ["POST", `/v1/spaces/${spaceId}/space-providers/simulated-stripe`, {}, { id: providerId }],
    ["POST", `/v1/spaces/${spaceId}/space-providers/simulated-monri`, {}, { id: providerId }],
    ["POST", `/v1/spaces/${spaceId}/payment-options/simulated-stripe`, {}, { provider_id: providerId, ...body }],
    ["POST", `/v1/spaces/${spaceId}/payment-options/simulated-monri`, {}, { provider_id: providerId, ...body }],
  ]);
  await assert.rejects(async () => providers.connectSimulatedStripe({ space_id: spaceId, id: "card" }), TypeError);
  await assert.rejects(async () => providers.connectSimulatedMonri({ space_id: "shop", id: providerId }), TypeError);
  await assert.rejects(async () => options.createSimulatedStripe({ ...params, id: "card" }), TypeError);
  await assert.rejects(async () => options.createSimulatedMonri({ ...params, id: "card" }), TypeError);
  await assert.rejects(async () => options.createSimulatedStripe({ ...params, space_id: "shop" }), TypeError);
  assert.equal(calls.length, 4);
});

test("Admin filters payment options by the Arky types", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: null }));
  await admin().space.paymentOption.find({ space_id: spaceId, index: "payment_options", type_name: "simulated_stripe" });
  await admin().space.paymentOption.find({ space_id: spaceId, index: "payment_options", type_name: "simulated_monri" });
  assert.deepEqual(calls.map((call) => call.body.type_name), ["simulated_stripe", "simulated_monri"]);
});

test("SimulatedResend connects with a keyless call that names the login and its domains", async (context) => {
  const connection = { id: providerId, space_id: spaceId, type: { type: "simulated_resend" }, status: "active", created_at: 1, updated_at: 2 };
  const calls = recordFetch(context, () => connection);
  const api = admin().space.provider;
  const params = { space_id: spaceId, id: providerId, domains: ["shop.example.test"] };
  assert.deepEqual(await api.connectSimulatedResend(params), connection);
  assert.deepEqual(requests(calls), [
    ["POST", `/v1/spaces/${spaceId}/space-providers/simulated-resend`, {}, { id: providerId, domains: ["shop.example.test"] }],
  ]);
  await assert.rejects(async () => api.connectSimulatedResend({ ...params, id: "resend" }), TypeError);
  await assert.rejects(async () => api.connectSimulatedResend({ ...params, space_id: "shop" }), TypeError);
  assert.equal(calls.length, 1);
  assert.equal("emailProvider" in admin().notification, false);
});

test("pay, decline and expire each post to the space's own control with no body and answer nothing", async (context) => {
  const calls = recordFetch(context, () => new Response(null, { status: 204 }));
  const { payments } = admin().space.simulator;
  const params = { space_id: spaceId, payment_id: ids.payment };
  assert.equal(await payments.pay(params), undefined);
  assert.equal(await payments.decline(params), undefined);
  assert.equal(await payments.expire(params), undefined);
  await payments.pay({ space_id: spaceId, payment_id: "payment/one" });
  const base = `/v1/spaces/${spaceId}/simulator/payments`;
  assert.deepEqual(requests(calls), [
    ["POST", `${base}/${ids.payment}/pay`, {}, null],
    ["POST", `${base}/${ids.payment}/decline`, {}, null],
    ["POST", `${base}/${ids.payment}/expire`, {}, null],
    ["POST", `${base}/payment%2Fone/pay`, {}, null],
  ]);
  for (const call of calls) assert.equal(call.headers.get("authorization"), "Bearer arky_api_ttttttttttttttttttttttttttttttttttttttttttA");
  await assert.rejects(async () => payments.pay({ space_id: "shop", payment_id: ids.payment }), TypeError);
  assert.equal(calls.length, 4);
});

test("a control's refusal reaches the caller as Arky's own error", async (context) => {
  recordFetch(context, () => jsonResponse({ message: "This space is live", error: "SIMULATOR.LIVE_SPACE", status_code: 403, validation_errors: [] }, 403));
  await assert.rejects(admin().space.simulator.payments.pay({ space_id: spaceId, payment_id: ids.payment }), (error) => {
    assert.equal(error.code, "SIMULATOR.LIVE_SPACE");
    assert.equal(error.statusCode, 403);
    return true;
  });
});

test("emails.find reads a page of the space's simulated emails, for one recipient when named", async (context) => {
  const email = { id: "em_1", from: "shop@shop.example.test", to: ["buyer@example.test"], cc: [], bcc: [], reply_to: [], subject: "Your code", html: null, text: "123456", headers: {}, tags: [{ name: "space_id", value: spaceId }], message_id: "<em_1@simulator>", last_event: "email.sent", idempotency_key: null, created_at: 5 };
  const calls = recordFetch(context, () => ({ items: [email], cursor: "next" }));
  const { emails } = admin().space.simulator;
  assert.deepEqual(await emails.find({ space_id: spaceId, to: "buyer@example.test", limit: 10, cursor: "previous" }), { items: [email], cursor: "next" });
  assert.deepEqual(await emails.find({ space_id: spaceId }), { items: [email], cursor: "next" });
  const path = `/v1/spaces/${spaceId}/simulator/emails`;
  assert.deepEqual(requests(calls), [
    ["GET", path, { to: "buyer@example.test", limit: "10", cursor: "previous" }, null],
    ["GET", path, {}, null],
  ]);
});

test("sms.find reads a page of the space's simulated SMS, for one number when named", async (context) => {
  const sms = { id: "SM1", from: "+15005550006", to: "+38761000001", body: "Your sign-in code is 123456.", status: "queued", error_code: null, created_at: 5 };
  const calls = recordFetch(context, () => ({ items: [sms], cursor: "next" }));
  const { sms: simulated } = admin().space.simulator;
  assert.deepEqual(await simulated.find({ space_id: spaceId, to: "+38761000001", limit: 10, cursor: "previous" }), { items: [sms], cursor: "next" });
  assert.deepEqual(await simulated.find({ space_id: spaceId }), { items: [sms], cursor: "next" });
  const path = `/v1/spaces/${spaceId}/simulator/sms`;
  assert.deepEqual(requests(calls), [
    ["GET", path, { to: "+38761000001", limit: "10", cursor: "previous" }, null],
    ["GET", path, {}, null],
  ]);
});

test("calls.start rings one of the space's simulated numbers from a caller or a withheld number and answers the call", async (context) => {
  const call = { id: "CA1", from: "+15550001111", to: "+38761000001", status: "in-progress", audio: { type: "stream", url: "wss://voice.example.test/v1/convai/conversation", parameters: { conversation_id: "conv_1" } }, created_at: 5 };
  const withheld = { ...call, id: "CA2", from: null };
  const calls = recordFetch(context, (_call, index) => (index === 1 ? call : withheld));
  const { calls: simulated } = admin().space.simulator;
  const request = { space_id: spaceId, to: "+38761000001", from: "+15550001111" };
  const original = structuredClone(request);
  assert.deepEqual(await simulated.start(request), call);
  assert.deepEqual(request, original);
  assert.deepEqual(await simulated.start({ space_id: spaceId, to: "+38761000001", from: null }), withheld);
  const path = `/v1/spaces/${spaceId}/simulator/calls`;
  assert.deepEqual(requests(calls), [
    ["POST", path, {}, { to: "+38761000001", from: "+15550001111" }],
    ["POST", path, {}, { to: "+38761000001", from: null }],
  ]);
  await assert.rejects(async () => simulated.start({ space_id: "shop", to: "+38761000001", from: null }), TypeError);
  assert.equal(calls.length, 2);
});

test("a simulated call is read, and its status and its assistant conversation are driven, through the space's own call controls", async (context) => {
  const ended = { id: "CA1", from: "+15550001111", to: "+38761000001", status: "completed", audio: { type: "none" }, created_at: 5 };
  const streaming = { ...ended, status: "in-progress", audio: { type: "stream", url: "wss://voice.example.test/v1/convai/conversation", parameters: { conversation_id: "conv_1" } } };
  const conversation = { id: "conv_1", call_id: ids.order, from: "+15550001111", to: "+38761000001", status: "in-progress", voice_id: "JBFqnCBsd6RMkjVDRZzb", max_duration_seconds: 900, created_at: 6 };
  const turn = { text: "Next Friday at 10:00 is free.", answered: 200, aborted: false };
  const finished = { ...conversation, status: "done" };
  const answers = [streaming, ended, { items: [conversation], cursor: null }, turn, finished];
  const calls = recordFetch(context, () => answers.shift());
  const { calls: simulated } = admin().space.simulator;
  assert.deepEqual(await simulated.get({ space_id: spaceId, call_sid: "CA1" }), streaming);
  assert.deepEqual(await simulated.setStatus({ space_id: spaceId, call_sid: "CA1", status: "completed", duration_seconds: 42 }), ended);
  assert.deepEqual(await simulated.findConversations({ space_id: spaceId, call_id: ids.order }), { items: [conversation], cursor: null });
  const request = { space_id: spaceId, conversation_id: "conv_1", message: "Is Friday free?" };
  const original = structuredClone(request);
  assert.deepEqual(await simulated.simulateTurn(request), turn);
  assert.deepEqual(request, original);
  const transcript = [{ role: "agent", message: "Hello.", time_in_call_secs: 0 }];
  assert.deepEqual(await simulated.finishConversation({ space_id: spaceId, conversation_id: "conv_1", transcript }), finished);
  const base = `/v1/spaces/${spaceId}/simulator/calls`;
  assert.deepEqual(requests(calls), [
    ["GET", `${base}/CA1`, {}, null],
    ["POST", `${base}/CA1/status`, {}, { status: "completed", duration_seconds: 42 }],
    ["GET", `${base}/conversations`, { call_id: ids.order }, null],
    ["POST", `${base}/conversations/conv_1/turn`, {}, { message: "Is Friday free?" }],
    ["POST", `${base}/conversations/conv_1/finish`, {}, { transcript }],
  ]);
  await assert.rejects(async () => simulated.setStatus({ space_id: "shop", call_sid: "CA1", status: "completed", duration_seconds: null }), TypeError);
  await assert.rejects(async () => simulated.get({ space_id: "shop", call_sid: "CA1" }), TypeError);
  assert.equal(calls.length, 5);
});

test("planned outcomes are made under the app's id, listed and removed through the space's own path", async (context) => {
  const plan = { id: planId, provider: "resend", operation: "send_email", matching: { type: "to", address: "buyer@example.test" }, outcome: { type: "rate_limited", retry_after_seconds: 2 }, created_at: 7 };
  const calls = recordFetch(context, (call) => (call.method === "POST" ? plan : call.method === "DELETE" ? { deleted: true } : { items: [plan], cursor: null }));
  const { plannedOutcomes } = admin().space.simulator;
  const { created_at: _createdAt, ...request } = plan;
  assert.deepEqual(await plannedOutcomes.create({ space_id: spaceId, ...request }), plan);
  assert.deepEqual(await plannedOutcomes.find({ space_id: spaceId, limit: 5, cursor: "previous" }), { items: [plan], cursor: null });
  assert.deepEqual(await plannedOutcomes.remove({ space_id: spaceId, id: planId }), { deleted: true });
  const path = `/v1/spaces/${spaceId}/simulator/planned-outcomes`;
  assert.deepEqual(requests(calls), [
    ["POST", path, {}, request],
    ["GET", path, { limit: "5", cursor: "previous" }, null],
    ["DELETE", `${path}/${planId}`, {}, null],
  ]);
  await assert.rejects(async () => plannedOutcomes.create({ space_id: spaceId, ...request, id: "plan-1" }), TypeError);
  assert.equal(calls.length, 3);
});

test("the Admin entry point carries the simulator helpers and the mounts Admin's own screens use", async () => {
  assert.equal(adminIsSimulatedPayment({ type: "none" }), false);
  assert.equal(await adminMountCheckoutAction({ action: { type: "none" }, element: "#payment" }), null);
});
