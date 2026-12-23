import assert from "node:assert/strict";
import test from "node:test";
import { createArky, initialize } from "../dist/index.js";
import { apiUrl, errorResponse, idFactories, storefrontIdentity, recordFetch, SessionStorage, signedInStorage } from "./helpers/arky-fixtures.mjs";

const spaceId = "4f2a9c61-7e3b-4d85-a0c9-1b6e8d3f5a27";
const broadcastId = "6e2b9d41-3c58-4a07-9f1e-2d7c5b0a8e63";
const testId = "1a5c8e27-4b39-4d60-a2f7-9e3d0c6b5a18";
const memberOfferingId = "2d8f4b16-9c37-4e05-a1b8-6f3d0c2e7a94";
const audience = { type: "subscribers", include: [{ type: "access_offering", access_offering_id: memberOfferingId }], exclude: [], conditions: [{ type: "ordered_within", within: 30, timezone: "Europe/Sarajevo" }] };
const emailType = {
  type: "email",
  email: {
    sender_provider_id: "4b6d8f0a-2e3a-4b7d-9f1c-3e5a7b9d1f2a",
    from_name: "Shop News",
    reply_to_provider_id: "4b6d8f0a-2e3a-4b7d-9f1c-3e5a7b9d1f2a",
    default_language: "en",
    content: {
      en: { subject: "Spring box", preheader: { type: "text", text: "New this week" }, html: "<p>Hello {{identity.email}}</p>", text: "Hello" },
      bs: { subject: "Proljetna kutija", preheader: { type: "none" }, html: "<p>Zdravo</p>", text: "Zdravo" },
    },
  },
};
const phoneContent = { channels: [{ type: "sms", text: "Spring box is here" }] };
const phoneType = { type: "phone", phone: { default_language: "en", content: { en: phoneContent } } };
const everybody = { type: "identities", conditions: [] };

function broadcasts() {
  return createArky({ apiUrl: "https://broadcasts.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" }).messageBroadcast;
}

test("the fields a broadcast's email and phone wording may print are read for the space", async (context) => {
  const fields = {
    email: { allowed_fields: ["identity.email", "unsubscribe_url", "unsubscribe_token"], list_fields: [] },
    phone: { allowed_fields: ["identity.email"], list_fields: [] },
  };
  const calls = recordFetch(context, () => fields);
  assert.deepEqual(await broadcasts().fields({ space_id: spaceId }), fields);
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `/v1/spaces/${spaceId}/message-broadcasts/fields`, {}, null],
  ]);
  await assert.rejects(async () => broadcasts().fields({ space_id: "space" }), TypeError);
  assert.equal(calls.length, 1);
});

test("an email broadcast carries its own sender and wording per language, and preview and test name only a language", async (context) => {
  const preview = { type: "email", language: "en", subject: "Spring box", html: "<p>Hello</p>", text: "Hello" };
  const calls = recordFetch(context, (call) => call.path.endsWith("/preview") ? preview : { id: broadcastId });
  const api = broadcasts();
  await api.create({ space_id: spaceId, id: broadcastId, key: "spring", type: emailType, audience });
  await api.update({ space_id: spaceId, id: broadcastId, expected_updated_at: 1, type: { ...emailType, email: { ...emailType.email, from_name: "Shop" } } });
  assert.deepEqual(await api.preview({ space_id: spaceId, id: broadcastId, language: "en" }), preview);
  await api.test({ space_id: spaceId, id: broadcastId, outgoing_message_id: testId, language: "bs" });
  const base = `/v1/spaces/${spaceId}/message-broadcasts`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", base, { id: broadcastId, key: "spring", type: emailType, audience }],
    ["PUT", `${base}/${broadcastId}`, { expected_updated_at: 1, type: { ...emailType, email: { ...emailType.email, from_name: "Shop" } } }],
    ["POST", `${base}/${broadcastId}/preview`, { language: "en" }],
    ["POST", `${base}/${broadcastId}/test`, { id: testId, language: "bs" }],
  ]);
  assert.deepEqual(calls[0].body.type.email, emailType.email);
  for (const field of ["sender_provider_id", "from_name", "reply_to_provider_id", "content"]) assert.equal(field in calls[0].body.type, false, field);
  for (const removed of ["email", "sender_provider_id", "content"]) assert.equal(removed in calls[0].body, false, removed);
});

test("a phone broadcast carries its wording per language and previews one language's phone wording", async (context) => {
  const preview = { type: "phone", language: "en", content: phoneContent };
  const calls = recordFetch(context, (call) => call.path.endsWith("/preview") ? preview : { id: broadcastId });
  const api = broadcasts();
  await api.create({ space_id: spaceId, id: broadcastId, key: "spring-sms", type: phoneType, audience: everybody });
  assert.deepEqual(await api.preview({ space_id: spaceId, id: broadcastId, language: "en" }), preview);
  const base = `/v1/spaces/${spaceId}/message-broadcasts`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", base, { id: broadcastId, key: "spring-sms", type: phoneType, audience: everybody }],
    ["POST", `${base}/${broadcastId}/preview`, { language: "en" }],
  ]);
});

test("a broadcast's status names only its moments, and its wording stays on the email it was written with", async (context) => {
  const draft = { id: broadcastId, space_id: spaceId, key: "spring", audience, type: emailType, status: { type: "draft" }, created_at: 1, updated_at: 1 };
  const scheduled = { ...draft, status: { type: "scheduled", send_at: 1_900_000_000_000 }, updated_at: 2 };
  const stopped = { ...draft, status: { type: "stopped", at: 1_900_000_100_000 }, updated_at: 5 };
  const calls = recordFetch(context, (call) => call.path.endsWith("/schedule") ? scheduled : call.path.endsWith("/by-key/spring") ? stopped : draft);
  const api = broadcasts();
  assert.deepEqual((await api.get({ space_id: spaceId, id: broadcastId })).status, { type: "draft" });
  const read = await api.schedule({ space_id: spaceId, id: broadcastId, expected_updated_at: 1, send_at: 1_900_000_000_000 });
  assert.deepEqual(read.status, { type: "scheduled", send_at: 1_900_000_000_000 });
  assert.deepEqual(read.type.email.content, emailType.email.content);
  assert.equal("content" in read, false);
  assert.equal("content" in read.type, false);
  assert.deepEqual((await api.getByKey({ space_id: spaceId, key: "spring" })).status, { type: "stopped", at: 1_900_000_100_000 });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["GET", `/v1/spaces/${spaceId}/message-broadcasts/${broadcastId}`, null],
    ["POST", `/v1/spaces/${spaceId}/message-broadcasts/${broadcastId}/schedule`, { expected_updated_at: 1, send_at: 1_900_000_000_000 }],
    ["GET", `/v1/spaces/${spaceId}/message-broadcasts/by-key/spring`, null],
  ]);
});

test("the space's own unsubscribe page posts the one-click form with the email's token through the client and no user session, even while a user is signed in", async (context) => {
  const calls = recordFetch(context, () => ({ result: "unsubscribed" }));
  const tokens = ["v1.space/one+reader=", "v1.space/two+reader="];
  const client = createArky({ ...idFactories, apiUrl, sessionStorage: signedInStorage() });
  const store = initialize(storefrontIdentity, { ...idFactories, apiUrl, locale: "bs", sessionStorage: signedInStorage() });
  assert.equal(client.isAuthenticated, true);
  assert.equal(store.isAuthenticated, true);
  assert.deepEqual(await client.messageBroadcast.unsubscribe({ token: tokens[0] }), { result: "unsubscribed" });
  assert.deepEqual(await store.messageBroadcast.unsubscribe({ token: tokens[1] }), { result: "unsubscribed" });
  assert.equal(calls.length, 2);
  calls.forEach((call, index) => {
    assert.equal(call.method, "POST");
    assert.equal(call.path, "/v1/broadcasts/unsubscribe");
    assert.deepEqual(call.query, { token: tokens[index] });
    assert.equal(call.url.search, `?token=${encodeURIComponent(tokens[index])}`);
    assert.equal(call.headers.get("content-type"), "application/x-www-form-urlencoded");
    assert.equal(call.body, "List-Unsubscribe=One-Click");
    assert.equal(call.headers.get("x-arky-space-id"), null);
    assert.equal(call.headers.get("x-arky-sales-channel-id"), null);
    assert.equal(call.headers.has("authorization"), false);
  });
  assert.equal("unsubscribe" in client.messageBroadcast, true);
  assert.equal("unsubscribe" in store.messageBroadcast, true);
});

test("an unsubscribe with a token the Server can't read comes back as its refusal", async (context) => {
  const calls = recordFetch(context, () => errorResponse(404, "GENERAL.NOT_FOUND", "Not found"));
  const client = createArky({ ...idFactories, apiUrl, sessionStorage: new SessionStorage() });
  await assert.rejects(client.messageBroadcast.unsubscribe({ token: "unreadable" }), (error) => error.statusCode === 404 && error.code === "GENERAL.NOT_FOUND");
  assert.equal(calls.length, 1);
});

test("the broadcasts find queries summary rows without the wording", async (context) => {
  const { sender_provider_id, from_name, reply_to_provider_id } = emailType.email;
  const summary = { type: "email", sender_provider_id, from_name, reply_to_provider_id };
  const row = { id: broadcastId, space_id: spaceId, key: "spring", type: summary, audience, status: { type: "sent", started_at: 1_700_000_000_000, recipient_count: 42 }, created_at: 1, updated_at: 2 };
  const calls = recordFetch(context, () => ({ items: [row], cursor: null }));
  const arky = createArky({ apiUrl: "https://broadcasts.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const page = await arky.messageBroadcast.find({ space_id: spaceId, index: "message_broadcasts", ids: [broadcastId, testId] });
  assert.deepEqual(page.items[0].status, { type: "sent", started_at: 1_700_000_000_000, recipient_count: 42 });
  assert.equal("content" in page.items[0].type, false);
  assert.equal("email" in page.items[0].type, false);
  assert.equal(page.items[0].type.reply_to_provider_id, emailType.email.reply_to_provider_id);
  await arky.messageBroadcast.find({ space_id: spaceId, index: "message_broadcasts", type: "phone", status: "draft", limit: 5 });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${spaceId}/message-broadcasts/query`, { index: "message_broadcasts", ids: [broadcastId, testId] }],
    ["POST", `/v1/spaces/${spaceId}/message-broadcasts/query`, { index: "message_broadcasts", type: "phone", status: "draft", limit: 5 }],
  ]);
});
