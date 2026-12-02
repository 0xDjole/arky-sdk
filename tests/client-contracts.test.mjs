import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { ArkyApiError, ArkyNetworkError, createAdmin, SDK_VERSION } from "../dist/index.js";
import { createStorefront, formatMinor, formatMoney, formatPrice, getPriceAmount } from "../dist/storefront.js";
import { apiUrl as baseUrl, fixedIdFactories, ids, jsonResponse, storefrontIdentity, recordFetch, visitorStorage, visitorToken } from "./helpers/arky-fixtures.mjs";

const tenantId = ids.tenant;
const otherTenantId = ids.otherTenant;
const sessionId = "7f2a5c90-1d64-4e38-b9a7-0c3e8f6d2b15";
const pendingSessionId = "3c8e1a64-7b29-4d05-9f3e-2a6c8b0d4e17";

function admin() {
  return createAdmin({ apiUrl: baseUrl, memberToken: "arky_mt_ttttttttttttttttttttttttttttttttttttttttttA" });
}

function issued(overrides = {}) {
  return {
    id: sessionId,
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

test("Admin reads need no Market or Tenant context and invent none", async (context) => {
  const calls = recordFetch(context, () => ({ id: tenantId }));
  const client = admin();
  for (const removed of ["getMarket", "setMarket", "getTenantId", "setTenantId", "getLocale", "setLocale"]) {
    assert.equal(removed in client, false, removed);
  }
  await client.tenant.get({ id: tenantId });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].href, `${baseUrl}/v1/tenants/${tenantId}`);
  for (const header of ["x-arky-market", "x-arky-locale", "x-arky-tenant-id", "x-arky-sales-channel-id"]) {
    assert.equal(calls[0].headers.has(header), false, header);
  }
});

test("emails and webhook posts are both outgoing messages, found by type, and keep their public delivery states", async (context) => {
  const email = { id: ids.payment, type: { type: "order_created_resend_email", message_rule_id: ids.credit, email_address_id: ids.paymentOption, order_id: ids.order }, to: "buyer@example.test", delivery_report: null, complained_at: null, preview: null, send_before: null, status: { type: "waiting" }, created_at: 1, updated_at: 1 };
  const webhook = { id: ids.credit, type: { type: "webhook", tenant_id: tenantId, message_rule_id: ids.form, event_id: ids.submission, event_type: "order.created" }, to: "https://events.example.test/hook", delivery_report: null, complained_at: null, preview: null, send_before: null, status: { type: "webhook_acknowledged", at: 2 }, created_at: 1, updated_at: 2 };
  const responses = [{ items: [email], cursor: null }, email, { items: [webhook], cursor: null }];
  const calls = recordFetch(context, () => responses.shift());
  const client = admin();
  assert.deepEqual((await client.notification.outgoingMessage.find({ tenant_id: tenantId, to: email.to, type: "order_created_resend_email", order_id: ids.order, limit: 25 })).items, [email]);
  assert.deepEqual(await client.notification.outgoingMessage.get({ tenant_id: tenantId, id: email.id }), email);
  assert.deepEqual((await client.notification.outgoingMessage.find({ tenant_id: tenantId, type: "webhook" })).items, [webhook]);
  assert.deepEqual(calls.map((call) => [call.method, call.href, call.body]), [
    ["GET", `${baseUrl}/v1/tenants/${tenantId}/outgoing-messages?to=buyer%40example.test&type=order_created_resend_email&order_id=${ids.order}&limit=25`, null],
    ["GET", `${baseUrl}/v1/tenants/${tenantId}/outgoing-messages/${email.id}`, null],
    ["GET", `${baseUrl}/v1/tenants/${tenantId}/outgoing-messages?type=webhook`, null],
  ]);
  assert.equal("outgoingWebhook" in client.notification, false);
  assert.equal("find" in client.notification, false);
  assert.equal("outgoingEmail" in client.notification, false);
  assert.equal("stop" in client.notification.outgoingMessage, false);
});

test("admin code login activates the same pending member session and remembers the email it was asked for", async (context) => {
  const responses = [{ session_id: pendingSessionId, verification_expires_at: 900 }, issued()];
  const calls = recordFetch(context, () => responses.shift());
  const client = createAdmin({ apiUrl: baseUrl });
  const pending = await client.member.auth.requestCode({ session_id: pendingSessionId, email: "operator@example.test", network_id: ids.network, language: "bs" });
  const verified = await client.member.auth.verify({ session_id: pending.session_id, network_id: ids.network, code: "123456" });
  assert.equal(verified.id, sessionId);
  assert.equal("scope" in verified, false);
  assert.deepEqual(client.session, { id: sessionId, email: "operator@example.test" });
  assert.equal(client.isAuthenticated, true);
  assert.deepEqual(calls.map((call) => [call.method, call.href, call.body]), [
    ["POST", `${baseUrl}/v1/auth/code`, { session_id: pendingSessionId, email: "operator@example.test", network_id: ids.network, language: "bs" }],
    ["POST", `${baseUrl}/v1/auth/verify`, { network_id: ids.network, session_id: pendingSessionId, code: "123456" }],
  ]);
});

test("platform sign-in sends its own code and verify bodies and keeps the verified member session", async (context) => {
  const responses = [{ session_id: pendingSessionId, verification_expires_at: 900 }, issued()];
  const calls = recordFetch(context, () => responses.shift());
  const client = createAdmin({ apiUrl: baseUrl });
  const pending = await client.member.auth.requestPlatformCode({ session_id: pendingSessionId, email: "platform@example.test", language: "en" });
  const verified = await client.member.auth.verifyPlatform({ session_id: pending.session_id, code: "123456" });
  assert.equal(verified.id, sessionId);
  assert.deepEqual(client.session, { id: sessionId, email: "platform@example.test" });
  assert.equal(client.isAuthenticated, true);
  assert.deepEqual(calls.map((call) => [call.method, call.href, call.body]), [
    ["POST", `${baseUrl}/v1/platform/auth/code`, { session_id: pendingSessionId, email: "platform@example.test", language: "en" }],
    ["POST", `${baseUrl}/v1/platform/auth/verify`, { session_id: pendingSessionId, code: "123456" }],
  ]);
  await assert.rejects(async () => client.member.auth.requestPlatformCode({ session_id: "pending", email: "platform@example.test", language: "en" }), TypeError);
  assert.equal(calls.length, 2);
});

test("Tenant invitation login names its Tenant and wraps the platform-wide pending member session", async (context) => {
  const responses = [{ session_id: pendingSessionId, verification_expires_at: 900 }, issued({ id: "0b8e4d27-5f13-4a69-9c2e-7d1a6f3b8e40" })];
  const calls = recordFetch(context, () => responses.shift());
  const client = createAdmin({ apiUrl: baseUrl });
  const pending = await client.member.auth.requestCode({ session_id: pendingSessionId, email: "invitee@example.test", tenant_id: otherTenantId, language: "bs" });
  const verified = await client.member.auth.verify({ session_id: pending.session_id, code: "123456", tenant_id: otherTenantId });
  assert.equal(verified.id, "0b8e4d27-5f13-4a69-9c2e-7d1a6f3b8e40");
  await assert.rejects(async () => client.member.auth.requestCode({ session_id: pendingSessionId, email: "invitee@example.test", tenant_id: "tenant-invitation-contract", language: "bs" }), TypeError);
  await assert.rejects(async () => client.member.auth.verify({ session_id: "pending", code: "123456", tenant_id: "" }), TypeError);
  assert.deepEqual(calls.map((call) => [call.method, call.href, call.body]), [
    ["POST", `${baseUrl}/v1/tenants/${otherTenantId}/auth/code`, { session_id: pendingSessionId, email: "invitee@example.test", language: "bs" }],
    ["POST", `${baseUrl}/v1/tenants/${otherTenantId}/auth/verify`, { session_id: pendingSessionId, code: "123456" }],
  ]);
});

test("admin refresh rotates only the current member session", async (context) => {
  const responses = [issued({ access_token: "access-previous", refresh_token: "refresh-previous" }), issued({ access_token: "access-rotated", refresh_token: "refresh-rotated", updated_at: 1000 })];
  const calls = recordFetch(context, () => responses.shift());
  const client = createAdmin({ apiUrl: baseUrl });
  await client.member.auth.verify({ session_id: "pending-session", code: "123456", tenant_id: tenantId });
  await assert.rejects(client.member.auth.refresh({ refresh_token: "refresh-unknown" }), /member session changed/);
  assert.equal(calls.length, 1);
  const result = await client.member.auth.refresh({ refresh_token: "refresh-previous" });
  assert.equal(result.access_token, "access-rotated");
  assert.equal(result.authenticated_at, 20);
  assert.deepEqual(client.session, { id: sessionId, email: undefined });
  assert.deepEqual(calls.map((call) => [call.method, call.href, call.body]), [
    ["POST", `${baseUrl}/v1/tenants/${tenantId}/auth/verify`, { session_id: "pending-session", code: "123456" }],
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
    admin().member.auth.requestCode({ session_id: pendingSessionId, email: "invalid", network_id: ids.network, language: "en" }, { onError: (failure) => { errorContext = failure; } }),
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
  await assert.rejects(admin().member.auth.requestCode({ session_id: pendingSessionId, email: "invalid", network_id: ids.network, language: "en" }), (error) => {
    assert.deepEqual(error.validationErrors, [{ field: "email", error: "" }]);
    assert.equal(JSON.stringify(error.validationErrors).includes("GENERAL."), false);
    return true;
  });
});

test("the Server's configured limits decide a query's field count and length, and a structured value over 32 KiB is refused before sending", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: null }));
  const client = admin();
  const fields = Object.fromEntries(Array.from({ length: 129 }, (_, index) => [`field_${index}`, String(index)]));
  await client.eshop.promotion.find({ tenant_id: tenantId, ...fields });
  assert.equal(calls.length, 1);
  assert.equal([...calls[0].url.searchParams.keys()].length, 129);
  assert.equal(calls[0].url.searchParams.get("field_128"), "128");
  const long = "q".repeat(64 * 1024 + 1);
  await client.content.collection.find({ tenant_id: tenantId, query: long });
  assert.equal(calls.length, 2);
  assert.equal(calls[1].url.searchParams.get("query"), long);
  assert.ok(calls[1].url.search.length > 64 * 1024);
  const structured = Array.from({ length: 1000 }, (_, index) => `${String(index).padStart(4, "0")}${"x".repeat(36)}`);
  assert.ok(new TextEncoder().encode(JSON.stringify(structured)).length > 32 * 1024);
  await assert.rejects(async () => client.content.collection.find({ tenant_id: tenantId, ids: structured }), {
    name: "TypeError",
    message: "Structured query field ids exceeds 32 KiB",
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
    await assert.rejects(admin().tenant.update({ id: tenantId, expected_updated_at: 1, name: "Proxy" }, { onError: (failure) => contexts.push(failure) }), (error) => {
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
  recordFetch(context, () => jsonResponse({ message: "The tenant changed", error: "GENERAL.CONFLICT", status_code: 409, validation_errors: [] }, 409));
  await assert.rejects(admin().member.getMe(), (error) => {
    assert.equal(error instanceof ArkyApiError, true);
    assert.equal(error.code, "GENERAL.CONFLICT");
    assert.equal(error.message, "The tenant changed");
    assert.equal(error.statusCode, 409);
    return true;
  });
});

test("Tenant create carries the app-picked id, its languages, first market and channel; update carries the version", async (context) => {
  const tenant = { id: tenantId, name: "Client Contract", timezone: "Europe/Sarajevo", languages: ["en", "bs"], type: { type: "live", identity_id: ids.member, network_id: ids.network }, status: { type: "active" }, email_sending: { type: "allowed" }, invoicing: { type: "none" }, created_at: 1, updated_at: 1 };
  const calls = recordFetch(context, () => tenant);
  const create = {
    id: tenantId,
    type: { type: "live", network_id: ids.network, plan: { type: "free", plan_id: ids.plan }, owner: { type: "email", email: "owner@example.test", language: "bs" } },
    name: "Client Contract",
    timezone: "Europe/Sarajevo",
    languages: ["en", "bs"],
    location_address: { country: "BA", city: "Sarajevo", postal_code: "71000", street1: "1 Contract Way" },
    market: { key: "bih", currency: "bam", tax_mode: "inclusive" },
    sales_channel: { key: "web" },
  };
  assert.deepEqual(await admin().tenant.create(create), tenant);
  await admin().tenant.update({ id: tenantId, expected_updated_at: 1, name: "Client Contract", languages: ["bs"] });
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body]), [
    ["POST", "/v1/tenants", create],
    ["PUT", `/v1/tenants/${tenantId}`, { expected_updated_at: 1, name: "Client Contract", languages: ["bs"] }],
  ]);
  await assert.rejects(async () => admin().tenant.update({ id: "tenant/a?b", expected_updated_at: 1 }), TypeError);
  await assert.rejects(async () => admin().tenant.create({ ...create, id: undefined }), TypeError);
  assert.equal(calls.length, 2);
});

test("Tenant deletion request names the confirmation and version and answers the tenant marked deleting", async (context) => {
  const deleting = { id: tenantId, status: { type: "deleting" }, updated_at: 3 };
  const calls = recordFetch(context, () => jsonResponse(deleting, 202));
  assert.deepEqual(await admin().tenant.requestDeletion({ id: tenantId, confirmation: "Client Contract", expected_updated_at: 2 }), deleting);
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body]), [
    ["POST", `/v1/tenants/${tenantId}/deletion`, { confirmation: "Client Contract", expected_updated_at: 2 }],
  ]);
});

test("Tenant locations and webhook rules carry app-picked ids and versions; a webhook rule's test answers its outgoing post", async (context) => {
  const address = { street1: "1 Contract Way", city: "Sarajevo", postal_code: "71000", country: "BA" };
  const calls = recordFetch(context, () => ({}));
  const client = admin();
  await client.tenant.location.create({ tenant_id: tenantId, id: ids.companyLocation, key: "main", address, timezone: "Europe/Sarajevo" });
  await client.tenant.location.update({ tenant_id: tenantId, id: ids.companyLocation, expected_updated_at: 4, status: { type: "archived" } });
  await client.tenant.location.delete({ tenant_id: tenantId, id: ids.companyLocation, expected_updated_at: 5 });
  const webhook = { type: "webhook", tenant_id: tenantId, url: "https://events.example.test/hook", events: [{ type: "user.updated" }, { type: "form_submission.created", forms: { form_ids: [ids.form, ids.submission] } }, { type: "package_member.activated" }], headers: {}, secret: "s".repeat(32) };
  await client.notification.messageRule.create({ tenant_id: tenantId, id: ids.form, name: "Events", type: webhook, status: "paused" });
  await client.notification.messageRule.update({ tenant_id: tenantId, id: ids.form, expected_updated_at: 6, name: "Events", type: webhook, status: "active" });
  await client.notification.messageRule.test({ tenant_id: tenantId, message_rule_id: ids.form, id: ids.submission, language: "en", wording: "main" });
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.query, call.body]), [
    ["POST", `/v1/tenants/${tenantId}/locations`, {}, { id: ids.companyLocation, key: "main", address, timezone: "Europe/Sarajevo" }],
    ["PUT", `/v1/tenants/${tenantId}/locations/${ids.companyLocation}`, {}, { expected_updated_at: 4, status: { type: "archived" } }],
    ["DELETE", `/v1/tenants/${tenantId}/locations/${ids.companyLocation}`, { expected_updated_at: "5" }, null],
    ["POST", `/v1/tenants/${tenantId}/message-rules`, {}, { id: ids.form, name: "Events", type: webhook, status: "paused" }],
    ["PUT", `/v1/tenants/${tenantId}/message-rules/${ids.form}`, {}, { expected_updated_at: 6, name: "Events", type: webhook, status: "active" }],
    ["POST", `/v1/tenants/${tenantId}/message-rules/${ids.form}/test`, {}, { id: ids.submission, language: "en", wording: "main" }],
  ]);
  await assert.rejects(async () => client.notification.messageRule.test({ tenant_id: tenantId, message_rule_id: ids.form, id: "test-1", language: "en", wording: "main" }), TypeError);
  assert.equal("webhook" in client.tenant, false);
  assert.equal(calls.length, 6);
});

test("a market holds its ordered payment options and changes them with one PUT and the version", async (context) => {
  const stripe = {
    id: ids.paymentOption, tenant_id: tenantId, key: "card", blocks: [], status: "active", created_at: 1, updated_at: 2,
    type: { type: "stripe", account_id: "acct_merchant", livemode: false, publishable_key: "pk_test_merchant", charges_enabled: true, account_checked_at: 2, webhook: { type: "not_configured" } },
  };
  const cash = { id: ids.otherPaymentOption, tenant_id: tenantId, key: "cash", blocks: [], status: "active", created_at: 1, updated_at: 1, type: { type: "cash_on_delivery" } };
  const market = { id: ids.market, tenant_id: tenantId, key: "bih", currency: "bam", tax_mode: "inclusive", payment_option_ids: [], status: { type: "active" }, created_at: 1, updated_at: 1 };
  const calls = recordFetch(context, (call) => call.path.endsWith("/payment-options") ? { items: [cash, stripe], cursor: null } : market);
  const client = admin();
  const options = await client.tenant.paymentOption.find({ tenant_id: tenantId });
  assert.equal(options.items[0].type.type, "cash_on_delivery");
  assert.equal(options.items[1].type.charges_enabled, true);
  assert.equal(options.items[1].type.account_id, "acct_merchant");
  await client.tenant.market.create({ tenant_id: tenantId, id: ids.market, key: "bih", currency: "bam", tax_mode: "inclusive" });
  await client.tenant.market.update({ tenant_id: tenantId, id: ids.market, expected_updated_at: 1, payment_option_ids: [ids.paymentOption, ids.otherPaymentOption] });
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body]), [
    ["GET", `/v1/tenants/${tenantId}/payment-options`, null],
    ["POST", `/v1/tenants/${tenantId}/markets`, { id: ids.market, key: "bih", currency: "bam", tax_mode: "inclusive" }],
    ["PUT", `/v1/tenants/${tenantId}/markets/${ids.market}`, { expected_updated_at: 1, payment_option_ids: [ids.paymentOption, ids.otherPaymentOption] }],
  ]);
  for (const removed of ["marketPaymentOption", "marketZone", "paymentTerms"]) assert.equal(removed in client.tenant, false, removed);
});

test("admin Order reads by user and cancels product units under the app's credit id, resending it on retry", async (context) => {
  let failFirst = true;
  const calls = recordFetch(context, (call) => {
    if (call.method === "GET") return { items: [], cursor: null };
    if (failFirst) {
      failFirst = false;
      return jsonResponse({ message: "Response unavailable", status_code: 503 }, 503);
    }
    return { id: ids.order };
  });
  const client = admin();
  await client.eshop.order.find({ tenant_id: tenantId, identity_id: ids.user });
  const request = { tenant_id: otherTenantId, order_id: "order/one", line_item_id: "line/one", credit_id: ids.credit, expected_updated_at: 1789990000000, notify_user: false, units: [{ first_unit: 1, quantity: 2 }, { first_unit: 5, quantity: 1 }] };
  await assert.rejects(client.eshop.order.cancelProductItem(request), (error) => error.statusCode === 503);
  assert.deepEqual(await client.eshop.order.cancelProductItem(request), { id: ids.order });
  assert.equal(calls.length, 3);
  assert.deepEqual(calls[1].body, calls[2].body);
  assert.deepEqual(calls.map((call) => [call.method, call.href, call.body]), [
    ["GET", `${baseUrl}/v1/tenants/${tenantId}/orders?identity_id=${ids.user}`, null],
    ["POST", `${baseUrl}/v1/tenants/${otherTenantId}/orders/order%2Fone/product-items/line%2Fone/cancel`, { credit_id: ids.credit, expected_updated_at: 1789990000000, notify_user: false, units: request.units }],
    ["POST", `${baseUrl}/v1/tenants/${otherTenantId}/orders/order%2Fone/product-items/line%2Fone/cancel`, { credit_id: ids.credit, expected_updated_at: 1789990000000, notify_user: false, units: request.units }],
  ]);
  await assert.rejects(async () => client.eshop.order.cancelProductItem({ ...request, credit_id: "cancellation-command" }), TypeError);
  await assert.rejects(async () => client.eshop.order.cancelProductItem({ ...request, tenant_id: "tenant/one" }), TypeError);
  await assert.rejects(async () => client.eshop.order.cancelProductItem({ ...request, notify_user: undefined }), TypeError);
  assert.equal(calls.length, 3);
  for (const removed of ["getProducts", "getDigitalProducts", "cancelProduct", "paymentAction"]) {
    assert.equal(removed in client.eshop.order, false, removed);
  }
  assert.equal("paymentAction" in client.eshop.cart, false);
  for (const action of ["update", "correctDeliveryAddress", "rescheduleBookingItem", "resumePayment"]) assert.equal(typeof client.eshop.order[action], "function", action);
});

test("a pending order is cancelled with the version and a receipt is resent under the app's notification id", async (context) => {
  const calls = recordFetch(context, () => ({ id: ids.order }));
  const client = admin();
  await client.eshop.order.cancel({ tenant_id: tenantId, order_id: ids.order, expected_updated_at: 9, notify_user: true });
  await client.eshop.order.resendReceipt({ tenant_id: tenantId, order_id: ids.order, id: ids.payment, expected_updated_at: 9 });
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body]), [
    ["POST", `/v1/tenants/${tenantId}/orders/${ids.order}/cancel`, { expected_updated_at: 9, notify_user: true }],
    ["POST", `/v1/tenants/${tenantId}/orders/${ids.order}/resend-receipt`, { id: ids.payment, expected_updated_at: 9 }],
  ]);
  await assert.rejects(async () => client.eshop.order.resendReceipt({ tenant_id: tenantId, order_id: ids.order, id: "receipt-1", expected_updated_at: 9 }), TypeError);
  await assert.rejects(async () => client.eshop.order.cancel({ tenant_id: tenantId, order_id: ids.order, expected_updated_at: 9 }), TypeError);
  assert.equal(calls.length, 2);
});

test("admin market deletion sends the version and answers the market marked deleting without a default replacement", async (context) => {
  const deleting = { id: ids.market, status: { type: "deleting" }, updated_at: 1788862721001 };
  const calls = recordFetch(context, () => jsonResponse(deleting, 202));
  assert.deepEqual(await admin().tenant.market.delete({ tenant_id: tenantId, id: ids.market, expected_updated_at: 1788862721000 }), deleting);
  assert.deepEqual(calls.map((call) => [call.method, call.href]), [
    ["DELETE", `${baseUrl}/v1/tenants/${tenantId}/markets/${ids.market}?expected_updated_at=1788862721000`],
  ]);
});

test("Category is top-level on both clients", () => {
  const storefront = createStorefront(storefrontIdentity, { visitorIdentity: { identity_id: "6c1f4e2a-9b37-4d85-a0c6-2e7b9d1f3a58", session_id: "8f2b6d41-3c95-4e07-b1a8-7d4c0e9f2b63" }, ...fixedIdFactories, apiUrl: baseUrl });
  assert.equal("category" in admin().content, false);
  assert.equal("category" in storefront.content, false);
  assert.equal(typeof admin().category.find, "function");
  assert.equal(typeof storefront.category.get, "function");
});

test("storefront collection lookup uses a keyless route with the tenant, sales-channel and locale headers", async (context) => {
  const calls = recordFetch(context, () => ({ id: "collection-contract", key: "articles" }));
  const storefront = createStorefront(storefrontIdentity, { visitorIdentity: { identity_id: "6c1f4e2a-9b37-4d85-a0c6-2e7b9d1f3a58", session_id: "8f2b6d41-3c95-4e07-b1a8-7d4c0e9f2b63" }, ...fixedIdFactories, apiUrl: baseUrl, locale: "en" });
  await storefront.content.collection.getByKey({ key: "articles" });
  await storefront.content.collection.get({ id: ids.form });
  assert.deepEqual(calls.map((call) => call.href), [`${baseUrl}/v1/storefront/collections/by-key/articles`, `${baseUrl}/v1/storefront/collections/${ids.form}`]);
  for (const call of calls) {
    assert.equal(call.headers.get("x-arky-tenant-id"), storefrontIdentity.tenantId);
    assert.equal(call.headers.get("x-arky-sales-channel-id"), storefrontIdentity.salesChannelId);
    assert.equal(call.headers.get("x-arky-locale"), "en");
    assert.equal(call.headers.get("authorization"), null);
  }
});

test("admin Product writes carry the app-picked id and version and InventoryLevel reads pass their filters", async (context) => {
  const create = { id: ids.product, key: "canonical-product", slugs: { en: "canonical-product" }, blocks: [{ id: "name-contract", key: "name", type: "localized_text", value: { en: "Product" } }], categories: [] };
  const product = { ...create, tenant_id: tenantId, status: { type: "active" }, created_at: 1, updated_at: 1 };
  const update = { id: ids.product, expected_updated_at: 1, slugs: { en: "canonical-product-updated" }, status: { type: "draft" } };
  const inventory = [{ id: ids.variant, tenant_id: tenantId, inventory_item_id: ids.order, tenant_location_id: ids.companyLocation, on_hand: 12, reserved: 13, set_aside: 2, available: -3, created_at: 1, updated_at: 2 }];
  const responses = [product, { ...product, ...update }, { items: inventory, cursor: null }];
  const calls = recordFetch(context, () => responses.shift());
  const client = admin();
  assert.deepEqual(await client.eshop.product.create({ tenant_id: tenantId, ...create }), product);
  await client.eshop.product.update({ tenant_id: tenantId, ...update });
  assert.deepEqual(await client.eshop.inventoryLevel.find({ tenant_id: tenantId, inventory_item_ids: [ids.order], tenant_location_id: ids.companyLocation }), { items: inventory, cursor: null });
  assert.deepEqual(calls.map((call) => [call.method, call.href, call.body]), [
    ["POST", `${baseUrl}/v1/tenants/${tenantId}/products`, create],
    ["PUT", `${baseUrl}/v1/tenants/${tenantId}/products/${ids.product}`, { expected_updated_at: 1, slugs: update.slugs, status: update.status }],
    ["GET", `${baseUrl}/v1/tenants/${tenantId}/inventory-levels?inventory_item_ids=${encodeURIComponent(JSON.stringify([ids.order]))}&tenant_location_id=${ids.companyLocation}`, null],
  ]);
});

test("storefront variant read carries the exact product and buyer context", async (context) => {
  const calls = recordFetch(context, () => ({}));
  const storefront = createStorefront(storefrontIdentity, { visitorIdentity: { identity_id: "6c1f4e2a-9b37-4d85-a0c6-2e7b9d1f3a58", session_id: "8f2b6d41-3c95-4e07-b1a8-7d4c0e9f2b63" }, ...fixedIdFactories, apiUrl: baseUrl, locale: "en" });
  await storefront.eshop.productVariant.get({ product_id: "lean-product", id: "variant-one", package_id: ids.package, company_location_id: "location-one", include_price: true });
  await storefront.eshop.productVariant.get({ product_id: "lean-product", id: "variant-one", package_id: ids.package, company_id: "company-one" });
  assert.equal(calls[0].href, `${baseUrl}/v1/storefront/products/lean-product/variants/variant-one?package_id=${ids.package}&company_location_id=location-one&include_price=true`);
  assert.equal(calls[1].href, `${baseUrl}/v1/storefront/products/lean-product/variants/variant-one?package_id=${ids.package}&company_id=company-one`);
  assert.equal(calls[0].headers.get("x-arky-tenant-id"), storefrontIdentity.tenantId);
    assert.equal(calls[0].headers.get("x-arky-sales-channel-id"), storefrontIdentity.salesChannelId);
});

test("storefront cart reads send the recovery credential only in the cart-token header", async (context) => {
  const recoveryToken = "cart-recovery-contract-token";
  const calls = recordFetch(context, () => ({ id: ids.cart }));
  const storefront = createStorefront(storefrontIdentity, { visitorIdentity: { identity_id: "6c1f4e2a-9b37-4d85-a0c6-2e7b9d1f3a58", session_id: "8f2b6d41-3c95-4e07-b1a8-7d4c0e9f2b63" }, ...fixedIdFactories, apiUrl: baseUrl, sessionStorage: visitorStorage() });
  await storefront.eshop.cart.get(
    { id: ids.cart, token: recoveryToken },
    {
      headers: { "x-arky-cart-token": "caller-cannot-override" },
      params: { token: "unexpected-query-token", cart_token: "unexpected-query-cart-token", include: "summary" },
    },
  );
  assert.equal(calls[0].href, `${baseUrl}/v1/storefront/carts/${ids.cart}`);
  assert.equal(calls[0].headers.get("x-arky-cart-token"), recoveryToken);
  assert.equal(calls[0].headers.get("authorization"), `Bearer ${visitorToken}`);
  assert.equal(calls[0].body, null);
  assert.equal(calls[0].href.includes("token"), false);
});

test("storefront money helpers preserve exact zero, need an explicit locale and reject invalid minor units", () => {
  const storefront = createStorefront(storefrontIdentity, { visitorIdentity: { identity_id: "6c1f4e2a-9b37-4d85-a0c6-2e7b9d1f3a58", session_id: "8f2b6d41-3c95-4e07-b1a8-7d4c0e9f2b63" }, ...fixedIdFactories, apiUrl: baseUrl, market: "ita" });
  assert.equal("utils" in storefront, false);
  assert.equal("utils" in admin(), false);
  const price = { price_id: ids.price, tax_mode: "inclusive", unit_price: { amount: 0, currency: "eur" }, compare_at: null, priced_at: 1 };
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
  assert.equal(SDK_VERSION, "0.26.153");
});

test("recursive storefront declarations never degrade to any", async () => {
  const declaration = await readFile(new URL("../dist/index.d.ts", import.meta.url), "utf8");
  assert.doesNotMatch(declaration, /\/\*elided\*\/ any/);
  assert.doesNotMatch(declaration, /withContext/);
});
