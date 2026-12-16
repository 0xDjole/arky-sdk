import assert from "node:assert/strict";
import test from "node:test";

import { createArky, initialize } from "../dist/index.js";
import {
  apiUrl, authToken, cartRecord, errorResponse, fixedIdFactories, ids, recordFetch,
  SessionStorage, signedInUser, storedSignedIn, storefrontIdentity, visitorSession,
} from "./helpers/arky-fixtures.mjs";

const tenant = { type: "tenant" };
const network = { type: "network" };
const channel = { type: "email", email: "ana@example.test", language: "en" };
const action = { type: "checkout" };
const options = (sessionStorage) => ({ ...fixedIdFactories, apiUrl, sessionStorage });
const contextChanged = { code: "context_changed" };

test("two stores can open independent guest carts on one device, with no scope on downstream writes", async (context) => {
  const storage = new SessionStorage();
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith("/anonymous")) {
      return call.body.identity_scope.type === "network"
        ? visitorSession(ids.user, ids.session, "shared-guest")
        : visitorSession(ids.otherUser, ids.otherSession, "private-guest");
    }
    const identity_id = call.headers.get("authorization") === "Bearer shared-guest" ? ids.user : ids.otherUser;
    return { type: "created", cart: cartRecord({ id: call.body.id, identity_id }), recovery_token: "cart-token" };
  });
  const config = { ...options(storage), locale: "en", market: "trade" };
  const store = (identity_scope) => initialize(storefrontIdentity, { ...config, identity_scope });
  const shared = store(network);
  const local = store(tenant);
  const buyer = { type: "identity" };
  await Promise.all([
    shared.commerce.cart({ buyer }).create({ id: ids.cart }),
    local.commerce.cart({ buyer }).create({ id: ids.otherCart }),
  ]);
  const starts = calls.filter(({ path }) => path.endsWith("/anonymous"));
  assert.deepEqual(starts.map(({ body }) => body), [{ action, identity_scope: network }, { action, identity_scope: tenant }]);
  assert.ok(starts.every(({ headers }) => !headers.has("authorization")));
  const carts = calls.filter(({ path }) => path.endsWith("/carts"));
  assert.deepEqual(carts.map(({ headers }) => headers.get("authorization")), ["Bearer shared-guest", "Bearer private-guest"]);
  assert.ok(carts.every(({ body }) => !("identity_scope" in body)));
  const restored = store(tenant);
  await restored.identity.ensureSession();
  assert.equal(restored.identity.visitorToken, "private-guest");
  assert.equal(store(network).identity.visitorToken, "shared-guest");
  assert.equal(store(undefined).hasSession, false);
  assert.equal(initialize({ ...storefrontIdentity, spaceId: ids.otherTenant }, { ...config, identity_scope: tenant }).hasSession, false);
  assert.equal(initialize(storefrontIdentity, { ...config, apiUrl: "https://elsewhere.test", identity_scope: tenant }).hasSession, false);
  assert.equal(calls.length, 4);
});

test("an automatic scope stays isolated by tenant and cannot use a different scope's guest", async (context) => {
  const storage = new SessionStorage();
  const calls = recordFetch(context, (_, n) => visitorSession(ids.user, ids.session, `guest-${n}`));
  const first = createArky(options(storage));
  const second = createArky(options(storage));
  await first.auth.ensureSession(ids.tenant, action);
  await second.auth.ensureSession(ids.otherTenant, action);
  await assert.rejects(first.auth.ensureSession(ids.otherTenant, action), contextChanged);
  await assert.rejects(first.space.setup({ space_id: ids.otherTenant }), contextChanged);
  const restored = createArky({ ...options(storage), sessionContext: { space_id: ids.tenant } });
  assert.equal(restored.auth.visitorToken, "guest-1");
  assert.equal(second.auth.visitorToken, "guest-2");
  assert.equal(createArky({ ...options(storage), sessionContext: { space_id: ids.tenant, identity_scope: tenant } }).hasSession, false);
  assert.deepEqual(calls.map(({ body }) => body), [{ action }, { action }]);
  assert.ok(calls.every(({ headers }) => !headers.has("authorization")));
});

test("another owner cannot join a pending guest or send a challenge with the first guest's token", async (context) => {
  const storage = new SessionStorage();
  const calls = recordFetch(context, (call) => call.path.endsWith("/anonymous")
    ? visitorSession() : { session_id: call.body.session_id, code_expires_at: 1_900_000_000_000 });
  const client = createArky(options(storage));
  const guest = client.auth.openAnonymous({ space_id: ids.tenant, identity_scope: network, action });
  await assert.rejects(async () => client.auth.openAnonymous({ space_id: ids.tenant, identity_scope: tenant, action }), contextChanged);
  await guest;
  await assert.rejects(client.auth.requestCode({ space_id: ids.tenant, identity_scope: tenant, channel }), contextChanged);
  const other = createArky(options(storage));
  await other.auth.requestCode({ space_id: ids.tenant, identity_scope: tenant, channel });
  assert.equal(calls.length, 2);
  assert.equal(calls[1].headers.has("authorization"), false);
  assert.deepEqual(calls[1].body, { session_id: ids.otherSession, identity_scope: tenant, channel });
  assert.equal(client.hasSession, true);
});

test("code and PIN completions use the correct pending session when separate entry points race", async (context) => {
  const storage = new SessionStorage();
  const calls = recordFetch(context, ({ path, body }) => {
    if (path.endsWith("/code")) return { session_id: body.session_id, code_expires_at: 1_900_000_000_000 };
    if (path.endsWith("/verify")) return { type: "pin_needed", session_id: body.session_id, pin: { type: "enter" } };
    if (path.endsWith("/pin")) return authToken(ids.otherUser, body.session_id);
    if (path === "/v1/identities/me") return signedInUser(ids.otherUser);
    throw new Error("Unexpected request");
  });
  const clinic = createArky(options(storage));
  const parent = createArky({ ...options(storage), createSessionId: () => ids.session });
  await Promise.all([
    parent.auth.requestCode({ space_id: ids.network, identity_scope: network, channel }),
    clinic.auth.requestCode({ space_id: ids.tenant, identity_scope: tenant, channel }),
  ]);
  await assert.rejects(parent.auth.verify({ space_id: ids.tenant, code: "111111" }), { code: "no_session" });
  await assert.rejects(clinic.auth.verify({ space_id: ids.tenant, code: "111111", identity_scope: network }), TypeError);
  await clinic.auth.verify({ space_id: ids.tenant, code: "222222" });
  await parent.auth.verify({ space_id: ids.network, code: "111111" });
  await assert.rejects(clinic.auth.enterPin({ space_id: ids.tenant, pin: "1234", identity_scope: tenant }), TypeError);
  await clinic.auth.enterPin({ space_id: ids.tenant, pin: "1234" });
  assert.equal(clinic.session.identity_id, ids.otherUser);
  assert.equal(parent.session, null);
  assert.deepEqual(calls.slice(0, 5).map(({ body }) => body), [
    { session_id: ids.session, identity_scope: network, channel },
    { session_id: ids.otherSession, identity_scope: tenant, channel },
    { session_id: ids.otherSession, code: "222222" },
    { session_id: ids.session, code: "111111" },
    { session_id: ids.otherSession, pin: "1234" },
  ]);
});

test("a guest upload fallback and newsletter sign-in retain the configured scope", async (context) => {
  const calls = recordFetch(context, ({ path, body }) => {
    if (path.endsWith("/anonymous")) return body.action.type === "create_record"
      ? errorResponse(403, "ANONYMOUS_SESSION.NOT_ALLOWED") : visitorSession();
    if (path.endsWith("/code")) return { session_id: body.session_id, code_expires_at: 1_900_000_000_000 };
    return { id: ids.picked };
  });
  const store = initialize(storefrontIdentity, { ...options(new SessionStorage()), identity_scope: tenant });
  await store.media.create({ id: ids.picked, type: "private", file: new File(["hi"], "hello.pdf", { type: "application/pdf" }) });
  await store.newsletter.requestCode({ contact: { email: channel.email, language: channel.language } });
  assert.deepEqual(calls.map(({ body }) => body instanceof FormData ? "upload" : body), [
    { action: { type: "create_record" }, identity_scope: tenant },
    { action: { type: "start_conversation" }, identity_scope: tenant },
    "upload",
    { session_id: ids.otherSession, channel, identity_scope: tenant },
  ]);
});

test("scope is a fieldless choice at the entry point, with no owner id or arbitrary tag", async (context) => {
  const calls = recordFetch(context, ({ body }) => ({ session_id: body.session_id, code_expires_at: 1_900_000_000_000 }));
  const admin = createArky({ apiUrl });
  const client = createArky(options(new SessionStorage()));
  const input = { space_id: ids.tenant, session_id: ids.session, channel };
  for (const identity_scope of [null, "tenant", {}, { type: "clinic" }, { type: "network", owner_id: ids.tenant }]) {
    await assert.rejects(client.auth.requestCode({ ...input, identity_scope }), TypeError);
    await assert.rejects(async () => client.auth.openAnonymous({ ...input, identity_scope, action }), TypeError);
    await assert.rejects(admin.auth.requestCode({ ...input, identity_scope }), TypeError);
  }
  await admin.auth.requestCode({ ...input, identity_scope: network });
  assert.deepEqual(calls.map(({ body }) => body), [{ session_id: ids.session, identity_scope: network, channel }]);
});

test("explicit scope never adopts a stored deployment-wide token", async (context) => {
  const storage = new SessionStorage();
  storage.setItem(`arky_identity_session:v10:${encodeURIComponent(apiUrl)}`, storedSignedIn());
  const calls = recordFetch(context, () => visitorSession(ids.otherUser));
  const client = createArky(options(storage));
  await client.auth.openAnonymous({ space_id: ids.tenant, action, identity_scope: tenant });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].headers.has("authorization"), false);
  assert.equal(client.session.identity_id, ids.otherUser);
});

test("an active-code refusal at one entry point cannot overwrite or verify a challenge for another scope", async (context) => {
  const storage = new SessionStorage();
  const calls = recordFetch(context, ({ path, body }) => {
    if (body.identity_scope?.type === "tenant") return errorResponse(409, "SIGN_IN.CODE_RECENT");
    if (path.endsWith("/code")) return { session_id: body.session_id, code_expires_at: 1_900_000_000_000 };
    if (path.endsWith("/verify")) return { type: "pin_needed", session_id: body.session_id, pin: { type: "enter" } };
    throw new Error("Unexpected request");
  });
  const shared = initialize(storefrontIdentity, { ...options(storage), identity_scope: network });
  const local = initialize(storefrontIdentity, { ...options(storage), identity_scope: tenant });
  await shared.identity.requestCode({ channel, session_id: ids.session });
  await assert.rejects(local.identity.requestCode({ channel, session_id: ids.otherSession }), { code: "SIGN_IN.CODE_RECENT" });
  await assert.rejects(local.identity.verify({ code: "111111" }), { code: "no_session" });
  await shared.identity.verify({ code: "111111" });
  assert.equal(calls.length, 3);
  assert.deepEqual(calls[2].body, { session_id: ids.session, code: "111111" });
});

test("a late proof cannot replace a newer sign-in request or a completed logout", async (context) => {
  let finish;
  const response = new Promise((resolve) => { finish = resolve; });
  const calls = recordFetch(context, ({ path, body }) => {
    if (path.endsWith("/code")) return { session_id: body.session_id, code_expires_at: 1_900_000_000_000 };
    if (path.endsWith("/verify")) return response;
    throw new Error("Unexpected request");
  });
  const store = initialize(storefrontIdentity, { ...options(new SessionStorage()), identity_scope: tenant });
  await store.identity.requestCode({ channel, session_id: ids.session });
  const late = assert.rejects(store.identity.verify({ code: "111111" }), { code: "session_changed" });
  await store.identity.requestCode({ channel, session_id: ids.otherSession });
  finish({ type: "signed_in", token: authToken(ids.user, ids.session) });
  await late;
  assert.equal(store.arky.session, null);
  await store.identity.logout();
  await assert.rejects(store.identity.verify({ code: "222222" }), { code: "no_session" });
  assert.equal(calls.length, 3);
});

for (const outcome of ["success", "refusal"]) {
  test(`a late guest ${outcome} cannot continue an upload under a new sign-in`, async (context) => {
    const storage = new SessionStorage();
    let finish;
    const waiting = new Promise((resolve) => { finish = resolve; });
    const calls = recordFetch(context, ({ path, body }) => {
      if (path.endsWith("/anonymous")) return waiting;
      if (path.endsWith("/code")) return { session_id: body.session_id, code_expires_at: 1_900_000_000_000 };
      if (path.endsWith("/verify")) return { type: "signed_in", token: authToken(ids.otherUser, body.session_id) };
      if (path === "/v1/identities/me") return signedInUser(ids.otherUser);
      throw new Error("Must not send the visitor's upload");
    });
    const store = initialize(storefrontIdentity, { ...options(storage), identity_scope: tenant });
    const upload = store.media.create({ id: ids.picked, type: "private", file: new File(["hi"], "hello.pdf", { type: "application/pdf" }) });
    const rejected = assert.rejects(upload, { code: "session_changed" });
    await store.identity.requestCode({ channel });
    await store.identity.verify({ code: "111111" });
    finish(outcome === "success" ? visitorSession() : errorResponse(403, "ANONYMOUS_SESSION.NOT_ALLOWED"));
    await rejected;
    assert.equal(store.arky.session.identity_id, ids.otherUser);
    assert.ok(calls.every(({ method }) => method !== "PUT"));
  });
}
