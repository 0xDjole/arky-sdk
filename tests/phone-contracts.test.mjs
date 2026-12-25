import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";
import { errorResponse, ids, recordFetch } from "./helpers/arky-fixtures.mjs";

const spaceId = "3e7a1c95-4b28-4d60-9f13-8c2e5a7d0b46";
const loginId = "5d9b3f71-2c46-4e08-a1b7-6f3d8e0c2a95";
const lineId = "8c2e6a14-7d39-4b05-9e1f-3a5c7b9d1f28";

function admin() {
  return createArky({ apiUrl: "https://phone.example.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
}

test("a space's Twilio login carries no sender, and its SMS number and SMS name are records of their own on that login", async (context) => {
  const login = { id: loginId, space_id: spaceId, type: { type: "twilio", account_sid: `AC${"1".repeat(32)}` }, status: "active", created_at: 1, updated_at: 2 };
  const calls = recordFetch(context, () => login);
  const api = admin().space.provider;
  await api.connectTwilio({ space_id: spaceId, id: loginId, account_sid: `AC${"1".repeat(32)}`, auth_token: "twilio-token" });
  await api.replaceTwilioAuthToken({ space_id: spaceId, id: loginId, expected_updated_at: 2, auth_token: "twilio-next" });
  await api.connectSmsNumber({ space_id: spaceId, id: lineId, provider_id: loginId, number: "+38761000111" });
  await api.connectSmsName({ space_id: spaceId, id: ids.picked, provider_id: loginId, name: "Clinic" });
  await api.setStatus({ space_id: spaceId, id: loginId, expected_updated_at: 4, status: "disabled" });
  const base = `/v1/spaces/${spaceId}/space-providers`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${base}/twilio`, { id: loginId, account_sid: `AC${"1".repeat(32)}`, auth_token: "twilio-token" }],
    ["POST", `${base}/twilio/${loginId}/replace-auth-token`, { expected_updated_at: 2, auth_token: "twilio-next" }],
    ["POST", `${base}/sms-number`, { id: lineId, provider_id: loginId, number: "+38761000111" }],
    ["POST", `${base}/sms-name`, { id: ids.picked, provider_id: loginId, name: "Clinic" }],
    ["PUT", `${base}/${loginId}/status`, { expected_updated_at: 4, status: "disabled" }],
  ]);
  for (const removed of ["connectNetworkTwilio", "setSmsSender"]) assert.equal(removed in api, false, removed);
  await assert.rejects(async () => api.connectSmsNumber({ space_id: spaceId, id: lineId, provider_id: "twilio", number: "+38761000111" }), TypeError);
  await assert.rejects(async () => api.connectTwilio({ space_id: spaceId, id: "twilio", account_sid: "AC", auth_token: "x" }), TypeError);
  assert.equal(calls.length, 5);
});

test("a test space connects its simulated Twilio and ElevenLabs keylessly, a space its own ElevenLabs with key and region, and sets ElevenLabs up again with its version", async (context) => {
  const login = { id: loginId, space_id: spaceId, type: { type: "simulated_eleven_labs", setup: { type: "waiting" } }, status: "active", created_at: 1, updated_at: 2 };
  const calls = recordFetch(context, () => login);
  const api = admin().space.provider;
  await api.connectSimulatedTwilio({ space_id: spaceId, id: loginId });
  await api.connectElevenLabs({ space_id: spaceId, id: loginId, api_key: "sk_elevenlabs", region: "eu" });
  assert.deepEqual(await api.connectSimulatedElevenLabs({ space_id: spaceId, id: loginId }), login);
  await api.setUpElevenLabsAgain({ space_id: spaceId, id: loginId, expected_updated_at: 2 });
  const base = `/v1/spaces/${spaceId}/space-providers`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${base}/simulated-twilio`, { id: loginId }],
    ["POST", `${base}/elevenlabs`, { id: loginId, api_key: "sk_elevenlabs", region: "eu" }],
    ["POST", `${base}/simulated-elevenlabs`, { id: loginId }],
    ["POST", `${base}/${loginId}/elevenlabs-setup`, { expected_updated_at: 2 }],
  ]);
  await assert.rejects(async () => api.connectSimulatedTwilio({ space_id: spaceId, id: "simulated" }), TypeError);
  await assert.rejects(async () => api.connectElevenLabs({ space_id: spaceId, id: "own", api_key: "k", region: "eu" }), TypeError);
  await assert.rejects(async () => api.connectSimulatedElevenLabs({ space_id: spaceId, id: "simulated" }), TypeError);
  assert.equal(calls.length, 4);
});

test("members who save inbox flows list the space's own logins and its parent's by id, type and status", async (context) => {
  const own = { id: loginId, type: "eleven_labs", status: "active" };
  const parent = [
    { id: ids.picked, type: "eleven_labs", status: "disabled" },
    { id: "5d7f9b1d-3f5a-4c7e-9a1c-3e5a7c9e1b3d", type: "viber", status: "active" },
    { id: "6e8a0c2e-4b6d-4f8a-a0c2-4e6a8c0e2b4d", type: "whats_app", status: "active" },
    { id: "7f9b1d3f-5c7e-4a9b-b1d3-5f7a9c1e3b5d", type: "turnstile", status: "active" },
  ];
  const calls = recordFetch(context, (call) => ({ items: call.path.endsWith("/parent-logins") ? parent : [own], cursor: null }));
  const api = admin().space.provider;
  assert.deepEqual(await api.findLogins({ space_id: spaceId, limit: 20, cursor: "next" }), { items: [own], cursor: null });
  assert.deepEqual(await api.findLogins({ space_id: spaceId }), { items: [own], cursor: null });
  assert.deepEqual(await api.findParentLogins({ space_id: spaceId }), { items: parent, cursor: null });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `/v1/spaces/${spaceId}/space-providers/logins`, { limit: "20", cursor: "next" }, null],
    ["GET", `/v1/spaces/${spaceId}/space-providers/logins`, {}, null],
    ["GET", `/v1/spaces/${spaceId}/parent-logins`, {}, null],
  ]);
});

test("a phone line is made on a provider, set up again and deleted with its version", async (context) => {
  const line = { id: lineId, space_id: spaceId, provider_id: loginId, number: "+38733000000", setup: { type: "waiting" }, status: "active", created_at: 1, updated_at: 2 };
  const calls = recordFetch(context, (call) => call.method === "DELETE" ? { deleted: true } : call.method === "GET" && call.path.endsWith("/phone-numbers") ? { items: [line], cursor: null } : line);
  const api = admin().space.phoneNumber;
  assert.deepEqual(await api.find({ space_id: spaceId, limit: 10 }), { items: [line], cursor: null });
  assert.deepEqual(await api.create({ space_id: spaceId, id: lineId, provider_id: loginId, number: "+38733000000" }), line);
  await api.create({ space_id: spaceId, id: lineId, provider_id: ids.picked, number: "+38733000001" });
  assert.deepEqual(await api.get({ space_id: spaceId, id: lineId }), line);
  assert.deepEqual(await api.setUpAgain({ space_id: spaceId, id: lineId, expected_updated_at: 2 }), line);
  assert.deepEqual(await api.delete({ space_id: spaceId, id: lineId, expected_updated_at: 3 }), { deleted: true });
  const base = `/v1/spaces/${spaceId}/phone-numbers`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", base, { limit: "10" }, null],
    ["POST", base, {}, { id: lineId, provider_id: loginId, number: "+38733000000" }],
    ["POST", base, {}, { id: lineId, provider_id: ids.picked, number: "+38733000001" }],
    ["GET", `${base}/${lineId}`, {}, null],
    ["POST", `${base}/${lineId}/setup`, {}, { expected_updated_at: 2 }],
    ["DELETE", `${base}/${lineId}`, { expected_updated_at: "3" }, null],
  ]);
  await assert.rejects(async () => api.create({ space_id: spaceId, id: "line", provider_id: loginId, number: "+38733000000" }), TypeError);
  assert.equal(calls.length, 6);
});

test("a phone line an inbox or an access still names is refused with the holder the Server names", async (context) => {
  const refusal = errorResponse(409, "REFERENCE.STILL_REFERENCED", "Phone line is used by inbox", {
    validation_errors: [{ field: "holder_type", error: "inbox" }, { field: "holder_id", error: ids.form }],
  });
  const calls = recordFetch(context, () => refusal);
  await assert.rejects(admin().space.phoneNumber.delete({ space_id: spaceId, id: lineId, expected_updated_at: 3 }), (error) => {
    assert.equal(error.statusCode, 409);
    assert.equal(error.code, "REFERENCE.STILL_REFERENCED");
    assert.deepEqual(error.validationErrors, [{ field: "holder_type", error: "inbox" }, { field: "holder_id", error: ids.form }]);
    return true;
  });
  assert.equal(calls.length, 1);
});

test("a space connects its own Anthropic key, and a test space the simulated Anthropic with no key", async (context) => {
  const own = { id: loginId, space_id: spaceId, type: { type: "anthropic" }, status: "active", created_at: 1, updated_at: 2 };
  const simulated = { ...own, type: { type: "simulated_anthropic" } };
  const calls = recordFetch(context, (call) => call.path.endsWith("/simulated-anthropic") ? simulated : own);
  const api = admin().space.provider;
  assert.deepEqual(await api.connectAnthropic({ space_id: spaceId, id: loginId, api_key: "sk-ant-own" }), own);
  assert.deepEqual(await api.connectSimulatedAnthropic({ space_id: spaceId, id: loginId }), simulated);
  assert.deepEqual(await api.replaceAnthropicKey({ space_id: spaceId, id: loginId, expected_updated_at: 2, api_key: "sk-ant-next" }), own);
  const base = `/v1/spaces/${spaceId}/space-providers`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${base}/anthropic`, { id: loginId, api_key: "sk-ant-own" }],
    ["POST", `${base}/simulated-anthropic`, { id: loginId }],
    ["POST", `${base}/anthropic/${loginId}/replace-api-key`, { expected_updated_at: 2, api_key: "sk-ant-next" }],
  ]);
  await assert.rejects(async () => api.connectAnthropic({ space_id: spaceId, id: "own", api_key: "k" }), TypeError);
  await assert.rejects(async () => api.connectSimulatedAnthropic({ space_id: spaceId, id: "simulated" }), TypeError);
  assert.equal(calls.length, 3);
});

test("a space connects its own Infobip login and a test space its simulated Infobip twin, and SMS/phone lines sit on it", async (context) => {
  const own = {
    id: loginId,
    space_id: spaceId,
    type: {
      type: "infobip",
      base_url: "https://example.api.infobip.com",
      calls_configuration_id: "calls-cfg-1",
      sip_trunk_id: "sip-trunk-1",
      viber_sender: "Klinika",
    },
    status: "active",
    created_at: 1,
    updated_at: 2,
  };
  const simulated = {
    id: loginId,
    space_id: spaceId,
    type: {
      type: "simulated_infobip",
      base_url: "https://sim.infobip.local",
      calls_configuration_id: "sim-calls-cfg-1",
      sip_trunk_id: "sim-sip-trunk-1",
    },
    status: "active",
    created_at: 1,
    updated_at: 2,
  };
  const readyLine = {
    id: lineId,
    space_id: spaceId,
    provider_id: loginId,
    number: "+38733000000",
    setup: { type: "ready", provider: { type: "infobip", number_key: "KEY123", elevenlabs_phone_number_id: "el-pn-1" }, at: 5 },
    status: "active",
    created_at: 1,
    updated_at: 5,
  };
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith("/simulated-infobip")) return simulated;
    if (call.path.includes("/phone-numbers")) return readyLine;
    return own;
  });
  const api = admin().space.provider;
  assert.deepEqual(
    await api.connectInfobip({
      space_id: spaceId,
      id: loginId,
      base_url: "https://example.api.infobip.com",
      api_key: "ib-key",
      webhook_secret: "ib-secret",
      calls_configuration_id: "calls-cfg-1",
      sip_trunk_id: "sip-trunk-1",
      viber_sender: "Klinika",
    }),
    own,
  );
  assert.deepEqual(await api.connectSimulatedInfobip({ space_id: spaceId, id: loginId }), simulated);
  assert.deepEqual(await api.replaceInfobipKeys({ space_id: spaceId, id: loginId, expected_updated_at: 2, api_key: "ib-next" }), own);
  assert.deepEqual(
    await api.updateInfobipConfig({
      space_id: spaceId,
      id: loginId,
      expected_updated_at: 2,
      calls_configuration_id: "calls-cfg-2",
    }),
    own,
  );
  await api.connectSmsNumber({ space_id: spaceId, id: lineId, provider_id: loginId, number: "+38761000111" });
  assert.deepEqual(await admin().space.phoneNumber.get({ space_id: spaceId, id: lineId }), readyLine);
  const base = `/v1/spaces/${spaceId}/space-providers`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    [
      "POST",
      `${base}/infobip`,
      {
        id: loginId,
        base_url: "https://example.api.infobip.com",
        api_key: "ib-key",
        webhook_secret: "ib-secret",
        calls_configuration_id: "calls-cfg-1",
        sip_trunk_id: "sip-trunk-1",
        viber_sender: "Klinika",
      },
    ],
    ["POST", `${base}/simulated-infobip`, { id: loginId, viber_sender: null }],
    ["PUT", `${base}/${loginId}/infobip-keys`, { expected_updated_at: 2, api_key: "ib-next", webhook_secret: null }],
    [
      "PUT",
      `${base}/${loginId}/infobip-config`,
      {
        expected_updated_at: 2,
        base_url: null,
        calls_configuration_id: "calls-cfg-2",
        sip_trunk_id: null,
        viber_sender: null,
      },
    ],
    ["POST", `${base}/sms-number`, { id: lineId, provider_id: loginId, number: "+38761000111" }],
    ["GET", `/v1/spaces/${spaceId}/phone-numbers/${lineId}`, null],
  ]);
  await assert.rejects(
    async () =>
      api.connectInfobip({
        space_id: spaceId,
        id: "infobip",
        base_url: "https://example.api.infobip.com",
        api_key: "k",
        webhook_secret: "s",
        calls_configuration_id: "c",
        sip_trunk_id: "t",
      }),
    TypeError,
  );
  await assert.rejects(async () => api.connectSimulatedInfobip({ space_id: spaceId, id: "sim" }), TypeError);
  assert.equal(calls.length, 6);
});

test("a space connects its own DeepSeek key, and a test space the simulated DeepSeek with no key", async (context) => {
  const own = { id: loginId, space_id: spaceId, type: { type: "deepseek" }, status: "active", created_at: 1, updated_at: 2 };
  const simulated = { ...own, type: { type: "simulated_deepseek" } };
  const calls = recordFetch(context, (call) => call.path.endsWith("/simulated-deepseek") ? simulated : own);
  const api = admin().space.provider;
  assert.deepEqual(await api.connectDeepSeek({ space_id: spaceId, id: loginId, api_key: "sk-example-own" }), own);
  assert.deepEqual(await api.connectSimulatedDeepSeek({ space_id: spaceId, id: loginId }), simulated);
  assert.deepEqual(await api.replaceDeepSeekKey({ space_id: spaceId, id: loginId, expected_updated_at: 2, api_key: "sk-example-next" }), own);
  const base = `/v1/spaces/${spaceId}/space-providers`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${base}/deepseek`, { id: loginId, api_key: "sk-example-own" }],
    ["POST", `${base}/simulated-deepseek`, { id: loginId }],
    ["POST", `${base}/deepseek/${loginId}/replace-api-key`, { expected_updated_at: 2, api_key: "sk-example-next" }],
  ]);
  await assert.rejects(async () => api.connectDeepSeek({ space_id: spaceId, id: "own", api_key: "k" }), TypeError);
  await assert.rejects(async () => api.connectSimulatedDeepSeek({ space_id: spaceId, id: "simulated" }), TypeError);
  assert.equal(calls.length, 3);
});

test("a space connects its own Viber sender with its keys, and a test space the simulated Viber with no key", async (context) => {
  const own = { id: loginId, space_id: spaceId, type: { type: "viber", sender: "Klinika" }, status: "active", created_at: 1, updated_at: 2 };
  const simulated = { ...own, type: { type: "simulated_viber" } };
  const calls = recordFetch(context, (call) => call.path.endsWith("/simulated-viber") ? simulated : own);
  const api = admin().space.provider;
  assert.deepEqual(await api.connectViber({ space_id: spaceId, id: loginId, sender: "Klinika", api_key: "viber-key", webhook_secret: "viber-secret" }), own);
  assert.deepEqual(await api.connectSimulatedViber({ space_id: spaceId, id: loginId }), simulated);
  const base = `/v1/spaces/${spaceId}/space-providers`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${base}/viber`, { id: loginId, sender: "Klinika", api_key: "viber-key", webhook_secret: "viber-secret" }],
    ["POST", `${base}/simulated-viber`, { id: loginId }],
  ]);
  await assert.rejects(async () => api.connectViber({ space_id: spaceId, id: "own", sender: "Klinika", api_key: "k", webhook_secret: "s" }), TypeError);
  await assert.rejects(async () => api.connectSimulatedViber({ space_id: spaceId, id: "simulated" }), TypeError);
  assert.equal(calls.length, 2);
});

test("a test space's own Viber, a second active Viber login and a live space's simulated Viber are refused with the Server's codes", async (context) => {
  const refusals = [
    errorResponse(409, "SPACE_PROVIDER.TEST_SPACE_NEEDS_SIMULATED_VIBER", "A test space's Viber messages go only through SimulatedViber"),
    errorResponse(409, "SPACE_PROVIDER.PHONE_CHANNEL_TAKEN", "The space already holds an active login for this phone channel; disable it first"),
    errorResponse(409, "SPACE_PROVIDER.SIMULATED_PROVIDER_NEEDS_TEST_SPACE", "Only a test space connects SimulatedViber"),
  ];
  const calls = recordFetch(context, () => refusals.shift());
  const api = admin().space.provider;
  const own = { space_id: spaceId, id: loginId, sender: "Klinika", api_key: "viber-key", webhook_secret: "viber-secret" };
  await assert.rejects(api.connectViber(own), (error) => error.statusCode === 409 && error.code === "SPACE_PROVIDER.TEST_SPACE_NEEDS_SIMULATED_VIBER");
  await assert.rejects(api.connectViber(own), (error) => error.statusCode === 409 && error.code === "SPACE_PROVIDER.PHONE_CHANNEL_TAKEN");
  await assert.rejects(api.connectSimulatedViber({ space_id: spaceId, id: loginId }), (error) => error.statusCode === 409 && error.code === "SPACE_PROVIDER.SIMULATED_PROVIDER_NEEDS_TEST_SPACE");
  assert.equal(calls.length, 3);
});

test("replacing the Anthropic key on a login of another type is refused with the Server's code", async (context) => {
  const calls = recordFetch(context, () => errorResponse(409, "SPACE_PROVIDER.NOT_ANTHROPIC", "This login is not an Anthropic login"));
  await assert.rejects(admin().space.provider.replaceAnthropicKey({ space_id: spaceId, id: loginId, expected_updated_at: 4, api_key: "sk-ant-next" }), (error) => {
    assert.equal(error.statusCode, 409);
    assert.equal(error.code, "SPACE_PROVIDER.NOT_ANTHROPIC");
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
  assert.deepEqual(await client.space.transcription.create({ space_id: spaceId, language: "bs", keyterms: ["koljeno", "otok"], identity_ids: [ids.user], provider_id: ids.picked }), listen);
  assert.deepEqual(await client.space.writtenText.create({ space_id: spaceId, instruction: "Write the finding.", text: "Pacijent kaže da ga boli koljeno.", schema, identity_ids: [], provider_id: loginId }), written);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${spaceId}/transcriptions`, { language: "bs", keyterms: ["koljeno", "otok"], identity_ids: [ids.user], provider_id: ids.picked }],
    ["POST", `/v1/spaces/${spaceId}/written-texts`, { instruction: "Write the finding.", text: "Pacijent kaže da ga boli koljeno.", schema, identity_ids: [], provider_id: loginId }],
  ]);
});
