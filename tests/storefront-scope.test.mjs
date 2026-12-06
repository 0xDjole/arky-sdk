import assert from "node:assert/strict";
import test from "node:test";

import { createStorefront, initialize } from "../dist/storefront.js";
import {
  apiUrl,
  errorResponse,
  idFactories,
  ids,
  otherStorefrontIdentity,
  recordFetch,
  SessionStorage,
  signedInMe,
  storefrontIdentity,
  visitorSession,
} from "./helpers/arky-fixtures.mjs";

const tokenA = `arky_access_${"a".repeat(43)}`;
const tokenB = `arky_access_${"b".repeat(43)}`;
const anonymousPath = `/v1/tenants/${ids.tenant}/auth/anonymous`;

function storedAnonymous(token = tokenA, identityId = ids.user, sessionId = ids.session) {
  return JSON.stringify({
    version: 8,
    session: { type: "anonymous", session: visitorSession(identityId, sessionId, token), identity: null },
  });
}

function sessionValues(storage) {
  return storage.keys("arky_identity_session:").map((key) => JSON.parse(storage.getItem(key)));
}

test("storefront initialization requires canonical tenant and sales-channel ids without making a request", (context) => {
  const calls = recordFetch(context, () => {
    throw new Error("No request during initialization");
  });
  for (const identity of [{}, { tenantId: "tenant", salesChannelId: ids.channel }, { tenantId: ids.tenant, salesChannelId: "web" }]) {
    assert.throws(() => createStorefront(identity, { ...idFactories, apiUrl }), TypeError);
    assert.throws(() => initialize(identity, { ...idFactories, apiUrl }), TypeError);
  }
  assert.equal(calls.length, 0);
});

test("requests force the tenant, sales-channel and context headers, and a caller can't send its own Authorization", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: null }));
  const client = createStorefront(storefrontIdentity, { ...idFactories, apiUrl, locale: "bs", market: "bih", sessionStorage: new SessionStorage(storedAnonymous()) });
  await client.category.get({ id: ids.picked }, { headers: { Authorization: "Bearer forged", "X-Arky-Tenant-Id": ids.otherTenant } });
  const sent = calls[0].headers;
  assert.equal(sent.get("authorization"), `Bearer ${tokenA}`);
  assert.equal(sent.get("x-arky-tenant-id"), ids.tenant);
  assert.equal(sent.get("x-arky-sales-channel-id"), ids.channel);
  assert.equal(sent.get("x-arky-locale"), "bs");
  assert.equal(sent.get("x-arky-market"), "bih");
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
  const client = createStorefront(storefrontIdentity, { ...idFactories, apiUrl, sessionStorage: storage });
  await client.category.get({ id: ids.picked });
  assert.equal(client.hasSession, false);
  const first = client.user.ensureSession({ type: "checkout" });
  const second = client.user.ensureSession({ type: "checkout" });
  release();
  await Promise.all([first, second]);
  assert.deepEqual(calls.filter((call) => call.path === anonymousPath).map((call) => call.body), [{ action: { type: "checkout" } }]);
  assert.equal(client.hasSession, true);
  assert.equal(sessionValues(storage)[0].session.session.token, tokenA);
});

test("server-side rendering allows public reads but needs request-local storage for a session", async (context) => {
  recordFetch(context, () => ({ items: [], cursor: null }));
  const serverClient = createStorefront(storefrontIdentity, { ...idFactories, apiUrl });
  await serverClient.category.get({ id: ids.picked });
  await assert.rejects(async () => serverClient.user.ensureSession({ type: "checkout" }), /request-local sessionStorage adapter/);
  await assert.rejects(async () => serverClient.user.requestCode({ channel: { type: "email", email: "a@example.test", language: "bs" } }), /request-local sessionStorage adapter/);
});

test("session storage is kept apart by API URL, tenant and sales channel", (context) => {
  recordFetch(context, () => {
    throw new Error("No request");
  });
  const storage = new SessionStorage();
  for (const [endpoint, identity] of [[apiUrl, storefrontIdentity], ["https://other.example.test", storefrontIdentity], [apiUrl, otherStorefrontIdentity]]) {
    const client = createStorefront(identity, { ...idFactories, apiUrl: endpoint, sessionStorage: storage });
    assert.equal(client.session, null);
    const key = `arky_identity_session:v8:${encodeURIComponent(endpoint)}:${identity.tenantId}:${identity.salesChannelId}`;
    storage.setItem(key, storedAnonymous());
    assert.equal(createStorefront(identity, { ...idFactories, apiUrl: endpoint, sessionStorage: storage }).session.id, ids.session);
  }
  assert.equal(storage.keys("arky_identity_session:v8:").length, 3);
});

test("a stored record with another version or a malformed token is dropped at startup", () => {
  for (const raw of [
    JSON.stringify({ ...JSON.parse(storedAnonymous()), version: 7 }),
    storedAnonymous(""),
    JSON.stringify({ version: 8, session: { type: "anonymous", session: { ...visitorSession(), expires_at: 0.5 }, identity: null } }),
    "not json",
  ]) {
    const storage = new SessionStorage(raw);
    const client = createStorefront(storefrontIdentity, { ...idFactories, apiUrl, sessionStorage: storage });
    assert.equal(client.session, null);
  }
});

test("a late 401 for an older token retries with the newer session without replacing it", async (context) => {
  const storage = new SessionStorage(storedAnonymous(tokenA));
  const client = createStorefront(storefrontIdentity, { ...idFactories, apiUrl, sessionStorage: storage });
  let swapped = false;
  const calls = recordFetch(context, (call) => {
    if (!swapped) {
      swapped = true;
      storage.setItem(
        `arky_identity_session:v8:${encodeURIComponent(apiUrl)}:${ids.tenant}:${ids.channel}`,
        storedAnonymous(tokenB, ids.otherUser, ids.otherSession),
      );
      return errorResponse(401, "GENERAL.UNAUTHENTICATED", "Expired");
    }
    return signedInMe(ids.otherUser, ids.otherSession);
  });
  await client.user.getMe();
  assert.deepEqual(calls.map((call) => call.headers.get("authorization")), [`Bearer ${tokenA}`, `Bearer ${tokenB}`]);
  assert.equal(client.session.id, ids.otherSession);
});

test("a first cart read and a me read open no anonymous session", async (context) => {
  const calls = recordFetch(context, () => {
    throw new Error("No request without a session");
  });
  const client = createStorefront(storefrontIdentity, { ...idFactories, apiUrl, market: "bih", sessionStorage: new SessionStorage() });
  assert.equal(await client.user.getMe(), null);
  assert.equal(await client.eshop.cart.getCurrent({ buyer: { type: "identity" }, package_id: ids.package }), null);
  assert.equal(calls.length, 0);
});
