import assert from "node:assert/strict";
import test from "node:test";

import { createStorefront } from "../dist/storefront.js";
import {
  accessToken,
  apiUrl,
  emailSession,
  errorResponse,
  idFactories,
  ids,
  jsonResponse,
  marketRecord,
  recordFetch,
  refreshToken,
  SessionStorage,
  sessionResult,
  signedInEmail,
  storefrontIdentity,
  visitorStorage,
} from "./helpers/arky-fixtures.mjs";

const guardianId = ids.user;
const personId = ids.otherUser;
const keyId = ids.picked;
const keyToken = `user_guardian_key_${"g".repeat(64)}`;
const storageKey = `arky_user_session:v6:${encodeURIComponent(apiUrl)}:${ids.tenant}:${ids.channel}`;

function personRecord(id = personId, overrides = {}) {
  return {
    id,
    tenant_id: ids.tenant,
    type: { type: "tenant_user", logins: [{ type: "guardian", identity_id: guardianId, since: 1_700_000_000_000 }] },
    name: { first_name: "Emin", last_name: "Hodžić" },
    contacts: [],
    addresses: [],
    default_shipping_address_id: null,
    default_billing_address_id: null,
    profile: [],
    created_at: 1_700_000_000_000,
    updated_at: 1_700_000_000_000,
    ...overrides,
  };
}

function keySession(overrides = {}) {
  return {
    type: "tenant_user_guardian_key",
    id: keyId,
    identity_id: personId,
    guardian_identity_id: guardianId,
    status: { type: "active" },
    access_token: keyToken,
    ...overrides,
  };
}

function keyAnswer() {
  return { user: personRecord(), session: keySession() };
}

function guardianStorage(key = null) {
  return new SessionStorage(JSON.stringify({ version: 6, ...sessionResult(guardianId, emailSession(guardianId)), guardian_key: key }));
}

function client(storage) {
  return createStorefront(storefrontIdentity, { ...idFactories, apiUrl, locale: "bs", sessionStorage: storage });
}

function stored(storage) {
  return JSON.parse(storage.getItem(storageKey));
}

function sent(calls) {
  return calls.map((call) => [call.method, call.path, call.query, call.body, call.headers.get("authorization")]);
}

test("a guardian opens a person's key with its own session, and the site's calls then act for that person", async (context) => {
  const storage = guardianStorage();
  const storefront = client(storage);
  const read = {
    user: personRecord(personId, { updated_at: 1_700_000_000_002 }),
    session: {
      id: keyId,
      tenant_id: ids.tenant,
      identity_id: personId,
      last_seen_at: 1_700_000_000_002,
      created_at: 1_700_000_000_001,
      updated_at: 1_700_000_000_002,
      type: { type: "tenant_user_guardian_key", guardian_identity_id: guardianId },
      status: { type: "active" },
    },
  };
  const page = { items: [{ id: personId, name: { first_name: "Emin", last_name: "Hodžić" }, since: 1_700_000_000_000 }], cursor: null };
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith("/keys")) return keyAnswer();
    if (call.path === "/v1/storefront/user/me/guarded") return page;
    return read;
  });

  assert.deepEqual(await storefront.user.guardian.openKey({ identity_id: personId, id: keyId }), keyAnswer());
  assert.deepEqual(storefront.session, {
    user: personRecord(),
    id: keyId,
    type: "tenant_user_guardian_key",
    status: { type: "active" },
    guardian_identity_id: guardianId,
    signed_in_with: null,
  });
  assert.equal(storefront.guardian.type, "tenant_user_signed_in_by_email");
  assert.equal(storefront.guardian.user.id, guardianId);
  assert.deepEqual(storefront.guardian.signed_in_with, { type: "email", email: signedInEmail });

  await storefront.user.getMe();
  assert.deepEqual(await storefront.user.guardian.findPeople({ limit: 10 }), page);

  assert.deepEqual(sent(calls), [
    ["POST", `/v1/storefront/user/me/guarded/${personId}/keys`, {}, { id: keyId }, `Bearer ${accessToken}`],
    ["GET", "/v1/storefront/user/me", {}, null, `Bearer ${keyToken}`],
    ["GET", "/v1/storefront/user/me/guarded", { limit: "10" }, null, `Bearer ${accessToken}`],
  ]);
  assert.deepEqual(storefront.session.user, read.user);
  const value = stored(storage);
  assert.equal(value.version, 6);
  assert.equal(value.session.identity_id, guardianId);
  assert.deepEqual(value.guardian_key, { user: read.user, session: keySession() });
  const reopened = client(storage);
  assert.equal(reopened.session.type, "tenant_user_guardian_key");
  assert.equal(reopened.guardian.user.id, guardianId);
});

test("closing the key goes with the guardian's own token, and the site acts for the guardian again", async (context) => {
  const storage = guardianStorage(keyAnswer());
  const storefront = client(storage);
  const calls = recordFetch(context, () => ({ removed: true }));

  await storefront.user.guardian.closeKey();
  await storefront.user.guardian.closeKey();

  assert.deepEqual(sent(calls), [
    ["DELETE", `/v1/storefront/user/me/guarded/keys/${keyId}`, {}, null, `Bearer ${accessToken}`],
  ]);
  assert.equal(storefront.session.type, "tenant_user_signed_in_by_email");
  assert.equal(storefront.session.user.id, guardianId);
  assert.equal(storefront.guardian, null);
  assert.equal(stored(storage).guardian_key, null);
});

test("a key whose close request fails is dropped all the same, so the site never keeps acting for the person", async (context) => {
  const storefront = client(guardianStorage(keyAnswer()));
  recordFetch(context, () => {
    throw new TypeError("Lost response");
  });

  await assert.rejects(storefront.user.guardian.closeKey(), { code: "network" });
  assert.equal(storefront.session.type, "tenant_user_signed_in_by_email");
  assert.equal(storefront.guardian, null);
});

test("a refused key is dropped and the request is never sent again as the guardian", async (context) => {
  const storage = guardianStorage(keyAnswer());
  const storefront = client(storage);
  const calls = recordFetch(context, () => errorResponse(401, "GENERAL.UNAUTHENTICATED", "Unauthenticated"));

  await assert.rejects(storefront.user.getMe(), { statusCode: 401, code: "GENERAL.UNAUTHENTICATED" });
  assert.deepEqual(sent(calls), [["GET", "/v1/storefront/user/me", {}, null, `Bearer ${keyToken}`]]);
  assert.equal(storefront.session.type, "tenant_user_signed_in_by_email");
  assert.equal(storefront.session.user.id, guardianId);
  assert.equal(storefront.guardian, null);
  assert.equal(stored(storage).guardian_key, null);
});

test("guardian calls need the guardian's own sign-in, so a visitor and an empty client send nothing", async (context) => {
  const calls = recordFetch(context, () => ({}));
  for (const storefront of [client(visitorStorage()), client(new SessionStorage())]) {
    await assert.rejects(async () => storefront.user.guardian.findPeople(), { code: "no_session" });
    await assert.rejects(async () => storefront.user.guardian.openKey({ identity_id: personId, id: keyId }), { code: "no_session" });
    await assert.rejects(async () => storefront.user.guardian.remove({ identity_id: personId }), { code: "no_session" });
  }
  assert.equal(calls.length, 0);
});

test("a key's id and person are canonical ids picked by the app, checked before any request", async (context) => {
  const storefront = client(guardianStorage());
  const calls = recordFetch(context, () => keyAnswer());
  for (const params of [{ identity_id: personId }, { identity_id: "person", id: keyId }, { identity_id: personId, id: keyId.toUpperCase() }]) {
    await assert.rejects(async () => storefront.user.guardian.openKey(params), { name: "TypeError" });
  }
  assert.equal(calls.length, 0);
});

test("a key answer for another person, another tenant or another guardian is refused, and the guardian's session stays", async (context) => {
  const answers = [
    { user: personRecord(ids.member), session: keySession({ identity_id: ids.member }) },
    { user: personRecord(personId, { tenant_id: ids.otherTenant }), session: keySession() },
    { user: personRecord(), session: keySession({ guardian_identity_id: ids.member }) },
    { user: personRecord(), session: keySession({ access_token: `user_tenant_key_${"k".repeat(64)}` }) },
    { user: personRecord(), session: emailSession(personId) },
  ];
  const storage = guardianStorage();
  const storefront = client(storage);
  recordFetch(context, (_call, count) => answers[count - 1]);

  for (let index = 0; index < answers.length; index += 1) {
    await assert.rejects(storefront.user.guardian.openKey({ identity_id: personId, id: keyId }), { code: "answer_mismatch" });
    assert.equal(storefront.session.type, "tenant_user_signed_in_by_email");
    assert.equal(storefront.guardian, null);
  }
  assert.equal(stored(storage).guardian_key, null);
});

test("opening a key for another person replaces the open one", async (context) => {
  const storefront = client(guardianStorage(keyAnswer()));
  const otherKeyId = ids.packageItem;
  const answer = {
    user: personRecord(ids.member),
    session: keySession({ id: otherKeyId, identity_id: ids.member, access_token: `user_guardian_key_${"h".repeat(64)}` }),
  };
  const read = {
    user: answer.user,
    session: {
      id: otherKeyId,
      tenant_id: ids.tenant,
      identity_id: ids.member,
      last_seen_at: 1_700_000_000_002,
      created_at: 1_700_000_000_001,
      updated_at: 1_700_000_000_002,
      type: { type: "tenant_user_guardian_key", guardian_identity_id: guardianId },
      status: { type: "active" },
    },
  };
  const calls = recordFetch(context, (call) => (call.method === "POST" ? answer : read));

  await storefront.user.guardian.openKey({ identity_id: ids.member, id: otherKeyId });
  await storefront.user.getMe();

  assert.equal(storefront.session.id, otherKeyId);
  assert.equal(storefront.session.user.id, ids.member);
  assert.deepEqual(sent(calls).map((call) => call.at(-1)), [`Bearer ${accessToken}`, `Bearer user_guardian_key_${"h".repeat(64)}`]);
});

test("the guardian leaving the person its key acts for drops the key; leaving someone else keeps it", async (context) => {
  const storefront = client(guardianStorage(keyAnswer()));
  const calls = recordFetch(context, () => ({ removed: true }));

  assert.deepEqual(await storefront.user.guardian.remove({ identity_id: ids.member }), { removed: true });
  assert.equal(storefront.session.type, "tenant_user_guardian_key");
  assert.deepEqual(await storefront.user.guardian.remove({ identity_id: personId }), { removed: true });
  assert.equal(storefront.session.type, "tenant_user_signed_in_by_email");

  assert.deepEqual(sent(calls), [
    ["DELETE", `/v1/storefront/user/me/guarded/${ids.member}`, {}, null, `Bearer ${accessToken}`],
    ["DELETE", `/v1/storefront/user/me/guarded/${personId}`, {}, null, `Bearer ${accessToken}`],
  ]);
});

test("signing out with a key open ends the guardian's own session and forgets both", async (context) => {
  const storage = guardianStorage(keyAnswer());
  const storefront = client(storage);
  const calls = recordFetch(context, () => jsonResponse(undefined, 204));

  assert.deepEqual(await storefront.user.logout(), { type: "revoked", session_id: ids.session });
  assert.deepEqual(sent(calls), [["POST", "/v1/storefront/user/logout", {}, null, `Bearer ${accessToken}`]]);
  assert.equal(storefront.session, null);
  assert.equal(storefront.guardian, null);
  assert.equal(storage.getItem(storageKey), null);
});

test("a refresh of the guardian's own session keeps the key, which the Server moves to the new session", async (context) => {
  const storefront = client(guardianStorage(keyAnswer()));
  const nextAccess = `user_access_${"n".repeat(64)}`;
  const refreshed = emailSession(guardianId, ids.otherSession, { access_token: nextAccess, refresh_token: `user_refresh_${"n".repeat(64)}` });
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/storefront/user/refresh") return sessionResult(guardianId, refreshed);
    if (call.headers.get("authorization") === `Bearer ${accessToken}`) return errorResponse(401, "GENERAL.UNAUTHENTICATED", "Expired");
    return { items: [], cursor: null };
  });

  assert.deepEqual(await storefront.user.guardian.findPeople(), { items: [], cursor: null });

  assert.deepEqual(sent(calls), [
    ["GET", "/v1/storefront/user/me/guarded", {}, null, `Bearer ${accessToken}`],
    ["POST", "/v1/storefront/user/refresh", {}, { session_id: ids.otherSession, refresh_token: refreshToken }, null],
    ["GET", "/v1/storefront/user/me/guarded", {}, null, `Bearer ${nextAccess}`],
  ]);
  assert.equal(storefront.session.type, "tenant_user_guardian_key");
  assert.equal(storefront.session.id, keyId);
  assert.equal(storefront.guardian.id, ids.otherSession);
});

test("a tenant key of another person drops the guardian's key", () => {
  const storage = guardianStorage(keyAnswer());
  const storefront = client(storage);
  const tenantKey = {
    user: personRecord(ids.member, { type: { type: "tenant_user", logins: [{ type: "network", since: 1_700_000_000_000 }] } }),
    session: {
      type: "network_user_tenant_key",
      id: ids.otherSession,
      identity_id: ids.member,
      status: { type: "active" },
      access_token: `user_tenant_key_${"k".repeat(64)}`,
    },
  };

  storefront.user.useTenantKey(tenantKey);

  assert.equal(storefront.session.type, "network_user_tenant_key");
  assert.equal(storefront.session.user.id, ids.member);
  assert.equal(storefront.guardian, null);
  assert.equal(stored(storage).guardian_key, null);
});

test("a call the key may not make keeps the Server's refusal and the key", async (context) => {
  const storefront = client(guardianStorage(keyAnswer()));
  const login = { type: "guardian", identity_id: guardianId };
  const calls = recordFetch(context, () =>
    errorResponse(403, "USER_GUARDIAN.KEY_NOT_ALLOWED", "A guardian's key can't do this; sign in as yourself"),
  );

  await assert.rejects(storefront.user.removeLogin({ login }), { statusCode: 403, code: "USER_GUARDIAN.KEY_NOT_ALLOWED" });
  assert.deepEqual(sent(calls), [["DELETE", "/v1/storefront/user/me/logins", {}, { login }, `Bearer ${keyToken}`]]);
  assert.equal(storefront.session.type, "tenant_user_guardian_key");
});

test("a kept key that no longer names the kept guardian is not read back", () => {
  const storage = new SessionStorage(
    JSON.stringify({
      version: 6,
      ...sessionResult(guardianId, emailSession(guardianId)),
      guardian_key: { user: personRecord(), session: keySession({ guardian_identity_id: ids.member }) },
    }),
  );
  assert.equal(client(storage).session, null);
});

test("a setup read the key began and Arky refused is not handed to the guardian's reload, which reads with its own session", async (context) => {
  const setup = { name: "Klinika", timezone: "Europe/Sarajevo", languages: ["bs"], payment_options: [] };
  const storefront = client(guardianStorage(keyAnswer()));
  const calls = recordFetch(context, (call) =>
    call.headers.get("authorization") === `Bearer ${keyToken}` ? errorResponse(401, "GENERAL.UNAUTHENTICATED", "Unauthenticated") : setup,
  );
  let reload = null;
  storefront.onAuthStateChanged((session) => {
    if (session?.type !== "tenant_user_signed_in_by_email") return;
    reload ??= storefront.getSetup().then(
      (value) => ({ value }),
      (error) => ({ refused: error.code }),
    );
  });

  await assert.rejects(storefront.getSetup(), { statusCode: 401, code: "GENERAL.UNAUTHENTICATED" });
  assert.notEqual(reload, null);
  assert.deepEqual(await reload, { value: setup });
  assert.deepEqual(await storefront.getSetup(), setup);
  assert.equal(storefront.guardian, null);
  assert.deepEqual(sent(calls), [
    ["GET", "/v1/storefront", {}, null, `Bearer ${keyToken}`],
    ["GET", "/v1/storefront", {}, null, `Bearer ${accessToken}`],
  ]);
});

test("a setup answer for the key that arrives after the key closed is not kept as the guardian's setup", async (context) => {
  const keySetup = { name: "Za Emina", timezone: "Europe/Sarajevo", languages: ["bs"], payment_options: [] };
  const ownSetup = { name: "Za staratelja", timezone: "Europe/Sarajevo", languages: ["bs"], payment_options: [] };
  let releaseKeyRead;
  const keyRead = new Promise((resolve) => {
    releaseKeyRead = resolve;
  });
  const storefront = client(guardianStorage(keyAnswer()));
  const calls = recordFetch(context, async (call) => {
    if (call.method === "DELETE") return { removed: true };
    if (call.headers.get("authorization") !== `Bearer ${keyToken}`) return ownSetup;
    await keyRead;
    return keySetup;
  });

  const keyCall = storefront.getSetup();
  await new Promise((resolve) => setImmediate(resolve));
  await storefront.user.guardian.closeKey();
  releaseKeyRead();
  assert.deepEqual(await keyCall, keySetup);
  assert.deepEqual(await storefront.getSetup(), ownSetup);
  assert.deepEqual(await storefront.getSetup(), ownSetup);
  assert.deepEqual(sent(calls), [
    ["GET", "/v1/storefront", {}, null, `Bearer ${keyToken}`],
    ["DELETE", `/v1/storefront/user/me/guarded/keys/${keyId}`, {}, null, `Bearer ${accessToken}`],
    ["GET", "/v1/storefront", {}, null, `Bearer ${accessToken}`],
  ]);
});

test("a market read the key began is neither handed to the guardian's own session nor kept for it", async (context) => {
  const keyMarket = marketRecord("bih", { payment_option_ids: [] });
  const ownMarket = marketRecord("bih");
  let releaseKeyRead;
  const keyRead = new Promise((resolve) => {
    releaseKeyRead = resolve;
  });
  const storefront = createStorefront(storefrontIdentity, {
    ...idFactories,
    apiUrl,
    locale: "bs",
    market: "bih",
    sessionStorage: guardianStorage(keyAnswer()),
  });
  const calls = recordFetch(
    context,
    async (call) => {
      if (call.method === "DELETE") return { removed: true };
      if (call.headers.get("authorization") !== `Bearer ${keyToken}`) return ownMarket;
      await keyRead;
      return keyMarket;
    },
    { answerMarkets: false },
  );

  const keyCall = storefront.tenant.market.getCurrent();
  await new Promise((resolve) => setImmediate(resolve));
  await storefront.user.guardian.closeKey();
  const ownCall = storefront.tenant.market.getCurrent();
  releaseKeyRead();
  assert.deepEqual(await keyCall, keyMarket);
  assert.deepEqual(await ownCall, ownMarket);
  assert.deepEqual(await storefront.tenant.market.getCurrent(), ownMarket);
  assert.deepEqual(sent(calls), [
    ["GET", "/v1/storefront/markets/by-key/bih", {}, null, `Bearer ${keyToken}`],
    ["DELETE", `/v1/storefront/user/me/guarded/keys/${keyId}`, {}, null, `Bearer ${accessToken}`],
    ["GET", "/v1/storefront/markets/by-key/bih", {}, null, `Bearer ${accessToken}`],
  ]);
});
