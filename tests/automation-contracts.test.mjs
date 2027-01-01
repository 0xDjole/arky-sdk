import assert from "node:assert/strict";
import test from "node:test";
import { createArky, initialize } from "../dist/index.js";
import { apiUrl, errorResponse, idFactories, storefrontIdentity, recordFetch, SessionStorage, signedInStorage } from "./helpers/arky-fixtures.mjs";

const spaceId = "4f2a9c61-7e3b-4d85-a0c9-1b6e8d3f5a27";
const automationId = "6e2b9d41-3c58-4a07-9f1e-2d7c5b0a8e63";
const testId = "1a5c8e27-4b39-4d60-a2f7-9e3d0c6b5a18";
const runId = "9d4e2b10-5c38-4a76-8f1d-3e7c5a9b0e42";
const memberOfferingId = "2d8f4b16-9c37-4e05-a1b8-6f3d0c2e7a94";
const conditions = [
  { type: "has_any_access", access_ids: [memberOfferingId] },
  { type: "ordered_within", within: 30, timezone: "Europe/Sarajevo" },
];
const emailTemplate = {
  sender_provider_id: "4b6d8f0a-2e3a-4b7d-9f1c-3e5a7b9d1f2a",
  from_name: "Shop News",
  reply_to_provider_id: "4b6d8f0a-2e3a-4b7d-9f1c-3e5a7b9d1f2a",
  default_language: "en",
  content: {
    en: { subject: "Spring box", preheader: { type: "text", text: "New this week" }, html: "<p>Hello {{identity.email}}</p>", text: "Hello" },
    bs: { subject: "Proljetna kutija", preheader: { type: "none" }, html: "<p>Zdravo</p>", text: "Zdravo" },
  },
};
const phoneContent = { channels: [{ type: "sms", text: "Spring box is here" }] };
const phoneTemplate = { default_language: "en", content: { en: phoneContent } };
const everybody = { type: "identities", conditions: [] };

function automations() {
  return createArky({ apiUrl: "https://automations.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" }).automation;
}

test("the fields an automation's audience email and phone wording may print are read for the space", async (context) => {
  const fields = {
    email: { allowed_fields: ["identity.email", "unsubscribe_url", "unsubscribe_token"], list_fields: [] },
    phone: { allowed_fields: ["identity.email"], list_fields: [] },
  };
  const calls = recordFetch(context, () => fields);
  assert.deepEqual(await automations().fields({ space_id: spaceId }), fields);
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `/v1/spaces/${spaceId}/automations/fields`, {}, null],
  ]);
  await assert.rejects(async () => automations().fields({ space_id: "space" }), TypeError);
  assert.equal(calls.length, 1);
});

test("an email batch automation carries nodes with manual trigger and send_email, and preview and test name node_key and language", async (context) => {
  const preview = { type: "email", language: "en", subject: "Spring box", html: "<p>Hello</p>", text: "Hello" };
  const calls = recordFetch(context, (call) => call.path.endsWith("/preview") ? preview : { id: automationId });
  const api = automations();
  const nodes = [
    { key: "audience", type: { type: "identity_batch_manual", conditions, node_key: "email" } },
    { key: "email", type: { type: "send_email", recipients: [{ type: "subject" }], email: emailTemplate, next: { type: "end" } } },
  ];
  const updatedNodes = [
    { key: "audience", type: { type: "identity_batch_manual", conditions, node_key: "email" } },
    { key: "email", type: { type: "send_email", recipients: [{ type: "subject" }], email: { ...emailTemplate, from_name: "Shop" }, next: { type: "end" } } },
  ];
  await api.create({ space_id: spaceId, id: automationId, key: "spring", type: "identity_batch", status: "active", nodes });
  await api.update({ space_id: spaceId, id: automationId, expected_updated_at: 1, key: "spring", status: "active", nodes: updatedNodes });
  assert.deepEqual(await api.preview({ space_id: spaceId, id: automationId, node_key: "email", language: "en" }), preview);
  await api.test({ space_id: spaceId, automation_id: automationId, id: testId, node_key: "email", language: "bs" });
  const base = `/v1/spaces/${spaceId}/automations`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", base, { id: automationId, key: "spring", type: "identity_batch", status: "active", nodes }],
    ["PUT", `${base}/${automationId}`, { expected_updated_at: 1, key: "spring", status: "active", nodes: updatedNodes }],
    ["POST", `${base}/${automationId}/preview`, { node_key: "email", language: "en" }],
    ["POST", `${base}/${automationId}/test`, { id: testId, node_key: "email", language: "bs" }],
  ]);
});

test("a phone batch automation carries its wording per language and previews one language's phone wording", async (context) => {
  const preview = { type: "phone", language: "en", channels: [{ type: "sms", text: "Spring box is here" }] };
  const calls = recordFetch(context, (call) => call.path.endsWith("/preview") ? preview : { id: automationId });
  const api = automations();
  const nodes = [
    { key: "audience", type: { type: "identity_batch_manual", conditions: [], node_key: "sms" } },
    { key: "sms", type: { type: "send_phone", recipients: [{ type: "subject" }], phone: phoneTemplate, next: { type: "end" } } },
  ];
  await api.create({ space_id: spaceId, id: automationId, key: "spring-sms", type: "identity_batch", status: "active", nodes });
  assert.deepEqual(await api.preview({ space_id: spaceId, id: automationId, node_key: "sms", language: "en" }), preview);
  const base = `/v1/spaces/${spaceId}/automations`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", base, { id: automationId, key: "spring-sms", type: "identity_batch", status: "active", nodes }],
    ["POST", `${base}/${automationId}/preview`, { node_key: "sms", language: "en" }],
  ]);
});

test("an automation's status and runs track execution without separate schedule/unschedule endpoints", async (context) => {
  const triggerNode = { id: "a1b2c3d4-0000-4000-8000-000000000001", space_id: spaceId, automation_id: automationId, key: "audience", type: { type: "identity_batch_manual", conditions, automation_node_id: "b1b2c3d4-0000-4000-8000-000000000001" }, created_at: 1, updated_at: 1 };
  const sendNode = { id: "b1b2c3d4-0000-4000-8000-000000000001", space_id: spaceId, automation_id: automationId, key: "email", type: { type: "send_email", recipients: [{ type: "subject" }], email: emailTemplate, next: { type: "end" } }, created_at: 1, updated_at: 1 };
  const draft = { id: automationId, space_id: spaceId, key: "spring", type: "identity_batch", status: { type: "draft" }, nodes: [triggerNode, sendNode], created_at: 1, updated_at: 1 };
  const paused = { ...draft, status: { type: "paused", since: 1_900_000_100_000 }, updated_at: 5 };
  const run = { id: runId, space_id: spaceId, automation_id: automationId, trigger_node_id: triggerNode.id, subject: { type: "identity_batch", started_at: 1_700_000_000_000 }, exit_on: [], status: { type: "identity_batch_sending", cursor: { type: "none" }, sent_count: 10, failed_count: 0 }, values: {}, outputs: {}, created_at: 1, updated_at: 2 };
  const cancelledRun = { ...run, status: { type: "exited", reason: { type: "cancelled_by_operator" }, at: 1_700_000_001_000 } };
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith("/run")) return { type: "run", run };
    if (call.path.endsWith("/cancel")) return cancelledRun;
    if (call.path.endsWith("/by-key/spring")) return paused;
    if (call.path.endsWith("/runs/query")) return { items: [run], cursor: null };
    return draft;
  });
  const api = automations();
  assert.deepEqual((await api.get({ space_id: spaceId, id: automationId })).status, { type: "draft" });
  assert.deepEqual(await api.run({ space_id: spaceId, automation_id: automationId, input: {} }), { type: "run", run });
  assert.deepEqual((await api.findRuns({ space_id: spaceId, index: "automation_runs", automation_id: automationId, limit: 10 })).items, [run]);
  assert.deepEqual((await api.cancelRun({ space_id: spaceId, run_id: runId })).status, cancelledRun.status);
  assert.deepEqual((await api.getByKey({ space_id: spaceId, key: "spring" })).status, { type: "paused", since: 1_900_000_100_000 });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["GET", `/v1/spaces/${spaceId}/automations/${automationId}`, null],
    ["POST", `/v1/spaces/${spaceId}/automations/${automationId}/run`, { input: {} }],
    ["POST", `/v1/spaces/${spaceId}/automations/runs/query`, { index: "automation_runs", automation_id: automationId, limit: 10 }],
    ["POST", `/v1/spaces/${spaceId}/automations/runs/${runId}/cancel`, null],
    ["GET", `/v1/spaces/${spaceId}/automations/by-key/spring`, null],
  ]);
});

test("the space's own unsubscribe page posts the one-click form with the email's token through the client and no user session, even while a user is signed in", async (context) => {
  const calls = recordFetch(context, () => ({ result: "unsubscribed" }));
  const tokens = ["v1.space/one+reader=", "v1.space/two+reader="];
  const client = createArky({ ...idFactories, apiUrl, sessionStorage: signedInStorage() });
  const store = initialize(storefrontIdentity, { ...idFactories, apiUrl, locale: "bs", sessionStorage: signedInStorage() });
  assert.equal(client.isAuthenticated, true);
  assert.equal(store.isAuthenticated, true);
  assert.deepEqual(await client.automation.unsubscribe({ token: tokens[0] }), { result: "unsubscribed" });
  assert.deepEqual(await store.automation.unsubscribe({ token: tokens[1] }), { result: "unsubscribed" });
  assert.equal(calls.length, 2);
  calls.forEach((call, index) => {
    assert.equal(call.method, "POST");
    assert.equal(call.path, "/v1/automations/unsubscribe");
    assert.deepEqual(call.query, { token: tokens[index] });
    assert.equal(call.url.search, `?token=${encodeURIComponent(tokens[index])}`);
    assert.equal(call.headers.get("content-type"), "application/x-www-form-urlencoded");
    assert.equal(call.body, "List-Unsubscribe=One-Click");
    assert.equal(call.headers.get("x-arky-space-id"), null);
    assert.equal(call.headers.get("x-arky-sales-channel-id"), null);
    assert.equal(call.headers.has("authorization"), false);
  });
  assert.equal("unsubscribe" in client.automation, true);
  assert.equal("unsubscribe" in store.automation, true);
});

test("an unsubscribe with a token the Server can't read comes back as its refusal", async (context) => {
  const calls = recordFetch(context, () => errorResponse(404, "GENERAL.NOT_FOUND", "Not found"));
  const client = createArky({ ...idFactories, apiUrl, sessionStorage: new SessionStorage() });
  await assert.rejects(client.automation.unsubscribe({ token: "unreadable" }), (error) => error.statusCode === 404 && error.code === "GENERAL.NOT_FOUND");
  assert.equal(calls.length, 1);
});

test("storefront automation is space-bound and run_automation anonymous challenge forwards challenge_token", async (context) => {
  const run = { id: runId, space_id: storefrontIdentity.spaceId, automation_id: automationId, trigger_node_id: testId, subject: { type: "function" }, exit_on: [], status: { type: "completed", at: 1_700_000_000_000 }, values: {}, outputs: {}, created_at: 1, updated_at: 1 };
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith("/auth/anonymous")) {
      return { id: testId, token: "anon_tok", identity_id: "3c8e1a64-7b29-4d05-9f3e-2a6c8b0d4e17", expires_at: 2_000_000_000_000 };
    }
    if (call.path.endsWith("/run")) return { type: "run", run };
    throw new Error(`Unexpected ${call.method} ${call.path}`);
  });
  const store = initialize(storefrontIdentity, { ...idFactories, apiUrl, sessionStorage: new SessionStorage() });
  assert.deepEqual(Object.keys(store.automation).sort(), ["run", "unsubscribe"]);
  await store.auth.openAnonymous({ type: "run_automation" }, { challenge_token: "cf-turnstile-token" });
  assert.deepEqual(await store.automation.run({ automation_id: automationId, input: { hello: "world" } }), { type: "run", run });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${storefrontIdentity.spaceId}/auth/anonymous`, { action: { type: "run_automation" }, challenge_token: "cf-turnstile-token" }],
    ["POST", `/v1/spaces/${storefrontIdentity.spaceId}/automations/${automationId}/run`, { input: { hello: "world" } }],
  ]);
});
