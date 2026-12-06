import assert from "node:assert/strict";
import test from "node:test";

import { createStorefront, initialize } from "../dist/storefront.js";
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
  signedInMe,
  signedInStorage,
  visitorStorage,
  visitorToken,
} from "./helpers/arky-fixtures.mjs";

const missingFactories = /createSessionId, createId and createOrderToken/;
const firstSignInId = "0c4b8e21-7d36-4a95-b1f8-5e2a9c7d3b60";
const secondSignInId = "5d1f9a73-2e48-4c06-8b3d-7a6c0e9f1b24";
const rotatedAccess = `arky_access_${"n".repeat(43)}`;
const authBase = `/v1/tenants/${ids.tenant}/auth`;
const channel = { type: "email", email: "user@example.test", language: "en" };

test("a storefront without every id factory is refused when it is created", () => {
  const { createSessionId, createId, createOrderToken } = idFactories;
  for (const options of [
    undefined,
    {},
    { apiUrl, locale: "it", market: "ita" },
    { apiUrl, locale: "en", createSessionId },
    { apiUrl, createSessionId, createId },
    { apiUrl, createSessionId, createOrderToken },
    { apiUrl, createId, createOrderToken },
  ]) {
    assert.throws(() => createStorefront(storefrontIdentity, options), missingFactories);
    assert.throws(() => initialize(storefrontIdentity, options), missingFactories);
  }
  assert.throws(() => createStorefront(storefrontIdentity, { ...idFactories, createSessionId: "1d9e7b35-4a62-4c18-8e0f-5b3a7c2d9e14" }), missingFactories);
  assert.equal(createStorefront(storefrontIdentity, { ...idFactories, apiUrl }).session, null);
  assert.equal(initialize(storefrontIdentity, { ...idFactories, apiUrl }).session.get(), null);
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
    if (call.path === "/v1/storefront/identities/me") return signedInMe(ids.user, secondSignInId);
    throw new Error(`Unexpected request: ${call.path}`);
  });
  const client = createStorefront(storefrontIdentity, {
    apiUrl,
    sessionStorage: visitorStorage(),
    ...idFactories,
    createSessionId: () => picked.shift(),
  });

  await client.user.requestCode({ channel });
  await assert.rejects(client.user.verify({ code: "111111" }), /Lost response/);
  await assert.rejects(client.user.verify({ code: "111111" }), (error) => error.code === "SIGN_IN.CODE_INVALID");
  await assert.rejects(client.user.verify({ code: "111112" }), (error) => error.code === "SIGN_IN.CODE_INVALID");
  await client.user.requestCode({ channel });
  const verified = await client.user.verify({ code: "222222" });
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

test("a birth date refusal keeps the pending sign-in so the code can be verified with the birth date", async (context) => {
  const calls = recordFetch(context, (call) => {
    if (call.path === `${authBase}/code`) return { session_id: call.body.session_id, code_expires_at: 900 };
    if (call.path === `${authBase}/verify`) {
      if (!call.body.birth_date) return errorResponse(400, "SIGN_IN.BIRTH_DATE_REQUIRED", "Signing in here needs your birth date");
      return { type: "pin_needed", session_id: call.body.session_id, pin: { type: "choose" } };
    }
    throw new Error(`Unexpected request: ${call.path}`);
  });
  const client = createStorefront(storefrontIdentity, {
    apiUrl,
    sessionStorage: visitorStorage(),
    ...idFactories,
    createSessionId: () => firstSignInId,
  });

  await client.user.requestCode({ channel });
  await assert.rejects(client.user.verify({ code: "111111" }), (error) => error.code === "SIGN_IN.BIRTH_DATE_REQUIRED");
  const step = await client.user.verify({ code: "111111", birth_date: "1990-03-14" });
  assert.deepEqual(step, { type: "pin_needed", session_id: firstSignInId, pin: { type: "choose" } });
  assert.deepEqual(
    calls.filter((call) => call.path === `${authBase}/verify`).map((call) => call.body),
    [
      { session_id: firstSignInId, code: "111111" },
      { session_id: firstSignInId, code: "111111", birth_date: "1990-03-14" },
    ],
  );
});

test("too many wrong codes end the sign-in, so checking another code needs a new code first", async (context) => {
  const calls = recordFetch(context, (call) => {
    if (call.path === `${authBase}/code`) return { session_id: call.body.session_id, code_expires_at: 900 };
    if (call.path === `${authBase}/verify`) return errorResponse(409, "SIGN_IN.ATTEMPTS_EXHAUSTED", "Too many wrong codes");
    throw new Error(`Unexpected request: ${call.path}`);
  });
  const client = createStorefront(storefrontIdentity, {
    apiUrl,
    sessionStorage: visitorStorage(),
    ...idFactories,
    createSessionId: () => firstSignInId,
  });
  await client.user.requestCode({ channel });
  await assert.rejects(client.user.verify({ code: "111111" }), (error) => error.code === "SIGN_IN.ATTEMPTS_EXHAUSTED");
  await assert.rejects(client.user.verify({ code: "111111" }), (error) => error.code === "no_session");
  assert.equal(calls.filter((call) => call.path === `${authBase}/verify`).length, 1);
  assert.equal(client.isAuthenticated, false);
});

test("a signed-in session that Arky refuses to refresh is cleared and reported as a sign-out, with no new anonymous session", async (context) => {
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/auth/refresh") return errorResponse(401, "GENERAL.UNAUTHENTICATED", "Refresh token rejected");
    if (call.path === "/v1/storefront/identities/me") return errorResponse(401, "GENERAL.UNAUTHENTICATED", "Access expired");
    throw new Error(`Unexpected request: ${call.path}`);
  });
  const storage = signedInStorage();
  const client = createStorefront(storefrontIdentity, { apiUrl, sessionStorage: storage, ...idFactories });
  const reported = [];
  client.onAuthStateChanged((session) => reported.push(session));
  assert.equal(client.isAuthenticated, true);

  await assert.rejects(client.user.getMe(), (error) => error.statusCode === 401);
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(client.session, null);
  assert.equal(client.hasSession, false);
  assert.deepEqual(storage.keys("arky_identity_session:"), []);
  assert.equal(reported.at(-1), null);
  assert.equal(await client.user.getMe(), null);
  assert.deepEqual(calls.map((call) => [call.path, call.headers.get("authorization"), call.body]), [
    ["/v1/storefront/identities/me", `Bearer ${accessToken}`, null],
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
    const client = createStorefront(storefrontIdentity, { apiUrl, sessionStorage: signedInStorage(), ...idFactories });
    await assert.rejects(client.user.getMe());
    assert.equal(client.isAuthenticated, true, String(outcome));
    assert.equal(calls.filter((call) => call.path === "/v1/auth/refresh").length, 1);
    context.mock.restoreAll();
  }
});

test("a refused access token rotates once through the refresh route and the request goes on with the new token", async (context) => {
  let expired = true;
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/auth/refresh") return authToken(ids.user, ids.session, { access_token: rotatedAccess });
    if (call.path === "/v1/storefront/identities/me") {
      if (expired) {
        expired = false;
        return errorResponse(401, "GENERAL.UNAUTHENTICATED", "Access expired");
      }
      return signedInMe(ids.user, ids.session);
    }
    throw new Error(`Unexpected request: ${call.path}`);
  });
  const client = createStorefront(storefrontIdentity, { apiUrl, sessionStorage: signedInStorage(), ...idFactories });
  const me = await client.user.getMe();
  assert.equal(me.user.id, ids.user);
  assert.deepEqual(
    calls.filter((call) => call.path === "/v1/storefront/identities/me").map((call) => call.headers.get("authorization")),
    [`Bearer ${accessToken}`, `Bearer ${rotatedAccess}`],
  );
  assert.equal(client.isAuthenticated, true);
});

test("a 401 that Arky did not send keeps the signed-in session", async (context) => {
  recordFetch(context, () => new Response("upstream", { status: 401 }));
  const client = createStorefront(storefrontIdentity, { apiUrl, sessionStorage: signedInStorage(), ...idFactories });
  await assert.rejects(client.user.getMe());
  assert.equal(client.isAuthenticated, true);
});
