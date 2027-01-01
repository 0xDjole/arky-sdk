import assert from "node:assert/strict";
import test from "node:test";

import { createArky, initialize } from "../dist/index.js";
import {
  accessToken, apiUrl, authToken, errorResponse, fixedIdFactories, ids, recordFetch,
  signedInStorage, signedInUser, storedSignedIn, storefrontIdentity,
} from "./helpers/arky-fixtures.mjs";

const storageKey = `arky_identity_session:v10:${encodeURIComponent(apiUrl)}:${ids.space}:auto`;
const expired = () => errorResponse(401, "GENERAL.UNAUTHENTICATED", "Expired");
const options = (sessionStorage = signedInStorage()) => ({ ...fixedIdFactories, apiUrl, sessionStorage, sessionContext: { space_id: ids.space } });
const setupTarget = { space_id: ids.space };
const setup = (key) => ({ key, payment_options: [], sign_in: [] });
const changed = { code: "session_changed" };

test("per-request headers never choose a bearer or a represented identity, including on Admin", async (context) => {
  const calls = recordFetch(context, () => ({}));
  const headers = { aUtHoRiZaTiOn: "Bearer caller", "x-Arky-Act-as": ids.otherUser, "X-Trace": "ok" };
  const apiToken = `arky_api_${"a".repeat(43)}`;
  await createArky({ apiUrl, apiToken }).me.getMe({ headers });
  await createArky({ apiUrl, ...fixedIdFactories }).space.getSetup(setupTarget, { headers });
  const client = createArky(options());
  client.setActAs(ids.member);
  await client.space.getSetup(setupTarget, { headers });
  assert.deepEqual(calls.map(({ headers }) => [
    headers.get("authorization"), headers.get("x-arky-act-as"), headers.get("x-trace"),
  ]), [[`Bearer ${apiToken}`, null, "ok"], [null, null, "ok"], [`Bearer ${accessToken}`, ids.member, "ok"]]);
});

test("a late successful page is rejected even if a replacement identity has the same session id", async (context) => {
  const storage = signedInStorage();
  const client = createArky(options(storage));
  client.setActAs(ids.member);
  const calls = recordFetch(context, () => {
    storage.setItem(storageKey, storedSignedIn(ids.otherUser, ids.session));
    return { items: ["private"], cursor: null };
  });
  await assert.rejects(client.me.findBookings({ space_id: ids.space, index: "my-bookings", limit: 10 }), changed);
  assert.equal(calls.length, 1);
  assert.equal(client.actAs, null);
  assert.equal(client.session.identity_id, ids.otherUser);
});

test("a delegation change during refresh prevents replay even after returning to the original subject", async (context) => {
  const client = createArky(options());
  client.setActAs(ids.member);
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/auth/refresh") {
      client.setActAs(null);
      client.setActAs(ids.member);
      return authToken(ids.user, ids.session, { access_token: "rotated" });
    }
    return expired();
  });
  await assert.rejects(client.me.findBookings({ space_id: ids.space, index: "my-bookings", limit: 10 }), changed);
  assert.deepEqual(calls.map(({ path }) => path), ["/v1/identities/me/bookings/query", "/v1/auth/refresh"]);
  assert.equal(client.session.identity_id, ids.user);
});

test("a simultaneous refresh of the same actor and session permits exactly one retry", async (context) => {
  const storage = signedInStorage();
  const client = createArky(options(storage));
  client.setActAs(ids.member);
  const calls = recordFetch(context, () => {
    const next = JSON.parse(storedSignedIn());
    next.session.token.access_token = "rotated";
    storage.setItem(storageKey, JSON.stringify(next));
    return expired();
  });
  await assert.rejects(client.me.findBookings({ space_id: ids.space, index: "my-bookings", limit: 10 }), { code: "GENERAL.UNAUTHENTICATED" });
  assert.deepEqual(calls.map(({ headers }) => [headers.get("authorization"), headers.get("x-arky-act-as")]), [
    [`Bearer ${accessToken}`, ids.member], ["Bearer rotated", ids.member],
  ]);
});

test("a refresh cannot replace the actor even with the expected session id", async (context) => {
  const client = createArky(options());
  const calls = recordFetch(context, (call) => call.path === "/v1/auth/refresh" ? authToken(ids.otherUser) : expired());
  await assert.rejects(client.me.findBookings({ space_id: ids.space, index: "my-bookings", limit: 10 }), { code: "answer_mismatch" });
  assert.equal(client.session.identity_id, ids.user);
  assert.equal(calls.length, 2);
});

test("a store drops cached and pending setup when the represented identity changes", async (context) => {
  let release;
  const waiting = new Promise((resolve) => { release = resolve; });
  const calls = recordFetch(context, (_, n) => n === 1 ? waiting : setup("setup-" + n));
  const store = initialize(storefrontIdentity, options());
  const pending = assert.rejects(store.space.load(), changed);
  store.arky.setActAs(ids.member);
  assert.ok(calls[0].signal.aborted);
  assert.deepEqual(await store.space.load(), setup("setup-2"));
  release(setup("old-setup"));
  await pending;
  assert.deepEqual(store.setup.get(), setup("setup-2"));
  store.setActAs(null);
  assert.equal(store.setup.get(), null);
  assert.deepEqual(await store.space.load(), setup("setup-3"));
  assert.deepEqual(calls.map(({ headers }) => headers.get("x-arky-act-as")), [null, ids.member, null]);
});

test("a late logout cannot clear a newer sign-in", async (context) => {
  const storage = signedInStorage();
  const client = createArky(options(storage));
  recordFetch(context, () => {
    storage.setItem(storageKey, storedSignedIn(ids.otherUser, ids.otherSession));
    return true;
  });
  await client.auth.logout();
  assert.equal(client.session.id, ids.otherSession);
});

test("support streaming rejects a cross-account retry and discards forged delegation headers", async (context) => {
  const storage = signedInStorage();
  const client = createArky(options(storage));
  const calls = recordFetch(context, () => {
    storage.setItem(storageKey, storedSignedIn(ids.otherUser, ids.otherSession));
    return expired();
  });
  await assert.rejects(client.support.inboxConversation.streamMessage(
    { space_id: ids.space, conversation_id: ids.cart, id: ids.picked, text: "hi" },
    { headers: { "x-arky-act-as": ids.otherUser, authorization: "Bearer forged" } },
  ), changed);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].headers.get("x-arky-act-as"), null);
  assert.equal(calls[0].headers.get("authorization"), `Bearer ${accessToken}`);
});

test("read-only POSTs skip write callbacks on both a page and a refusal", async (context) => {
  const admin = createArky({ apiUrl, apiToken: `arky_api_${"a".repeat(43)}` });
  const seen = [];
  const callbacks = { onSuccess: () => seen.push("ok"), onError: () => seen.push("refused") };
  const params = { space_id: ids.space, id: ids.cart, language: "en" };
  recordFetch(context, (_, n) => n === 1 ? {} : errorResponse(403, "GENERAL.UNAUTHORIZED"));
  await admin.commerce.cart.quote(params, callbacks);
  await assert.rejects(admin.commerce.cart.quote(params, callbacks), { code: "GENERAL.UNAUTHORIZED" });
  assert.deepEqual(seen, []);
});

test("signing in as B while A's setup is pending gives B a separate request and rejects A's late result", async (context) => {
  let finish;
  const pending = new Promise((resolve) => { finish = resolve; });
  const client = createArky(options());
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith("/auth/code")) return { session_id: call.body.session_id, code_expires_at: 1_900_000_000_000 };
    if (call.path.endsWith("/auth/verify")) {
      const token = authToken(ids.otherUser, call.body.session_id, { access_token: "account-B" });
      return { type: "signed_in", token };
    }
    if (call.path === "/v1/identities/me") return signedInUser(ids.otherUser);
    return call.headers.get("authorization") === "Bearer account-B" ? setup("b") : pending;
  });
  const first = assert.rejects(client.space.getSetup(setupTarget), changed);
  const channel = { type: "email", email: "user@example.test", language: "en" };
  await client.auth.requestCode({ ...setupTarget, channel, sms_only: false });
  await client.auth.verify({ ...setupTarget, code: "111111" });
  assert.equal(client.session.identity_id, ids.otherUser);
  assert.deepEqual(await client.space.getSetup(setupTarget), setup("b"));
  finish(setup("a"));
  await first;
  assert.deepEqual(await client.space.getSetup(setupTarget), setup("b"));
  assert.equal(calls.filter((call) => call.path.endsWith("/setup")).length, 2);
});
