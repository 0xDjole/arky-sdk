import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";

const tenant = "5f0e7d93-2b46-4c18-9a7d-e1c3b5f82a06";
const networkTenant = "2d4f6a8c-0e1b-4c3d-8f5a-7b9c1d3e5f60";
const rule = "3a5c7e9b-1d2f-4a6c-8e0b-2d4f6a8c0e1f";
const phoneRule = "9b1d3f5a-7c2e-4a8b-b0d2-6f8a0c2e4b6d";
const address = "4b6d8f0a-2e3a-4b7d-9f1c-3e5a7b9d1f2a";
const replyAddress = "8e0a2c4e-6b7d-4f9a-b1c3-5d7f9b1d3f5a";
const testMessage = "1a5c8e27-4b39-4d60-a2f7-9e3d0c6b5a18";
const access = "5b7e2c94-1d38-4f60-a9e5-3c8d0f2b6a17";
const desk = "6c8e0a2c-4e5b-4d9f-b1e3-5a7c9e1b3d4f";
const content = { en: { subject: "Order {{order.number}}", preheader: null, html: "<p>Thanks</p>", text: "Thanks" } };
const email = { sender_provider_id: address, from_name: "Shop", reply_to_provider_id: replyAddress, default_language: "en", content };
const phone = { channels: [{ type: "sms", text: "See you at {{booking.starts_at}}" }] };

function setup(context, respond = () => ({})) {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init) => {
    const call = { url: new URL(url), method: init.method, body: init.body ? JSON.parse(init.body) : undefined };
    calls.push(call);
    return new Response(JSON.stringify(respond(call)), { headers: { "content-type": "application/json" } });
  });
  return { client: createArky({ apiUrl: "https://rules.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" }), calls };
}

test("message rule query filters by type and the starters carry their wording and the fields they may print", async (context) => {
  const starter = { type: "order_confirmed_alert_email", name: "New order alert", wording: { type: "email", content: content.en }, allowed_fields: ["order.number", "order.line_items"], list_fields: ["order.line_items"] };
  const { client, calls } = setup(context, (call) => call.url.pathname.endsWith("/starters")
    ? [starter]
    : { items: [], cursor: calls.length === 1 ? "next:+/=" : null });
  const first = await client.notification.messageRule.find({ space_id: tenant, index: "message_rules", type: "order_confirmed_alert_email", limit: 1 });
  await client.notification.messageRule.find({ space_id: tenant, index: "message_rules", type: "order_confirmed_alert_email", limit: 1, cursor: first.cursor });
  assert.deepEqual(await client.notification.messageRule.findStarters({ space_id: tenant }), [starter]);
  assert.equal(calls[0].method, "POST");
  assert.equal(calls[0].url.pathname, `/v1/tenants/${tenant}/message-rules/query`);
  assert.deepEqual(calls[0].body, { index: "message_rules", type: "order_confirmed_alert_email", limit: 1 });
  assert.equal(calls[1].body.cursor, first.cursor);
  assert.equal(calls[2].url.pathname, `/v1/tenants/${tenant}/message-rules/starters`);
});

test("a tenant's message rule keeps the app's id, its key, its type with the wording, and its switch", async (context) => {
  const type = { type: "order_confirmed_alert_email", recipients: [{ type: "access", access_id: access, language: "en" }, { type: "email", email: "owner@example.test", language: "bs" }], email };
  const reminder = { type: "order_booking_item_reminder_phone", before: 86400, services: { type: "all" }, phone: { default_language: "en", content: { en: phone } } };
  const saved = { id: rule, space_id: tenant, key: "new-order-alert", type, status: { type: "active", since: 1 }, created_at: 1, updated_at: 2 };
  const { client, calls } = setup(context, (call) => call.method === "DELETE" ? true : saved);
  const api = client.notification.messageRule;
  assert.deepEqual(await api.create({ space_id: tenant, id: rule, key: "new-order-alert", type, status: "active" }), saved);
  await api.create({ space_id: tenant, id: phoneRule, key: "reminder", type: reminder, status: "paused" });
  assert.deepEqual(await api.get({ space_id: tenant, id: rule }), saved);
  await api.update({ space_id: tenant, id: rule, expected_updated_at: 2, key: "order-alert", type, status: "paused" });
  assert.equal(await api.delete({ space_id: tenant, id: rule, expected_updated_at: 3 }), true);
  const base = `/v1/tenants/${tenant}/message-rules`;
  assert.deepEqual(calls.map((call) => [call.method, call.url.pathname + call.url.search, call.body]), [
    ["POST", base, { id: rule, key: "new-order-alert", type, status: "active" }],
    ["POST", base, { id: phoneRule, key: "reminder", type: reminder, status: "paused" }],
    ["GET", `${base}/${rule}`, undefined],
    ["PUT", `${base}/${rule}`, { expected_updated_at: 2, key: "order-alert", type, status: "paused" }],
    ["DELETE", `${base}/${rule}?expected_updated_at=3`, undefined],
  ]);
  await assert.rejects(async () => api.create({ space_id: tenant, id: "order-alert", key: "new-order-alert", type, status: "active" }), TypeError);
  assert.equal(calls.length, 5);
  assert.equal("template" in client.notification, false);
  assert.equal("notification" in client.notification, false);
});

test("a message rule preview renders one language and wording, and a test is sent under the rule with the app's id", async (context) => {
  const preview = { type: "email", language: "en", subject: "Order 42", html: "<p>Thanks</p>", text: "Thanks" };
  const sent = { id: testMessage, type: { type: "message_rule_test_email", message_rule_id: rule, sender_provider_id: address }, to: "owner@example.test", delivery_report: null, complained_at: null, preview: null, send_before: null, status: { type: "waiting" }, created_at: 1, updated_at: 1 };
  const { client, calls } = setup(context, (call) => call.url.pathname.endsWith("/preview") ? preview : sent);
  const api = client.notification.messageRule;
  assert.deepEqual(await api.preview({ space_id: tenant, id: rule, language: "en", wording: "main" }), preview);
  assert.deepEqual(await api.test({ space_id: tenant, message_rule_id: rule, id: testMessage, language: "en", wording: "code" }), sent);
  assert.deepEqual(calls.map((call) => [call.method, call.url.pathname, call.body]), [
    ["POST", `/v1/tenants/${tenant}/message-rules/${rule}/preview`, { language: "en", wording: "main" }],
    ["POST", `/v1/tenants/${tenant}/message-rules/${rule}/test`, { id: testMessage, language: "en", wording: "code" }],
  ]);
  await assert.rejects(async () => api.test({ space_id: tenant, message_rule_id: rule, id: "test-1", language: "en", wording: "main" }), {
    name: "TypeError",
    message: "The test message id must be a canonical UUID v4 picked by the app",
  });
  assert.equal(calls.length, 2);
});

test("phone wording lists Viber, WhatsApp and SMS in the order they are tried, and the preview renders each channel", async (context) => {
  const channels = [
    { type: "viber", name: "booking_reminder", values: { starts_at: "{{booking.starts_at}}" } },
    { type: "whats_app", name: "booking_reminder", values: { starts_at: "{{booking.starts_at}}" } },
    { type: "sms", text: "See you at {{booking.starts_at}}" },
  ];
  const reminder = { type: "order_booking_item_reminder_phone", before: 86400, services: { type: "all" }, phone: { default_language: "bs", content: { bs: { channels } } } };
  const preview = { type: "phone", language: "bs", channels: [{ type: "viber", text: "See you at 10:00" }, { type: "whats_app", text: "See you at 10:00" }, { type: "sms", text: "See you at 10:00" }] };
  const saved = { id: phoneRule, space_id: tenant, key: "reminder", type: reminder, status: { type: "active", since: 1 }, created_at: 1, updated_at: 1 };
  const { client, calls } = setup(context, (call) => call.url.pathname.endsWith("/preview") ? preview : saved);
  const api = client.notification.messageRule;
  assert.deepEqual(await api.create({ space_id: tenant, id: phoneRule, key: "reminder", type: reminder, status: "active" }), saved);
  assert.deepEqual(await api.preview({ space_id: tenant, id: phoneRule, language: "bs", wording: "main" }), preview);
  assert.deepEqual(calls.map((call) => [call.method, call.url.pathname, call.body]), [
    ["POST", `/v1/tenants/${tenant}/message-rules`, { id: phoneRule, key: "reminder", type: reminder, status: "active" }],
    ["POST", `/v1/tenants/${tenant}/message-rules/${phoneRule}/preview`, { language: "bs", wording: "main" }],
  ]);
  assert.deepEqual(calls[0].body.type.phone.content.bs.channels.map((channel) => channel.type), ["viber", "whats_app", "sms"]);
});

test("a booking reminder is sent under the message rule it names", async (context) => {
  const order = "0f2b4d6e-8a1c-4e3f-9b5d-7c9e1a3b5d7f";
  const item = "3e5a7c9e-1b2d-4f6a-8c0e-2a4c6e8a0c2e";
  const { client, calls } = setup(context, () => ({ type: "sent", outgoing_message_ids: [testMessage] }));
  assert.deepEqual(await client.notification.messageRule.sendBookingReminder({ space_id: tenant, order_id: order, order_booking_item_id: item, message_rule_id: phoneRule }), { type: "sent", outgoing_message_ids: [testMessage] });
  assert.deepEqual(calls.map((call) => [call.method, call.url.pathname, call.body]), [
    ["POST", `/v1/tenants/${tenant}/orders/${order}/booking-items/${item}/reminder`, { message_rule_id: phoneRule }],
  ]);
});

test("a Network tenant's sign-in wording lives in its own message rules, as every tenant's does", async (context) => {
  const type = { type: "identity_code_phone", phone: { default_language: "en", content: { en: phone, bs: phone } } };
  const saved = { id: rule, space_id: networkTenant, key: "sign-in-code", type, status: { type: "active", since: 1 }, created_at: 1, updated_at: 1 };
  const { client, calls } = setup(context, (call) => call.method === "DELETE"
    ? true
    : call.url.pathname.endsWith("/starters")
      ? []
      : call.url.pathname.endsWith("/query") ? { items: [saved], cursor: null } : saved);
  const api = client.notification.messageRule;
  await api.find({ space_id: networkTenant, index: "message_rules", type: "identity_code_phone" });
  await api.findStarters({ space_id: networkTenant });
  await api.create({ space_id: networkTenant, id: rule, key: "sign-in-code", type, status: "active" });
  await api.get({ space_id: networkTenant, id: rule });
  await api.update({ space_id: networkTenant, id: rule, expected_updated_at: 1, key: "code", type, status: "paused" });
  await api.preview({ space_id: networkTenant, id: rule, language: "bs", wording: "main" });
  assert.equal(await api.delete({ space_id: networkTenant, id: rule, expected_updated_at: 2 }), true);
  const base = `/v1/tenants/${networkTenant}/message-rules`;
  assert.deepEqual(calls.map((call) => [call.method, call.url.pathname + call.url.search, call.body]), [
    ["POST", `/v1/tenants/${networkTenant}/message-rules/query`, { index: "message_rules", type: "identity_code_phone" }],
    ["GET", `${base}/starters`, undefined],
    ["POST", base, { id: rule, key: "sign-in-code", type, status: "active" }],
    ["GET", `${base}/${rule}`, undefined],
    ["PUT", `${base}/${rule}`, { expected_updated_at: 1, key: "code", type, status: "paused" }],
    ["POST", `${base}/${rule}/preview`, { language: "bs", wording: "main" }],
    ["DELETE", `${base}/${rule}?expected_updated_at=2`, undefined],
  ]);
  assert.equal("network" in client, false);
});
