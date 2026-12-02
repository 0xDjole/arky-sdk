import assert from "node:assert/strict";
import test from "node:test";
import { createAdmin } from "../dist/admin.js";
import { createStorefront, initialize } from "../dist/storefront.js";
import { apiUrl, errorResponse, idFactories, storefrontIdentity, recordFetch, SessionStorage, signedInStorage } from "./helpers/arky-fixtures.mjs";

const tenantId = "4f2a9c61-7e3b-4d85-a0c9-1b6e8d3f5a27";
const broadcastId = "6e2b9d41-3c58-4a07-9f1e-2d7c5b0a8e63";
const testId = "1a5c8e27-4b39-4d60-a2f7-9e3d0c6b5a18";
const memberPackageId = "2d8f4b16-9c37-4e05-a1b8-6f3d0c2e7a94";
const audience = { type: "package_members", include: [{ type: "package", package_id: memberPackageId }], exclude: [], conditions: [{ type: "ordered_within", within: 30 }] };
const emailType = {
  type: "email",
  email: {
    email_address_id: "4b6d8f0a-2e3a-4b7d-9f1c-3e5a7b9d1f2a",
    from_name: "Shop News",
    reply_to_address_id: "4b6d8f0a-2e3a-4b7d-9f1c-3e5a7b9d1f2a",
    email_layout_id: "3a5c7e9b-1d2f-4a6c-8e0b-2d4f6a8c0e1f",
    default_language: "en",
    content: {
      en: { subject: "Spring box", preheader: null, html: "<p>Hello {{user.email}}</p>", text: "Hello" },
      bs: { subject: "Proljetna kutija", preheader: null, html: "<p>Zdravo</p>", text: "Zdravo" },
    },
  },
  audience,
};
const phoneContent = { viber: { type: "none" }, whatsapp: { type: "none" }, sms: { type: "text", text: "Spring box is here" } };
const phoneType = { type: "phone", content: { en: phoneContent }, audience: { type: "users", conditions: [] } };

function broadcasts() {
  return createAdmin({ apiUrl: "https://broadcasts.test", memberToken: "arky_mt_ttttttttttttttttttttttttttttttttttttttttttA" }).broadcast;
}

test("the fields a broadcast's email and phone wording may print are read for the tenant", async (context) => {
  const fields = {
    email: { allowed_fields: ["user.email", "unsubscribe_url", "unsubscribe_token"], list_fields: [] },
    phone: { allowed_fields: ["user.email", "unsubscribe_url"], list_fields: [] },
  };
  const calls = recordFetch(context, () => fields);
  assert.deepEqual(await broadcasts().fields({ tenant_id: tenantId }), fields);
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `/v1/tenants/${tenantId}/broadcasts/fields`, {}, null],
  ]);
  await assert.rejects(async () => broadcasts().fields({ tenant_id: "tenant" }), TypeError);
  assert.equal(calls.length, 1);
});

test("an email broadcast carries its own sender, layout and wording per language, and preview and test name only a language", async (context) => {
  const preview = { type: "email", language: "en", subject: "Spring box", html: "<p>Hello</p>", text: "Hello" };
  const calls = recordFetch(context, (call) => call.path.endsWith("/preview") ? preview : { id: broadcastId });
  const api = broadcasts();
  await api.create({ tenant_id: tenantId, id: broadcastId, key: "spring", type: emailType });
  await api.update({ tenant_id: tenantId, id: broadcastId, expected_updated_at: 1, type: { ...emailType, email: { ...emailType.email, from_name: "Shop" } } });
  assert.deepEqual(await api.preview({ tenant_id: tenantId, id: broadcastId, language: "en" }), preview);
  await api.test({ tenant_id: tenantId, id: broadcastId, outgoing_message_id: testId, language: "bs" });
  const base = `/v1/tenants/${tenantId}/broadcasts`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", base, { id: broadcastId, key: "spring", type: emailType }],
    ["PUT", `${base}/${broadcastId}`, { expected_updated_at: 1, type: { ...emailType, email: { ...emailType.email, from_name: "Shop" } } }],
    ["POST", `${base}/${broadcastId}/preview`, { language: "en" }],
    ["POST", `${base}/${broadcastId}/test`, { id: testId, language: "bs" }],
  ]);
  assert.deepEqual(calls[0].body.type.email, emailType.email);
  assert.equal("email_template_id" in calls[0].body.type.email, false);
  for (const field of ["email_address_id", "from_name", "reply_to_address_id", "content"]) assert.equal(field in calls[0].body.type, false, field);
  for (const removed of ["email", "audience", "sending_address_id", "content"]) assert.equal(removed in calls[0].body, false, removed);
});

test("a phone broadcast carries its wording per language and previews one language's phone wording", async (context) => {
  const preview = { type: "phone", language: "en", content: phoneContent };
  const calls = recordFetch(context, (call) => call.path.endsWith("/preview") ? preview : { id: broadcastId });
  const api = broadcasts();
  await api.create({ tenant_id: tenantId, id: broadcastId, key: "spring-sms", type: phoneType });
  assert.deepEqual(await api.preview({ tenant_id: tenantId, id: broadcastId, language: "en" }), preview);
  const base = `/v1/tenants/${tenantId}/broadcasts`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", base, { id: broadcastId, key: "spring-sms", type: phoneType }],
    ["POST", `${base}/${broadcastId}/preview`, { language: "en" }],
  ]);
  assert.equal("sms_template_id" in calls[0].body.type, false);
});

test("a broadcast's status names only its moments, and its wording stays on the email it was written with", async (context) => {
  const draft = { id: broadcastId, tenant_id: tenantId, key: "spring", type: { ...emailType, status: { type: "draft" } }, created_at: 1, updated_at: 1 };
  const scheduled = { ...draft, type: { ...emailType, status: { type: "scheduled", send_at: 1_900_000_000_000 } }, updated_at: 2 };
  const calls = recordFetch(context, (call) => call.path.endsWith("/schedule") ? scheduled : draft);
  const api = broadcasts();
  assert.deepEqual((await api.get({ tenant_id: tenantId, id: broadcastId })).type.status, { type: "draft" });
  const read = await api.schedule({ tenant_id: tenantId, id: broadcastId, expected_updated_at: 1, send_at: 1_900_000_000_000 });
  assert.deepEqual(read.type.status, { type: "scheduled", send_at: 1_900_000_000_000 });
  assert.deepEqual(read.type.email.content, emailType.email.content);
  assert.equal("content" in read, false);
  assert.equal("content" in read.type, false);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["GET", `/v1/tenants/${tenantId}/broadcasts/${broadcastId}`, null],
    ["POST", `/v1/tenants/${tenantId}/broadcasts/${broadcastId}/schedule`, { expected_updated_at: 1, send_at: 1_900_000_000_000 }],
  ]);
});

test("the tenant's own unsubscribe page posts the one-click form with the email's token through the storefront IDs and no user session, even while a user is signed in", async (context) => {
  const calls = recordFetch(context, () => ({ result: "unsubscribed" }));
  const tokens = ["v1.tenant/one+reader=", "v1.tenant/two+reader="];
  const storefront = createStorefront(storefrontIdentity, { ...idFactories, apiUrl, locale: "bs", sessionStorage: signedInStorage() });
  const store = initialize(storefrontIdentity, { ...idFactories, apiUrl, locale: "bs", sessionStorage: signedInStorage() });
  assert.equal(storefront.isAuthenticated, true);
  assert.equal(store.isAuthenticated, true);
  assert.deepEqual(await storefront.broadcast.unsubscribe({ token: tokens[0] }), { result: "unsubscribed" });
  assert.deepEqual(await store.broadcast.unsubscribe({ token: tokens[1] }), { result: "unsubscribed" });
  assert.equal(calls.length, 2);
  calls.forEach((call, index) => {
    assert.equal(call.method, "POST");
    assert.equal(call.path, "/v1/broadcasts/unsubscribe");
    assert.deepEqual(call.query, { token: tokens[index] });
    assert.equal(call.url.search, `?token=${encodeURIComponent(tokens[index])}`);
    assert.equal(call.headers.get("content-type"), "application/x-www-form-urlencoded");
    assert.equal(call.body, "List-Unsubscribe=One-Click");
    assert.equal(call.headers.get("x-arky-tenant-id"), storefrontIdentity.tenantId);
    assert.equal(call.headers.get("x-arky-sales-channel-id"), storefrontIdentity.salesChannelId);
    assert.equal(call.headers.has("authorization"), false);
  });
  assert.deepEqual(Object.keys(storefront.broadcast), ["unsubscribe"]);
  assert.deepEqual(Object.keys(store.broadcast), ["unsubscribe"]);
});

test("an unsubscribe with a token the Server can't read comes back as its refusal", async (context) => {
  const calls = recordFetch(context, () => errorResponse(404, "GENERAL.NOT_FOUND", "Not found"));
  const storefront = createStorefront(storefrontIdentity, { ...idFactories, apiUrl, sessionStorage: new SessionStorage() });
  await assert.rejects(storefront.broadcast.unsubscribe({ token: "unreadable" }), (error) => error.statusCode === 404 && error.code === "GENERAL.NOT_FOUND");
  assert.equal(calls.length, 1);
});

test("the broadcast list answers summary rows without the wording and reads up to 100 broadcasts by ids alone", async (context) => {
  const { email_address_id, from_name, reply_to_address_id, email_layout_id } = emailType.email;
  const summary = { type: "email", email_address_id, from_name, reply_to_address_id, email_layout_id, audience, status: { type: "sent", started_at: 1_700_000_000_000, recipient_count: 42 } };
  const row = { id: broadcastId, tenant_id: tenantId, key: "spring", type: summary, created_at: 1, updated_at: 2 };
  const calls = recordFetch(context, () => ({ items: [row], cursor: null }));
  const page = await broadcasts().find({ tenant_id: tenantId, ids: [broadcastId, testId] });
  assert.deepEqual(page.items[0].type.status, { type: "sent", started_at: 1_700_000_000_000, recipient_count: 42 });
  assert.equal("content" in page.items[0].type, false);
  assert.equal("email" in page.items[0].type, false);
  assert.equal(page.items[0].type.email_layout_id, emailType.email.email_layout_id);
  await broadcasts().find({ tenant_id: tenantId, type: "phone", status: "draft", limit: 5 });
  assert.deepEqual(calls.map(({ method, path, query }) => [method, path, query]), [
    ["GET", `/v1/tenants/${tenantId}/broadcasts`, { ids: JSON.stringify([broadcastId, testId]) }],
    ["GET", `/v1/tenants/${tenantId}/broadcasts`, { type: "phone", status: "draft", limit: "5" }],
  ]);
});
