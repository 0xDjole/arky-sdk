import assert from "node:assert/strict";
import { File } from "node:buffer";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { createArky, initialize } from "../dist/index.js";
import { accessToken, apiUrl, errorResponse, fixedIdFactories, ids, signedInStorage, storefrontIdentity, recordFetch, visitorStorage, visitorToken } from "./helpers/arky-fixtures.mjs";

const TENANT_ID = "7d4b2e90-5c16-4a83-bf07-3e9a1c6d8f25";
const conversationId = "7c2e9a41-5b3d-4f86-a1e0-3d4c2b9f6e18";
const messageId = "2a6d8f13-9c47-4e05-b1a8-6f3e0c2d7b95";
const promptId = "8b3e5d71-2c96-4f04-a7d1-9e2c4b6a8f30";
const addressId = "4b6d8f0a-2e3a-4b7d-9f1c-3e5a7b9d1f2a";
const replyRuleId = "5e1a9c37-4b28-4d60-8f13-2c7a6e0b9d45";
const returnsRuleId = "8e0a2c4e-6b7d-4f9a-b1c3-5d7f9b1d3f5a";
const phoneNumberId = "9d2f6b41-7a38-4c05-b1e9-3f6a8c2d5e70";
const proposalId = "6b4d8f20-1a3c-4e57-9b2d-7f0c5e3a1d86";
const contact = { email: "buyer@example.test", language: "bs" };
const inboxId = "3f8a1c62-9d4e-4b07-a5c3-8e1d6f2b9a40";

function arky() {
  return createArky({ apiUrl: "https://support-contract.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
}

function support() {
  return arky().support;
}

test("staff retry a pending phone job with its original page cursor, login and due time", async (context) => {
  const page = { items: [{ job_id: "pending-5", provider_id: phoneNumberId, scheduled_at: at }], cursor: "after" };
  const calls = recordFetch(context, (call) => call.method === "GET" ? page : { success: true });
  const api = support().incomingPhone;
  const query = { space_id: TENANT_ID, cursor: "before:+/=" };
  const pending = await api.find(query);
  assert.deepEqual(pending, page);
  const { job_id, provider_id, scheduled_at } = pending.items[0];
  const body = { job_id, provider_id, expected_scheduled_at: scheduled_at, cursor: query.cursor };
  assert.deepEqual(await api.retry({ ...query, ...body, text: "private", owner_id: ids.user }), { success: true });
  assert.equal(calls[0].method, "GET");
  assert.equal(calls[0].path, '/v1/tenants/' + TENANT_ID + '/incoming-phone');
  assert.deepEqual(calls[0].query, { cursor: query.cursor });
  assert.equal(calls[1].method, "POST");
  assert.equal(calls[1].path, calls[0].path + "/retry");
  assert.deepEqual(calls[1].body, body);
  assert.equal("incomingPhone" in storefront().support, true);
});

function storefront() {
  return createArky({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
}

function storefrontConversation(state = "step") {
  return { id: conversationId, inbox_id: inboxId, subject: "", type: { type: "chat", language: "bs" }, state, unread: true, newest_message_at: 1, user_read: { type: "unread" }, created_at: 1, updated_at: 1 };
}

const at = 1_900_000_000_000;
const sessionId = "1b7e3c95-4d28-4f60-b9a1-6c0e8f2d5a34";
const chatSender = { identity_id: ids.user, acting: { type: "self_only" }, session_id: sessionId };
const mailbox = (email, name = null) => ({ email, name });

function conversationRecord(overrides = {}) {
  return {
    id: conversationId,
    space_id: TENANT_ID,
    inbox_id: inboxId,
    participants: { [ids.user]: { type: "identity", read: { type: "unread" } } },
    assigned_identity_id: null,
    type: { type: "email", email: { contact, message_rule_id: replyRuleId }, subject: "Delivery" },
    state: { type: "waiting_for_tenant", reason: "message" },
    next_message_sequence: 2,
    tenant_read: { type: "unread" },
    unread: true,
    access: "write",
    created_at: at,
    updated_at: at + 1,
    ...overrides,
  };
}

function messageRecord(type, overrides = {}) {
  return { id: messageId, space_id: TENANT_ID, conversation_id: conversationId, sequence: 1, type, created_at: at, updated_at: at + 1, ...overrides };
}

function emailHeaders(from, to, subject) {
  return { message_id: `<${messageId}@northwind.example>`, in_reply_to: [], references: [], from, reply_to: [], to: [to], cc: [], subject, auto_submitted: null, precedence: null };
}

function staffReply(text, delivery = { type: "none" }) {
  return { type: "tenant_reply", identity_id: ids.member, text, media_ids: [], delivery };
}

const emailDelivery = {
  type: "email",
  email: {
    sender_provider_id: addressId,
    outgoing_message_id: "9e3b5d17-2c48-4a60-8f1d-7b2e4c6a9d03",
    headers: emailHeaders(mailbox("support@northwind.example", "Northwind support"), mailbox(contact.email), "Delivery"),
    send_status: { type: "waiting" },
  },
};

function callRecord(overrides = {}) {
  return {
    provider_id: phoneNumberId,
    caller: { type: "known", identity_id: ids.user, number: "+38761234567" },
    call_sid: `CA${"1".repeat(32)}`,
    step_id: "578486a2-0e21-4a8a-a89f-88f72c846ed9",
    turn: 1,
    ring: { type: "answered" },
    callback_requested: false,
    failure: { type: "none" },
    agent_id: null,
    state: { type: "ended", handler: "agent", connected_at: at, outcome: "callback", at: at + 60_000 },
    transcript: [],
    proposals: [],
    topic: null,
    transfer: { type: "none" },
    recording: { type: "none" },
    elevenlabs_conversation: { type: "none" },
    ...overrides,
  };
}

function callMessage(callOverrides = {}, transcriptState = { type: "not_expected" }) {
  return messageRecord({ type: "call", call: callRecord(callOverrides) }, { transcript_state: transcriptState });
}

test("staff starts an email conversation for a contact with the message rule its replies are sent under and retained caller-picked IDs", async (context) => {
  const answer = {
    conversation: conversationRecord({ tenant_read: { type: "through", sequence: 1 }, unread: false }),
    message: messageRecord(staffReply("We can help.", emailDelivery)),
  };
  const calls = recordFetch(context, () => answer);
  const params = { space_id: TENANT_ID, id: conversationId, message_id: messageId, inbox_id: inboxId, identity_id: ids.user, contact, subject: "Delivery", message_rule_id: replyRuleId, text: "We can help." };
  assert.deepEqual(await support().conversation.startEmail(params), answer);
  assert.deepEqual(await support().conversation.startEmail(params), answer);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].path, `/v1/tenants/${TENANT_ID}/conversations`);
  const { space_id, ...body } = params;
  assert.deepEqual(calls[0].body, body);
  assert.deepEqual(calls[1].body, body);
  for (const removed of ["email", "language", "sender_provider_id", "email_template_id", "reply"]) assert.equal(removed in calls[0].body, false, removed);
});

test("staff choose the message rule a conversation's replies are sent under, and a reply sends its own text without a template", async (context) => {
  const chosen = conversationRecord({ type: { type: "email", email: { contact, message_rule_id: returnsRuleId }, subject: "Delivery" } });
  const answer = { conversation: chosen, message: messageRecord(staffReply("Your parcel ships today.", emailDelivery), { id: promptId, sequence: 2 }) };
  const calls = recordFetch(context, (call) => call.path.endsWith("/reply-email") ? chosen : answer);
  const api = support().conversation;
  assert.deepEqual(await api.selectReplyEmail({ space_id: TENANT_ID, conversation_id: conversationId, expected_message_rule_id: replyRuleId, message_rule_id: returnsRuleId }), chosen);
  await api.reply({ space_id: TENANT_ID, conversation_id: conversationId, id: promptId, newest_message_sequence: 6, text: "Your parcel ships today.", delivery: "email" });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/tenants/${TENANT_ID}/conversations/${conversationId}/reply-email`, { expected_message_rule_id: replyRuleId, message_rule_id: returnsRuleId }],
    ["POST", `/v1/tenants/${TENANT_ID}/conversations/${conversationId}/messages`, { id: promptId, newest_message_sequence: 6, text: "Your parcel ships today.", delivery: "email" }],
  ]);
  assert.equal("expected_updated_at" in calls[0].body, false);
  assert.equal("expected_updated_at" in calls[1].body, false);
  assert.equal("selectSendingAddress" in api, false);
});

test("staff show or hide a received email in the chat with the message version they read", async (context) => {
  const received = {
    type: "received_email",
    text: "Where is my parcel?",
    email: { receiving_provider_id: addressId, provider_email_id: "re_1", received_at: at, headers: emailHeaders(mailbox(contact.email), mailbox("support@northwind.example"), "Delivery") },
    attachments: [],
    left_out_attachments: [],
    visible_in_chat: true,
  };
  const message = messageRecord(received, { sequence: 3, updated_at: 7 });
  const calls = recordFetch(context, () => message);
  const api = support().conversation;
  assert.deepEqual(await api.changeChatVisibility({ space_id: TENANT_ID, conversation_id: conversationId, message_id: messageId, expected_updated_at: 6, visible_in_chat: true }), message);
  await api.changeChatVisibility({ space_id: TENANT_ID, conversation_id: conversationId, message_id: "message/one", expected_updated_at: 7, visible_in_chat: false });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/tenants/${TENANT_ID}/conversations/${conversationId}/messages/${messageId}/chat-visibility`, { expected_updated_at: 6, visible_in_chat: true }],
    ["POST", `/v1/tenants/${TENANT_ID}/conversations/${conversationId}/messages/message%2Fone/chat-visibility`, { expected_updated_at: 7, visible_in_chat: false }],
  ]);
  await assert.rejects(async () => api.changeChatVisibility({ space_id: TENANT_ID, conversation_id: conversationId, message_id: messageId, expected_updated_at: 7 }), {
    name: "TypeError",
    message: "Chat visibility needs an explicit choice",
  });
  assert.equal(calls.length, 2);
});

test("the conversation inbox keeps native multi-status filters, the contact filter and its opaque continuation", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: "next:+/=" }));
  const filters = {
    index: "conversations",
    statuses: ["step", "waiting_for_tenant"],
    contact: "email",
    inbox_id: inboxId,
    identity_id: ids.user,
    assigned_identity_id: ids.member,
    query: "refund",
    sort_field: "created_at",
    sort_direction: "asc",
    limit: 1,
  };
  const first = await support().conversation.find({ space_id: TENANT_ID, ...filters });
  assert.deepEqual(first.items, []);
  await support().conversation.find({ space_id: TENANT_ID, ...filters, cursor: first.cursor });
  assert.equal(calls.length, 2);
  for (const call of calls) {
    assert.equal(call.method, "POST");
    assert.equal(call.path, `/v1/tenants/${TENANT_ID}/conversations/query`);
    assert.equal(call.body.index, "conversations");
    assert.deepEqual(call.body.statuses, filters.statuses);
  }
  assert.equal(calls[1].body.cursor, "next:+/=");
  for (const removed of ["findConversations", "findAgents", "getConversation", "getConversationMessage", "sendConversationMessage", "channel", "ai", "desk", "assistant"]) {
    assert.equal(removed in support(), false, removed);
  }
});

test("inboxes and agents send their flat filters via .find before paging", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: "next:+/=" }));
  const inboxParams = { index: "inboxes", key: "welcome", query: "Bravo", sort_field: "updated_at", sort_direction: "asc", limit: 1 };
  const firstInbox = await support().inbox.find({ space_id: TENANT_ID, ...inboxParams });
  await support().inbox.find({ space_id: TENANT_ID, ...inboxParams, cursor: firstInbox.cursor });
  const agentParams = { index: "agents", key: "reception", query: "Concierge", limit: 2 };
  const firstAgent = await support().agent.find({ space_id: TENANT_ID, ...agentParams });
  await support().agent.find({ space_id: TENANT_ID, ...agentParams, cursor: firstAgent.cursor });
  const [i1, i2, a1, a2] = calls;
  assert.equal(i1.path, `/v1/tenants/${TENANT_ID}/inboxes/query`);
  assert.equal(a1.path, `/v1/tenants/${TENANT_ID}/agents/query`);
  assert.deepEqual(i1.body, inboxParams);
  assert.equal(i2.body.cursor, "next:+/=");
  assert.deepEqual(a1.body, agentParams);
  assert.equal(a2.body.cursor, "next:+/=");
  assert.equal(calls.length, 4);
  assert.ok(calls.every((call) => call.method === "POST"));
});

test("conversation history pages its messages with the empty-page continuation and reads one message exactly", async (context) => {
  const conversation = conversationRecord({
    participants: {
      [ids.user]: { type: "identity", read: { type: "through", sequence: 1 } },
      [ids.member]: { type: "tenant", read: { type: "unread" } },
      [proposalId]: { type: "agent", has_turn: false },
    },
    type: { type: "chat_and_email", chat_language: "bs", email: { contact, message_rule_id: replyRuleId }, subject: "Chat follow-up" },
    access: "read",
  });
  const message = messageRecord({ type: "chat", ...chatSender, agent: { type: "none" }, text: "Help" });
  const calls = recordFetch(context, (_call, count) => count === 1
    ? conversation
    : count === 2 ? { items: [], cursor: "older:+/=" }
    : count === 3 ? { items: [message], cursor: null } : message);
  const api = support().conversation;
  assert.deepEqual(await api.get({ space_id: TENANT_ID, conversation_id: conversationId }), conversation);
  const first = await api.findMessages({ space_id: TENANT_ID, conversation_id: conversationId, limit: 1 });
  assert.deepEqual(first, { items: [], cursor: "older:+/=" });
  assert.deepEqual(await api.findMessages({ space_id: TENANT_ID, conversation_id: conversationId, limit: 1, cursor: first.cursor }), { items: [message], cursor: null });
  assert.deepEqual(await api.getMessage({ space_id: TENANT_ID, conversation_id: conversationId, message_id: messageId }), message);
  assert.equal("getAttachmentLink" in api, false);
  assert.equal(calls.length, 4);
  assert.ok(calls.every((call) => call.method === "GET" && call.body === null));
  const base = `/v1/tenants/${TENANT_ID}/conversations/${conversationId}`;
  assert.deepEqual(calls.map(({ path, query }) => [path, query]), [
    [base, {}],
    [`${base}/messages`, { limit: "1" }],
    [`${base}/messages`, { limit: "1", cursor: "older:+/=" }],
    [`${base}/messages/${messageId}`, {}],
  ]);
});

test("inboxes, agents, and conversation lifecycle carry app-picked ids and expected versions cleanly", async (context) => {
  const savedInbox = ({ id = inboxId, key, channels, steps }) => {
    const step_ids = Object.fromEntries(Object.keys(steps).map((key) => [key, randomUUID()]));
    const published_channels = channels.map(({ step_key }) => ({ id: randomUUID(), entry_step_id: step_ids[step_key], step_ids }));
    return { id, space_id: TENANT_ID, key, channels, steps, published_channels, created_at: at, updated_at: at + 1 };
  };
  const savedAgent = (body) => ({
    id: body.id ?? proposalId,
    space_id: TENANT_ID,
    key: body.key,
    status: body.status,
    model: body.model,
    instructions: body.instructions,
    tools: body.tools,
    created_at: at,
    updated_at: at + 1,
  });
  const calls = recordFetch(context, (call) =>
    call.method === "DELETE"
      ? { deleted: true }
      : call.path.includes("/inboxes")
        ? savedInbox(call.body)
        : call.path.includes("/agents")
          ? savedAgent(call.body)
          : conversationRecord(),
  );
  const api = support();
  const sale = { sales_channel_id: ids.channel, market_id: ids.market };
  const steps = {
    start: { type: "choice", text: { en: "How can we help?" }, options: [{ label: { en: "Talk to a person" }, next_step_key: "contact" }, { label: { en: "Ask the doctor" }, next_step_key: "doctor" }] },
    contact: { type: "input", text: { en: "Your email?" }, field: { type: "email", reply: { type: "upgrade_thread", subject: { en: "Chat follow-up" }, reply_message_rule_id: replyRuleId } }, next_step_key: "thanks" },
    thanks: { type: "send_email", message_rule_id: "2c4e6a8c-0e1f-4b3d-9f5a-7c9e1b3d5f7a", next_step_key: "team" },
    team: { type: "tenant" },
    doctor: { type: "agent", agent_id: proposalId, hand_over_step_key: "team" },
  };
  const chatInbox = { channels: [{ type: "chat", step_key: "start" }], steps };
  const phoneSteps = {
    hours: { type: "working_hours", hours: { weekly_availability: { monday: [{ from: 28_800_000, to: 57_600_000 }] }, date_overrides: {} }, open_step_key: "menu", closed_step_key: "closed" },
    menu: { type: "menu", prompt: { type: "play", media_id: "6c1e9a47-2b58-4f03-8d6a-1e7c3b9f5a20" }, options: [{ digit: 1, next_step_key: "agent" }], no_answer_step_key: "ring" },
    agent: { type: "voice_agent", agent_id: proposalId, voice: { type: "eleven_labs", provider_id: ids.picked, voice_id: "support" }, greeting: { bs: "Dobar dan." }, recording: { type: "keep", period: 30 }, transfer_step_key: "ring" },
    ring: { type: "ring", number: "+38733000000", ring: 30_000, unanswered_step_key: "closed" },
    closed: { type: "say", prompt: { type: "speak", text: { bs: "Nazovite kasnije." } }, next_step_key: "team" },
    team: { type: "resolve" },
  };
  const phoneInbox = { channels: [{ type: "voice", provider_id: phoneNumberId, language: "bs", step_key: "hours" }], steps: phoneSteps };
  const receptionTools = {
    slots: { type: { type: "find_slots", ...sale } },
    book: { type: { type: "book", ...sale } },
    move: { type: { type: "move_booking" } },
    cancel: { type: { type: "cancel_booking" } },
    attendance: { type: { type: "confirm_attendance" } },
  };
  const receptionSettings = {
    key: "reception",
    model: { type: "anthropic", provider_id: ids.picked, model: "claude-sonnet-4-6", effort: "medium" },
    instructions: "Book check-ups only.",
    tools: {
      ...receptionTools,
      guides: {
        instructions: "Answer patient guide questions.",
        type: {
          type: "read_records",
          source: {
            type: "collections",
            collections: [
              { collection_id: promptId, index: "patient-guides", mode: "keyword" },
              { collection_id: replyRuleId, index: "checkups", mode: "semantic" },
              { collection_id: returnsRuleId, index: "opening-hours", mode: "hybrid" },
            ],
          },
        },
      },
    },
  };
  const receptionAgent = { id: proposalId, status: { type: "active" }, ...receptionSettings };
  const receptionUpdate = { expected_updated_at: 2, status: { type: "active" }, ...receptionSettings, key: "front-desk" };
  const published = await api.inbox.create({ space_id: TENANT_ID, id: inboxId, key: "welcome", ...chatInbox });
  const [channel] = published.published_channels;
  assert.equal(channel.entry_step_id, channel.step_ids.start);
  assert.deepEqual(Object.keys(channel.step_ids), Object.keys(steps));
  await api.inbox.create({ space_id: TENANT_ID, id: promptId, key: "phone", ...phoneInbox });
  await api.inbox.update({ space_id: TENANT_ID, id: inboxId, expected_updated_at: 3, key: "hello", ...chatInbox });
  await api.inbox.delete({ space_id: TENANT_ID, id: inboxId, expected_updated_at: 4 });
  await api.agent.create({ space_id: TENANT_ID, ...receptionAgent });
  await api.agent.update({ space_id: TENANT_ID, id: proposalId, ...receptionUpdate });
  await api.agent.update({ space_id: TENANT_ID, id: proposalId, ...receptionUpdate, expected_updated_at: 3, status: { type: "paused" } });
  await api.conversation.resolve({ space_id: TENANT_ID, conversation_id: conversationId, newest_message_sequence: 7 });
  await api.conversation.resolve({ space_id: TENANT_ID, conversation_id: conversationId, newest_message_sequence: null });
  await api.conversation.assign({ space_id: TENANT_ID, conversation_id: conversationId, expected_assigned_identity_id: ids.member, assigned_identity_id: null });
  await api.conversation.assign({ space_id: TENANT_ID, conversation_id: conversationId, expected_assigned_identity_id: null, assigned_identity_id: ids.member });
  const normalizedReceptionTools = {
    slots: { instructions: "", context: { type: "off" }, type: { type: "find_slots", ...sale } },
    book: { instructions: "", context: { type: "off" }, type: { type: "book", ...sale } },
    move: { instructions: "", context: { type: "off" }, type: { type: "move_booking" } },
    cancel: { instructions: "", context: { type: "off" }, type: { type: "cancel_booking" } },
    attendance: { instructions: "", context: { type: "off" }, type: { type: "confirm_attendance" } },
    guides: {
      instructions: "Answer patient guide questions.",
      context: { type: "off" },
      type: {
        type: "read_records",
        source: {
          type: "collections",
          collections: [
            { collection_id: promptId, index: "patient-guides", mode: "keyword" },
            { collection_id: replyRuleId, index: "checkups", mode: "semantic" },
            { collection_id: returnsRuleId, index: "opening-hours", mode: "hybrid" },
          ],
        },
      },
    },
  };
  const normalizedReceptionAgent = { ...receptionAgent, tools: normalizedReceptionTools };
  const normalizedReceptionUpdate = { ...receptionUpdate, tools: normalizedReceptionTools };
  const base = `/v1/tenants/${TENANT_ID}/conversations/${conversationId}`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `/v1/tenants/${TENANT_ID}/inboxes`, {}, { id: inboxId, key: "welcome", ...chatInbox }],
    ["POST", `/v1/tenants/${TENANT_ID}/inboxes`, {}, { id: promptId, key: "phone", ...phoneInbox }],
    ["PUT", `/v1/tenants/${TENANT_ID}/inboxes/${inboxId}`, {}, { expected_updated_at: 3, key: "hello", ...chatInbox }],
    ["DELETE", `/v1/tenants/${TENANT_ID}/inboxes/${inboxId}`, { expected_updated_at: "4" }, null],
    ["POST", `/v1/tenants/${TENANT_ID}/agents`, {}, normalizedReceptionAgent],
    ["PUT", `/v1/tenants/${TENANT_ID}/agents/${proposalId}`, {}, normalizedReceptionUpdate],
    ["PUT", `/v1/tenants/${TENANT_ID}/agents/${proposalId}`, {}, { ...normalizedReceptionUpdate, expected_updated_at: 3, status: { type: "paused" } }],
    ["POST", `${base}/resolve`, {}, { newest_message_sequence: 7 }],
    ["POST", `${base}/resolve`, {}, { newest_message_sequence: null }],
    ["POST", `${base}/assign`, {}, { expected_assigned_identity_id: ids.member, assigned_identity_id: null }],
    ["POST", `${base}/assign`, {}, { expected_assigned_identity_id: null, assigned_identity_id: ids.member }],
  ]);
  await assert.rejects(async () => api.inbox.create({ space_id: TENANT_ID, id: "welcome", key: "welcome", ...chatInbox }), TypeError);
  await assert.rejects(async () => api.agent.create({ space_id: TENANT_ID, ...receptionAgent, id: "reception" }), TypeError);
  assert.equal(calls.length, 11);
});

test("agent record tools require explicit unique collection, search and mode bindings on write", async (context) => {
  const api = support().agent;
  const calls = recordFetch(context, () => ({}));
  const binding = { collection_id: promptId, index: "guides", mode: "keyword" };
  const collections = Array.from({ length: 20 }, (_, i) => ({
    ...binding, collection_id: randomUUID(), index: `guides-${i}`,
  }));
  for (const invalid of [
    { source: { type: "collections", collections: [...collections, binding] } },
    { collection_ids: [promptId] },
    { source: { type: "collections", collections: [] } },
    { collections: [binding], index: "override" },
    ...[undefined, null, [], {}, [null], [binding, { ...binding, index: "another" }]].map((cols) => ({
      source: { type: "collections", collections: cols },
    })),
    ...[
      { collection_id: undefined }, { collection_id: "bad" }, { index: undefined }, { index: " " },
      { index: "Staff" }, { index: "a".repeat(256) }, { index: 4 }, { mode: undefined }, { mode: "auto" },
      { mode: null }, { params: {} }, { space_id: TENANT_ID },
    ].map((extra) => ({ source: { type: "collections", collections: [{ ...binding, ...extra }] } })),
  ]) {
    const request = { space_id: TENANT_ID, id: proposalId, tools: { faq: { type: { type: "read_records", ...invalid } } } };
    await assert.rejects(async () => api.create(request), TypeError);
    await assert.rejects(async () => api.update({ ...request, expected_updated_at: 5 }), TypeError);
  }
  assert.deepEqual(calls, []);
  const tools = { faq: { type: { type: "read_records", source: { type: "collections", collections } } } };
  await api.create({ space_id: TENANT_ID, id: proposalId, tools });
  assert.deepEqual(calls[0].body.tools, {
    faq: { instructions: "", context: { type: "off" }, type: tools.faq.type },
  });
});

test("an account reply is one write of the app-picked message id, its text and its delivery", async (context) => {
  const answer = {
    conversation: conversationRecord({ space_id: ids.tenant, type: { type: "chat_and_email", chat_language: "bs", email: { contact, message_rule_id: replyRuleId }, subject: "Delivery" } }),
    message: messageRecord(staffReply("I can help from here.", emailDelivery), { space_id: ids.tenant, sequence: 5 }),
  };
  const calls = recordFetch(context, () => answer);
  const admin = createArky({ apiUrl: apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  assert.equal("sendConversationMessage" in admin.support.conversation, false);
  assert.deepEqual(await admin.support.conversation.reply({ space_id: ids.tenant, conversation_id: conversationId, id: messageId, newest_message_sequence: 4, text: "I can help from here.", delivery: "chat_and_email", resolve: false }), answer);
  await admin.support.conversation.reply({ space_id: ids.tenant, conversation_id: conversationId, id: promptId, newest_message_sequence: null, text: "Done.", delivery: "email" });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/tenants/${ids.tenant}/conversations/${conversationId}/messages`, { id: messageId, newest_message_sequence: 4, text: "I can help from here.", delivery: "chat_and_email", resolve: false }],
    ["POST", `/v1/tenants/${ids.tenant}/conversations/${conversationId}/messages`, { id: promptId, newest_message_sequence: null, text: "Done.", delivery: "email" }],
  ]);
  await assert.rejects(async () => admin.support.conversation.reply({ space_id: ids.tenant, conversation_id: conversationId, id: "reply-1", newest_message_sequence: 4, text: "x", delivery: "chat", resolve: true }), {
    name: "TypeError",
    message: "The conversation message id must be a canonical UUID v4 picked by the app",
  });
  assert.equal(calls.length, 2);
});

test("a chat start without a valid inbox key is refused before anything is sent", async (context) => {
  const calls = recordFetch(context, () => {
    throw new Error("Nothing may be sent");
  });
  const client = storefront();
  await assert.rejects(async () => client.support.conversation.start({ space_id: ids.tenant, id: conversationId, language: "en" }), TypeError);
  await assert.rejects(async () => client.support.conversation.start({ space_id: ids.tenant, id: conversationId, language: "en", inbox_key: "Not A Key" }), {
    name: "TypeError",
    message: "A chat starts at an inbox: pass its inbox_key, an exact key",
  });
  assert.equal(calls.length, 0);
});

test("client support starts with an app-picked id and uses its real user session", async (context) => {
  const started = { conversation: storefrontConversation(), messages: [] };
  const calls = recordFetch(context, (call) => call.method === "POST" ? started : storefrontConversation());
  const client = storefront();
  assert.deepEqual(await client.support.conversation.start({ space_id: ids.tenant, id: conversationId, language: "bs", inbox_key: "default" }), started);
  await client.support.conversation.start({ space_id: ids.tenant, id: conversationId, language: "en", inbox_key: "returns" });
  const read = await client.support.conversation.get({ space_id: ids.tenant, id: conversationId });
  assert.deepEqual(read, storefrontConversation());
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/tenants/${ids.tenant}/conversations`, { id: conversationId, language: "bs", inbox_key: "default", subject: "" }],
    ["POST", `/v1/tenants/${ids.tenant}/conversations`, { id: conversationId, language: "en", inbox_key: "returns", subject: "" }],
    ["GET", `/v1/tenants/${ids.tenant}/conversations/${conversationId}`, null],
  ]);
  assert.equal(calls[2].headers.get("x-arky-support-token"), null);
  assert.equal(calls[2].headers.get("authorization"), `Bearer ${visitorToken}`);
  assert.equal(calls[2].query.support_token, undefined);
  assert.equal(calls[0].headers.get("x-arky-support-token"), null);
  assert.equal(calls[0].headers.get("x-arky-locale"), null);
  await assert.rejects(client.support.conversation.start({ space_id: ids.tenant, id: "chat-1", language: "bs", inbox_key: "default" }), TypeError);
  assert.equal(calls.length, 3);
  for (const removed of ["startConversation", "getConversation", "sendMessage", "getMessage"]) assert.equal(removed in client.support, false, removed);
});

test("a client chat message is one write with the app-picked id, the input and the answered prompt, and returns the flow's reply", async (context) => {
  const flowReply = {
    conversation: storefrontConversation(),
    messages: [
      { id: messageId, conversation_id: conversationId, sequence: 2, type: { type: "chat", text: "Talk to a person", identity_id: ids.user, acting: chatSender.acting, media_ids: [] }, created_at: 2, updated_at: 2 },
      { id: "flow-reply", conversation_id: conversationId, sequence: 3, type: { type: "step_prompt", step_id: ids.picked, prompt: { type: "input", field: "email", text: "Your email?" } }, created_at: 2, updated_at: 2 },
    ],
  };
  const calls = recordFetch(context, (call) => call.method === "POST" ? flowReply : call.path.endsWith("/messages") ? { items: flowReply.messages, cursor: null } : flowReply.messages[1]);
  const client = storefront().support.conversation;
  assert.deepEqual(await client.sendMessage({ space_id: ids.tenant, conversation_id: conversationId, id: messageId, input: { type: "button", index: 1 }, prompt_message_id: promptId }), flowReply);
  await client.sendMessage({ space_id: ids.tenant, conversation_id: conversationId, id: promptId, input: { type: "email_contact", contact } });
  assert.deepEqual(await client.findMessages({ space_id: ids.tenant, conversation_id: conversationId, limit: 20, cursor: "older" }), { items: flowReply.messages, cursor: null });
  assert.deepEqual(await client.getMessage({ space_id: ids.tenant, conversation_id: conversationId, message_id: "flow-reply" }), flowReply.messages[1]);
  const base = `/v1/tenants/${ids.tenant}/conversations/${conversationId}`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `${base}/messages`, {}, { id: messageId, input: { type: "button", index: 1 }, prompt_message_id: promptId }],
    ["POST", `${base}/messages`, {}, { id: promptId, input: { type: "email_contact", contact } }],
    ["GET", `${base}/messages`, { limit: "20", cursor: "older" }, null],
    ["GET", `${base}/messages/flow-reply`, {}, null],
  ]);
  for (const call of calls) {
    assert.equal(call.headers.get("x-arky-support-token"), null);
    assert.equal(call.headers.get("authorization"), `Bearer ${visitorToken}`);
  }
});

test("support uses the actual user session and refuses a noncanonical message id before any request", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: null }));
  const client = storefront().support.conversation;
  await client.findMessages({ space_id: ids.tenant, conversation_id: conversationId, limit: 20, cursor: "older" });
  assert.equal(calls[0].path, `/v1/tenants/${ids.tenant}/conversations/${conversationId}/messages`);
  assert.deepEqual(calls[0].query, { limit: "20", cursor: "older" });
  assert.equal(calls[0].headers.get("x-arky-support-token"), null);
  assert.equal(calls[0].headers.get("authorization"), `Bearer ${visitorToken}`);
  await assert.rejects(client.sendMessage({ space_id: ids.tenant, conversation_id: conversationId, id: "message-1", input: { type: "text", text: "x" } }), {
    name: "TypeError",
    message: "The conversation message id must be a canonical UUID v4 picked by the app",
  });
  assert.equal(calls.length, 1);
});

test("staff move their read mark with the newest message they read", async (context) => {
  const thread = conversationRecord({ type: { type: "phone", number: "+38761000001" } });
  const calls = recordFetch(context, () => thread);
  const api = support().conversation;
  assert.equal("sendPhoneMessage" in api, false);
  await api.markRead({ space_id: TENANT_ID, conversation_id: conversationId, sequence: 4 });
  await api.markUnread({ space_id: TENANT_ID, conversation_id: conversationId, sequence: 2 });
  const base = `/v1/tenants/${TENANT_ID}/conversations/${conversationId}`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${base}/read`, { sequence: 4 }],
    ["POST", `${base}/unread`, { sequence: 2 }],
  ]);
  assert.equal(calls.length, 2);
});

test("calls are listed with flat support.call.find filters, and a call's transcript, recording, and WebRTC start use exact routes", async (context) => {
  const stored = { type: "stored", media_id: ids.picked, delete_at: at + 2_592_000_000 };
  const answered = { agent_id: proposalId, recording: stored };
  const item = { call: callMessage(answered, { type: "received" }), identity_id: ids.user, waiting_callback: true, access: "read" };
  const read = callMessage({ ...answered, transcript: [{ who: "caller", text: "Call me back, please.", at: 2_000 }] }, { type: "received" });
  const link = { url: "https://recordings.example.test/call.mp3?signature=x", expires_at: 1_900_000_300_000 };
  const webrtc = { call_id: "webrtc_call_1", conversation_id: conversationId, signed_url: "wss://voice.example.test/ws", expires_at: at + 60_000 };
  const calls = recordFetch(context, (call) =>
    call.path.endsWith("/query") ? { items: [item], cursor: "next" }
    : call.path.endsWith("/recording") ? link
    : call.path.endsWith("/webrtc") ? webrtc
    : read,
  );
  const root = arky();
  const api = root.support.call;
  assert.deepEqual(Object.keys(api).sort(), ["blockedCleanup", "find", "get", "getRecordingLink", "retryCleanup", "startWebrtc"]);
  assert.deepEqual(await api.find({ space_id: TENANT_ID, index: "calls", outcomes: ["missed", "booked"], waiting_callback: true, provider_id: phoneNumberId, query: "Ana", limit: 20, cursor: "page" }), { items: [item], cursor: "next" });
  await api.find({ space_id: TENANT_ID, index: "calls" });
  assert.deepEqual(await api.get({ space_id: TENANT_ID, conversation_id: conversationId, message_id: messageId }), read);
  assert.deepEqual(await api.getRecordingLink({ space_id: TENANT_ID, conversation_id: conversationId, message_id: messageId }), link);
  assert.deepEqual(await api.startWebrtc({ space_id: TENANT_ID, inbox_key: "phone", language: "bs" }), webrtc);
  const messages = `/v1/tenants/${TENANT_ID}/conversations/${conversationId}/messages/${messageId}`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `/v1/tenants/${TENANT_ID}/calls/query`, {}, { index: "calls", outcomes: ["missed", "booked"], waiting_callback: true, provider_id: phoneNumberId, query: "Ana", limit: 20, cursor: "page" }],
    ["POST", `/v1/tenants/${TENANT_ID}/calls/query`, {}, { index: "calls" }],
    ["GET", `${messages}/call`, {}, null],
    ["GET", `${messages}/recording`, {}, null],
    ["POST", `/v1/tenants/${TENANT_ID}/calls/webrtc`, {}, { inbox_key: "phone", language: "bs" }],
  ]);
});

test("a call read keeps a recording that is starting or failed and a proposal refused as not sold, as the Server sends them", async (context) => {
  const claim = { id: "4c1e8a52-7d39-4b06-9f2e-1a5d7c3b9e80", started_at: 1_900_000_000_000, deadline_at: 1_900_000_060_000, fence: 1 };
  const error = { type: "provider_rejected", message: "Call is not in-progress. Cannot start a recording.", provider_code: "21220", provider_http_status: 400, at: 1_900_000_002_000 };
  const proposal = { id: proposalId, command: { type: "cancel_booking", target: { type: "caller" }, order_id: ids.order, order_booking_line_item_id: ids.line }, state: { type: "refused", confirmation: { type: "spoken", caller_text: "Yes, cancel it." }, reason: "not_sold", at: 1_900_000_003_000 } };
  const starting = callMessage({ recording: { type: "starting", claim }, proposals: [proposal] });
  const failed = callMessage({ recording: { type: "failed", error }, proposals: [proposal] });
  const answers = [starting, failed];
  const calls = recordFetch(context, () => answers.shift());
  const api = support().call;
  const read = { space_id: TENANT_ID, conversation_id: conversationId, message_id: messageId };
  assert.deepEqual(await api.get(read), starting);
  assert.deepEqual(await api.get(read), failed);
  assert.equal(calls.length, 2);
});

test("a call read keeps a booking by phone link the caller confirmed and the link refusals, as the Server sends them", async (context) => {
  const interval = { from: 1_900_000_600_000, to: 1_900_002_400_000 };
  const terms = { booking_service_id: ids.picked, service_updated_at: at, offering_updated_at: at, price_id: ids.line, price_updated_at: at, unit_price: 0 };
  const command = { type: "book_by_phone_link", terms, sales_channel_id: "8cbd3bc5-dc3e-4696-a11a-a7e75979f9ba", market_id: "0ae52eaa-570f-4e08-af6f-05422f8a3728", record_id: null, target: { type: "caller" }, booking_offering_id: "6a2e4c8f-1b3d-4f5a-9c7e-2d4f6a8c0e1b", tenant_location_id: "3c5e7a9b-1d2f-4b6a-8c0e-4f6a8c0e2d1b", interval, contact_name: { first_name: "Ana", last_name: "Horvat" }, number: "+38761234567" };
  const confirmation = { type: "spoken", caller_text: "Yes, text me the link." };
  const sent = { id: proposalId, command, state: { type: "link_sent", confirmation, at: 1_900_000_004_000 } };
  const refusals = ["contact_proof_required", "link_unavailable", "too_many_links", "authority_changed"].map((reason) => ({ ...sent, state: { type: "refused", confirmation, reason, at: 1_900_000_005_000 } }));
  const message = callMessage({ proposals: [sent, ...refusals] });
  const calls = recordFetch(context, () => message);
  assert.deepEqual(await support().call.get({ space_id: TENANT_ID, conversation_id: conversationId, message_id: messageId }), message);
  assert.equal(calls.length, 1);
});

test("a storefront chat answers the assistant's proposal with a bodiless confirm or decline under the user's session", async (context) => {
  const proposal = { id: proposalId, command: { type: "cancel_booking", target: { type: "caller" }, order_id: ids.order, order_booking_line_item_id: ids.line }, state: { type: "closed", reason: "declined", at: 2 } };
  const answered = {
    id: messageId,
    conversation_id: conversationId,
    sequence: 4,
    type: { type: "agent_reply", agent_id: ids.picked, text: "No changes.", request_message_id: messageId, proposals: [proposal] },
    created_at: 1,
    updated_at: 2,
  };
  const calls = recordFetch(context, () => answered);
  const client = storefront().support.conversation;
  assert.deepEqual(await client.confirmProposal({ space_id: ids.tenant, conversation_id: conversationId, message_id: messageId, proposal_id: proposalId }), answered);
  assert.deepEqual(await client.declineProposal({ space_id: ids.tenant, conversation_id: conversationId, message_id: messageId, proposal_id: proposalId }), answered);
  const base = `/v1/tenants/${ids.tenant}/conversations/${conversationId}/messages/${messageId}/proposals/${proposalId}`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `${base}/confirm`, {}, null],
    ["POST", `${base}/decline`, {}, null],
  ]);
  for (const call of calls) assert.equal(call.headers.get("authorization"), `Bearer ${visitorToken}`);
});

test("a storefront chat starts with its subject and moves the user's read mark", async (context) => {
  const started = { conversation: { ...storefrontConversation(), subject: "Order 42" }, messages: [] };
  const calls = recordFetch(context, (call) => call.path.endsWith("/read") ? { ...started.conversation, user_read: { type: "through", sequence: 3 } } : started);
  const client = storefront().support.conversation;
  assert.deepEqual(await client.start({ space_id: ids.tenant, id: conversationId, language: "bs", inbox_key: "default", subject: "Order 42" }), started);
  assert.deepEqual((await client.markRead({ space_id: ids.tenant, conversation_id: conversationId, sequence: 3 })).user_read, { type: "through", sequence: 3 });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/tenants/${ids.tenant}/conversations`, { id: conversationId, language: "bs", inbox_key: "default", subject: "Order 42" }],
    ["POST", `/v1/tenants/${ids.tenant}/conversations/${conversationId}/read`, { sequence: 3 }],
  ]);
  for (const call of calls) assert.equal(call.headers.get("authorization"), `Bearer ${visitorToken}`);
});

test("a signed-in user pages their own chats, newest message first, under their own session", async (context) => {
  const newer = { ...storefrontConversation("waiting_for_tenant"), newest_message_at: 9, unread: true };
  const older = { ...storefrontConversation("resolved"), id: promptId, user_read: { type: "through", sequence: 4 }, newest_message_at: 5, unread: false };
  const calls = recordFetch(context, (_call, count) => count === 1 ? { items: [newer], cursor: "next:+/=" } : { items: [older], cursor: null });
  const store = initialize({ spaceId: ids.tenant, salesChannelId: ids.channel }, { ...fixedIdFactories, apiUrl, sessionStorage: signedInStorage() });
  const first = await store.support.conversation.find({ index: "conversations", limit: 1 });
  assert.deepEqual(first, { items: [newer], cursor: "next:+/=" });
  assert.deepEqual(await store.support.conversation.find({ index: "conversations", limit: 1, cursor: first.cursor }), { items: [older], cursor: null });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `/v1/tenants/${ids.tenant}/conversations/query`, {}, { index: "conversations", limit: 1 }],
    ["POST", `/v1/tenants/${ids.tenant}/conversations/query`, {}, { index: "conversations", limit: 1, cursor: "next:+/=" }],
  ]);
  for (const call of calls) {
    assert.equal(call.headers.get("authorization"), `Bearer ${accessToken}`);
  }
});

test("a visitor's chat list is refused with 403 and keeps the visitor's session", async (context) => {
  const calls = recordFetch(context, () => errorResponse(403, "GENERAL.FORBIDDEN", "Forbidden"));
  const client = storefront();
  await assert.rejects(client.support.conversation.find({ space_id: ids.tenant, index: "conversations" }), { statusCode: 403, code: "GENERAL.FORBIDDEN" });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [["POST", `/v1/tenants/${ids.tenant}/conversations/query`, { index: "conversations" }]]);
  assert.equal(calls[0].headers.get("authorization"), `Bearer ${visitorToken}`);
});

test("staff start a chat with a user, with or without files, and a reply carries files as multipart", async (context) => {
  const opened = conversationRecord({
    participants: { [ids.user]: { type: "identity", read: { type: "unread" } }, [ids.member]: { type: "tenant", read: { type: "through", sequence: 1 } } },
    type: { type: "chat", language: "bs", subject: "Nalaz" },
    state: { type: "resolved" },
    tenant_read: { type: "through", sequence: 1 },
    unread: false,
  });
  const answer = { conversation: opened, message: messageRecord(staffReply("Nalaz je stigao.")) };
  const calls = recordFetch(context, () => answer);
  const api = support().conversation;
  const start = { space_id: TENANT_ID, id: conversationId, message_id: messageId, inbox_id: inboxId, identity_id: ids.user, language: "bs", subject: "Nalaz", text: "Nalaz je stigao." };
  assert.deepEqual(await api.startChat(start), answer);
  const scan = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], "scan.png", { type: "image/png" });
  const report = new File(["%PDF-1.4 %%EOF"], "report.pdf", { type: "application/pdf" });
  await api.startChat({ ...start, files: [scan, report] });
  await api.reply({ space_id: TENANT_ID, conversation_id: conversationId, id: promptId, newest_message_sequence: 2, text: "Evo slike.", delivery: "chat", files: [scan] });
  await api.reply({ space_id: TENANT_ID, conversation_id: conversationId, id: promptId, newest_message_sequence: 2, text: "Bez datoteka.", delivery: "chat", files: [] });
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [
    ["POST", `/v1/tenants/${TENANT_ID}/conversations/chats`],
    ["POST", `/v1/tenants/${TENANT_ID}/conversations/chats`],
    ["POST", `/v1/tenants/${TENANT_ID}/conversations/${conversationId}/messages`],
    ["POST", `/v1/tenants/${TENANT_ID}/conversations/${conversationId}/messages`],
  ]);
  const { space_id, ...chat } = start;
  assert.deepEqual(calls[0].body, chat);
  assert.ok(calls[1].body instanceof FormData, "a chat start with files is one multipart request");
  assert.deepEqual(JSON.parse(calls[1].body.get("chat")), chat);
  assert.deepEqual(calls[1].body.getAll("file-0").map((file) => file.name), ["scan.png"]);
  assert.deepEqual(calls[1].body.getAll("file-1").map((file) => file.name), ["report.pdf"]);
  assert.ok(calls[2].body instanceof FormData, "a reply with files is one multipart request");
  assert.deepEqual(JSON.parse(calls[2].body.get("reply")), { id: promptId, newest_message_sequence: 2, text: "Evo slike.", delivery: "chat" });
  assert.equal(calls[2].body.get("file-0").name, "scan.png");
  assert.deepEqual(calls[3].body, { id: promptId, newest_message_sequence: 2, text: "Bez datoteka.", delivery: "chat" });
  await assert.rejects(async () => api.reply({ space_id: TENANT_ID, conversation_id: conversationId, id: promptId, newest_message_sequence: 2, text: "Prazno.", delivery: "chat", files: [new File([], "empty.pdf")] }), {
    name: "TypeError",
    message: "The file 'empty.pdf' is empty",
  });
  assert.equal(calls.length, 4);
});

test("staff text a user straight into their Phone thread of one inbox and reopen a resolved conversation", async (context) => {
  const thread = conversationRecord({ type: { type: "phone" } });
  const reopened = conversationRecord({ type: { type: "phone" }, state: { type: "waiting_for_tenant", reason: "reopened" } });
  const texted = { conversation: thread, message: messageRecord(staffReply("Vrijeme je za kontrolu.", { type: "outgoing", outgoing_message_ids: [] })) };
  const calls = recordFetch(context, (call) => call.path.endsWith("/reopen") ? reopened : texted);
  const api = support().conversation;
  assert.deepEqual(await api.sendIdentityPhoneMessage({ space_id: TENANT_ID, identity_id: ids.user, inbox_id: inboxId, id: messageId, text: "Vrijeme je za kontrolu." }), texted);
  await api.sendIdentityPhoneMessage({ space_id: TENANT_ID, identity_id: ids.user, inbox_id: promptId, id: promptId, text: "Vidimo se.", resolve: true });
  assert.deepEqual(await api.reopen({ space_id: TENANT_ID, conversation_id: conversationId, newest_message_sequence: 4 }), reopened);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/tenants/${TENANT_ID}/identities/${ids.user}/sms`, { id: messageId, inbox_id: inboxId, text: "Vrijeme je za kontrolu.", resolve: false }],
    ["POST", `/v1/tenants/${TENANT_ID}/identities/${ids.user}/sms`, { id: promptId, inbox_id: promptId, text: "Vidimo se.", resolve: true }],
    ["POST", `/v1/tenants/${TENANT_ID}/conversations/${conversationId}/reopen`, { newest_message_sequence: 4 }],
  ]);
  assert.equal("newest_message_sequence" in calls[0].body, false, "a staff SMS to a user names no message");
});

test("admin and client conversation expose getMessageMediaLink and reject invalid media ids", async (context) => {
  const link = { url: "https://media.example.test/signed", expires_at: 999999 };
  const calls = recordFetch(context, () => link);
  const adminConv = support().conversation;
  const clientConv = storefront().support.conversation;
  assert.equal("getAttachmentLink" in adminConv, false);
  assert.equal("getAttachmentLink" in clientConv, false);
  assert.deepEqual(await adminConv.getMessageMediaLink({ space_id: TENANT_ID, conversation_id: conversationId, message_id: messageId, media_id: ids.picked }), link);
  assert.deepEqual(await clientConv.getMessageMediaLink({ space_id: ids.tenant, conversation_id: conversationId, message_id: messageId, media_id: ids.picked }), link);
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [
    ["GET", `/v1/tenants/${TENANT_ID}/conversations/${conversationId}/messages/${messageId}/media/${ids.picked}`],
    ["GET", `/v1/tenants/${ids.tenant}/conversations/${conversationId}/messages/${messageId}/media/${ids.picked}`],
  ]);
  await assert.rejects(async () => clientConv.getMessageMediaLink({ space_id: ids.tenant, conversation_id: conversationId, message_id: messageId, media_id: "bad-id" }), TypeError);
});

test("a client conversation streams SSE events cleanly without removed feedback", async (context) => {
  const finalMessage = {
    id: messageId,
    conversation_id: conversationId,
    sequence: 2,
    type: { type: "agent_reply", agent_id: proposalId, text: "Hello there", request_message_id: messageId, proposals: [] },
    created_at: 2,
    updated_at: 2,
  };
  const sseBody = [
    "event: tool\ndata: " + JSON.stringify({ status: "start", id: "tool_1", name: "find_slots", server: false }),
    "event: delta\ndata: " + JSON.stringify({ text: "Hello " }),
    "event: delta\ndata: " + JSON.stringify({ text: "there" }),
    "event: done\ndata: " + JSON.stringify(finalMessage),
  ].join("\n\n") + "\n\n";
  const streamCalls = [];
  context.mock.method(globalThis, "fetch", async (input, init = {}) => {
    const url = new URL(String(input));
    streamCalls.push({ method: init.method ?? "GET", path: url.pathname, headers: new Headers(init.headers), body: init.body ? JSON.parse(String(init.body)) : null });
    return new Response(sseBody, { status: 200, headers: { "content-type": "text/event-stream" } });
  });
  const events = [];
  const client = storefront().support.conversation;
  assert.equal("submitFeedback" in client, false);
  const reply = await client.streamMessage({
    space_id: ids.tenant,
    conversation_id: conversationId,
    id: messageId,
    text: "Hi",
    onEvent: (event) => events.push(event),
  });
  assert.deepEqual(reply, finalMessage);
  assert.deepEqual(events.map((event) => event.event), ["tool", "delta", "delta", "done"]);
  assert.deepEqual(streamCalls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/tenants/${ids.tenant}/conversations/${conversationId}/messages/stream`, { id: messageId, text: "Hi" }],
  ]);
  assert.equal(streamCalls[0].headers.get("accept"), "text/event-stream");
});

test("members add and remove a participant and hand a waiting conversation back to a listed agent", async (context) => {
  const conversation = conversationRecord({
    participants: { [ids.user]: { type: "identity", read: { type: "unread" } }, [proposalId]: { type: "agent", has_turn: true } },
    type: { type: "chat", language: "bs", subject: "Termin" },
    state: { type: "agent", agent_id: proposalId, hand_over: { type: "tenant", target: { type: "all" } } },
  });
  const calls = recordFetch(context, () => conversation);
  const api = support().conversation;
  assert.deepEqual(await api.addParticipant({ space_id: TENANT_ID, conversation_id: conversationId, participant: { type: "tenant", identity_id: ids.member } }), conversation);
  await api.addParticipant({ space_id: TENANT_ID, conversation_id: conversationId, participant: { type: "agent", agent_id: proposalId } });
  await api.removeParticipant({ space_id: TENANT_ID, conversation_id: conversationId, participant_id: ids.member });
  assert.deepEqual(await api.handBackToAgent({ space_id: TENANT_ID, conversation_id: conversationId, agent_id: proposalId }), conversation);
  const base = `/v1/tenants/${TENANT_ID}/conversations/${conversationId}`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${base}/participants`, { participant: { type: "tenant", identity_id: ids.member } }],
    ["POST", `${base}/participants`, { participant: { type: "agent", agent_id: proposalId } }],
    ["DELETE", `${base}/participants/${ids.member}`, null],
    ["POST", `${base}/hand-back`, { agent_id: proposalId }],
  ]);
  for (const call of calls) assert.equal("space_id" in (call.body ?? {}), false);
});

test("a participant change the Server refuses keeps its conversation code", async (context) => {
  const codes = ["CONVERSATION.PARTICIPANT_NOT_MEMBER", "CONVERSATION.AGENT_NOT_ALLOWED", "CONVERSATION.NO_CHAT", "CONVERSATION.USER_STAYS", "CONVERSATION.AGENT_NOT_LISTED", "CONVERSATION.FLOW_RUNNING"];
  let next = 0;
  const calls = recordFetch(context, () => errorResponse(409, codes[next++], "Refused"));
  const api = support().conversation;
  const attempts = [
    () => api.addParticipant({ space_id: TENANT_ID, conversation_id: conversationId, participant: { type: "tenant", identity_id: ids.member } }),
    () => api.addParticipant({ space_id: TENANT_ID, conversation_id: conversationId, participant: { type: "agent", agent_id: proposalId } }),
    () => api.addParticipant({ space_id: TENANT_ID, conversation_id: conversationId, participant: { type: "agent", agent_id: proposalId } }),
    () => api.removeParticipant({ space_id: TENANT_ID, conversation_id: conversationId, participant_id: ids.user }),
    () => api.handBackToAgent({ space_id: TENANT_ID, conversation_id: conversationId, agent_id: proposalId }),
    () => api.handBackToAgent({ space_id: TENANT_ID, conversation_id: conversationId, agent_id: proposalId }),
  ];
  for (const [index, attempt] of attempts.entries()) {
    await assert.rejects(attempt(), (error) => {
      assert.equal(error.statusCode, 409);
      assert.equal(error.code, codes[index]);
      return true;
    });
  }
  assert.equal(calls.length, codes.length);
});

test("blocked call cleanup exposes only job references and retries the selected budget", async (context) => {
  const job = { job_id: "01-queue-id", provider_id: ids.picked, budget_started_at: at };
  const page = { items: [job], cursor: null };
  const calls = recordFetch(context, ({ method }) => method === "GET" ? page : { retried: true });
  const api = support();
  for (const removed of ["twilioPost", "elevenLabsPost", "whatsAppPost", "instagramPost"]) {
    assert.equal(removed in api, false);
  }
  assert.deepEqual(await api.call.blockedCleanup({ space_id: TENANT_ID, cursor: "next" }), page);
  const body = { job_id: job.job_id, expected_budget_started_at: at, cursor: "next" };
  assert.deepEqual(await api.call.retryCleanup({ ...body, space_id: TENANT_ID, provider_id: ids.picked }), { retried: true });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `/v1/tenants/${TENANT_ID}/calls/cleanup`, { cursor: "next" }, null],
    ["POST", `/v1/tenants/${TENANT_ID}/calls/cleanup/retry`, {}, body],
  ]);
});

test("the inbox lists unread or unassigned threads, and a history reads the messages after a sequence oldest first", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: null }));
  await support().conversation.find({ space_id: TENANT_ID, index: "conversations", unread: true, unassigned: true, limit: 20 });
  await support().conversation.find({ space_id: TENANT_ID, index: "conversations", unread: false, assigned_identity_id: ids.member });
  await support().conversation.findMessages({ space_id: TENANT_ID, conversation_id: conversationId, after_sequence: 41, limit: 50 });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `/v1/tenants/${TENANT_ID}/conversations/query`, {}, { index: "conversations", unread: true, unassigned: true, limit: 20 }],
    ["POST", `/v1/tenants/${TENANT_ID}/conversations/query`, {}, { index: "conversations", unread: false, assigned_identity_id: ids.member }],
    ["GET", `/v1/tenants/${TENANT_ID}/conversations/${conversationId}/messages`, { after_sequence: "41", limit: "50" }, null],
  ]);
});

test("a signed-in user pages her chats via support.conversation.find and reads messages newest created first without dead /all routes", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: null }));
  const client = storefront();
  assert.equal("findAll" in client.support.conversation, false);
  assert.deepEqual(await client.support.conversation.find({ space_id: ids.tenant, index: "conversations", limit: 20, cursor: "threads:2" }), { items: [], cursor: null });
  assert.deepEqual(await client.support.conversation.findMessages({ space_id: ids.tenant, conversation_id: conversationId, after_sequence: 7 }), { items: [], cursor: null });
  assert.deepEqual(await client.support.conversation.findClientMessages({ space_id: ids.tenant, conversation_id: conversationId, after_sequence: 7 }), { items: [], cursor: null });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `/v1/tenants/${ids.tenant}/conversations/query`, {}, { index: "conversations", limit: 20, cursor: "threads:2" }],
    ["GET", `/v1/tenants/${ids.tenant}/conversations/${conversationId}/messages`, { after_sequence: "7" }, null],
    ["GET", `/v1/tenants/${ids.tenant}/conversations/${conversationId}/messages`, { after_sequence: "7" }, null],
  ]);
});
