import { marketSeller } from "./helpers/arky-fixtures.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";
import { accessToken, authToken, errorResponse, ids, recordFetch, serverSession, signedInUser } from "./helpers/arky-fixtures.mjs";

const baseUrl = "https://space-admin-sign-in.test";
const spaceId = "8ccad9a6-502e-440b-8373-b0fbaf36154c";
const sessionId = "6f1d3b85-2c47-4e90-a8b3-5d7f9e1c3a62";
const otherSessionId = "9a2c4e61-8b3d-4f07-b5e9-1c6d8f0a2b74";
const channel = { type: "email", email: "owner@example.test", language: "bs" };

test("a sign-in code is asked for at the space's auth route under the app's sign-in session id", async (context) => {
  const calls = recordFetch(context, (call) => ({ session_id: call.body.session_id, code_expires_at: 900 }));
  const auth = createArky({ apiUrl: baseUrl }).auth;
  assert.deepEqual(
    await auth.requestCode({ space_id: spaceId, session_id: sessionId, channel, sms_only: false }),
    { session_id: sessionId, code_expires_at: 900 },
  );
  await auth.requestCode({ space_id: ids.network, session_id: otherSessionId, channel, sms_only: false });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${spaceId}/auth/code`, { session_id: sessionId, channel, sms_only: false }],
    ["POST", `/v1/spaces/${ids.network}/auth/code`, { session_id: otherSessionId, channel, sms_only: false }],
  ]);
  await assert.rejects(
    async () => auth.requestCode({ space_id: "space", session_id: sessionId, channel, sms_only: false }),
    { name: "TypeError", message: "A Space target must be an explicit canonical UUID-v4" },
  );
  assert.equal(calls.length, 2);
});

test("staff code retries bind the access grant at the sign-in space", async (context) => {
  const calls = recordFetch(context, (call) => ({ session_id: call.body.session_id, code_expires_at: 900 }));
  const auth = createArky({ apiUrl: baseUrl }).auth;
  const invitation = { grant_id: ids.accessGrant };
  const request = { space_id: ids.network, session_id: sessionId, channel, sms_only: false, invitation };
  await auth.requestCode(request);
  await auth.requestCode(request);
  await auth.requestCode({ space_id: ids.network, session_id: otherSessionId, channel, sms_only: false });
  assert.deepEqual(calls.map(({ path, body }) => [path, body]), [
    [`/v1/spaces/${ids.network}/auth/code`, { session_id: sessionId, channel, sms_only: false, invitation }],
    [`/v1/spaces/${ids.network}/auth/code`, { session_id: sessionId, channel, sms_only: false, invitation }],
    [`/v1/spaces/${ids.network}/auth/code`, { session_id: otherSessionId, channel, sms_only: false }],
  ]);
  for (const invalid of [{ grant_id: "bad" }, {}, { id: ids.accessGrant }]) {
    await assert.rejects(auth.requestCode({ ...request, invitation: invalid }), TypeError);
  }
  assert.equal(calls.length, 3);
});

test("a code request without the app's canonical sign-in session id is refused before any request", async (context) => {
  const calls = recordFetch(context, (call) => ({ session_id: call.body.session_id, code_expires_at: 900 }));
  const auth = createArky({ apiUrl: baseUrl }).auth;
  for (const session_id of [undefined, "pending", sessionId.toUpperCase(), "00000000-0000-1000-8000-000000000000"]) {
    await assert.rejects(async () => auth.requestCode({ space_id: spaceId, session_id, channel, sms_only: false }), {
      name: "TypeError",
      message: "The sign-in session id must be a canonical UUID v4 picked by the app",
    });
  }
  assert.equal(calls.length, 0);
});

test("a verified code that needs the PIN keeps nobody signed in until the PIN signs the session in", async (context) => {
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith("/auth/code")) return { session_id: call.body.session_id, code_expires_at: 900 };
    if (call.path.endsWith("/auth/verify")) {
      return { type: "pin_needed", session_id: call.body.session_id, pin: { type: "enter" }, expires_at: 1_900_000_000_000 };
    }
    if (call.path.endsWith("/auth/pin")) return authToken(ids.member, call.body.session_id);
    return errorResponse(404, "GENERAL.NOT_FOUND", "Not found");
  });
  const admin = createArky({ apiUrl: baseUrl });
  await admin.auth.requestCode({ space_id: spaceId, session_id: sessionId, channel, sms_only: false });
  const step = await admin.auth.verify({ space_id: spaceId, session_id: sessionId, code: "123456" });
  assert.equal(step.type, "pin_needed");
  assert.equal(admin.session, null);
  const token = await admin.auth.enterPin({ space_id: spaceId, session_id: sessionId, pin: "4821" });
  assert.equal(token.id, sessionId);
  assert.deepEqual(admin.session, { type: "signed_in", id: sessionId, identity_id: ids.member, identity: null, signed_in_with: { type: "email", email: channel.email } });
  assert.deepEqual(calls.slice(1).map(({ path, body }) => [path, body]), [
    [`/v1/spaces/${spaceId}/auth/verify`, { session_id: sessionId, code: "123456" }],
    [`/v1/spaces/${spaceId}/auth/pin`, { session_id: sessionId, pin: "4821" }],
    ["/v1/identities/me", null],
  ]);
});

test("a person without a PIN chooses one at the same PIN route, whose answer is the signed-in token", async (context) => {
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith("/auth/verify")) {
      return { type: "pin_needed", session_id: call.body.session_id, pin: { type: "choose" }, expires_at: 1_900_000_000_000 };
    }
    if (call.path.endsWith("/auth/pin")) return authToken(ids.member, call.body.session_id);
    return errorResponse(404, "GENERAL.NOT_FOUND", "Not found");
  });
  const admin = createArky({ apiUrl: baseUrl });
  const step = await admin.auth.verify({ space_id: spaceId, session_id: sessionId, code: "123456" });
  assert.deepEqual(step.pin, { type: "choose" });
  assert.equal(admin.session, null);
  assert.deepEqual(await admin.auth.enterPin({ space_id: spaceId, session_id: sessionId, pin: "4821" }), authToken(ids.member, sessionId));
  assert.equal(admin.session.id, sessionId);
  assert.deepEqual(calls.map(({ path, body }) => [path, body]), [
    [`/v1/spaces/${spaceId}/auth/verify`, { session_id: sessionId, code: "123456" }],
    [`/v1/spaces/${spaceId}/auth/pin`, { session_id: sessionId, pin: "4821" }],
    ["/v1/identities/me", null],
  ]);
});

test("a PIN answer that names another session is refused and signs nobody in", async (context) => {
  recordFetch(context, (call) => {
    if (call.path.endsWith("/auth/verify")) {
      return { type: "pin_needed", session_id: call.body.session_id, pin: { type: "enter" }, expires_at: 1_900_000_000_000 };
    }
    return authToken(ids.member, otherSessionId);
  });
  const admin = createArky({ apiUrl: baseUrl });
  await admin.auth.verify({ space_id: spaceId, session_id: sessionId, code: "123456" });
  await assert.rejects(admin.auth.enterPin({ space_id: spaceId, session_id: sessionId, pin: "4821" }), (error) => error.code === "answer_mismatch");
  assert.equal(admin.session, null);
});

test("opening one's own store sends the sign-in at the Network space, names the caller as owner and answers the store", async (context) => {
  const space = { id: spaceId, key: "northwind", type: { type: "standard", network_space_id: ids.network, identity_id: ids.member, status: { type: "active" }, domains: [] }, created_at: 1, updated_at: 1 };
  const calls = recordFetch(context, (call) => call.path.endsWith("/auth/verify") ? { type: "signed_in", token: authToken(ids.member, call.body.session_id) } : call.path === "/v1/identities/me" ? signedInUser(ids.member) : space);
  const admin = createArky({ apiUrl: baseUrl });
  await admin.auth.verify({ space_id: ids.network, session_id: sessionId, code: "123456" });
  const params = {
    id: spaceId,
    type: { type: "standard", network_space_id: ids.network, owner: { type: "caller" }, network_access_ids: [] },
    key: "northwind",
    market: { id: ids.market, key: "ba", currency: "bam", tax_mode: "inclusive", seller: marketSeller() },
    sales_channel: { id: ids.channel, key: "web" },
  };
  assert.deepEqual(await admin.space.create(params), space);
  assert.deepEqual(calls.filter((call) => call.path !== "/v1/identities/me").map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${ids.network}/auth/verify`, { session_id: sessionId, code: "123456" }],
    ["POST", "/v1/spaces", params],
  ]);
  assert.equal(calls.find((call) => call.path === "/v1/spaces").headers.get("authorization"), `Bearer ${accessToken}`);
  assert.equal(admin.session.id, sessionId);
  await assert.rejects(async () => admin.space.create({ ...params, id: "northwind" }), TypeError);
  assert.equal(calls.filter((call) => call.path !== "/v1/identities/me").length, 2);
  assert.equal("open" in admin.space, false);
});

test("a refused code request keeps the Server's code", async (context) => {
  for (const code of ["SIGN_IN.UNAVAILABLE", "SIGN_IN.CODE_RECENT", "SIGN_IN.NOT_ALLOWED", "IDENTITY_CHANNEL.LIMIT"]) {
    recordFetch(context, () => errorResponse(409, code, "Refused"));
    await assert.rejects(
      createArky({ apiUrl: baseUrl }).auth.requestCode({ space_id: spaceId, session_id: sessionId, channel, sms_only: false }),
      (error) => error.code === code && error.statusCode === 409,
    );
    context.mock.restoreAll();
  }
});

test("a wrong code keeps the Server's refusal and signs nobody in", async (context) => {
  recordFetch(context, () => errorResponse(409, "SIGN_IN.CODE_INVALID", "The code is wrong"));
  const admin = createArky({ apiUrl: baseUrl });
  await assert.rejects(
    admin.auth.verify({ space_id: spaceId, session_id: sessionId, code: "000000" }),
    (error) => error.code === "SIGN_IN.CODE_INVALID" && error.statusCode === 409,
  );
  assert.equal(admin.session, null);
});

test("the signed-in session reads itself, takes its PIN, changes it and proves channels at the shared auth routes", async (context) => {
  const session = serverSession(ids.member, sessionId, { type: "email", email: channel.email });
  const me = signedInUser(ids.member);
  const codeSent = { channel: { type: "email", email: "new@example.test" }, code_expires_at: 900 };
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith("/auth/verify")) return { type: "signed_in", token: authToken(ids.member, call.body.session_id) };
    if (call.path === "/v1/auth/channels/code") return codeSent;
    if (call.path === "/v1/identities/me") return me;
    return session;
  });
  const admin = createArky({ apiUrl: baseUrl });
  await admin.auth.verify({ space_id: spaceId, session_id: sessionId, code: "123456" });
  const auth = admin.auth;
  assert.deepEqual(await auth.getSession(), session);
  assert.deepEqual(await auth.confirmPin({ pin: "4821" }), session);
  assert.deepEqual(await auth.changePin({ pin: "4821", new_pin: "9034" }), session);
  assert.deepEqual(await auth.channel.requestCode({ channel: { type: "email", email: "new@example.test", language: "en" } }), codeSent);
  assert.deepEqual(await auth.channel.verify({ channel: { type: "email", email: "new@example.test" }, code: "654321" }), me);
  assert.deepEqual(await auth.channel.remove({ channel: { type: "email", email: "old@example.test" } }), me);
  const sessionCalls = calls.slice(2);
  assert.deepEqual(sessionCalls.map(({ method, path, body }) => [method, path, body]), [
    ["GET", "/v1/auth/session", null],
    ["POST", "/v1/auth/pin/confirm", { pin: "4821" }],
    ["POST", "/v1/auth/pin/change", { pin: "4821", new_pin: "9034" }],
    ["POST", "/v1/auth/channels/code", { channel: { type: "email", email: "new@example.test", language: "en" } }],
    ["POST", "/v1/auth/channels/verify", { channel: { type: "email", email: "new@example.test" }, code: "654321" }],
    ["GET", "/v1/identities/me", null],
    ["POST", "/v1/auth/channels/remove", { channel: { type: "email", email: "old@example.test" } }],
    ["GET", "/v1/identities/me", null],
  ]);
  assert.ok(sessionCalls.every((call) => call.headers.get("authorization") === `Bearer ${accessToken}`));
});
