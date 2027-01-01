import assert from "node:assert/strict";
import test from "node:test";

import { createArky, initialize } from "../dist/index.js";
import {
  apiUrl, authToken, cartRecord, errorResponse, fixedIdFactories, ids, recordFetch,
  SessionStorage, signedInUser, storedSignedIn, storefrontIdentity, visitorSession,
} from "./helpers/arky-fixtures.mjs";

const space = { type: "space" };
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
  const local = store(space);
  const buyer = { type: "identity" };
  await Promise.all([
    shared.commerce.cart({ buyer }).create({ id: ids.cart }),
    local.commerce.cart({ buyer }).create({ id: ids.otherCart }),
  ]);
  const starts = calls.filter(({ path }) => path.endsWith("/anonymous"));
  assert.deepEqual(starts.map(({ body }) => body), [{ action, identity_scope: network }, { action, identity_scope: space }]);
  assert.ok(starts.every(({ headers }) => !headers.has("authorization")));
  const carts = calls.filter(({ path }) => path.endsWith("/carts"));
  assert.deepEqual(carts.map(({ headers }) => headers.get("authorization")), ["Bearer shared-guest", "Bearer private-guest"]);
  assert.ok(carts.every(({ body }) => !("identity_scope" in body)));
  const restored = store(space);
  await restored.auth.ensureSession();
  assert.equal(restored.auth.visitorToken, "private-guest");
  assert.equal(store(network).auth.visitorToken, "shared-guest");
  assert.equal(store(undefined).hasSession, false);
  assert.equal(initialize({ ...storefrontIdentity, spaceId: ids.otherSpace }, { ...config, identity_scope: space }).hasSession, false);
  assert.equal(initialize(storefrontIdentity, { ...config, apiUrl: "https://elsewhere.test", identity_scope: space }).hasSession, false);
  assert.equal(calls.length, 4);
});

test("an automatic scope stays isolated by space and cannot use a different scope's guest", async (context) => {
  const storage = new SessionStorage();
  const calls = recordFetch(context, (_, n) => visitorSession(ids.user, ids.session, `guest-${n}`));
  const first = createArky(options(storage));
  const second = createArky(options(storage));
  await first.auth.ensureSession(ids.space, action);
  await second.auth.ensureSession(ids.otherSpace, action);
  await assert.rejects(first.auth.ensureSession(ids.otherSpace, action), contextChanged);
  await assert.rejects(first.space.getSetup({ space_id: ids.otherSpace }), contextChanged);
  const restored = createArky({ ...options(storage), sessionContext: { space_id: ids.space } });
  assert.equal(restored.auth.visitorToken, "guest-1");
  assert.equal(second.auth.visitorToken, "guest-2");
  assert.equal(createArky({ ...options(storage), sessionContext: { space_id: ids.space, identity_scope: space } }).hasSession, false);
  assert.deepEqual(calls.map(({ body }) => body), [{ action }, { action }]);
  assert.ok(calls.every(({ headers }) => !headers.has("authorization")));
});

test("another owner cannot join a pending guest or send a challenge with the first guest's token", async (context) => {
  const storage = new SessionStorage();
  const calls = recordFetch(context, (call) => call.path.endsWith("/anonymous")
    ? visitorSession() : { session_id: call.body.session_id, code_expires_at: 1_900_000_000_000 });
  const client = createArky(options(storage));
  const guest = client.auth.openAnonymous({ space_id: ids.space, identity_scope: network, action });
  await assert.rejects(async () => client.auth.openAnonymous({ space_id: ids.space, identity_scope: space, action }), contextChanged);
  await guest;
  await assert.rejects(client.auth.requestCode({ space_id: ids.space, identity_scope: space, channel, sms_only: false }), contextChanged);
  const other = createArky(options(storage));
  await other.auth.requestCode({ space_id: ids.space, identity_scope: space, channel, sms_only: false });
  assert.equal(calls.length, 2);
  assert.equal(calls[1].headers.has("authorization"), false);
  assert.deepEqual(calls[1].body, { session_id: ids.otherSession, sms_only: false, identity_scope: space, channel });
  assert.equal(client.hasSession, true);
});

test("code and PIN completions use the correct pending session when separate entry points race", async (context) => {
  const storage = new SessionStorage();
  const calls = recordFetch(context, ({ path, body }) => {
    if (path.endsWith("/code")) return { session_id: body.session_id, code_expires_at: 1_900_000_000_000 };
    if (path.endsWith("/verify")) return { type: "pin_needed", session_id: body.session_id, pin: { type: "enter" }, expires_at: 1_900_000_000_000 };
    if (path.endsWith("/pin")) return authToken(ids.otherUser, body.session_id);
    if (path === "/v1/identities/me") return signedInUser(ids.otherUser);
    throw new Error("Unexpected request");
  });
  const clinic = createArky(options(storage));
  const parent = createArky({ ...options(storage), createSessionId: () => ids.session });
  await Promise.all([
    parent.auth.requestCode({ space_id: ids.network, identity_scope: network, channel, sms_only: false }),
    clinic.auth.requestCode({ space_id: ids.space, identity_scope: space, channel, sms_only: false }),
  ]);
  await assert.rejects(parent.auth.verify({ space_id: ids.space, code: "111111" }), { code: "no_session" });
  await assert.rejects(clinic.auth.verify({ space_id: ids.space, code: "111111", identity_scope: network }), TypeError);
  await clinic.auth.verify({ space_id: ids.space, code: "222222" });
  await parent.auth.verify({ space_id: ids.network, code: "111111" });
  await assert.rejects(clinic.auth.enterPin({ space_id: ids.space, pin: "1234", identity_scope: space }), TypeError);
  await clinic.auth.enterPin({ space_id: ids.space, pin: "1234" });
  assert.equal(clinic.session.identity_id, ids.otherUser);
  assert.equal(parent.session, null);
  assert.deepEqual(calls.slice(0, 5).map(({ body }) => body), [
    { session_id: ids.session, sms_only: false, identity_scope: network, channel },
    { session_id: ids.otherSession, sms_only: false, identity_scope: space, channel },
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
  const store = initialize(storefrontIdentity, { ...options(new SessionStorage()), identity_scope: space });
  await store.media.create({ id: ids.picked, type: "private", file: new File(["hi"], "hello.pdf", { type: "application/pdf" }) });
  await store.newsletter.requestCode({ contact: { email: channel.email, language: channel.language } });
  assert.deepEqual(calls.map(({ body }) => body instanceof FormData ? "upload" : body), [
    { action: { type: "create_record" }, identity_scope: space },
    { action: { type: "start_conversation" }, identity_scope: space },
    "upload",
    { session_id: ids.otherSession, channel, sms_only: false, identity_scope: space },
  ]);
});

test("scope is a fieldless choice at the entry point, with no owner id or arbitrary tag", async (context) => {
  const calls = recordFetch(context, ({ body }) => ({ session_id: body.session_id, code_expires_at: 1_900_000_000_000 }));
  const admin = createArky({ apiUrl });
  const client = createArky(options(new SessionStorage()));
  const input = { space_id: ids.space, session_id: ids.session, channel, sms_only: false };
  for (const identity_scope of [null, "space", {}, { type: "clinic" }, { type: "network", owner_id: ids.space }]) {
    await assert.rejects(client.auth.requestCode({ ...input, identity_scope }), TypeError);
    await assert.rejects(async () => client.auth.openAnonymous({ ...input, identity_scope, action }), TypeError);
    await assert.rejects(admin.auth.requestCode({ ...input, identity_scope }), TypeError);
  }
  await admin.auth.requestCode({ ...input, identity_scope: network });
  assert.deepEqual(calls.map(({ body }) => body), [{ session_id: ids.session, sms_only: false, identity_scope: network, channel }]);
});

test("explicit scope never adopts a stored deployment-wide token", async (context) => {
  const storage = new SessionStorage();
  storage.setItem(`arky_identity_session:v10:${encodeURIComponent(apiUrl)}`, storedSignedIn());
  const calls = recordFetch(context, () => visitorSession(ids.otherUser));
  const client = createArky(options(storage));
  await client.auth.openAnonymous({ space_id: ids.space, action, identity_scope: space });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].headers.has("authorization"), false);
  assert.equal(client.session.identity_id, ids.otherUser);
});

test("an active-code refusal at one entry point cannot overwrite or verify a challenge for another scope", async (context) => {
  const storage = new SessionStorage();
  const calls = recordFetch(context, ({ path, body }) => {
    if (body.identity_scope?.type === "space") return errorResponse(409, "SIGN_IN.CODE_RECENT");
    if (path.endsWith("/code")) return { session_id: body.session_id, code_expires_at: 1_900_000_000_000 };
    if (path.endsWith("/verify")) return { type: "pin_needed", session_id: body.session_id, pin: { type: "enter" }, expires_at: 1_900_000_000_000 };
    throw new Error("Unexpected request");
  });
  const shared = initialize(storefrontIdentity, { ...options(storage), identity_scope: network });
  const local = initialize(storefrontIdentity, { ...options(storage), identity_scope: space });
  await shared.auth.requestCode({ channel, session_id: ids.session, sms_only: false });
  await assert.rejects(local.auth.requestCode({ channel, session_id: ids.otherSession, sms_only: false }), { code: "SIGN_IN.CODE_RECENT" });
  await assert.rejects(local.auth.verify({ code: "111111" }), { code: "no_session" });
  await shared.auth.verify({ code: "111111" });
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
  const store = initialize(storefrontIdentity, { ...options(new SessionStorage()), identity_scope: space });
  await store.auth.requestCode({ channel, session_id: ids.session, sms_only: false });
  const late = assert.rejects(store.auth.verify({ code: "111111" }), { code: "session_changed" });
  await store.auth.requestCode({ channel, session_id: ids.otherSession, sms_only: false });
  finish({ type: "signed_in", token: authToken(ids.user, ids.session) });
  await late;
  assert.equal(store.arky.session, null);
  await store.auth.logout();
  await assert.rejects(store.auth.verify({ code: "222222" }), { code: "no_session" });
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
    const store = initialize(storefrontIdentity, { ...options(storage), identity_scope: space });
    const upload = store.media.create({ id: ids.picked, type: "private", file: new File(["hi"], "hello.pdf", { type: "application/pdf" }) });
    const rejected = assert.rejects(upload, { code: "session_changed" });
    await store.auth.requestCode({ channel, sms_only: false });
    await store.auth.verify({ code: "111111" });
    finish(outcome === "success" ? visitorSession() : errorResponse(403, "ANONYMOUS_SESSION.NOT_ALLOWED"));
    await rejected;
    assert.equal(store.arky.session.identity_id, ids.otherUser);
    assert.ok(calls.every(({ method }) => method !== "PUT"));
  });
}
