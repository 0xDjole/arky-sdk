import assert from "node:assert/strict";
import test from "node:test";

import { createArky, initialize } from "../dist/index.js";
import {
  apiUrl,
  errorResponse,
  idFactories,
  ids,
  recordFetch,
  SessionStorage,
  storefrontIdentity,
  visitorSession,
} from "./helpers/arky-fixtures.mjs";

const tokenA = `arky_access_${"a".repeat(43)}`;
const tokenB = `arky_access_${"b".repeat(43)}`;
const anonymousPath = `/v1/spaces/${ids.space}/auth/anonymous`;

function storedAnonymous(token = tokenA, identityId = ids.user, sessionId = ids.session) {
  return JSON.stringify({
    version: 10,
    session: { type: "anonymous", session: visitorSession(identityId, sessionId, token), identity: null },
  });
}

function sessionValues(storage) {
  return storage.keys("arky_identity_session:").map((key) => JSON.parse(storage.getItem(key)));
}

test("storefront initialization requires canonical space and sales-channel ids without making a request", (context) => {
  const calls = recordFetch(context, () => {
    throw new Error("No request during initialization");
  });
  for (const identity of [{}, { spaceId: "space", salesChannelId: ids.channel }, { spaceId: ids.space, salesChannelId: "web" }]) {
    assert.throws(() => initialize(identity, { ...idFactories, apiUrl }), TypeError);
  }
  assert.equal(calls.length, 0);
});

test("requests send no x-arky routing headers, and a caller can't send its own Authorization", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: null }));
  const client = createArky({ ...idFactories, apiUrl, sessionStorage: new SessionStorage(storedAnonymous()) });
  await client.content.collectionRecord.get({ space_id: ids.space, id: ids.picked }, { headers: { Authorization: "Bearer forged" } });
  const sent = calls[0].headers;
  assert.equal(calls[0].path, `/v1/spaces/${ids.space}/records/${ids.picked}`);
  assert.equal(sent.get("authorization"), `Bearer ${tokenA}`);
  assert.equal(sent.get("x-arky-space-id"), null);
  assert.equal(sent.get("x-arky-sales-channel-id"), null);
  assert.equal(sent.get("x-arky-locale"), null);
  assert.equal(sent.get("x-arky-market"), null);
});

test("public reads open no session, and concurrent first stateful calls share one anonymous session for their action", async (context) => {
  let release;
  const held = new Promise((resolve) => {
    release = resolve;
  });
  const calls = recordFetch(context, async (call) => {
    if (call.path === anonymousPath) {
      await held;
      return visitorSession(ids.user, ids.session, tokenA);
    }
    return { items: [], cursor: null };
  });
  const storage = new SessionStorage();
  const client = createArky({ ...idFactories, apiUrl, sessionStorage: storage });
  await client.content.collectionRecord.get({ space_id: ids.space, id: ids.picked });
  assert.equal(client.hasSession, false);
  const first = client.auth.ensureSession(ids.space, { type: "checkout" });
  const second = client.auth.ensureSession(ids.space, { type: "checkout" });
  release();
  await Promise.all([first, second]);
  assert.deepEqual(calls.filter((call) => call.path === anonymousPath).map((call) => call.body), [{ action: { type: "checkout" } }]);
  assert.equal(client.hasSession, true);
  assert.equal(sessionValues(storage)[0].session.session.token, tokenA);
});

test("chat sends the visitor challenge only when opening its session", async (context) => {
  const calls = recordFetch(context, (call) => call.path === anonymousPath ? visitorSession(ids.user, ids.session, tokenA) : {});
  const storage = new SessionStorage();
  const client = createArky({ ...idFactories, apiUrl, sessionStorage: storage });
  const action = { type: "start_conversation" };
  await client.auth.openAnonymous({ space_id: ids.space, action, challenge_token: "proof-for-chat" });
  await client.auth.ensureSession(ids.space, action);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].path, anonymousPath);
  assert.deepEqual(calls[0].body, { action, challenge_token: "proof-for-chat" });
  assert.ok(!JSON.stringify(sessionValues(storage)).includes("proof-for-chat"));
});

test("server-side rendering allows public reads but needs request-local storage for a session", async (context) => {
  recordFetch(context, () => ({ items: [], cursor: null }));
  const serverClient = createArky({ ...idFactories, apiUrl });
  await serverClient.content.collectionRecord.get({ space_id: ids.space, id: ids.picked });
  await assert.rejects(async () => serverClient.auth.ensureSession(ids.space, { type: "checkout" }), /request-local sessionStorage adapter/);
  await assert.rejects(async () => serverClient.auth.requestCode({ space_id: ids.space, channel: { type: "email", email: "a@example.test", language: "bs" }, sms_only: false }), /request-local sessionStorage adapter/);
});

test("session storage is keyed by API URL, space and scope", (context) => {
  recordFetch(context, () => {
    throw new Error("No request");
  });
  const storage = new SessionStorage();
  for (const endpoint of [apiUrl, "https://other.example.test"]) {
    const client = createArky({ ...idFactories, apiUrl: endpoint, sessionStorage: storage, sessionContext: { space_id: ids.space } });
    assert.equal(client.session, null);
    const key = `arky_identity_session:v10:${encodeURIComponent(endpoint)}:${ids.space}:auto`;
    storage.setItem(key, storedAnonymous());
    assert.equal(createArky({ ...idFactories, apiUrl: endpoint, sessionStorage: storage, sessionContext: { space_id: ids.space } }).session.id, ids.session);
  }
  assert.equal(storage.keys("arky_identity_session:v10:").length, 2);
});

test("a stored record with another version or a malformed token is dropped at startup", () => {
  for (const raw of [
    JSON.stringify({ ...JSON.parse(storedAnonymous()), version: 8 }),
    storedAnonymous(""),
    JSON.stringify({ version: 10, session: { type: "anonymous", session: { ...visitorSession(), expires_at: 0.5 }, identity: null } }),
    "not json",
  ]) {
    const storage = new SessionStorage(raw);
    const client = createArky({ ...idFactories, apiUrl, sessionStorage: storage });
    assert.equal(client.session, null);
  }
});

test("a late 401 cannot replay the first account’s request under a new session", async (context) => {
  const storage = new SessionStorage(storedAnonymous(tokenA));
  const client = createArky({ ...idFactories, apiUrl, sessionStorage: storage, sessionContext: { space_id: ids.space } });
  let swapped = false;
  const calls = recordFetch(context, (call) => {
    if (!swapped) {
      swapped = true;
      storage.setItem(
        `arky_identity_session:v10:${encodeURIComponent(apiUrl)}:${ids.space}:auto`,
        storedAnonymous(tokenB, ids.otherUser, ids.otherSession),
      );
      return errorResponse(401, "GENERAL.UNAUTHENTICATED", "Expired");
    }
    return {};
  });
  await assert.rejects(client.space.getSetup({ space_id: ids.space }), { code: "session_changed" });
  assert.deepEqual(calls.map((call) => call.headers.get("authorization")), [`Bearer ${tokenA}`]);
  assert.equal(client.session.id, ids.otherSession);
  await client.space.getSetup({ space_id: ids.space });
  assert.deepEqual(calls.map((call) => call.headers.get("authorization")), [`Bearer ${tokenA}`, `Bearer ${tokenB}`]);
});

test("a first cart read and a me read open no anonymous session", async (context) => {
  const calls = recordFetch(context, () => {
    throw new Error("No request without a session");
  });
  const storage = new SessionStorage();
  const client = createArky({ ...idFactories, apiUrl, sessionStorage: storage });
  const store = initialize(storefrontIdentity, { ...idFactories, apiUrl, sessionStorage: storage });
  assert.equal(await client.me.getMe(), null);
  assert.equal(await store.commerce.cart({ buyer: { type: "identity" } }).load(), null);
  assert.equal(calls.length, 0);
});
