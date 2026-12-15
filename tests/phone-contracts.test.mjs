import assert from "node:assert/strict";
import test from "node:test";
import { createAdmin } from "../dist/admin.js";
import { errorResponse, ids, recordFetch } from "./helpers/arky-fixtures.mjs";

const tenantId = "3e7a1c95-4b28-4d60-9f13-8c2e5a7d0b46";
const loginId = "5d9b3f71-2c46-4e08-a1b7-6f3d8e0c2a95";
const lineId = "8c2e6a14-7d39-4b05-9e1f-3a5c7b9d1f28";

function admin() {
  return createAdmin({ apiUrl: "https://phone.example.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
}

test("a tenant's Twilio login carries no sender, and its SMS number and SMS name are records of their own on that login", async (context) => {
  const login = { id: loginId, tenant_id: tenantId, type: { type: "twilio", account_sid: `AC${"1".repeat(32)}` }, status: "active", created_at: 1, updated_at: 2 };
  const calls = recordFetch(context, () => login);
  const api = admin().tenant.provider;
  await api.connectTwilio({ tenant_id: tenantId, id: loginId, account_sid: `AC${"1".repeat(32)}`, auth_token: "twilio-token" });
  await api.replaceTwilioAuthToken({ tenant_id: tenantId, id: loginId, expected_updated_at: 2, auth_token: "twilio-next" });
  await api.connectSmsNumber({ tenant_id: tenantId, id: lineId, provider_id: loginId, number: "+38761000111" });
  await api.connectSmsName({ tenant_id: tenantId, id: ids.picked, provider_id: loginId, name: "Clinic" });
  await api.setStatus({ tenant_id: tenantId, id: loginId, expected_updated_at: 4, status: "disabled" });
  const base = `/v1/tenants/${tenantId}/tenant-providers`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${base}/twilio`, { id: loginId, account_sid: `AC${"1".repeat(32)}`, auth_token: "twilio-token" }],
    ["POST", `${base}/twilio/${loginId}/replace-auth-token`, { expected_updated_at: 2, auth_token: "twilio-next" }],
    ["POST", `${base}/sms-number`, { id: lineId, provider_id: loginId, number: "+38761000111" }],
    ["POST", `${base}/sms-name`, { id: ids.picked, provider_id: loginId, name: "Clinic" }],
    ["PUT", `${base}/${loginId}/status`, { expected_updated_at: 4, status: "disabled" }],
  ]);
  for (const removed of ["connectNetworkTwilio", "setSmsSender"]) assert.equal(removed in api, false, removed);
  await assert.rejects(async () => api.connectSmsNumber({ tenant_id: tenantId, id: lineId, provider_id: "twilio", number: "+38761000111" }), TypeError);
  await assert.rejects(async () => api.connectTwilio({ tenant_id: tenantId, id: "twilio", account_sid: "AC", auth_token: "x" }), TypeError);
  assert.equal(calls.length, 5);
});

test("a test tenant connects its Twilio and ElevenLabs twins keylessly, a tenant its own ElevenLabs with key and region, and sets ElevenLabs up again with its version", async (context) => {
  const login = { id: loginId, tenant_id: tenantId, type: { type: "arky_eleven_labs", region: "global", setup: { type: "waiting" } }, status: "active", created_at: 1, updated_at: 2 };
  const calls = recordFetch(context, () => login);
  const api = admin().tenant.provider;
  await api.connectArkyTwilio({ tenant_id: tenantId, id: loginId });
  await api.connectElevenLabs({ tenant_id: tenantId, id: loginId, api_key: "sk_elevenlabs", region: "eu" });
  assert.deepEqual(await api.connectArkyElevenLabs({ tenant_id: tenantId, id: loginId }), login);
  await api.setUpElevenLabsAgain({ tenant_id: tenantId, id: loginId, expected_updated_at: 2 });
  const base = `/v1/tenants/${tenantId}/tenant-providers`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${base}/arky-twilio`, { id: loginId }],
    ["POST", `${base}/elevenlabs`, { id: loginId, api_key: "sk_elevenlabs", region: "eu" }],
    ["POST", `${base}/arky-elevenlabs`, { id: loginId }],
    ["POST", `${base}/${loginId}/elevenlabs-setup`, { expected_updated_at: 2 }],
  ]);
  await assert.rejects(async () => api.connectArkyTwilio({ tenant_id: tenantId, id: "twin" }), TypeError);
  await assert.rejects(async () => api.connectElevenLabs({ tenant_id: tenantId, id: "own", api_key: "k", region: "eu" }), TypeError);
  await assert.rejects(async () => api.connectArkyElevenLabs({ tenant_id: tenantId, id: "twin" }), TypeError);
  assert.equal(calls.length, 4);
});

test("members who save support flows list the tenant's own logins and its parent's by id, type and status", async (context) => {
  const own = { id: loginId, type: "eleven_labs", status: "active" };
  const parent = [
    { id: ids.picked, type: "eleven_labs", status: "disabled" },
    { id: "5d7f9b1d-3f5a-4c7e-9a1c-3e5a7c9e1b3d", type: "viber", status: "active" },
    { id: "6e8a0c2e-4b6d-4f8a-a0c2-4e6a8c0e2b4d", type: "whats_app", status: "active" },
    { id: "7f9b1d3f-5c7e-4a9b-b1d3-5f7a9c1e3b5d", type: "turnstile", status: "active" },
  ];
  const calls = recordFetch(context, (call) => ({ items: call.path.endsWith("/parent-logins") ? parent : [own], cursor: null }));
  const api = admin().tenant.provider;
  assert.deepEqual(await api.findLogins({ tenant_id: tenantId, limit: 20, cursor: "next" }), { items: [own], cursor: null });
  assert.deepEqual(await api.findLogins({ tenant_id: tenantId }), { items: [own], cursor: null });
  assert.deepEqual(await api.findParentLogins({ tenant_id: tenantId }), { items: parent, cursor: null });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `/v1/tenants/${tenantId}/tenant-providers/logins`, { limit: "20", cursor: "next" }, null],
    ["GET", `/v1/tenants/${tenantId}/tenant-providers/logins`, {}, null],
    ["GET", `/v1/tenants/${tenantId}/parent-logins`, {}, null],
  ]);
});

test("a phone line is made on a provider, set up again and deleted with its version", async (context) => {
  const line = { id: lineId, tenant_id: tenantId, provider_id: loginId, number: "+38733000000", setup: { type: "waiting" }, status: "active", created_at: 1, updated_at: 2 };
  const calls = recordFetch(context, (call) => call.method === "DELETE" ? { deleted: true } : call.method === "GET" && call.path.endsWith("/phone-numbers") ? { items: [line], cursor: null } : line);
  const api = admin().tenant.phoneNumber;
  assert.deepEqual(await api.find({ tenant_id: tenantId, limit: 10 }), { items: [line], cursor: null });
  assert.deepEqual(await api.create({ tenant_id: tenantId, id: lineId, provider_id: loginId, number: "+38733000000" }), line);
  await api.create({ tenant_id: tenantId, id: lineId, provider_id: ids.picked, number: "+38733000001" });
  assert.deepEqual(await api.get({ tenant_id: tenantId, id: lineId }), line);
  assert.deepEqual(await api.setUpAgain({ tenant_id: tenantId, id: lineId, expected_updated_at: 2 }), line);
  assert.deepEqual(await api.delete({ tenant_id: tenantId, id: lineId, expected_updated_at: 3 }), { deleted: true });
  const base = `/v1/tenants/${tenantId}/phone-numbers`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", base, { limit: "10" }, null],
    ["POST", base, {}, { id: lineId, provider_id: loginId, number: "+38733000000" }],
    ["POST", base, {}, { id: lineId, provider_id: ids.picked, number: "+38733000001" }],
    ["GET", `${base}/${lineId}`, {}, null],
    ["POST", `${base}/${lineId}/setup`, {}, { expected_updated_at: 2 }],
    ["DELETE", `${base}/${lineId}`, { expected_updated_at: "3" }, null],
  ]);
  await assert.rejects(async () => api.create({ tenant_id: tenantId, id: "line", provider_id: loginId, number: "+38733000000" }), TypeError);
  assert.equal(calls.length, 6);
});

test("a phone line a desk or a access still names is refused with the holder the Server names", async (context) => {
  const refusal = errorResponse(409, "REFERENCE.STILL_REFERENCED", "Phone line is used by desk", {
    validation_errors: [{ field: "holder_type", error: "desk" }, { field: "holder_id", error: ids.form }],
  });
  const calls = recordFetch(context, () => refusal);
  await assert.rejects(admin().tenant.phoneNumber.delete({ tenant_id: tenantId, id: lineId, expected_updated_at: 3 }), (error) => {
    assert.equal(error.statusCode, 409);
    assert.equal(error.code, "REFERENCE.STILL_REFERENCED");
    assert.deepEqual(error.validationErrors, [{ field: "holder_type", error: "desk" }, { field: "holder_id", error: ids.form }]);
    return true;
  });
  assert.equal(calls.length, 1);
});

test("a tenant connects its own Anthropic key, and a test tenant the Anthropic twin with no key", async (context) => {
  const own = { id: loginId, tenant_id: tenantId, type: { type: "anthropic" }, status: "active", created_at: 1, updated_at: 2 };
  const twin = { ...own, type: { type: "arky_anthropic" } };
  const calls = recordFetch(context, (call) => call.path.endsWith("/arky-anthropic") ? twin : own);
  const api = admin().tenant.provider;
  assert.deepEqual(await api.connectAnthropic({ tenant_id: tenantId, id: loginId, api_key: "sk-ant-own" }), own);
  assert.deepEqual(await api.connectArkyAnthropic({ tenant_id: tenantId, id: loginId }), twin);
  assert.deepEqual(await api.replaceAnthropicKey({ tenant_id: tenantId, id: loginId, expected_updated_at: 2, api_key: "sk-ant-next" }), own);
  const base = `/v1/tenants/${tenantId}/tenant-providers`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${base}/anthropic`, { id: loginId, api_key: "sk-ant-own" }],
    ["POST", `${base}/arky-anthropic`, { id: loginId }],
    ["POST", `${base}/anthropic/${loginId}/replace-api-key`, { expected_updated_at: 2, api_key: "sk-ant-next" }],
  ]);
  await assert.rejects(async () => api.connectAnthropic({ tenant_id: tenantId, id: "own", api_key: "k" }), TypeError);
  await assert.rejects(async () => api.connectArkyAnthropic({ tenant_id: tenantId, id: "twin" }), TypeError);
  assert.equal(calls.length, 3);
});

test("a tenant connects its own DeepSeek key, and a test tenant the DeepSeek twin with no key", async (context) => {
  const own = { id: loginId, tenant_id: tenantId, type: { type: "deepseek" }, status: "active", created_at: 1, updated_at: 2 };
  const twin = { ...own, type: { type: "arky_deepseek" } };
  const calls = recordFetch(context, (call) => call.path.endsWith("/arky-deepseek") ? twin : own);
  const api = admin().tenant.provider;
  assert.deepEqual(await api.connectDeepSeek({ tenant_id: tenantId, id: loginId, api_key: "sk-example-own" }), own);
  assert.deepEqual(await api.connectArkyDeepSeek({ tenant_id: tenantId, id: loginId }), twin);
  assert.deepEqual(await api.replaceDeepSeekKey({ tenant_id: tenantId, id: loginId, expected_updated_at: 2, api_key: "sk-example-next" }), own);
  const base = `/v1/tenants/${tenantId}/tenant-providers`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${base}/deepseek`, { id: loginId, api_key: "sk-example-own" }],
    ["POST", `${base}/arky-deepseek`, { id: loginId }],
    ["POST", `${base}/deepseek/${loginId}/replace-api-key`, { expected_updated_at: 2, api_key: "sk-example-next" }],
  ]);
  await assert.rejects(async () => api.connectDeepSeek({ tenant_id: tenantId, id: "own", api_key: "k" }), TypeError);
  await assert.rejects(async () => api.connectArkyDeepSeek({ tenant_id: tenantId, id: "twin" }), TypeError);
  assert.equal(calls.length, 3);
});

test("a tenant connects its own Viber sender with its keys, and a test tenant the Viber twin with no key", async (context) => {
  const own = { id: loginId, tenant_id: tenantId, type: { type: "viber", sender: "Klinika" }, status: "active", created_at: 1, updated_at: 2 };
  const twin = { ...own, type: { type: "arky_viber" } };
  const calls = recordFetch(context, (call) => call.path.endsWith("/arky-viber") ? twin : own);
  const api = admin().tenant.provider;
  assert.deepEqual(await api.connectViber({ tenant_id: tenantId, id: loginId, sender: "Klinika", api_key: "viber-key", webhook_secret: "viber-secret" }), own);
  assert.deepEqual(await api.connectArkyViber({ tenant_id: tenantId, id: loginId }), twin);
  const base = `/v1/tenants/${tenantId}/tenant-providers`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${base}/viber`, { id: loginId, sender: "Klinika", api_key: "viber-key", webhook_secret: "viber-secret" }],
    ["POST", `${base}/arky-viber`, { id: loginId }],
  ]);
  await assert.rejects(async () => api.connectViber({ tenant_id: tenantId, id: "own", sender: "Klinika", api_key: "k", webhook_secret: "s" }), TypeError);
  await assert.rejects(async () => api.connectArkyViber({ tenant_id: tenantId, id: "twin" }), TypeError);
  assert.equal(calls.length, 2);
});

test("a test tenant's own Viber, a second active Viber login and a live tenant's Viber twin are refused with the Server's codes", async (context) => {
  const refusals = [
    errorResponse(409, "TENANT_PROVIDER.TEST_TENANT_NEEDS_ARKY_VIBER", "A test tenant's Viber messages go only through ArkyViber"),
    errorResponse(409, "TENANT_PROVIDER.PHONE_CHANNEL_TAKEN", "The tenant already holds an active login for this phone channel; disable it first"),
    errorResponse(409, "TENANT_PROVIDER.ARKY_PROVIDER_NEEDS_TEST_TENANT", "Only a test tenant connects ArkyViber"),
  ];
  const calls = recordFetch(context, () => refusals.shift());
  const api = admin().tenant.provider;
  const own = { tenant_id: tenantId, id: loginId, sender: "Klinika", api_key: "viber-key", webhook_secret: "viber-secret" };
  await assert.rejects(api.connectViber(own), (error) => error.statusCode === 409 && error.code === "TENANT_PROVIDER.TEST_TENANT_NEEDS_ARKY_VIBER");
  await assert.rejects(api.connectViber(own), (error) => error.statusCode === 409 && error.code === "TENANT_PROVIDER.PHONE_CHANNEL_TAKEN");
  await assert.rejects(api.connectArkyViber({ tenant_id: tenantId, id: loginId }), (error) => error.statusCode === 409 && error.code === "TENANT_PROVIDER.ARKY_PROVIDER_NEEDS_TEST_TENANT");
  assert.equal(calls.length, 3);
});

test("replacing the Anthropic key on a login of another type is refused with the Server's code", async (context) => {
  const calls = recordFetch(context, () => errorResponse(409, "TENANT_PROVIDER.NOT_ANTHROPIC", "This login is not an Anthropic login"));
  await assert.rejects(admin().tenant.provider.replaceAnthropicKey({ tenant_id: tenantId, id: loginId, expected_updated_at: 4, api_key: "sk-ant-next" }), (error) => {
    assert.equal(error.statusCode, 409);
    assert.equal(error.code, "TENANT_PROVIDER.NOT_ANTHROPIC");
    return true;
  });
  assert.equal(calls.length, 1);
});

test("listening answers a short-lived address to stream to, and writing sends a JSON Schema and answers the JSON that fits it, each on a named provider", async (context) => {
  const listen = { url: "wss://listen.example.test/v1/speech?token=one-time", expires_at: 1_800_000_000_000 };
  const written = { value: { complaint: "Bol u koljenu", findings: ["otok"] } };
  const calls = recordFetch(context, (call) => call.path.endsWith("/transcriptions") ? listen : written);
  const client = admin();
  const schema = { type: "object", properties: { complaint: { type: "string" }, findings: { type: "array", items: { type: "string" } } }, required: ["complaint", "findings"], additionalProperties: false };
  assert.deepEqual(await client.transcription.create({ tenant_id: tenantId, language: "bs", keyterms: ["koljeno", "otok"], identity_ids: [ids.user], provider_id: ids.picked }), listen);
  assert.deepEqual(await client.writtenText.create({ tenant_id: tenantId, instruction: "Write the finding.", text: "Pacijent kaže da ga boli koljeno.", schema, identity_ids: [], provider_id: loginId }), written);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/tenants/${tenantId}/transcriptions`, { language: "bs", keyterms: ["koljeno", "otok"], identity_ids: [ids.user], provider_id: ids.picked }],
    ["POST", `/v1/tenants/${tenantId}/written-texts`, { instruction: "Write the finding.", text: "Pacijent kaže da ga boli koljeno.", schema, identity_ids: [], provider_id: loginId }],
  ]);
});
