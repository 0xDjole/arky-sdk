import assert from "node:assert/strict";
import test from "node:test";
import { createAdmin } from "../dist/admin.js";
import { createClient } from "../dist/client.js";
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
const networkBase = `/v1/tenants/${ids.network}/delegates`;
const tenantBase = `/v1/tenants/${ids.tenant}/delegates`;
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
    if (call.path === `/v1/tenants/${ids.network}/auth/code`) return { session_id: call.body.session_id, code_expires_at: 900 };
    if (call.path === `/v1/tenants/${ids.network}/auth/verify`) return { type: "signed_in", token: authToken(ids.user, call.body.session_id) };
    if (call.path === mePath && call.headers.get("x-arky-act-as") === null) return signedInUser(ids.user);
    return respond(call);
  });
  const client = createClient({ apiUrl, sessionStorage: new MemoryStorage(), ...idFactories });
  await client.identity.requestCode({ tenant_id: ids.network, session_id: sessionId, channel: { type: "phone", number: "+38761222333", language: "bs" } });
  await client.identity.verify({ tenant_id: ids.network, code: "123456" });
  return { client, calls };
}

test("a parent signed in at the Network tenant makes a child, invites a caregiver and manages delegates at the Network tenant's delegate routes", async (context) => {
  const records = [];
  const { client, calls } = await signedInNetwork(context, (call) => {
    if (call.path === `${networkBase}/identities`) return { identity: userRecord(childId), delegate: delegateRow() };
    if (call.method === "GET") return { items: [{ identity: null, delegate: delegateRow() }], cursor: null };
    if (call.method === "DELETE") return { deleted: true };
    return delegateRow();
  });
  const before = calls.length;
  const created = await client.delegates.createIdentity({ tenant_id: ids.network, id: childId, records });
  assert.equal(created.delegate.identity_id, childId);
  await client.delegates.find({ tenant_id: ids.network, limit: 20 });
  await client.delegates.get({ tenant_id: ids.network, identity_id: childId });
  const invite = { type: "phone", number: "+38761444555", language: "bs" };
  await client.delegates.invite({ tenant_id: ids.network, identity_id: childId, id: delegateId, invite, access_ids: [accessId] });
  await client.delegates.resendInvite({ tenant_id: ids.network, id: delegateId, expected_updated_at: 1 });
  await client.delegates.findInvites({ tenant_id: ids.network });
  await client.delegates.acceptInvite({ tenant_id: ids.network, id: delegateId, expected_updated_at: 1 });
  await client.delegates.setStatus({ tenant_id: ids.network, id: delegateId, expected_updated_at: 2, status: { type: "disabled" } });
  assert.deepEqual(await client.delegates.delete({ tenant_id: ids.network, id: delegateId, expected_updated_at: 3 }), { deleted: true });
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
  await assert.rejects(async () => client.delegates.createIdentity({ tenant_id: ids.network, id: "child", records }), {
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
  assert.deepEqual(await client.delegates.handoverChannel({ tenant_id: ids.network, identity_id: childId, channel }), { channel: proved, code_expires_at: 1_900_000_000_000 });
  assert.equal((await client.delegates.verifyHandoverChannel({ tenant_id: ids.network, identity_id: childId, channel: proved, code: "123456" })).id, childId);
  assert.deepEqual(
    calls.slice(before).map(({ method, path, query, body }) => [method, path, query, body]),
    [
      ["POST", `${networkBase}/identities/${childId}/handover/code`, {}, { channel }],
      ["POST", `${networkBase}/identities/${childId}/handover/verify`, {}, { channel: proved, code: "123456" }],
    ],
  );
  await assert.rejects(async () => client.delegates.handoverChannel({ tenant_id: ids.network, identity_id: "child", channel }), TypeError);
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
  assert.deepEqual(await client.identity.bookings.find(), page);
  client.setActAs(null);
  assert.deepEqual(await client.identity.bookings.find(), page);
  client.setActAs(childId);
  await client.identity.logout();
  assert.equal(client.actAs, null);
  const sent = calls.slice(before).map((call) => [call.path, call.headers.get("x-arky-act-as")]);
  assert.deepEqual(sent, [
    [`${mePath}/bookings`, childId],
    [`${mePath}/bookings`, null],
    ["/v1/auth/logout", null],
  ]);
  assert.throws(() => client.setActAs(childId), (error) => error.code === "no_session");
  assert.throws(() => createClient({ apiUrl, sessionStorage: new MemoryStorage(), ...idFactories }).setActAs("child"), (error) => error.code === "no_session");
});

test("reception's admin client reaches the delegates of the Network tenant's people and a tenant's own by tenant id, and an API token never acts for anyone", async (context) => {
  const calls = recordFetch(context, (call) => (call.method === "GET" ? { items: [], cursor: null } : delegateRow({ status: { type: "invited_phone", number: "+38761444555", language: "bs" } })));
  const token = `arky_api_${"a".repeat(43)}`;
  const admin = createAdmin({ apiUrl, apiToken: token });
  const invite = { type: "phone", number: "+38761444555", language: "bs" };
  await admin.tenant.delegates.invite({ tenant_id: ids.network, identity_id: childId, id: delegateId, invite, access_ids: [accessId] });
  await admin.tenant.delegates.get({ tenant_id: ids.tenant, identity_id: childId });
  await admin.tenant.delegates.resendInvite({ tenant_id: ids.tenant, id: delegateId, expected_updated_at: 4 });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${networkBase}/identities/${childId}`, { id: delegateId, invite, access_ids: [accessId] }],
    ["GET", `${tenantBase}/identities/${childId}`, null],
    ["POST", `${tenantBase}/${delegateId}/invitation`, { expected_updated_at: 4 }],
  ]);
  assert.ok(calls.every((call) => call.headers.get("x-arky-act-as") === null));
  assert.equal("delegates" in admin, false);
  assert.throws(() => admin.setActAs(childId), {
    name: "TypeError",
    message: "Acting for an identity needs a signed-in session, never an API token",
  });
  assert.equal(admin.actAs, null);
});

test("a storefront acting for a child gets the child back from a contact choice and keeps the parent's own session identity", async (context) => {
  const childMe = userRecord(childId);
  const unsubscribePath = `/v1/client/tenants/${ids.tenant}/identities/me/contacts/unsubscribe`;
  const channel = { type: "email", email: "child@example.test" };
  const calls = recordFetch(context, (call) => {
    if (call.path === unsubscribePath && call.headers.get("x-arky-act-as") === childId) return childMe;
    if (call.path === mePath && call.headers.get("x-arky-act-as") === null) return signedInUser(ids.user);
    if (call.path === `${tenantBase}/identities`) return { identity: userRecord(childId), delegate: delegateRow() };
    return errorResponse(404, "GENERAL.NOT_FOUND", "Not found");
  });
  const client = createClient({ apiUrl, sessionStorage: signedInStorage(), ...idFactories });
  await client.delegates.createIdentity({ tenant_id: ids.tenant, id: childId, addresses: [] });
  client.setActAs(childId);
  const read = await client.identity.unsubscribe({ tenant_id: ids.tenant, channel });
  assert.equal(read.id, childId);
  assert.equal(client.session.identity.id, ids.user);
  client.setActAs(null);
  assert.equal((await client.identity.getMe()).id, ids.user);
  assert.deepEqual(calls.map((call) => [call.path, call.headers.get("x-arky-act-as")]), [
    [`${tenantBase}/identities`, null],
    [unsubscribePath, childId],
    [mePath, null],
  ]);
});
