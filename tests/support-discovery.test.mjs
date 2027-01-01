import assert from "node:assert/strict";
import { File } from "node:buffer";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { createArky, initialize } from "../dist/index.js";
import { accessToken, apiUrl, errorResponse, fixedIdFactories, ids, signedInStorage, recordFetch, visitorStorage, visitorToken } from "./helpers/arky-fixtures.mjs";

const SPACE_ID = "7d4b2e90-5c16-4a83-bf07-3e9a1c6d8f25";
const conversationId = "7c2e9a41-5b3d-4f86-a1e0-3d4c2b9f6e18";
const messageId = "2a6d8f13-9c47-4e05-b1a8-6f3e0c2d7b95";
const promptId = "8b3e5d71-2c96-4f04-a7d1-9e2c4b6a8f30";
const addressId = "4b6d8f0a-2e3a-4b7d-9f1c-3e5a7b9d1f2a";
const replyRuleId = "5e1a9c37-4b28-4d60-8f13-2c7a6e0b9d45";
const returnsRuleId = "8e0a2c4e-6b7d-4f9a-b1c3-5d7f9b1d3f5a";
const phoneNumberId = "9d2f6b41-7a38-4c05-b1e9-3f6a8c2d5e70";
const proposalId = "6b4d8f20-1a3c-4e57-9b2d-7f0c5e3a1d86";
const stepId = "578486a2-0e21-4a8a-a89f-88f72c846ed9";
const channelId = "1a9d4c72-6f3b-4e08-b2d5-9c1e3a7f5b40";
const inviteId = "9f1e3a5b-4c2d-48e0-a6f7-2b3d5c8e1a94";
const contact = { email: "buyer@example.test", language: "bs" };
const inboxId = "3f8a1c62-9d4e-4b07-a5c3-8e1d6f2b9a40";

function arky() {
  return createArky({ apiUrl: "https://support-contract.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
}

function support() {
  return arky().support;
}

test("an inbox is read by its key, and people without the right to its setup read which channels and assistants it has", async (context) => {
  const inbox = { id: inboxId, space_id: SPACE_ID, key: "welcome", channels: [], created_at: at, updated_at: at };
  const summary = {
    id: inboxId,
    key: "welcome",
    channels: [{ id: channelId, key: "web", type: "chat", agents: [{ id: stepId, key: "doctor", status: { type: "active" } }] }],
  };
  const calls = recordFetch(context, (call) => call.path.endsWith("/summaries") ? { items: [summary], cursor: "next:+/=" } : inbox);
  const api = support().inbox;
  assert.deepEqual(await api.getByKey({ space_id: SPACE_ID, key: "welcome/desk" }), inbox);
  assert.deepEqual(await api.findSummaries({ space_id: SPACE_ID, limit: 20 }), { items: [summary], cursor: "next:+/=" });
  await api.findSummaries({ space_id: SPACE_ID, cursor: "next:+/=" });
  const base = `/v1/spaces/${SPACE_ID}/inboxes`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `${base}/by-key/welcome%2Fdesk`, {}, null],
    ["GET", `${base}/summaries`, { limit: "20" }, null],
    ["GET", `${base}/summaries`, { cursor: "next:+/=" }, null],
  ]);
});

function storefront() {
  return createArky({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
}

function storefrontConversation(state = "flow") {
  return { id: conversationId, inbox_id: inboxId, subject: { type: "none" }, type: { type: "chat", language: "bs" }, state, unread: true, newest_message_at: 1, user_read: { type: "unread" }, created_at: 1, updated_at: 1 };
}

const at = 1_900_000_000_000;
const chatSender = { identity_id: ids.user, acting: { type: "self_only" } };
const mailbox = (email, name = { type: "none" }) => ({ email, name });

function conversationRecord(overrides = {}) {
  return {
    id: conversationId,
    space_id: SPACE_ID,
    inbox_id: inboxId,
    channel_id: channelId,
    subject: { type: "text", text: "Delivery" },
    participants: { [ids.user]: { type: "identity", read: { type: "unread" } } },
    assignee: { type: "none" },
    type: { type: "email", contact, automation_node_id: replyRuleId },
    state: { type: "waiting_for_space", reason: "direct" },
    context: { inputs: {}, extractions: [] },
    next_message_sequence: 2,
    newest_message_at: at,
    unread: true,
    access: "write",
    created_at: at,
    updated_at: at + 1,
    ...overrides,
  };
}

function messageRecord(type, overrides = {}) {
  return { id: messageId, space_id: SPACE_ID, conversation_id: conversationId, sequence: 1, type, created_at: at, updated_at: at + 1, ...overrides };
}

function emailHeaders(from, to, subject) {
  return { message_id: `<${messageId}@northwind.example>`, in_reply_to: [], references: [], from, reply_to: [], to: [to], cc: [], subject, auto_submitted: { type: "none" }, precedence: { type: "none" } };
}

function staffReply(text, delivery = { type: "none" }) {
  return { type: "space_reply", identity_id: ids.member, text, media_ids: [], delivery };
}

const emailDelivery = {
  type: "email",
  email: {
    provider_id: addressId,
    message_id: "9e3b5d17-2c48-4a60-8f1d-7b2e4c6a9d03",
    headers: emailHeaders(mailbox("support@northwind.example", { type: "text", text: "Northwind support" }), mailbox(contact.email), "Delivery"),
    send_status: { type: "waiting" },
  },
};

function callRecord({ recording = { type: "none" }, ...overrides } = {}) {
  return {
    step_id: stepId,
    source: {
      type: "phone",
      provider_id: phoneNumberId,
      provider_call_id: `CA${"1".repeat(32)}`,
      caller: { type: "known", identity_id: ids.user, number: "+38761234567" },
      turn: 1,
      ring: { type: "answered" },
      transfer: { type: "none" },
      recording,
    },
    voice_sessions: [],
    state: { type: "ended", handler: "agent", connected_at: at, outcome: "callback", at: at + 60_000 },
    transcript: [],
    proposals: [],
    callback: { type: "none" },
    failure: { type: "none" },
    ...overrides,
  };
}

function callMessage(callOverrides = {}, transcriptState = { type: "not_expected" }) {
  return messageRecord({ type: "call", call: callRecord(callOverrides) }, { transcript_state: transcriptState });
}

test("staff starts an email conversation for a contact with the automation trigger its replies are sent under and retained caller-picked IDs", async (context) => {
  const answer = {
    conversation: conversationRecord({ unread: false }),
    message: messageRecord(staffReply("We can help.", emailDelivery)),
  };
  const calls = recordFetch(context, () => answer);
  const params = { space_id: SPACE_ID, id: conversationId, message_id: messageId, inbox_id: inboxId, identity_id: ids.user, contact, subject: "Delivery", automation_node_id: replyRuleId, text: "We can help.", media_ids: [] };
  assert.deepEqual(await support().inboxConversation.startEmail(params), answer);
  assert.deepEqual(await support().inboxConversation.startEmail(params), answer);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].path, `/v1/spaces/${SPACE_ID}/inbox-conversations`);
  const { space_id, ...body } = params;
  assert.deepEqual(calls[0].body, body);
  assert.deepEqual(calls[1].body, body);
  for (const removed of ["email", "language", "sender_provider_id", "email_template_id", "reply"]) assert.equal(removed in calls[0].body, false, removed);
});

test("staff choose the automation trigger a conversation's replies are sent under, and a reply sends its own text without a template", async (context) => {
  const chosen = conversationRecord({ type: { type: "email", contact, automation_node_id: returnsRuleId } });
  const answer = { conversation: chosen, message: messageRecord(staffReply("Your parcel ships today.", emailDelivery), { id: promptId, sequence: 2 }) };
  const calls = recordFetch(context, (call) => call.path.endsWith("/reply-email") ? chosen : answer);
  const api = support().inboxConversation;
  assert.deepEqual(await api.selectReplyEmail({ space_id: SPACE_ID, conversation_id: conversationId, expected_automation_node_id: replyRuleId, automation_node_id: returnsRuleId }), chosen);
  await api.reply({ space_id: SPACE_ID, conversation_id: conversationId, id: promptId, newest_message_sequence: 6, text: "Your parcel ships today.", media_ids: [], delivery: "email", resolve: false });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${SPACE_ID}/inbox-conversations/${conversationId}/reply-email`, { expected_automation_node_id: replyRuleId, automation_node_id: returnsRuleId }],
    ["POST", `/v1/spaces/${SPACE_ID}/inbox-conversations/${conversationId}/messages`, { id: promptId, newest_message_sequence: 6, text: "Your parcel ships today.", media_ids: [], delivery: "email", resolve: false }],
  ]);
  assert.equal("expected_updated_at" in calls[0].body, false);
  assert.equal("expected_updated_at" in calls[1].body, false);
  assert.equal("selectSendingAddress" in api, false);
});

test("staff show or hide a received email in the chat with the message version they read", async (context) => {
  const received = {
    type: "received_email",
    text: "Where is my parcel?",
    email: { provider_id: addressId, provider_email_id: "re_1", received_at: at, headers: emailHeaders(mailbox(contact.email), mailbox("support@northwind.example"), "Delivery") },
    media_ids: [],
    left_out_attachments: [],
    reply_link: { type: "none" },
    visible_in_chat: true,
  };
  const message = messageRecord(received, { sequence: 3, updated_at: 7 });
  const calls = recordFetch(context, () => message);
  const api = support().inboxConversation;
  assert.deepEqual(await api.changeChatVisibility({ space_id: SPACE_ID, conversation_id: conversationId, message_id: messageId, expected_updated_at: 6, visible_in_chat: true }), message);
  await api.changeChatVisibility({ space_id: SPACE_ID, conversation_id: conversationId, message_id: "message/one", expected_updated_at: 7, visible_in_chat: false });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${SPACE_ID}/inbox-conversations/${conversationId}/messages/${messageId}/chat-visibility`, { expected_updated_at: 6, visible_in_chat: true }],
    ["POST", `/v1/spaces/${SPACE_ID}/inbox-conversations/${conversationId}/messages/message%2Fone/chat-visibility`, { expected_updated_at: 7, visible_in_chat: false }],
  ]);
  await assert.rejects(async () => api.changeChatVisibility({ space_id: SPACE_ID, conversation_id: conversationId, message_id: messageId, expected_updated_at: 7 }), {
    name: "TypeError",
    message: "Chat visibility needs an explicit choice",
  });
  assert.equal(calls.length, 2);
});

test("the conversation inbox keeps native multi-status filters, the contact filter and its opaque continuation", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: "next:+/=" }));
  const filters = {
    index: "conversations",
    statuses: ["flow", "agent", "waiting_for_space", "active"],
    contact: "email",
    inbox_id: inboxId,
    identity_id: ids.user,
    assigned_identity_id: ids.member,
    participant_identity_id: ids.member,
    query: "refund",
    sort_field: "created_at",
    sort_direction: "asc",
    limit: 1,
  };
  const first = await support().inboxConversation.find({ space_id: SPACE_ID, ...filters });
  assert.deepEqual(first.items, []);
  await support().inboxConversation.find({ space_id: SPACE_ID, ...filters, cursor: first.cursor });
  assert.equal(calls.length, 2);
  for (const call of calls) {
    assert.equal(call.method, "POST");
    assert.equal(call.path, `/v1/spaces/${SPACE_ID}/inbox-conversations/query`);
    assert.equal(call.body.index, "conversations");
    assert.deepEqual(call.body.statuses, filters.statuses);
  }
  assert.equal(calls[1].body.cursor, "next:+/=");
  for (const removed of ["conversation", "agent", "findConversations", "findAgents", "getConversation", "getConversationMessage", "sendConversationMessage", "channel", "ai", "desk", "assistant"]) {
    assert.equal(removed in support(), false, removed);
  }
});

test("inboxes send their flat filters via .find before paging without removed standalone agents", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: "next:+/=" }));
  const inboxParams = { index: "inboxes", key: "welcome", query: "Bravo", sort_field: "updated_at", sort_direction: "asc", limit: 1 };
  const firstInbox = await support().inbox.find({ space_id: SPACE_ID, ...inboxParams });
  await support().inbox.find({ space_id: SPACE_ID, ...inboxParams, cursor: firstInbox.cursor });
  const [i1, i2] = calls;
  assert.equal(i1.path, `/v1/spaces/${SPACE_ID}/inboxes/query`);
  assert.deepEqual(i1.body, inboxParams);
  assert.equal(i2.body.cursor, "next:+/=");
  assert.equal(calls.length, 2);
  assert.ok(calls.every((call) => call.method === "POST"));
});

test("conversation history pages its messages with the empty-page continuation and reads one message exactly", async (context) => {
  const conversation = conversationRecord({
    participants: {
      [ids.user]: { type: "identity", read: { type: "through", sequence: 1 } },
      [ids.member]: { type: "space", read: { type: "unread" } },
    },
    assignee: { type: "identity", identity_id: ids.member },
    type: { type: "chat_and_email", contact, identity_id: ids.user, automation_node_id: replyRuleId },
    access: "read",
  });
  const message = messageRecord({ type: "chat", ...chatSender, text: "Help", media_ids: [] });
  const calls = recordFetch(context, (_call, count) => count === 1
    ? conversation
    : count === 2 ? { items: [], cursor: "older:+/=" }
    : count === 3 ? { items: [message], cursor: null } : message);
  const api = support().inboxConversation;
  assert.deepEqual(await api.get({ space_id: SPACE_ID, conversation_id: conversationId }), conversation);
  const first = await api.findMessages({ space_id: SPACE_ID, conversation_id: conversationId, limit: 1 });
  assert.deepEqual(first, { items: [], cursor: "older:+/=" });
  assert.deepEqual(await api.findMessages({ space_id: SPACE_ID, conversation_id: conversationId, limit: 1, cursor: first.cursor }), { items: [message], cursor: null });
  assert.deepEqual(await api.getMessage({ space_id: SPACE_ID, conversation_id: conversationId, message_id: messageId }), message);
  assert.equal("getAttachmentLink" in api, false);
  assert.equal(calls.length, 4);
  assert.ok(calls.every((call) => call.method === "GET" && call.body === null));
  const base = `/v1/spaces/${SPACE_ID}/inbox-conversations/${conversationId}`;
  assert.deepEqual(calls.map(({ path, query }) => [path, query]), [
    [base, {}],
    [`${base}/messages`, { limit: "1" }],
    [`${base}/messages`, { limit: "1", cursor: "older:+/=" }],
    [`${base}/messages/${messageId}`, {}],
  ]);
});

test("channel-owned inboxes with embedded agent steps and conversation lifecycle carry app-picked ids and expected versions cleanly", async (context) => {
  const savedInbox = ({ id = inboxId, key, channels }) => ({
    id,
    space_id: SPACE_ID,
    key,
    channels: channels.map((channel) => ({
      id: randomUUID(),
      key: channel.key,
      step_key: channel.step_key,
      default_language: channel.default_language,
      type: channel.type,
      steps: channel.steps.map((step) => ({ id: randomUUID(), key: step.key, type: step.type })),
    })),
    created_at: at,
    updated_at: at + 1,
  });
  const calls = recordFetch(context, (call) =>
    call.method === "DELETE"
      ? { deleted: true }
      : call.path.includes("/inboxes")
        ? savedInbox(call.body)
        : conversationRecord(),
  );
  const api = support();
  const agentConfig = {
    timezone: "Europe/Sarajevo",
    status: { type: "active" },
    model: { type: "anthropic", provider_id: ids.picked, model_id: "claude-sonnet-4-6", effort: "medium" },
    instructions: "Book check-ups only.",
    confirmation: "explicit",
    sales: { type: "none" },
    access_ids: [ids.access],
    tools: {
      slots: { instructions: "", type: { type: "find_slots", max_range_days: 14, max_slots: 12 } },
      book: { instructions: "", type: { type: "book" } },
      move: { instructions: "", type: { type: "move_booking" } },
      cancel: { instructions: "", type: { type: "cancel_booking" } },
      attendance: { instructions: "", type: { type: "confirm_attendance" } },
      guides: {
        instructions: "Answer patient guide questions.",
        type: {
          type: "search_records",
          collections: [
            {
              collection_id: promptId,
              index_id: addressId,
              mode: "keyword",
              limit: 10,
              preload: {
                type: "preload",
                query: { type: "text", text: "checkup" },
                filters: [{ type: "boolean", field_id: ids.line, value: true }],
                limit: 5,
              },
            },
            { collection_id: replyRuleId, index_id: proposalId, mode: "semantic", limit: 10, preload: { type: "none" } },
            { collection_id: returnsRuleId, index_id: inviteId, mode: "hybrid", limit: 10, preload: { type: "none" } },
          ],
        },
      },
      catalog: {
        instructions: "Find catalog services.",
        type: {
          type: "find_items",
          mode: "hybrid",
          limit: 12,
          preload: {
            type: "preload",
            query: { type: "text", text: "dental" },
            types: { type: "booking_services" },
            price: { type: "between", min_amount: 1000, max_amount: 5000 },
            price_basis: { type: "booking_per_visit" },
            limit: 4,
          },
        },
      },
      locations: { instructions: "", type: { type: "find_locations", preload: { type: "count", limit: 5 } } },
      orders: { instructions: "", type: { type: "find_orders", preload: { type: "none" } } },
      subscriptions: { instructions: "", type: { type: "find_subscriptions", preload: { type: "count", limit: 3 } } },
      identity: { instructions: "", type: { type: "read_identity", preload: true } },
      company: { instructions: "", type: { type: "read_company", preload: false } },
      records: { instructions: "", type: { type: "read_records", record_ids: [promptId], preload: true } },
      links: { instructions: "", type: { type: "read_links", links: [], follow: { type: "none" }, max_uses: 2, preload: true } },
      notes: { instructions: "", type: { type: "save_record", collection_id: promptId, status: "draft", fields: { type: "selected", field_ids: [ids.line] } } },
      person: { instructions: "", type: { type: "hand_to_step", step_id: "team" } },
    },
    on_end_extract: [
      { key: "summary", trigger: { type: "on_idle", after: 1_800_000 }, collection_id: promptId, status: "active", fields: { type: "selected", field_ids: [ids.line, ids.otherLine] }, instructions: "Sum the talk up." },
    ],
  };
  const chatSteps = [
    {
      key: "start",
      type: {
        type: "choice",
        text: { en: "How can we help?" },
        options: [
          { key: "person", label: { en: "Talk to a person" }, next_step_key: "contact" },
          { key: "doctor", label: { en: "Ask the doctor" }, next_step_key: "doctor" },
        ],
      },
    },
    {
      key: "contact",
      type: {
        type: "upgrade_to_email",
        text: { en: "Your email?" },
        subject: { en: "Chat follow-up" },
        reply_automation_node_id: replyRuleId,
        next_step_key: "name",
      },
    },
    { key: "name", type: { type: "input_text", text: { en: "Your name?" }, next_step_key: "thanks" } },
    { key: "thanks", type: { type: "send_email", automation_node_id: "2c4e6a8c-0e1f-4b3d-9f5a-7c9e1b3d5f7a", next_step_key: "team" } },
    { key: "team", type: { type: "hand_off_to_team" } },
    { key: "peer", type: { type: "peer_chat" } },
    { key: "doctor", type: { type: "agent", config: agentConfig, hand_over_step_key: "team" } },
  ];
  const chatInbox = {
    channels: [{ key: "web", step_key: "start", default_language: "en", type: { type: "chat" }, steps: chatSteps }],
  };
  const phoneSteps = [
    { key: "hours", type: { type: "branch_working_hours", timezone: "Europe/Sarajevo", hours: { weekly_availability: { monday: [{ from: 28_800_000, to: 57_600_000 }] }, date_overrides: {} }, open_step_key: "menu", closed_step_key: "closed" } },
    { key: "menu", type: { type: "menu_play", media_id: "6c1e9a47-2b58-4f03-8d6a-1e7c3b9f5a20", options: [{ digit: 1, next_step_key: "agent" }, { digit: 2, next_step_key: "places" }], no_answer_step_key: "ring" } },
    { key: "places", type: { type: "menu_speak", text: { bs: "Za Sarajevo pritisnite jedan." }, options: [{ digit: 1, next_step_key: "ring" }], no_answer_step_key: "closed" } },
    { key: "agent", type: { type: "voice_agent", config: agentConfig, voice: { type: "eleven_labs", provider_id: ids.picked, voice_id: "support" }, greeting: { bs: "Dobar dan." }, verification: "pin_or_link", recording: { type: "keep", period: 30 }, max_duration: 600_000, silence_timeout: 15_000, hand_over_step_key: "ring" } },
    { key: "ring", type: { type: "ring", number: "+38733000000", ring: 30_000, unanswered_step_key: "closed" } },
    { key: "closed", type: { type: "say_speak", text: { bs: "Nazovite kasnije." }, next_step_key: "jingle" } },
    { key: "jingle", type: { type: "say_play", media_id: "6c1e9a47-2b58-4f03-8d6a-1e7c3b9f5a20", next_step_key: "team" } },
    { key: "team", type: { type: "resolve" } },
  ];
  const phoneInbox = {
    channels: [{ key: "line", step_key: "hours", default_language: "bs", type: { type: "phone", provider_id: phoneNumberId }, steps: phoneSteps }],
  };
  const otherInbox = {
    channels: [
      {
        key: "texts",
        step_key: "assistant",
        default_language: "bs",
        type: { type: "sms", provider_id: phoneNumberId },
        steps: [
          { key: "assistant", type: { type: "message_agent", config: agentConfig, verification: "caller_id", hand_over_step_key: "team" } },
          { key: "team", type: { type: "hand_off_to_team" } },
        ],
      },
      {
        key: "site",
        step_key: "assistant",
        default_language: "bs",
        type: { type: "web_voice" },
        steps: [
          { key: "assistant", type: { type: "web_voice_agent", config: agentConfig, voice: { type: "eleven_labs", provider_id: ids.picked, voice_id: "support" }, greeting: { bs: "Dobar dan." }, max_duration: 300_000, silence_timeout: null, hand_over_step_key: "team" } },
          { key: "team", type: { type: "resolve" } },
        ],
      },
    ],
  };
  const published = await api.inbox.create({ space_id: SPACE_ID, id: inboxId, key: "welcome", ...chatInbox });
  assert.equal(published.channels[0].steps.length, chatSteps.length);
  await api.inbox.create({ space_id: SPACE_ID, id: promptId, key: "phone", ...phoneInbox });
  await api.inbox.create({ space_id: SPACE_ID, id: messageId, key: "messages", ...otherInbox });
  await api.inbox.update({ space_id: SPACE_ID, id: inboxId, expected_updated_at: 3, key: "hello", ...chatInbox });
  await api.inbox.delete({ space_id: SPACE_ID, id: inboxId, expected_updated_at: 4 });
  await api.inboxConversation.resolve({ space_id: SPACE_ID, conversation_id: conversationId, newest_message_sequence: 7 });
  await api.inboxConversation.resolve({ space_id: SPACE_ID, conversation_id: conversationId, newest_message_sequence: null });
  await api.inboxConversation.assign({ space_id: SPACE_ID, conversation_id: conversationId, expected_assigned_identity_id: ids.member, assigned_identity_id: null });
  await api.inboxConversation.assign({ space_id: SPACE_ID, conversation_id: conversationId, expected_assigned_identity_id: null, assigned_identity_id: ids.member });
  const base = `/v1/spaces/${SPACE_ID}/inbox-conversations/${conversationId}`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `/v1/spaces/${SPACE_ID}/inboxes`, {}, { id: inboxId, key: "welcome", ...chatInbox }],
    ["POST", `/v1/spaces/${SPACE_ID}/inboxes`, {}, { id: promptId, key: "phone", ...phoneInbox }],
    ["POST", `/v1/spaces/${SPACE_ID}/inboxes`, {}, { id: messageId, key: "messages", ...otherInbox }],
    ["PUT", `/v1/spaces/${SPACE_ID}/inboxes/${inboxId}`, {}, { expected_updated_at: 3, key: "hello", ...chatInbox }],
    ["DELETE", `/v1/spaces/${SPACE_ID}/inboxes/${inboxId}`, { expected_updated_at: "4" }, null],
    ["POST", `${base}/resolve`, {}, { newest_message_sequence: 7 }],
    ["POST", `${base}/resolve`, {}, { newest_message_sequence: null }],
    ["POST", `${base}/assign`, {}, { expected_assigned_identity_id: ids.member, assigned_identity_id: null }],
    ["POST", `${base}/assign`, {}, { expected_assigned_identity_id: null, assigned_identity_id: ids.member }],
  ]);
  await assert.rejects(async () => api.inbox.create({ space_id: SPACE_ID, id: "welcome", key: "welcome", ...chatInbox }), TypeError);
  assert.equal(calls.length, 9);
});

test("a client chat message is one write with the app-picked id, the input and the answered prompt, and returns the flow's reply", async (context) => {
  const flowReply = {
    conversation: storefrontConversation(),
    messages: [
      { id: messageId, conversation_id: conversationId, sequence: 2, type: { type: "chat", text: "Talk to a person", identity_id: ids.user, acting: chatSender.acting, media_ids: [] }, created_at: 2, updated_at: 2 },
      { id: "flow-reply", conversation_id: conversationId, sequence: 3, type: { type: "step_prompt", step_id: stepId, prompt: { type: "input_email", text: "Your email?" } }, created_at: 2, updated_at: 2 },
    ],
  };
  const calls = recordFetch(context, (call) => call.method === "POST" ? flowReply : call.path.endsWith("/messages") ? { items: flowReply.messages, cursor: null } : flowReply.messages[1]);
  const client = storefront().support.inboxConversation;
  assert.deepEqual(await client.sendMessage({ space_id: ids.space, conversation_id: conversationId, id: messageId, input: { type: "button", key: "person" }, media_ids: [], prompt_message_id: promptId }), flowReply);
  await client.sendMessage({ space_id: ids.space, conversation_id: conversationId, id: promptId, input: { type: "email_contact", contact }, media_ids: [] });
  assert.deepEqual(await client.findMessages({ space_id: ids.space, conversation_id: conversationId, limit: 20, cursor: "older" }), { items: flowReply.messages, cursor: null });
  assert.deepEqual(await client.getMessage({ space_id: ids.space, conversation_id: conversationId, message_id: "flow-reply" }), flowReply.messages[1]);
  const base = `/v1/spaces/${ids.space}/inbox-conversations/${conversationId}`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `${base}/messages`, {}, { id: messageId, input: { type: "button", key: "person" }, media_ids: [], prompt_message_id: promptId }],
    ["POST", `${base}/messages`, {}, { id: promptId, input: { type: "email_contact", contact }, media_ids: [] }],
    ["GET", `${base}/messages`, { limit: "20", cursor: "older" }, null],
    ["GET", `${base}/messages/flow-reply`, {}, null],
  ]);
});

test("client support starts with an app-picked id and uses its real user session", async (context) => {
  const started = { conversation: storefrontConversation(), messages: [] };
  const calls = recordFetch(context, (call) => call.method === "POST" ? started : storefrontConversation());
  const client = storefront();
  assert.deepEqual(await client.support.inboxConversation.start({ space_id: ids.space, id: conversationId, language: "bs", inbox_key: "default", subject: "" }), started);
  await client.support.inboxConversation.start({ space_id: ids.space, id: conversationId, language: "en", inbox_key: "returns", subject: "" });
  const read = await client.support.inboxConversation.get({ space_id: ids.space, id: conversationId });
  assert.deepEqual(read, storefrontConversation());
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${ids.space}/inbox-conversations`, { id: conversationId, language: "bs", inbox_key: "default", subject: "" }],
    ["POST", `/v1/spaces/${ids.space}/inbox-conversations`, { id: conversationId, language: "en", inbox_key: "returns", subject: "" }],
    ["GET", `/v1/spaces/${ids.space}/inbox-conversations/${conversationId}`, null],
  ]);
  assert.equal(calls[2].headers.get("authorization"), `Bearer ${visitorToken}`);
  await assert.rejects(client.support.inboxConversation.start({ space_id: ids.space, id: "chat-1", language: "bs", inbox_key: "default", subject: "" }), TypeError);
  assert.equal(calls.length, 3);
  for (const removed of ["startConversation", "getConversation", "sendMessage", "getMessage"]) assert.equal(removed in client.support, false, removed);
});

test("a chat start without a valid inbox key is refused before anything is sent", async (context) => {
  const calls = recordFetch(context, () => {
    throw new Error("Nothing may be sent");
  });
  const client = storefront();
  await assert.rejects(async () => client.support.inboxConversation.start({ space_id: ids.space, id: conversationId, language: "en", subject: "" }), TypeError);
  await assert.rejects(async () => client.support.inboxConversation.start({ space_id: ids.space, id: conversationId, language: "en", inbox_key: "Not A Key", subject: "" }), {
    name: "TypeError",
    message: "A chat starts at an inbox: pass its inbox_key, an exact key",
  });
  assert.equal(calls.length, 0);
});

test("staff move the team's read and unread markers by message sequence", async (context) => {
  const calls = recordFetch(context, () => conversationRecord());
  const api = support().inboxConversation;
  await api.markRead({ space_id: SPACE_ID, conversation_id: conversationId, sequence: 4 });
  await api.markUnread({ space_id: SPACE_ID, conversation_id: conversationId, sequence: 2 });
  const base = `/v1/spaces/${SPACE_ID}/inbox-conversations/${conversationId}`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${base}/read`, { sequence: 4 }],
    ["POST", `${base}/unread`, { sequence: 2 }],
  ]);
  assert.equal(calls.length, 2);
});

test("calls are listed with flat support.call.find filters, and a call's transcript, recording, and WebRTC start without custom_llm_token use exact routes", async (context) => {
  const stored = { type: "stored", media_id: ids.picked, delete_at: at + 2_592_000_000 };
  const answered = { recording: stored };
  const item = { call: callMessage(answered, { type: "received" }), identity_id: ids.user, waiting_callback: true, access: "read" };
  const read = callMessage({ ...answered, transcript: [{ who: "caller", text: "Call me back, please.", at: 2_000 }] }, { type: "received" });
  const link = { url: "https://recordings.example.test/call.mp3?signature=x", expires_at: 1_900_000_300_000 };
  const webrtc = { conversation_id: conversationId, message_id: messageId, voice_session_id: "vs_1", conversation_token: "conv_tok", greeting: "Dobar dan.", language: "bs", voice_id: "voice_1" };
  const calls = recordFetch(context, (call) =>
    call.path.endsWith("/query") ? { items: [item], cursor: "next" }
    : call.path.endsWith("/recording") ? link
    : call.path.endsWith("/webrtc") ? webrtc
    : read,
  );
  const root = arky();
  const api = root.support.call;
  assert.deepEqual(Object.keys(api).sort(), ["find", "get", "getRecordingLink", "startWebrtc"]);
  assert.deepEqual(await api.find({ space_id: SPACE_ID, index: "calls", outcomes: ["missed", "booked"], waiting_callback: true, provider_id: phoneNumberId, query: "Ana", limit: 20, cursor: "page" }), { items: [item], cursor: "next" });
  await api.find({ space_id: SPACE_ID, index: "calls" });
  assert.deepEqual(await api.get({ space_id: SPACE_ID, conversation_id: conversationId, message_id: messageId }), read);
  assert.deepEqual(await api.getRecordingLink({ space_id: SPACE_ID, conversation_id: conversationId, message_id: messageId }), link);
  const call = { space_id: SPACE_ID, conversation_id: conversationId, message_id: messageId, inbox_key: "phone", language: "bs" };
  const startedWebrtc = await api.startWebrtc(call);
  assert.deepEqual(startedWebrtc, webrtc);
  assert.equal("custom_llm_token" in startedWebrtc, false);
  const messages = `/v1/spaces/${SPACE_ID}/inbox-conversations/${conversationId}/messages/${messageId}`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `/v1/spaces/${SPACE_ID}/calls/query`, {}, { index: "calls", outcomes: ["missed", "booked"], waiting_callback: true, provider_id: phoneNumberId, query: "Ana", limit: 20, cursor: "page" }],
    ["POST", `/v1/spaces/${SPACE_ID}/calls/query`, {}, { index: "calls" }],
    ["GET", `${messages}/call`, {}, null],
    ["GET", `${messages}/recording`, {}, null],
    ["POST", `/v1/spaces/${SPACE_ID}/calls/webrtc`, {}, { conversation_id: conversationId, message_id: messageId, inbox_key: "phone", language: "bs" }],
  ]);
  for (const missing of [{ conversation_id: undefined }, { message_id: "call-1" }]) {
    await assert.rejects(async () => api.startWebrtc({ ...call, ...missing }), TypeError);
  }
  assert.equal(calls.length, 5);
});

test("a call from the site is started again with the ids of its first try, so one call stays one call", async (context) => {
  const webrtc = { conversation_id: conversationId, message_id: messageId, voice_session_id: "vs_1", conversation_token: "conv_tok", greeting: "Dobar dan.", language: "bs", voice_id: "voice_1" };
  const calls = recordFetch(context, (_call, count) => count === 1 ? errorResponse(503, "GENERAL.UNAVAILABLE", "Try again") : { ...webrtc, conversation_token: "conv_tok_2" });
  const store = initialize({ spaceId: ids.space, salesChannelId: ids.channel }, { ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  const call = { conversation_id: conversationId, message_id: messageId, inbox_key: "phone", language: "bs" };
  await assert.rejects(store.support.call.startWebrtc(call), { statusCode: 503 });
  assert.equal((await store.support.call.startWebrtc(call)).conversation_token, "conv_tok_2");
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${ids.space}/calls/webrtc`, call],
    ["POST", `/v1/spaces/${ids.space}/calls/webrtc`, call],
  ]);
});

test("a call read keeps a recording that is starting or failed and a proposal refused as not sold, as the Server sends them", async (context) => {
  const claim = { id: "4c1e8a52-7d39-4b06-9f2e-1a5d7c3b9e80", started_at: 1_900_000_000_000, deadline_at: 1_900_000_060_000, fence: 1 };
  const error = { type: "provider_rejected", message: "Call is not in-progress. Cannot start a recording.", answer: { type: "http", status: 400, code: { type: "text", text: "21220" } }, at: 1_900_000_002_000 };
  const proposal = {
    id: proposalId,
    step_id: stepId,
    identity_id: ids.user,
    acting: { type: "self_only" },
    command: { type: "cancel_booking", order_id: ids.order, order_line_id: ids.line },
    state: { type: "refused", confirmation: { type: "spoken", caller_text: { type: "text", text: "Yes, cancel it." }, proof: "caller_id" }, reason: "not_sold", at: 1_900_000_003_000 },
  };
  const starting = callMessage({ recording: { type: "starting", claim }, proposals: [proposal] });
  const failed = callMessage({ recording: { type: "failed", error }, proposals: [proposal] });
  const answers = [starting, failed];
  const calls = recordFetch(context, () => answers.shift());
  const api = support().call;
  const read = { space_id: SPACE_ID, conversation_id: conversationId, message_id: messageId };
  assert.deepEqual(await api.get(read), starting);
  assert.deepEqual(await api.get(read), failed);
  assert.equal(calls.length, 2);
});

test("a call read keeps a booking the caller confirmed via phone_link delivery and the link refusals, as the Server sends them", async (context) => {
  const interval = { from: 1_900_000_600_000, to: 1_900_002_400_000 };
  const terms = { service_updated_at: at, offering_updated_at: at, price_id: ids.line, price_updated_at: at, unit_price: 0 };
  const command = {
    type: "book",
    sales_channel_id: "8cbd3bc5-dc3e-4696-a11a-a7e75979f9ba",
    market_id: "0ae52eaa-570f-4e08-af6f-05422f8a3728",
    booking_offering_id: "6a2e4c8f-1b3d-4f5a-9c7e-2d4f6a8c0e1b",
    terms,
    location_id: "3c5e7a9b-1d2f-4b6a-8c0e-4f6a8c0e2d1b",
    interval,
    picks: [],
    contact_name: { type: "name", first_name: "Ana", last_name: "Horvat" },
    record: { type: "none" },
    delivery: { type: "phone_link", number: "+38761234567" },
  };
  const confirmation = { type: "spoken", caller_text: { type: "text", text: "Yes, text me the link." }, proof: "caller_id" };
  const sent = { id: proposalId, step_id: stepId, identity_id: ids.user, acting: { type: "self_only" }, command, state: { type: "link_sent", confirmation, at: 1_900_000_004_000 } };
  const erasedSent = { id: proposalId, step_id: stepId, identity_id: ids.user, acting: { type: "self_only" }, command, state: { type: "link_sent", confirmation: { type: "spoken", caller_text: { type: "none" }, proof: "caller_id" }, at: 1_900_000_004_500 } };
  const refusals = ["contact_proof_required", "link_unavailable", "too_many_links", "authority_changed"].map((reason) => ({ ...sent, state: { type: "refused", confirmation, reason, at: 1_900_000_005_000 } }));
  const message = callMessage({ proposals: [sent, erasedSent, ...refusals] });
  const calls = recordFetch(context, () => message);
  assert.deepEqual(await support().call.get({ space_id: SPACE_ID, conversation_id: conversationId, message_id: messageId }), message);
  assert.equal(calls.length, 1);
});

test("a storefront chat answers the assistant's proposal with a bodiless confirm or decline under the user's session", async (context) => {
  const proposal = {
    id: proposalId,
    step_id: stepId,
    identity_id: ids.user,
    acting: { type: "self_only" },
    command: { type: "cancel_booking", order_id: ids.order, order_line_id: ids.line },
    state: { type: "closed", reason: "declined", at: 2 },
  };
  const answered = {
    id: messageId,
    conversation_id: conversationId,
    sequence: 4,
    type: { type: "agent_reply", step_id: stepId, text: "No changes.", proposals: [proposal] },
    created_at: 1,
    updated_at: 2,
  };
  const calls = recordFetch(context, () => answered);
  const client = storefront().support.inboxConversation;
  assert.deepEqual(await client.confirmProposal({ space_id: ids.space, conversation_id: conversationId, message_id: messageId, proposal_id: proposalId }), answered);
  assert.deepEqual(await client.declineProposal({ space_id: ids.space, conversation_id: conversationId, message_id: messageId, proposal_id: proposalId }), answered);
  const base = `/v1/spaces/${ids.space}/inbox-conversations/${conversationId}/messages/${messageId}/proposals/${proposalId}`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `${base}/confirm`, {}, null],
    ["POST", `${base}/decline`, {}, null],
  ]);
  for (const call of calls) assert.equal(call.headers.get("authorization"), `Bearer ${visitorToken}`);
});

test("a storefront chat starts with its subject and moves the user's read mark", async (context) => {
  const started = { conversation: { ...storefrontConversation(), subject: { type: "text", text: "Order 42" } }, messages: [] };
  const calls = recordFetch(context, (call) => call.path.endsWith("/read") ? { ...started.conversation, user_read: { type: "through", sequence: 3 } } : started);
  const client = storefront().support.inboxConversation;
  assert.deepEqual(await client.start({ space_id: ids.space, id: conversationId, language: "bs", inbox_key: "default", subject: "Order 42" }), started);
  assert.deepEqual((await client.markRead({ space_id: ids.space, conversation_id: conversationId, sequence: 3 })).user_read, { type: "through", sequence: 3 });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${ids.space}/inbox-conversations`, { id: conversationId, language: "bs", inbox_key: "default", subject: "Order 42" }],
    ["POST", `/v1/spaces/${ids.space}/inbox-conversations/${conversationId}/read`, { sequence: 3 }],
  ]);
  for (const call of calls) assert.equal(call.headers.get("authorization"), `Bearer ${visitorToken}`);
});

test("a signed-in user pages their own chats, newest message first, under their own session", async (context) => {
  const newer = { ...storefrontConversation("waiting_for_space"), newest_message_at: 9, unread: true };
  const older = { ...storefrontConversation("resolved"), id: promptId, user_read: { type: "through", sequence: 4 }, newest_message_at: 5, unread: false };
  const calls = recordFetch(context, (_call, count) => count === 1 ? { items: [newer], cursor: "next:+/=" } : { items: [older], cursor: null });
  const store = initialize({ spaceId: ids.space, salesChannelId: ids.channel }, { ...fixedIdFactories, apiUrl, sessionStorage: signedInStorage() });
  const first = await store.support.inboxConversation.find({ index: "conversations", limit: 1 });
  assert.deepEqual(first, { items: [newer], cursor: "next:+/=" });
  assert.deepEqual(await store.support.inboxConversation.find({ index: "conversations", limit: 1, cursor: first.cursor }), { items: [older], cursor: null });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `/v1/spaces/${ids.space}/inbox-conversations/query`, {}, { index: "conversations", limit: 1 }],
    ["POST", `/v1/spaces/${ids.space}/inbox-conversations/query`, {}, { index: "conversations", limit: 1, cursor: "next:+/=" }],
  ]);
  for (const call of calls) {
    assert.equal(call.headers.get("authorization"), `Bearer ${accessToken}`);
  }
});

test("a visitor's chat list is refused with 403 and keeps the visitor's session", async (context) => {
  const calls = recordFetch(context, () => errorResponse(403, "GENERAL.FORBIDDEN", "Forbidden"));
  const client = storefront();
  await assert.rejects(client.support.inboxConversation.find({ space_id: ids.space, index: "conversations" }), { statusCode: 403, code: "GENERAL.FORBIDDEN" });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [["POST", `/v1/spaces/${ids.space}/inbox-conversations/query`, { index: "conversations" }]]);
  assert.equal(calls[0].headers.get("authorization"), `Bearer ${visitorToken}`);
});

test("staff start a chat with a user, with or without files, and a reply carries files as multipart", async (context) => {
  const opened = conversationRecord({
    participants: { [ids.user]: { type: "identity", read: { type: "unread" } }, [ids.member]: { type: "space", read: { type: "through", sequence: 1 } } },
    type: { type: "chat", language: "bs" },
    state: { type: "resolved" },
    unread: false,
  });
  const answer = { conversation: opened, message: messageRecord(staffReply("Nalaz je stigao.")) };
  const calls = recordFetch(context, () => answer);
  const api = support().inboxConversation;
  const start = { space_id: SPACE_ID, id: conversationId, message_id: messageId, inbox_id: inboxId, identity_id: ids.user, language: "bs", subject: "Nalaz", text: "Nalaz je stigao." };
  assert.deepEqual(await api.startWithIdentity(start), answer);
  const scan = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], "scan.png", { type: "image/png" });
  const report = new File(["%PDF-1.4 %%EOF"], "report.pdf", { type: "application/pdf" });
  await api.startWithIdentity({ ...start, files: [scan, report] });
  await api.reply({ space_id: SPACE_ID, conversation_id: conversationId, id: promptId, newest_message_sequence: 2, text: "Evo slike.", media_ids: [], delivery: "chat", resolve: false, files: [scan] });
  await api.reply({ space_id: SPACE_ID, conversation_id: conversationId, id: promptId, newest_message_sequence: 2, text: "Bez datoteka.", media_ids: [], delivery: "chat", resolve: false, files: [] });
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [
    ["POST", `/v1/spaces/${SPACE_ID}/inbox-conversations/chats`],
    ["POST", `/v1/spaces/${SPACE_ID}/inbox-conversations/chats`],
    ["POST", `/v1/spaces/${SPACE_ID}/inbox-conversations/${conversationId}/messages`],
    ["POST", `/v1/spaces/${SPACE_ID}/inbox-conversations/${conversationId}/messages`],
  ]);
  const { space_id, ...chat } = start;
  assert.deepEqual(calls[0].body, chat);
  assert.ok(calls[1].body instanceof FormData, "a chat start with files is one multipart request");
  assert.deepEqual(JSON.parse(calls[1].body.get("chat")), chat);
  assert.deepEqual(calls[1].body.getAll("file-0").map((file) => file.name), ["scan.png"]);
  assert.deepEqual(calls[1].body.getAll("file-1").map((file) => file.name), ["report.pdf"]);
  assert.ok(calls[2].body instanceof FormData, "a reply with files is one multipart request");
  assert.deepEqual(JSON.parse(calls[2].body.get("reply")), { id: promptId, newest_message_sequence: 2, text: "Evo slike.", media_ids: [], delivery: "chat", resolve: false });
  assert.equal(calls[2].body.get("file-0").name, "scan.png");
  assert.deepEqual(calls[3].body, { id: promptId, newest_message_sequence: 2, text: "Bez datoteka.", media_ids: [], delivery: "chat", resolve: false });
  await assert.rejects(async () => api.reply({ space_id: SPACE_ID, conversation_id: conversationId, id: promptId, newest_message_sequence: 2, text: "Prazno.", media_ids: [], delivery: "chat", resolve: false, files: [new File([], "empty.pdf")] }), {
    name: "TypeError",
    message: "The file 'empty.pdf' is empty",
  });
  assert.equal(calls.length, 4);
});

test("staff text a user straight into their Phone thread of one inbox and reopen a resolved conversation", async (context) => {
  const thread = conversationRecord({ type: { type: "phone", provider_id: phoneNumberId } });
  const reopened = conversationRecord({ type: { type: "phone", provider_id: phoneNumberId }, state: { type: "waiting_for_space", reason: "reopened" } });
  const texted = { conversation: thread, message: messageRecord(staffReply("Vrijeme je za kontrolu.", { type: "outgoing", message_ids: ["9e3b5d17-2c48-4a60-8f1d-7b2e4c6a9d03"] })) };
  const calls = recordFetch(context, (call) => call.path.endsWith("/reopen") ? reopened : texted);
  const api = support().inboxConversation;
  assert.deepEqual(await api.sendIdentityPhoneMessage({ space_id: SPACE_ID, identity_id: ids.user, inbox_id: inboxId, id: messageId, text: "Vrijeme je za kontrolu.", resolve: false }), texted);
  await api.sendIdentityPhoneMessage({ space_id: SPACE_ID, identity_id: ids.user, inbox_id: promptId, id: promptId, text: "Vidimo se.", resolve: true });
  assert.deepEqual(await api.reopen({ space_id: SPACE_ID, conversation_id: conversationId, newest_message_sequence: 4 }), reopened);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${SPACE_ID}/identities/${ids.user}/sms`, { id: messageId, inbox_id: inboxId, text: "Vrijeme je za kontrolu.", resolve: false }],
    ["POST", `/v1/spaces/${SPACE_ID}/identities/${ids.user}/sms`, { id: promptId, inbox_id: promptId, text: "Vidimo se.", resolve: true }],
    ["POST", `/v1/spaces/${SPACE_ID}/inbox-conversations/${conversationId}/reopen`, { newest_message_sequence: 4 }],
  ]);
  assert.equal("newest_message_sequence" in calls[0].body, false, "a staff SMS to a user names no message");
});

test("admin and client conversation expose getMessageMediaLink and reject invalid media ids", async (context) => {
  const link = { url: "https://media.example.test/signed", expires_at: 999999 };
  const calls = recordFetch(context, () => link);
  const adminConv = support().inboxConversation;
  const clientConv = storefront().support.inboxConversation;
  assert.equal("getAttachmentLink" in adminConv, false);
  assert.equal("getAttachmentLink" in clientConv, false);
  assert.deepEqual(await adminConv.getMessageMediaLink({ space_id: SPACE_ID, conversation_id: conversationId, message_id: messageId, media_id: ids.picked }), link);
  assert.deepEqual(await clientConv.getMessageMediaLink({ space_id: ids.space, conversation_id: conversationId, message_id: messageId, media_id: ids.picked }), link);
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [
    ["GET", `/v1/spaces/${SPACE_ID}/inbox-conversations/${conversationId}/messages/${messageId}/media/${ids.picked}`],
    ["GET", `/v1/spaces/${ids.space}/inbox-conversations/${conversationId}/messages/${messageId}/media/${ids.picked}`],
  ]);
  await assert.rejects(async () => clientConv.getMessageMediaLink({ space_id: ids.space, conversation_id: conversationId, message_id: messageId, media_id: "bad-id" }), TypeError);
});

test("a client conversation streams SSE events cleanly without removed feedback", async (context) => {
  const finalMessage = {
    id: messageId,
    conversation_id: conversationId,
    sequence: 2,
    type: { type: "agent_reply", step_id: stepId, text: "Hello there", proposals: [] },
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
  const client = storefront().support.inboxConversation;
  assert.equal("submitFeedback" in client, false);
  const reply = await client.streamMessage({
    space_id: ids.space,
    conversation_id: conversationId,
    id: messageId,
    text: "Hi",
    onEvent: (event) => events.push(event),
  });
  assert.deepEqual(reply, finalMessage);
  assert.deepEqual(events.map((event) => event.event), ["tool", "delta", "delta", "done"]);
  assert.deepEqual(streamCalls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${ids.space}/inbox-conversations/${conversationId}/messages/stream`, { id: messageId, text: "Hi" }],
  ]);
  assert.equal(streamCalls[0].headers.get("accept"), "text/event-stream");
});

test("members add and remove a space participant and hand a waiting conversation back to an agent step", async (context) => {
  const conversation = conversationRecord({
    participants: { [ids.user]: { type: "identity", read: { type: "unread" } } },
    type: { type: "chat", language: "bs" },
    state: { type: "agent", step_id: stepId },
  });
  const calls = recordFetch(context, () => conversation);
  const api = support().inboxConversation;
  assert.equal("handBackToAgent" in api, false);
  assert.deepEqual(await api.addParticipant({ space_id: SPACE_ID, conversation_id: conversationId, expected_updated_at: 6, participant: { type: "space", identity_id: ids.member } }), conversation);
  await api.removeParticipant({ space_id: SPACE_ID, conversation_id: conversationId, participant_id: ids.member, expected_updated_at: 7 });
  assert.deepEqual(await api.handBack({ space_id: SPACE_ID, conversation_id: conversationId, step_id: stepId }), conversation);
  const base = `/v1/spaces/${SPACE_ID}/inbox-conversations/${conversationId}`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `${base}/participants`, {}, { expected_updated_at: 6, participant: { type: "space", identity_id: ids.member } }],
    ["DELETE", `${base}/participants/${ids.member}`, { expected_updated_at: "7" }, null],
    ["POST", `${base}/hand-back`, {}, { step_id: stepId }],
  ]);
  for (const call of calls) assert.equal("space_id" in (call.body ?? {}), false);
});

test("a snooze and a new subject carry the version that staff read", async (context) => {
  const calls = recordFetch(context, () => conversationRecord());
  const api = support().inboxConversation;
  const conversation = { space_id: SPACE_ID, conversation_id: conversationId };
  await api.snooze({ ...conversation, expected_updated_at: 6, until: at + 3_600_000 });
  await api.updateDetails({ ...conversation, expected_updated_at: 7, subject: "Delivery of order 42" });
  const path = `/v1/spaces/${SPACE_ID}/inbox-conversations/${conversationId}`;
  assert.deepEqual(calls.map(({ method, path: asked, body }) => [method, asked, body]), [
    ["POST", `${path}/snooze`, { expected_updated_at: 6, until: at + 3_600_000 }],
    ["PUT", path, { expected_updated_at: 7, subject: "Delivery of order 42" }],
  ]);
});

test("staff write a note that only the team reads and answer by email and in the chat at once, by one word each", async (context) => {
  const note = messageRecord({ type: "space_note", identity_id: ids.member, text: "Call the courier first.", media_ids: [] });
  const both = messageRecord(staffReply("Your parcel ships today.", { ...emailDelivery, type: "chat_and_email" }), { id: promptId, sequence: 2 });
  const calls = recordFetch(context, (call) => ({ conversation: conversationRecord(), message: call.body.delivery === "note" ? note : both }));
  const api = support().inboxConversation;
  const reply = { space_id: SPACE_ID, conversation_id: conversationId, newest_message_sequence: 6, media_ids: [], resolve: false };
  assert.deepEqual((await api.reply({ ...reply, id: messageId, text: "Call the courier first.", delivery: "note" })).message, note);
  assert.deepEqual((await api.reply({ ...reply, id: promptId, text: "Your parcel ships today.", delivery: "chat_and_email" })).message, both);
  assert.deepEqual(calls.map(({ body }) => body), [
    { id: messageId, newest_message_sequence: 6, media_ids: [], resolve: false, text: "Call the courier first.", delivery: "note" },
    { id: promptId, newest_message_sequence: 6, media_ids: [], resolve: false, text: "Your parcel ships today.", delivery: "chat_and_email" },
  ]);
});

test("conversation invites are created, listed, revoked, and redeemed exclusively over POST with strict routes", async (context) => {
  const invite = {
    id: inviteId,
    space_id: SPACE_ID,
    conversation_id: conversationId,
    by_identity_id: ids.member,
    target: { type: "party", identity_id: ids.member },
    expires_at: at + 3_600_000,
    status: { type: "pending" },
    created_at: at,
    updated_at: at,
  };
  const createdReply = { invite, token: "inv_secret_token" };
  const revokedInvite = { ...invite, status: { type: "revoked", at: at + 5_000 }, updated_at: at + 5_000 };
  const redeemedReply = { conversation_id: conversationId, invite: { ...invite, status: { type: "accepted", identity_id: ids.member, at: at + 2_000 } } };
  const calls = recordFetch(context, (call) => {
    if (call.method === "GET") return { items: [invite], cursor: null };
    if (call.method === "DELETE") return revokedInvite;
    if (call.path.endsWith("/invites/redeem")) return redeemedReply;
    return createdReply;
  });
  const api = support().inboxConversation;
  const storeConv = storefront().support.inboxConversation;
  assert.deepEqual(
    await api.createInvite({
      space_id: SPACE_ID,
      conversation_id: conversationId,
      id: inviteId,
      target: { type: "identity", identity_id: ids.member },
      expires_in_seconds: 3600,
    }),
    createdReply,
  );
  assert.deepEqual(
    await api.findInvites({ space_id: SPACE_ID, conversation_id: conversationId, cursor: "next" }),
    { items: [invite], cursor: null },
  );
  assert.deepEqual(
    await api.revokeInvite({ space_id: SPACE_ID, conversation_id: conversationId, invite_id: inviteId, expected_updated_at: at }),
    revokedInvite,
  );
  assert.deepEqual(
    await storeConv.redeemInvite({ space_id: ids.space, token: "inv_secret_token", pin: "1234" }),
    redeemedReply,
  );
  await assert.rejects(
    async () => api.createInvite({ space_id: SPACE_ID, conversation_id: conversationId, id: "not-uuid", target: { type: "identity", identity_id: ids.member } }),
    TypeError,
  );
  const base = `/v1/spaces/${SPACE_ID}/inbox-conversations/${conversationId}/invites`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", base, {}, { id: inviteId, target: { type: "identity", identity_id: ids.member }, expires_in_seconds: 3600 }],
    ["GET", base, { cursor: "next" }, null],
    ["DELETE", `${base}/${inviteId}`, { expected_updated_at: String(at) }, null],
    ["POST", `/v1/spaces/${ids.space}/inbox-conversations/invites/redeem`, {}, { token: "inv_secret_token", pin: "1234" }],
  ]);
});

test("a participant change the Server refuses keeps its conversation code", async (context) => {
  const codes = ["CONVERSATION.PARTICIPANT_NOT_MEMBER", "CONVERSATION.USER_STAYS", "CONVERSATION.AGENT_NOT_ALLOWED", "CONVERSATION.FLOW_RUNNING"];
  let next = 0;
  const calls = recordFetch(context, () => errorResponse(409, codes[next++], "Refused"));
  const api = support().inboxConversation;
  const attempts = [
    () => api.addParticipant({ space_id: SPACE_ID, conversation_id: conversationId, expected_updated_at: 6, participant: { type: "space", identity_id: ids.member } }),
    () => api.removeParticipant({ space_id: SPACE_ID, conversation_id: conversationId, participant_id: ids.user, expected_updated_at: 6 }),
    () => api.handBack({ space_id: SPACE_ID, conversation_id: conversationId, step_id: stepId }),
    () => api.handBack({ space_id: SPACE_ID, conversation_id: conversationId, step_id: stepId }),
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

test("a phone message that couldn't be read and a copy of a call that couldn't be deleted are jobs of the space, not lists of the inbox", async (context) => {
  const waiting = {
    id: ids.picked,
    space_id: SPACE_ID,
    type: { type: "incoming_phone_message", provider_id: phoneNumberId, message: { type: "sms", from: "+38761234567" }, received_at: at, attempts: 5 },
    created_at: at,
    updated_at: at + 1,
  };
  const copy = {
    id: ids.line,
    space_id: SPACE_ID,
    type: { type: "call_cleanup", provider_id: ids.member, conversation_message_id: messageId, copy: { type: "eleven_labs_conversation", provider_conversation_id: "conv_1" }, attempts: 5 },
    created_at: at,
    updated_at: at + 2,
  };
  const calls = recordFetch(context, (call) => call.method === "POST" ? { success: true } : { items: [call.query.type === "call_cleanup" ? copy : waiting], cursor: null });
  const { jobs, support: api } = arky();
  for (const removed of ["incomingPhone", "twilioPost", "elevenLabsPost", "whatsAppPost", "instagramPost"]) assert.equal(removed in api, false, removed);
  for (const removed of ["blockedCleanup", "retryCleanup"]) assert.equal(removed in api.call, false, removed);
  assert.deepEqual(await jobs.find({ space_id: SPACE_ID, type: "incoming_phone_message" }), { items: [waiting], cursor: null });
  assert.deepEqual(await jobs.find({ space_id: SPACE_ID, type: "call_cleanup" }), { items: [copy], cursor: null });
  await jobs.retry({ space_id: SPACE_ID, id: copy.id, expected_updated_at: copy.updated_at });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `/v1/spaces/${SPACE_ID}/jobs`, { type: "incoming_phone_message" }, null],
    ["GET", `/v1/spaces/${SPACE_ID}/jobs`, { type: "call_cleanup" }, null],
    ["POST", `/v1/spaces/${SPACE_ID}/jobs/${copy.id}/retry`, {}, { expected_updated_at: at + 2 }],
  ]);
});

test("the inbox lists unread or unassigned threads, and a history reads the messages after a sequence oldest first", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: null }));
  await support().inboxConversation.find({ space_id: SPACE_ID, index: "conversations", participant_identity_id: ids.member, unassigned: true, limit: 20 });
  await support().inboxConversation.find({ space_id: SPACE_ID, index: "conversations", assigned_identity_id: ids.member });
  await support().inboxConversation.findMessages({ space_id: SPACE_ID, conversation_id: conversationId, after_sequence: 41, limit: 50 });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `/v1/spaces/${SPACE_ID}/inbox-conversations/query`, {}, { index: "conversations", participant_identity_id: ids.member, unassigned: true, limit: 20 }],
    ["POST", `/v1/spaces/${SPACE_ID}/inbox-conversations/query`, {}, { index: "conversations", assigned_identity_id: ids.member }],
    ["GET", `/v1/spaces/${SPACE_ID}/inbox-conversations/${conversationId}/messages`, { after_sequence: "41", limit: "50" }, null],
  ]);
});

test("findClient lists the patient's own chats with read positions and no staff fields", async (context) => {
  const page = { items: [storefrontConversation()], cursor: "threads:3" };
  const calls = recordFetch(context, () => page);
  const params = { index: "conversations", limit: 20, cursor: "threads:2" };
  const found = await storefront().support.inboxConversation.findOwn({ space_id: ids.space, ...params });
  assert.deepEqual(found, page);
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `/v1/spaces/${ids.space}/inbox-conversations/query`, {}, params],
  ]);
});

test("a signed-in user pages her chats via support.inboxConversation.find and reads messages newest created first without dead /all routes", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: null }));
  const client = storefront();
  assert.equal("findAll" in client.support.inboxConversation, false);
  assert.deepEqual(await client.support.inboxConversation.find({ space_id: ids.space, index: "conversations", limit: 20, cursor: "threads:2" }), { items: [], cursor: null });
  assert.deepEqual(await client.support.inboxConversation.findMessages({ space_id: ids.space, conversation_id: conversationId, after_sequence: 7 }), { items: [], cursor: null });
  assert.deepEqual(await client.support.inboxConversation.findOwnMessages({ space_id: ids.space, conversation_id: conversationId, after_sequence: 7 }), { items: [], cursor: null });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `/v1/spaces/${ids.space}/inbox-conversations/query`, {}, { index: "conversations", limit: 20, cursor: "threads:2" }],
    ["GET", `/v1/spaces/${ids.space}/inbox-conversations/${conversationId}/messages`, { after_sequence: "7" }, null],
    ["GET", `/v1/spaces/${ids.space}/inbox-conversations/${conversationId}/messages`, { after_sequence: "7" }, null],
  ]);
});
