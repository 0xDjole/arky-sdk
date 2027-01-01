import assert from "node:assert/strict";
import test from "node:test";

import { createArky, initialize } from "../dist/index.js";
import {
  accessToken,
  apiUrl,
  authToken,
  errorResponse,
  idFactories,
  ids,
  storefrontIdentity,
  recordFetch,
  refreshToken,
  SessionStorage,
  signedInStorage,
  signedInUser,
  visitorStorage,
  visitorToken,
} from "./helpers/arky-fixtures.mjs";

const firstSignInId = "0c4b8e21-7d36-4a95-b1f8-5e2a9c7d3b60";
const secondSignInId = "5d1f9a73-2e48-4c06-8b3d-7a6c0e9f1b24";
const rotatedAccess = `arky_access_${"n".repeat(43)}`;
const authBase = `/v1/spaces/${ids.space}/auth`;
const mePath = "/v1/identities/me";
const channel = { type: "email", email: "user@example.test", language: "en" };

test("default Web Crypto factories generate canonical ids while un-polyfilled runtimes refuse when needed", async (context) => {
  const calls = recordFetch(context, (call) => ({ session_id: call.body.session_id, code_expires_at: 900 }));
  const client = createArky({ apiUrl, sessionStorage: new SessionStorage() });
  const store = initialize(storefrontIdentity, { apiUrl, sessionStorage: new SessionStorage() });
  assert.equal(client.session, null);
  assert.equal(store.session.get(), null);
  const first = await client.auth.requestCode({ space_id: ids.space, channel, sms_only: false });
  const second = await store.auth.requestCode({ channel, sms_only: false });
  assert.match(first.session_id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.match(second.session_id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.equal(calls.length, 2);
  await assert.rejects(createArky({ ...idFactories, createSessionId: () => "bad" }).auth.requestCode({ space_id: ids.space, channel, sms_only: false }), {
    name: "TypeError",
  });
  const previousCrypto = Object.getOwnPropertyDescriptor(globalThis, "crypto");
  Object.defineProperty(globalThis, "crypto", { value: undefined, configurable: true, writable: true });
  try {
    await assert.rejects(
      createArky({ apiUrl, sessionStorage: new SessionStorage() }).auth.requestCode({ space_id: ids.space, channel, sms_only: false }),
      TypeError,
    );
    await assert.rejects(
      initialize(storefrontIdentity, { apiUrl, sessionStorage: new SessionStorage() }).auth.requestCode({ channel, sms_only: false }),
      TypeError,
    );
  } finally {
    if (previousCrypto) Object.defineProperty(globalThis, "crypto", previousCrypto);
  }
});

test("a code request picks its sign-in session id from createSessionId, a wrong code is retried under that same id, and a code asked again after a refused one starts a new id", async (context) => {
  const picked = [firstSignInId, secondSignInId];
  let verifications = 0;
  const calls = recordFetch(context, (call) => {
    if (call.path === `${authBase}/code`) return { session_id: call.body.session_id, code_expires_at: 900 };
    if (call.path === `${authBase}/verify`) {
      verifications += 1;
      if (verifications === 1) throw new TypeError("Lost response");
      if (verifications <= 3) return errorResponse(409, "SIGN_IN.CODE_INVALID", "Invalid or expired code");
      return { type: "signed_in", token: authToken(ids.user, call.body.session_id) };
    }
    if (call.path === mePath) return signedInUser(ids.user);
    throw new Error(`Unexpected request: ${call.path}`);
  });
  const client = createArky({
    apiUrl,
    sessionStorage: visitorStorage(),
    ...idFactories,
    createSessionId: () => picked.shift(),
  });

  await client.auth.requestCode({ space_id: ids.space, channel, sms_only: false });
  await assert.rejects(client.auth.verify({ space_id: ids.space, code: "111111" }), /Lost response/);
  await assert.rejects(client.auth.verify({ space_id: ids.space, code: "111111" }), (error) => error.code === "SIGN_IN.CODE_INVALID");
  await assert.rejects(client.auth.verify({ space_id: ids.space, code: "111112" }), (error) => error.code === "SIGN_IN.CODE_INVALID");
  await client.auth.requestCode({ space_id: ids.space, channel, sms_only: false });
  const verified = await client.auth.verify({ space_id: ids.space, code: "222222" });
  assert.equal(verified.type, "signed_in");
  assert.equal(picked.length, 0);
  assert.deepEqual(
    calls.filter((call) => call.path === `${authBase}/code`).map((call) => call.body.session_id),
    [firstSignInId, secondSignInId],
  );
  assert.deepEqual(
    calls.filter((call) => call.path === `${authBase}/verify`).map((call) => [call.headers.get("authorization"), call.body]),
    [
      [`Bearer ${visitorToken}`, { session_id: firstSignInId, code: "111111" }],
      [`Bearer ${visitorToken}`, { session_id: firstSignInId, code: "111111" }],
      [`Bearer ${visitorToken}`, { session_id: firstSignInId, code: "111112" }],
      [`Bearer ${visitorToken}`, { session_id: secondSignInId, code: "222222" }],
    ],
  );
  assert.equal(client.session.id, secondSignInId);
  assert.equal(client.isAuthenticated, true);
});

test("too many wrong codes end the sign-in, so checking another code needs a new code first", async (context) => {
  const calls = recordFetch(context, (call) => {
    if (call.path === `${authBase}/code`) return { session_id: call.body.session_id, code_expires_at: 900 };
    if (call.path === `${authBase}/verify`) return errorResponse(409, "SIGN_IN.ATTEMPTS_EXHAUSTED", "Too many wrong codes");
    throw new Error(`Unexpected request: ${call.path}`);
  });
  const client = createArky({
    apiUrl,
    sessionStorage: visitorStorage(),
    ...idFactories,
    createSessionId: () => firstSignInId,
  });
  await client.auth.requestCode({ space_id: ids.space, channel, sms_only: false });
  await assert.rejects(client.auth.verify({ space_id: ids.space, code: "111111" }), (error) => error.code === "SIGN_IN.ATTEMPTS_EXHAUSTED");
  await assert.rejects(client.auth.verify({ space_id: ids.space, code: "111111" }), (error) => error.code === "no_session");
  assert.equal(calls.filter((call) => call.path === `${authBase}/verify`).length, 1);
  assert.equal(client.isAuthenticated, false);
});

test("a signed-in session that Arky refuses to refresh is cleared and reported as a sign-out, with no new anonymous session", async (context) => {
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/auth/refresh") return errorResponse(401, "GENERAL.UNAUTHENTICATED", "Refresh token rejected");
    if (call.path === mePath) return errorResponse(401, "GENERAL.UNAUTHENTICATED", "Access expired");
    throw new Error(`Unexpected request: ${call.path}`);
  });
  const storage = signedInStorage();
  const client = createArky({ apiUrl, sessionStorage: storage, ...idFactories });
  const reported = [];
  client.onAuthStateChanged((session) => reported.push(session));
  assert.equal(client.isAuthenticated, true);

  await assert.rejects(client.me.getMe(), (error) => error.statusCode === 401);
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(client.session, null);
  assert.equal(client.hasSession, false);
  assert.deepEqual(storage.keys("arky_identity_session:"), []);
  assert.equal(reported.at(-1), null);
  assert.equal(client.isAuthenticated, false);
  assert.deepEqual(calls.map((call) => [call.path, call.headers.get("authorization"), call.body]), [
    [mePath, `Bearer ${accessToken}`, null],
    ["/v1/auth/refresh", null, { refresh_token: refreshToken }],
  ]);
});

test("only Arky's own refusal of the automatic refresh signs the shopper out; a lost answer, a 429 or a 503 keeps the session", async (context) => {
  for (const outcome of ["lost", 429, 503]) {
    const calls = recordFetch(context, (call) => {
      if (call.path === "/v1/auth/refresh") {
        if (outcome === "lost") throw new TypeError("Lost response");
        return errorResponse(outcome, outcome === 429 ? "GENERAL.RATE_LIMITED" : "GENERAL.SERVICE_UNAVAILABLE", "Try later");
      }
      return errorResponse(401, "GENERAL.UNAUTHENTICATED", "Access expired");
    });
    const client = createArky({ apiUrl, sessionStorage: signedInStorage(), ...idFactories });
    await assert.rejects(client.me.getMe());
    assert.equal(client.isAuthenticated, true, String(outcome));
    assert.equal(calls.filter((call) => call.path === "/v1/auth/refresh").length, 1);
    context.mock.restoreAll();
  }
});

test("a refused access token rotates once through the refresh route and the request goes on with the new token", async (context) => {
  let expired = true;
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/auth/refresh") return authToken(ids.user, ids.session, { access_token: rotatedAccess });
    if (call.path === mePath) {
      if (expired) {
        expired = false;
        return errorResponse(401, "GENERAL.UNAUTHENTICATED", "Access expired");
      }
      return signedInUser(ids.user);
    }
    throw new Error(`Unexpected request: ${call.path}`);
  });
  const client = createArky({ apiUrl, sessionStorage: signedInStorage(), ...idFactories });
  const me = await client.me.getMe();
  assert.equal(me.id, ids.user);
  assert.deepEqual(
    calls.filter((call) => call.path === mePath).map((call) => call.headers.get("authorization")),
    [`Bearer ${accessToken}`, `Bearer ${rotatedAccess}`],
  );
  assert.equal(client.isAuthenticated, true);
});

test("a 401 that Arky did not send keeps the signed-in session", async (context) => {
  recordFetch(context, () => new Response("upstream", { status: 401 }));
  const client = createArky({ apiUrl, sessionStorage: signedInStorage(), ...idFactories });
  await assert.rejects(client.me.getMe());
  assert.equal(client.isAuthenticated, true);
});
