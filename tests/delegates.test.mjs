import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";
import {
  authToken,
  errorResponse,
  idFactories,
  ids,
  recordFetch,
  signedInStorage,
  signedInUser,
  userRecord,
} from "./helpers/arky-fixtures.mjs";

const apiUrl = "https://delegates.test";
const sessionId = "6f1d3b85-2c47-4e90-a8b3-5d7f9e1c3a62";
const childId = "2d7b4f90-1c63-4e85-9a07-5f3e8b1d6c24";
const delegateId = "8b1e5d73-4a29-4f06-b3c8-7e2d9a0f5c41";
const accessId = "4c9e2a71-6b35-4d08-8f1e-3a7d5c9b2e60";
const networkBase = `/v1/spaces/${ids.network}/delegates`;
const spaceBase = `/v1/spaces/${ids.space}/delegates`;
const mePath = "/v1/identities/me";

class MemoryStorage {
  constructor() {
    this.values = new Map();
  }
  getItem(key) {
    return this.values.has(key) ? this.values.get(key) : null;
  }
  setItem(key, value) {
    this.values.set(key, String(value));
  }
  removeItem(key) {
    this.values.delete(key);
  }
}

function delegateRow(overrides = {}) {
  return {
    id: delegateId,
    identity_id: childId,
    access_ids: [accessId],
    status: { type: "active", identity_id: ids.user },
    created_at: 1_700_000_000_000,
    updated_at: 1_700_000_000_001,
    ...overrides,
  };
}

async function signedInNetwork(context, respond) {
  const calls = recordFetch(context, (call) => {
    if (call.path === `/v1/spaces/${ids.network}/auth/code`) return { session_id: call.body.session_id, code_expires_at: 900 };
    if (call.path === `/v1/spaces/${ids.network}/auth/verify`) return { type: "signed_in", token: authToken(ids.user, call.body.session_id) };
    if (call.path === mePath && call.headers.get("x-arky-act-as") === null) return signedInUser(ids.user);
    return respond(call);
  });
  const client = createArky({ apiUrl, sessionStorage: new MemoryStorage(), ...idFactories });
  await client.auth.requestCode({ space_id: ids.network, session_id: sessionId, channel: { type: "phone", number: "+38761222333", language: "bs" } });
  await client.auth.verify({ space_id: ids.network, code: "123456" });
  return { client, calls };
}

test("a parent signed in at the Network space makes a child, invites a caregiver and manages delegates at the Network space's delegate routes", async (context) => {
  const records = [{
    id: ids.submission,
    collection_id: ids.form,
    key: "child-file",
    fields: [{ id: ids.line, key: "person", type: { type: "identity", identity_id: childId } }],
  }];
  const { client, calls } = await signedInNetwork(context, (call) => {
    if (call.path === `${networkBase}/identities`) return { identity: userRecord(childId), delegate: delegateRow() };
    if (call.method === "GET") return { items: [{ identity: null, delegate: delegateRow() }], cursor: null };
    if (call.method === "DELETE") return { deleted: true };
    return delegateRow();
  });
  const before = calls.length;
  const created = await client.space.delegates.createIdentity({ space_id: ids.network, id: childId, records });
  assert.equal(created.delegate.identity_id, childId);
  await client.space.delegates.find({ space_id: ids.network, limit: 20 });
  await client.space.delegates.get({ space_id: ids.network, identity_id: childId });
  const invite = { type: "phone", number: "+38761444555", language: "bs" };
  await client.space.delegates.invite({ space_id: ids.network, identity_id: childId, id: delegateId, invite, access_ids: [accessId] });
  await client.space.delegates.resendInvite({ space_id: ids.network, id: delegateId, expected_updated_at: 1 });
  await client.space.delegates.findInvites({ space_id: ids.network });
  await client.space.delegates.acceptInvite({ space_id: ids.network, id: delegateId, expected_updated_at: 1 });
  await client.space.delegates.setStatus({ space_id: ids.network, id: delegateId, expected_updated_at: 2, status: { type: "disabled" } });
  assert.deepEqual(await client.space.delegates.delete({ space_id: ids.network, id: delegateId, expected_updated_at: 3 }), { deleted: true });
  assert.deepEqual(
    calls.slice(before).map(({ method, path, query, body }) => [method, path, query, body]),
    [
      ["POST", `${networkBase}/identities`, {}, { id: childId, records }],
      ["GET", networkBase, { limit: "20" }, null],
      ["GET", `${networkBase}/identities/${childId}`, {}, null],
      ["POST", `${networkBase}/identities/${childId}`, {}, { id: delegateId, invite, access_ids: [accessId] }],
      ["POST", `${networkBase}/${delegateId}/invitation`, {}, { expected_updated_at: 1 }],
      ["GET", `${networkBase}/invites`, {}, null],
      ["POST", `${networkBase}/invites/${delegateId}/accept`, {}, { expected_updated_at: 1 }],
      ["PUT", `${networkBase}/${delegateId}/status`, {}, { expected_updated_at: 2, status: { type: "disabled" } }],
      ["DELETE", `${networkBase}/${delegateId}`, { expected_updated_at: "3" }, null],
    ],
  );
  await assert.rejects(async () => client.space.delegates.createIdentity({ space_id: ids.network, id: "child", records }), {
    name: "TypeError",
    message: "The identity id must be a canonical UUID v4 picked by the app",
  });
});

test("a parent hands a child's sign-in channel over with a code sent to it and the code's check", async (context) => {
  const channel = { type: "phone", number: "+38761444555", language: "bs" };
  const proved = { type: "phone", number: "+38761444555" };
  const { client, calls } = await signedInNetwork(context, (call) =>
    call.path.endsWith("/handover/code") ? { channel: proved, code_expires_at: 1_900_000_000_000 } : userRecord(childId),
  );
  const before = calls.length;
  assert.deepEqual(await client.space.delegates.handoverChannel({ space_id: ids.network, identity_id: childId, channel }), { channel: proved, code_expires_at: 1_900_000_000_000 });
  assert.equal((await client.space.delegates.verifyHandoverChannel({ space_id: ids.network, identity_id: childId, channel: proved, code: "123456" })).id, childId);
  assert.deepEqual(
    calls.slice(before).map(({ method, path, query, body }) => [method, path, query, body]),
    [
      ["POST", `${networkBase}/identities/${childId}/handover/code`, {}, { channel }],
      ["POST", `${networkBase}/identities/${childId}/handover/verify`, {}, { channel: proved, code: "123456" }],
    ],
  );
  await assert.rejects(async () => client.space.delegates.handoverChannel({ space_id: ids.network, identity_id: "child", channel }), TypeError);
  assert.equal(calls.length, before + 2);
});

test("acting for a child sends x-arky-act-as on the signed-in requests until it is cleared or the parent signs out", async (context) => {
  const page = { items: [], cursor: null };
  const { client, calls } = await signedInNetwork(context, (call) =>
    call.path === "/v1/auth/logout" ? true : page,
  );
  const before = calls.length;
  client.setActAs(childId);
  assert.equal(client.actAs, childId);
  assert.deepEqual(await client.me.findBookings({ space_id: ids.network, index: "my-bookings" }), page);
  client.setActAs(null);
  assert.deepEqual(await client.me.findBookings({ space_id: ids.network, index: "my-bookings" }), page);
  client.setActAs(childId);
  await client.auth.logout();
  assert.equal(client.actAs, null);
  const sent = calls.slice(before).map((call) => [call.path, call.headers.get("x-arky-act-as")]);
  assert.deepEqual(sent, [
    [`${mePath}/bookings/query`, childId],
    [`${mePath}/bookings/query`, null],
    ["/v1/auth/logout", null],
  ]);
  assert.throws(() => client.setActAs(childId), (error) => error.code === "no_session");
  assert.throws(() => createArky({ apiUrl, sessionStorage: new MemoryStorage(), ...idFactories }).setActAs("child"), (error) => error.code === "no_session");
});

test("an API token client reaches the space delegates routes and never acts for anyone", async (context) => {
  const calls = recordFetch(context, (call) => (call.method === "GET" ? { items: [], cursor: null } : delegateRow({ status: { type: "invited_phone", number: "+38761444555", language: "bs" } })));
  const token = `arky_api_${"a".repeat(43)}`;
  const admin = createArky({ apiUrl, apiToken: token });
  const invite = { type: "phone", number: "+38761444555", language: "bs" };
  await admin.space.delegates.invite({ space_id: ids.network, identity_id: childId, id: delegateId, invite, access_ids: [accessId] });
  await admin.space.delegates.get({ space_id: ids.space, identity_id: childId });
  await admin.space.delegates.resendInvite({ space_id: ids.space, id: delegateId, expected_updated_at: 4 });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${networkBase}/identities/${childId}`, { id: delegateId, invite, access_ids: [accessId] }],
    ["GET", `${spaceBase}/identities/${childId}`, null],
    ["POST", `${spaceBase}/${delegateId}/invitation`, { expected_updated_at: 4 }],
  ]);
  assert.ok(calls.every((call) => call.headers.get("x-arky-act-as") === null));
  assert.equal("delegates" in admin, false);
  assert.throws(() => admin.setActAs(childId), {
    name: "TypeError",
    message: "Acting for an identity needs a signed-in session, never an API token",
  });
  assert.equal(admin.actAs, null);
});

test("a client acting for a child gets the child back from a contact choice and keeps the parent's own session identity", async (context) => {
  const childMe = userRecord(childId);
  const unsubscribePath = `/v1/spaces/${ids.space}/identities/me/contacts/unsubscribe`;
  const channel = { type: "email", email: "child@example.test" };
  const calls = recordFetch(context, (call) => {
    if (call.path === unsubscribePath && call.headers.get("x-arky-act-as") === childId) return childMe;
    if (call.path === mePath && call.headers.get("x-arky-act-as") === null) return signedInUser(ids.user);
    if (call.path === `${spaceBase}/identities`) return { identity: userRecord(childId), delegate: delegateRow() };
    return errorResponse(404, "GENERAL.NOT_FOUND", "Not found");
  });
  const client = createArky({ apiUrl, sessionStorage: signedInStorage(), ...idFactories });
  await client.space.delegates.createIdentity({ space_id: ids.space, id: childId });
  client.setActAs(childId);
  const read = await client.me.unsubscribe({ space_id: ids.space, channel });
  assert.equal(read.id, childId);
  assert.equal(client.session.identity.id, ids.user);
  client.setActAs(null);
  assert.equal((await client.me.getMe()).id, ids.user);
  assert.deepEqual(calls.map((call) => [call.path, call.headers.get("x-arky-act-as")]), [
    [`${spaceBase}/identities`, null],
    [unsubscribePath, childId],
    [mePath, null],
  ]);
});

test("an acted-on profile is checked against the child and never becomes the parent's stored profile", async (context) => {
  const storage = signedInStorage();
  const parent = signedInUser(ids.user);
  const child = userRecord(childId);
  let wrongAnswer = false;
  const calls = recordFetch(context, (call) => {
    if (call.path !== mePath) throw new Error(call.path);
    if (call.headers.get("x-arky-act-as") === null) return parent;
    if (call.method === "PATCH") return errorResponse(403, "ACT_AS.NOT_HERE", "Only your own profile can be changed");
    return wrongAnswer ? parent : child;
  });
  const client = createArky({ apiUrl, sessionStorage: storage, ...idFactories });
  client.setActAs(childId);
  assert.deepEqual(await client.me.getMe(), child);
  assert.deepEqual(client.session.identity, parent);
  assert.deepEqual(createArky({ apiUrl, sessionStorage: storage, ...idFactories }).session.identity, parent);
  await assert.rejects(client.me.updateProfile({ expected_updated_at: child.updated_at, addresses: [] }), { code: "ACT_AS.NOT_HERE" });
  wrongAnswer = true;
  await assert.rejects(client.me.getMe(), { code: "answer_mismatch" });
  assert.deepEqual(client.session.identity, parent);
  client.setActAs(null);
  assert.deepEqual(await client.me.getMe(), parent);
  assert.deepEqual(calls.map((call) => call.headers.get("x-arky-act-as")), [childId, childId, childId, null]);
});
