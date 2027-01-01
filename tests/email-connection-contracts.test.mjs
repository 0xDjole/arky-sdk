import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";
import { recordFetch } from "./helpers/arky-fixtures.mjs";

const space = "5f0e7d93-2b46-4c18-9a7d-e1c3b5f82a06";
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

test("a space keeps several Resend logins, each read, rekeyed and removed by its id and version", async (context) => {
  const connection = { id: provider, space_id: space, type: { type: "resend", standard_addresses: { type: "off" } }, status: "active", created_at: 1, updated_at: 2 };
  const calls = recordFetch(context, (call) => call.method === "DELETE" ? { deleted: true } : call.path.endsWith("/space-providers") && call.method === "GET" ? { items: [connection], cursor: null } : connection);
  const api = admin().space.provider;
  assert.deepEqual(await api.find({ space_id: space, limit: 10, cursor: "previous" }), { items: [connection], cursor: null });
  assert.deepEqual(await api.get({ space_id: space, id: provider }), connection);
  assert.deepEqual(await api.connectResend({ space_id: space, id: provider, api_key: "re_first_key", webhook_secret: "whsec_first_secret" }), connection);
  assert.deepEqual(await api.replaceResendKey({ space_id: space, id: provider, expected_updated_at: 2, api_key: "re_next_key", webhook_secret: "whsec_next_secret" }), connection);
  assert.deepEqual(await api.delete({ space_id: space, id: provider, expected_updated_at: 3 }), { deleted: true });
  const base = `/v1/spaces/${space}/space-providers`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", base, { limit: "10", cursor: "previous" }, null],
    ["GET", `${base}/${provider}`, {}, null],
    ["POST", `${base}/resend`, {}, { type: "real", id: provider, api_key: "re_first_key", webhook_secret: "whsec_first_secret" }],
    ["PUT", `${base}/resend/${provider}/secret`, {}, { expected_updated_at: 2, api_key: "re_next_key", webhook_secret: "whsec_next_secret" }],
    ["DELETE", `${base}/${provider}`, { expected_updated_at: "3" }, null],
  ]);
  await assert.rejects(async () => api.connectResend({ space_id: space, id: "resend", api_key: "re_first_key", webhook_secret: "whsec_first_secret" }), TypeError);
  assert.equal(calls.length, 5);
  assert.equal("emailProvider" in notification(), false);
  assert.equal("checkResendSetup" in api, false);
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
  assert.deepEqual(await admin().space.provider.findResendDomains({ space_id: space, id: provider }), domains);
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [["GET", `/v1/spaces/${space}/space-providers/resend/${provider}/domains`]]);
});

test("an email address names its login and that login's state, is deleted at the version read and reports live readiness", async (context) => {
  const record = { id: address, space_id: space, provider_id: provider, email: "orders@example.test", delegated: false, status: "active", updated_at: 7 };
  const readiness = { sending: { type: "ready" }, receiving: { type: "check_failed", reason: "no_answer" } };
  const parentDomains = [{ provider_id: parentProvider, domain: "shops.example.test" }];
  const calls = recordFetch(context, (call) => call.method === "DELETE" ? true
    : call.path.endsWith("/readiness") ? readiness
    : call.path.endsWith("/parent-domains") ? parentDomains
    : call.path.endsWith("/email-addresses") && call.method === "GET" ? { items: [record], cursor: null } : record);
  const api = notification().emailAddress;
  assert.deepEqual(await api.find({ space_id: space, limit: 50 }), { items: [record], cursor: null });
  assert.deepEqual(await api.create({ space_id: space, id: address, email: "orders@example.test", provider_id: provider }), record);
  await api.create({ space_id: space, id: address, email: "orders@shops.example.test", provider_id: parentProvider });
  assert.deepEqual(await api.get({ space_id: space, id: address }), record);
  assert.deepEqual(await api.getReadiness({ space_id: space, id: address }), readiness);
  assert.deepEqual(await api.findParentDomains({ space_id: space }), parentDomains);
  assert.equal(await api.delete({ space_id: space, id: address, expected_updated_at: record.updated_at }), true);
  const base = `/v1/spaces/${space}/email-addresses`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", base, { limit: "50" }, null],
    ["POST", base, {}, { id: address, email: "orders@example.test", provider_id: provider }],
    ["POST", base, {}, { id: address, email: "orders@shops.example.test", provider_id: parentProvider }],
    ["GET", `${base}/${address}`, {}, null],
    ["GET", `${base}/${address}/readiness`, {}, null],
    ["GET", `${base}/parent-domains`, {}, null],
    ["DELETE", `${base}/${address}`, { expected_updated_at: "7" }, null],
  ]);
  await assert.rejects(async () => api.create({ space_id: space, id: "orders", email: "orders@example.test", provider_id: parentProvider }), TypeError);
  assert.equal(calls.length, 7);
  assert.deepEqual(Object.keys(api).sort(), ["create", "delete", "find", "findParentDomains", "get", "getReadiness"]);
});

test("sent history lists summaries and reads one message with its rendered preview", async (context) => {
  const summary = {
    id: event,
    space_id: space,
    source: { type: "automation", automation_id: provider, trigger_node_id: provider, automation_node_id: provider, run: { type: "none" } },
    order_ref: { type: "none" },
    lane: { type: "urgent" },
    type: { type: "email", sender_provider_id: address, suppression: { type: "bypass" }, inbound_replies: { type: "ignore" } },
    to: "owner@example.test",
    delivery_report: { type: "delivered", at: 3 },
    complained_at: null,
    preview: null,
    send_before: 9,
    status: { type: "sent", provider_email_id: "re_1", at: 2 },
    created_at: 1,
    updated_at: 3,
  };
  const preview = { from_email: "orders@example.test", from_name: "Shop", reply_to_email: "help@example.test", rendered_language: "en", subject: "Order 42" };
  const detail = { ...summary, preview: { ...preview, html: "<p>Thanks</p>", text: "Thanks" } };
  const calls = recordFetch(context, (call) => call.path.endsWith("/query") ? { items: [summary, { ...detail, preview }], cursor: null } : detail);
  const client = admin();
  const api = client.notification.message;
  const page = await api.find({ space_id: space, index: "messages", type: "email", limit: 2 });
  assert.equal(page.items[1].preview.subject, "Order 42");
  assert.equal("html" in page.items[1].preview, false);
  assert.deepEqual(await api.get({ space_id: space, id: event }), detail);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${space}/messages/query`, { index: "messages", type: "email", limit: 2 }],
    ["GET", `/v1/spaces/${space}/messages/${event}`, null],
  ]);
  for (const gone of ["outgoingMessage", "resendEvent", "incomingMail"]) assert.equal(gone in client.notification, false, gone);
});
