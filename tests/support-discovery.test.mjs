import assert from "node:assert/strict";
import { File } from "node:buffer";
import test from "node:test";
import { createAdmin } from "../dist/admin.js";
import { createClient } from "../dist/client.js";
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

function support() {
  return createAdmin({ apiUrl: "https://support-contract.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" }).support;
}

function storefront() {
  return createClient({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
}

function storefrontConversation(state = { type: "flow", step_key: "start" }) {
  return { id: conversationId, inbox_id: inboxId, type: { type: "chat", language: "bs", subject: "" }, state, next_message_sequence: 1, identity_read: { type: "unread" }, created_at: 1, updated_at: 1 };
}

const at = 1_900_000_000_000;
const sessionId = "1b7e3c95-4d28-4f60-b9a1-6c0e8f2d5a34";
const staffActor = { type: "api_token", identity_id: ids.member, api_token_id: "4e2a8c61-7b39-4d05-9f1e-3a6c8e0b2d47" };
const chatSender = { identity_id: ids.user, acting: { type: "self_only" }, session_id: sessionId };
const mailbox = (email, name = null) => ({ email, name });

function conversationRecord(overrides = {}) {
  return {
    id: conversationId,
    tenant_id: TENANT_ID,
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
  return { id: messageId, tenant_id: TENANT_ID, conversation_id: conversationId, sequence: 1, type, created_at: at, updated_at: at + 1, ...overrides };
}

function emailHeaders(from, to, subject) {
  return { message_id: `<${messageId}@northwind.example>`, in_reply_to: [], references: [], from, reply_to: [], to: [to], cc: [], subject, auto_submitted: null, precedence: null };
}

function staffReply(text, delivery = { type: "chat", attachments: [] }) {
  return { type: "reply", text, sender: { type: "operator", actor: staffActor }, delivery };
}

const emailDelivery = {
  type: "email",
  email: {
    email_address_id: addressId,
    outgoing_message_id: "9e3b5d17-2c48-4a60-8f1d-7b2e4c6a9d03",
    headers: emailHeaders(mailbox("support@northwind.example", "Northwind support"), mailbox(contact.email), "Delivery"),
    send_status: { type: "waiting" },
  },
};

function callRecord(overrides = {}) {
  return {
    phone_number_id: phoneNumberId,
    caller: { type: "known", number: "+38761234567" },
    call_sid: `CA${"1".repeat(32)}`,
    flow: { inbox_id: inboxId, step_key: "agent", steps: {}, answers: {}, failure: { type: "none" } },
    agent_session: { type: "none" },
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

const inReview = { type: "review", reason: "No record matched", to: null };
const unmatched = { type: "waiting", attempt: 2, next_at: at + 60_000, reason: { type: "unmatched", reason: "No record matched yet" } };

function providerPost(type, status) {
  return { id: messageId, provider_event_id: "evt-1", type, status, created_at: at, updated_at: 3 };
}

test("staff starts an email conversation for a contact with the message rule its replies are sent under and retained caller-picked IDs", async (context) => {
  const answer = {
    conversation: conversationRecord({ tenant_read: { type: "through", sequence: 1 }, unread: false }),
    message: messageRecord(staffReply("We can help.", emailDelivery)),
  };
  const calls = recordFetch(context, () => answer);
  const params = { tenant_id: TENANT_ID, id: conversationId, message_id: messageId, inbox_id: inboxId, identity_id: ids.user, contact, subject: "Delivery", message_rule_id: replyRuleId, text: "We can help." };
  assert.deepEqual(await support().conversation.startEmail(params), answer);
  assert.deepEqual(await support().conversation.startEmail(params), answer);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].path, `/v1/tenants/${TENANT_ID}/conversations`);
  const { tenant_id, ...body } = params;
  assert.deepEqual(calls[0].body, body);
  assert.deepEqual(calls[1].body, body);
  for (const removed of ["email", "language", "sending_address_id", "email_template_id", "reply"]) assert.equal(removed in calls[0].body, false, removed);
});

test("staff choose the message rule a conversation's replies are sent under, and a reply sends its own text without a template", async (context) => {
  const chosen = conversationRecord({ type: { type: "email", email: { contact, message_rule_id: returnsRuleId }, subject: "Delivery" } });
  const answer = { conversation: chosen, message: messageRecord(staffReply("Your parcel ships today.", emailDelivery), { id: promptId, sequence: 2 }) };
  const calls = recordFetch(context, (call) => call.path.endsWith("/reply-email") ? chosen : answer);
  const api = support().conversation;
  assert.deepEqual(await api.selectReplyEmail({ tenant_id: TENANT_ID, conversation_id: conversationId, expected_message_rule_id: replyRuleId, message_rule_id: returnsRuleId }), chosen);
  await api.reply({ tenant_id: TENANT_ID, conversation_id: conversationId, id: promptId, newest_message_sequence: 6, text: "Your parcel ships today.", delivery: "email" });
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
    email: { receiving_address_id: addressId, provider_email_id: "re_1", received_at: at, headers: emailHeaders(mailbox(contact.email), mailbox("support@northwind.example"), "Delivery") },
    attachments: [],
    left_out_attachments: [],
    visible_in_chat: true,
  };
  const message = messageRecord(received, { sequence: 3, updated_at: 7 });
  const calls = recordFetch(context, () => message);
  const api = support().conversation;
  assert.deepEqual(await api.changeChatVisibility({ tenant_id: TENANT_ID, conversation_id: conversationId, message_id: messageId, expected_updated_at: 6, visible_in_chat: true }), message);
  await api.changeChatVisibility({ tenant_id: TENANT_ID, conversation_id: conversationId, message_id: "message/one", expected_updated_at: 7, visible_in_chat: false });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/tenants/${TENANT_ID}/conversations/${conversationId}/messages/${messageId}/chat-visibility`, { expected_updated_at: 6, visible_in_chat: true }],
    ["POST", `/v1/tenants/${TENANT_ID}/conversations/${conversationId}/messages/message%2Fone/chat-visibility`, { expected_updated_at: 7, visible_in_chat: false }],
  ]);
  await assert.rejects(async () => api.changeChatVisibility({ tenant_id: TENANT_ID, conversation_id: conversationId, message_id: messageId, expected_updated_at: 7 }), {
    name: "TypeError",
    message: "Chat visibility needs an explicit choice",
  });
  assert.equal(calls.length, 2);
});

test("the conversation inbox keeps native multi-status filters, the contact filter and its opaque continuation", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: "next:+/=" }));
  const filters = {
    tenant_id: TENANT_ID,
    statuses: ["flow", "waiting_for_tenant"],
    contact: "email",
    inbox_id: inboxId,
    identity_id: ids.user,
    assigned_identity_id: ids.member,
    query: "refund",
    sort_field: "created_at",
    sort_direction: "asc",
    limit: 0,
  };
  const first = await support().conversation.find(filters);
  assert.deepEqual(first.items, []);
  await support().conversation.find({ ...filters, cursor: first.cursor });
  assert.equal(calls.length, 2);
  for (const call of calls) {
    assert.equal(call.method, "GET");
    assert.equal(call.body, null);
    assert.equal(call.path, `/v1/tenants/${TENANT_ID}/conversations`);
    for (const removed of ["status", "tenant_id", "channel_id", "channel_type"]) assert.equal(removed in call.query, false, removed);
    assert.deepEqual(JSON.parse(call.query.statuses), filters.statuses);
    for (const [key, value] of Object.entries(filters).filter(([key]) => key !== "statuses" && key !== "tenant_id")) {
      assert.equal(call.query[key], String(value), key);
    }
  }
  assert.equal(calls[1].query.cursor, "next:+/=");
  for (const removed of ["findConversations", "findAgents", "getConversation", "getConversationMessage", "sendConversationMessage", "channel", "ai", "desk", "assistant"]) {
    assert.equal(removed in support(), false, removed);
  }
});

test("inboxes and agents send their filters before paging", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: "next:+/=" }));
  const inboxParams = { tenant_id: TENANT_ID, key: "welcome", query: "Bravo", sort_field: "updated_at", sort_direction: "asc", limit: 1 };
  const firstInbox = await support().inbox.find(inboxParams);
  await support().inbox.find({ ...inboxParams, cursor: firstInbox.cursor });
  const agentParams = { tenant_id: TENANT_ID, key: "reception", status: "active", type: "chat", query: "Concierge", limit: 2 };
  const firstAgent = await support().agent.find(agentParams);
  await support().agent.find({ ...agentParams, cursor: firstAgent.cursor });
  const [i1, i2, a1, a2] = calls;
  assert.equal(i1.path, `/v1/tenants/${TENANT_ID}/inboxes`);
  assert.equal(a1.path, `/v1/tenants/${TENANT_ID}/agents`);
  assert.equal("tenant_id" in i1.query, false);
  for (const [key, value] of Object.entries(inboxParams).filter(([key]) => key !== "tenant_id")) {
    assert.equal(i1.query[key], String(value), key);
    assert.equal(i2.query[key], String(value), key);
  }
  assert.equal(i2.query.cursor, "next:+/=");
  assert.equal(a1.query.status, "active");
  assert.equal(a1.query.type, "chat");
  assert.equal(a2.query.cursor, "next:+/=");
  assert.equal(calls.length, 4);
  assert.ok(calls.every((call) => call.method === "GET" && call.body === null));
});

test("conversation history pages its messages with the empty-page continuation, reads one message exactly and links attachments", async (context) => {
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
    : count === 3 ? { items: [message], cursor: null }
    : count === 4 ? message : { url: "https://files.example.test/a", expires_at: 9 });
  const api = support().conversation;
  assert.deepEqual(await api.get({ tenant_id: TENANT_ID, conversation_id: conversationId }), conversation);
  const first = await api.findMessages({ tenant_id: TENANT_ID, conversation_id: conversationId, limit: 1 });
  assert.deepEqual(first, { items: [], cursor: "older:+/=" });
  assert.deepEqual(await api.findMessages({ tenant_id: TENANT_ID, conversation_id: conversationId, limit: 1, cursor: first.cursor }), { items: [message], cursor: null });
  assert.deepEqual(await api.getMessage({ tenant_id: TENANT_ID, conversation_id: conversationId, message_id: messageId }), message);
  assert.deepEqual(await api.getAttachmentLink({ tenant_id: TENANT_ID, conversation_id: conversationId, message_id: messageId, sha256: "e".repeat(64) }), { url: "https://files.example.test/a", expires_at: 9 });
  assert.equal(calls.length, 5);
  assert.ok(calls.every((call) => call.method === "GET" && call.body === null));
  const base = `/v1/tenants/${TENANT_ID}/conversations/${conversationId}`;
  assert.deepEqual(calls.map(({ path, query }) => [path, query]), [
    [base, {}],
    [`${base}/messages`, { limit: "1" }],
    [`${base}/messages`, { limit: "1", cursor: "older:+/=" }],
    [`${base}/messages/${messageId}`, {}],
    [`${base}/messages/${messageId}/attachments/${"e".repeat(64)}`, {}],
  ]);
});

test("inboxes, agents, and conversation lifecycle carry app-picked ids and expected versions cleanly", async (context) => {
  const savedInbox = (body) => ({ id: body.id ?? inboxId, tenant_id: TENANT_ID, key: body.key ?? "welcome", type: body.type, created_at: at, updated_at: at + 1 });
  const savedAgent = (body) => ({
    id: body.id ?? proposalId,
    tenant_id: TENANT_ID,
    key: body.key ?? "reception",
    status: body.status ?? "active",
    type: body.type ?? { type: "chat", provider_id: ids.picked, effort: "standard", grounding: { type: "off" }, gap_collection_id: null },
    languages: body.languages ?? ["bs"],
    instructions: body.instructions ?? "Book check-ups only.",
    verification: body.verification ?? { type: "none" },
    tools: body.tools ?? {},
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
  const sale = { sales_channel_id: ids.channel, market_id: ids.market, package_id: ids.package };
  const steps = {
    start: { type: "choice", text: { en: "How can we help?" }, options: [{ label: { en: "Talk to a person" }, next_step_key: "contact" }, { label: { en: "Ask the doctor" }, next_step_key: "doctor" }] },
    contact: { type: "input", text: { en: "Your email?" }, field: { type: "email", reply: { type: "upgrade_thread", subject: { en: "Chat follow-up" }, reply_message_rule_id: replyRuleId } }, next_step_key: "thanks" },
    thanks: { type: "send_email", message_rule_id: "2c4e6a8c-0e1f-4b3d-9f5a-7c9e1b3d5f7a", next_step_key: "team" },
    team: { type: "tenant", target: { type: "all" } },
    doctor: { type: "tenant", target: { type: "identities", identity_ids: [ids.member] } },
  };
  const chatInbox = { type: "chat", start_step_key: "start", steps };
  const phoneSteps = {
    hours: { type: "open_hours", hours: { weekly_availability: { monday: [{ from: 28_800_000, to: 57_600_000 }] }, date_overrides: {} }, open_step_key: "menu", closed_step_key: "closed" },
    menu: { type: "menu", prompt: { type: "play", media_id: "6c1e9a47-2b58-4f03-8d6a-1e7c3b9f5a20" }, options: [{ digit: 1, next_step_key: "agent" }], no_answer_step_key: "ring" },
    agent: { type: "agent", agent_id: proposalId, greeting: { bs: "Dobar dan." }, recording: { type: "keep", period: 30 }, transfer_step_key: "ring" },
    ring: { type: "ring", number: "+38733000000", ring: 30_000, unanswered_step_key: "closed" },
    closed: { type: "say", prompt: { type: "speak", text: { bs: "Nazovite kasnije." } }, next_step_key: "team" },
    team: { type: "callback", target: { type: "all" } },
  };
  const phoneInbox = {
    type: "phone",
    messages: { type: "tenant", target: { type: "all" } },
    calls: { type: "line", phone_number_id: phoneNumberId, language: "bs", start_step_key: "hours", steps: phoneSteps },
  };
  const receptionTools = { slots: { type: "find_slots", ...sale }, book: { type: "book", ...sale }, move: { type: "move" }, cancel: { type: "cancel" }, attendance: { type: "confirm_attendance" } };
  const receptionAgent = {
    id: proposalId,
    key: "reception",
    type: { type: "chat", provider_id: ids.picked, effort: "standard", grounding: { type: "off" }, gap_collection_id: null },
    languages: ["bs"],
    instructions: "Book check-ups only.",
    verification: { type: "none" },
    tools: receptionTools,
  };
  await api.inbox.create({ tenant_id: TENANT_ID, id: inboxId, key: "welcome", type: chatInbox });
  await api.inbox.create({ tenant_id: TENANT_ID, id: promptId, key: "phone", type: phoneInbox });
  await api.inbox.update({ tenant_id: TENANT_ID, id: inboxId, expected_updated_at: 3, key: "hello", type: chatInbox });
  await api.inbox.delete({ tenant_id: TENANT_ID, id: inboxId, expected_updated_at: 4 });
  await api.agent.create({ tenant_id: TENANT_ID, ...receptionAgent });
  await api.agent.setStatus({ tenant_id: TENANT_ID, id: proposalId, expected_updated_at: 2, status: "paused" });
  await api.conversation.resolve({ tenant_id: TENANT_ID, conversation_id: conversationId, newest_message_sequence: 7 });
  await api.conversation.resolve({ tenant_id: TENANT_ID, conversation_id: conversationId, newest_message_sequence: null });
  await api.conversation.assign({ tenant_id: TENANT_ID, conversation_id: conversationId, expected_assigned_identity_id: ids.member, assigned_identity_id: null });
  await api.conversation.assign({ tenant_id: TENANT_ID, conversation_id: conversationId, expected_assigned_identity_id: null, assigned_identity_id: ids.member });
  const base = `/v1/tenants/${TENANT_ID}/conversations/${conversationId}`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `/v1/tenants/${TENANT_ID}/inboxes`, {}, { id: inboxId, key: "welcome", type: chatInbox }],
    ["POST", `/v1/tenants/${TENANT_ID}/inboxes`, {}, { id: promptId, key: "phone", type: phoneInbox }],
    ["PUT", `/v1/tenants/${TENANT_ID}/inboxes/${inboxId}`, {}, { expected_updated_at: 3, key: "hello", type: chatInbox }],
    ["DELETE", `/v1/tenants/${TENANT_ID}/inboxes/${inboxId}`, { expected_updated_at: "4" }, null],
    ["POST", `/v1/tenants/${TENANT_ID}/agents`, {}, receptionAgent],
    ["POST", `/v1/tenants/${TENANT_ID}/agents/${proposalId}/status`, {}, { expected_updated_at: 2, status: "paused" }],
    ["POST", `${base}/resolve`, {}, { newest_message_sequence: 7 }],
    ["POST", `${base}/resolve`, {}, { newest_message_sequence: null }],
    ["POST", `${base}/assign`, {}, { expected_assigned_identity_id: ids.member, assigned_identity_id: null }],
    ["POST", `${base}/assign`, {}, { expected_assigned_identity_id: null, assigned_identity_id: ids.member }],
  ]);
  await assert.rejects(async () => api.inbox.create({ tenant_id: TENANT_ID, id: "welcome", key: "welcome", type: chatInbox }), TypeError);
  await assert.rejects(async () => api.agent.create({ tenant_id: TENANT_ID, ...receptionAgent, id: "reception" }), TypeError);
  assert.equal(calls.length, 10);
});

test("an account reply is one write of the app-picked message id, its text and its delivery", async (context) => {
  const answer = {
    conversation: conversationRecord({ tenant_id: ids.tenant, type: { type: "chat_and_email", chat_language: "bs", email: { contact, message_rule_id: replyRuleId }, subject: "Delivery" } }),
    message: messageRecord(staffReply("I can help from here.", { type: "chat_and_email", email: emailDelivery.email }), { tenant_id: ids.tenant, sequence: 5 }),
  };
  const calls = recordFetch(context, () => answer);
  const admin = createAdmin({ apiUrl: apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  assert.equal("sendConversationMessage" in admin.support.conversation, false);
  assert.deepEqual(await admin.support.conversation.reply({ tenant_id: ids.tenant, conversation_id: conversationId, id: messageId, newest_message_sequence: 4, text: "I can help from here.", delivery: "chat_and_email", resolve: false }), answer);
  await admin.support.conversation.reply({ tenant_id: ids.tenant, conversation_id: conversationId, id: promptId, newest_message_sequence: null, text: "Done.", delivery: "email" });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/tenants/${ids.tenant}/conversations/${conversationId}/messages`, { id: messageId, newest_message_sequence: 4, text: "I can help from here.", delivery: "chat_and_email", resolve: false }],
    ["POST", `/v1/tenants/${ids.tenant}/conversations/${conversationId}/messages`, { id: promptId, newest_message_sequence: null, text: "Done.", delivery: "email" }],
  ]);
  await assert.rejects(async () => admin.support.conversation.reply({ tenant_id: ids.tenant, conversation_id: conversationId, id: "reply-1", newest_message_sequence: 4, text: "x", delivery: "chat", resolve: true }), {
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
  await assert.rejects(async () => client.support.conversation.start({ tenant_id: ids.tenant, id: conversationId, language: "en" }), TypeError);
  await assert.rejects(async () => client.support.conversation.start({ tenant_id: ids.tenant, id: conversationId, language: "en", inbox_key: "Not A Key" }), {
    name: "TypeError",
    message: "A chat starts at an inbox: pass its inbox_key, an exact key",
  });
  assert.equal(calls.length, 0);
});

test("client support starts with an app-picked id and uses its real user session", async (context) => {
  const started = { conversation: storefrontConversation(), messages: [] };
  const calls = recordFetch(context, (call) => call.method === "POST" ? started : storefrontConversation());
  const client = storefront();
  assert.deepEqual(await client.support.conversation.start({ tenant_id: ids.tenant, id: conversationId, language: "bs", inbox_key: "default" }), started);
  await client.support.conversation.start({ tenant_id: ids.tenant, id: conversationId, language: "en", inbox_key: "returns" });
  const read = await client.support.conversation.get({ tenant_id: ids.tenant, id: conversationId });
  assert.deepEqual(read, storefrontConversation());
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/client/tenants/${ids.tenant}/conversations`, { id: conversationId, language: "bs", inbox_key: "default", subject: "" }],
    ["POST", `/v1/client/tenants/${ids.tenant}/conversations`, { id: conversationId, language: "en", inbox_key: "returns", subject: "" }],
    ["GET", `/v1/client/tenants/${ids.tenant}/conversations/${conversationId}`, null],
  ]);
  assert.equal(calls[2].headers.get("x-arky-support-token"), null);
  assert.equal(calls[2].headers.get("authorization"), `Bearer ${visitorToken}`);
  assert.equal(calls[2].query.support_token, undefined);
  assert.equal(calls[0].headers.get("x-arky-support-token"), null);
  assert.equal(calls[0].headers.get("x-arky-locale"), null);
  await assert.rejects(client.support.conversation.start({ tenant_id: ids.tenant, id: "chat-1", language: "bs", inbox_key: "default" }), TypeError);
  assert.equal(calls.length, 3);
  for (const removed of ["startConversation", "getConversation", "sendMessage", "getMessage"]) assert.equal(removed in client.support, false, removed);
});

test("a client chat message is one write with the app-picked id, the input and the answered prompt, and returns the flow's reply", async (context) => {
  const flowReply = {
    conversation: storefrontConversation({ type: "flow", step_key: "contact" }),
    messages: [
      { id: messageId, conversation_id: conversationId, sequence: 2, type: { type: "chat", text: "Talk to a person", ...chatSender }, created_at: 2, updated_at: 2 },
      { id: "flow-reply", conversation_id: conversationId, sequence: 3, type: { type: "flow_email_contact", text: "Your email?" }, created_at: 2, updated_at: 2 },
    ],
  };
  const calls = recordFetch(context, (call) => call.method === "POST" ? flowReply : call.path.endsWith("/messages") ? { items: flowReply.messages, cursor: null } : flowReply.messages[1]);
  const client = storefront().support.conversation;
  assert.deepEqual(await client.sendMessage({ tenant_id: ids.tenant, conversation_id: conversationId, id: messageId, input: { type: "button", index: 1 }, prompt_message_id: promptId }), flowReply);
  await client.sendMessage({ tenant_id: ids.tenant, conversation_id: conversationId, id: promptId, input: { type: "email_contact", contact } });
  assert.deepEqual(await client.findMessages({ tenant_id: ids.tenant, conversation_id: conversationId, limit: 20, cursor: "older" }), { items: flowReply.messages, cursor: null });
  assert.deepEqual(await client.getMessage({ tenant_id: ids.tenant, conversation_id: conversationId, message_id: "flow-reply" }), flowReply.messages[1]);
  const base = `/v1/client/tenants/${ids.tenant}/conversations/${conversationId}`;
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
  await client.findMessages({ tenant_id: ids.tenant, conversation_id: conversationId, limit: 20, cursor: "older" });
  assert.equal(calls[0].path, `/v1/client/tenants/${ids.tenant}/conversations/${conversationId}/messages`);
  assert.deepEqual(calls[0].query, { limit: "20", cursor: "older" });
  assert.equal(calls[0].headers.get("x-arky-support-token"), null);
  assert.equal(calls[0].headers.get("authorization"), `Bearer ${visitorToken}`);
  await assert.rejects(client.sendMessage({ tenant_id: ids.tenant, conversation_id: conversationId, id: "message-1", input: { type: "text", text: "x" } }), {
    name: "TypeError",
    message: "The conversation message id must be a canonical UUID v4 picked by the app",
  });
  assert.equal(calls.length, 1);
});

test("staff send a phone message and move their read mark with the newest message they read", async (context) => {
  const thread = conversationRecord({ type: { type: "phone" } });
  const answer = { conversation: thread, message: messageRecord({ type: "phone_message", author: staffActor, text: "See you at 10.", outgoing_message_ids: ["7d1f3b95-6a28-4c40-9e1b-2f5d8a0c3e67"] }, { sequence: 4 }) };
  const calls = recordFetch(context, (call) => call.path.endsWith("/phone-messages") ? answer : thread);
  const api = support().conversation;
  assert.deepEqual(await api.sendPhoneMessage({ tenant_id: TENANT_ID, conversation_id: conversationId, id: messageId, newest_message_sequence: 3, text: "See you at 10." }), answer);
  await api.sendPhoneMessage({ tenant_id: TENANT_ID, conversation_id: conversationId, id: promptId, newest_message_sequence: null, text: "Done.", resolve: true });
  await api.markRead({ tenant_id: TENANT_ID, conversation_id: conversationId, sequence: 4 });
  await api.markUnread({ tenant_id: TENANT_ID, conversation_id: conversationId, sequence: 2 });
  const base = `/v1/tenants/${TENANT_ID}/conversations/${conversationId}`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${base}/phone-messages`, { id: messageId, newest_message_sequence: 3, text: "See you at 10.", resolve: false }],
    ["POST", `${base}/phone-messages`, { id: promptId, newest_message_sequence: null, text: "Done.", resolve: true }],
    ["POST", `${base}/read`, { sequence: 4 }],
    ["POST", `${base}/unread`, { sequence: 2 }],
  ]);
  await assert.rejects(async () => api.sendPhoneMessage({ tenant_id: TENANT_ID, conversation_id: conversationId, id: "sms-1", newest_message_sequence: 3, text: "x" }), TypeError);
  assert.equal(calls.length, 4);
});

test("calls are listed with their filters, and a call's transcript and recording are read through the call routes", async (context) => {
  const stored = { type: "stored", mime_type: "audio/mpeg", size_bytes: 48_000, sha256: "c".repeat(64), delete_at: at + 2_592_000_000 };
  const login = { type: "network", provider_id: ids.picked };
  const operation = { assistant_id: proposalId, settings: { status: { type: "active" }, login, languages: ["bs"], instructions: "Book check-ups only.", tools: {} } };
  const answered = { assistant_session: { type: "session", step_key: "assistant", operation }, recording: stored, elevenlabs_conversation: { type: "kept", login, conversation_id: "conv_1" } };
  const item = { call: callMessage(answered, { type: "received" }), identity_id: ids.user, waiting_callback: true, access: "read" };
  const read = callMessage({ ...answered, transcript: [{ who: "caller", text: "Call me back, please.", at: 2_000 }] }, { type: "received" });
  const link = { url: "https://recordings.example.test/call.mp3?signature=x", expires_at: 1_900_000_300_000 };
  const calls = recordFetch(context, (call) => call.path.endsWith("/calls") ? { items: [item], cursor: "next" } : call.path.endsWith("/recording") ? link : read);
  const api = support().call;
  assert.deepEqual(Object.keys(api).sort(), ["find", "get", "getRecordingLink"]);
  assert.deepEqual(await api.find({ tenant_id: TENANT_ID, outcomes: ["missed", "booked"], waiting_callback: true, phone_number_id: phoneNumberId, query: "Ana", limit: 20, cursor: "page" }), { items: [item], cursor: "next" });
  await api.find({ tenant_id: TENANT_ID });
  assert.deepEqual(await api.get({ tenant_id: TENANT_ID, conversation_id: conversationId, message_id: messageId }), read);
  assert.deepEqual(await api.getRecordingLink({ tenant_id: TENANT_ID, conversation_id: conversationId, message_id: messageId }), link);
  const messages = `/v1/tenants/${TENANT_ID}/conversations/${conversationId}/messages/${messageId}`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `/v1/tenants/${TENANT_ID}/calls`, { outcomes: JSON.stringify(["missed", "booked"]), waiting_callback: "true", phone_number_id: phoneNumberId, query: "Ana", limit: "20", cursor: "page" }, null],
    ["GET", `/v1/tenants/${TENANT_ID}/calls`, {}, null],
    ["GET", `${messages}/call`, {}, null],
    ["GET", `${messages}/recording`, {}, null],
  ]);
});

test("a call read keeps a recording that is starting or failed and a proposal refused as not sold, as the Server sends them", async (context) => {
  const claim = { id: "4c1e8a52-7d39-4b06-9f2e-1a5d7c3b9e80", started_at: 1_900_000_000_000, deadline_at: 1_900_000_060_000, fence: 1 };
  const error = { type: "provider_rejected", message: "Call is not in-progress. Cannot start a recording.", provider_code: "21220", provider_http_status: 400, at: 1_900_000_002_000 };
  const proposal = { id: proposalId, tool_key: "cancel", command: { type: "cancel", order_id: ids.order, order_booking_line_item_id: ids.line }, state: { type: "refused", confirmation: { type: "spoken", caller_text: "Yes, cancel it." }, reason: "not_sold", at: 1_900_000_003_000 } };
  const starting = callMessage({ recording: { type: "starting", claim }, proposals: [proposal] });
  const failed = callMessage({ recording: { type: "failed", error }, proposals: [proposal] });
  const answers = [starting, failed];
  const calls = recordFetch(context, () => answers.shift());
  const api = support().call;
  const read = { tenant_id: TENANT_ID, conversation_id: conversationId, message_id: messageId };
  assert.deepEqual(await api.get(read), starting);
  assert.deepEqual(await api.get(read), failed);
  assert.equal(calls.length, 2);
});

test("a call read keeps a booking by phone link the caller confirmed and the link refusals, as the Server sends them", async (context) => {
  const interval = { from: 1_900_000_600_000, to: 1_900_002_400_000 };
  const command = { type: "book_by_phone_link", booking_offering_id: "6a2e4c8f-1b3d-4f5a-9c7e-2d4f6a8c0e1b", tenant_location_id: "3c5e7a9b-1d2f-4b6a-8c0e-4f6a8c0e2d1b", interval, contact_name: { first_name: "Ana", last_name: "Horvat" }, number: "+38761234567" };
  const confirmation = { type: "spoken", caller_text: "Yes, text me the link." };
  const sent = { id: proposalId, tool_key: "book", command, state: { type: "link_sent", confirmation, at: 1_900_000_004_000 } };
  const refusals = ["contact_proof_required", "link_unavailable", "too_many_links"].map((reason) => ({ ...sent, state: { type: "refused", confirmation, reason, at: 1_900_000_005_000 } }));
  const message = callMessage({ proposals: [sent, ...refusals] });
  const calls = recordFetch(context, () => message);
  assert.deepEqual(await support().call.get({ tenant_id: TENANT_ID, conversation_id: conversationId, message_id: messageId }), message);
  assert.equal(calls.length, 1);
});

test("a storefront chat answers the assistant's proposal with a bodiless confirm or decline under the user's session", async (context) => {
  const answered = { id: messageId, conversation_id: conversationId, sequence: 4, type: { type: "assistant_reply", text: "Booked.", proposal: { type: "proposal", proposal: { id: proposalId, tool_key: "cancel", command: { type: "cancel", order_id: ids.order, order_booking_line_item_id: ids.line }, state: { type: "closed", reason: "declined", at: 2 } } } }, created_at: 1, updated_at: 2 };
  const calls = recordFetch(context, () => answered);
  const client = storefront().support.conversation;
  assert.deepEqual(await client.confirmProposal({ tenant_id: ids.tenant, conversation_id: conversationId, message_id: messageId, proposal_id: proposalId }), answered);
  assert.deepEqual(await client.declineProposal({ tenant_id: ids.tenant, conversation_id: conversationId, message_id: messageId, proposal_id: proposalId }), answered);
  const base = `/v1/client/tenants/${ids.tenant}/conversations/${conversationId}/messages/${messageId}/proposals/${proposalId}`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `${base}/confirm`, {}, null],
    ["POST", `${base}/decline`, {}, null],
  ]);
  for (const call of calls) assert.equal(call.headers.get("authorization"), `Bearer ${visitorToken}`);
});

test("a storefront chat starts with its subject and moves the user's read mark", async (context) => {
  const started = { conversation: { ...storefrontConversation(), type: { type: "chat", language: "bs", subject: "Order 42" } }, messages: [] };
  const calls = recordFetch(context, (call) => call.path.endsWith("/read") ? { ...started.conversation, identity_read: { type: "through", sequence: 3 } } : started);
  const client = storefront().support.conversation;
  assert.deepEqual(await client.start({ tenant_id: ids.tenant, id: conversationId, language: "bs", inbox_key: "default", subject: "Order 42" }), started);
  assert.deepEqual((await client.markRead({ tenant_id: ids.tenant, conversation_id: conversationId, sequence: 3 })).identity_read, { type: "through", sequence: 3 });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/client/tenants/${ids.tenant}/conversations`, { id: conversationId, language: "bs", inbox_key: "default", subject: "Order 42" }],
    ["POST", `/v1/client/tenants/${ids.tenant}/conversations/${conversationId}/read`, { sequence: 3 }],
  ]);
  for (const call of calls) assert.equal(call.headers.get("authorization"), `Bearer ${visitorToken}`);
});

test("a signed-in user pages their own chats, newest message first, under their own session", async (context) => {
  const newer = { ...storefrontConversation({ type: "waiting_for_tenant", reason: "message" }), newest_message_at: 9, unread: true };
  const older = { ...storefrontConversation({ type: "resolved" }), id: promptId, identity_read: { type: "through", sequence: 4 }, newest_message_at: 5, unread: false };
  const calls = recordFetch(context, (_call, count) => count === 1 ? { items: [newer], cursor: "next:+/=" } : { items: [older], cursor: null });
  const client = createClient({ ...fixedIdFactories, apiUrl, sessionStorage: signedInStorage() }).support.conversation;
  const first = await client.find({ tenant_id: ids.tenant, limit: 1 });
  assert.deepEqual(first, { items: [newer], cursor: "next:+/=" });
  assert.deepEqual(await client.find({ tenant_id: ids.tenant, limit: 1, cursor: first.cursor }), { items: [older], cursor: null });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `/v1/client/tenants/${ids.tenant}/conversations`, { limit: "1" }, null],
    ["GET", `/v1/client/tenants/${ids.tenant}/conversations`, { limit: "1", cursor: "next:+/=" }, null],
  ]);
  for (const call of calls) {
    assert.equal(call.headers.get("authorization"), `Bearer ${accessToken}`);
    for (const named of ["identity_id", "tenant_id", "contact", "sort_field"]) assert.equal(named in call.query, false, named);
  }
});

test("a visitor's chat list is refused with 403 and keeps the visitor's session", async (context) => {
  const calls = recordFetch(context, () => errorResponse(403, "GENERAL.FORBIDDEN", "Forbidden"));
  const client = storefront().support.conversation;
  await assert.rejects(client.find({ tenant_id: ids.tenant }), { statusCode: 403, code: "GENERAL.FORBIDDEN" });
  assert.deepEqual(calls.map(({ method, path, query }) => [method, path, query]), [[ "GET", `/v1/client/tenants/${ids.tenant}/conversations`, {}]]);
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
  const start = { tenant_id: TENANT_ID, id: conversationId, message_id: messageId, inbox_id: inboxId, identity_id: ids.user, language: "bs", subject: "Nalaz", text: "Nalaz je stigao." };
  assert.deepEqual(await api.startChat(start), answer);
  const scan = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], "scan.png", { type: "image/png" });
  const report = new File(["%PDF-1.4 %%EOF"], "report.pdf", { type: "application/pdf" });
  await api.startChat({ ...start, files: [scan, report] });
  await api.reply({ tenant_id: TENANT_ID, conversation_id: conversationId, id: promptId, newest_message_sequence: 2, text: "Evo slike.", delivery: "chat", files: [scan] });
  await api.reply({ tenant_id: TENANT_ID, conversation_id: conversationId, id: promptId, newest_message_sequence: 2, text: "Bez datoteka.", delivery: "chat", files: [] });
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [
    ["POST", `/v1/tenants/${TENANT_ID}/conversations/chats`],
    ["POST", `/v1/tenants/${TENANT_ID}/conversations/chats`],
    ["POST", `/v1/tenants/${TENANT_ID}/conversations/${conversationId}/messages`],
    ["POST", `/v1/tenants/${TENANT_ID}/conversations/${conversationId}/messages`],
  ]);
  const { tenant_id, ...chat } = start;
  assert.deepEqual(calls[0].body, chat);
  assert.ok(calls[1].body instanceof FormData, "a chat start with files is one multipart request");
  assert.deepEqual(JSON.parse(calls[1].body.get("chat")), chat);
  assert.deepEqual(calls[1].body.getAll("file-0").map((file) => file.name), ["scan.png"]);
  assert.deepEqual(calls[1].body.getAll("file-1").map((file) => file.name), ["report.pdf"]);
  assert.ok(calls[2].body instanceof FormData, "a reply with files is one multipart request");
  assert.deepEqual(JSON.parse(calls[2].body.get("reply")), { id: promptId, newest_message_sequence: 2, text: "Evo slike.", delivery: "chat" });
  assert.equal(calls[2].body.get("file-0").name, "scan.png");
  assert.deepEqual(calls[3].body, { id: promptId, newest_message_sequence: 2, text: "Bez datoteka.", delivery: "chat" });
  await assert.rejects(async () => api.reply({ tenant_id: TENANT_ID, conversation_id: conversationId, id: promptId, newest_message_sequence: 2, text: "Prazno.", delivery: "chat", files: [new File([], "empty.pdf")] }), {
    name: "TypeError",
    message: "The file 'empty.pdf' is empty",
  });
  assert.equal(calls.length, 4);
});

test("staff text a user straight into their Phone thread of one inbox and reopen a resolved conversation", async (context) => {
  const thread = conversationRecord({ type: { type: "phone" } });
  const reopened = conversationRecord({ type: { type: "phone" }, state: { type: "waiting_for_tenant", reason: "reopened" } });
  const texted = { conversation: thread, message: messageRecord({ type: "phone_message", author: staffActor, text: "Vrijeme je za kontrolu.", outgoing_message_ids: [] }) };
  const calls = recordFetch(context, (call) => call.path.endsWith("/reopen") ? reopened : texted);
  const api = support().conversation;
  assert.deepEqual(await api.sendIdentityPhoneMessage({ tenant_id: TENANT_ID, identity_id: ids.user, inbox_id: inboxId, id: messageId, text: "Vrijeme je za kontrolu." }), texted);
  await api.sendIdentityPhoneMessage({ tenant_id: TENANT_ID, identity_id: ids.user, inbox_id: promptId, id: promptId, text: "Vidimo se.", resolve: true });
  assert.deepEqual(await api.reopen({ tenant_id: TENANT_ID, conversation_id: conversationId, newest_message_sequence: 4 }), reopened);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/tenants/${TENANT_ID}/identities/${ids.user}/sms`, { id: messageId, inbox_id: inboxId, text: "Vrijeme je za kontrolu.", resolve: false }],
    ["POST", `/v1/tenants/${TENANT_ID}/identities/${ids.user}/sms`, { id: promptId, inbox_id: promptId, text: "Vidimo se.", resolve: true }],
    ["POST", `/v1/tenants/${TENANT_ID}/conversations/${conversationId}/reopen`, { newest_message_sequence: 4 }],
  ]);
  assert.equal("newest_message_sequence" in calls[0].body, false, "a staff SMS to a user names no message");
});

test("a user opens a file of the tenant's reply through their own session", async (context) => {
  const sha256 = "a".repeat(64);
  const link = { url: "https://files.test/report.pdf", expires_at: 300_000 };
  const calls = recordFetch(context, () => link);
  const client = storefront().support.conversation;
  assert.deepEqual(await client.getAttachmentLink({ tenant_id: ids.tenant, conversation_id: conversationId, message_id: messageId, sha256 }), link);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["GET", `/v1/client/tenants/${ids.tenant}/conversations/${conversationId}/messages/${messageId}/attachments/${sha256}`, null],
  ]);
  assert.equal(calls[0].headers.get("authorization"), `Bearer ${visitorToken}`);
});

test("a client conversation streams SSE events and submits helpful feedback", async (context) => {
  const finalReply = {
    conversation: storefrontConversation({ type: "agent", agent_id: proposalId, hand_over: { type: "tenant", target: { type: "all" } } }),
    messages: [{ id: messageId, conversation_id: conversationId, sequence: 2, type: { type: "agent_reply", agent_id: proposalId, text: "Hello there" }, created_at: 2, updated_at: 2 }],
  };
  const sseBody = [
    "event: tool\ndata: " + JSON.stringify({ event: "tool", tool_key: "find_slots", name: "find_slots", status: "running" }),
    "event: delta\ndata: " + JSON.stringify({ event: "delta", text: "Hello " }),
    "event: delta\ndata: " + JSON.stringify({ event: "delta", text: "there" }),
    "event: done\ndata: " + JSON.stringify({ event: "done", reply: finalReply }),
  ].join("\n\n") + "\n\n";
  const streamCalls = [];
  context.mock.method(globalThis, "fetch", async (input, init = {}) => {
    const url = new URL(String(input));
    streamCalls.push({ method: init.method ?? "GET", path: url.pathname, headers: new Headers(init.headers), body: init.body ? JSON.parse(String(init.body)) : null });
    if (url.pathname.endsWith("/messages/stream")) {
      return new Response(sseBody, { status: 200, headers: { "content-type": "text/event-stream" } });
    }
    return new Response(null, { status: 204 });
  });
  const events = [];
  const client = storefront().support.conversation;
  const reply = await client.streamMessage({
    tenant_id: ids.tenant,
    conversation_id: conversationId,
    id: messageId,
    input: { type: "text", text: "Hi" },
    onEvent: (event) => events.push(event),
  });
  await client.submitFeedback({ tenant_id: ids.tenant, conversation_id: conversationId, message_id: messageId, rating: "helpful", comment: "Clear" });
  assert.deepEqual(reply, finalReply);
  assert.deepEqual(events.map((event) => event.event), ["tool", "delta", "delta", "done"]);
  assert.deepEqual(streamCalls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/client/tenants/${ids.tenant}/conversations/${conversationId}/messages/stream`, { id: messageId, input: { type: "text", text: "Hi" } }],
    ["POST", `/v1/client/tenants/${ids.tenant}/conversations/${conversationId}/messages/${messageId}/feedback`, { helpful: true, comment: "Clear" }],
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
  assert.deepEqual(await api.addParticipant({ tenant_id: TENANT_ID, conversation_id: conversationId, participant: { type: "tenant", identity_id: ids.member } }), conversation);
  await api.addParticipant({ tenant_id: TENANT_ID, conversation_id: conversationId, participant: { type: "agent", agent_id: proposalId } });
  await api.removeParticipant({ tenant_id: TENANT_ID, conversation_id: conversationId, participant_id: ids.member });
  assert.deepEqual(await api.handBackToAgent({ tenant_id: TENANT_ID, conversation_id: conversationId, agent_id: proposalId }), conversation);
  const base = `/v1/tenants/${TENANT_ID}/conversations/${conversationId}`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${base}/participants`, { participant: { type: "tenant", identity_id: ids.member } }],
    ["POST", `${base}/participants`, { participant: { type: "agent", agent_id: proposalId } }],
    ["DELETE", `${base}/participants/${ids.member}`, null],
    ["POST", `${base}/hand-back`, { agent_id: proposalId }],
  ]);
  for (const call of calls) assert.equal("tenant_id" in (call.body ?? {}), false);
});

test("a participant change the Server refuses keeps its conversation code", async (context) => {
  const codes = ["CONVERSATION.PARTICIPANT_NOT_MEMBER", "CONVERSATION.AGENT_NOT_ALLOWED", "CONVERSATION.NO_CHAT", "CONVERSATION.USER_STAYS", "CONVERSATION.AGENT_NOT_LISTED", "CONVERSATION.FLOW_RUNNING"];
  let next = 0;
  const calls = recordFetch(context, () => errorResponse(409, codes[next++], "Refused"));
  const api = support().conversation;
  const attempts = [
    () => api.addParticipant({ tenant_id: TENANT_ID, conversation_id: conversationId, participant: { type: "tenant", identity_id: ids.member } }),
    () => api.addParticipant({ tenant_id: TENANT_ID, conversation_id: conversationId, participant: { type: "agent", agent_id: proposalId } }),
    () => api.addParticipant({ tenant_id: TENANT_ID, conversation_id: conversationId, participant: { type: "agent", agent_id: proposalId } }),
    () => api.removeParticipant({ tenant_id: TENANT_ID, conversation_id: conversationId, participant_id: ids.user }),
    () => api.handBackToAgent({ tenant_id: TENANT_ID, conversation_id: conversationId, agent_id: proposalId }),
    () => api.handBackToAgent({ tenant_id: TENANT_ID, conversation_id: conversationId, agent_id: proposalId }),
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

test("a call's provider posts are paged for one provider and resolved under their version", async (context) => {
  const networkProviderId = "1d3f5b7a-9c2e-4f6a-8b0d-2e4f6a8c0e1b";
  const twilio = providerPost({ type: "twilio_call", tenant_id: TENANT_ID, provider_id: ids.picked, phone_number_id: phoneNumberId, event: { type: "status", call_sid: `CA${"1".repeat(32)}`, status: "completed" } }, inReview);
  const elevenLabs = providerPost({ type: "eleven_labs_call", tenant_id: TENANT_ID, provider_id: networkProviderId, conversation_message_id: messageId, event: { type: "transcription", conversation_id: "conv_1" } }, unmatched);
  const calls = recordFetch(context, (call) => {
    const post = call.path.includes("/twilio") ? twilio : elevenLabs;
    return call.method === "GET" ? { items: [post], cursor: null } : post;
  });
  const api = support();
  assert.deepEqual(await api.twilioPost.find({ tenant_id: TENANT_ID, provider_id: ids.picked, status: "review", limit: 10 }), { items: [twilio], cursor: null });
  assert.deepEqual(await api.elevenLabsPost.find({ tenant_id: TENANT_ID, provider_id: networkProviderId, status: "unmatched", cursor: "next" }), { items: [elevenLabs], cursor: null });
  assert.deepEqual(await api.twilioPost.resolve({ tenant_id: TENANT_ID, id: messageId, expected_updated_at: 3, resolution: "apply" }), twilio);
  await api.elevenLabsPost.resolve({ tenant_id: TENANT_ID, id: messageId, expected_updated_at: 3, resolution: "ignore", reason: "Test call" });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `/v1/tenants/${TENANT_ID}/provider-events/twilio`, { provider_id: ids.picked, status: "review", limit: "10" }, null],
    ["GET", `/v1/tenants/${TENANT_ID}/provider-events/elevenlabs`, { provider_id: networkProviderId, status: "unmatched", cursor: "next" }, null],
    ["POST", `/v1/tenants/${TENANT_ID}/provider-events/twilio/${messageId}/resolve`, {}, { expected_updated_at: 3, resolution: "apply" }],
    ["POST", `/v1/tenants/${TENANT_ID}/provider-events/elevenlabs/${messageId}/resolve`, {}, { expected_updated_at: 3, resolution: "ignore", reason: "Test call" }],
  ]);
  for (const provider of [{}, { provider_id: "twilio" }]) {
    await assert.rejects(async () => api.twilioPost.find({ tenant_id: TENANT_ID, status: "review", ...provider }), TypeError);
  }
  assert.equal(calls.length, 4);
});

test("a clinic's Viber and WhatsApp reports through the network's provider are paged by that provider and resolved under their version", async (context) => {
  const networkProviderId = "7b9d1f3a-5c2e-4a6b-8d0f-1a3c5e7b9d2f";
  const viber = providerPost({ type: "viber", tenant_id: TENANT_ID, provider_id: networkProviderId, outgoing_message_id: promptId, event: { type: "delivered", message_id: "viber-1" } }, inReview);
  const whatsApp = providerPost({ type: "whats_app", tenant_id: TENANT_ID, provider_id: networkProviderId, outgoing_message_id: promptId, event: { type: "failed", message_id: "wamid-1", code: "131026" } }, unmatched);
  const calls = recordFetch(context, (call) => {
    const post = call.path.includes("/viber") ? viber : whatsApp;
    return call.method === "GET" ? { items: [post], cursor: null } : post;
  });
  const api = support();
  assert.deepEqual(await api.viberPost.find({ tenant_id: TENANT_ID, provider_id: networkProviderId, status: "review", limit: 10 }), { items: [viber], cursor: null });
  assert.deepEqual(await api.whatsAppPost.find({ tenant_id: TENANT_ID, provider_id: networkProviderId, status: "unmatched", cursor: "next" }), { items: [whatsApp], cursor: null });
  await api.viberPost.resolve({ tenant_id: TENANT_ID, id: messageId, expected_updated_at: 3, resolution: "apply" });
  await api.whatsAppPost.resolve({ tenant_id: TENANT_ID, id: messageId, expected_updated_at: 3, resolution: "ignore", reason: "Sent by hand" });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `/v1/tenants/${TENANT_ID}/provider-events/viber`, { provider_id: networkProviderId, status: "review", limit: "10" }, null],
    ["GET", `/v1/tenants/${TENANT_ID}/provider-events/whatsapp`, { provider_id: networkProviderId, status: "unmatched", cursor: "next" }, null],
    ["POST", `/v1/tenants/${TENANT_ID}/provider-events/viber/${messageId}/resolve`, {}, { expected_updated_at: 3, resolution: "apply" }],
    ["POST", `/v1/tenants/${TENANT_ID}/provider-events/whatsapp/${messageId}/resolve`, {}, { expected_updated_at: 3, resolution: "ignore", reason: "Sent by hand" }],
  ]);
  await assert.rejects(async () => api.viberPost.find({ tenant_id: TENANT_ID, provider_id: "viber", status: "review" }), TypeError);
  assert.equal(calls.length, 4);
});

test("the inbox lists unread or unassigned threads, and a history reads the messages after a sequence oldest first", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: null }));
  await support().conversation.find({ tenant_id: TENANT_ID, unread: true, unassigned: true, limit: 20 });
  await support().conversation.find({ tenant_id: TENANT_ID, unread: false, assigned_identity_id: ids.member });
  await support().conversation.findMessages({ tenant_id: TENANT_ID, conversation_id: conversationId, after_sequence: 41, limit: 50 });
  assert.deepEqual(calls.map(({ method, path, query }) => [method, path, query]), [
    ["GET", `/v1/tenants/${TENANT_ID}/conversations`, { unread: "true", unassigned: "true", limit: "20" }],
    ["GET", `/v1/tenants/${TENANT_ID}/conversations`, { unread: "false", assigned_identity_id: ids.member }],
    ["GET", `/v1/tenants/${TENANT_ID}/conversations/${conversationId}/messages`, { after_sequence: "41", limit: "50" }],
  ]);
});

test("a signed-in user pages her chats and phone thread from Arky's own records, newest created first", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: null }));
  assert.deepEqual(await storefront().support.conversation.findAll({ tenant_id: ids.tenant, limit: 20, cursor: "threads:2" }), { items: [], cursor: null });
  assert.deepEqual(await storefront().support.conversation.findMessages({ tenant_id: ids.tenant, conversation_id: conversationId, after_sequence: 7 }), { items: [], cursor: null });
  assert.deepEqual(calls.map(({ method, path, query }) => [method, path, query]), [
    ["GET", `/v1/client/tenants/${ids.tenant}/conversations/all`, { limit: "20", cursor: "threads:2" }],
    ["GET", `/v1/client/tenants/${ids.tenant}/conversations/${conversationId}/messages`, { after_sequence: "7" }],
  ]);
});
