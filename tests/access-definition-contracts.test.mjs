import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";
import {
  tenantAccessCovers,
  tenantAccessHolds,
  tenantAccessIsAdmin,
  tenantAccessLocations,
  tenantAccessPermits,
  tenantAccessReads,
} from "../dist/utils.js";
import { errorResponse, fixedIdFactories, recordFetch } from "./helpers/arky-fixtures.mjs";

const baseUrl = "https://api.access-definitions.test";
const tenantId = "8ccad9a6-502e-440b-8373-b0fbaf36154c";
const parentTenantId = "3f9b2d64-8a17-4c05-9e2b-6d1a4c8f0e35";
const identityId = "a35bc883-e98c-4fa9-94a2-8cbb7c3ac755";
const accessId = "5b7e2c94-1d38-4f60-a9e5-3c8d0f2b6a17";
const locationA = "0d4f8b26-7a13-4c95-b2e8-6f1a3d9c5e70";
const locationB = "9e3a6c10-4b27-4d8f-a5c1-2e7b9d0f3a64";
const agentId = "7d1b3f59-6a24-4c8e-9b07-5e3a1c9d2f48";
const accessEntry = (access_id, rules) => ({ access_id, space_id: tenantId, source: { type: "identity_access" }, rules });
const accessOf = (...rules) => ({ owner: false, access_definitions: [accessEntry(accessId, rules)] });
const atBranches = (ids) => [{ type: "at_locations", tenant_location_ids: ids }];

test("platform space discovery uses platform.findSpaces with sorting and opaque continuation without hidden page reads", async (context) => {
  const calls = [];
  const cursor = "platform:/+==" + "x".repeat(1_024);
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    const parsed = new URL(url);
    const body = init.body ? JSON.parse(String(init.body)) : null;
    calls.push({ url: parsed, method: init.method ?? "GET", body });
    return new Response(JSON.stringify({ items: [], cursor: body?.cursor ? null : cursor }), {
      status: 200, headers: { "content-type": "application/json" },
    });
  });
  const admin = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  assert.equal("find" in admin.space, false);
  const tenants = { index: "platform_spaces", query: "Workspace", limit: 1, sort_field: "key", sort_direction: "desc" };
  assert.deepEqual(await admin.platform.findSpaces({ space_id: tenantId, ...tenants }), { items: [], cursor });
  assert.equal(calls.length, 1);
  assert.deepEqual(await admin.platform.findSpaces({ space_id: tenantId, ...tenants, cursor }), { items: [], cursor: null });
  assert.equal(calls[1].method, "POST");
  assert.equal(calls[1].url.pathname, `/v1/tenants/${tenantId}/platform/spaces/query`);
  assert.deepEqual(calls[1].body, { ...tenants, cursor });
});

test("membership rules use an exact space read while me.findMemberships preserves opaque pages", async (context) => {
  const calls = [];
  const cursor = "memberships:/+==";
  const membership = { id: "member", space_id: tenantId, tenant_key: "contract-tenant", tenant_type: { type: "standard", network_tenant_id: parentTenantId, identity_id: identityId, domains: [], records: [] }, access_ids: [accessId],
    access: accessOf({ type: "fulfillment", filters: atBranches([locationA]) }), status: { type: "active", identity_id: identityId },
    created_at: 1, updated_at: 1 };
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    const parsed = new URL(url);
    calls.push({ url: parsed, method: init.method ?? "GET", headers: new Headers(init.headers), body: init.body ? JSON.parse(String(init.body)) : null });
    const body = parsed.pathname.endsWith("/identity-access/me") ? membership : { items: [], cursor: parsed.pathname.endsWith("/me/memberships/query") && !JSON.parse(String(init.body)).cursor ? cursor : null };
    return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
  });
  const admin = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  assert.deepEqual(await admin.space.identityAccess.getOwn({ space_id: tenantId }, { headers: { "X-Trace-Id": "permission" } }), membership);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url.pathname, `/v1/tenants/${tenantId}/identity-access/me`);
  assert.equal(calls[0].headers.get("X-Trace-Id"), "permission");
  assert.deepEqual(await admin.me.findMemberships({ index: "my-memberships", limit: 20 }), { items: [], cursor });
  assert.equal(calls.length, 2);
  assert.deepEqual(await admin.me.findMemberships({ index: "my-memberships", limit: 20, cursor }), { items: [], cursor: null });
  assert.deepEqual(calls[2].body, { index: "my-memberships", limit: 20, cursor });
  assert.equal(calls[2].url.pathname, "/v1/identities/me/memberships/query");
  assert.equal(calls[2].method, "POST");
  for (const space_id of [undefined, "slug", tenantId.toUpperCase()]) {
    await assert.rejects(async () => admin.space.identityAccess.getOwn({ space_id }), { name: "TypeError", message: "A Tenant target must be an explicit canonical UUID-v4" });
  }
  assert.equal(calls.length, 3);
});

test("space access definitions are created under an app-picked id and use exact id/key routes, versioned updates and deletes", async (context) => {
  const warehouse = [{ type: "inventory", filters: [] }];
  const access = { id: accessId, space_id: tenantId, key: "warehouse", rules: warehouse, created_at: 1, updated_at: 2 };
  const picker = [
    { type: "fulfillment", filters: atBranches([locationA]) },
    { type: "orders", action: "read" },
  ];
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    const parsed = new URL(url);
    calls.push({ url: parsed, method: init.method ?? "GET", body: init.body ? JSON.parse(String(init.body)) : null });
    const body = init.method === "DELETE"
      ? { deleted: true }
      : parsed.pathname.endsWith("/query") ? { items: [access], cursor: null } : access;
    return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
  });
  const admin = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  assert.deepEqual(await admin.access.create({ space_id: tenantId, id: accessId, key: access.key, rules: warehouse }), access);
  await admin.access.update({ space_id: tenantId, id: accessId, expected_updated_at: 2, key: "picker", rules: picker });
  await admin.access.get({ space_id: tenantId, id: accessId });
  await admin.access.getByKey({ space_id: tenantId, key: access.key });
  assert.deepEqual(await admin.access.find({ space_id: tenantId, index: "access", limit: 20 }), { items: [access], cursor: null });
  assert.deepEqual(await admin.access.delete({ space_id: tenantId, id: accessId, expected_updated_at: 3 }), { deleted: true });
  assert.deepEqual(calls.map(({ url, method }) => [method, url.pathname + url.search]), [
    ["POST", `/v1/tenants/${tenantId}/access`],
    ["PUT", `/v1/tenants/${tenantId}/access/${accessId}`],
    ["GET", `/v1/tenants/${tenantId}/access/${accessId}`],
    ["GET", `/v1/tenants/${tenantId}/access/by-key/${access.key}`],
    ["POST", `/v1/tenants/${tenantId}/access/query`],
    ["DELETE", `/v1/tenants/${tenantId}/access/${accessId}?expected_updated_at=3`],
  ]);
  assert.deepEqual(calls[0].body, { id: accessId, key: "warehouse", rules: warehouse });
  assert.deepEqual(calls[1].body, { expected_updated_at: 2, key: "picker", rules: picker });
  assert.equal(calls[5].body, null);
  await assert.rejects(async () => admin.access.create({ space_id: tenantId, id: "warehouse", key: access.key, rules: warehouse }), {
    name: "TypeError",
    message: "The access id must be a canonical UUID v4 picked by the app",
  });
  assert.equal(calls.length, 6);
});

test("members are invited under a caller-picked id by email and updated by membership id", async (context) => {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ url: new URL(url), method: init.method ?? "GET", body: init.body ? JSON.parse(String(init.body)) : null });
    return new Response(JSON.stringify(String(url).endsWith("/access") ? { id: "member", access_ids: [accessId] } : true), { status: 200, headers: { "content-type": "application/json" } });
  });
  const admin = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const invite = { type: "email", email: "packer@example.test", language: "bs" };
  await admin.space.identityAccess.invite({ space_id: tenantId, id: identityId, invite, access_ids: [accessId] });
  await admin.space.identityAccess.updateAccess({ space_id: tenantId, id: identityId, expected_updated_at: 5, access_ids: [accessId] });
  assert.deepEqual(calls.map(({ url, method, body }) => [method, url.pathname, body]), [
    ["POST", `/v1/tenants/${tenantId}/identity-access`, { id: identityId, invite, access_ids: [accessId] }],
    ["PUT", `/v1/tenants/${tenantId}/identity-access/${identityId}/access`, { expected_updated_at: 5, access_ids: [accessId] }],
  ]);
  await assert.rejects(async () => admin.space.identityAccess.updateAccess({ space_id: tenantId, id: "slug", expected_updated_at: 5, access_ids: [] }), { name: "TypeError", message: "The identity access id must be a canonical UUID v4 picked by the app" });
  assert.equal(calls.length, 2);
});

test("a member's branches come from its access_definitions' rules, so no call sets a member's locations", () => {
  const admin = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  assert.equal("updateLocations" in admin.space.identityAccess, false);
  assert.equal("member" in admin.space, false);
});

test("a Standard tenant reads the access_definitions its Network tenant shares with it, a page at a time", async (context) => {
  const parentAccessId = "2e4a6c8e-0b1d-4f3a-9c5e-7a9c1e3b5d7f";
  const shared = { id: parentAccessId, space_id: parentTenantId, key: "reception", rules: [{ type: "bookings", action: "write", filters: [] }], created_at: 1, updated_at: 1 };
  const calls = recordFetch(context, (_call, count) => ({ items: count === 1 ? [shared] : [], cursor: count === 1 ? "access_definitions:/+=" : null }));
  const admin = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const first = await admin.parentAccess.find({ space_id: tenantId, limit: 10 });
  assert.deepEqual(first, { items: [shared], cursor: "access_definitions:/+=" });
  await admin.parentAccess.find({ space_id: tenantId, limit: 10, cursor: first.cursor });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `/v1/tenants/${tenantId}/parent-access`, { limit: "10" }, null],
    ["GET", `/v1/tenants/${tenantId}/parent-access`, { limit: "10", cursor: "access_definitions:/+=" }, null],
  ]);
  assert.equal("networkAccess" in admin.space, false);
});

test("an agent's identity access name the agent and its access_definitions, and are listed, read, updated and deleted with their version", async (context) => {
  const membershipId = "4c8e0a26-9b13-4f57-a2d9-6e1b3c5d7f80";
  const membership = { id: membershipId, space_id: tenantId, agent_id: agentId, access_ids: [accessId], created_at: 1, updated_at: 2 };
  const calls = recordFetch(context, (call) => call.method === "DELETE"
    ? { deleted: true }
    : call.method === "GET" && call.path.endsWith("/agent-identity-access") ? { items: [membership], cursor: null } : membership);
  const admin = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const memberships = admin.agentIdentityAccess;
  assert.deepEqual(await memberships.create({ space_id: tenantId, id: membershipId, agent_id: agentId, access_ids: [accessId] }), membership);
  assert.deepEqual(await memberships.find({ space_id: tenantId, agent_id: agentId, limit: 1 }), { items: [membership], cursor: null });
  assert.deepEqual(await memberships.get({ space_id: tenantId, id: membershipId }), membership);
  assert.deepEqual(await memberships.update({ space_id: tenantId, id: membershipId, expected_updated_at: 2, access_ids: [] }), membership);
  assert.deepEqual(await memberships.delete({ space_id: tenantId, id: membershipId, expected_updated_at: 3 }), { deleted: true });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `/v1/tenants/${tenantId}/agent-identity-access`, {}, { id: membershipId, agent_id: agentId, access_ids: [accessId] }],
    ["GET", `/v1/tenants/${tenantId}/agent-identity-access`, { agent_id: agentId, limit: "1" }, null],
    ["GET", `/v1/tenants/${tenantId}/agent-identity-access/${membershipId}`, {}, null],
    ["PUT", `/v1/tenants/${tenantId}/agent-identity-access/${membershipId}`, {}, { expected_updated_at: 2, access_ids: [] }],
    ["DELETE", `/v1/tenants/${tenantId}/agent-identity-access/${membershipId}`, { expected_updated_at: "3" }, null],
  ]);
  await assert.rejects(async () => memberships.create({ space_id: tenantId, id: "front-desk", agent_id: agentId, access_ids: [] }), {
    name: "TypeError",
    message: "The agent identity access id must be a canonical UUID v4 picked by the app",
  });
  assert.equal(calls.length, 5);
});

test("a tenant has no owner transfer, and members are paused and resumed by status", async (context) => {
  const membership = { id: "member", space_id: tenantId, access_ids: [accessId], status: { type: "disabled", identity_id: identityId }, created_at: 1, updated_at: 6 };
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    const parsed = new URL(url);
    calls.push({ url: parsed, method: init.method ?? "GET", body: init.body ? JSON.parse(String(init.body)) : null });
    return new Response(JSON.stringify(membership), { status: 200, headers: { "content-type": "application/json" } });
  });
  const admin = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  assert.equal("transferOwnership" in admin.space.identityAccess, false);
  assert.equal("transferOwnership" in admin.space, false);
  assert.deepEqual(await admin.space.identityAccess.changeStatus({ space_id: tenantId, id: identityId, expected_updated_at: 5, status: { type: "disabled" } }), membership);
  await admin.space.identityAccess.changeStatus({ space_id: tenantId, id: identityId, expected_updated_at: 6, status: { type: "active" } });
  assert.deepEqual(calls.map(({ url, method, body }) => [method, url.pathname, body]), [
    ["PUT", `/v1/tenants/${tenantId}/identity-access/${identityId}/status`, { expected_updated_at: 5, status: { type: "disabled" } }],
    ["PUT", `/v1/tenants/${tenantId}/identity-access/${identityId}/status`, { expected_updated_at: 6, status: { type: "active" } }],
  ]);
  await assert.rejects(async () => admin.space.identityAccess.changeStatus({ space_id: tenantId, id: identityId.toUpperCase(), expected_updated_at: 6, status: { type: "active" } }), { name: "TypeError", message: "The identity access id must be a canonical UUID v4 picked by the app" });
  await assert.rejects(async () => admin.space.identityAccess.delete({ space_id: tenantId, id: "slug" }), TypeError);
  assert.equal(calls.length, 2);
  assert.equal("transferOwnership" in createArky({ ...fixedIdFactories, apiUrl: baseUrl }), false);
  assert.equal("buildHook" in admin.space, false);
});

test("a access and an API token give orders, payments and identities read-only or read-write access exactly as sent", async (context) => {
  const rules = [
    { type: "orders", action: "read" },
    { type: "payments", action: "write" },
    { type: "identities", action: "read", filters: [] },
    { type: "subscriptions", action: "write" },
  ];
  const tokenId = "6a1c3e85-7b29-4d04-9f6e-2c8a0d4b6e13";
  const standardTenants = { type: "ids", space_ids: [tenantId] };
  const calls = recordFetch(context, (call) => call.path.endsWith("/tokens")
    ? { type: "secret_created", token: { id: tokenId, space_id: parentTenantId, standard_tenants: standardTenants, expiry: { type: "never" } }, value: `arky_api_${"v".repeat(42)}A` }
    : { id: accessId, space_id: tenantId, key: "bookkeeping", rules, created_at: 1, updated_at: 1 });
  const admin = createArky({ apiUrl: baseUrl });
  await admin.access.create({ space_id: tenantId, id: accessId, key: "bookkeeping", rules });
  await admin.me.token.create({ id: tokenId, space_id: parentTenantId, name: "Reports", standard_tenants: standardTenants, expiry: { type: "never" } });
  await admin.me.token.create({ id: tokenId, space_id: parentTenantId, name: "Reports", standard_tenants: standardTenants, expiry: { type: "at", expires_at: 1_900_000_000_000 } });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/tenants/${tenantId}/access`, { id: accessId, key: "bookkeeping", rules }],
    ["POST", "/v1/identities/me/tokens", { id: tokenId, space_id: parentTenantId, name: "Reports", standard_tenants: standardTenants, expiry: { type: "never" } }],
    ["POST", "/v1/identities/me/tokens", { id: tokenId, space_id: parentTenantId, name: "Reports", standard_tenants: standardTenants, expiry: { type: "at", expires_at: 1_900_000_000_000 } }],
  ]);
});

test("a submit_forms grant names its mode, Instant or a challenge provider, and a provider the tenant can't use is refused at its permission", async (context) => {
  const providerId = "4f2a8c61-9d37-4b05-a1e8-6c3d9f7b2e50";
  const visitors = [{ type: "submit_forms", mode: { type: "challenge", provider_id: providerId }, filters: [{ type: "keys", keys: ["kontakt"] }] }];
  const patients = [{ type: "submit_forms", mode: { type: "instant" }, filters: [] }];
  const refusal = errorResponse(400, "GENERAL.VALIDATION_FAILED", "Validation failed", {
    validation_errors: [{ field: "rules.0", error: "PERMISSION.CHALLENGE_PROVIDER_UNUSABLE" }],
  });
  const calls = recordFetch(context, (call, count) => count === 3
    ? refusal
    : { id: accessId, space_id: tenantId, key: call.body.key, rules: call.body.rules, created_at: 1, updated_at: count });
  const admin = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  assert.deepEqual((await admin.access.create({ space_id: tenantId, id: accessId, key: "visitors", rules: visitors })).rules, visitors);
  assert.deepEqual((await admin.access.update({ space_id: tenantId, id: accessId, expected_updated_at: 1, key: "patients", rules: patients })).rules, patients);
  await assert.rejects(admin.access.update({ space_id: tenantId, id: accessId, expected_updated_at: 2, key: "visitors", rules: visitors }), (error) => {
    assert.equal(error.statusCode, 400);
    assert.equal(error.code, "GENERAL.VALIDATION_FAILED");
    assert.deepEqual(error.validationErrors, [{ field: "rules.0", error: "PERMISSION.CHALLENGE_PROVIDER_UNUSABLE" }]);
    return true;
  });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/tenants/${tenantId}/access`, { id: accessId, key: "visitors", rules: visitors }],
    ["PUT", `/v1/tenants/${tenantId}/access/${accessId}`, { expected_updated_at: 1, key: "patients", rules: patients }],
    ["PUT", `/v1/tenants/${tenantId}/access/${accessId}`, { expected_updated_at: 2, key: "visitors", rules: visitors }],
  ]);
});

test("a subscription access's product deliveries carry their offset and window, and a repeating one its cadence and count, both ways", async (context) => {
  const rules = [
    { type: "get_product", variant_ids: ["6a1f3d58-2c94-4e07-b8d6-1f5a7c3e9b20"], quantity: 1, delivery: { type: "once_per_period", offset: 2, window: 5 }, allocation_weight: 1 },
    { type: "get_product", variant_ids: ["9e2c4a71-6d38-4b15-a0f7-3c8e1d5b2a96"], quantity: 60, delivery: { type: "repeating_in_period", cadence: { interval: "month", interval_count: 1 }, count: { type: "per_period" }, offset: 0, window: 7 }, allocation_weight: 1 },
    { type: "get_product", variant_ids: ["2b8e6f14-9c57-4a30-8d2e-5f1a7b3c9e64"], quantity: 2, delivery: { type: "repeating_in_period", cadence: { interval: "week", interval_count: 2 }, count: { type: "per_delivery" }, offset: 1, window: 3 }, allocation_weight: 0 },
  ];
  const ids = ["0c4e8a27-5b16-4d93-9f2a-7e1b3c6d8a40", "3d7b1e95-8a42-4c60-9e1f-2b6d4a8c0e73", "7f5a2c18-4e93-4d06-b1a8-6c2e9f4b7d31"];
  const product_choices = rules.map(({ type, ...rule }, index) => ({ ...rule, entitlement_id: ids[index] }));
  const calls = recordFetch(context, (call) => ({ id: accessId, space_id: tenantId, key: call.body.key, rules: call.body.rules, product_choices, created_at: 1, updated_at: 1 }));
  const admin = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const created = await admin.access.create({ space_id: tenantId, id: accessId, key: "supply", rules });
  assert.deepEqual(created.rules, rules);
  assert.deepEqual(created.product_choices, product_choices);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/tenants/${tenantId}/access`, { id: accessId, key: "supply", rules }],
  ]);
});

test("read_indexes access checks and Access commands omit removed expected_indexes", async (context) => {
  const rules = [{ type: "read_indexes", keys: ["products"] }];
  const body = { key: "discovery", fields: [], rules };
  const calls = recordFetch(context, () => ({ id: accessId, space_id: tenantId, key: body.key, rules, fields: [] }));
  const admin = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  await admin.access.create({ space_id: tenantId, id: accessId, ...body });
  await admin.access.update({ space_id: tenantId, id: accessId, expected_updated_at: 2, ...body });
  assert.deepEqual(calls.map((call) => call.body), [{ id: accessId, ...body }, { expected_updated_at: 2, ...body }]);

  const access = accessOf(...rules);
  assert.equal(tenantAccessHolds(access, "read_indexes"), true);
  assert.equal(tenantAccessReads(access, "read_indexes"), false);
  assert.equal(tenantAccessPermits(access, "read_indexes"), false);
  assert.equal(tenantAccessReads(access, "products"), false);
});

test("tenant access helpers follow the Server's tenant-wide and area checks", () => {
  const resourceId = "3c7e1a95-2d48-4b06-8f3a-9e5c1b7d2a40";
  const otherAccessId = "6e2c4a80-1f39-4d75-b6a8-0c9e3d5f7b12";
  const thirdAccessId = "8a4c6e02-3b51-4f97-a8c0-2e1d5f7b9c34";
  const picker = accessOf(
    { type: "fulfillment", filters: atBranches([locationB]) },
    { type: "inventory", filters: atBranches([locationA]) },
  );
  assert.equal(tenantAccessIsAdmin(picker), false);
  assert.equal(tenantAccessHolds(picker, "fulfillment"), true);
  assert.equal(tenantAccessReads(picker, "fulfillment"), false);
  assert.equal(tenantAccessPermits(picker, "fulfillment"), false);
  assert.equal(tenantAccessCovers(picker, "fulfillment", locationB), true);
  assert.equal(tenantAccessCovers(picker, "fulfillment", locationA), false);
  assert.equal(tenantAccessCovers(picker, "inventory", locationA), true);
  assert.deepEqual(tenantAccessLocations(picker, "fulfillment"), { type: "at_locations", tenant_location_ids: [locationB] });
  assert.equal(tenantAccessHolds(picker, "orders"), false);

  const narrowed = accessOf({ type: "fulfillment", filters: [...atBranches([locationA, locationB]), ...atBranches([locationB])] });
  assert.deepEqual(tenantAccessLocations(narrowed, "fulfillment"), { type: "at_locations", tenant_location_ids: [locationB] }, "the filters of one permission all hold");
  assert.equal(tenantAccessCovers(narrowed, "fulfillment", locationA), false);
  assert.equal(tenantAccessCovers(narrowed, "fulfillment", locationB), true);

  const twoBranches = { owner: false, access_definitions: [
    accessEntry(accessId, [{ type: "fulfillment", filters: atBranches([locationB]) }]),
    accessEntry(otherAccessId, [{ type: "fulfillment", filters: atBranches([locationA]) }]),
  ] };
  assert.deepEqual(tenantAccessLocations(twoBranches, "fulfillment"), { type: "at_locations", tenant_location_ids: [locationA, locationB].sort() }, "the rules of every access add up");
  assert.equal(tenantAccessLocations(twoBranches, "inventory"), null);
  assert.equal(tenantAccessCovers(twoBranches, "fulfillment", locationA), true);
  const everywhere = { ...twoBranches, access_definitions: [...twoBranches.access_definitions, accessEntry(thirdAccessId, [{ type: "fulfillment", filters: [] }])] };
  assert.deepEqual(tenantAccessLocations(everywhere, "fulfillment"), { type: "all" });
  assert.equal(tenantAccessReads(everywhere, "fulfillment"), true);
  assert.equal(tenantAccessPermits(everywhere, "fulfillment"), true);

  const bookkeeping = accessOf(
    { type: "orders", action: "read" },
    { type: "payments", action: "write" },
    { type: "subscriptions", action: "write" },
  );
  assert.equal(tenantAccessReads(bookkeeping, "orders"), true);
  assert.equal(tenantAccessPermits(bookkeeping, "orders"), false);
  assert.equal(tenantAccessPermits(bookkeeping, "payments"), true);
  assert.equal(tenantAccessPermits(bookkeeping, "subscriptions"), true);
  assert.equal(tenantAccessHolds(bookkeeping, "marketing"), false);

  const atSarajevo = [{ type: "booked_at_locations", tenant_location_ids: [locationA] }];
  const nurse = accessOf(
    { type: "identities", action: "write", filters: atSarajevo },
    { type: "identities", action: "read", filters: [] },
    {
      type: "bookings", action: "write",
      filters: [{ type: "on_resources", booking_resource_ids: [resourceId] }, { type: "at_locations", tenant_location_ids: [locationA] }],
    },
    { type: "collections", action: "write", filters: [{ type: "in_collections", collection_ids: [resourceId] }, { type: "own", key: "doctor" }] },
    { type: "layouts", action: "read" },
    { type: "identities_deny", filters: [{ type: "in_records", record_ids: ["1b7d3f95-6c28-4a40-8e13-5f9a2c7e0d64"] }] },
  );
  assert.equal(tenantAccessHolds(nurse, "identities"), true);
  assert.equal(tenantAccessReads(nurse, "identities"), true);
  assert.equal(tenantAccessPermits(nurse, "identities"), false, "a filtered write and a tenant-wide read make no tenant-wide write");
  assert.equal(tenantAccessHolds(nurse, "bookings"), true);
  assert.equal(tenantAccessReads(nurse, "bookings"), false);
  assert.equal(tenantAccessHolds(nurse, "collections"), true);
  assert.equal(tenantAccessReads(nurse, "collections"), false);
  assert.equal(tenantAccessReads(nurse, "layouts"), true);
  assert.equal(tenantAccessPermits(nurse, "layouts"), false);
  assert.equal(tenantAccessHolds(nurse, "identities_deny"), true);

  const reception = accessOf(
    { type: "conversations", action: "write", filters: [{ type: "in_inboxes", inbox_ids: [resourceId] }] },
    { type: "transcription" },
  );
  assert.equal(tenantAccessHolds(reception, "conversations"), true);
  assert.equal(tenantAccessReads(reception, "conversations"), false, "an inbox filter reaches only that inbox's conversations");
  assert.equal(tenantAccessPermits(reception, "transcription"), true);
  assert.equal(tenantAccessHolds(nurse, "transcription"), false);

  const admin = accessOf({ type: "admin" });
  assert.equal(tenantAccessIsAdmin(admin), true);
  for (const type of [
    "admin",
    "orders",
    "fulfillment",
    "bookings",
    "identities",
    "collections",
    "create_records",
    "layouts",
    "conversations",
    "analytics",
    "transcription",
    "standard_tenants",
    "standard_tenant_access_grants",
    "verification_activity",
    "usage_billing",
  ]) {
    assert.equal(tenantAccessHolds(admin, type), true, type);
    assert.equal(tenantAccessReads(admin, type), true, type);
    assert.equal(tenantAccessPermits(admin, type), true, type);
  }
  assert.equal(tenantAccessCovers(admin, "inventory", locationB), true);
  assert.deepEqual(tenantAccessLocations(admin, "inventory"), { type: "all" });
  for (const excluded of [
    "read_indexes",
    "product_allowance",
    "purchase_limit",
    "calls",
    "identities_deny",
    "receive_bookings",
    "create_identity",
    "network_tenants",
    "own_records",
    "parent_access_grants",
    "parent_delegates",
    "company_admin",
    "company_access_grants",
    "company_orders",
  ]) {
    assert.equal(tenantAccessHolds(admin, excluded), false, excluded);
    assert.equal(tenantAccessReads(admin, excluded), false, excluded);
    assert.equal(tenantAccessPermits(admin, excluded), false, excluded);
  }
  const grantManager = accessOf(
    { type: "access_grants", filters: [{ type: "access_keys", keys: ["cashier"] }] },
    { type: "delegates", filters: [{ type: "on_identity", filters: [] }] },
    { type: "parent_access_grants", filters: [{ type: "access_definitions", access_ids: [otherAccessId] }] },
    { type: "parent_delegates", filters: [] },
    { type: "company_access_grants" },
  );
  assert.equal(tenantAccessPermits(grantManager, "parent_delegates"), true);
  assert.equal(tenantAccessPermits(grantManager, "company_access_grants"), true);
  assert.equal(tenantAccessReads(grantManager, "access_grants"), false);
  assert.equal(tenantAccessHolds(grantManager, "delegates"), true);
  const adminWithCalls = { ...admin, access_definitions: [...admin.access_definitions, accessEntry(otherAccessId, [{ type: "calls", filters: [] }])] };
  assert.equal(tenantAccessReads(adminWithCalls, "calls"), true);
  assert.equal(tenantAccessPermits(adminWithCalls, "calls"), true);
  const oneLine = accessOf({ type: "calls", filters: [{ type: "on_providers", provider_ids: [resourceId] }] });
  assert.equal(tenantAccessHolds(oneLine, "calls"), true);
  assert.equal(tenantAccessReads(oneLine, "calls"), false);

  const owner = { owner: true, access_definitions: [] };
  assert.equal(tenantAccessIsAdmin(owner), true);
  assert.equal(tenantAccessPermits(owner, "orders"), true);
  assert.equal(tenantAccessPermits(owner, "layouts"), true);
  assert.equal(tenantAccessHolds(owner, "calls"), false);
  assert.equal(tenantAccessHolds(owner, "read_indexes"), false);

  assert.equal(tenantAccessIsAdmin(null), false);
  assert.equal(tenantAccessHolds(undefined, "orders"), false);
  assert.equal(tenantAccessReads(null, "orders"), false);
  assert.equal(tenantAccessPermits(null, "orders"), false);
  assert.equal(tenantAccessCovers(null, "fulfillment", locationA), false);
  assert.equal(tenantAccessLocations(null, "fulfillment"), null);
  assert.equal(tenantAccessHolds({ owner: false, access_definitions: [] }, "orders"), false);
});

test("own workspace discovery retains each Tenant key and access without public presentation reads", async (context) => {
  const calls = [];
  const memberships = ["first-tenant", "second-tenant"].map((tenant_key, index) => ({
    id: `membership-${index}`, space_id: index === 0 ? tenantId : identityId, tenant_key,
    access_ids: [accessId], access: {
      owner: false,
      access_definitions: [accessEntry(accessId, [{ type: "orders", action: index === 0 ? "write" : "read" }])],
    }, status: { type: "active", identity_id: identityId },
    created_at: 1, updated_at: 1,
  }));
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ path: new URL(url).pathname, method: init.method ?? "GET" });
    return Response.json({ items: memberships, cursor: null });
  });
  const arky = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const page = await arky.me.findMemberships({ index: "my-memberships", limit: 20 });
  assert.deepEqual(page.items.map(({ tenant_key }) => tenant_key), ["first-tenant", "second-tenant"]);
  assert.deepEqual(page.items.map(({ access }) => access.access_definitions[0].rules[0]), [{ type: "orders", action: "write" }, { type: "orders", action: "read" }]);
  assert.deepEqual(calls, [{ path: "/v1/identities/me/memberships/query", method: "POST" }]);
});

test("a nonexpiring email invite is explicitly resent and accepted with its current version", async (context) => {
  const status = { type: "invited_email", email: "packer@example.test", language: "en" };
  const invited = { id: identityId, space_id: tenantId, tenant_key: "contract-tenant", tenant_type: { type: "standard", network_tenant_id: parentTenantId, identity_id: identityId, domains: [], records: [] }, access_ids: [accessId], access: { owner: false, access_definitions: [] }, status, created_at: 1, updated_at: 2 };
  const accepted = { id: identityId, space_id: tenantId, access_ids: [accessId], status: { type: "active", identity_id: identityId }, created_at: 1, updated_at: 3 };
  const membership = { id: identityId, space_id: tenantId, access_ids: [accessId], status, created_at: 1, updated_at: 2 };
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    const parsed = new URL(url);
    const call = { url: parsed, method: init.method ?? "GET", body: init.body ? JSON.parse(String(init.body)) : null };
    calls.push(call);
    const body = parsed.pathname === `/v1/tenants/${tenantId}/identity-access` ? membership : parsed.pathname.endsWith("/invitation") ? true : parsed.pathname.endsWith("/accept") ? accepted : invited;
    return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
  });
  const arky = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const invite = { space_id: tenantId, id: identityId, invite: { type: "email", email: "packer@example.test", language: "en" }, access_ids: [accessId] };
  assert.deepEqual(await arky.space.identityAccess.invite(invite), membership, "the invite answers the membership it made");
  assert.equal(await arky.space.identityAccess.resendInvite({ space_id: tenantId, id: identityId, expected_updated_at: 2 }), true);
  const own = await arky.space.identityAccess.getOwn({ space_id: tenantId });
  assert.deepEqual(own.status, status);
  assert.deepEqual(await arky.space.identityAccess.acceptInvite({ space_id: tenantId, id: own.id, expected_updated_at: own.updated_at }), accepted);
  assert.deepEqual(calls.map(({ url, method, body }) => [method, url.pathname, body]), [
    ["POST", `/v1/tenants/${tenantId}/identity-access`, { id: identityId, invite: invite.invite, access_ids: [accessId] }],
    ["POST", `/v1/tenants/${tenantId}/identity-access/${identityId}/invitation`, { expected_updated_at: 2 }],
    ["GET", `/v1/tenants/${tenantId}/identity-access/me`, null],
    ["POST", `/v1/tenants/${tenantId}/identity-access/${identityId}/accept`, { expected_updated_at: 2 }],
  ]);
  for (const space_id of [undefined, "slug", tenantId.toUpperCase()]) {
    await assert.rejects(async () => arky.space.identityAccess.acceptInvite({ space_id, id: identityId, expected_updated_at: 2 }), { name: "TypeError", message: "A Tenant target must be an explicit canonical UUID-v4" });
  }
  assert.equal(calls.length, 4);
});

test("a membership delete sends the exact read version in the query with no body and preserves request options", async (context) => {
  const calls = [];
  const successes = [];
  const controller = new AbortController();
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({
      url: new URL(url),
      method: init.method,
      body: init.body ? JSON.parse(String(init.body)) : null,
      headers: new Headers(init.headers),
      signal: init.signal,
    });
    return Response.json(true, {
      headers: { "x-request-id": `membership-removal-${calls.length}` },
    });
  });
  const arky = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const options = {
    headers: { "X-Trace-Id": "membership-removal" },
    signal: controller.signal,
    params: { expected_updated_at: 99 },
    onSuccess: (result) => { successes.push(result); },
    onError: () => { assert.fail("A successful delete must not invoke onError"); },
  };
  assert.equal(await arky.space.identityAccess.delete({ space_id: tenantId, id: accessId, expected_updated_at: 7 }, options), true);
  assert.equal(await arky.space.identityAccess.delete({ space_id: tenantId, id: accessId, expected_updated_at: 8 }, options), true);
  assert.deepEqual(calls.map(({ url, method, body }) => [method, url.pathname + url.search, body]), [
    ["DELETE", `/v1/tenants/${tenantId}/identity-access/${accessId}?expected_updated_at=7`, null],
    ["DELETE", `/v1/tenants/${tenantId}/identity-access/${accessId}?expected_updated_at=8`, null],
  ]);
  for (const call of calls) {
    assert.equal(call.headers.get("Content-Type"), "application/json");
    assert.equal(call.headers.get("X-Trace-Id"), "membership-removal");
    assert.equal(call.headers.get("Authorization"), "Bearer arky_api_ttttttttttttttttttttttttttttttttttttttttttA");
    assert.equal(call.signal, controller.signal);
  }
  assert.deepEqual(successes.map(({ data, method, url, status }) => [data, method, url, status]), [
    [true, "DELETE", `${baseUrl}/v1/tenants/${tenantId}/identity-access/${accessId}?expected_updated_at=7`, 200],
    [true, "DELETE", `${baseUrl}/v1/tenants/${tenantId}/identity-access/${accessId}?expected_updated_at=8`, 200],
  ]);
  assert.equal(successes.some((success) => "request_id" in success), false);
  assert.deepEqual(options.params, { expected_updated_at: 99 });
});

test("a membership delete preserves native authority, version and not-found refusals", async (context) => {
  const responses = [
    { status: 403, error: "GENERAL.FORBIDDEN", message: "Forbidden" },
    { status: 409, error: "GENERAL.CONFLICT", message: "The membership changed" },
    { status: 404, error: "TENANT.NOT_FOUND", message: `Tenant membership ${accessId} was not found` },
  ];
  const calls = [];
  const failures = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({
      url: new URL(url),
      method: init.method,
      body: init.body ? JSON.parse(String(init.body)) : null,
    });
    const response = responses[calls.length - 1];
    return Response.json({
      error: response.error,
      message: response.message,
      status_code: response.status,
      validation_errors: [],
    }, { status: response.status });
  });
  const arky = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  for (const response of responses) {
    await assert.rejects(arky.space.identityAccess.delete({ space_id: tenantId, id: accessId, expected_updated_at: 7 }, {
      onSuccess: () => { assert.fail("A refused delete must not invoke onSuccess"); },
      onError: (failure) => { failures.push(failure); },
    }), (error) => {
      assert.equal(error.name, "ApiError");
      assert.equal(error.code, response.error);
      assert.equal(error.statusCode, response.status);
      assert.equal(error.message, response.message);
      assert.equal(error.method, "DELETE");
      assert.equal(error.url, `${baseUrl}/v1/tenants/${tenantId}/identity-access/${accessId}?expected_updated_at=7`);
      return true;
    });
  }
  assert.deepEqual(calls.map(({ url, method, body }) => [method, url.pathname + url.search, body]), responses.map(() => [
    "DELETE", `/v1/tenants/${tenantId}/identity-access/${accessId}?expected_updated_at=7`, null,
  ]));
  assert.deepEqual(failures.map(({ method, url, status, response }) => [method, url, status, response.error]), [
    ["DELETE", `${baseUrl}/v1/tenants/${tenantId}/identity-access/${accessId}?expected_updated_at=7`, 403, "GENERAL.FORBIDDEN"],
    ["DELETE", `${baseUrl}/v1/tenants/${tenantId}/identity-access/${accessId}?expected_updated_at=7`, 409, "GENERAL.CONFLICT"],
    ["DELETE", `${baseUrl}/v1/tenants/${tenantId}/identity-access/${accessId}?expected_updated_at=7`, 404, "TENANT.NOT_FOUND"],
  ]);
});

test("a tenant access delete that finds no access, deleted or another tenant's, rejects with the Server's 404", async (context) => {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ url: new URL(url), method: init.method });
    return Response.json({ error: "GENERAL.NOT_FOUND", message: "Not found", status_code: 404, validation_errors: [] }, { status: 404 });
  });
  const arky = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  await assert.rejects(arky.access.delete({ space_id: tenantId, id: accessId, expected_updated_at: 3 }), (error) => {
    assert.equal(error.statusCode, 404);
    assert.equal(error.code, "GENERAL.NOT_FOUND");
    return true;
  });
  assert.deepEqual(calls.map(({ url, method }) => [method, url.pathname + url.search]), [
    ["DELETE", `/v1/tenants/${tenantId}/access/${accessId}?expected_updated_at=3`],
  ]);
});

test("the tenant's member list queries identity-access by access, status and account, and the space read may name its owner's email", async (context) => {
  const accessId = "1b3d5f7a-9c2e-4a4b-8d6f-0e2a4c6e8b1d";
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    const parsed = new URL(url);
    const body = init.body ? JSON.parse(String(init.body)) : null;
    calls.push([init.method ?? "GET", parsed.pathname, body]);
    const answer = parsed.pathname.endsWith("/query") ? { items: [], cursor: null } : { id: tenantId, owner_email: "owner@example.test" };
    return new Response(JSON.stringify(answer), { status: 200, headers: { "content-type": "application/json" } });
  });
  const arky = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  assert.equal("find" in arky.space.identityAccess, false);
  await arky.accessGrant.find({ space_id: tenantId, index: "identity-access", access_id: accessId, status: "invited", identity_id: identityId, limit: 20 });
  assert.equal((await arky.space.get({ id: tenantId })).owner_email, "owner@example.test");
  assert.deepEqual(calls, [
    ["POST", `/v1/tenants/${tenantId}/access-grants/query`, { index: "identity-access", access_id: accessId, status: "invited", identity_id: identityId, limit: 20 }],
    ["GET", `/v1/tenants/${tenantId}`, null],
  ]);
});
