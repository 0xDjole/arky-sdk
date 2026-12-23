import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";
import { MemoryStorage, QueuedLockManager } from "./helpers/durable-request-fixtures.mjs";

const logoutBaseUrl = "https://logout.test";
const logoutStorageKey = `arky_identity_session:v10:${encodeURIComponent(logoutBaseUrl)}:unbound:auto`;
const loginSessionId = "5f3c9a21-7e46-4b08-9d2c-1a6e8b4f0c37";
const laterSessionId = "8d1b6f47-2a93-4c05-b7e8-4f0a2c9d6e13";
const loginSpaceId = "2b7d4e90-6c15-4a38-8f2e-9d1c5b7a3e64";
const loginNetworkSpaceId = "4e8a1c37-9b25-4d60-a3f7-1c5e9b2d7f48";
const loginIdentityId = "0f4c7a29-5e13-4d86-b2a7-6c9e1f3d5b80";

function installWindow(context) {
  const storage = new MemoryStorage();
  for (const [name, value] of [
    ["window", Object.assign(new EventTarget(), { localStorage: storage })],
    ["navigator", { locks: new QueuedLockManager() }],
  ]) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
    context.after(() => {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else delete globalThis[name];
    });
  }
  return storage;
}

function storedLogin(overrides = {}) {
  return {
    version: 10,
    session: {
      type: "signed_in",
      token: {
        id: overrides.id ?? loginSessionId,
        identity_id: loginIdentityId,
        access_token: overrides.access_token ?? "access-current",
        refresh_token: overrides.refresh_token ?? "refresh-current",
        access_expires_at: overrides.access_expires_at ?? 1_900_000_000_000,
        refresh_expires_at: overrides.refresh_expires_at ?? 1_900_000_600_000,
        authenticated_at: overrides.authenticated_at ?? 1,
        created_at: overrides.created_at ?? 1,
        updated_at: overrides.updated_at ?? 2,
      },
      signed_in_with: overrides.signed_in_with ?? { type: "email", email: "operator@example.test" },
      identity: overrides.identity ?? null,
    },
  };
}

function issuedCredentials(overrides = {}) {
  const { token } = storedLogin(overrides).session;
  return { ...token, access_expires_at: Date.now() + 600_000, refresh_expires_at: Date.now() + 3_600_000, authenticated_at: 1, created_at: 1, updated_at: 2 };
}

function signedIn(token) {
  return { type: "signed_in", token };
}

function recordFetch(context, reply) {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    const call = {
      url: String(url), method: init.method ?? "GET",
      authorization: new Headers(init.headers).get("authorization"),
      body: init.body === undefined ? undefined : JSON.parse(String(init.body)),
    };
    calls.push(call);
    const [status, body] = await reply(call);
    return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  });
  return calls;
}

test("own credential lists forward bounded pages and preserve tagged statuses without hidden reads", async (context) => {
  const cursor = "member:/+==";
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    const parsed = new URL(url);
    calls.push({ url: parsed, headers: new Headers(init.headers) });
    const body = { items: [{ id: "credential", status: { type: "revoked" } }], cursor: parsed.searchParams.has("cursor") ? null : cursor };
    return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
  });
  const admin = createArky({ apiUrl: "https://credentials.test" });
  for (const [api, path] of [[admin.me.session, "sessions"], [admin.me.token, "tokens"]]) {
    const count = calls.length;
    const first = await api.find({ limit: 1 }, { headers: { "X-Trace-Id": "credential-page" } });
    assert.equal(calls.length, count + 1);
    assert.equal(first.cursor, cursor);
    assert.deepEqual(first.items[0].status, { type: "revoked" });
    const next = await api.find({ limit: 1, cursor: first.cursor });
    assert.equal(calls.length, count + 2);
    assert.equal(next.cursor, null);
    assert.equal(calls[count].url.pathname, `/v1/identities/me/${path}`);
    assert.equal(calls[count].headers.get("X-Trace-Id"), "credential-page");
    assert.deepEqual(Object.fromEntries(calls[count + 1].url.searchParams), { limit: "1", cursor });
    await api.find();
    assert.equal(calls.length, count + 3);
    assert.equal(calls[count + 2].url.search, "");
  }
});

test("an API token is made under the app's id with the spaces it reaches and when it expires, shown once, revoked and deleted by version", async (context) => {
  const tokenId = "3d8f1b62-7c49-4e05-a1d3-9b6e2f4c8a17";
  const spaceId = "c7e2a915-4d38-4b60-8f1e-2a5d9c3b7e46";
  const value = `arky_api_${"V".repeat(42)}A`;
  const token = {
    id: tokenId, identity_id: loginIdentityId, name: "CI",
    token_hint: value.slice(0, 16), space_id: loginNetworkSpaceId, spaces: { type: "own_space_and_selected_standard", space_ids: [spaceId] },
    expires: { type: "never" }, last_seen_at: 1, status: { type: "active" }, created_at: 1, updated_at: 1,
  };
  const revoked = { ...token, status: { type: "revoked", at: 2 }, updated_at: 2 };
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    const parsed = new URL(url);
    const call = { method: init.method ?? "GET", path: parsed.pathname, query: Object.fromEntries(parsed.searchParams), body: init.body === undefined ? null : JSON.parse(String(init.body)) };
    calls.push(call);
    if (call.method === "DELETE") return new Response(JSON.stringify({ deleted: true }), { status: 200, headers: { "content-type": "application/json" } });
    const answer = call.path.endsWith("/revoke") ? revoked : calls.length === 1 ? { type: "secret_created", token, value } : { type: "existing", token };
    return new Response(JSON.stringify(answer), { status: 200, headers: { "content-type": "application/json" } });
  });
  const api = createArky({ apiUrl: "https://credentials.test" }).me.token;
  const request = { id: tokenId, space_id: loginNetworkSpaceId, name: "CI", spaces: token.spaces, expires: { type: "never" } };
  assert.deepEqual(await api.create(request), { type: "secret_created", token, value });
  assert.deepEqual(await api.create(request), { type: "existing", token });
  assert.deepEqual(await api.revoke({ id: tokenId, expected_updated_at: 1 }), revoked);
  assert.deepEqual(await api.delete({ id: tokenId, expected_updated_at: 2 }), { deleted: true });
  assert.deepEqual(calls, [
    { method: "POST", path: "/v1/identities/me/tokens", query: {}, body: request },
    { method: "POST", path: "/v1/identities/me/tokens", query: {}, body: request },
    { method: "POST", path: `/v1/identities/me/tokens/${tokenId}/revoke`, query: {}, body: { expected_updated_at: 1 } },
    { method: "DELETE", path: `/v1/identities/me/tokens/${tokenId}`, query: { expected_updated_at: "2" }, body: null },
  ]);
  for (const invented of [undefined, "ci-token", tokenId.toUpperCase()]) {
    await assert.rejects(async () => api.create({ ...request, id: invented }), { name: "TypeError", message: /id must be a canonical UUID/ });
  }
  for (const badSpace of [undefined, "network-one", loginNetworkSpaceId.toUpperCase()]) {
    await assert.rejects(async () => api.create({ ...request, space_id: badSpace }), { name: "TypeError", message: /Space target must be an explicit canonical UUID/ });
  }
  assert.equal(calls.length, 4);
  await api.create({ ...request, expires: { type: "at", at: 1_900_000_000_000 } });
  assert.deepEqual(calls[4].body, { id: tokenId, space_id: loginNetworkSpaceId, name: "CI", spaces: token.spaces, expires: { type: "at", at: 1_900_000_000_000 } });
  for (const spaces of [{ type: "own_space" }, { type: "own_space_and_all_standard" }, { type: "selected_standard", space_ids: [spaceId] }]) {
    await api.create({ ...request, spaces });
    assert.deepEqual(calls.at(-1).body.spaces, spaces);
  }
  assert.equal("update" in api, false);
});

test("an admin client given an API token sends it as the Bearer credential and never refreshes it", async (context) => {
  const token = `arky_api_${"k".repeat(42)}A`;
  const calls = recordFetch(context, () => [401, { message: "API token is revoked", error: "GENERAL.UNAUTHENTICATED", status_code: 401, validation_errors: [] }]);
  const admin = createArky({ apiUrl: "https://credentials.test", apiToken: ` ${token}\n` });
  await assert.rejects(admin.me.getMe(), { statusCode: 401, code: "GENERAL.UNAUTHENTICATED" });
  assert.deepEqual(calls, [{ url: "https://credentials.test/v1/identities/me", method: "GET", authorization: `Bearer ${token}`, body: undefined }]);
  for (const refused of ["", "   ", "arky_api_ one", "arky_api_\ttwo"]) {
    assert.throws(() => createArky({ apiUrl: "https://credentials.test", apiToken: refused }), { name: "TypeError", message: "A valid Arky API token is required" });
  }
  assert.equal(calls.length, 1);
});

test("Admin logout revokes the exact persisted server Session with its current access credential", async (context) => {
  const storage = installWindow(context);
  const calls = recordFetch(context, (call) => call.url.endsWith("/v1/auth/logout") ? [200, true] : call.url.endsWith("/v1/identities/me") ? [404, { message: "Not found", status_code: 404 }] : [200, signedIn(issuedCredentials())]);
  const admin = createArky({ apiUrl: logoutBaseUrl });
  await admin.auth.verify({ space_id: loginSpaceId, session_id: loginSessionId, code: "123456" });
  const persisted = JSON.parse(storage.getItem(logoutStorageKey));
  assert.equal(persisted.version, 10);
  assert.equal(persisted.session.token.id, loginSessionId);
  assert.deepEqual(Object.keys(persisted.session.token).sort(), ["access_expires_at", "access_token", "authenticated_at", "created_at", "id", "identity_id", "refresh_expires_at", "refresh_token", "updated_at"]);
  assert.deepEqual(admin.session, { type: "signed_in", id: loginSessionId, identity_id: loginIdentityId, identity: null, signed_in_with: { type: "email", email: "" } });

  assert.deepEqual(await admin.auth.logout(), { type: "revoked", session_id: loginSessionId });
  assert.deepEqual(calls.slice(2), [{
    url: `${logoutBaseUrl}/v1/auth/logout`, method: "POST",
    authorization: "Bearer access-current", body: undefined,
  }]);
  assert.equal(storage.getItem(logoutStorageKey), null);
  assert.equal(admin.session, null);
  assert.equal(admin.isAuthenticated, false);
  assert.deepEqual(await admin.auth.logout(), { type: "local_only" });
  assert.equal(calls.length, 3);
});

test("a lost, refused or unexpected revocation response clears that login and reports an unconfirmed server outcome", async (context) => {
  const storage = installWindow(context);
  const outcomes = [
    () => { throw new TypeError("revocation response was lost"); },
    () => [500, { message: "Internal error", status_code: 500 }],
    () => [401, { message: "Unauthorized", status_code: 401 }],
    () => [200, false],
  ];
  let outcome = outcomes[0];
  const calls = recordFetch(context, () => outcome());
  const admin = createArky({ apiUrl: logoutBaseUrl });
  for (const next of outcomes) {
    outcome = next;
    storage.seed(logoutStorageKey, JSON.stringify(storedLogin()));
    const before = calls.length;
    assert.deepEqual(await admin.auth.logout(), { type: "unconfirmed", session_id: loginSessionId });
    assert.equal(calls.length, before + 1);
    assert.equal(calls[before].method, "POST");
    assert.equal(calls[before].url, `${logoutBaseUrl}/v1/auth/logout`);
    assert.equal(storage.getItem(logoutStorageKey), null);
    assert.equal(admin.session, null);
  }
});

test("logout without a local login is local-only and an API token client revokes nothing", async (context) => {
  installWindow(context);
  const calls = recordFetch(context, () => [200, true]);
  assert.deepEqual(await createArky({ apiUrl: logoutBaseUrl }).auth.logout(), { type: "local_only" });
  const tokenClient = createArky({ apiUrl: logoutBaseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  assert.deepEqual(await tokenClient.auth.logout(), { type: "api_token" });
  assert.equal(tokenClient.isAuthenticated, true);
  assert.equal(tokenClient.session, null);
  assert.equal(calls.length, 0);
});

test("a logout Arky refuses for its access credential rotates once and revokes again", async (context) => {
  const storage = installWindow(context);
  let refreshed = issuedCredentials({ access_token: "access-rotated", refresh_token: "refresh-rotated" });
  let revocations = 0;
  const expired = [401, { message: "Expired", status_code: 401, error: "GENERAL.UNAUTHENTICATED" }];
  const calls = recordFetch(context, (call) => {
    if (call.url.endsWith("/v1/auth/refresh")) return [200, refreshed];
    revocations += 1;
    return revocations % 2 === 1 ? expired : [200, true];
  });
  const admin = createArky({ apiUrl: logoutBaseUrl });
  const revocation = (authorization) => ({ url: `${logoutBaseUrl}/v1/auth/logout`, method: "POST", authorization, body: undefined });
  storage.seed(logoutStorageKey, JSON.stringify(storedLogin()));

  assert.deepEqual(await admin.auth.logout(), { type: "revoked", session_id: loginSessionId });
  assert.deepEqual(calls, [
    revocation("Bearer access-current"),
    { url: `${logoutBaseUrl}/v1/auth/refresh`, method: "POST", authorization: null, body: { refresh_token: "refresh-current" } },
    revocation("Bearer access-rotated"),
  ]);
  assert.equal(storage.getItem(logoutStorageKey), null);

  refreshed = issuedCredentials({ id: laterSessionId, access_token: "access-foreign" });
  revocations = 0;
  storage.seed(logoutStorageKey, JSON.stringify(storedLogin()));
  assert.deepEqual(await admin.auth.logout(), { type: "unconfirmed", session_id: loginSessionId });
  assert.equal(calls.length, 5);
  assert.deepEqual(calls[3], revocation("Bearer access-current"));
  assert.equal(calls[4].url, `${logoutBaseUrl}/v1/auth/refresh`);
  assert.equal(storage.getItem(logoutStorageKey), null);
});

test("a later login survives the completion of an earlier logout", async (context) => {
  const storage = installWindow(context);
  const laterLogin = storedLogin({ id: laterSessionId, access_token: "access-later", refresh_token: "refresh-later" });
  const calls = recordFetch(context, () => {
    storage.seed(logoutStorageKey, JSON.stringify(laterLogin));
    return [200, true];
  });
  const admin = createArky({ apiUrl: logoutBaseUrl });
  storage.seed(logoutStorageKey, JSON.stringify(storedLogin()));

  assert.deepEqual(await admin.auth.logout(), { type: "revoked", session_id: loginSessionId });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].authorization, "Bearer access-current");
  assert.deepEqual(JSON.parse(storage.getItem(logoutStorageKey)), laterLogin);
  assert.deepEqual(admin.session, { type: "signed_in", id: laterSessionId, identity_id: loginIdentityId, identity: null, signed_in_with: { type: "email", email: "operator@example.test" } });
});


test("ending one of the identity's own sessions answers that session as Arky revoked it", async (context) => {
  const storage = installWindow(context);
  const ended = {
    id: laterSessionId,
    space_id: loginSpaceId,
    state: {
      type: "signed_in",
      identity_id: loginIdentityId,
      signed_in_with: { type: "email", email: "operator@example.test" },
      pin: { type: "not_verified" },
      access_expires_at: 3,
      refresh_expires_at: 4,
      authenticated_at: 1,
      last_seen_at: 2,
      push: { type: "none" },
    },
    user_agent: "Mozilla/5.0",
    status: { type: "revoked", at: 5 },
    created_at: 1,
    updated_at: 5,
  };
  const calls = recordFetch(context, () => [200, ended]);
  storage.seed(logoutStorageKey, JSON.stringify(storedLogin()));
  const admin = createArky({ apiUrl: logoutBaseUrl });
  assert.deepEqual(await admin.me.session.revoke({ id: laterSessionId }), ended);
  assert.deepEqual(calls, [{
    url: `${logoutBaseUrl}/v1/identities/me/sessions/${laterSessionId}`, method: "DELETE",
    authorization: "Bearer access-current", body: undefined,
  }]);
  assert.equal(admin.session.id, loginSessionId);
});

test("account deletion returns the accepted deleting identity", async (context) => {
  installWindow(context);
  const identity = {
    id: loginIdentityId,
    key: loginIdentityId,
    space_id: loginNetworkSpaceId,
    addresses: [],
    status: { type: "deleting" },
    channels: [{ type: "email", email: "operator@example.test", language: "en", since: 1, last_used_at: 1 }],
    pin: { type: "set", since: 1 },
    created_at: 1,
    updated_at: 2,
  };
  const calls = recordFetch(context, (call) => call.method === "DELETE" ? [202, identity] : [200, signedIn(issuedCredentials())]);
  const admin = createArky({ apiUrl: logoutBaseUrl });
  await admin.auth.verify({ space_id: loginNetworkSpaceId, session_id: loginSessionId, code: "123456" });
  assert.deepEqual(await admin.me.delete(), identity);
  assert.deepEqual(calls.at(-1), { url: `${logoutBaseUrl}/v1/identities/me`, method: "DELETE", authorization: "Bearer access-current", body: undefined });
});

test("manual auth.refresh and concurrent 401 recovery share the refresh lock without duplicating refresh calls", async (context) => {
  const storage = installWindow(context);
  storage.seed(logoutStorageKey, JSON.stringify(storedLogin()));
  let releaseRefresh;
  let markRefreshStarted;
  const refreshStarted = new Promise((resolve) => { markRefreshStarted = resolve; });
  const refreshGate = new Promise((resolve) => { releaseRefresh = resolve; });
  const rotated = issuedCredentials({ access_token: "access-rotated", refresh_token: "refresh-rotated" });
  const calls = recordFetch(context, async (call) => {
    if (call.url.endsWith("/v1/auth/refresh")) {
      markRefreshStarted();
      await refreshGate;
      return [200, rotated];
    }
    if (call.authorization === "Bearer access-rotated") {
      return [200, { items: [], cursor: null }];
    }
    return [401, { message: "Expired", status_code: 401, error: "GENERAL.UNAUTHENTICATED" }];
  });
  const admin = createArky({ apiUrl: logoutBaseUrl });
  const refreshing = admin.auth.refresh();
  await refreshStarted;
  const reading = admin.me.session.find();
  await new Promise((resolve) => setTimeout(resolve, 10));
  releaseRefresh();
  const [token, sessions] = await Promise.all([refreshing, reading]);
  assert.equal(token.access_token, "access-rotated");
  assert.deepEqual(sessions, { items: [], cursor: null });
  assert.equal(calls.filter((call) => call.url.endsWith("/v1/auth/refresh")).length, 1);
  assert.deepEqual(
    calls.filter((call) => call.url.endsWith("/v1/identities/me/sessions")).map((call) => call.authorization),
    ["Bearer access-current", "Bearer access-rotated"],
  );
});

test("concurrent 401 refresh and auth.logout serialize on the refresh lock without racing", async (context) => {
  const storage = installWindow(context);
  storage.seed(logoutStorageKey, JSON.stringify(storedLogin()));
  let releaseRefresh;
  let markRefreshStarted;
  const refreshStarted = new Promise((resolve) => { markRefreshStarted = resolve; });
  const refreshGate = new Promise((resolve) => { releaseRefresh = resolve; });
  const rotated = issuedCredentials({ access_token: "access-rotated", refresh_token: "refresh-rotated" });
  const calls = recordFetch(context, async (call) => {
    if (call.url.endsWith("/v1/auth/refresh")) {
      markRefreshStarted();
      await refreshGate;
      return [200, rotated];
    }
    if (call.url.endsWith("/v1/auth/logout")) {
      return [200, true];
    }
    return [401, { message: "Expired", status_code: 401, error: "GENERAL.UNAUTHENTICATED" }];
  });
  const admin = createArky({ apiUrl: logoutBaseUrl });
  const reading = admin.me.session.find();
  await refreshStarted;
  const loggingOut = admin.auth.logout();
  await new Promise((resolve) => setTimeout(resolve, 10));
  assert.equal(calls.filter((call) => call.url.endsWith("/v1/auth/logout")).length, 0);
  releaseRefresh();
  const [logoutResult] = await Promise.all([
    loggingOut,
    assert.rejects(reading, (error) => error.code === "session_changed"),
  ]);
  assert.deepEqual(logoutResult, { type: "revoked", session_id: loginSessionId });
  assert.equal(storage.getItem(logoutStorageKey), null);
  assert.deepEqual(
    calls.filter((call) => call.url.endsWith("/v1/auth/logout")).map((call) => call.authorization),
    ["Bearer access-rotated"],
  );

  storage.seed(logoutStorageKey, JSON.stringify(storedLogin()));
  let releaseLogout;
  let markLogoutStarted;
  const logoutStarted = new Promise((resolve) => { markLogoutStarted = resolve; });
  const logoutGate = new Promise((resolve) => { releaseLogout = resolve; });
  context.mock.restoreAll();
  const secondCalls = recordFetch(context, async (call) => {
    if (call.url.endsWith("/v1/auth/logout")) {
      markLogoutStarted();
      await logoutGate;
      return [200, true];
    }
    return [200, rotated];
  });
  const logoutPromise = admin.auth.logout();
  await logoutStarted;
  const refreshPromise = admin.auth.refresh();
  await new Promise((resolve) => setTimeout(resolve, 10));
  assert.equal(secondCalls.filter((call) => call.url.endsWith("/v1/auth/refresh")).length, 0);
  releaseLogout();
  assert.deepEqual(await logoutPromise, { type: "revoked", session_id: loginSessionId });
  await assert.rejects(refreshPromise, (error) => error.code === "no_session");
  assert.equal(secondCalls.filter((call) => call.url.endsWith("/v1/auth/refresh")).length, 0);
});
