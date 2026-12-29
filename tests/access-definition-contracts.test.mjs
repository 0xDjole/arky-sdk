import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";
import {
  spaceAccessCovers,
  spaceAccessHolds,
  spaceAccessIsAdmin,
  spaceAccessLocations,
  spaceAccessPermits,
  spaceAccessReads,
} from "../dist/utils.js";
import { errorResponse, fixedIdFactories, recordFetch } from "./helpers/arky-fixtures.mjs";

const baseUrl = "https://api.access-definitions.test";
const spaceId = "8ccad9a6-502e-440b-8373-b0fbaf36154c";
const parentSpaceId = "3f9b2d64-8a17-4c05-9e2b-6d1a4c8f0e35";
const identityId = "a35bc883-e98c-4fa9-94a2-8cbb7c3ac755";
const accessId = "5b7e2c94-1d38-4f60-a9e5-3c8d0f2b6a17";
const locationA = "0d4f8b26-7a13-4c95-b2e8-6f1a3d9c5e70";
const locationB = "9e3a6c10-4b27-4d8f-a5c1-2e7b9d0f3a64";
const ruleId = (index) => `4c6e8a0b-2d1f-4b3a-9c5e-${String(index).padStart(12, "0")}`;
const ruleRows = (types) => types.map((type, index) => ({ id: ruleId(index), type }));
const storedRules = (rules) => rules.map((rule) => ({ ...rule, space_id: spaceId, access_id: accessId, created_at: 1, updated_at: 1 }));
const accessEntry = (access_id, types) => ({ access_id, space_id: spaceId, key: "team", source: { type: "identity_access" }, rules: ruleRows(types) });
const accessOf = (...rules) => ({ owner: false, accesses: [accessEntry(accessId, rules)] });
const everything = { type: "all" };
const atBranches = (ids) => ({ type: "selected", location_ids: ids });
const filtered = (...filters) => ({ type: "filtered", filters });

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
  const spaces = { index: "platform_spaces", query: "Workspace", limit: 1, sort_field: "key", sort_direction: "desc" };
  assert.deepEqual(await admin.platform.findSpaces({ space_id: spaceId, ...spaces }), { items: [], cursor });
  assert.equal(calls.length, 1);
  assert.deepEqual(await admin.platform.findSpaces({ space_id: spaceId, ...spaces, cursor }), { items: [], cursor: null });
  assert.equal(calls[1].method, "POST");
  assert.equal(calls[1].url.pathname, `/v1/spaces/${spaceId}/platform/spaces/query`);
  assert.deepEqual(calls[1].body, { ...spaces, cursor });
});

test("membership rules use an exact space read while me.findMemberships preserves opaque pages", async (context) => {
  const calls = [];
  const cursor = "memberships:/+==";
  const membership = { id: "member", space_id: spaceId, space_key: "contract-space", space_type: { type: "standard", network_space_id: parentSpaceId, identity_id: identityId, status: { type: "active" }, domains: [] }, access_ids: [accessId],
    access: accessOf({ type: "fulfillment_at_locations", action: "write", location_ids: [locationA] }), status: { type: "active", identity_id: identityId },
    created_at: 1, updated_at: 1 };
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    const parsed = new URL(url);
    calls.push({ url: parsed, method: init.method ?? "GET", headers: new Headers(init.headers), body: init.body ? JSON.parse(String(init.body)) : null });
    const body = parsed.pathname.endsWith("/identity-access/me") ? membership : { items: [], cursor: parsed.pathname.endsWith("/me/memberships/query") && !JSON.parse(String(init.body)).cursor ? cursor : null };
    return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
  });
  const admin = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  assert.deepEqual(await admin.space.identityAccess.getOwn({ space_id: spaceId }, { headers: { "X-Trace-Id": "permission" } }), membership);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url.pathname, `/v1/spaces/${spaceId}/identity-access/me`);
  assert.equal(calls[0].headers.get("X-Trace-Id"), "permission");
  assert.deepEqual(await admin.me.findMemberships({ index: "my-memberships", limit: 20 }), { items: [], cursor });
  assert.equal(calls.length, 2);
  assert.deepEqual(await admin.me.findMemberships({ index: "my-memberships", limit: 20, cursor }), { items: [], cursor: null });
  assert.deepEqual(calls[2].body, { index: "my-memberships", limit: 20, cursor });
  assert.equal(calls[2].url.pathname, "/v1/identities/me/memberships/query");
  assert.equal(calls[2].method, "POST");
  for (const space_id of [undefined, "slug", spaceId.toUpperCase()]) {
    await assert.rejects(async () => admin.space.identityAccess.getOwn({ space_id }), { name: "TypeError", message: "A Space target must be an explicit canonical UUID-v4" });
  }
  assert.equal(calls.length, 3);
});

test("space access definitions are created under an app-picked id and use exact id/key routes, versioned updates and deletes", async (context) => {
  const warehouse = ruleRows([{ type: "inventory", action: "write", scope: everything }]);
  const access = { id: accessId, space_id: spaceId, key: "warehouse", conditions: [], rules: storedRules(warehouse), product_choices: [], created_at: 1, updated_at: 2 };
  const picker = [
    ...warehouse,
    { id: ruleId(1), type: { type: "fulfillment", action: "write", scope: atBranches([locationA]) } },
    { id: ruleId(2), type: { type: "orders", action: "read" } },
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
  assert.deepEqual(await admin.access.create({ space_id: spaceId, id: accessId, key: access.key, rules: warehouse }), access);
  await admin.access.update({ space_id: spaceId, id: accessId, expected_updated_at: 2, key: "picker", rules: picker });
  await admin.access.get({ space_id: spaceId, id: accessId });
  await admin.access.getByKey({ space_id: spaceId, key: access.key });
  assert.deepEqual(await admin.access.find({ space_id: spaceId, index: "access", limit: 20 }), { items: [access], cursor: null });
  assert.deepEqual(await admin.access.delete({ space_id: spaceId, id: accessId, expected_updated_at: 3 }), { deleted: true });
  assert.deepEqual(calls.map(({ url, method }) => [method, url.pathname + url.search]), [
    ["POST", `/v1/spaces/${spaceId}/access`],
    ["PUT", `/v1/spaces/${spaceId}/access/${accessId}`],
    ["GET", `/v1/spaces/${spaceId}/access/${accessId}`],
    ["GET", `/v1/spaces/${spaceId}/access/by-key/${access.key}`],
    ["POST", `/v1/spaces/${spaceId}/access/query`],
    ["DELETE", `/v1/spaces/${spaceId}/access/${accessId}?expected_updated_at=3`],
  ]);
  assert.deepEqual(calls[0].body, { id: accessId, key: "warehouse", rules: warehouse });
  assert.deepEqual(calls[1].body, { expected_updated_at: 2, key: "picker", rules: picker });
  assert.equal(calls[5].body, null);
  await assert.rejects(async () => admin.access.create({ space_id: spaceId, id: "warehouse", key: access.key, rules: warehouse }), {
    name: "TypeError",
    message: "The access id must be a canonical UUID v4 picked by the app",
  });
  await assert.rejects(async () => admin.access.create({ space_id: spaceId, id: accessId, key: access.key, rules: [{ type: { type: "orders", action: "read" } }] }), {
    name: "TypeError",
    message: "Every access rule carries an id picked by the app",
  });
  await assert.rejects(async () => admin.access.update({ space_id: spaceId, id: accessId, expected_updated_at: 2, key: access.key, rules: [{ type: "orders", action: "read" }] }), {
    name: "TypeError",
    message: "Every access rule carries an id picked by the app",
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
  await admin.space.identityAccess.invite({ space_id: spaceId, id: identityId, invite, access_ids: [accessId] });
  await admin.space.identityAccess.updateAccess({ space_id: spaceId, id: identityId, expected_updated_at: 5, access_ids: [accessId] });
  assert.deepEqual(calls.map(({ url, method, body }) => [method, url.pathname, body]), [
    ["POST", `/v1/spaces/${spaceId}/identity-access`, { id: identityId, invite, access_ids: [accessId] }],
    ["PUT", `/v1/spaces/${spaceId}/identity-access/${identityId}/access`, { expected_updated_at: 5, access_ids: [accessId] }],
  ]);
  await assert.rejects(async () => admin.space.identityAccess.updateAccess({ space_id: spaceId, id: "slug", expected_updated_at: 5, access_ids: [] }), { name: "TypeError", message: "The identity access id must be a canonical UUID v4 picked by the app" });
  assert.equal(calls.length, 2);
});

test("one team member is read by id, with the person behind the seat", async (context) => {
  const member = { user: { id: identityId, email: "packer@example.test", number: null }, identity_access: { id: accessId, space_id: spaceId, access_ids: [accessId], status: { type: "active", identity_id: identityId }, created_at: 1, updated_at: 2 } };
  const calls = recordFetch(context, () => member);
  const admin = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  assert.deepEqual(await admin.space.identityAccess.get({ space_id: spaceId, id: accessId }), member);
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [["GET", `/v1/spaces/${spaceId}/identity-access/${accessId}`, {}, null]]);
  await assert.rejects(async () => admin.space.identityAccess.get({ space_id: spaceId, id: "slug" }), { name: "TypeError", message: "The identity access id must be a canonical UUID v4 picked by the app" });
  assert.equal(calls.length, 1);
});

test("a member's branches come from the rules of its accesses, so no call sets a member's locations", () => {
  const admin = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  assert.equal("updateLocations" in admin.space.identityAccess, false);
  assert.equal("member" in admin.space, false);
});

test("a Standard space reads the accesses its Network space shares with it, a page at a time", async (context) => {
  const parentAccessId = "2e4a6c8e-0b1d-4f3a-9c5e-7a9c1e3b5d7f";
  const shared = { id: parentAccessId, space_id: parentSpaceId, key: "reception", conditions: [], rules: ruleRows([{ type: "bookings", action: "write", scope: everything }]), product_choices: [], created_at: 1, updated_at: 1 };
  const calls = recordFetch(context, (_call, count) => ({ items: count === 1 ? [shared] : [], cursor: count === 1 ? "accesses:/+=" : null }));
  const admin = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const first = await admin.parentAccess.find({ space_id: spaceId, limit: 10 });
  assert.deepEqual(first, { items: [shared], cursor: "accesses:/+=" });
  await admin.parentAccess.find({ space_id: spaceId, limit: 10, cursor: first.cursor });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `/v1/spaces/${spaceId}/parent-access`, { limit: "10" }, null],
    ["GET", `/v1/spaces/${spaceId}/parent-access`, { limit: "10", cursor: "accesses:/+=" }, null],
  ]);
  assert.equal("networkAccess" in admin.space, false);
});

test("agentIdentityAccess is removed because agent access grants live on inbox steps", () => {
  const admin = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  assert.equal("agentIdentityAccess" in admin, false);
});

test("a space has no owner transfer, and members are paused and resumed by status", async (context) => {
  const membership = { id: "member", space_id: spaceId, access_ids: [accessId], status: { type: "disabled", identity_id: identityId }, created_at: 1, updated_at: 6 };
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    const parsed = new URL(url);
    calls.push({ url: parsed, method: init.method ?? "GET", body: init.body ? JSON.parse(String(init.body)) : null });
    return new Response(JSON.stringify(membership), { status: 200, headers: { "content-type": "application/json" } });
  });
  const admin = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  assert.equal("transferOwnership" in admin.space.identityAccess, false);
  assert.equal("transferOwnership" in admin.space, false);
  assert.deepEqual(await admin.space.identityAccess.changeStatus({ space_id: spaceId, id: identityId, expected_updated_at: 5, status: { type: "disabled" } }), membership);
  await admin.space.identityAccess.changeStatus({ space_id: spaceId, id: identityId, expected_updated_at: 6, status: { type: "active" } });
  assert.deepEqual(calls.map(({ url, method, body }) => [method, url.pathname, body]), [
    ["PUT", `/v1/spaces/${spaceId}/identity-access/${identityId}/status`, { expected_updated_at: 5, status: { type: "disabled" } }],
    ["PUT", `/v1/spaces/${spaceId}/identity-access/${identityId}/status`, { expected_updated_at: 6, status: { type: "active" } }],
  ]);
  await assert.rejects(async () => admin.space.identityAccess.changeStatus({ space_id: spaceId, id: identityId.toUpperCase(), expected_updated_at: 6, status: { type: "active" } }), { name: "TypeError", message: "The identity access id must be a canonical UUID v4 picked by the app" });
  await assert.rejects(async () => admin.space.identityAccess.delete({ space_id: spaceId, id: "slug" }), TypeError);
  assert.equal(calls.length, 2);
  assert.equal("transferOwnership" in createArky({ ...fixedIdFactories, apiUrl: baseUrl }), false);
  assert.equal("buildHook" in admin.space, false);
});

test("an access and an API token give orders, payments and identities read-only or read-write access exactly as sent", async (context) => {
  const rules = ruleRows([
    { type: "orders", action: "read" },
    { type: "payments", action: "write" },
    { type: "identities", action: "read" },
    { type: "subscriptions", action: "write" },
  ]);
  const tokenId = "6a1c3e85-7b29-4d04-9f6e-2c8a0d4b6e13";
  const spaces = { type: "own_space_and_selected_standard", space_ids: [spaceId] };
  const calls = recordFetch(context, (call) => call.path.endsWith("/tokens")
    ? { type: "secret_created", token: { id: tokenId, space_id: parentSpaceId, spaces, expires: { type: "never" } }, value: `arky_api_${"v".repeat(42)}A` }
    : { id: accessId, space_id: spaceId, key: "bookkeeping", rules, created_at: 1, updated_at: 1 });
  const admin = createArky({ apiUrl: baseUrl });
  await admin.access.create({ space_id: spaceId, id: accessId, key: "bookkeeping", rules });
  await admin.me.token.create({ id: tokenId, space_id: parentSpaceId, name: "Reports", spaces, expires: { type: "never" } });
  await admin.me.token.create({ id: tokenId, space_id: parentSpaceId, name: "Reports", spaces, expires: { type: "at", at: 1_900_000_000_000 } });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${spaceId}/access`, { id: accessId, key: "bookkeeping", rules }],
    ["POST", "/v1/identities/me/tokens", { id: tokenId, space_id: parentSpaceId, name: "Reports", spaces, expires: { type: "never" } }],
    ["POST", "/v1/identities/me/tokens", { id: tokenId, space_id: parentSpaceId, name: "Reports", spaces, expires: { type: "at", at: 1_900_000_000_000 } }],
  ]);
});

test("a create_records rule names its mode and fields, Instant or a challenge provider, and a provider the space can't use is refused at its permission", async (context) => {
  const providerId = "4f2a8c61-9d37-4b05-a1e8-6c3d9f7b2e50";
  const visitors = ruleRows([{
    type: "create_records_filtered",
    mode: { type: "challenge", provider_id: providerId },
    filters: [{ type: "in_collection_keys", keys: ["kontakt"] }],
    fields: { type: "ids", field_ids: ["7d9f1b3c-5e2a-4c4d-8f6b-0a1c3e5d7f92"] },
  }]);
  const patients = ruleRows([{ type: "create_records", mode: { type: "instant" }, fields: { type: "all" } }]);
  const refusal = errorResponse(400, "GENERAL.VALIDATION_FAILED", "Validation failed", {
    validation_errors: [{ field: "rules.0", error: "PERMISSION.CHALLENGE_PROVIDER_UNUSABLE" }],
  });
  const calls = recordFetch(context, (call, count) => count === 3
    ? refusal
    : { id: accessId, space_id: spaceId, key: call.body.key, rules: call.body.rules, created_at: 1, updated_at: count });
  const admin = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  assert.deepEqual((await admin.access.create({ space_id: spaceId, id: accessId, key: "visitors", rules: visitors })).rules, visitors);
  assert.deepEqual((await admin.access.update({ space_id: spaceId, id: accessId, expected_updated_at: 1, key: "patients", rules: patients })).rules, patients);
  await assert.rejects(admin.access.update({ space_id: spaceId, id: accessId, expected_updated_at: 2, key: "visitors", rules: visitors }), (error) => {
    assert.equal(error.statusCode, 400);
    assert.equal(error.code, "GENERAL.VALIDATION_FAILED");
    assert.deepEqual(error.validationErrors, [{ field: "rules.0", error: "PERMISSION.CHALLENGE_PROVIDER_UNUSABLE" }]);
    return true;
  });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${spaceId}/access`, { id: accessId, key: "visitors", rules: visitors }],
    ["PUT", `/v1/spaces/${spaceId}/access/${accessId}`, { expected_updated_at: 1, key: "patients", rules: patients }],
    ["PUT", `/v1/spaces/${spaceId}/access/${accessId}`, { expected_updated_at: 2, key: "visitors", rules: visitors }],
  ]);
});

test("a subscription access's product deliveries carry their offset and window, and a repeating one its cadence and count, both ways", async (context) => {
  const types = [
    { type: "get_product", variant_ids: ["6a1f3d58-2c94-4e07-b8d6-1f5a7c3e9b20"], quantity: 1, delivery: { type: "once_per_period", offset: 2, window: 5 }, allocation_weight: 1 },
    { type: "get_product", variant_ids: ["9e2c4a71-6d38-4b15-a0f7-3c8e1d5b2a96"], quantity: 60, delivery: { type: "repeating_in_period", cadence: { interval: "month", interval_count: 1 }, count: { type: "per_period" }, offset: 0, window: 7 }, allocation_weight: 1 },
    { type: "get_product", variant_ids: ["2b8e6f14-9c57-4a30-8d2e-5f1a7b3c9e64"], quantity: 2, delivery: { type: "repeating_in_period", cadence: { interval: "week", interval_count: 2 }, count: { type: "per_delivery" }, offset: 1, window: 3 }, allocation_weight: 0 },
  ];
  const rules = ruleRows(types);
  const product_choices = rules.map(({ id, type: { type, ...rule } }) => ({ access_rule_id: id, ...rule }));
  const calls = recordFetch(context, (call) => ({ id: accessId, space_id: spaceId, key: call.body.key, rules: call.body.rules, product_choices, created_at: 1, updated_at: 1 }));
  const admin = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const created = await admin.access.create({ space_id: spaceId, id: accessId, key: "supply", rules });
  assert.deepEqual(created.rules, rules);
  assert.deepEqual(created.product_choices, product_choices);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${spaceId}/access`, { id: accessId, key: "supply", rules }],
  ]);
});

test("read_indexes access checks and Access commands omit removed expected_indexes", async (context) => {
  const types = [{ type: "read_indexes", keys: ["products"] }];
  const rules = ruleRows(types);
  const body = { key: "discovery", rules };
  const calls = recordFetch(context, () => ({ id: accessId, space_id: spaceId, key: body.key, conditions: [], rules: storedRules(rules), product_choices: [], created_at: 1, updated_at: 1 }));
  const admin = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  await admin.access.create({ space_id: spaceId, id: accessId, ...body });
  await admin.access.update({ space_id: spaceId, id: accessId, expected_updated_at: 2, ...body });
  assert.deepEqual(calls.map((call) => call.body), [{ id: accessId, ...body }, { expected_updated_at: 2, ...body }]);

  const access = accessOf(...types);
  assert.equal(spaceAccessHolds(access, "read_indexes"), true);
  assert.equal(spaceAccessReads(access, "read_indexes"), false);
  assert.equal(spaceAccessPermits(access, "read_indexes"), false);
  assert.equal(spaceAccessReads(access, "products"), false);
});

test("space access helpers follow the Server's space-wide and area checks", () => {
  const resourceId = "3c7e1a95-2d48-4b06-8f3a-9e5c1b7d2a40";
  const otherAccessId = "6e2c4a80-1f39-4d75-b6a8-0c9e3d5f7b12";
  const thirdAccessId = "8a4c6e02-3b51-4f97-a8c0-2e1d5f7b9c34";
  const linkFieldId = "0b2d4f6a-8c1e-4a3b-9d5f-7e9a1c3d5b70";
  const fieldId = "2c4e6a8b-0d1f-4b3c-8e5a-9f1b3d5c7e82";
  const picker = accessOf(
    { type: "fulfillment_at_locations", action: "write", location_ids: [locationB] },
    { type: "inventory_at_locations", action: "write", location_ids: [locationA] },
  );
  assert.equal(spaceAccessIsAdmin(picker), false);
  assert.equal(spaceAccessHolds(picker, "fulfillment"), true);
  assert.equal(spaceAccessReads(picker, "fulfillment"), false);
  assert.equal(spaceAccessPermits(picker, "fulfillment"), false);
  assert.equal(spaceAccessCovers(picker, "fulfillment", locationB), true);
  assert.equal(spaceAccessCovers(picker, "fulfillment", locationA), false);
  assert.equal(spaceAccessCovers(picker, "inventory", locationA), true);
  assert.deepEqual(spaceAccessLocations(picker, "fulfillment"), { type: "at_locations", location_ids: [locationB] });
  assert.equal(spaceAccessHolds(picker, "orders"), false);

  const bothBranches = accessOf({ type: "fulfillment_at_locations", action: "write", location_ids: [locationB, locationA] });
  assert.deepEqual(spaceAccessLocations(bothBranches, "fulfillment"), { type: "at_locations", location_ids: [locationA, locationB].sort() }, "one rule may name several branches");
  assert.equal(spaceAccessCovers(bothBranches, "fulfillment", locationA), true);
  assert.equal(spaceAccessCovers(bothBranches, "fulfillment", locationB), true);
  assert.equal(spaceAccessPermits(bothBranches, "fulfillment"), false);

  const twoBranches = { owner: false, accesses: [
    accessEntry(accessId, [{ type: "fulfillment_at_locations", action: "write", location_ids: [locationB] }]),
    accessEntry(otherAccessId, [{ type: "fulfillment_at_locations", action: "write", location_ids: [locationA] }]),
  ] };
  assert.deepEqual(spaceAccessLocations(twoBranches, "fulfillment"), { type: "at_locations", location_ids: [locationA, locationB].sort() }, "the rules of every access add up");
  assert.equal(spaceAccessLocations(twoBranches, "inventory"), null);
  assert.equal(spaceAccessCovers(twoBranches, "fulfillment", locationA), true);
  const everywhere = { ...twoBranches, accesses: [...twoBranches.accesses, accessEntry(thirdAccessId, [{ type: "fulfillment", action: "write" }])] };
  assert.deepEqual(spaceAccessLocations(everywhere, "fulfillment"), { type: "all" });
  assert.equal(spaceAccessReads(everywhere, "fulfillment"), true);
  assert.equal(spaceAccessPermits(everywhere, "fulfillment"), true);

  const bookkeeping = accessOf(
    { type: "orders", action: "read" },
    { type: "payments", action: "write" },
    { type: "subscriptions", action: "write" },
  );
  assert.equal(spaceAccessReads(bookkeeping, "orders"), true);
  assert.equal(spaceAccessPermits(bookkeeping, "orders"), false);
  assert.equal(spaceAccessPermits(bookkeeping, "payments"), true);
  assert.equal(spaceAccessPermits(bookkeeping, "subscriptions"), true);
  assert.equal(spaceAccessHolds(bookkeeping, "promotions"), false);
  assert.equal(spaceAccessHolds(bookkeeping, "experiments"), false);
  assert.equal(spaceAccessHolds(bookkeeping, "automations"), false);

  const growthOps = accessOf(
    { type: "promotions", action: "write" },
    { type: "experiments", action: "read" },
    { type: "automations_by_type", action: "write", types: ["flow", "webhook"] },
  );
  assert.equal(spaceAccessPermits(growthOps, "promotions"), true);
  assert.equal(spaceAccessReads(growthOps, "experiments"), true);
  assert.equal(spaceAccessPermits(growthOps, "experiments"), false);
  assert.equal(spaceAccessHolds(growthOps, "automations"), true);
  assert.equal(spaceAccessReads(growthOps, "automations"), false, "type-scoped automations rule is not area-wide");
  assert.equal(spaceAccessPermits(growthOps, "automations"), false);
  assert.equal(spaceAccessHolds(growthOps, "run_automations"), true, "automations write satisfies run_automations");
  assert.equal(spaceAccessPermits(growthOps, "run_automations"), false, "type-scoped automations write is not space-wide run_automations");

  const allAutomations = accessOf({ type: "automations", action: "write" });
  assert.equal(spaceAccessReads(allAutomations, "automations"), true);
  assert.equal(spaceAccessPermits(allAutomations, "automations"), true);
  assert.equal(spaceAccessHolds(allAutomations, "run_automations"), true);
  assert.equal(spaceAccessPermits(allAutomations, "run_automations"), true);

  const readAutomations = accessOf({ type: "automations", action: "read" });
  assert.equal(spaceAccessHolds(readAutomations, "run_automations"), false, "read-only automations never grants run_automations");

  const nurse = accessOf(
    { type: "identities_filtered", action: "write", filters: [{ type: "booked_at_locations", location_ids: [locationA] }] },
    { type: "identities", action: "read" },
    {
      type: "bookings_filtered", action: "write",
      filters: [{ type: "on_resources", booking_resource_ids: [resourceId] }, { type: "at_locations", location_ids: [locationA] }],
    },
    {
      type: "collections_filtered", action: "write", fields: { type: "all" },
      filters: [{ type: "in_collections", collection_ids: [resourceId] }, { type: "identity", collection_id: resourceId, field_id: fieldId, filter: { type: "own" } }],
    },
    { type: "layouts", action: "read" },
    { type: "identities_deny", filters: [{ type: "in_records", collection_id: resourceId, link_field_id: linkFieldId, field_id: fieldId, record_ids: ["1b7d3f95-6c28-4a40-8e13-5f9a2c7e0d64"] }] },
  );
  assert.equal(spaceAccessHolds(nurse, "identities"), true);
  assert.equal(spaceAccessReads(nurse, "identities"), true);
  assert.equal(spaceAccessPermits(nurse, "identities"), false, "a filtered write and a space-wide read make no space-wide write");
  assert.equal(spaceAccessHolds(nurse, "bookings"), true);
  assert.equal(spaceAccessReads(nurse, "bookings"), false);
  assert.equal(spaceAccessHolds(nurse, "collections"), true);
  assert.equal(spaceAccessReads(nurse, "collections"), false);
  assert.equal(spaceAccessReads(nurse, "layouts"), true);
  assert.equal(spaceAccessPermits(nurse, "layouts"), false);
  assert.equal(spaceAccessHolds(nurse, "identities_deny"), true);

  const reception = accessOf(
    { type: "conversations_filtered", action: "write", filters: [{ type: "in_inboxes", inbox_ids: [resourceId] }] },
    { type: "ai_tools" },
  );
  assert.equal(spaceAccessHolds(reception, "conversations"), true);
  assert.equal(spaceAccessReads(reception, "conversations"), false, "an inbox filter reaches only that inbox's conversations");
  assert.equal(spaceAccessPermits(reception, "ai_tools"), true);
  assert.equal(spaceAccessHolds(nurse, "ai_tools"), false);

  const formReader = accessOf({ type: "collections", action: "read", fields: { type: "ids", field_ids: [fieldId] } });
  assert.equal(spaceAccessHolds(formReader, "collections"), true);
  assert.equal(spaceAccessReads(formReader, "collections"), false, "a rule that names fields reaches only those fields");
  const formFiller = accessOf({ type: "collections", action: "fill", fields: { type: "all" } });
  assert.equal(spaceAccessHolds(formFiller, "collections"), true);
  assert.equal(spaceAccessReads(formFiller, "collections"), false, "filling empty fields gives no reading");
  assert.equal(spaceAccessPermits(formFiller, "collections"), false, "filling empty fields is no write");
  const editor = accessOf({ type: "collections", action: "write", fields: { type: "all" } });
  assert.equal(spaceAccessReads(editor, "collections"), true);
  assert.equal(spaceAccessPermits(editor, "collections"), true);

  const everyService = accessOf(
    { type: "book_services", conditions: [], forms: [{ type: "required_once", collection_id: resourceId, link_field_id: linkFieldId }] },
    { type: "change_own_selected_bookings", booking_service_ids: [resourceId], closes_before_start: 3_600_000 },
    { type: "apply_promotions", promotion_ids: [resourceId], conditions: [] },
    { type: "catalog", level: { type: "see_prices", price_list_ids: [] }, targets: { type: "all" }, channels: { type: "all" } },
  );
  assert.equal(spaceAccessPermits(everyService, "book_services"), true);
  assert.equal(spaceAccessHolds(everyService, "change_own_bookings"), true);
  assert.equal(spaceAccessPermits(everyService, "change_own_bookings"), false);
  assert.equal(spaceAccessHolds(everyService, "apply_promotions"), true);
  assert.equal(spaceAccessReads(everyService, "apply_promotions"), false);
  assert.equal(spaceAccessReads(everyService, "catalog"), true);
  const webShopOnly = accessOf({ type: "catalog", level: { type: "browse" }, targets: { type: "all" }, channels: { type: "ids", sales_channel_ids: [resourceId] } });
  assert.equal(spaceAccessHolds(webShopOnly, "catalog"), true);
  assert.equal(spaceAccessReads(webShopOnly, "catalog"), false, "a catalog rule for one sales channel covers only that channel");
  const adults = accessOf({
    type: "book_services_except",
    booking_service_ids: [resourceId],
    conditions: [{ type: "date_years_at_least", collection_id: resourceId, link_field_id: linkFieldId, field_id: fieldId, min: 18, timezone: "Europe/Sarajevo" }],
    forms: [],
  });
  assert.equal(spaceAccessHolds(adults, "book_services"), true);
  assert.equal(spaceAccessPermits(adults, "book_services"), false);

  const admin = accessOf({ type: "admin" });
  assert.equal(spaceAccessIsAdmin(admin), true);
  for (const networkOnly of ["usage_billing", "standard_spaces", "standard_space_access_grants"]) {
    assert.equal(spaceAccessHolds(admin, networkOnly, "standard"), false, `${networkOnly} not held by admin on standard space`);
    assert.equal(spaceAccessReads(admin, networkOnly, "standard"), false);
    assert.equal(spaceAccessPermits(admin, networkOnly, "standard_test"), false);
    assert.equal(spaceAccessHolds(admin, networkOnly, "isolated_network"), true);
  }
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
    "ai_tools",
    "inboxes",
    "messages",
    "run_automations",
    "standard_spaces",
    "standard_space_access_grants",
    "audit_logs",
    "usage_billing",
    "catalog",
    "sign_in_email",
    "sign_in_phone",
  ]) {
    assert.equal(spaceAccessHolds(admin, type), true, type);
    assert.equal(spaceAccessReads(admin, type), true, type);
    assert.equal(spaceAccessPermits(admin, type), true, type);
  }
  assert.equal(spaceAccessCovers(admin, "inventory", locationB), true);
  assert.deepEqual(spaceAccessLocations(admin, "inventory"), { type: "all" });
  for (const excluded of [
    "read_indexes",
    "parent_read_indexes",
    "own_orders",
    "start_conversations",
    "product_allowance",
    "purchase_limit",
    "call_recordings",
    "identities_deny",
    "receive_bookings",
    "book_services",
    "change_own_bookings",
    "apply_promotions",
    "create_dependent_identity",
    "network_spaces",
    "create_own_standard_space",
    "standard_space_default_access",
    "parent_identities",
    "identity_recovery",
    "parent_access_grants",
    "parent_delegates",
    "company_admin",
    "company_access_grants",
    "company_orders",
  ]) {
    assert.equal(spaceAccessHolds(admin, excluded), false, excluded);
    assert.equal(spaceAccessReads(admin, excluded), false, excluded);
    assert.equal(spaceAccessPermits(admin, excluded), false, excluded);
  }
  const grantManager = accessOf(
    { type: "access_grants_by_access_key", action: "write", keys: ["cashier"] },
    { type: "delegates_filtered", action: "write", filters: [{ type: "on_identity", filters: [{ type: "own" }] }] },
    { type: "parent_access_grants_by_access", action: "write", access_ids: [otherAccessId] },
    { type: "parent_delegates", action: "write" },
    { type: "own_orders", action: "write" },
    { type: "parent_read_indexes", keys: ["patients"], join_records: true },
    { type: "start_conversations_by_inbox_key", keys: ["reception"] },
    { type: "company_access_grants" },
  );
  assert.equal(spaceAccessPermits(grantManager, "parent_delegates"), true);
  assert.equal(spaceAccessPermits(grantManager, "company_access_grants"), true);
  assert.equal(spaceAccessReads(grantManager, "access_grants"), false);
  assert.equal(spaceAccessHolds(grantManager, "delegates"), true);
  assert.equal(spaceAccessReads(grantManager, "delegates"), false);
  assert.equal(spaceAccessReads(grantManager, "parent_access_grants"), false);
  assert.equal(spaceAccessPermits(grantManager, "own_orders"), true);
  assert.equal(spaceAccessHolds(grantManager, "parent_read_indexes"), true);
  assert.equal(spaceAccessReads(grantManager, "parent_read_indexes"), false);
  assert.equal(spaceAccessHolds(grantManager, "start_conversations"), true);
  assert.equal(spaceAccessReads(grantManager, "start_conversations"), false);
  const adminWithCalls = { ...admin, accesses: [...admin.accesses, accessEntry(otherAccessId, [{ type: "call_recordings" }])] };
  assert.equal(spaceAccessReads(adminWithCalls, "call_recordings"), true);
  assert.equal(spaceAccessPermits(adminWithCalls, "call_recordings"), true);
  const oneLine = accessOf({ type: "call_recordings_filtered", filters: [{ type: "on_providers", provider_ids: [resourceId] }] });
  assert.equal(spaceAccessHolds(oneLine, "call_recordings"), true);
  assert.equal(spaceAccessReads(oneLine, "call_recordings"), false);

  const owner = { owner: true, accesses: [] };
  assert.equal(spaceAccessIsAdmin(owner), true);
  assert.equal(spaceAccessPermits(owner, "orders"), true);
  assert.equal(spaceAccessPermits(owner, "layouts"), true);
  assert.equal(spaceAccessHolds(owner, "call_recordings"), false);
  assert.equal(spaceAccessHolds(owner, "read_indexes"), false);

  assert.equal(spaceAccessIsAdmin(null), false);
  assert.equal(spaceAccessHolds(undefined, "orders"), false);
  assert.equal(spaceAccessReads(null, "orders"), false);
  assert.equal(spaceAccessPermits(null, "orders"), false);
  assert.equal(spaceAccessCovers(null, "fulfillment", locationA), false);
  assert.equal(spaceAccessLocations(null, "fulfillment"), null);
  assert.equal(spaceAccessHolds({ owner: false, accesses: [] }, "orders"), false);
});

test("own workspace discovery retains each Space key and access without public presentation reads", async (context) => {
  const calls = [];
  const memberships = ["first-space", "second-space"].map((space_key, index) => ({
    id: `membership-${index}`, space_id: index === 0 ? spaceId : identityId, space_key,
    access_ids: [accessId], access: {
      owner: false,
      accesses: [accessEntry(accessId, [{ type: "orders", action: index === 0 ? "write" : "read" }])],
    }, status: { type: "active", identity_id: identityId },
    created_at: 1, updated_at: 1,
  }));
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ path: new URL(url).pathname, method: init.method ?? "GET" });
    return Response.json({ items: memberships, cursor: null });
  });
  const arky = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const page = await arky.me.findMemberships({ index: "my-memberships", limit: 20 });
  assert.deepEqual(page.items.map(({ space_key }) => space_key), ["first-space", "second-space"]);
  assert.deepEqual(page.items.map(({ access }) => access.accesses[0].rules[0].type), [{ type: "orders", action: "write" }, { type: "orders", action: "read" }]);
  assert.deepEqual(calls, [{ path: "/v1/identities/me/memberships/query", method: "POST" }]);
});

test("a nonexpiring email invite is explicitly resent and accepted with its current version", async (context) => {
  const status = { type: "invited_email", email: "packer@example.test", language: "en" };
  const invited = { id: identityId, space_id: spaceId, space_key: "contract-space", space_type: { type: "standard", network_space_id: parentSpaceId, identity_id: identityId, status: { type: "active" }, domains: [] }, access_ids: [accessId], access: { owner: false, accesses: [] }, status, created_at: 1, updated_at: 2 };
  const accepted = { id: identityId, space_id: spaceId, access_ids: [accessId], status: { type: "active", identity_id: identityId }, created_at: 1, updated_at: 3 };
  const membership = { id: identityId, space_id: spaceId, access_ids: [accessId], status, created_at: 1, updated_at: 2 };
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    const parsed = new URL(url);
    const call = { url: parsed, method: init.method ?? "GET", body: init.body ? JSON.parse(String(init.body)) : null };
    calls.push(call);
    const body = parsed.pathname === `/v1/spaces/${spaceId}/identity-access` ? membership : parsed.pathname.endsWith("/invitation") ? true : parsed.pathname.endsWith("/accept") ? accepted : invited;
    return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
  });
  const arky = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const invite = { space_id: spaceId, id: identityId, invite: { type: "email", email: "packer@example.test", language: "en" }, access_ids: [accessId] };
  assert.deepEqual(await arky.space.identityAccess.invite(invite), membership, "the invite answers the membership it made");
  assert.equal(await arky.space.identityAccess.resendInvite({ space_id: spaceId, id: identityId, expected_updated_at: 2 }), true);
  const own = await arky.space.identityAccess.getOwn({ space_id: spaceId });
  assert.deepEqual(own.status, status);
  assert.deepEqual(await arky.space.identityAccess.acceptInvite({ space_id: spaceId, id: own.id, expected_updated_at: own.updated_at }), accepted);
  assert.deepEqual(calls.map(({ url, method, body }) => [method, url.pathname, body]), [
    ["POST", `/v1/spaces/${spaceId}/identity-access`, { id: identityId, invite: invite.invite, access_ids: [accessId] }],
    ["POST", `/v1/spaces/${spaceId}/identity-access/${identityId}/invitation`, { expected_updated_at: 2 }],
    ["GET", `/v1/spaces/${spaceId}/identity-access/me`, null],
    ["POST", `/v1/spaces/${spaceId}/identity-access/${identityId}/accept`, { expected_updated_at: 2 }],
  ]);
  for (const space_id of [undefined, "slug", spaceId.toUpperCase()]) {
    await assert.rejects(async () => arky.space.identityAccess.acceptInvite({ space_id, id: identityId, expected_updated_at: 2 }), { name: "TypeError", message: "A Space target must be an explicit canonical UUID-v4" });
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
  assert.equal(await arky.space.identityAccess.delete({ space_id: spaceId, id: accessId, expected_updated_at: 7 }, options), true);
  assert.equal(await arky.space.identityAccess.delete({ space_id: spaceId, id: accessId, expected_updated_at: 8 }, options), true);
  assert.deepEqual(calls.map(({ url, method, body }) => [method, url.pathname + url.search, body]), [
    ["DELETE", `/v1/spaces/${spaceId}/identity-access/${accessId}?expected_updated_at=7`, null],
    ["DELETE", `/v1/spaces/${spaceId}/identity-access/${accessId}?expected_updated_at=8`, null],
  ]);
  for (const call of calls) {
    assert.equal(call.headers.get("Content-Type"), "application/json");
    assert.equal(call.headers.get("X-Trace-Id"), "membership-removal");
    assert.equal(call.headers.get("Authorization"), "Bearer arky_api_ttttttttttttttttttttttttttttttttttttttttttA");
    assert.equal(call.signal, controller.signal);
  }
  assert.deepEqual(successes.map(({ data, method, url, status }) => [data, method, url, status]), [
    [true, "DELETE", `${baseUrl}/v1/spaces/${spaceId}/identity-access/${accessId}?expected_updated_at=7`, 200],
    [true, "DELETE", `${baseUrl}/v1/spaces/${spaceId}/identity-access/${accessId}?expected_updated_at=8`, 200],
  ]);
  assert.equal(successes.some((success) => "request_id" in success), false);
  assert.deepEqual(options.params, { expected_updated_at: 99 });
});

test("a membership delete preserves native authority, version and not-found refusals", async (context) => {
  const responses = [
    { status: 403, error: "GENERAL.FORBIDDEN", message: "Forbidden" },
    { status: 409, error: "GENERAL.CONFLICT", message: "The membership changed" },
    { status: 404, error: "SPACE.NOT_FOUND", message: `Space membership ${accessId} was not found` },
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
    await assert.rejects(arky.space.identityAccess.delete({ space_id: spaceId, id: accessId, expected_updated_at: 7 }, {
      onSuccess: () => { assert.fail("A refused delete must not invoke onSuccess"); },
      onError: (failure) => { failures.push(failure); },
    }), (error) => {
      assert.equal(error.name, "ApiError");
      assert.equal(error.code, response.error);
      assert.equal(error.statusCode, response.status);
      assert.equal(error.message, response.message);
      assert.equal(error.method, "DELETE");
      assert.equal(error.url, `${baseUrl}/v1/spaces/${spaceId}/identity-access/${accessId}?expected_updated_at=7`);
      return true;
    });
  }
  assert.deepEqual(calls.map(({ url, method, body }) => [method, url.pathname + url.search, body]), responses.map(() => [
    "DELETE", `/v1/spaces/${spaceId}/identity-access/${accessId}?expected_updated_at=7`, null,
  ]));
  assert.deepEqual(failures.map(({ method, url, status, response }) => [method, url, status, response.error]), [
    ["DELETE", `${baseUrl}/v1/spaces/${spaceId}/identity-access/${accessId}?expected_updated_at=7`, 403, "GENERAL.FORBIDDEN"],
    ["DELETE", `${baseUrl}/v1/spaces/${spaceId}/identity-access/${accessId}?expected_updated_at=7`, 409, "GENERAL.CONFLICT"],
    ["DELETE", `${baseUrl}/v1/spaces/${spaceId}/identity-access/${accessId}?expected_updated_at=7`, 404, "SPACE.NOT_FOUND"],
  ]);
});

test("a space access delete that finds no access, deleted or another space's, rejects with the Server's 404", async (context) => {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ url: new URL(url), method: init.method });
    return Response.json({ error: "GENERAL.NOT_FOUND", message: "Not found", status_code: 404, validation_errors: [] }, { status: 404 });
  });
  const arky = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  await assert.rejects(arky.access.delete({ space_id: spaceId, id: accessId, expected_updated_at: 3 }), (error) => {
    assert.equal(error.statusCode, 404);
    assert.equal(error.code, "GENERAL.NOT_FOUND");
    return true;
  });
  assert.deepEqual(calls.map(({ url, method }) => [method, url.pathname + url.search]), [
    ["DELETE", `/v1/spaces/${spaceId}/access/${accessId}?expected_updated_at=3`],
  ]);
});

test("the space's member list queries identity-access by access, status and account, and the space read may name its owner's email", async (context) => {
  const accessId = "1b3d5f7a-9c2e-4a4b-8d6f-0e2a4c6e8b1d";
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    const parsed = new URL(url);
    const body = init.body ? JSON.parse(String(init.body)) : null;
    calls.push([init.method ?? "GET", parsed.pathname, body]);
    const answer = parsed.pathname.endsWith("/query") ? { items: [], cursor: null } : { id: spaceId, owner_email: "owner@example.test" };
    return new Response(JSON.stringify(answer), { status: 200, headers: { "content-type": "application/json" } });
  });
  const arky = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  assert.equal("find" in arky.space.identityAccess, false);
  await arky.accessGrant.find({ space_id: spaceId, index: "identity-access", access_id: accessId, status: "invited", identity_id: identityId, limit: 20 });
  assert.equal((await arky.space.get({ id: spaceId })).owner_email, "owner@example.test");
  assert.deepEqual(calls, [
    ["POST", `/v1/spaces/${spaceId}/access-grants/query`, { index: "identity-access", access_id: accessId, status: "invited", identity_id: identityId, limit: 20 }],
    ["GET", `/v1/spaces/${spaceId}`, null],
  ]);
});
