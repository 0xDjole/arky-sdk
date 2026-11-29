import assert from "node:assert/strict";
import test from "node:test";
import { createAdmin } from "../dist/admin.js";
import { createStorefront, initialize } from "../dist/storefront.js";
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
    path: ["companies", "membership"],
    route: "company-memberships",
    create: { company_id: selectedTenantId, contact: { email: "buyer@example.test", language: "en" }, role_ids: [otherId] },
    update: { role_ids: [selectedTenantId, otherId], status: { type: "disabled" } },
    query: { company_id: selectedTenantId, identity_id: otherId, role_id: otherId },
    deletion: "deleted",
  },
  {
    path: ["companies", "role"],
    route: "company-roles",
    create: {
      company_id: selectedTenantId,
      key: "purchaser",
      permissions: [
        { type: "company_place_orders", tenant_id: selectedTenantId, company_id: selectedTenantId, filters: [] },
        { type: "company_digital_products", tenant_id: selectedTenantId, company_id: selectedTenantId, filters: [{ type: "at_locations", company_location_ids: [otherId] }] },
        { type: "company_join_packages", tenant_id: selectedTenantId, company_id: selectedTenantId, filters: [] },
        { type: "company_packages", tenant_id: selectedTenantId, company_id: selectedTenantId, action: "read", filters: [{ type: "own" }] },
      ],
    },
    response: {
      permissions: [
        { id: otherId, role_id: id, type: { type: "company_place_orders", tenant_id: selectedTenantId, company_id: selectedTenantId, filters: [] }, created_at: now },
      ],
    },
    update: {
      company_id: selectedTenantId,
      permissions: [
        { type: "company_profile", tenant_id: selectedTenantId, company_id: selectedTenantId },
        { type: "company_packages", tenant_id: selectedTenantId, company_id: selectedTenantId, action: "write", filters: [] },
      ],
    },
    scope: { company_id: selectedTenantId },
    query: { company_id: selectedTenantId, key: "purchaser" },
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
    path: ["eshop", "package"],
    route: "packages",
    create: { key: "wholesale", blocks: [], renewal: { type: "never" }, stay: { type: "any_time" }, minimum: { type: "none" }, schedule: { type: "always" }, status: { type: "active" }, items: [] },
    update: { blocks: detailBlocks, renewal: monthly, stay: yearly, minimum: { type: "none" }, schedule: { type: "scheduled", starts_at: now, ends_at: null }, status: { type: "closed" }, items: [] },
    query: { package_offering_id: otherId, status: { type: "active" }, query: "wholesale", sort_field: "key", sort_direction: "asc", created_at_from: 1, created_at_to: now },
    deletion: "deleted",
  },
  {
    path: ["eshop", "packageOffering"],
    route: "package-offerings",
    create: { key: "members-club", blocks: [], package_ids: [otherId] },
    update: { blocks: detailBlocks, package_ids: [otherId, selectedTenantId] },
    query: { key: "members-club", sort_field: "updated_at", sort_direction: "desc" },
    deletion: "empty",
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
const createClient = () => createAdmin({ apiUrl: "https://api.example.test", memberToken: "arky_mt_ttttttttttttttttttttttttttttttttttttttttttA" });
const response = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

test("a company membership names the company's roles for an invited contact and survives exact reads", async (context) => {
  const role_ids = [otherId, id];
  const contact = { email: "buyer@example.test", language: "bs" };
  const record = { id, tenant_id: tenantId, company_id: selectedTenantId, role_ids, status: { type: "invited", contact }, created_at: now, updated_at: now };
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ path: new URL(url).pathname, body: init.body ? JSON.parse(init.body) : null });
    return response(record);
  });
  const api = createClient().companies.membership;
  assert.deepEqual(await api.create({ tenant_id: tenantId, id, company_id: selectedTenantId, contact, role_ids }), record);
  assert.deepEqual(calls[0].body, { id, company_id: selectedTenantId, contact, role_ids });
  for (const removed of ["grants", "scope", "locations", "email", "language", "identity_id"]) assert.equal(removed in calls[0].body, false, removed);
  assert.equal(calls[0].path, `/v1/tenants/${tenantId}/company-memberships`);
  assert.deepEqual(await api.get({ tenant_id: tenantId, id }), record);
  assert.equal(calls[1].path, `/v1/tenants/${tenantId}/company-memberships/${id}`);
  assert.deepEqual(await api.resendInvite({ tenant_id: tenantId, id, expected_updated_at: now }), record);
  assert.deepEqual(calls[2], { path: `/v1/tenants/${tenantId}/company-memberships/${id}/resend-invite`, body: { expected_updated_at: now } });
  assert.equal(calls.length, 3);
});

test("a company location is served from a tenant location or by routing, set with its version", async (context) => {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ method: init.method, path: new URL(url).pathname, body: init.body ? JSON.parse(init.body) : null });
    return response({ id });
  });
  const api = createClient().companies.location;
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
  const client = createClient();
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
    const api = getApi(createClient(), definition.path);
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
    assert.deepEqual(await api.delete({ id, tenant_id: selectedTenantId, expected_updated_at: now, ...scope }), deletionAnswer);
    assert.equal(calls.at(-1).method, "DELETE");
    assert.equal(calls.at(-1).body, null);
    assert.equal(calls.at(-1).target.searchParams.get("expected_updated_at"), String(now));
    for (const [key, value] of Object.entries(scope)) assert.equal(calls.at(-1).target.searchParams.get(key), value, key);
    for (const call of calls) {
      assert.ok(call.target.pathname.startsWith(`/v1/tenants/${selectedTenantId}/${definition.route}`));
      assert.equal(call.headers.get("authorization"), "Bearer arky_mt_ttttttttttttttttttttttttttttttttttttttttttA");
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

test("a company or one of its locations is assigned to a package under the app's member id", async (context) => {
  const calls = [];
  const member = (subject) => ({ id, tenant_id: tenantId, package_id: otherId, subject, renewal: { type: "never", access_end: { type: "never" } }, status: { type: "active" }, created_at: now, updated_at: now });
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    const call = { method: init.method, path: new URL(url).pathname, query: new URL(url).search, body: init.body ? JSON.parse(init.body) : null };
    calls.push(call);
    return response(call.method === "GET" ? { items: [], cursor: null } : member(call.body.subject));
  });
  const api = createClient().eshop.packageMember;
  const company = { type: "company", company_id: selectedTenantId };
  const location = { type: "company_location", company_location_id: selectedTenantId };
  assert.deepEqual((await api.assign({ tenant_id: tenantId, id, package_id: otherId, subject: company, access_end: { type: "never" } })).subject, company);
  await api.assign({ tenant_id: tenantId, id, package_id: otherId, subject: location, access_end: { type: "at", at: now } });
  await api.find({ tenant_id: tenantId, company_id: selectedTenantId, package_id: otherId, limit: 10 });
  assert.deepEqual(calls, [
    { method: "POST", path: `/v1/tenants/${tenantId}/package-members`, query: "", body: { id, package_id: otherId, subject: company, access_end: { type: "never" } } },
    { method: "POST", path: `/v1/tenants/${tenantId}/package-members`, query: "", body: { id, package_id: otherId, subject: location, access_end: { type: "at", at: now } } },
    { method: "GET", path: `/v1/tenants/${tenantId}/package-members`, query: `?company_id=${selectedTenantId}&package_id=${otherId}&limit=10`, body: null },
  ]);
  for (const removed of ["add", "remove", "join", "execute", "findCommands", "update", "delete"]) assert.equal(removed in api, false, removed);
  await assert.rejects(async () => api.assign({ tenant_id: tenantId, id: "member-1", package_id: otherId, subject: company, access_end: { type: "never" } }), TypeError);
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
  const client = createClient();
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
    assert.equal(call.headers.get("authorization"), "Bearer arky_mt_ttttttttttttttttttttttttttttttttttttttttttA");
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
        return response({ message: "Record 'company:x' is still referenced by package_access y (audience)", error: "GENERAL.CONFLICT", status_code: status }, status);
      });
      const api = getApi(createClient(), definition.path);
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
    permissions: [
      { type: "company_place_orders", tenant_id: tenantId, company_id: selectedTenantId, filters: [] },
      { type: "company_orders", tenant_id: tenantId, company_id: selectedTenantId, filters: [{ type: "at_locations", company_location_ids: [otherId] }] },
      { type: "company_packages", tenant_id: tenantId, company_id: selectedTenantId, action: "write", filters: [{ type: "at_locations", company_location_ids: [otherId] }] },
    ],
  };
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    const target = new URL(url);
    calls.push({ method: init.method ?? "GET", path: target.pathname, query: Object.fromEntries(target.searchParams), headers: new Headers(init.headers) });
    if (target.pathname.endsWith("/access")) return response(access);
    if (target.pathname.endsWith("/company-memberships") || target.pathname.endsWith("/company-locations")) return response({ items: [], cursor: null });
    return response({ id: otherId });
  });
  const shop = createStorefront(storefrontIdentity, { visitorIdentity: { identity_id: "6c1f4e2a-9b37-4d85-a0c6-2e7b9d1f3a58", session_id: "8f2b6d41-3c95-4e07-b1a8-7d4c0e9f2b63" }, ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() }).companies;
  assert.deepEqual(await shop.getAccess({ id: selectedTenantId }), access);
  const locationsOnly = { company: { type: "locations", id: selectedTenantId, name: "Buyer", status: { type: "active" } }, permissions: access.permissions.slice(1) };
  access.company = locationsOnly.company;
  access.permissions = locationsOnly.permissions;
  assert.deepEqual(await shop.getAccess({ id: selectedTenantId }), locationsOnly);
  await shop.membership.find({ limit: 10 });
  await shop.location.find({ company_id: selectedTenantId, limit: 5 });
  await shop.location.get({ id: otherId });
  assert.deepEqual(calls.map(({ method, path, query }) => [method, path, query]), [
    ["GET", `/v1/storefront/companies/${selectedTenantId}/access`, {}],
    ["GET", `/v1/storefront/companies/${selectedTenantId}/access`, {}],
    ["GET", "/v1/storefront/company-memberships", { limit: "10" }],
    ["GET", "/v1/storefront/company-locations", { company_id: selectedTenantId, limit: "5" }],
    ["GET", `/v1/storefront/company-locations/${otherId}`, {}],
  ]);
  for (const call of calls) assert.equal(call.headers.get("authorization"), `Bearer ${visitorToken}`);
  for (const removed of ["minimumProgress", "setPurchasing"]) assert.equal(removed in shop, false, removed);
});

function storefrontCompanies() {
  return createStorefront(storefrontIdentity, { visitorIdentity: { identity_id: "6c1f4e2a-9b37-4d85-a0c6-2e7b9d1f3a58", session_id: "8f2b6d41-3c95-4e07-b1a8-7d4c0e9f2b63" }, ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() }).companies;
}

test("a company manager changes the company, its locations and its members through the storefront twins of the staff routes", async (context) => {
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
  const contact = { email: "buyer@example.test", language: "bs" };
  const role_ids = [id];
  const companyUpdate = { expected_updated_at: now, name: "Buyer 2", contact: null, billing_address: address };
  const locationCreate = { id: otherId, company_id: selectedTenantId, name: "Depot", shipping_address: address, billing_address: null, status: { type: "active" }, blocks: [] };
  const locationUpdate = { expected_updated_at: now + 1, name: "Depot 2", shipping_address: null, billing_address: address, status: { type: "archived" } };
  const membershipCreate = { id, company_id: selectedTenantId, contact, role_ids };
  const membershipUpdate = { expected_updated_at: now + 3, role_ids, status: { type: "disabled" } };
  await shop.update({ id: selectedTenantId, ...companyUpdate });
  await shop.location.create(locationCreate);
  await shop.location.update({ id: otherId, ...locationUpdate });
  assert.deepEqual(await shop.location.delete({ id: otherId, expected_updated_at: now + 2 }), { deleted: true });
  await shop.membership.find({ company_id: selectedTenantId, limit: 10 });
  await shop.membership.create(membershipCreate);
  await shop.membership.update({ id, ...membershipUpdate });
  assert.deepEqual(await shop.membership.delete({ id, expected_updated_at: now + 4 }), { deleted: true });
  await shop.membership.resendInvite({ id: "membership/one", expected_updated_at: now + 5 });
  await shop.role.find({ company_id: selectedTenantId, key: "purchaser" });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["PUT", `/v1/storefront/companies/${selectedTenantId}`, {}, companyUpdate],
    ["POST", "/v1/storefront/company-locations", {}, locationCreate],
    ["PUT", `/v1/storefront/company-locations/${otherId}`, {}, locationUpdate],
    ["DELETE", `/v1/storefront/company-locations/${otherId}`, { expected_updated_at: String(now + 2) }, null],
    ["GET", "/v1/storefront/company-memberships", { company_id: selectedTenantId, limit: "10" }, null],
    ["POST", "/v1/storefront/company-memberships", {}, membershipCreate],
    ["PUT", `/v1/storefront/company-memberships/${id}`, {}, membershipUpdate],
    ["DELETE", `/v1/storefront/company-memberships/${id}`, { expected_updated_at: String(now + 4) }, null],
    ["POST", "/v1/storefront/company-memberships/membership%2Fone/resend-invite", {}, { expected_updated_at: now + 5 }],
    ["GET", "/v1/storefront/company-roles", { company_id: selectedTenantId, key: "purchaser" }, null],
  ]);
  for (const removed of ["blocks", "status"]) assert.equal(removed in calls[0].body, false, removed);
  assert.equal("blocks" in calls[2].body, false);
  assert.deepEqual(calls[1].body.blocks, []);
  for (const call of calls) {
    assert.equal(call.headers.get("authorization"), `Bearer ${visitorToken}`);
    assert.equal(call.headers.get("x-arky-tenant-id"), storefrontIdentity.tenantId);
    assert.equal(call.headers.get("x-arky-sales-channel-id"), storefrontIdentity.salesChannelId);
    assert.equal(call.body?.tenant_id, undefined);
  }
  for (const index of [0, 2, 6]) assert.equal("id" in calls[index].body, false);
  assert.deepEqual(Object.keys(shop).sort(), ["getAccess", "location", "membership", "role", "update"]);
  assert.deepEqual(Object.keys(shop.location).sort(), ["create", "delete", "find", "get", "update"]);
  assert.deepEqual(Object.keys(shop.membership).sort(), ["create", "delete", "find", "resendInvite", "update"]);
  assert.deepEqual(Object.keys(shop.role), ["find"]);
});

test("a storefront company location or membership is created only under the app's canonical id, before any request", async (context) => {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ url, init });
    return response({ id: otherId });
  });
  const shop = storefrontCompanies();
  for (const invented of [undefined, "depot-1", otherId.toUpperCase()]) {
    await assert.rejects(async () => shop.location.create({ id: invented, company_id: selectedTenantId, name: "Depot", shipping_address: null, billing_address: null, status: { type: "active" }, blocks: [] }), {
      name: "TypeError",
      message: "The company location id must be a canonical UUID v4 picked by the app",
    });
    await assert.rejects(async () => shop.membership.create({ id: invented, company_id: selectedTenantId, contact: { email: "buyer@example.test", language: "bs" }, role_ids: [id] }), {
      name: "TypeError",
      message: "The company membership id must be a canonical UUID v4 picked by the app",
    });
  }
  assert.equal(calls.length, 0);
});

function tenantCompanies() {
  return initialize(storefrontIdentity, { visitorIdentity: { identity_id: "6c1f4e2a-9b37-4d85-a0c6-2e7b9d1f3a58", session_id: "8f2b6d41-3c95-4e07-b1a8-7d4c0e9f2b63" }, ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() }).companies;
}

test("the tenant's companies has the client's getAccess, update, location, membership and role, and each call reaches its /v1/storefront route", async (context) => {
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
  assert.deepEqual(Object.keys(shop).sort(), ["getAccess", "location", "membership", "role", "update"]);
  assert.deepEqual(Object.keys(shop.location).sort(), ["create", "delete", "find", "get", "update"]);
  assert.deepEqual(Object.keys(shop.membership).sort(), ["create", "delete", "find", "resendInvite", "update"]);
  assert.deepEqual(Object.keys(shop.role), ["find"]);
  const companyUpdate = { expected_updated_at: now, name: "Buyer 2", contact: null, billing_address: address };
  const locationCreate = { id: otherId, company_id: selectedTenantId, name: "Depot", shipping_address: address, billing_address: null, status: { type: "active" }, blocks: [] };
  const locationUpdate = { expected_updated_at: now + 1, name: "Depot 2", shipping_address: null, billing_address: address, status: { type: "archived" } };
  const membershipCreate = { id, company_id: selectedTenantId, contact: { email: "buyer@example.test", language: "bs" }, role_ids: [otherId] };
  const membershipUpdate = { expected_updated_at: now + 3, role_ids: [otherId], status: { type: "disabled" } };
  await shop.getAccess({ id: selectedTenantId });
  await shop.update({ id: selectedTenantId, ...companyUpdate });
  await shop.location.find({ company_id: selectedTenantId });
  await shop.location.get({ id: otherId });
  await shop.location.create(locationCreate);
  await shop.location.update({ id: otherId, ...locationUpdate });
  assert.deepEqual(await shop.location.delete({ id: otherId, expected_updated_at: now + 2 }), { deleted: true });
  await shop.membership.find({ company_id: selectedTenantId });
  await shop.membership.create(membershipCreate);
  await shop.membership.update({ id, ...membershipUpdate });
  assert.deepEqual(await shop.membership.delete({ id, expected_updated_at: now + 4 }), { deleted: true });
  await shop.membership.resendInvite({ id, expected_updated_at: now + 5 });
  await shop.role.find({ company_id: selectedTenantId });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `/v1/storefront/companies/${selectedTenantId}/access`, {}, null],
    ["PUT", `/v1/storefront/companies/${selectedTenantId}`, {}, companyUpdate],
    ["GET", "/v1/storefront/company-locations", { company_id: selectedTenantId }, null],
    ["GET", `/v1/storefront/company-locations/${otherId}`, {}, null],
    ["POST", "/v1/storefront/company-locations", {}, locationCreate],
    ["PUT", `/v1/storefront/company-locations/${otherId}`, {}, locationUpdate],
    ["DELETE", `/v1/storefront/company-locations/${otherId}`, { expected_updated_at: String(now + 2) }, null],
    ["GET", "/v1/storefront/company-memberships", { company_id: selectedTenantId }, null],
    ["POST", "/v1/storefront/company-memberships", {}, membershipCreate],
    ["PUT", `/v1/storefront/company-memberships/${id}`, {}, membershipUpdate],
    ["DELETE", `/v1/storefront/company-memberships/${id}`, { expected_updated_at: String(now + 4) }, null],
    ["POST", `/v1/storefront/company-memberships/${id}/resend-invite`, {}, { expected_updated_at: now + 5 }],
    ["GET", "/v1/storefront/company-roles", { company_id: selectedTenantId }, null],
  ]);
  for (const call of calls) {
    assert.equal(call.headers.get("authorization"), `Bearer ${visitorToken}`);
    assert.equal(call.headers.get("x-arky-tenant-id"), storefrontIdentity.tenantId);
    assert.equal(call.headers.get("x-arky-sales-channel-id"), storefrontIdentity.salesChannelId);
  }
});

test("staff read companies and company locations by ids, companies by one tax registration, and one company membership by email or user from Tito", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: null }));
  const admin = createAdmin({ apiUrl, memberToken: "arky_mt_ttttttttttttttttttttttttttttttttttttttttttA" }).companies;
  await admin.find({ tenant_id: ids.tenant, ids: [ids.company] });
  await admin.location.find({ tenant_id: ids.tenant, ids: [ids.companyLocation, ids.otherCompanyLocation] });
  await admin.membership.find({ tenant_id: ids.tenant, company_id: ids.company, email: "buyer@example.test" });
  await admin.membership.find({ tenant_id: ids.tenant, company_id: ids.company, identity_id: ids.user });
  await admin.find({ tenant_id: ids.tenant, tax_registration_country: "HR", tax_registration_identifier: "HR12345678901", limit: 2 });
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.query]), [
    ["GET", `/v1/tenants/${ids.tenant}/companies`, { ids: JSON.stringify([ids.company]) }],
    ["GET", `/v1/tenants/${ids.tenant}/company-locations`, { ids: JSON.stringify([ids.companyLocation, ids.otherCompanyLocation]) }],
    ["GET", `/v1/tenants/${ids.tenant}/company-memberships`, { company_id: ids.company, email: "buyer@example.test" }],
    ["GET", `/v1/tenants/${ids.tenant}/company-memberships`, { company_id: ids.company, identity_id: ids.user }],
    ["GET", `/v1/tenants/${ids.tenant}/companies`, { tax_registration_country: "HR", tax_registration_identifier: "HR12345678901", limit: "2" }],
  ]);
});

test("the site's company, location and member answers say what the caller itself may do with each record", async (context) => {
  const company = { id: selectedTenantId, access: "write" };
  const location = { id: otherId, company_id: selectedTenantId, access: "read" };
  const membership = { id, company_id: selectedTenantId, access: "read" };
  context.mock.method(globalThis, "fetch", async (url) => {
    const target = new URL(url);
    if (target.pathname === "/v1/storefront/company-memberships") return response({ items: [membership], cursor: null });
    if (target.pathname.startsWith("/v1/storefront/company-locations/")) return response(location);
    return response(company);
  });
  const shop = storefrontCompanies();

  assert.equal((await shop.update({ id: selectedTenantId, expected_updated_at: now, name: "Buyer", contact: null, billing_address: null })).access, "write");
  assert.equal((await shop.location.get({ id: otherId })).access, "read");
  assert.deepEqual((await shop.membership.find({ limit: 10 })).items.map((item) => item.access), ["read"]);
});
