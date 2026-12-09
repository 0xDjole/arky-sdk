import assert from "node:assert/strict";
import test from "node:test";

import { createAdmin } from "../dist/admin.js";
import { createClient } from "../dist/client.js";
import {
  errorResponse,
  ids,
  idFactories,
  recordFetch,
  signedInEmail,
  signedInMe,
  signedInStorage,
  visitorStorage,
} from "./helpers/arky-fixtures.mjs";

const baseUrl = "https://user-contracts.test";
const tenantId = ids.tenant;
const identityId = ids.user;
const base = `/v1/tenants/${tenantId}/identities/${identityId}`;
const mePath = `/v1/client/tenants/${tenantId}/identities/me`;

function admin() {
  return createAdmin({ apiUrl: baseUrl, apiToken: `arky_api_${"t".repeat(43)}` });
}

function clientFor(sessionStorage) {
  return createClient({ ...idFactories, apiUrl: baseUrl, sessionStorage });
}

test("the Admin identity list reads the holders of one contact email or number as a page with its cursor", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: null }));
  await admin().identities.find({ tenant_id: tenantId, contact_email: "ana@example.test", limit: 10, cursor: "next" });
  await admin().identities.find({ tenant_id: tenantId, contact_number: "+38761222333" });
  assert.deepEqual(calls.map(({ method, path, query }) => [method, path, query]), [
    ["GET", `/v1/tenants/${tenantId}/identities`, { contact_email: "ana@example.test", limit: "10", cursor: "next" }],
    ["GET", `/v1/tenants/${tenantId}/identities`, { contact_number: "+38761222333" }],
  ]);
});

test("Admin identity commands create under the app's id, update and merge by version, and add and remove a channel by its address", async (context) => {
  const calls = recordFetch(context, () => ({ id: identityId }));
  const identities = admin().identities;
  const addresses = [{ id: ids.picked, type: "saved", address: { name: "Ana", company: null, street1: "Main 1", street2: null, city: "Sarajevo", state: null, postal_code: "71000", country: "BA", phone: null, email: null } }];
  const channels = [{ type: "phone", number: "+38761222333", language: "bs" }, { type: "email", email: "ana@example.test", language: "en" }];
  await identities.create({ tenant_id: tenantId, id: identityId, addresses, channels });
  await identities.update({ tenant_id: tenantId, id: identityId, expected_updated_at: 2, addresses });
  await identities.addChannel({ tenant_id: tenantId, identity_id: identityId, expected_updated_at: 3, channel: { type: "phone", number: "+38761222333", language: "bs" } });
  await identities.removeChannel({ tenant_id: tenantId, identity_id: identityId, expected_updated_at: 5, channel: { type: "phone", number: "+38761222333" } });
  await identities.erase({ tenant_id: tenantId, id: identityId, expected_updated_at: 6 });
  await identities.merge({ tenant_id: tenantId, id: identityId, source_identity_id: ids.otherUser, expected_updated_at: 7 });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/tenants/${tenantId}/identities`, { id: identityId, addresses, channels }],
    ["PATCH", base, { expected_updated_at: 2, addresses }],
    ["POST", `${base}/channels`, { expected_updated_at: 3, contact: { type: "phone", number: "+38761222333", language: "bs" } }],
    ["POST", `${base}/channels/remove`, { expected_updated_at: 5, address: { type: "phone", number: "+38761222333" } }],
    ["POST", `${base}/erase`, { expected_updated_at: 6 }],
    ["POST", `${base}/merge`, { source_identity_id: ids.otherUser, expected_updated_at: 7 }],
  ]);
  await assert.rejects(async () => identities.create({ tenant_id: tenantId, id: "ana", addresses }), TypeError);
  await assert.rejects(async () => identities.merge({ tenant_id: tenantId, id: identityId, source_identity_id: "other", expected_updated_at: 7 }), TypeError);
  assert.equal(calls.length, 6);
  for (const removed of ["updateChannel", "addGuardian", "inviteContact", "addContact", "findInvites"]) assert.equal(removed in identities, false, removed);
});

test("a signed-in identity proves a new channel and the client keeps the identity it reads back", async (context) => {
  const added = { type: "email", email: "added@example.test", language: "bs" };
  const me = signedInMe(identityId, ids.session);
  me.user.channels.push({ type: "email", email: added.email, language: "bs", since: 1, last_used_at: 1 });
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/auth/channels/code") return { channel: { type: "email", email: added.email }, code_expires_at: 900 };
    if (call.path === "/v1/auth/channels/verify") return me.session;
    if (call.path === mePath) return me;
    return errorResponse(404, "GENERAL.NOT_FOUND", "Not found");
  });
  const client = clientFor(signedInStorage());
  await client.identity.requestChannelCode({ channel: added });
  const read = await client.identity.verifyChannel({ tenant_id: tenantId, channel: { type: "email", email: added.email }, code: "123456" });
  assert.equal(read.user.channels.length, 2);
  assert.equal(client.session.identity.channels.length, 2);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", "/v1/auth/channels/code", { channel: added }],
    ["POST", "/v1/auth/channels/verify", { channel: { type: "email", email: added.email }, code: "123456" }],
    ["GET", mePath, null],
  ]);
});

test("a signed-in identity saves its addresses with its profile", async (context) => {
  const me = signedInMe(identityId, ids.session);
  const addresses = [{ id: ids.picked, type: "saved", address: { name: "Ana", company: null, street1: "Main 1", street2: null, city: "Sarajevo", state: null, postal_code: "71000", country: "BA", phone: null, email: null } }];
  const calls = recordFetch(context, (call) => {
    if (call.method === "PATCH" && call.path === mePath) return me;
    return errorResponse(404, "GENERAL.NOT_FOUND", "Not found");
  });
  const client = clientFor(signedInStorage());
  await client.identity.updateMe({ tenant_id: tenantId, expected_updated_at: 5, addresses });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["PATCH", mePath, { expected_updated_at: 5, addresses }],
  ]);
});

test("removing another channel posts it to the shared auth route and the client keeps the identity it reads back", async (context) => {
  const removed = { type: "phone", number: "+38761222333" };
  const me = signedInMe(identityId, ids.session);
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/auth/channels/remove") return me.session;
    if (call.path === mePath) return me;
    return errorResponse(404, "GENERAL.NOT_FOUND", "Not found");
  });
  const client = clientFor(signedInStorage());
  const read = await client.identity.removeChannel({ tenant_id: tenantId, channel: removed });
  assert.deepEqual(read.user.channels, me.user.channels);
  assert.equal(client.session.type, "signed_in");
  assert.deepEqual(client.session.identity.channels, me.user.channels);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", "/v1/auth/channels/remove", { channel: removed }],
    ["GET", mePath, null],
  ]);
});

test("removing the channel the session signed in with ends this browser's session and answers no identity", async (context) => {
  const me = signedInMe(identityId, ids.session);
  const calls = recordFetch(context, (call) => (call.path === "/v1/auth/channels/remove" ? me.session : errorResponse(404, "GENERAL.NOT_FOUND", "Not found")));
  const client = clientFor(signedInStorage());
  assert.equal(await client.identity.removeChannel({ tenant_id: tenantId, channel: { type: "email", email: signedInEmail } }), null);
  assert.equal(client.session, null);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", "/v1/auth/channels/remove", { channel: { type: "email", email: signedInEmail } }],
  ]);
});

test("removing the last verified channel is refused by Arky and keeps this browser's session", async (context) => {
  const calls = recordFetch(context, () => errorResponse(409, "USER_LOGIN.LAST_LOGIN", "A user keeps at least one login"));
  const client = clientFor(signedInStorage());
  await assert.rejects(client.identity.removeChannel({ tenant_id: tenantId, channel: { type: "email", email: signedInEmail } }), (error) => error.code === "USER_LOGIN.LAST_LOGIN");
  assert.equal(client.session.type, "signed_in");
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [["POST", "/v1/auth/channels/remove"]]);
});

test("a visitor cannot change channels, and a signed-in user unsubscribes and resubscribes a channel by its address", async (context) => {
  const calls = recordFetch(context, () => signedInMe(identityId, ids.session));
  await assert.rejects(clientFor(visitorStorage()).identity.requestChannelCode({ channel: { type: "email", email: "a@example.test", language: "bs" } }), (error) => error.code === "no_session");
  const client = clientFor(signedInStorage());
  await client.identity.unsubscribe({ tenant_id: tenantId, channel: { type: "email", email: signedInEmail } });
  await client.identity.resubscribe({ tenant_id: tenantId, channel: { type: "email", email: signedInEmail } });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${mePath}/contacts/unsubscribe`, { address: { type: "email", email: signedInEmail } }],
    ["POST", `${mePath}/contacts/resubscribe`, { address: { type: "email", email: signedInEmail } }],
  ]);
  assert.equal("updateChannel" in client.identity, false);
});
