import assert from "node:assert/strict";
import test from "node:test";
import { createAdmin } from "../dist/admin.js";
import { createStorefront } from "../dist/storefront.js";
import {
  authToken,
  errorResponse,
  idFactories,
  ids,
  recordFetch,
  signedInStorage,
  signedInMe,
  storefrontIdentity,
  userRecord,
} from "./helpers/arky-fixtures.mjs";

const apiUrl = "https://delegates.test";
const sessionId = "6f1d3b85-2c47-4e90-a8b3-5d7f9e1c3a62";
const childId = "2d7b4f90-1c63-4e85-9a07-5f3e8b1d6c24";
const delegateId = "8b1e5d73-4a29-4f06-b3c8-7e2d9a0f5c41";
const roleId = "4c9e2a71-6b35-4d08-8f1e-3a7d5c9b2e60";
const networkBase = `/v1/tenants/${ids.network}/delegates`;
const tenantBase = `/v1/tenants/${ids.tenant}/delegates`;
const networkTenant = { tenantId: ids.network, salesChannelId: ids.otherChannel };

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
    role_ids: [roleId],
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
    if (call.path === "/v1/storefront/identities/me" && call.headers.get("x-arky-act-as") === null) return signedInMe(ids.user, sessionId);
    return respond(call);
  });
  const client = createStorefront(networkTenant, { apiUrl, sessionStorage: new MemoryStorage(), ...idFactories });
  await client.user.requestCode({ session_id: sessionId, channel: { type: "phone", number: "+38761222333", language: "bs" } });
  await client.user.verify({ code: "123456" });
  return { client, calls };
}

test("a parent signed in at the Network tenant makes a child, invites a caregiver and manages delegates at the Network tenant's delegate routes", async (context) => {
  const blocks = [{ id: ids.picked, key: "first_name", type: "text", value: "Lea" }];
  const { client, calls } = await signedInNetwork(context, (call) => {
    if (call.path === `${networkBase}/identities`) return { identity: userRecord(childId), delegate: delegateRow() };
    if (call.method === "GET") return { items: [{ identity: null, delegate: delegateRow() }], cursor: null };
    if (call.method === "DELETE") return { deleted: true };
    return delegateRow();
  });
  const before = calls.length;
  const created = await client.delegates.createIdentity({ id: childId, blocks });
  assert.equal(created.delegate.identity_id, childId);
  await client.delegates.find({ limit: 20 });
  await client.delegates.get({ identity_id: childId });
  const invite = { type: "phone", number: "+38761444555", language: "bs" };
  await client.delegates.invite({ identity_id: childId, id: delegateId, invite, role_ids: [roleId] });
  await client.delegates.resendInvite({ id: delegateId, expected_updated_at: 1 });
  await client.delegates.findInvites();
  await client.delegates.acceptInvite({ id: delegateId, expected_updated_at: 1 });
  await client.delegates.setStatus({ id: delegateId, expected_updated_at: 2, status: { type: "disabled" } });
  assert.deepEqual(await client.delegates.delete({ id: delegateId, expected_updated_at: 3 }), { deleted: true });
  assert.deepEqual(
    calls.slice(before).map(({ method, path, query, body }) => [method, path, query, body]),
    [
      ["POST", `${networkBase}/identities`, {}, { id: childId, blocks }],
      ["GET", networkBase, { limit: "20" }, null],
      ["GET", `${networkBase}/identities/${childId}`, {}, null],
      ["POST", `${networkBase}/identities/${childId}`, {}, { id: delegateId, invite, role_ids: [roleId] }],
      ["POST", `${networkBase}/${delegateId}/invitation`, {}, { expected_updated_at: 1 }],
      ["GET", `${networkBase}/invites`, {}, null],
      ["POST", `${networkBase}/invites/${delegateId}/accept`, {}, { expected_updated_at: 1 }],
      ["PUT", `${networkBase}/${delegateId}/status`, {}, { expected_updated_at: 2, status: { type: "disabled" } }],
      ["DELETE", `${networkBase}/${delegateId}`, { expected_updated_at: "3" }, null],
    ],
  );
  await assert.rejects(async () => client.delegates.createIdentity({ id: "child", blocks }), {
    name: "TypeError",
    message: "The identity id must be a canonical UUID v4 picked by the app",
  });
});

test("acting for a child sends x-arky-act-as on the signed-in requests until it is cleared or the parent signs out", async (context) => {
  const childMe = { ...signedInMe(ids.user, sessionId), user: userRecord(childId) };
  const { client, calls } = await signedInNetwork(context, (call) =>
    call.path === "/v1/auth/logout" ? true : childMe,
  );
  const before = calls.length;
  client.setActAs(childId);
  assert.equal(client.actAs, childId);
  assert.equal((await client.user.getMe()).user.id, childId);
  client.setActAs(null);
  assert.equal((await client.user.getMe()).user.id, ids.user);
  client.setActAs(childId);
  await client.user.logout();
  assert.equal(client.actAs, null);
  const sent = calls.slice(before).map((call) => [call.path, call.headers.get("x-arky-act-as")]);
  assert.deepEqual(sent, [
    ["/v1/storefront/identities/me", childId],
    ["/v1/storefront/identities/me", null],
    ["/v1/auth/logout", null],
  ]);
  assert.throws(() => client.setActAs(childId), (error) => error.code === "no_session");
  assert.throws(() => createStorefront(networkTenant, { apiUrl, sessionStorage: new MemoryStorage(), ...idFactories }).setActAs("child"), (error) => error.code === "no_session");
});

test("reception's admin client reaches the delegates of the Network tenant's people and a tenant's own by tenant id, and an API token never acts for anyone", async (context) => {
  const calls = recordFetch(context, (call) => (call.method === "GET" ? { items: [], cursor: null } : delegateRow({ status: { type: "invited_phone", number: "+38761444555", language: "bs" } })));
  const token = `arky_api_${"a".repeat(43)}`;
  const admin = createAdmin({ apiUrl, apiToken: token });
  const invite = { type: "phone", number: "+38761444555", language: "bs" };
  await admin.tenant.delegates.invite({ tenant_id: ids.network, identity_id: childId, id: delegateId, invite, role_ids: [roleId] });
  await admin.tenant.delegates.get({ tenant_id: ids.tenant, identity_id: childId });
  await admin.tenant.delegates.resendInvite({ tenant_id: ids.tenant, id: delegateId, expected_updated_at: 4 });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${networkBase}/identities/${childId}`, { id: delegateId, invite, role_ids: [roleId] }],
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

test("a storefront acting for a child reads the child and keeps the parent's own session identity", async (context) => {
  const childMe = { ...signedInMe(ids.user, ids.session), user: userRecord(childId) };
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/storefront/identities/me") return call.headers.get("x-arky-act-as") === childId ? childMe : signedInMe(ids.user, ids.session);
    if (call.path === `${tenantBase}/identities`) return { identity: userRecord(childId), delegate: delegateRow() };
    return errorResponse(404, "GENERAL.NOT_FOUND", "Not found");
  });
  const storefront = createStorefront(storefrontIdentity, { apiUrl, sessionStorage: signedInStorage(), ...idFactories });
  await storefront.delegates.createIdentity({ id: childId, blocks: [] });
  storefront.setActAs(childId);
  const read = await storefront.user.getMe();
  assert.equal(read.user.id, childId);
  assert.equal(storefront.session.identity.id, ids.user);
  storefront.setActAs(null);
  await storefront.user.getMe();
  assert.deepEqual(calls.map((call) => [call.path, call.headers.get("x-arky-act-as")]), [
    [`${tenantBase}/identities`, null],
    ["/v1/storefront/identities/me", childId],
    ["/v1/storefront/identities/me", null],
  ]);
});
