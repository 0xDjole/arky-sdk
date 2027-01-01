import { marketSeller } from "./helpers/arky-fixtures.mjs";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { ArkyApiError, ArkyNetworkError, createArky, formatMinor, formatMoney, formatPrice, getPriceAmount, SDK_VERSION } from "../dist/index.js";
import { apiUrl as baseUrl, fixedIdFactories, ids, jsonResponse, recordFetch, visitorStorage, visitorToken } from "./helpers/arky-fixtures.mjs";

const clientBase = `/v1/spaces/${ids.space}`;

const spaceId = ids.space;
const otherSpaceId = ids.otherSpace;
const sessionId = "7f2a5c90-1d64-4e38-b9a7-0c3e8f6d2b15";
const pendingSessionId = "3c8e1a64-7b29-4d05-9f3e-2a6c8b0d4e17";

function admin() {
  return createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
}

function issued(overrides = {}) {
  return {
    id: sessionId,
    identity_id: ids.member,
    access_token: "access-client-contract",
    refresh_token: "refresh-client-contract",
    access_expires_at: Date.now() + 600_000,
    refresh_expires_at: Date.now() + 3_600_000,
    authenticated_at: 20,
    created_at: 10,
    updated_at: 20,
    ...overrides,
  };
}

test("Space reads need no Market or Space context and invent none", async (context) => {
  const calls = recordFetch(context, () => ({ id: spaceId }));
  const client = admin();
  for (const removed of ["getMarket", "setMarket", "getSpaceId", "setSpaceId", "getLocale", "setLocale"]) {
    assert.equal(removed in client, false, removed);
  }
  await client.space.get({ id: spaceId });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].href, `${baseUrl}/v1/spaces/${spaceId}`);
  for (const header of ["x-arky-market", "x-arky-locale", "x-arky-space-id", "x-arky-sales-channel-id"]) {
    assert.equal(calls[0].headers.has(header), false, header);
  }
});

test("emails and webhook posts are both messages, queried by type, and keep their public delivery states", async (context) => {
  const email = { id: ids.payment, space_id: spaceId, source: { type: "order_receipt_copy", automation_id: ids.credit, trigger_node_id: ids.credit, automation_node_id: ids.credit }, order_ref: { type: "order", order_id: ids.order }, lane: { type: "urgent" }, type: { type: "email", sender_provider_id: ids.paymentOption, suppression: { type: "bypass" }, inbound_replies: { type: "ignore" } }, to: "buyer@example.test", delivery_report: null, complained_at: null, preview: null, send_before: null, status: { type: "waiting" }, created_at: 1, updated_at: 1 };
  const webhook = { id: ids.credit, space_id: spaceId, source: { type: "automation", automation_id: ids.form, trigger_node_id: ids.form, automation_node_id: ids.form, run: { type: "none" } }, order_ref: { type: "none" }, lane: { type: "urgent" }, type: { type: "webhook", event_id: ids.submission, event_type: "order.created" }, to: "https://events.example.test/hook", delivery_report: null, complained_at: null, preview: null, send_before: null, status: { type: "webhook_acknowledged", at: 2 }, created_at: 1, updated_at: 2 };
  const responses = [{ items: [email], cursor: null }, email, { items: [webhook], cursor: null }];
  const calls = recordFetch(context, () => responses.shift());
  const client = admin();
  assert.deepEqual((await client.notification.message.find({ space_id: spaceId, index: "messages", to: email.to, type: "email", order_id: ids.order, limit: 25 })).items, [email]);
  assert.deepEqual(await client.notification.message.get({ space_id: spaceId, id: email.id }), email);
  assert.deepEqual((await client.notification.message.find({ space_id: spaceId, index: "messages", type: "webhook" })).items, [webhook]);
  assert.deepEqual(calls.map((call) => [call.method, call.href, call.body]), [
    ["POST", `${baseUrl}/v1/spaces/${spaceId}/messages/query`, { index: "messages", to: email.to, type: "email", order_id: ids.order, limit: 25 }],
    ["GET", `${baseUrl}/v1/spaces/${spaceId}/messages/${email.id}`, null],
    ["POST", `${baseUrl}/v1/spaces/${spaceId}/messages/query`, { index: "messages", type: "webhook" }],
  ]);
  assert.equal("query" in client, false);
  assert.equal("outgoingWebhook" in client.notification, false);
  assert.equal("find" in client.notification, false);
  for (const removed of ["outgoingEmail", "outgoingMessage", "outgoingDelivery"]) assert.equal(removed in client.notification, false, removed);
  assert.equal("stop" in client.notification.message, false);
});

test("code login signs in at the space it names and remembers the channel it proved", async (context) => {
  const responses = [{ session_id: sessionId, code_expires_at: 900 }, { type: "signed_in", token: issued() }];
  const calls = recordFetch(context, (call) => call.path === "/v1/identities/me" ? jsonResponse({ message: "Not found", status_code: 404 }, 404) : responses.shift());
  const client = createArky({ apiUrl: baseUrl });
  const channel = { type: "email", email: "operator@example.test", language: "bs" };
  const pending = await client.auth.requestCode({ space_id: ids.network, session_id: sessionId, channel, sms_only: false });
  const verified = await client.auth.verify({ space_id: ids.network, session_id: pending.session_id, code: "123456" });
  assert.equal(verified.type, "signed_in");
  assert.deepEqual(client.session, { type: "signed_in", id: sessionId, identity_id: ids.member, identity: null, signed_in_with: { type: "email", email: "operator@example.test" } });
  assert.equal(client.isAuthenticated, true);
  assert.deepEqual(calls.filter((call) => call.path !== "/v1/identities/me").map((call) => [call.method, call.href, call.body]), [
    ["POST", `${baseUrl}/v1/spaces/${ids.network}/auth/code`, { session_id: sessionId, channel, sms_only: false }],
    ["POST", `${baseUrl}/v1/spaces/${ids.network}/auth/verify`, { session_id: sessionId, code: "123456" }],
  ]);
});

test("an admin code request requires sms_only and serializes false and true on the wire", async (context) => {
  const calls = recordFetch(context, () => ({ session_id: sessionId, code_expires_at: 900 }));
  const client = createArky({ apiUrl: baseUrl });
  const channel = { type: "phone", number: "+38761222333", language: "bs" };
  await assert.rejects(async () => client.auth.requestCode({ space_id: ids.space, session_id: sessionId, channel }), TypeError);
  await client.auth.requestCode({ space_id: ids.space, session_id: sessionId, channel, sms_only: false });
  await client.auth.requestCode({ space_id: ids.space, session_id: sessionId, channel, sms_only: true });
  assert.deepEqual(calls.map((call) => [call.method, call.href, call.body]), [
    ["POST", `${baseUrl}/v1/spaces/${ids.space}/auth/code`, { session_id: sessionId, channel, sms_only: false }],
    ["POST", `${baseUrl}/v1/spaces/${ids.space}/auth/code`, { session_id: sessionId, channel, sms_only: true }],
  ]);
  assert.equal(Object.hasOwn(calls[0].body, "sms_only"), true);
  assert.equal(calls[0].body.sms_only, false);
  assert.equal(calls[1].body.sms_only, true);
});

test("sign-in asks for the PIN after the code and keeps the session only once the PIN is right", async (context) => {
  const responses = [
    { session_id: sessionId, code_expires_at: 900 },
    { type: "pin_needed", session_id: sessionId, pin: { type: "enter" }, expires_at: 1_900_000_000_000 },
    issued(),
  ];
  const calls = recordFetch(context, (call) => call.path === "/v1/identities/me" ? jsonResponse({ message: "Not found", status_code: 404 }, 404) : responses.shift());
  const client = createArky({ apiUrl: baseUrl });
  await client.auth.requestCode({ space_id: ids.network, session_id: sessionId, channel: { type: "email", email: "platform@example.test", language: "en" }, sms_only: false });
  await client.auth.verify({ space_id: ids.network, session_id: sessionId, code: "123456" });
  assert.equal(client.session, null);
  await client.auth.enterPin({ space_id: ids.network, session_id: sessionId, pin: "4821" });
  assert.deepEqual(client.session, { type: "signed_in", id: sessionId, identity_id: ids.member, identity: null, signed_in_with: { type: "email", email: "platform@example.test" } });
  assert.deepEqual(calls.filter((call) => call.path !== "/v1/identities/me").map((call) => [call.method, call.href]), [
    ["POST", `${baseUrl}/v1/spaces/${ids.network}/auth/code`],
    ["POST", `${baseUrl}/v1/spaces/${ids.network}/auth/verify`],
    ["POST", `${baseUrl}/v1/spaces/${ids.network}/auth/pin`],
  ]);
  await assert.rejects(async () => client.auth.requestCode({ space_id: ids.network, session_id: "pending", channel: { type: "email", email: "platform@example.test", language: "en" }, sms_only: false }), TypeError);
  assert.equal(calls.filter((call) => call.path !== "/v1/identities/me").length, 3);
});

test("refresh rotates only the current session", async (context) => {
  const responses = [
    { type: "signed_in", token: issued({ access_token: "access-previous", refresh_token: "refresh-previous" }) },
    issued({ access_token: "access-rotated", refresh_token: "refresh-rotated", updated_at: 1000 }),
  ];
  const calls = recordFetch(context, (call) => call.path === "/v1/identities/me" ? jsonResponse({ message: "Not found", status_code: 404 }, 404) : responses.shift());
  const client = createArky({ apiUrl: baseUrl });
  await client.auth.verify({ space_id: spaceId, session_id: sessionId, code: "123456" });
  await assert.rejects(client.auth.refresh({ refresh_token: "refresh-unknown" }));
  assert.equal(calls.filter((call) => call.path !== "/v1/identities/me").length, 1);
  const result = await client.auth.refresh({ refresh_token: "refresh-previous" });
  assert.equal(result.access_token, "access-rotated");
  assert.equal(result.authenticated_at, 20);
  assert.deepEqual(client.session, { type: "signed_in", id: sessionId, identity_id: ids.member, identity: null, signed_in_with: { type: "email", email: "" } });
  assert.deepEqual(calls.filter((call) => call.path !== "/v1/identities/me").map((call) => [call.method, call.href, call.body]), [
    ["POST", `${baseUrl}/v1/spaces/${spaceId}/auth/verify`, { session_id: sessionId, code: "123456" }],
    ["POST", `${baseUrl}/v1/auth/refresh`, { refresh_token: "refresh-previous" }],
  ]);
});

test("request errors keep the server response and read its snake_case status and field errors", async (context) => {
  const response = {
    message: "Validation failed",
    error: "GENERAL.VALIDATION_FAILED",
    status_code: 400,
    validation_errors: [{ field: "email", error: "Email is invalid" }, { field: "name", error: "Name is too long", hint: "extra" }, { field: 5 }],
  };
  const fieldErrors = [
    { field: "email", error: "Email is invalid" },
    { field: "name", error: "Name is too long" },
  ];
  let errorContext;
  recordFetch(context, () => jsonResponse(response, 400));
  await assert.rejects(
    createArky({ apiUrl: baseUrl }).auth.requestCode({ space_id: spaceId, session_id: pendingSessionId, channel: { type: "email", email: "invalid", language: "en" }, sms_only: false }, { onError: (failure) => { errorContext = failure; } }),
    (error) => {
      assert.equal(error.name, "ApiError");
      assert.equal(error.message, response.message);
      assert.equal(error.code, "GENERAL.VALIDATION_FAILED");
      assert.equal(error.statusCode, 400);
      assert.deepEqual(error.validationErrors, fieldErrors);
      assert.deepEqual(error.response, response);
      return true;
    },
  );
  assert.equal(errorContext.status, 400);
  assert.equal(errorContext.response.statusCode, 400);
  assert.deepEqual(errorContext.response.validationErrors, fieldErrors);
});

test("a field error keeps the Server's own text and the SDK invents no code for an empty one", async (context) => {
  const response = {
    message: "Validation failed",
    error: "GENERAL.VALIDATION_FAILED",
    status_code: 400,
    validation_errors: [{ field: "email", error: "" }],
  };
  recordFetch(context, () => jsonResponse(response, 400));
  await assert.rejects(createArky({ apiUrl: baseUrl }).auth.requestCode({ space_id: spaceId, session_id: pendingSessionId, channel: { type: "email", email: "invalid", language: "en" }, sms_only: false }), (error) => {
    assert.deepEqual(error.validationErrors, [{ field: "email", error: "" }]);
    assert.equal(JSON.stringify(error.validationErrors).includes("GENERAL."), false);
    return true;
  });
});

test("the Server's configured limits decide a query's field count and length, and a structured value over 32 KiB is refused before sending", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: null }));
  const client = admin();
  const fields = Object.fromEntries(Array.from({ length: 129 }, (_, index) => [`field_${index}`, String(index)]));
  await client.commerce.orderInvoice.find({ space_id: spaceId, ...fields });
  assert.equal(calls.length, 1);
  assert.equal([...calls[0].url.searchParams.keys()].length, 129);
  assert.equal(calls[0].url.searchParams.get("field_128"), "128");
  const long = "q".repeat(64 * 1024 + 1);
  await client.commerce.orderInvoice.find({ space_id: spaceId, query: long });
  assert.equal(calls.length, 2);
  assert.equal(calls[1].url.searchParams.get("query"), long);
  assert.ok(calls[1].url.search.length > 64 * 1024);
  const structured = Array.from({ length: 1000 }, (_, index) => `${String(index).padStart(4, "0")}${"x".repeat(36)}`);
  assert.ok(new TextEncoder().encode(JSON.stringify(structured)).length > 32 * 1024);
  await assert.rejects(async () => client.commerce.orderInvoice.find({ space_id: spaceId, order_ids: structured }), {
    name: "TypeError",
    message: "Structured query field order_ids exceeds 32 KiB",
  });
  assert.equal(calls.length, 2);
});

test("a refusal without Arky's error body is no Arky refusal: the SDK invents no code and fails it as unreadable_answer with the HTTP status", async (context) => {
  const foreignAnswers = [
    () => new Response("upstream failure", { status: 502, headers: { "content-type": "text/plain" } }),
    () => new Response("<html><title>413 Request Entity Too Large</title></html>", { status: 413, headers: { "content-type": "text/html" } }),
    () => new Response(null, { status: 404 }),
    () => jsonResponse({ message: "Conflict", error: "GENERAL.CONFLICT", statusCode: 409, validationErrors: [{ field: "email", error: "bad" }] }, 409),
    () => jsonResponse({ message: "Bad gateway", error: "UPSTREAM", status_code: 400, validation_errors: [] }, 502),
    () => jsonResponse({ message: "Unavailable", status_code: 503, validation_errors: [] }, 503),
  ];
  const statuses = [502, 413, 404, 409, 502, 503];
  for (const [index, answer] of foreignAnswers.entries()) {
    const contexts = [];
    recordFetch(context, answer);
    await assert.rejects(admin().space.update({ id: spaceId, expected_updated_at: 1, key: "proxy" }, { onError: (failure) => contexts.push(failure) }), (error) => {
      assert.equal(error instanceof ArkyNetworkError, true);
      assert.equal(error instanceof ArkyApiError, false);
      assert.equal(error.code, "unreadable_answer");
      assert.equal(error.statusCode, statuses[index]);
      assert.equal("validationErrors" in error, false);
      return true;
    });
    await new Promise((resolve) => setImmediate(resolve));
    assert.deepEqual(contexts.map((failure) => [failure.status, failure.error.code]), [[statuses[index], "unreadable_answer"]]);
  }
  recordFetch(context, () => jsonResponse({ message: "The space changed", error: "GENERAL.CONFLICT", status_code: 409, validation_errors: [] }, 409));
  await assert.rejects(admin().me.getMe(), (error) => {
    assert.equal(error instanceof ArkyApiError, true);
    assert.equal(error.code, "GENERAL.CONFLICT");
    assert.equal(error.message, "The space changed");
    assert.equal(error.statusCode, 409);
    return true;
  });
});

test("Space create carries the app-picked ID, the owner's accesses in the Network, initial market seller and channel, and updates carry the version", async (context) => {
  const retention = [
    { type: "audit_logs", policy: { type: "delete_after", days: 365 } },
    { type: "abandoned_carts", policy: { type: "forever" } },
  ];
  const space = { id: spaceId, key: "client-contract", type: { type: "standard", network_space_id: ids.network, identity_id: ids.member, status: { type: "active" }, domains: [] }, retention, created_at: 1, updated_at: 1 };
  const calls = recordFetch(context, () => space);
  const create = {
    id: spaceId,
    type: { type: "standard", network_space_id: ids.network, owner: { type: "email", email: "owner@example.test", language: "bs" }, network_access_ids: [ids.access, ids.accessGrant], initial_plan: { access_offering_id: ids.accessOffering, access_plan_id: ids.plan } },
    key: "client-contract",
    retention,
    market: { id: ids.market, key: "bih", currency: "bam", tax_mode: "inclusive", seller: marketSeller() },
    sales_channel: { id: ids.channel, key: "web" },
  };
  assert.deepEqual(await admin().space.create(create), space);
  await admin().space.update({ id: spaceId, expected_updated_at: 1, key: "client-contract", retention });
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body]), [
    ["POST", "/v1/spaces", create],
    ["PUT", `/v1/spaces/${spaceId}`, { expected_updated_at: 1, key: "client-contract", retention }],
  ]);
  assert.equal(Array.isArray(calls[0].body.retention), true);
  assert.equal(Array.isArray(calls[1].body.retention), true);
  await assert.rejects(async () => admin().space.update({ id: "space/a?b", expected_updated_at: 1 }), TypeError);
  await assert.rejects(async () => admin().space.create({ ...create, id: undefined }), TypeError);
  assert.equal(calls.length, 2);
});

test("Space deletion request names the confirmation and version and answers the space marked deleting", async (context) => {
  const deleting = {
    id: spaceId,
    key: "client-contract",
    type: { type: "standard", network_space_id: ids.network, identity_id: ids.member, status: { type: "deleting" }, domains: [] },
    created_at: 1,
    updated_at: 3,
  };
  const calls = recordFetch(context, () => jsonResponse(deleting, 202));
  assert.deepEqual(await admin().space.requestDeletion({ id: spaceId, confirmation: "Client Contract", expected_updated_at: 2 }), deleting);
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body]), [
    ["POST", `/v1/spaces/${spaceId}/deletion`, { confirmation: "Client Contract", expected_updated_at: 2 }],
  ]);
});

test("Space locations and webhook automations carry app-picked ids and versions; a webhook automation's test answers its outgoing post", async (context) => {
  const address = { street1: "1 Contract Way", city: "Sarajevo", postal_code: "71000", country: "BA" };
  const calls = recordFetch(context, () => ({}));
  const client = admin();
  await client.space.location.create({ space_id: spaceId, id: ids.companyLocation, key: "main", address, timezone: "Europe/Sarajevo" });
  await client.space.location.update({ space_id: spaceId, id: ids.companyLocation, expected_updated_at: 4, status: { type: "archived" } });
  await client.space.location.delete({ space_id: spaceId, id: ids.companyLocation, expected_updated_at: 5 });
  const triggers = [{
    key: "events",
    entry_step_key: "deliver",
    type: {
      type: "webhook_events",
      events: [{ type: "identity.updated" }, { type: "record.created", collections: { type: "ids", collection_ids: [ids.form, ids.submission] }, records: { type: "all" } }, { type: "subscription.activated" }],
    },
  }];
  const steps = [{
    key: "deliver",
    type: { type: "send_webhook", url: "https://events.example.test/hook", headers: {}, secret: "s".repeat(32), next: { type: "end" } },
  }];
  await client.automation.create({ space_id: spaceId, id: ids.form, key: "events", status: "paused", triggers, steps });
  await client.automation.update({ space_id: spaceId, id: ids.form, expected_updated_at: 6, key: "events", status: "active", triggers, steps });
  await client.automation.test({ space_id: spaceId, automation_id: ids.form, id: ids.submission, step_key: "deliver", language: "en" });
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.query, call.body]), [
    ["POST", `/v1/spaces/${spaceId}/locations`, {}, { id: ids.companyLocation, key: "main", address, timezone: "Europe/Sarajevo" }],
    ["PUT", `/v1/spaces/${spaceId}/locations/${ids.companyLocation}`, {}, { expected_updated_at: 4, status: { type: "archived" } }],
    ["DELETE", `/v1/spaces/${spaceId}/locations/${ids.companyLocation}`, { expected_updated_at: "5" }, null],
    ["POST", `/v1/spaces/${spaceId}/automations`, {}, { id: ids.form, key: "events", status: "paused", triggers, steps }],
    ["PUT", `/v1/spaces/${spaceId}/automations/${ids.form}`, {}, { expected_updated_at: 6, key: "events", status: "active", triggers, steps }],
    ["POST", `/v1/spaces/${spaceId}/automations/${ids.form}/test`, {}, { id: ids.submission, step_key: "deliver", language: "en" }],
  ]);
  await assert.rejects(async () => client.automation.test({ space_id: spaceId, automation_id: ids.form, id: "test-1", step_key: "deliver", language: "en" }), TypeError);
  assert.equal("webhook" in client.space, false);
  assert.equal(calls.length, 6);
});

test("a market holds its ordered payment options and changes them with one PUT and the version", async (context) => {
  const stripe = {
    id: ids.paymentOption, space_id: spaceId, key: "card", status: "active", created_at: 1, updated_at: 2,
    type: { type: "stripe", provider_id: ids.member, provider_status: "active", provider_updated_at: 1, account_id: "acct_merchant", environment: "test", publishable_key: "pk_test_merchant", charges_enabled: true, account_checked_at: 2, webhook: { type: "not_configured" }, saved_card_terms: { type: "disabled" } },
  };
  const cash = { id: ids.otherPaymentOption, space_id: spaceId, key: "cash", status: "active", created_at: 1, updated_at: 1, type: { type: "cash_on_delivery" } };
  const market = { id: ids.market, space_id: spaceId, key: "bih", currency: "bam", tax_mode: "inclusive", payment_option_ids: [], seller: marketSeller(), countries: ["BA"], status: { type: "active" }, created_at: 1, updated_at: 1 };
  const calls = recordFetch(context, (call) => call.path.endsWith("/query") ? { items: [cash, stripe], cursor: null } : market);
  const client = admin();
  const options = await client.space.paymentOption.find({ space_id: spaceId, index: "payment-options" });
  assert.equal(options.items[0].type.type, "cash_on_delivery");
  assert.equal(options.items[1].type.charges_enabled, true);
  assert.equal(options.items[1].type.account_id, "acct_merchant");
  await client.space.market.create({ space_id: spaceId, id: ids.market, key: "bih", currency: "bam", tax_mode: "inclusive", seller: marketSeller(), countries: ["BA"] });
  await client.space.market.update({ space_id: spaceId, id: ids.market, expected_updated_at: 1, payment_option_ids: [ids.paymentOption, ids.otherPaymentOption] });
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body]), [
    ["POST", `/v1/spaces/${spaceId}/payment-options/query`, { index: "payment-options" }],
    ["POST", `/v1/spaces/${spaceId}/markets`, { id: ids.market, key: "bih", currency: "bam", tax_mode: "inclusive", seller: marketSeller(), countries: ["BA"] }],
    ["PUT", `/v1/spaces/${spaceId}/markets/${ids.market}`, { expected_updated_at: 1, payment_option_ids: [ids.paymentOption, ids.otherPaymentOption] }],
  ]);
  for (const removed of ["marketPaymentOption", "marketZone", "paymentTerms"]) assert.equal(removed in client.space, false, removed);
});

test("admin Order queries by user and cancels product units under the app's credit id, resending it on retry", async (context) => {
  let failFirst = true;
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith("/query")) return { items: [], cursor: null };
    if (failFirst) {
      failFirst = false;
      return jsonResponse({ message: "Response unavailable", status_code: 503 }, 503);
    }
    return { id: ids.order };
  });
  const client = admin();
  await client.commerce.order.find({ space_id: spaceId, index: "orders", identity_id: ids.user });
  const request = { space_id: otherSpaceId, order_id: "order/one", line_id: "line/one", order_credit_id: ids.credit, expected_updated_at: 1789990000000, notify_party: false, units: [{ first_unit: 1, quantity: 2 }, { first_unit: 5, quantity: 1 }], cashier_name: "Ana Kovač", cashier_tax_id: "01234567890" };
  await assert.rejects(client.commerce.order.cancelProductItem(request), (error) => error.statusCode === 503);
  assert.deepEqual(await client.commerce.order.cancelProductItem(request), { id: ids.order });
  assert.equal(calls.length, 3);
  assert.deepEqual(calls[1].body, calls[2].body);
  assert.deepEqual(calls.map((call) => [call.method, call.href, call.body]), [
    ["POST", `${baseUrl}/v1/spaces/${spaceId}/orders/query`, { index: "orders", identity_id: ids.user }],
    ["POST", `${baseUrl}/v1/spaces/${otherSpaceId}/orders/order%2Fone/product-lines/line%2Fone/cancel`, { order_credit_id: ids.credit, expected_updated_at: 1789990000000, notify_party: false, units: request.units, cashier_name: "Ana Kovač", cashier_tax_id: "01234567890" }],
    ["POST", `${baseUrl}/v1/spaces/${otherSpaceId}/orders/order%2Fone/product-lines/line%2Fone/cancel`, { order_credit_id: ids.credit, expected_updated_at: 1789990000000, notify_party: false, units: request.units, cashier_name: "Ana Kovač", cashier_tax_id: "01234567890" }],
  ]);
  await assert.rejects(async () => client.commerce.order.cancelProductItem({ ...request, order_credit_id: "cancellation-command" }), TypeError);
  await assert.rejects(async () => client.commerce.order.cancelProductItem({ ...request, space_id: "space/one" }), TypeError);
  await assert.rejects(async () => client.commerce.order.cancelProductItem({ ...request, notify_party: undefined }), TypeError);
  assert.equal(calls.length, 3);
  for (const removed of ["getProducts", "getDigitalProducts", "cancelProduct", "paymentAction"]) {
    assert.equal(removed in client.commerce.order, false, removed);
  }
  assert.equal("paymentAction" in client.commerce.cart, false);
  for (const action of ["update", "correctDeliveryAddress", "rescheduleBookingItem", "resumePayment"]) assert.equal(typeof client.commerce.order[action], "function", action);
});

test("a pending order is cancelled with the version and a receipt is resent under the app's notification id", async (context) => {
  const calls = recordFetch(context, () => ({ id: ids.order }));
  const client = admin();
  await client.commerce.order.cancel({ space_id: spaceId, order_id: ids.order, expected_updated_at: 9, notify_party: true, cashier_name: "Ana Kovač", cashier_tax_id: "01234567890" });
  await client.commerce.order.resendCopy({ space_id: spaceId, order_id: ids.order, id: ids.payment, expected_updated_at: 9 });
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body]), [
    ["POST", `/v1/spaces/${spaceId}/orders/${ids.order}/cancel`, { expected_updated_at: 9, notify_party: true, cashier_name: "Ana Kovač", cashier_tax_id: "01234567890" }],
    ["POST", `/v1/spaces/${spaceId}/orders/${ids.order}/resend-copy`, { id: ids.payment, expected_updated_at: 9 }],
  ]);
  await assert.rejects(async () => client.commerce.order.resendCopy({ space_id: spaceId, order_id: ids.order, id: "receipt-1", expected_updated_at: 9 }), TypeError);
  await assert.rejects(async () => client.commerce.order.cancel({ space_id: spaceId, order_id: ids.order, expected_updated_at: 9 }), TypeError);
  assert.equal(calls.length, 2);
});

test("admin market deletion sends the version and answers the market without a default replacement", async (context) => {
  const deleting = { id: ids.market, space_id: spaceId, key: "bih", currency: "bam", tax_mode: "inclusive", payment_option_ids: [], seller: marketSeller(), countries: ["BA"], status: { type: "archived" }, created_at: 1788862720000, updated_at: 1788862721001 };
  const calls = recordFetch(context, () => jsonResponse(deleting, 202));
  assert.deepEqual(await admin().space.market.delete({ space_id: spaceId, id: ids.market, expected_updated_at: 1788862721000 }), deleting);
  assert.deepEqual(calls.map((call) => [call.method, call.href]), [
    ["DELETE", `${baseUrl}/v1/spaces/${spaceId}/markets/${ids.market}?expected_updated_at=1788862721000`],
  ]);
});

test("the unified client has no category surface; picked records are read through collection records", () => {
  const client = createArky({ ...fixedIdFactories, apiUrl: baseUrl });
  assert.equal("category" in client, false);
  assert.equal("category" in client.content, false);
  assert.equal("record" in client.content, false);
  assert.equal(typeof client.content.collectionRecord.get, "function");
});

test("collection lookup uses space paths with no routing headers", async (context) => {
  const calls = recordFetch(context, () => ({ id: ids.form, key: "articles" }));
  const client = createArky({ ...fixedIdFactories, apiUrl: baseUrl });
  await client.content.collection.getByKey({ space_id: spaceId, key: "articles" });
  await client.content.collection.get({ space_id: spaceId, id: ids.form });
  assert.deepEqual(calls.map((call) => call.href), [`${baseUrl}${clientBase}/collections/by-key/articles`, `${baseUrl}${clientBase}/collections/${ids.form}`]);
  for (const call of calls) {
    assert.equal(call.headers.get("x-arky-space-id"), null);
    assert.equal(call.headers.get("x-arky-sales-channel-id"), null);
    assert.equal(call.headers.get("x-arky-locale"), null);
    assert.equal(call.headers.get("authorization"), null);
  }
});

test("admin Product writes carry the app-picked id and version and InventoryLevel reads pass their filters", async (context) => {
  const create = { id: ids.product, key: "canonical-product" };
  const product = { ...create, space_id: spaceId, status: { type: "active" }, created_at: 1, updated_at: 1 };
  const update = { id: ids.product, expected_updated_at: 1, key: "canonical-product-updated", status: { type: "draft" } };
  const inventory = [{ id: ids.variant, space_id: spaceId, inventory_item_id: ids.order, location_id: ids.companyLocation, on_hand: 12, reserved: 13, unavailable: 2, in_inspection: 0, available: -3, created_at: 1, updated_at: 2 }];
  const responses = [product, { ...product, ...update }, { items: inventory, cursor: null }];
  const calls = recordFetch(context, () => responses.shift());
  const client = admin();
  assert.deepEqual(await client.commerce.product.create({ space_id: spaceId, ...create }), product);
  await client.commerce.product.update({ space_id: spaceId, ...update });
  assert.deepEqual(await client.commerce.inventoryLevel.find({ space_id: spaceId, index: "inventory_levels", inventory_item_ids: [ids.order], location_id: ids.companyLocation }), { items: inventory, cursor: null });
  assert.deepEqual(calls.map((call) => [call.method, call.href, call.body]), [
    ["POST", `${baseUrl}/v1/spaces/${spaceId}/products`, create],
    ["PUT", `${baseUrl}/v1/spaces/${spaceId}/products/${ids.product}`, { expected_updated_at: 1, key: update.key, status: update.status }],
    ["POST", `${baseUrl}/v1/spaces/${spaceId}/inventory-levels/query`, { index: "inventory_levels", inventory_item_ids: [ids.order], location_id: ids.companyLocation }],
  ]);
});

test("client variant read carries the exact product and buyer context", async (context) => {
  const calls = recordFetch(context, () => ({}));
  const client = createArky({ ...fixedIdFactories, apiUrl: baseUrl });
  await client.commerce.catalog.getProductVariant({ space_id: spaceId, sales_channel_id: ids.channel, market_id: ids.market, product_id: "lean-product", id: "variant-one", company_location_id: "location-one", include_price: true });
  await client.commerce.catalog.getProductVariant({ space_id: spaceId, sales_channel_id: ids.channel, market_id: ids.market, product_id: "lean-product", id: "variant-one", company_id: "company-one" });
  assert.equal(calls[0].href, `${baseUrl}${clientBase}/catalog-items/products/lean-product/variants/variant-one?sales_channel_id=${ids.channel}&market_id=${ids.market}&company_location_id=location-one&include_price=true`);
  assert.equal(calls[1].href, `${baseUrl}${clientBase}/catalog-items/products/lean-product/variants/variant-one?sales_channel_id=${ids.channel}&market_id=${ids.market}&company_id=company-one`);
  assert.equal(calls[0].headers.get("x-arky-space-id"), null);
  assert.equal(calls[0].headers.get("x-arky-sales-channel-id"), null);
});

test("client cart reads send the recovery credential only in the cart-token header", async (context) => {
  const recoveryToken = "cart-recovery-contract-token";
  const calls = recordFetch(context, () => ({ id: ids.cart }));
  const client = createArky({ ...fixedIdFactories, apiUrl: baseUrl, sessionStorage: visitorStorage() });
  await client.commerce.cart.get(
    { space_id: spaceId, id: ids.cart, token: recoveryToken },
    {
      headers: { "x-arky-cart-token": "caller-cannot-override" },
      params: { token: "unexpected-query-token", cart_token: "unexpected-query-cart-token", include: "summary" },
    },
  );
  assert.equal(calls[0].href, `${baseUrl}${clientBase}/carts/${ids.cart}`);
  assert.equal(calls[0].headers.get("x-arky-cart-token"), recoveryToken);
  assert.equal(calls[0].headers.get("authorization"), `Bearer ${visitorToken}`);
  assert.equal(calls[0].body, null);
  assert.equal(calls[0].href.includes("token"), false);
});

test("client money helpers preserve exact zero, need an explicit locale and reject invalid minor units", () => {
  const client = createArky({ ...fixedIdFactories, apiUrl: baseUrl });
  assert.equal("utils" in client, false);
  const price = { level: { type: "buy", mode: { type: "instant" } }, price_list_id: ids.priceList, price_id: ids.price, tax_mode: "inclusive", unit_price: { amount: 0, currency: "eur" }, compare_at: null, priced_at: 1 };
  assert.equal(getPriceAmount(price), 0);
  assert.equal(formatPrice(price, "it"), formatMinor(0, "eur", "it"));
  assert.notEqual(formatPrice(price, "it"), "");
  assert.equal(getPriceAmount(null), null);
  assert.equal(formatPrice(null, "it"), "");
  assert.equal(getPriceAmount({ ...price, unit_price: { amount: -1, currency: "eur" } }), null);
  assert.equal(getPriceAmount({ ...price, unit_price: { amount: 1.5, currency: "eur" } }), null);
  assert.throws(() => formatMinor(1.5, "EUR", "en"), /safe integer/);
  assert.equal(formatMoney({ amount: 1234, currency: "bam" }, "en-US"), formatMinor(1234, "bam", "en-US"));
});

test("SDK_VERSION equals the package version", async () => {
  const packageJson = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
  assert.equal(SDK_VERSION, packageJson.version);
  assert.equal(SDK_VERSION, "0.46.3");
});

test("recursive storefront declarations never degrade to any", async () => {
  const declaration = await readFile(new URL("../dist/index.d.ts", import.meta.url), "utf8");
  assert.doesNotMatch(declaration, /\/\*elided\*\/ any/);
  assert.doesNotMatch(declaration, /withContext/);
});
