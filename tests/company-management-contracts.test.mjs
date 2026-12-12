import assert from "node:assert/strict";
import test from "node:test";
import { createAdmin } from "../dist/admin.js";
import { createClient, initialize } from "../dist/client.js";
import { apiUrl, fixedIdFactories, ids, recordFetch, storefrontIdentity, visitorStorage, visitorToken } from "./helpers/arky-fixtures.mjs";

const tenantId = "3b21b61d-7162-414c-a73a-888ccbc57c3e";
const selectedTenantId = "7f3a7a66-3403-4112-b5e5-d004a62d00b0";
const id = "d65211c1-743f-45fb-ab24-07221b1e3a7c";
const otherId = "9e7c5a3b-1d2f-4b6e-8a0c-4f6e8a2c4d5b";
const now = 1788862721000;
const address = {
  name: null,
  company: "Buyer Ltd",
  street1: "Main Street 1",
  street2: null,
  city: "Sarajevo",
  state: null,
  postal_code: "71000",
  country: "BA",
  phone: null,
  email: null,
};
const detailBlocks = [{ id: "a8c0e2f4-6b7d-4f9a-8c1e-3a5c7e9b1d2f", key: "registration_number", type: "text", value: "4200000000000" }];
const standardCheckout = { payment: { type: "standard_checkout", billing_address: null }, allowed_payment_option_ids: [], purchase_order_number_required: false };
const monthly = {
  type: "every",
  agreed: {
    cadence: { interval: "month", interval_count: 1 },
    on_exhaustion: { type: "pause" },
    unpaid_order: { type: "retain_debt" },
  },
  timing: {
    retry_offsets: [86_400_000],
    recovery_window: 604_800_000,
    reminder: { type: "none" },
  },
};
const yearly = { type: "at_least", length: { interval: "year", interval_count: 1 }, then: { type: "renew" } };
const definitions = [
  {
    path: ["companies"],
    route: "companies",
    response: { tax: { type: "standard", registrations: [] }, purchasing: standardCheckout },
    create: { name: "Buyer", contact: { email: "members@example.test", language: "bs" }, billing_address: null, blocks: detailBlocks, status: { type: "active" } },
    update: { name: "Buyer 2", contact: null, billing_address: address, blocks: [], status: { type: "archived" } },
    query: { query: "Buyer registration", status: "archived", sort_field: "updated_at", sort_direction: "asc" },
    deletion: "deleting",
  },
  {
    path: ["companies", "identityRoles"],
    route: "company-identity-roles",
    create: { company_id: selectedTenantId, invite: { type: "key_by_phone", key: "buyer-7", number: "+38761222333", language: "en" }, role_ids: [otherId], locations: { type: "all" } },
    update: { role_ids: [selectedTenantId, otherId], locations: { type: "ids", company_location_ids: [otherId] }, status: { type: "disabled" } },
    query: { company_id: selectedTenantId, identity_id: otherId, role_id: otherId },
    deletion: "deleted",
  },
  {
    path: ["companies", "location"],
    route: "company-locations",
    response: {
      tax: { type: "standard", registrations: [] },
      purchasing: standardCheckout,
      fulfillment: { type: "routing" },
    },
    create: { company_id: selectedTenantId, blocks: detailBlocks, name: "Depot", shipping_address: null, billing_address: null, status: { type: "active" } },
    update: { name: "Depot 2", blocks: [], shipping_address: address, billing_address: null, status: { type: "archived" } },
    query: { company_id: selectedTenantId },
    deletion: "deleted",
  },
  {
    path: ["tenant", "roleGroup"],
    route: "role-groups",
    create: { key: "wholesale", fields: [], type: { type: "subscription", conditions: [], renewal: { type: "one_time_only" }, switches: { type: "enabled" }, status: { type: "active" } } },
    update: { key: "wholesale", fields: detailBlocks, type: { type: "subscription", conditions: [], renewal: { type: "recurring", interval: { type: "months", count: 1 } }, switches: { type: "enabled" }, status: { type: "archived" } } },
    query: {},
    deletion: "deleted",
  },
  {
    path: ["commerce", "price"],
    route: "prices",
    create: { tier: "wholesale", market_id: otherId, target: { type: "role", role_group_id: otherId, role_id: selectedTenantId, billing: { type: "never" }, stay: { type: "any_time" }, fee_tax: { type: "none" } }, amount: 1500, compare_at: { type: "none" }, changes: [], schedule: { type: "always" }, status: { type: "active" }, position: 0 },
    update: { amount: 1800, compare_at: { type: "none" }, changes: [], schedule: { type: "always" }, status: { type: "archived" }, position: 1 },
    query: { tier: "wholesale", market_id: otherId },
    deletion: "deleted",
    versionedDelete: false,
  },
  {
    path: ["tenant", "salesChannel"],
    route: "sales-channels",
    create: { key: "trade", market_ids: [otherId], status: { type: "active" } },
    update: { market_ids: [], status: { type: "archived" } },
    query: { key: "trade", status: "archived" },
    deletion: "deleted",
  },
];

const getApi = (client, path) => path.reduce((owner, key) => owner[key], client);
const createAdminClient = () => createAdmin({ apiUrl: "https://api.example.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
const response = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

test("a company membership names the company's roles for an invited contact and survives exact reads", async (context) => {
  const role_ids = [otherId, id];
  const invite = { type: "email", email: "buyer@example.test", language: "bs" };
  const record = { id, tenant_id: tenantId, company_id: selectedTenantId, role_ids, status: { type: "invited_email", email: invite.email, language: invite.language }, created_at: now, updated_at: now };
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ path: new URL(url).pathname, body: init.body ? JSON.parse(init.body) : null });
    return response(record);
  });
  const api = createAdminClient().companies.identityRoles;
  assert.deepEqual(await api.create({ tenant_id: tenantId, id, company_id: selectedTenantId, invite, role_ids }), record);
  assert.deepEqual(calls[0].body, { id, company_id: selectedTenantId, invite, role_ids });
  for (const removed of ["grants", "scope", "locations", "email", "language", "identity_id"]) assert.equal(removed in calls[0].body, false, removed);
  assert.equal(calls[0].path, `/v1/tenants/${tenantId}/company-identity-roles`);
  assert.deepEqual(await api.get({ tenant_id: tenantId, id }), record);
  assert.equal(calls[1].path, `/v1/tenants/${tenantId}/company-identity-roles/${id}`);
  assert.deepEqual(await api.resendInvite({ tenant_id: tenantId, id, expected_updated_at: now }), record);
  assert.deepEqual(calls[2], { path: `/v1/tenants/${tenantId}/company-identity-roles/${id}/resend-invite`, body: { expected_updated_at: now } });
  assert.equal(calls.length, 3);
});

test("a company location is served from a tenant location or by routing, set with its version", async (context) => {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ method: init.method, path: new URL(url).pathname, body: init.body ? JSON.parse(init.body) : null });
    return response({ id });
  });
  const api = createAdminClient().companies.location;
  await api.setFulfillment({ tenant_id: tenantId, id, expected_updated_at: now, fulfillment: { type: "served_from", tenant_location_id: selectedTenantId } });
  await api.setFulfillment({ tenant_id: tenantId, id, expected_updated_at: now + 1, fulfillment: { type: "routing" } });
  assert.deepEqual(calls, [
    { method: "PUT", path: `/v1/tenants/${tenantId}/company-locations/${id}/served-from`, body: { expected_updated_at: now, fulfillment: { type: "served_from", tenant_location_id: selectedTenantId } } },
    { method: "PUT", path: `/v1/tenants/${tenantId}/company-locations/${id}/served-from`, body: { expected_updated_at: now + 1, fulfillment: { type: "routing" } } },
  ]);
  assert.equal("setServedFrom" in api, false);
});

test("company and location tax registrations are submitted and reviewed with the record's version", async (context) => {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ method: init.method, path: new URL(url).pathname, body: init.body ? JSON.parse(init.body) : null });
    return response({ id });
  });
  const client = createAdminClient();
  const registration = { country: "BA", region: null, identifier: "4200000000000" };
  await client.companies.location.submitTaxRegistration({ tenant_id: tenantId, id, expected_updated_at: now, registration });
  await client.companies.location.reviewTaxRegistration({ tenant_id: tenantId, id, expected_updated_at: now + 1, registration, review: { type: "rejected", reason: "Unknown number" } });
  await client.companies.submitTaxRegistration({ tenant_id: tenantId, id: otherId, expected_updated_at: now + 2, registration });
  await client.companies.reviewTaxRegistration({ tenant_id: tenantId, id: otherId, expected_updated_at: now + 3, registration, review: { type: "verified" } });
  assert.deepEqual(calls, [
    { method: "POST", path: `/v1/tenants/${tenantId}/company-locations/${id}/tax/registrations`, body: { expected_updated_at: now, registration } },
    { method: "POST", path: `/v1/tenants/${tenantId}/company-locations/${id}/tax/registrations/review`, body: { expected_updated_at: now + 1, registration, review: { type: "rejected", reason: "Unknown number" } } },
    { method: "POST", path: `/v1/tenants/${tenantId}/companies/${otherId}/tax/registrations`, body: { expected_updated_at: now + 2, registration } },
    { method: "POST", path: `/v1/tenants/${tenantId}/companies/${otherId}/tax/registrations/review`, body: { expected_updated_at: now + 3, registration, review: { type: "verified" } } },
  ]);
});

for (const definition of definitions) {
  test(`${definition.path.join(".")} sends app-picked ids, versioned changes and the plan's deletion answer`, async (context) => {
    const calls = [];
    const record = { id, tenant_id: selectedTenantId, ...definition.create, ...definition.response, status: { type: "active" }, created_at: now, updated_at: now };
    const updated = { ...record, ...definition.update, updated_at: now + 1 };
    const deletionAnswer = definition.deletion === "deleting"
      ? { ...record, status: { type: "deleting" }, updated_at: now + 2 }
      : definition.deletion === "empty" ? undefined : { deleted: true };
    context.mock.method(globalThis, "fetch", async (url, init = {}) => {
      const target = new URL(url);
      const call = { target, method: init.method ?? "GET", headers: new Headers(init.headers), body: init.body ? JSON.parse(init.body) : null, signal: init.signal };
      calls.push(call);
      if (call.method === "DELETE" && definition.deletion === "empty") return new Response(null, { status: 204 });
      if (call.method === "DELETE") return response(deletionAnswer, definition.deletion === "deleting" ? 202 : 200);
      if (call.method === "PUT") return response(updated);
      if (call.method === "POST") return response(record, 201);
      if (target.pathname.endsWith(`/${definition.route}`)) return response({ items: [record], cursor: "next-page" });
      return response(record);
    });
    const api = getApi(createAdminClient(), definition.path);
    const scope = definition.scope ?? {};
    const scopeSearch = Object.keys(scope).length ? `?${new URLSearchParams(scope)}` : "";
    assert.deepEqual(await api.create({ ...definition.create, id, tenant_id: selectedTenantId }), record);
    assert.deepEqual(calls.at(-1).body, { ...definition.create, id });
    assert.deepEqual(await api.get({ id, tenant_id: selectedTenantId, ...scope }), record);
    assert.equal(calls.at(-1).target.search, scopeSearch);
    const query = { ...definition.query, limit: 20, cursor: "previous-page" };
    assert.deepEqual(await api.find({ tenant_id: selectedTenantId, ...query }), { items: [record], cursor: "next-page" });
    for (const [key, value] of Object.entries(query)) {
      assert.equal(calls.at(-1).target.searchParams.get(key), typeof value === "object" ? JSON.stringify(value) : String(value));
    }
    if (definition.update) {
      const input = { ...definition.update, expected_updated_at: now };
      assert.deepEqual(await api.update({ ...input, id, tenant_id: selectedTenantId }), updated);
      assert.deepEqual(calls.at(-1).body, input);
      assert.equal(calls.at(-1).method, "PUT");
    } else {
      assert.equal("update" in api, false);
    }
    assert.equal("usage" in api, false);
    assert.deepEqual(await api.delete({ id, tenant_id: selectedTenantId, ...(definition.versionedDelete === false ? {} : { expected_updated_at: now }), ...scope }), deletionAnswer);
    assert.equal(calls.at(-1).method, "DELETE");
    assert.equal(calls.at(-1).body, null);
    assert.equal(calls.at(-1).target.searchParams.get("expected_updated_at"), definition.versionedDelete === false ? null : String(now));
    for (const [key, value] of Object.entries(scope)) assert.equal(calls.at(-1).target.searchParams.get(key), value, key);
    for (const call of calls) {
      assert.ok(call.target.pathname.startsWith(`/v1/tenants/${selectedTenantId}/${definition.route}`));
      assert.equal(call.headers.get("authorization"), "Bearer arky_api_ttttttttttttttttttttttttttttttttttttttttttA");
      assert.equal(call.body?.tenant_id, undefined);
      assert.equal(call.target.searchParams.has("tenant_id"), false);
    }
    for (const invented of [undefined, "record-1", id.toUpperCase()]) {
      await assert.rejects(async () => api.create({ ...definition.create, id: invented, tenant_id: selectedTenantId }), TypeError);
    }
    const signal = new AbortController().signal;
    await assert.rejects(async () => api.get({ id: "one/segment?only" }), TypeError);
    await api.get({ tenant_id: tenantId, id: "one/segment?only", ...scope }, { signal, headers: { "x-client-trace": "company-contract" } });
    assert.equal(calls.at(-1).target.pathname, `/v1/tenants/${tenantId}/${definition.route}/one%2Fsegment%3Fonly`);
    assert.equal(calls.at(-1).target.search, scopeSearch);
    assert.equal(calls.at(-1).headers.get("x-client-trace"), "company-contract");
    assert.equal(calls.at(-1).signal, signal);
  });
}

test("a company or one of its locations is assigned to a subscription under the app's subscription id", async (context) => {
  const calls = [];
  const member = (subject) => ({ id, tenant_id: tenantId, role_group_id: otherId, role_id: ids.role, subject, status: { type: "active" }, created_at: now, updated_at: now });
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    const call = { method: init.method, path: new URL(url).pathname, query: new URL(url).search, body: init.body ? JSON.parse(init.body) : null };
    calls.push(call);
    return response(call.method === "GET" ? { items: [], cursor: null } : member(call.body.subject));
  });
  const api = createAdminClient().commerce.subscription;
  const company = { type: "company", company_id: selectedTenantId };
  const location = { type: "company_location", company_location_id: selectedTenantId };
  assert.deepEqual((await api.assign({ tenant_id: tenantId, id, role_group_id: otherId, role_id: ids.role, subject: company, target: { type: "self_subject" }, access_end: { type: "never" }, timezone: "UTC" })).subject, company);
  await api.assign({ tenant_id: tenantId, id, role_group_id: otherId, role_id: ids.role, subject: location, target: { type: "self_subject" }, access_end: { type: "until", at: now }, timezone: "UTC" });
  await api.find({ tenant_id: tenantId, company_id: selectedTenantId, role_group_id: otherId, limit: 10 });
  assert.deepEqual(calls, [
    { method: "POST", path: `/v1/tenants/${tenantId}/subscriptions/assign`, query: "", body: { id, role_group_id: otherId, role_id: ids.role, subject: company, target: { type: "self_subject" }, access_end: { type: "never" }, timezone: "UTC" } },
    { method: "POST", path: `/v1/tenants/${tenantId}/subscriptions/assign`, query: "", body: { id, role_group_id: otherId, role_id: ids.role, subject: location, target: { type: "self_subject" }, access_end: { type: "until", at: now }, timezone: "UTC" } },
    { method: "GET", path: `/v1/tenants/${tenantId}/subscriptions`, query: `?company_id=${selectedTenantId}&role_group_id=${otherId}&limit=10`, body: null },
  ]);
  for (const removed of ["add", "remove", "join", "execute", "findCommands", "update", "delete"]) assert.equal(removed in api, false, removed);
  await assert.rejects(async () => api.assign({ tenant_id: tenantId, id: "member-1", role_group_id: otherId, role_id: ids.role, subject: company, target: { type: "self_subject" }, access_end: { type: "never" }, timezone: "UTC" }), TypeError);
  assert.equal(calls.length, 3);
});

test("Market management sends explicit creation, a tax mode fixed at creation, payment option order and versioned deletion", async (context) => {
  const calls = [];
  const record = { id, tenant_id: tenantId, key: "bih", currency: "bam", tax_mode: "inclusive", payment_option_ids: [], status: { type: "active" }, created_at: now, updated_at: now };
  const updated = { ...record, payment_option_ids: [otherId], updated_at: now + 1 };
  const deleting = { ...updated, status: { type: "deleting" }, updated_at: now + 2 };
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    const call = { target: new URL(url), method: init.method ?? "GET", headers: new Headers(init.headers), body: init.body ? JSON.parse(init.body) : null, signal: init.signal };
    calls.push(call);
    if (call.method === "DELETE") return response(deleting, 202);
    if (call.method === "PUT") return response(updated);
    if (call.method === "POST") return response(record, 201);
    if (call.target.pathname.endsWith("/markets")) return response({ items: [record], cursor: null });
    return response(record);
  });
  const client = createAdminClient();
  const api = client.tenant.market;
  const create = { id, key: "bih", currency: "bam", tax_mode: "inclusive" };
  assert.deepEqual(await api.create({ tenant_id: tenantId, ...create }), record);
  assert.equal(calls.at(-1).method, "POST");
  assert.deepEqual(calls.at(-1).body, create);
  assert.deepEqual(await api.find({ tenant_id: tenantId, currency: "bam", status: "active" }), { items: [record], cursor: null });
  assert.deepEqual(Object.fromEntries(calls.at(-1).target.searchParams), { currency: "bam", status: "active" });
  assert.deepEqual(await api.get({ tenant_id: tenantId, id }), record);
  await api.getByKey({ tenant_id: tenantId, key: "bih" });
  assert.equal(calls.at(-1).target.pathname, `/v1/tenants/${tenantId}/markets/by-key/bih`);
  const update = { expected_updated_at: now, payment_option_ids: [otherId] };
  assert.deepEqual(await api.update({ tenant_id: tenantId, id, ...update }), updated);
  assert.deepEqual(calls.at(-1).body, update);
  assert.equal("tax_mode" in calls.at(-1).body, false);
  assert.equal(updated.tax_mode, "inclusive");
  assert.equal(calls.at(-1).method, "PUT");
  assert.deepEqual(await api.delete({ tenant_id: tenantId, id, expected_updated_at: now + 1 }), deleting);
  assert.equal(calls.at(-1).method, "DELETE");
  assert.equal(calls.at(-1).body, null);
  assert.deepEqual([...calls.at(-1).target.searchParams], [["expected_updated_at", String(now + 1)]]);
  for (const call of calls) {
    assert.equal(call.headers.get("authorization"), "Bearer arky_api_ttttttttttttttttttttttttttttttttttttttttttA");
    assert.equal(call.body?.tenant_id, undefined);
    assert.equal(call.target.searchParams.has("tenant_id"), false);
  }
  assert.equal("usage" in api, false);
  assert.equal("setTenantId" in client, false);
  const before = calls.length;
  await assert.rejects(async () => api.find({}), TypeError);
  await assert.rejects(async () => api.create({ tenant_id: tenantId, ...create, id: "bih" }), TypeError);
  assert.equal(calls.length, before);
});

test("B2B management keeps server denials and conflicts without replacing the mutation", async (context) => {
  for (const definition of [...definitions, { path: ["tenant", "market"] }]) {
    for (const status of [400, 403, 404, 409]) {
      let calls = 0;
      context.mock.method(globalThis, "fetch", async () => {
        calls += 1;
        return response({ message: "Record 'company:x' is still referenced by role_grant y (company)", error: "GENERAL.CONFLICT", status_code: status }, status);
      });
      const api = getApi(createAdminClient(), definition.path);
      await assert.rejects(
        api.delete({ tenant_id: tenantId, id, expected_updated_at: now }),
        (error) => error.name === "ApiError" && error.statusCode === status && error.code === "GENERAL.CONFLICT" && error.message.includes("still referenced by"),
      );
      assert.equal(calls, 1);
    }
  }
});

test("a buyer reads their company access as the permissions of their roles, their memberships and the locations they may buy for", async (context) => {
  const access = {
    company: { type: "company", id: selectedTenantId, tenant_id: tenantId, name: "Buyer", contact: { email: "members@example.test", language: "en" }, tax: { type: "standard", registrations: [{ country: "BA", region: null, identifier: "4200000000000", status: { type: "rejected", rejected_at: now } }] }, purchasing: standardCheckout, status: { type: "active" }, access: "write", created_at: now, updated_at: now },
    locations: { type: "ids", company_location_ids: [otherId] },
    permissions: [
      { type: "company_place_orders" },
      { type: "company_orders", scope: "own" },
      { type: "company_subscriptions", action: "write", scope: "all" },
    ],
  };
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    const target = new URL(url);
    calls.push({ method: init.method ?? "GET", path: target.pathname, query: Object.fromEntries(target.searchParams), headers: new Headers(init.headers) });
    if (target.pathname.endsWith("/access")) return response(access);
    if (target.pathname.endsWith("/company-identity-roles") || target.pathname.endsWith("/company-locations")) return response({ items: [], cursor: null });
    return response({ id: otherId });
  });
  const shop = createClient({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() }).companies;
  const tenant_id = storefrontIdentity.tenantId;
  const clientBase = `/v1/client/tenants/${tenant_id}`;
  assert.deepEqual(await shop.getAccess({ tenant_id, id: selectedTenantId }), access);
  const locationsOnly = { company: { type: "locations", id: selectedTenantId, name: "Buyer", status: { type: "active" } }, locations: { type: "ids", company_location_ids: [otherId] }, permissions: access.permissions.slice(1) };
  access.company = locationsOnly.company;
  access.permissions = locationsOnly.permissions;
  assert.deepEqual(await shop.getAccess({ tenant_id, id: selectedTenantId }), locationsOnly);
  await shop.identityRoles.find({ tenant_id, limit: 10 });
  await shop.location.find({ tenant_id, company_id: selectedTenantId, limit: 5 });
  await shop.location.get({ tenant_id, id: otherId });
  assert.deepEqual(calls.map(({ method, path, query }) => [method, path, query]), [
    ["GET", `${clientBase}/companies/${selectedTenantId}/access`, {}],
    ["GET", `${clientBase}/companies/${selectedTenantId}/access`, {}],
    ["GET", `${clientBase}/company-identity-roles`, { limit: "10" }],
    ["GET", `${clientBase}/company-locations`, { company_id: selectedTenantId, limit: "5" }],
    ["GET", `${clientBase}/company-locations/${otherId}`, {}],
  ]);
  for (const call of calls) assert.equal(call.headers.get("authorization"), `Bearer ${visitorToken}`);
  for (const removed of ["minimumProgress", "setPurchasing"]) assert.equal(removed in shop, false, removed);
});

function storefrontCompanies() {
  return createClient({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() }).companies;
}

test("a company manager changes the company, its locations and its members through the client twins of the staff routes", async (context) => {
  const tenant_id = storefrontIdentity.tenantId;
  const clientBase = `/v1/client/tenants/${tenant_id}`;
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    const target = new URL(url);
    const call = { method: init.method ?? "GET", path: target.pathname, query: Object.fromEntries(target.searchParams), headers: new Headers(init.headers), body: init.body ? JSON.parse(init.body) : null };
    calls.push(call);
    if (call.method === "DELETE") return response({ deleted: true });
    if (call.method === "GET") return response({ items: [], cursor: null });
    return response({ id: otherId });
  });
  const shop = storefrontCompanies();
  const invite = { type: "email", email: "buyer@example.test", language: "bs" };
  const role_ids = [id];
  const companyUpdate = { expected_updated_at: now, name: "Buyer 2", contact: null, billing_address: address };
  const locationCreate = { id: otherId, company_id: selectedTenantId, name: "Depot", contact: { email: "depot@example.test", language: "bs" }, shipping_address: address, billing_address: null, status: { type: "active" }, blocks: [] };
  const locationUpdate = { expected_updated_at: now + 1, name: "Depot 2", contact: null, shipping_address: null, billing_address: address, status: { type: "archived" } };
  const membershipCreate = { id, company_id: selectedTenantId, invite, role_ids, locations: { type: "all" } };
  const membershipUpdate = { expected_updated_at: now + 3, role_ids, locations: { type: "ids", company_location_ids: [otherId] }, status: { type: "disabled" } };
  await shop.update({ tenant_id, id: selectedTenantId, ...companyUpdate });
  await shop.location.create({ tenant_id, ...locationCreate });
  await shop.location.update({ tenant_id, id: otherId, ...locationUpdate });
  assert.deepEqual(await shop.location.delete({ tenant_id, id: otherId, expected_updated_at: now + 2 }), { deleted: true });
  await shop.identityRoles.find({ tenant_id, company_id: selectedTenantId, limit: 10 });
  await shop.identityRoles.create({ tenant_id, ...membershipCreate });
  await shop.identityRoles.update({ tenant_id, id, ...membershipUpdate });
  assert.deepEqual(await shop.identityRoles.delete({ tenant_id, id, expected_updated_at: now + 4 }), { deleted: true });
  await shop.identityRoles.resendInvite({ tenant_id, id: "membership/one", expected_updated_at: now + 5 });
  await shop.findRoles({ tenant_id, id: selectedTenantId, limit: 10 });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["PUT", `${clientBase}/companies/${selectedTenantId}`, {}, companyUpdate],
    ["POST", `${clientBase}/company-locations`, {}, locationCreate],
    ["PUT", `${clientBase}/company-locations/${otherId}`, {}, locationUpdate],
    ["DELETE", `${clientBase}/company-locations/${otherId}`, { expected_updated_at: String(now + 2) }, null],
    ["GET", `${clientBase}/company-identity-roles`, { company_id: selectedTenantId, limit: "10" }, null],
    ["POST", `${clientBase}/company-identity-roles`, {}, membershipCreate],
    ["PUT", `${clientBase}/company-identity-roles/${id}`, {}, membershipUpdate],
    ["DELETE", `${clientBase}/company-identity-roles/${id}`, { expected_updated_at: String(now + 4) }, null],
    ["POST", `${clientBase}/company-identity-roles/membership%2Fone/resend-invite`, {}, { expected_updated_at: now + 5 }],
    ["GET", `${clientBase}/companies/${selectedTenantId}/roles`, { limit: "10" }, null],
  ]);
  for (const removed of ["blocks", "status"]) assert.equal(removed in calls[0].body, false, removed);
  assert.equal("blocks" in calls[2].body, false);
  assert.deepEqual(calls[1].body.blocks, []);
  for (const call of calls) {
    assert.equal(call.headers.get("authorization"), `Bearer ${visitorToken}`);
    assert.equal(call.headers.get("x-arky-tenant-id"), null);
    assert.equal(call.headers.get("x-arky-sales-channel-id"), null);
    assert.equal(call.body?.tenant_id, undefined);
  }
  for (const index of [0, 2, 6]) assert.equal("id" in calls[index].body, false);
  assert.deepEqual(Object.keys(shop).sort(), ["findRoles", "getAccess", "identityRoles", "location", "update"]);
  assert.deepEqual(Object.keys(shop.location).sort(), ["create", "delete", "find", "get", "update"]);
  assert.deepEqual(Object.keys(shop.identityRoles).sort(), ["create", "delete", "find", "resendInvite", "update"]);
  assert.equal("role" in shop, false);
});

test("a client company location or membership is created only under the app's canonical id, before any request", async (context) => {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ url, init });
    return response({ id: otherId });
  });
  const shop = storefrontCompanies();
  const tenant_id = storefrontIdentity.tenantId;
  for (const invented of [undefined, "depot-1", otherId.toUpperCase()]) {
    await assert.rejects(async () => shop.location.create({ tenant_id, id: invented, company_id: selectedTenantId, name: "Depot", shipping_address: null, billing_address: null, status: { type: "active" }, blocks: [] }), {
      name: "TypeError",
      message: "The company location id must be a canonical UUID v4 picked by the app",
    });
    await assert.rejects(async () => shop.identityRoles.create({ tenant_id, id: invented, company_id: selectedTenantId, invite: { type: "email", email: "buyer@example.test", language: "bs" }, role_ids: [id], locations: { type: "all" } }), {
      name: "TypeError",
      message: "The company identity roles id must be a canonical UUID v4 picked by the app",
    });
  }
  assert.equal(calls.length, 0);
});

function tenantCompanies() {
  return initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() }).companies;
}

test("the tenant's companies has the client's getAccess, findRoles, update, location and membership, and each call reaches its tenant client route", async (context) => {
  const tenant_id = storefrontIdentity.tenantId;
  const clientBase = `/v1/client/tenants/${tenant_id}`;
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    const target = new URL(url);
    const call = { method: init.method ?? "GET", path: target.pathname, query: Object.fromEntries(target.searchParams), headers: new Headers(init.headers), body: init.body ? JSON.parse(init.body) : null };
    calls.push(call);
    if (call.method === "DELETE") return response({ deleted: true });
    if (call.method === "GET") return response({ items: [], cursor: null });
    return response({ id: otherId });
  });
  const shop = tenantCompanies();
  assert.deepEqual(Object.keys(shop).sort(), ["findRoles", "getAccess", "identityRoles", "location", "update"]);
  assert.deepEqual(Object.keys(shop.location).sort(), ["create", "delete", "find", "get", "update"]);
  assert.deepEqual(Object.keys(shop.identityRoles).sort(), ["create", "delete", "find", "resendInvite", "update"]);
  assert.equal("role" in shop, false);
  const companyUpdate = { expected_updated_at: now, name: "Buyer 2", contact: null, billing_address: address };
  const locationCreate = { id: otherId, company_id: selectedTenantId, name: "Depot", contact: { email: "depot@example.test", language: "bs" }, shipping_address: address, billing_address: null, status: { type: "active" }, blocks: [] };
  const locationUpdate = { expected_updated_at: now + 1, name: "Depot 2", contact: null, shipping_address: null, billing_address: address, status: { type: "archived" } };
  const membershipCreate = { id, company_id: selectedTenantId, invite: { type: "email", email: "buyer@example.test", language: "bs" }, role_ids: [otherId], locations: { type: "all" } };
  const membershipUpdate = { expected_updated_at: now + 3, role_ids: [otherId], locations: { type: "ids", company_location_ids: [otherId] }, status: { type: "disabled" } };
  await shop.getAccess({ id: selectedTenantId });
  await shop.update({ id: selectedTenantId, ...companyUpdate });
  await shop.location.find({ company_id: selectedTenantId });
  await shop.location.get({ id: otherId });
  await shop.location.create(locationCreate);
  await shop.location.update({ id: otherId, ...locationUpdate });
  assert.deepEqual(await shop.location.delete({ id: otherId, expected_updated_at: now + 2 }), { deleted: true });
  await shop.identityRoles.find({ company_id: selectedTenantId });
  await shop.identityRoles.create(membershipCreate);
  await shop.identityRoles.update({ id, ...membershipUpdate });
  assert.deepEqual(await shop.identityRoles.delete({ id, expected_updated_at: now + 4 }), { deleted: true });
  await shop.identityRoles.resendInvite({ id, expected_updated_at: now + 5 });
  await shop.findRoles({ id: selectedTenantId });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `${clientBase}/companies/${selectedTenantId}/access`, {}, null],
    ["PUT", `${clientBase}/companies/${selectedTenantId}`, {}, companyUpdate],
    ["GET", `${clientBase}/company-locations`, { company_id: selectedTenantId }, null],
    ["GET", `${clientBase}/company-locations/${otherId}`, {}, null],
    ["POST", `${clientBase}/company-locations`, {}, locationCreate],
    ["PUT", `${clientBase}/company-locations/${otherId}`, {}, locationUpdate],
    ["DELETE", `${clientBase}/company-locations/${otherId}`, { expected_updated_at: String(now + 2) }, null],
    ["GET", `${clientBase}/company-identity-roles`, { company_id: selectedTenantId }, null],
    ["POST", `${clientBase}/company-identity-roles`, {}, membershipCreate],
    ["PUT", `${clientBase}/company-identity-roles/${id}`, {}, membershipUpdate],
    ["DELETE", `${clientBase}/company-identity-roles/${id}`, { expected_updated_at: String(now + 4) }, null],
    ["POST", `${clientBase}/company-identity-roles/${id}/resend-invite`, {}, { expected_updated_at: now + 5 }],
    ["GET", `${clientBase}/companies/${selectedTenantId}/roles`, {}, null],
  ]);
  for (const call of calls) {
    assert.equal(call.headers.get("authorization"), `Bearer ${visitorToken}`);
    assert.equal(call.headers.get("x-arky-tenant-id"), null);
    assert.equal(call.headers.get("x-arky-sales-channel-id"), null);
  }
});

test("staff read companies and company locations by ids, companies by one tax registration, and one company membership by email or user from Tito", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: null }));
  const admin = createAdmin({ apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" }).companies;
  await admin.find({ tenant_id: ids.tenant, ids: [ids.company] });
  await admin.location.find({ tenant_id: ids.tenant, ids: [ids.companyLocation, ids.otherCompanyLocation] });
  await admin.identityRoles.find({ tenant_id: ids.tenant, company_id: ids.company, email: "buyer@example.test" });
  await admin.identityRoles.find({ tenant_id: ids.tenant, company_id: ids.company, identity_id: ids.user });
  await admin.find({ tenant_id: ids.tenant, tax_registration_country: "HR", tax_registration_identifier: "HR12345678901", limit: 2 });
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.query]), [
    ["GET", `/v1/tenants/${ids.tenant}/companies`, { ids: JSON.stringify([ids.company]) }],
    ["GET", `/v1/tenants/${ids.tenant}/company-locations`, { ids: JSON.stringify([ids.companyLocation, ids.otherCompanyLocation]) }],
    ["GET", `/v1/tenants/${ids.tenant}/company-identity-roles`, { company_id: ids.company, email: "buyer@example.test" }],
    ["GET", `/v1/tenants/${ids.tenant}/company-identity-roles`, { company_id: ids.company, identity_id: ids.user }],
    ["GET", `/v1/tenants/${ids.tenant}/companies`, { tax_registration_country: "HR", tax_registration_identifier: "HR12345678901", limit: "2" }],
  ]);
});

test("the site's company, location and member answers say what the caller itself may do with each record", async (context) => {
  const tenant_id = storefrontIdentity.tenantId;
  const clientBase = `/v1/client/tenants/${tenant_id}`;
  const company = { id: selectedTenantId, access: "write" };
  const location = { id: otherId, company_id: selectedTenantId, access: "read" };
  const membership = { id, company_id: selectedTenantId, access: "read" };
  context.mock.method(globalThis, "fetch", async (url) => {
    const target = new URL(url);
    if (target.pathname === `${clientBase}/company-identity-roles`) return response({ items: [membership], cursor: null });
    if (target.pathname.startsWith(`${clientBase}/company-locations/`)) return response(location);
    return response(company);
  });
  const shop = storefrontCompanies();

  assert.equal((await shop.update({ tenant_id, id: selectedTenantId, expected_updated_at: now, name: "Buyer", contact: null, billing_address: null })).access, "write");
  assert.equal((await shop.location.get({ tenant_id, id: otherId })).access, "read");
  assert.deepEqual((await shop.identityRoles.find({ tenant_id, limit: 10 })).items.map((item) => item.access), ["read"]);
});
