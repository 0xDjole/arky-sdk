import assert from "node:assert/strict";
import test from "node:test";

import { createArky } from "../dist/index.js";
import {
  errorResponse,
  ids,
  idFactories,
  recordFetch,
  serverSession,
  signedInEmail,
  signedInStorage,
  signedInUser,
  visitorStorage,
} from "./helpers/arky-fixtures.mjs";

const baseUrl = "https://user-contracts.test";
const spaceId = ids.space;
const identityId = ids.user;
const base = `/v1/spaces/${spaceId}/identities/${identityId}`;
const mePath = "/v1/identities/me";
const mediaId = "2d7c4e91-5b38-4a06-8f2e-9c1b3d5a7e60";
const contactsPath = `/v1/spaces/${spaceId}/identities/me/contacts`;
const signedInSession = serverSession(identityId, ids.session, { type: "email", email: signedInEmail });

function admin() {
  return createArky({ apiUrl: baseUrl, apiToken: `arky_api_${"t".repeat(43)}` });
}

function clientFor(sessionStorage) {
  return createArky({ ...idFactories, apiUrl: baseUrl, sessionStorage });
}

test("Admin can filter by verification independently of a contact search and page with the returned cursor", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: null }));
  await admin().identities.find({ space_id: spaceId, index: "identities", query: "ana@example.test", type: "anonymous", has_contact: true, limit: 10, cursor: "next" });
  await admin().identities.find({ space_id: spaceId, index: "identities", query: "+38761222333", type: "verified" });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${spaceId}/identities/query`, { index: "identities", query: "ana@example.test", type: "anonymous", has_contact: true, limit: 10, cursor: "next" }],
    ["POST", `/v1/spaces/${spaceId}/identities/query`, { index: "identities", query: "+38761222333", type: "verified" }],
  ]);
});

test("Admin identity commands create under the app's id, update and merge by version, and add and remove a channel by its address", async (context) => {
  const calls = recordFetch(context, () => ({ id: identityId }));
  const identities = admin().identities;
  const addresses = [{ id: ids.picked, type: "saved", address: { name: "Ana", company: null, street1: "Main 1", street2: null, city: "Sarajevo", state: null, postal_code: "71000", country: "BA", phone: null, email: null } }];
  const channels = [{ type: "phone", number: "+38761222333", language: "bs" }, { type: "email", email: "ana@example.test", language: "en" }];
  await identities.create({ space_id: spaceId, id: identityId, channels });
  await identities.update({ space_id: spaceId, id: identityId, expected_updated_at: 2, addresses });
  await identities.addChannel({ space_id: spaceId, identity_id: identityId, expected_updated_at: 3, channel: { type: "phone", number: "+38761222333", language: "bs" } });
  await identities.removeChannel({ space_id: spaceId, identity_id: identityId, expected_updated_at: 5, channel: { type: "phone", number: "+38761222333" } });
  await identities.erase({ space_id: spaceId, id: identityId, expected_updated_at: 6 });
  await identities.merge({ space_id: spaceId, id: identityId, source_identity_id: ids.otherUser, expected_updated_at: 7 });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${spaceId}/identities`, { id: identityId, channels }],
    ["PATCH", base, { expected_updated_at: 2, addresses }],
    ["POST", `${base}/channels`, { expected_updated_at: 3, contact: { type: "phone", number: "+38761222333", language: "bs" } }],
    ["POST", `${base}/channels/remove`, { expected_updated_at: 5, address: { type: "phone", number: "+38761222333" } }],
    ["POST", `${base}/erase`, { expected_updated_at: 6 }],
    ["POST", `${base}/merge`, { source_identity_id: ids.otherUser, expected_updated_at: 7 }],
  ]);
  await assert.rejects(async () => identities.create({ space_id: spaceId, id: "ana", channels }), TypeError);
  await assert.rejects(async () => identities.merge({ space_id: spaceId, id: identityId, source_identity_id: "other", expected_updated_at: 7 }), TypeError);
  assert.equal(calls.length, 6);
  for (const removed of ["updateChannel", "addGuardian", "inviteContact", "addContact", "findInvites"]) assert.equal(removed in identities, false, removed);
});

test("a signed-in identity proves a new channel and the client keeps the identity it reads back", async (context) => {
  const added = { type: "email", email: "added@example.test", language: "bs" };
  const me = signedInUser(identityId);
  me.type.channels.push({ type: "email", email: added.email, language: "bs", since: 1, last_used_at: 1 });
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/auth/channels/code") return { channel: { type: "email", email: added.email }, code_expires_at: 900 };
    if (call.path === "/v1/auth/channels/verify") return signedInSession;
    if (call.path === mePath) return me;
    return errorResponse(404, "GENERAL.NOT_FOUND", "Not found");
  });
  const client = clientFor(signedInStorage());
  await client.auth.channel.requestCode({ channel: added });
  const read = await client.auth.channel.verify({ channel: { type: "email", email: added.email }, code: "123456" });
  assert.equal(read.type.channels.length, 2);
  assert.equal(client.session.identity.type.channels.length, 2);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", "/v1/auth/channels/code", { channel: added }],
    ["POST", "/v1/auth/channels/verify", { channel: { type: "email", email: added.email }, code: "123456" }],
    ["GET", mePath, null],
  ]);
});

test("a signed-in identity saves its addresses with its profile", async (context) => {
  const addresses = [{ id: ids.picked, type: "saved", address: { name: "Ana", company: null, street1: "Main 1", street2: null, city: "Sarajevo", state: null, postal_code: "71000", country: "BA", phone: null, email: null } }];
  const me = signedInUser(identityId, signedInEmail, { updated_at: 6 });
  me.type.addresses = addresses;
  const calls = recordFetch(context, (call) => {
    if (call.method === "PATCH" && call.path === mePath) return me;
    return errorResponse(404, "GENERAL.NOT_FOUND", "Not found");
  });
  const client = clientFor(signedInStorage());
  assert.deepEqual(await client.me.updateProfile({ expected_updated_at: 5, addresses }), me);
  assert.deepEqual(client.session.identity, me);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["PATCH", mePath, { expected_updated_at: 5, addresses }],
  ]);
});

test("a signed-in identity reads itself, a Private file of its picks and its own export on the one /me surface", async (context) => {
  const me = signedInUser(identityId);
  const link = { url: "https://files.test/own", expires_at: 1_900_000_000_000 };
  const exported = { section: "profile", items: [me], cursor: null, exported_at: 1_900_000_000_000 };
  const calls = recordFetch(context, (call) => (call.path === mePath ? me : call.path === `${mePath}/export` ? exported : link));
  const client = clientFor(signedInStorage());
  assert.deepEqual(await client.me.getMe(), me);
  assert.deepEqual(await client.me.getFile({ media_id: mediaId, variant: "original" }), link);
  assert.deepEqual(await client.me.export({ section: "profile", limit: 25 }), exported);
  assert.deepEqual(calls.map(({ method, path, query }) => [method, path, query]), [
    ["GET", mePath, {}],
    ["GET", `${mePath}/files/${mediaId}`, { variant: "original" }],
    ["GET", `${mePath}/export`, { section: "profile", limit: "25" }],
  ]);
});

test("an identity answer that names someone other than the session's identity is refused and never stored", async (context) => {
  const stranger = signedInUser(ids.otherUser);
  const calls = recordFetch(context, (call) => (call.path === mePath ? stranger : errorResponse(404, "GENERAL.NOT_FOUND", "Not found")));
  const client = clientFor(signedInStorage());
  const before = client.session.identity;
  const mismatch = { name: "ArkyError", code: "answer_mismatch", message: "The identity answer does not match its session" };
  await assert.rejects(client.me.getMe(), mismatch);
  await assert.rejects(client.me.updateProfile({ expected_updated_at: 5, addresses: [] }), mismatch);
  assert.deepEqual(client.session.identity, before);
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [
    ["GET", mePath],
    ["PATCH", mePath],
  ]);
});

test("a visitor without a sign-in never reads or changes /me: getMe answers null and the rest refuse before sending", async (context) => {
  const calls = recordFetch(context, () => errorResponse(401, "GENERAL.UNAUTHENTICATED", "Signed-in callers only"));
  const client = clientFor(visitorStorage());
  assert.equal(await client.me.getMe(), null);
  await assert.rejects(client.me.updateProfile({ expected_updated_at: 5, addresses: [] }), (error) => error.code === "no_session");
  await assert.rejects(client.me.getFile({ media_id: mediaId, variant: "original" }), (error) => error.code === "no_session");
  await assert.rejects(client.me.export({ section: "profile" }), (error) => error.code === "no_session");
  assert.equal(client.session.type, "anonymous");
  assert.deepEqual(calls, []);
});

test("an anonymous session is kept on member-only 401 and cleared on /v1/auth/session 401", async (context) => {
  const calls = recordFetch(context, () => errorResponse(401, "GENERAL.UNAUTHENTICATED", "Signed-in callers only"));
  const client = clientFor(visitorStorage());
  await assert.rejects(
    client.commerce.subscription.find({ space_id: spaceId, index: "subscriptions" }),
    (error) => error.statusCode === 401 && error.code === "GENERAL.UNAUTHENTICATED",
  );
  assert.equal(client.session?.type, "anonymous");
  assert.equal(client.hasSession, true);

  await assert.rejects(
    client.auth.getSession(),
    (error) => error.statusCode === 401 && error.code === "GENERAL.UNAUTHENTICATED",
  );
  assert.equal(client.session, null);
  assert.equal(client.hasSession, false);
  assert.equal(calls.length, 2);
});

test("removing another channel posts it to the shared auth route and the client keeps the identity it reads back", async (context) => {
  const removed = { type: "phone", number: "+38761222333" };
  const me = signedInUser(identityId);
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/auth/channels/remove") return signedInSession;
    if (call.path === mePath) return me;
    return errorResponse(404, "GENERAL.NOT_FOUND", "Not found");
  });
  const client = clientFor(signedInStorage());
  const read = await client.auth.channel.remove({ channel: removed });
  assert.deepEqual(read.type.channels, me.type.channels);
  assert.equal(client.session.type, "signed_in");
  assert.deepEqual(client.session.identity.type.channels, me.type.channels);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", "/v1/auth/channels/remove", { channel: removed }],
    ["GET", mePath, null],
  ]);
});

test("removing the channel the session signed in with ends this browser's session and answers no identity", async (context) => {
  const calls = recordFetch(context, (call) => (call.path === "/v1/auth/channels/remove" ? signedInSession : errorResponse(404, "GENERAL.NOT_FOUND", "Not found")));
  const client = clientFor(signedInStorage());
  assert.equal(await client.auth.channel.remove({ channel: { type: "email", email: signedInEmail } }), null);
  assert.equal(client.session, null);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", "/v1/auth/channels/remove", { channel: { type: "email", email: signedInEmail } }],
  ]);
});

test("removing the last verified channel is refused by Arky and keeps this browser's session", async (context) => {
  const calls = recordFetch(context, () => errorResponse(409, "USER_LOGIN.LAST_LOGIN", "A user keeps at least one login"));
  const client = clientFor(signedInStorage());
  await assert.rejects(client.auth.channel.remove({ channel: { type: "email", email: signedInEmail } }), (error) => error.code === "USER_LOGIN.LAST_LOGIN");
  assert.equal(client.session.type, "signed_in");
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [["POST", "/v1/auth/channels/remove"]]);
});

test("a visitor cannot change channels, and a signed-in user unsubscribes and resubscribes a channel by its address", async (context) => {
  const calls = recordFetch(context, () => signedInUser(identityId));
  await assert.rejects(clientFor(visitorStorage()).auth.channel.requestCode({ channel: { type: "email", email: "a@example.test", language: "bs" } }), (error) => error.code === "no_session");
  const client = clientFor(signedInStorage());
  await client.me.unsubscribe({ space_id: spaceId, channel: { type: "email", email: signedInEmail } });
  await client.me.resubscribe({ space_id: spaceId, channel: { type: "email", email: signedInEmail } });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${contactsPath}/unsubscribe`, { address: { type: "email", email: signedInEmail } }],
    ["POST", `${contactsPath}/resubscribe`, { address: { type: "email", email: signedInEmail } }],
  ]);
  assert.equal("updateChannel" in client.auth.channel, false);
});

test("stored sessions accept every IdentityType variant and reject legacy flat identity records", async (context) => {
  const { SessionStorage, authToken, visitorRecord } = await import("./helpers/arky-fixtures.mjs");
  const variants = [
    visitorRecord(identityId),
    signedInUser(identityId),
    { id: identityId, space_id: spaceId, type: { type: "merging", into_identity_id: ids.otherUser, at: 10 }, created_at: 1, updated_at: 10 },
    { id: identityId, space_id: spaceId, type: { type: "merged", into_identity_id: ids.otherUser, at: 11 }, created_at: 1, updated_at: 11 },
    { id: identityId, space_id: spaceId, type: { type: "erased", at: 12 }, created_at: 1, updated_at: 12 },
  ];
  for (const identity of variants) {
    const storage = new SessionStorage(
      JSON.stringify({
        version: 10,
        session: {
          type: "signed_in",
          token: authToken(identityId, ids.session),
          signed_in_with: { type: "email", email: signedInEmail },
          identity,
        },
      }),
    );
    const client = clientFor(storage);
    assert.deepEqual(client.session.identity, identity);
  }
  const legacyStorage = new SessionStorage(
    JSON.stringify({
      version: 10,
      session: {
        type: "signed_in",
        token: authToken(identityId, ids.session),
        signed_in_with: { type: "email", email: signedInEmail },
        identity: { id: identityId, space_id: spaceId, key: identityId, status: { type: "active" }, channels: [], pin: { type: "none" }, addresses: [], created_at: 1, updated_at: 1 },
      },
    }),
  );
  assert.equal(clientFor(legacyStorage).session, null);
  const review = { identity_id: identityId, type: { type: "person", status: { type: "suspended", at: 5, reason: "Shared login" } }, updated_at: 5 };
  recordFetch(context, () => review);
  assert.deepEqual(await admin().identities.block({ space_id: spaceId, identity_id: identityId, reason: "Shared login" }), review);
});
