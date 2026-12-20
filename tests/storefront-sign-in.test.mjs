import assert from "node:assert/strict";
import test from "node:test";
import { createArky, initialize } from "../dist/index.js";
import {
  accessToken,
  authToken,
  errorResponse,
  idFactories,
  ids,
  recordFetch,
  SessionStorage,
  signedInEmail,
  signedInUser,
  storefrontIdentity,
  visitorSession,
  visitorToken,
} from "./helpers/arky-fixtures.mjs";

const apiUrl = "https://storefront-sign-in.test";
const authBase = `/v1/tenants/${ids.tenant}/auth`;
const mePath = "/v1/identities/me";
const channel = { type: "email", email: signedInEmail, language: "en" };

function clientFor(storage = new SessionStorage()) {
  return createArky({ apiUrl, sessionStorage: storage, ...idFactories });
}

test("a visitor's anonymous session is opened once, for the action that needs it, and kept for later calls", async (context) => {
  const calls = recordFetch(context, (call) =>
    call.path === `${authBase}/anonymous` ? visitorSession(ids.user, ids.session) : errorResponse(404, "GENERAL.NOT_FOUND", "Not found"),
  );
  const client = clientFor();
  assert.equal(client.hasSession, false);
  await client.auth.ensureSession(ids.tenant, { type: "submit_form" });
  await client.auth.ensureSession(ids.tenant, { type: "checkout" });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${authBase}/anonymous`, { action: { type: "submit_form" } }],
  ]);
  assert.deepEqual(client.session, { type: "anonymous", id: ids.session, identity_id: ids.user, identity: null });
  assert.equal(client.auth.visitorToken, visitorToken);
  assert.equal(client.isAuthenticated, false);
});

test("only a bound anonymous visitor accompanies a storefront sign-in code request", async (context) => {
  const calls = recordFetch(context, (call) => {
    if (call.path === `${authBase}/anonymous`) return visitorSession(ids.user, ids.session);
    if (call.path.endsWith("/code")) return { session_id: call.body.session_id, code_expires_at: 900 };
    if (call.path === `${authBase}/verify`) return { type: "signed_in", token: authToken(ids.user, call.body.session_id) };
    if (call.path === mePath) return signedInUser(ids.user);
    return errorResponse(404, "GENERAL.NOT_FOUND", "Not found");
  });
  const client = clientFor();
  await client.auth.ensureSession(ids.tenant, { type: "checkout" });
  await client.auth.requestCode({ space_id: ids.network, session_id: ids.session, channel });
  assert.equal(calls.at(-1).headers.get("authorization"), null);
  await client.auth.requestCode({ space_id: ids.tenant, channel });
  assert.equal(calls.at(-1).headers.get("authorization"), `Bearer ${visitorToken}`);
  await client.auth.verify({ space_id: ids.tenant, code: "123456" });
  assert.equal(client.session.identity_id, ids.user);
  await client.auth.requestCode({ space_id: ids.tenant, channel });
  assert.equal(calls.at(-1).headers.get("authorization"), null);
});

test("a sign-in sends the code under the session id the app picks, then the PIN, and keeps the signed-in session and its identity", async (context) => {
  const calls = recordFetch(context, (call) => {
    if (call.path === `${authBase}/code`) return { session_id: call.body.session_id, code_expires_at: 900 };
    if (call.path === `${authBase}/verify`) {
      return { type: "pin_needed", session_id: call.body.session_id, pin: { type: "choose" }, expires_at: 1_900_000_000_000 };
    }
    if (call.path === `${authBase}/pin`) return authToken(ids.user, call.body.session_id);
    if (call.path === mePath) return signedInUser(ids.user);
    return errorResponse(404, "GENERAL.NOT_FOUND", "Not found");
  });
  const client = clientFor();
  assert.deepEqual(await client.auth.requestCode({ space_id: ids.tenant, channel }), { session_id: ids.otherSession, code_expires_at: 900 });
  const step = await client.auth.verify({ space_id: ids.tenant, code: "123456" });
  assert.deepEqual(step.pin, { type: "choose" });
  assert.equal(client.isAuthenticated, false);
  const token = await client.auth.enterPin({ space_id: ids.tenant, pin: "4821" });
  assert.equal(token.id, ids.otherSession);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${authBase}/code`, { session_id: ids.otherSession, channel }],
    ["POST", `${authBase}/verify`, { session_id: ids.otherSession, code: "123456" }],
    ["POST", `${authBase}/pin`, { session_id: ids.otherSession, pin: "4821" }],
    ["GET", mePath, null],
  ]);
  assert.equal(calls.at(-1).headers.get("authorization"), `Bearer ${accessToken}`);
  assert.equal(client.isAuthenticated, true);
  assert.deepEqual(client.session.signed_in_with, { type: "email", email: signedInEmail });
  assert.equal(client.session.identity.id, ids.user);
});

test("asking again for the same phone resends under the pending sign-in id, and a code asked by SMS only goes under a fresh id with sms_only", async (context) => {
  const phone = { type: "phone", number: "+38761222333", language: "bs" };
  const calls = recordFetch(context, (call) =>
    call.path === `${authBase}/code` ? { session_id: call.body.session_id, code_expires_at: 900 } : errorResponse(404, "GENERAL.NOT_FOUND", "Not found"),
  );
  const sessionIds = [ids.otherSession, ids.session];
  const client = createArky({ apiUrl, sessionStorage: new SessionStorage(), ...idFactories, createSessionId: () => sessionIds.shift() });
  await client.auth.requestCode({ space_id: ids.tenant, channel: phone });
  await client.auth.requestCode({ space_id: ids.tenant, channel: phone });
  assert.deepEqual(await client.auth.requestCode({ space_id: ids.tenant, channel: phone, sms_only: true }), { session_id: ids.session, code_expires_at: 900 });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${authBase}/code`, { session_id: ids.otherSession, channel: phone }],
    ["POST", `${authBase}/code`, { session_id: ids.otherSession, channel: phone }],
    ["POST", `${authBase}/code`, { session_id: ids.session, channel: phone, sms_only: true }],
  ]);
});

test("a code that signs in without a PIN keeps the session at once", async (context) => {
  recordFetch(context, (call) => {
    if (call.path === `${authBase}/code`) return { session_id: call.body.session_id, code_expires_at: 900 };
    if (call.path === `${authBase}/verify`) return { type: "signed_in", token: authToken(ids.user, call.body.session_id) };
    if (call.path === mePath) return signedInUser(ids.user);
    return errorResponse(404, "GENERAL.NOT_FOUND", "Not found");
  });
  const client = clientFor();
  await client.auth.requestCode({ space_id: ids.tenant, channel });
  const step = await client.auth.verify({ space_id: ids.tenant, code: "123456" });
  assert.equal(step.type, "signed_in");
  assert.equal(client.session.type, "signed_in");
  assert.equal(client.session.id, ids.otherSession);
});

test("a PIN answer that names another session is refused and signs nobody in", async (context) => {
  recordFetch(context, (call) => {
    if (call.path === `${authBase}/code`) return { session_id: call.body.session_id, code_expires_at: 900 };
    if (call.path === `${authBase}/verify`) {
      return { type: "pin_needed", session_id: call.body.session_id, pin: { type: "enter" }, expires_at: 1_900_000_000_000 };
    }
    return authToken(ids.user, ids.session);
  });
  const client = clientFor();
  await client.auth.requestCode({ space_id: ids.tenant, channel });
  await client.auth.verify({ space_id: ids.tenant, code: "123456" });
  await assert.rejects(client.auth.enterPin({ space_id: ids.tenant, pin: "4821" }), (error) => error.code === "answer_mismatch");
  assert.equal(client.isAuthenticated, false);
});

test("a storefront follows the current visitor token through session creation and logout", async (context) => {
  recordFetch(context, (call) => {
    if (call.path === authBase + "/anonymous") return visitorSession(ids.user, ids.session);
    if (call.path === "/v1/auth/logout") return true;
    return errorResponse(404, "GENERAL.NOT_FOUND", "Not found");
  });
  const store = initialize(storefrontIdentity, { apiUrl, sessionStorage: new SessionStorage(), ...idFactories });
  assert.equal(store.auth.visitorToken, null);
  await store.auth.ensureSession();
  assert.equal(store.auth.visitorToken, visitorToken);
  assert.deepEqual(await store.auth.logout(), { type: "revoked", session_id: ids.session });
  assert.equal(store.auth.visitorToken, null);
});
