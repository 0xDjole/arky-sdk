import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";

const space = "5f0e7d93-2b46-4c18-9a7d-e1c3b5f82a06";
const networkSpace = "2d4f6a8c-0e1b-4c3d-8f5a-7b9c1d3e5f60";
const automationId = "3a5c7e9b-1d2f-4a6c-8e0b-2d4f6a8c0e1f";
const phoneAutomationId = "9b1d3f5a-7c2e-4a8b-b0d2-6f8a0c2e4b6d";
const address = "4b6d8f0a-2e3a-4b7d-9f1c-3e5a7b9d1f2a";
const replyAddress = "8e0a2c4e-6b7d-4f9a-b1c3-5d7f9b1d3f5a";
const testMessage = "1a5c8e27-4b39-4d60-a2f7-9e3d0c6b5a18";
const access = "5b7e2c94-1d38-4f60-a9e5-3c8d0f2b6a17";
const content = { en: { subject: "Order {{order.number}}", preheader: { type: "none" }, html: "<p>Thanks</p>", text: "Thanks" } };
const email = { sender_provider_id: address, from_name: "Shop", reply_to_provider_id: replyAddress, default_language: "en", content };
const phone = { channels: [{ type: "sms", text: "See you at {{booking.starts_at}}" }] };

function setup(context, respond = () => ({})) {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init) => {
    const call = { url: new URL(url), method: init.method, body: init.body ? JSON.parse(init.body) : undefined };
    calls.push(call);
    return new Response(JSON.stringify(respond(call)), { headers: { "content-type": "application/json" } });
  });
  return { client: createArky({ apiUrl: "https://automations.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" }), calls };
}

test("automation query keeps opaque cursor continuation and starters carry wording and allowed fields", async (context) => {
  const starter = { automation_type: "flow", trigger_type: "order_confirmed", name: "New order alert", wording: { type: "email", content: content.en }, allowed_fields: ["order.number", "order.lines"], list_fields: ["order.lines"] };
  const { client, calls } = setup(context, (call) => call.url.pathname.endsWith("/starters")
    ? [starter]
    : { items: [], cursor: calls.length === 1 ? "next:+/=" : null });
  const first = await client.automation.find({ space_id: space, index: "automations", limit: 1 });
  await client.automation.find({ space_id: space, index: "automations", limit: 1, cursor: first.cursor });
  assert.deepEqual(await client.automation.findStarters({ space_id: space }), [starter]);
  assert.equal(calls[0].method, "POST");
  assert.equal(calls[0].url.pathname, `/v1/spaces/${space}/automations/query`);
  assert.deepEqual(calls[0].body, { index: "automations", limit: 1 });
  assert.equal(calls[1].body.cursor, first.cursor);
  assert.equal(calls[2].url.pathname, `/v1/spaces/${space}/automations/starters`);
});

test("a space's automation keeps the app's id, key, nodes, and switch", async (context) => {
  const nodes = [
    { key: "confirmed", type: { type: "order_confirmed", exit_on: [], reentry: "always", node_key: "alert" } },
    { key: "alert", type: { type: "send_email", recipients: [{ type: "access", access_id: access, language: "en" }, { type: "fixed_email", email: "owner@example.test", language: "bs" }], email, next: { type: "end" } } },
  ];
  const reminderNodes = [
    { key: "reminder", type: { type: "order_booking_line_reminder", before: 86400, services: { type: "all" }, exit_on: [], reentry: "always", node_key: "sms" } },
    { key: "sms", type: { type: "send_phone", recipients: [{ type: "subject" }], phone: { default_language: "en", content: { en: phone } }, next: { type: "end" } } },
  ];
  const saved = { id: automationId, space_id: space, key: "new-order-alert", type: "flow", status: { type: "active", since: 1 }, nodes: [], created_at: 1, updated_at: 2 };
  const { client, calls } = setup(context, (call) => call.method === "DELETE" ? { deleted: true } : saved);
  const api = client.automation;
  assert.deepEqual(await api.create({ space_id: space, id: automationId, key: "new-order-alert", type: "flow", status: "active", nodes }), saved);
  await api.create({ space_id: space, id: phoneAutomationId, key: "reminder", type: "flow", status: "paused", nodes: reminderNodes });
  assert.deepEqual(await api.get({ space_id: space, id: automationId }), saved);
  await api.update({ space_id: space, id: automationId, expected_updated_at: 2, key: "order-alert", status: "paused", nodes });
  assert.deepEqual(await api.delete({ space_id: space, id: automationId, expected_updated_at: 3 }), { deleted: true });
  const base = `/v1/spaces/${space}/automations`;
  assert.deepEqual(calls.map((call) => [call.method, call.url.pathname + call.url.search, call.body]), [
    ["POST", base, { id: automationId, key: "new-order-alert", type: "flow", status: "active", nodes }],
    ["POST", base, { id: phoneAutomationId, key: "reminder", type: "flow", status: "paused", nodes: reminderNodes }],
    ["GET", `${base}/${automationId}`, undefined],
    ["PUT", `${base}/${automationId}`, { expected_updated_at: 2, key: "order-alert", status: "paused", nodes }],
    ["DELETE", `${base}/${automationId}?expected_updated_at=3`, undefined],
  ]);
  await assert.rejects(async () => api.create({ space_id: space, id: "order-alert", key: "new-order-alert", type: "flow", status: "active", nodes }), TypeError);
  assert.equal(calls.length, 5);
  assert.equal("messageRule" in client.notification, false);
  assert.equal("messageBroadcast" in client, false);
});

test("an automation preview renders one node and language, and a test is sent under the automation with the app's id", async (context) => {
  const preview = { type: "email", language: "en", subject: "Order 42", html: "<p>Thanks</p>", text: "Thanks" };
  const sent = { id: testMessage, space_id: space, source: { type: "automation_test", automation_id: automationId, automation_node_id: automationId }, order_ref: { type: "none" }, lane: "urgent", type: { type: "email", sender_provider_id: address }, to: "owner@example.test", delivery_report: null, complained_at: null, preview: null, send_before: null, status: { type: "waiting" }, created_at: 1, updated_at: 1 };
  const { client, calls } = setup(context, (call) => call.url.pathname.endsWith("/preview") ? preview : sent);
  const api = client.automation;
  assert.deepEqual(await api.preview({ space_id: space, id: automationId, node_key: "alert", language: "en" }), preview);
  assert.deepEqual(await api.test({ space_id: space, automation_id: automationId, id: testMessage, node_key: "alert", language: "en" }), sent);
  assert.deepEqual(calls.map((call) => [call.method, call.url.pathname, call.body]), [
    ["POST", `/v1/spaces/${space}/automations/${automationId}/preview`, { node_key: "alert", language: "en" }],
    ["POST", `/v1/spaces/${space}/automations/${automationId}/test`, { id: testMessage, node_key: "alert", language: "en" }],
  ]);
  await assert.rejects(async () => api.test({ space_id: space, automation_id: automationId, id: "test-1", node_key: "alert", language: "en" }), {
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
  const nodes = [
    { key: "reminder", type: { type: "order_booking_line_reminder", before: 86400, services: { type: "all" }, exit_on: [], reentry: "always", node_key: "sms" } },
    { key: "sms", type: { type: "send_phone", recipients: [{ type: "subject" }], phone: { default_language: "bs", content: { bs: { channels } } }, next: { type: "end" } } },
  ];
  const preview = { type: "phone", language: "bs", channels: [{ type: "viber", text: "See you at 10:00" }, { type: "whats_app", text: "See you at 10:00" }, { type: "sms", text: "See you at 10:00" }] };
  const saved = { id: phoneAutomationId, space_id: space, key: "reminder", type: "flow", status: { type: "active", since: 1 }, nodes: [], created_at: 1, updated_at: 1 };
  const { client, calls } = setup(context, (call) => call.url.pathname.endsWith("/preview") ? preview : saved);
  const api = client.automation;
  assert.deepEqual(await api.create({ space_id: space, id: phoneAutomationId, key: "reminder", type: "flow", status: "active", nodes }), saved);
  assert.deepEqual(await api.preview({ space_id: space, id: phoneAutomationId, node_key: "sms", language: "bs" }), preview);
  assert.deepEqual(calls.map((call) => [call.method, call.url.pathname, call.body]), [
    ["POST", `/v1/spaces/${space}/automations`, { id: phoneAutomationId, key: "reminder", type: "flow", status: "active", nodes }],
    ["POST", `/v1/spaces/${space}/automations/${phoneAutomationId}/preview`, { node_key: "sms", language: "bs" }],
  ]);
  assert.deepEqual(calls[0].body.nodes[1].type.phone.content.bs.channels.map((channel) => channel.type), ["viber", "whats_app", "sms"]);
});

test("a booking reminder is sent under the automation node it names", async (context) => {
  const order = "0f2b4d6e-8a1c-4e3f-9b5d-7c9e1a3b5d7f";
  const item = "3e5a7c9e-1b2d-4f6a-8c0e-2a4c6e8a0c2e";
  const { client, calls } = setup(context, () => ({
    automation_id: phoneAutomationId,
    automation_node_id: automationId,
    result: { type: "sent", outgoing_message_ids: [testMessage] },
    sent_at: 1_700_000_000_000,
  }));
  assert.deepEqual(
    await client.automation.sendBookingReminder({ space_id: space, order_id: order, order_booking_item_id: item, automation_node_id: automationId }),
    {
      automation_id: phoneAutomationId,
      automation_node_id: automationId,
      result: { type: "sent", outgoing_message_ids: [testMessage] },
      sent_at: 1_700_000_000_000,
    },
  );
  assert.deepEqual(calls.map((call) => [call.method, call.url.pathname, call.body]), [
    ["POST", `/v1/spaces/${space}/orders/${order}/booking-items/${item}/reminder`, { automation_node_id: automationId }],
  ]);
});

test("a Network space's sign-in wording lives in its own automations, as every space's does", async (context) => {
  const nodes = [
    { key: "code", type: { type: "identity_code_phone", node_key: "send" } },
    { key: "send", type: { type: "send_phone", recipients: [{ type: "subject" }], phone: { default_language: "en", content: { en: phone, bs: phone } }, next: { type: "end" } } },
  ];
  const saved = { id: automationId, space_id: networkSpace, key: "sign-in-code", type: "transactional", status: { type: "active", since: 1 }, nodes: [], created_at: 1, updated_at: 1 };
  const { client, calls } = setup(context, (call) => call.method === "DELETE"
    ? { deleted: true }
    : call.url.pathname.endsWith("/starters")
      ? []
      : call.url.pathname.endsWith("/query") ? { items: [saved], cursor: null } : saved);
  const api = client.automation;
  await api.find({ space_id: networkSpace, index: "automations" });
  await api.findStarters({ space_id: networkSpace });
  await api.create({ space_id: networkSpace, id: automationId, key: "sign-in-code", type: "transactional", status: "active", nodes });
  await api.get({ space_id: networkSpace, id: automationId });
  await api.update({ space_id: networkSpace, id: automationId, expected_updated_at: 1, key: "code", status: "paused", nodes });
  await api.preview({ space_id: networkSpace, id: automationId, node_key: "send", language: "bs" });
  assert.deepEqual(await api.delete({ space_id: networkSpace, id: automationId, expected_updated_at: 2 }), { deleted: true });
  const base = `/v1/spaces/${networkSpace}/automations`;
  assert.deepEqual(calls.map((call) => [call.method, call.url.pathname + call.url.search, call.body]), [
    ["POST", `/v1/spaces/${networkSpace}/automations/query`, { index: "automations" }],
    ["GET", `${base}/starters`, undefined],
    ["POST", base, { id: automationId, key: "sign-in-code", type: "transactional", status: "active", nodes }],
    ["GET", `${base}/${automationId}`, undefined],
    ["PUT", `${base}/${automationId}`, { expected_updated_at: 1, key: "code", status: "paused", nodes }],
    ["POST", `${base}/${automationId}/preview`, { node_key: "send", language: "bs" }],
    ["DELETE", `${base}/${automationId}?expected_updated_at=2`, undefined],
  ]);
  assert.equal("network" in client, false);
});

test("an automation can be run on demand without a wait boolean, returning a run or function output", async (context) => {
  const runAnswer = { output: { ok: true }, outputs: { step1: { status: 200 } } };
  const { client, calls } = setup(context, () => runAnswer);
  const result = await client.automation.run({
    space_id: space,
    automation_id: automationId,
    input: { order_id: testMessage },
    party: { type: "none" },
  });
  assert.deepEqual(result, runAnswer);
  assert.deepEqual(calls.map((call) => [call.method, call.url.pathname, call.body]), [
    ["POST", `/v1/spaces/${space}/automations/${automationId}/run`, { input: { order_id: testMessage }, party: { type: "none" } }],
  ]);
});
