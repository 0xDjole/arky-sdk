import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";
import { recordFetch } from "./helpers/arky-fixtures.mjs";

const tenant = "5f0e7d93-2b46-4c18-9a7d-e1c3b5f82a06";
const provider = "6d8f0a2c-4e5b-4d9f-b1e3-5a7c9e1b3d4f";
const address = "4b6d8f0a-2e3a-4b7d-9f1c-3e5a7b9d1f2a";
const parentProvider = "2c4e6a8b-0d1f-4a3c-8e5b-7d9f1b3c5e7a";
const event = "d8b35cf1-6867-49b0-863d-fdc1a6a6e6dc";

function admin() {
  return createArky({ apiUrl: "https://email-connections.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
}

function notification() {
  return admin().notification;
}

test("a tenant keeps several Resend logins, each read, rekeyed and removed by its id and version", async (context) => {
  const connection = { id: provider, space_id: tenant, type: { type: "resend", webhook_id: "webhook" }, status: "active", created_at: 1, updated_at: 2 };
  const calls = recordFetch(context, (call) => call.method === "DELETE" ? { deleted: true } : call.path.endsWith("/tenant-providers") && call.method === "GET" ? { items: [connection], cursor: null } : connection);
  const api = admin().space.provider;
  assert.deepEqual(await api.find({ space_id: tenant, limit: 10, cursor: "previous" }), { items: [connection], cursor: null });
  assert.deepEqual(await api.get({ space_id: tenant, id: provider }), connection);
  assert.deepEqual(await api.connectResend({ space_id: tenant, id: provider, api_key: "re_first_key", webhook_secret: "whsec_first_secret" }), connection);
  assert.deepEqual(await api.replaceResendKey({ space_id: tenant, id: provider, expected_updated_at: 2, api_key: "re_next_key", webhook_secret: "whsec_next_secret" }), connection);
  assert.deepEqual(await api.delete({ space_id: tenant, id: provider, expected_updated_at: 3 }), { deleted: true });
  const base = `/v1/tenants/${tenant}/tenant-providers`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", base, { limit: "10", cursor: "previous" }, null],
    ["GET", `${base}/${provider}`, {}, null],
    ["POST", `${base}/resend`, {}, { id: provider, api_key: "re_first_key", webhook_secret: "whsec_first_secret" }],
    ["POST", `${base}/resend/${provider}/replace-key`, {}, { expected_updated_at: 2, api_key: "re_next_key", webhook_secret: "whsec_next_secret" }],
    ["DELETE", `${base}/${provider}`, { expected_updated_at: "3" }, null],
  ]);
  await assert.rejects(async () => api.connectResend({ space_id: tenant, id: "resend", api_key: "re_first_key", webhook_secret: "whsec_first_secret" }), TypeError);
  assert.equal(calls.length, 5);
  assert.equal("emailProvider" in notification(), false);
});

test("checking a Resend login's setup is a live read of the webhook Resend must call and every problem found", async (context) => {
  const setup = {
    webhook_address: "https://api.example.test/v1/webhooks/resend",
    events: ["email.sent", "email.delivered", "email.delivery_delayed", "email.bounced", "email.failed", "email.complained", "email.suppressed", "email.received"],
    webhook_id: "wh_resend_1",
    problems: [
      { type: "webhook_missing" },
      { type: "webhook_duplicated", webhook_ids: ["wh_resend_1", "wh_resend_2"] },
      { type: "webhook_secret_mismatch" },
      { type: "webhook_disabled" },
      { type: "webhook_events_missing", events: ["email.suppressed"] },
    ],
  };
  const calls = recordFetch(context, () => setup);
  const api = admin().space.provider;
  assert.deepEqual(await api.checkResendSetup({ space_id: tenant, id: provider }), setup);
  assert.deepEqual(await api.checkResendSetup({ space_id: tenant, id: "connection/one" }), setup);
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `/v1/tenants/${tenant}/tenant-providers/resend/${provider}/setup`, {}, null],
    ["GET", `/v1/tenants/${tenant}/tenant-providers/resend/connection%2Fone/setup`, {}, null],
  ]);
  for (const call of calls) assert.equal(call.url.search, "");
});

test("a Resend login's domains are a live read with their DNS records and capabilities", async (context) => {
  const domains = ["not_started", "pending", "verified", "partially_verified", "partially_failed", "failed", "temporary_failure"].map((status, index) => ({
    id: `domain-${index}`,
    name: `mail${index}.example.test`,
    status,
    records: [{ record: "SPF", status: "verified", type: "TXT", name: "send", value: "v=spf1", priority: null }],
    sending_enabled: index % 2 === 0,
    receiving_enabled: index === 2,
  }));
  const calls = recordFetch(context, () => domains);
  assert.deepEqual(await admin().space.provider.findResendDomains({ space_id: tenant, id: provider }), domains);
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [["GET", `/v1/tenants/${tenant}/tenant-providers/resend/${provider}/domains`]]);
});

test("an email address names its login, is deleted without a version and reports live readiness", async (context) => {
  const record = { id: address, space_id: tenant, provider_id: provider, email: "orders@example.test" };
  const readiness = { sending: { type: "ready" }, receiving: { type: "check_failed", reason: "no_answer" } };
  const parentDomains = [{ provider_id: parentProvider, domain: "shops.example.test" }];
  const calls = recordFetch(context, (call) => call.method === "DELETE" ? true
    : call.path.endsWith("/readiness") ? readiness
    : call.path.endsWith("/parent-domains") ? parentDomains
    : call.path.endsWith("/email-addresses") && call.method === "GET" ? { items: [record], cursor: null } : record);
  const api = notification().emailAddress;
  assert.deepEqual(await api.find({ space_id: tenant, limit: 50 }), { items: [record], cursor: null });
  assert.deepEqual(await api.create({ space_id: tenant, id: address, email: "orders@example.test", provider_id: provider }), record);
  await api.create({ space_id: tenant, id: address, email: "orders@shops.example.test", provider_id: parentProvider });
  assert.deepEqual(await api.get({ space_id: tenant, id: address }), record);
  assert.deepEqual(await api.getReadiness({ space_id: tenant, id: address }), readiness);
  assert.deepEqual(await api.findParentDomains({ space_id: tenant }), parentDomains);
  assert.equal(await api.delete({ space_id: tenant, id: address }), true);
  const base = `/v1/tenants/${tenant}/email-addresses`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", base, { limit: "50" }, null],
    ["POST", base, {}, { id: address, email: "orders@example.test", provider_id: provider }],
    ["POST", base, {}, { id: address, email: "orders@shops.example.test", provider_id: parentProvider }],
    ["GET", `${base}/${address}`, {}, null],
    ["GET", `${base}/${address}/readiness`, {}, null],
    ["GET", `${base}/parent-domains`, {}, null],
    ["DELETE", `${base}/${address}`, {}, null],
  ]);
  await assert.rejects(async () => api.create({ space_id: tenant, id: "orders", email: "orders@example.test", provider_id: parentProvider }), TypeError);
  assert.equal(calls.length, 7);
  assert.deepEqual(Object.keys(api).sort(), ["create", "delete", "find", "findParentDomains", "get", "getReadiness"]);
});

test("sent history lists summaries and reads one message with its rendered preview", async (context) => {
  const summary = {
    id: event,
    type: { type: "member_sign_in_email", message_rule_id: provider, sender_provider_id: address },
    to: "owner@example.test",
    delivery_report: { type: "delivered", at: 3 },
    complained_at: null,
    preview: null,
    send_before: 9,
    status: { type: "sent", provider_email_id: "re_1", sent_at: 2 },
    created_at: 1,
    updated_at: 3,
  };
  const preview = { from_email: "orders@example.test", from_name: "Shop", reply_to_email: "help@example.test", rendered_language: "en", subject: "Order 42" };
  const detail = { ...summary, type: { type: "event_email", message_rule_id: provider, sender_provider_id: address, event_id: "event" }, preview: { ...preview, html: "<p>Thanks</p>", text: "Thanks" } };
  const calls = recordFetch(context, (call) => call.path.endsWith("/query") ? { items: [summary, { ...detail, preview }], cursor: null } : detail);
  const client = admin();
  const api = client.notification.outgoingMessage;
  const page = await api.find({ space_id: tenant, index: "outgoing-messages", type: "tenant_identity_access_invite_email", limit: 2 });
  assert.equal(page.items[1].preview.subject, "Order 42");
  assert.equal("html" in page.items[1].preview, false);
  assert.deepEqual(await api.get({ space_id: tenant, id: event }), detail);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/tenants/${tenant}/outgoing-deliveries/query`, { index: "outgoing-messages", type: "tenant_identity_access_invite_email", limit: 2 }],
    ["GET", `/v1/tenants/${tenant}/outgoing-messages/${event}`, null],
  ]);
});

test("support lists only exhausted mail and retries the exact budget on the original page", async (context) => {
  const record = { job_id: "1733430-job", provider_id: provider, received_at: 1, budget_started_at: 2, attempts: 5 };
  const calls = recordFetch(context, (call) => call.method === "GET" ? { items: [record], cursor: null } : { success: true });
  const api = notification().incomingMail;
  assert.equal("resendEvent" in notification(), false);
  assert.deepEqual(await api.find({ space_id: tenant, cursor: "next" }), { items: [record], cursor: null });
  assert.deepEqual(await api.retry({ space_id: tenant, cursor: "next", job_id: record.job_id, expected_budget_started_at: 2 }), { success: true });
  const base = `/v1/tenants/${tenant}/incoming-mail`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", base, { cursor: "next" }, null],
    ["POST", `${base}/retry`, {}, { cursor: "next", job_id: record.job_id, expected_budget_started_at: 2 }],
  ]);
  await assert.rejects(async () => api.find({ space_id: "tenant" }), TypeError);
  assert.equal(calls.length, 2);
});
