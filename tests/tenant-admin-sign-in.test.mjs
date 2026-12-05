import assert from "node:assert/strict";
import test from "node:test";
import { createAdmin } from "../dist/admin.js";
import { accessToken, authToken, errorResponse, ids, recordFetch, serverSession } from "./helpers/arky-fixtures.mjs";

const baseUrl = "https://tenant-admin-sign-in.test";
const tenantId = "8ccad9a6-502e-440b-8373-b0fbaf36154c";
const sessionId = "6f1d3b85-2c47-4e90-a8b3-5d7f9e1c3a62";
const otherSessionId = "9a2c4e61-8b3d-4f07-b5e9-1c6d8f0a2b74";
const channel = { type: "email", email: "owner@example.test", language: "bs" };

test("a sign-in code is asked for at the scope's own auth route under the app's sign-in session id", async (context) => {
  const calls = recordFetch(context, (call) => ({ session_id: call.body.session_id, code_expires_at: 900 }));
  const auth = createAdmin({ apiUrl: baseUrl }).auth;
  assert.deepEqual(
    await auth.requestCode({ scope: { type: "tenant", tenant_id: tenantId }, session_id: sessionId, channel }),
    { session_id: sessionId, code_expires_at: 900 },
  );
  await auth.requestCode({ scope: { type: "network", network_id: ids.network }, session_id: otherSessionId, channel });
  await auth.requestCode({ scope: { type: "platform" }, session_id: otherSessionId, channel });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/tenants/${tenantId}/auth/code`, { session_id: sessionId, channel }],
    ["POST", `/v1/networks/${ids.network}/auth/code`, { session_id: otherSessionId, channel }],
    ["POST", "/v1/platform/auth/code", { session_id: otherSessionId, channel }],
  ]);
  await assert.rejects(
    async () => auth.requestCode({ scope: { type: "tenant", tenant_id: "tenant" }, session_id: sessionId, channel }),
    { name: "TypeError", message: "A Tenant target must be an explicit canonical UUID-v4" },
  );
  assert.equal(calls.length, 3);
});

test("a code request without the app's canonical sign-in session id is refused before any request", async (context) => {
  const calls = recordFetch(context, (call) => ({ session_id: call.body.session_id, code_expires_at: 900 }));
  const auth = createAdmin({ apiUrl: baseUrl }).auth;
  for (const session_id of [undefined, "pending", sessionId.toUpperCase(), "00000000-0000-1000-8000-000000000000"]) {
    await assert.rejects(async () => auth.requestCode({ scope: { type: "platform" }, session_id, channel }), {
      name: "TypeError",
      message: "The sign-in session id must be a canonical UUID v4 picked by the app",
    });
  }
  assert.equal(calls.length, 0);
});

test("a verified code that needs the PIN keeps nobody signed in until the PIN signs the session in", async (context) => {
  const scope = { type: "tenant", tenant_id: tenantId };
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith("/auth/code")) return { session_id: call.body.session_id, code_expires_at: 900 };
    if (call.path.endsWith("/auth/verify")) {
      return { type: "pin_needed", session_id: call.body.session_id, pin: { type: "enter" }, expires_at: 1_900_000_000_000 };
    }
    if (call.path.endsWith("/auth/pin")) return authToken(ids.member, call.body.session_id);
    return errorResponse(404, "GENERAL.NOT_FOUND", "Not found");
  });
  const admin = createAdmin({ apiUrl: baseUrl });
  await admin.auth.requestCode({ scope, session_id: sessionId, channel });
  const step = await admin.auth.verify({ scope, session_id: sessionId, code: "123456" });
  assert.equal(step.type, "pin_needed");
  assert.equal(admin.session, null);
  const token = await admin.auth.enterPin({ scope, session_id: sessionId, pin: "4821" });
  assert.equal(token.id, sessionId);
  assert.deepEqual(admin.session, { id: sessionId, signed_in_with: { type: "email", email: channel.email } });
  assert.deepEqual(calls.slice(1).map(({ path, body }) => [path, body]), [
    [`/v1/tenants/${tenantId}/auth/verify`, { session_id: sessionId, code: "123456" }],
    [`/v1/tenants/${tenantId}/auth/pin`, { session_id: sessionId, pin: "4821" }],
  ]);
});

test("a person without a PIN chooses one at the same PIN route, whose answer is the signed-in token", async (context) => {
  const scope = { type: "platform" };
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith("/auth/verify")) {
      return { type: "pin_needed", session_id: call.body.session_id, pin: { type: "choose" }, expires_at: 1_900_000_000_000 };
    }
    if (call.path.endsWith("/auth/pin")) return authToken(ids.member, call.body.session_id);
    return errorResponse(404, "GENERAL.NOT_FOUND", "Not found");
  });
  const admin = createAdmin({ apiUrl: baseUrl });
  const step = await admin.auth.verify({ scope, session_id: sessionId, code: "123456" });
  assert.deepEqual(step.pin, { type: "choose" });
  assert.equal(admin.session, null);
  assert.deepEqual(await admin.auth.enterPin({ scope, session_id: sessionId, pin: "4821" }), authToken(ids.member, sessionId));
  assert.equal(admin.session.id, sessionId);
  assert.deepEqual(calls.map(({ path, body }) => [path, body]), [
    ["/v1/platform/auth/verify", { session_id: sessionId, code: "123456" }],
    ["/v1/platform/auth/pin", { session_id: sessionId, pin: "4821" }],
  ]);
});

test("a PIN answer that names another session is refused and signs nobody in", async (context) => {
  const scope = { type: "platform" };
  recordFetch(context, (call) => {
    if (call.path.endsWith("/auth/verify")) {
      return { type: "pin_needed", session_id: call.body.session_id, pin: { type: "enter" }, expires_at: 1_900_000_000_000 };
    }
    return authToken(ids.member, otherSessionId);
  });
  const admin = createAdmin({ apiUrl: baseUrl });
  await admin.auth.verify({ scope, session_id: sessionId, code: "123456" });
  await assert.rejects(admin.auth.enterPin({ scope, session_id: sessionId, pin: "4821" }), (error) => error.code === "answer_mismatch");
  assert.equal(admin.session, null);
});

test("opening one's own store with a network code sends no credential, answers the store and its session, and signs the client in", async (context) => {
  const openedSessionId = "2b4d6f81-3c5e-4a79-9b1d-7e3f5a9c1d82";
  const tenant = { id: tenantId, key: "northwind" };
  const calls = recordFetch(context, () => ({ tenant, session: authToken(ids.member, openedSessionId) }));
  const admin = createAdmin({ apiUrl: baseUrl });
  const params = {
    id: tenantId,
    type: { type: "live", network_id: ids.network, plan: { type: "free", plan_id: ids.plan }, owner: { type: "code", session_id: sessionId, code: "123456" } },
    key: "northwind",
    timezone: "Europe/Sarajevo",
    languages: ["bs"],
    location_id: ids.line,
    location_address: { country: "BA" },
    market: { id: ids.market, key: "ba", currency: "bam", tax_mode: "inclusive" },
    sales_channel: { id: ids.channel, key: "web" },
  };
  const opened = await admin.tenant.open(params);
  assert.deepEqual(opened.tenant, tenant);
  assert.equal(opened.session.id, openedSessionId);
  assert.deepEqual(admin.session, { id: openedSessionId, signed_in_with: undefined });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [["POST", "/v1/tenants", params]]);
  assert.equal(calls[0].headers.get("authorization"), null);
  await assert.rejects(async () => admin.tenant.open({ ...params, id: "northwind" }), TypeError);
  await assert.rejects(async () => admin.tenant.open({ ...params, type: { ...params.type, owner: { type: "code", session_id: "pending", code: "123456" } } }), TypeError);
  assert.equal(calls.length, 1);
});

test("a refused code request keeps the Server's code", async (context) => {
  for (const code of ["SIGN_IN.UNAVAILABLE", "SIGN_IN.CODE_RECENT", "SIGN_IN.NOT_ALLOWED", "IDENTITY_CHANNEL.LIMIT"]) {
    recordFetch(context, () => errorResponse(409, code, "Refused"));
    await assert.rejects(
      createAdmin({ apiUrl: baseUrl }).auth.requestCode({ scope: { type: "platform" }, session_id: sessionId, channel }),
      (error) => error.code === code && error.statusCode === 409,
    );
    context.mock.restoreAll();
  }
});

test("a wrong code keeps the Server's refusal and signs nobody in", async (context) => {
  recordFetch(context, () => errorResponse(409, "SIGN_IN.CODE_INVALID", "The code is wrong"));
  const admin = createAdmin({ apiUrl: baseUrl });
  await assert.rejects(
    admin.auth.verify({ scope: { type: "platform" }, session_id: sessionId, code: "000000" }),
    (error) => error.code === "SIGN_IN.CODE_INVALID" && error.statusCode === 409,
  );
  assert.equal(admin.session, null);
});

test("a network that needs proof of an email before opening a clinic sends the proof code under the app's session id", async (context) => {
  const calls = recordFetch(context, (call) => ({ session_id: call.body.session_id, code_expires_at: 900 }));
  const auth = createAdmin({ apiUrl: baseUrl }).auth;
  assert.deepEqual(await auth.requestEmailProof({ network_id: ids.network, session_id: sessionId, channel }), {
    session_id: sessionId,
    code_expires_at: 900,
  });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/networks/${ids.network}/auth/email-proof`, { session_id: sessionId, channel }],
  ]);
  assert.equal(calls[0].headers.get("authorization"), null);
});

test("the signed-in session reads itself, takes its PIN, changes it and proves channels at the shared auth routes", async (context) => {
  const scope = { type: "tenant", tenant_id: tenantId };
  const session = { ...serverSession(ids.member, sessionId, { type: "email", email: channel.email }), scope };
  const codeSent = { channel: { type: "email", email: "new@example.test" }, code_expires_at: 900 };
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith("/auth/verify")) return { type: "signed_in", token: authToken(ids.member, call.body.session_id) };
    if (call.path === "/v1/auth/channels/code") return codeSent;
    return session;
  });
  const admin = createAdmin({ apiUrl: baseUrl });
  await admin.auth.verify({ scope, session_id: sessionId, code: "123456" });
  const auth = admin.auth;
  assert.deepEqual(await auth.getSession(), session);
  assert.deepEqual(await auth.enterSessionPin({ pin: "4821" }), session);
  assert.deepEqual(await auth.changePin({ pin: "4821", new_pin: "9034" }), session);
  assert.deepEqual(await auth.channel.requestCode({ channel: { type: "email", email: "new@example.test", language: "en" } }), codeSent);
  assert.deepEqual(await auth.channel.verify({ channel: { type: "email", email: "new@example.test" }, code: "654321" }), session);
  assert.deepEqual(await auth.channel.remove({ channel: { type: "email", email: "old@example.test" } }), session);
  const sessionCalls = calls.slice(1);
  assert.deepEqual(sessionCalls.map(({ method, path, body }) => [method, path, body]), [
    ["GET", "/v1/auth/session", null],
    ["POST", "/v1/auth/pin", { pin: "4821" }],
    ["POST", "/v1/auth/pin/change", { pin: "4821", new_pin: "9034" }],
    ["POST", "/v1/auth/channels/code", { channel: { type: "email", email: "new@example.test", language: "en" } }],
    ["POST", "/v1/auth/channels/verify", { channel: { type: "email", email: "new@example.test" }, code: "654321" }],
    ["POST", "/v1/auth/channels/remove", { channel: { type: "email", email: "old@example.test" } }],
  ]);
  assert.ok(sessionCalls.every((call) => call.headers.get("authorization") === `Bearer ${accessToken}`));
});
