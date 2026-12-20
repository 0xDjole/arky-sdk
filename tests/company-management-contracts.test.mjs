import { marketSeller } from "./helpers/arky-fixtures.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { createArky, initialize } from "../dist/index.js";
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
    index: "companies",
    response: { tax: { type: "standard", registrations: [] }, purchasing: standardCheckout },
    create: { key: "buyer", legal_name: "Buyer", contact: { email: "members@example.test", language: "bs" }, billing_address: null, fields: detailBlocks, status: { type: "active" } },
    update: { legal_name: "Buyer 2", contact: null, billing_address: address, fields: [], status: { type: "archived" } },
    query: { query: "Buyer registration", status: "archived", sort_field: "updated_at", sort_direction: "asc" },
    deletion: "record",
  },
  {
    path: ["companies", "identityAccess"],
    route: "company-identity-access",
    index: "company-identity-access",
    create: { company_id: selectedTenantId, invite: { type: "key_by_phone", key: "buyer-7", number: "+38761222333", language: "en" }, access_ids: [otherId], locations: { type: "all" } },
    update: { access_ids: [selectedTenantId, otherId], locations: { type: "ids", company_location_ids: [otherId] }, status: { type: "disabled" } },
    query: { company_id: selectedTenantId, identity_id: otherId, access_id: otherId },
    deletion: "deleted",
  },
  {
    path: ["companies", "location"],
    route: "company-locations",
    index: "company-locations",
    response: {
      tax: { type: "standard", registrations: [] },
      purchasing: standardCheckout,
    },
    create: { company_id: selectedTenantId, fields: detailBlocks, key: "buyer", legal_name: "Depot", shipping_address: null, billing_address: null, status: { type: "active" } },
    update: { legal_name: "Depot 2", fields: [], shipping_address: address, billing_address: null, status: { type: "archived" } },
    query: { company_id: selectedTenantId },
    deletion: "deleted",
  },
  {
    path: ["commerce", "accessOffering"],
    route: "access-offerings",
    index: "access-offerings",
    create: { key: "wholesale", fields: [], ownership: "exclusive", conditions: [], status: { type: "active" } },
    update: { key: "wholesale", fields: detailBlocks, ownership: "multiple", conditions: [], status: { type: "archived" } },
    query: {},
    deletion: "deleted",
  },
  {
    path: ["commerce", "price"],
    route: "prices",
    create: { tier: "wholesale", market_id: otherId, target: { type: "access_plan", offering_id: otherId, plan_id: selectedTenantId, fee_tax: { type: "none" } }, amount: 1500, compare_at: { type: "none" }, changes: [], schedule: { type: "always" }, status: { type: "active" }, position: 0 },
    update: { amount: 1800, compare_at: { type: "none" }, changes: [], schedule: { type: "always" }, status: { type: "archived" }, position: 1 },
    query: { tier: "wholesale", market_id: otherId },
    deletion: "deleted",
    versionedDelete: false,
  },
  {
    path: ["space", "salesChannel"],
    route: "sales-channels",
    index: "sales-channels",
    create: { key: "trade", market_ids: [otherId], status: { type: "active" } },
    update: { market_ids: [], status: { type: "archived" } },
    query: { key: "trade", status: "archived" },
    deletion: "deleted",
  },
];

const getApi = (client, path) => path.reduce((owner, key) => owner[key], client);
const createAdminClient = () => createArky({ apiUrl: "https://api.example.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
const response = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

test("a company membership names the company's access_definitions for an invited contact and survives exact reads", async (context) => {
  const access_ids = [otherId, id];
  const invite = { type: "email", email: "buyer@example.test", language: "bs" };
  const record = { id, space_id: tenantId, company_id: selectedTenantId, access_ids, status: { type: "invited_email", email: invite.email, language: invite.language }, created_at: now, updated_at: now };
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ path: new URL(url).pathname, body: init.body ? JSON.parse(init.body) : null });
    return response(record);
  });
  const api = createAdminClient().companies.identityAccess;
  assert.deepEqual(await api.create({ space_id: tenantId, id, company_id: selectedTenantId, invite, access_ids }), record);
  assert.deepEqual(calls[0].body, { id, company_id: selectedTenantId, invite, access_ids });
  for (const removed of ["grants", "scope", "locations", "email", "language", "identity_id"]) assert.equal(removed in calls[0].body, false, removed);
  assert.equal(calls[0].path, `/v1/tenants/${tenantId}/company-identity-access`);
  assert.deepEqual(await api.get({ space_id: tenantId, id }), record);
  assert.equal(calls[1].path, `/v1/tenants/${tenantId}/company-identity-access/${id}`);
  assert.deepEqual(await api.resendInvite({ space_id: tenantId, id, expected_updated_at: now }), record);
  assert.deepEqual(calls[2], { path: `/v1/tenants/${tenantId}/company-identity-access/${id}/resend-invite`, body: { expected_updated_at: now } });
  assert.equal(calls.length, 3);
});

test("a company location has no independent fulfillment endpoint", () => {
  const api = createAdminClient().companies.location;
  assert.equal("setFulfillment" in api, false);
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
  await client.companies.location.submitTaxRegistration({ space_id: tenantId, id, expected_updated_at: now, registration });
  await client.companies.location.reviewTaxRegistration({ space_id: tenantId, id, expected_updated_at: now + 1, registration, review: { type: "rejected", reason: "Unknown number" } });
  await client.companies.submitTaxRegistration({ space_id: tenantId, id: otherId, expected_updated_at: now + 2, registration });
  await client.companies.reviewTaxRegistration({ space_id: tenantId, id: otherId, expected_updated_at: now + 3, registration, review: { type: "verified" } });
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
    const record = { id, space_id: selectedTenantId, ...definition.create, ...definition.response, status: { type: "active" }, created_at: now, updated_at: now };
    const updated = { ...record, ...definition.update, updated_at: now + 1 };
    const deletionAnswer = definition.deletion === "record"
      ? updated
      : definition.deletion === "empty" ? undefined : { deleted: true };
    context.mock.method(globalThis, "fetch", async (url, init = {}) => {
      const target = new URL(url);
      const call = { target, method: init.method ?? "GET", headers: new Headers(init.headers), body: init.body ? JSON.parse(init.body) : null, signal: init.signal };
      calls.push(call);
      if (call.method === "DELETE" && definition.deletion === "empty") return new Response(null, { status: 204 });
      if (call.method === "DELETE") return response(deletionAnswer);
      if (target.pathname.endsWith("/query")) return response({ items: [record], cursor: "next-page" });
      if (call.method === "PUT") return response(updated);
      if (call.method === "POST") return response(record, 201);
      if (target.pathname.endsWith(`/${definition.route}`)) return response({ items: [record], cursor: "next-page" });
      return response(record);
    });
    const arky = createAdminClient();
    const api = getApi(arky, definition.path);
    const scope = definition.scope ?? {};
    const scopeSearch = Object.keys(scope).length ? `?${new URLSearchParams(scope)}` : "";
    assert.deepEqual(await api.create({ ...definition.create, id, space_id: selectedTenantId }), record);
    assert.deepEqual(calls.at(-1).body, { ...definition.create, id });
    assert.deepEqual(await api.get({ id, space_id: selectedTenantId, ...scope }), record);
    assert.equal(calls.at(-1).target.search, scopeSearch);
    const query = { ...definition.query, limit: 20, cursor: "previous-page" };
    if (definition.index) {
      assert.deepEqual(await api.find({ space_id: selectedTenantId, index: definition.index, ...query }), { items: [record], cursor: "next-page" });
      assert.equal(calls.at(-1).target.pathname, `/v1/tenants/${selectedTenantId}/${definition.route}/query`);
      assert.deepEqual(calls.at(-1).body, { index: definition.index, ...query });
    } else {
      assert.deepEqual(await api.find({ space_id: selectedTenantId, ...query }), { items: [record], cursor: "next-page" });
      for (const [key, value] of Object.entries(query)) {
        assert.equal(calls.at(-1).target.searchParams.get(key), typeof value === "object" ? JSON.stringify(value) : String(value));
      }
    }
    if (definition.update) {
      const input = { ...definition.update, expected_updated_at: now };
      assert.deepEqual(await api.update({ ...input, id, space_id: selectedTenantId }), updated);
      assert.deepEqual(calls.at(-1).body, input);
      assert.equal(calls.at(-1).method, "PUT");
    } else {
      assert.equal("update" in api, false);
    }
    assert.equal("usage" in api, false);
    assert.deepEqual(await api.delete({ id, space_id: selectedTenantId, ...(definition.versionedDelete === false ? {} : { expected_updated_at: now }), ...scope }), deletionAnswer);
    assert.equal(calls.at(-1).method, "DELETE");
    assert.equal(calls.at(-1).body, null);
    assert.equal(calls.at(-1).target.searchParams.get("expected_updated_at"), definition.versionedDelete === false ? null : String(now));
    for (const [key, value] of Object.entries(scope)) assert.equal(calls.at(-1).target.searchParams.get(key), value, key);
    for (const call of calls) {
      assert.ok(
        call.target.pathname.startsWith(`/v1/tenants/${selectedTenantId}/${definition.route}`) || call.target.pathname === `/v1/tenants/${selectedTenantId}/query`,
      );
      assert.equal(call.headers.get("authorization"), "Bearer arky_api_ttttttttttttttttttttttttttttttttttttttttttA");
      if (call.target.pathname !== `/v1/tenants/${selectedTenantId}/query`) {
        assert.equal(call.body?.space_id, undefined);
      }
      assert.equal(call.target.searchParams.has("space_id"), false);
    }
    for (const invented of [undefined, "record-1", id.toUpperCase()]) {
      await assert.rejects(async () => api.create({ ...definition.create, id: invented, space_id: selectedTenantId }), TypeError);
    }
    const signal = new AbortController().signal;
    await assert.rejects(async () => api.get({ id: "one/segment?only" }), TypeError);
    await api.get({ space_id: tenantId, id: "one/segment?only", ...scope }, { signal, headers: { "x-client-trace": "company-contract" } });
    assert.equal(calls.at(-1).target.pathname, `/v1/tenants/${tenantId}/${definition.route}/one%2Fsegment%3Fonly`);
    assert.equal(calls.at(-1).target.search, scopeSearch);
    assert.equal(calls.at(-1).headers.get("x-client-trace"), "company-contract");
    assert.equal(calls.at(-1).signal, signal);
  });
}

test("a company or one of its locations is assigned to a subscription under the app's subscription id", async (context) => {
  const calls = [];
  const member = (subject) => ({ id, space_id: tenantId, offering_id: otherId, access_id: ids.access, subject, status: { type: "active" }, created_at: now, updated_at: now });
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    const call = { method: init.method, path: new URL(url).pathname, query: new URL(url).search, body: init.body ? JSON.parse(init.body) : null };
    calls.push(call);
    return response(call.method === "GET" ? { items: [], cursor: null } : member(call.body.subject));
  });
  const arky = createAdminClient();
  const api = arky.commerce.subscription;
  const company = { type: "company", company_id: selectedTenantId };
  const location = { type: "company_location", company_location_id: selectedTenantId };
  assert.deepEqual((await api.assign({ space_id: tenantId, id, offering_id: otherId, access_id: ids.access, subject: company, target: { type: "self_subject" }, access_end: { type: "never" }, timezone: "UTC" })).subject, company);
  await api.assign({ space_id: tenantId, id, offering_id: otherId, access_id: ids.access, subject: location, target: { type: "self_subject" }, access_end: { type: "until", at: now }, timezone: "UTC" });
  await api.find({ space_id: tenantId, index: "subscriptions", company_id: selectedTenantId, offering_id: otherId, limit: 10 });
  assert.deepEqual(calls, [
    { method: "POST", path: `/v1/tenants/${tenantId}/subscriptions/assign`, query: "", body: { id, offering_id: otherId, access_id: ids.access, subject: company, target: { type: "self_subject" }, access_end: { type: "never" }, timezone: "UTC" } },
    { method: "POST", path: `/v1/tenants/${tenantId}/subscriptions/assign`, query: "", body: { id, offering_id: otherId, access_id: ids.access, subject: location, target: { type: "self_subject" }, access_end: { type: "until", at: now }, timezone: "UTC" } },
    { method: "POST", path: `/v1/tenants/${tenantId}/subscriptions/query`, query: "", body: { index: "subscriptions", company_id: selectedTenantId, offering_id: otherId, limit: 10 } },
  ]);
  for (const removed of ["add", "remove", "join", "execute", "findCommands", "update", "delete"]) assert.equal(removed in api, false, removed);
  await assert.rejects(async () => api.assign({ space_id: tenantId, id: "member-1", offering_id: otherId, access_id: ids.access, subject: company, target: { type: "self_subject" }, access_end: { type: "never" }, timezone: "UTC" }), TypeError);
  assert.equal(calls.length, 3);
});

test("Market management sends explicit creation, a tax mode fixed at creation, payment option order and versioned deletion", async (context) => {
  const calls = [];
  const record = { id, space_id: tenantId, key: "bih", currency: "bam", tax_mode: "inclusive", payment_option_ids: [], seller: marketSeller(), fields: [], countries: ["BA"], created_at: now, updated_at: now };
  const updated = { ...record, payment_option_ids: [otherId], updated_at: now + 1 };
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    const call = { target: new URL(url), method: init.method ?? "GET", headers: new Headers(init.headers), body: init.body ? JSON.parse(init.body) : null, signal: init.signal };
    calls.push(call);
    if (call.method === "DELETE") return response(updated);
    if (call.target.pathname.endsWith("/query")) return response({ items: [record], cursor: null });
    if (call.method === "PUT") return response(updated);
    if (call.method === "POST") return response(record, 201);
    return response(record);
  });
  const client = createAdminClient();
  const api = client.space.market;
  const create = { id, key: "bih", currency: "bam", tax_mode: "inclusive", seller: marketSeller(), fields: [], countries: ["BA"] };
  assert.deepEqual(await api.create({ space_id: tenantId, ...create }), record);
  assert.equal(calls.at(-1).method, "POST");
  assert.deepEqual(calls.at(-1).body, create);
  assert.deepEqual(await api.find({ space_id: tenantId, index: "markets", currency: "bam" }), { items: [record], cursor: null });
  assert.deepEqual(calls.at(-1).body, { index: "markets", currency: "bam" });
  assert.deepEqual(await api.get({ space_id: tenantId, id }), record);
  await api.getByKey({ space_id: tenantId, key: "bih" });
  assert.equal(calls.at(-1).target.pathname, `/v1/tenants/${tenantId}/markets/by-key/bih`);
  const update = { expected_updated_at: now, payment_option_ids: [otherId] };
  assert.deepEqual(await api.update({ space_id: tenantId, id, ...update }), updated);
  assert.deepEqual(calls.at(-1).body, update);
  assert.equal("tax_mode" in calls.at(-1).body, false);
  assert.equal(updated.tax_mode, "inclusive");
  assert.equal(calls.at(-1).method, "PUT");
  assert.deepEqual(await api.delete({ space_id: tenantId, id, expected_updated_at: now + 1 }), updated);
  assert.equal(calls.at(-1).method, "DELETE");
  assert.equal(calls.at(-1).body, null);
  assert.deepEqual([...calls.at(-1).target.searchParams], [["expected_updated_at", String(now + 1)]]);
  for (const call of calls) {
    assert.equal(call.headers.get("authorization"), "Bearer arky_api_ttttttttttttttttttttttttttttttttttttttttttA");
    if (!call.target.pathname.endsWith("/query")) assert.equal(call.body?.space_id, undefined);
    assert.equal(call.target.searchParams.has("space_id"), false);
  }
  assert.equal("usage" in api, false);
  assert.equal("setTenantId" in client, false);
  const before = calls.length;
  await assert.rejects(async () => api.create({ space_id: tenantId, ...create, id: "bih" }), TypeError);
  assert.equal(calls.length, before);
});

test("B2B management keeps server denials and conflicts without replacing the mutation", async (context) => {
  for (const definition of [...definitions, { path: ["space", "market"] }]) {
    for (const status of [400, 403, 404, 409]) {
      let calls = 0;
      context.mock.method(globalThis, "fetch", async () => {
        calls += 1;
        return response({ message: "Record 'company:x' is still referenced by access_grant y (company)", error: "GENERAL.CONFLICT", status_code: status }, status);
      });
      const api = getApi(createAdminClient(), definition.path);
      await assert.rejects(
        api.delete({ space_id: tenantId, id, expected_updated_at: now }),
        (error) => error.name === "ApiError" && error.statusCode === status && error.code === "GENERAL.CONFLICT" && error.message.includes("still referenced by"),
      );
      assert.equal(calls, 1);
    }
  }
});

test("a buyer reads their company access as the rules of their access_definitions, their memberships and the locations they may buy for", async (context) => {
  const access = {
    company: { type: "company", id: selectedTenantId, space_id: tenantId, key: "buyer", legal_name: "Buyer", contact: { email: "members@example.test", language: "en" }, tax: { type: "standard", registrations: [{ country: "BA", region: null, identifier: "4200000000000", status: { type: "rejected", rejected_at: now } }] }, purchasing: standardCheckout, status: { type: "active" }, access: "write", created_at: now, updated_at: now },
    locations: { type: "ids", company_location_ids: [otherId] },
    rules: [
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
    if (target.pathname.endsWith("/query")) return response({ items: [], cursor: null });
    return response({ id: otherId });
  });
  const root = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  const shop = root.companies;
  const space_id = storefrontIdentity.spaceId;
  const clientBase = `/v1/tenants/${space_id}`;
  assert.deepEqual(await shop.getAccess({ space_id, id: selectedTenantId }), access);
  const locationsOnly = { company: { type: "locations", id: selectedTenantId, key: "buyer", legal_name: "Buyer", status: { type: "active" } }, locations: { type: "ids", company_location_ids: [otherId] }, rules: access.rules.slice(1) };
  access.company = locationsOnly.company;
  access.rules = locationsOnly.rules;
  assert.deepEqual(await shop.getAccess({ space_id, id: selectedTenantId }), locationsOnly);
  await shop.identityAccess.find({ space_id, index: "company-identity-access", limit: 10 });
  await shop.location.find({ space_id, index: "company-locations", company_id: selectedTenantId, limit: 5 });
  await shop.location.get({ space_id, id: otherId });
  assert.deepEqual(calls.map(({ method, path, query }) => [method, path, query]), [
    ["GET", `${clientBase}/companies/${selectedTenantId}/access`, {}],
    ["GET", `${clientBase}/companies/${selectedTenantId}/access`, {}],
    ["POST", `${clientBase}/company-identity-access/query`, {}],
    ["POST", `${clientBase}/company-locations/query`, {}],
    ["GET", `${clientBase}/company-locations/${otherId}`, {}],
  ]);
  for (const call of calls) assert.equal(call.headers.get("authorization"), `Bearer ${visitorToken}`);
  assert.equal("minimumProgress" in shop, false);
});

function storefrontCompanies() {
  return createArky({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() }).companies;
}

test("a company manager changes the company, its locations and its members through the unified company routes", async (context) => {
  const space_id = storefrontIdentity.spaceId;
  const clientBase = `/v1/tenants/${space_id}`;
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    const target = new URL(url);
    const call = { method: init.method ?? "GET", path: target.pathname, query: Object.fromEntries(target.searchParams), headers: new Headers(init.headers), body: init.body ? JSON.parse(init.body) : null };
    calls.push(call);
    if (call.method === "DELETE") return response({ deleted: true });
    if (call.method === "GET") return response({ items: [], cursor: null });
    return response({ id: otherId });
  });
  const root = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  const shop = root.companies;
  const invite = { type: "email", email: "buyer@example.test", language: "bs" };
  const access_ids = [id];
  const companyUpdate = { expected_updated_at: now, legal_name: "Buyer 2", contact: null, billing_address: address };
  const locationCreate = { id: otherId, company_id: selectedTenantId, key: "buyer", legal_name: "Depot", contact: { email: "depot@example.test", language: "bs" }, shipping_address: address, billing_address: null, status: { type: "active" }, fields: [] };
  const locationUpdate = { expected_updated_at: now + 1, legal_name: "Depot 2", contact: null, shipping_address: null, billing_address: address, status: { type: "archived" } };
  const membershipCreate = { id, company_id: selectedTenantId, invite, access_ids, locations: { type: "all" } };
  const membershipUpdate = { expected_updated_at: now + 3, access_ids, locations: { type: "ids", company_location_ids: [otherId] }, status: { type: "disabled" } };
  await shop.update({ space_id, id: selectedTenantId, ...companyUpdate });
  await shop.location.create({ space_id, ...locationCreate });
  await shop.location.update({ space_id, id: otherId, ...locationUpdate });
  assert.deepEqual(await shop.location.delete({ space_id, id: otherId, expected_updated_at: now + 2 }), { deleted: true });
  await shop.identityAccess.find({ space_id, index: "company-identity-access", company_id: selectedTenantId, limit: 10 });
  await shop.identityAccess.create({ space_id, ...membershipCreate });
  await shop.identityAccess.update({ space_id, id, ...membershipUpdate });
  assert.deepEqual(await shop.identityAccess.delete({ space_id, id, expected_updated_at: now + 4 }), { deleted: true });
  await shop.identityAccess.resendInvite({ space_id, id: "membership/one", expected_updated_at: now + 5 });
  await shop.findAssignableAccess({ space_id, id: selectedTenantId, limit: 10 });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["PUT", `${clientBase}/companies/${selectedTenantId}`, {}, companyUpdate],
    ["POST", `${clientBase}/company-locations`, {}, locationCreate],
    ["PUT", `${clientBase}/company-locations/${otherId}`, {}, locationUpdate],
    ["DELETE", `${clientBase}/company-locations/${otherId}`, { expected_updated_at: String(now + 2) }, null],
    ["POST", `${clientBase}/company-identity-access/query`, {}, { index: "company-identity-access", company_id: selectedTenantId, limit: 10 }],
    ["POST", `${clientBase}/company-identity-access`, {}, membershipCreate],
    ["PUT", `${clientBase}/company-identity-access/${id}`, {}, membershipUpdate],
    ["DELETE", `${clientBase}/company-identity-access/${id}`, { expected_updated_at: String(now + 4) }, null],
    ["POST", `${clientBase}/company-identity-access/membership%2Fone/resend-invite`, {}, { expected_updated_at: now + 5 }],
    ["GET", `${clientBase}/companies/${selectedTenantId}/assignable-access`, { limit: "10" }, null],
  ]);
  for (const removed of ["fields", "status"]) assert.equal(removed in calls[0].body, false, removed);
  assert.equal("fields" in calls[2].body, false);
  assert.deepEqual(calls[1].body.fields, []);
  for (const call of calls) {
    assert.equal(call.headers.get("authorization"), `Bearer ${visitorToken}`);
    assert.equal(call.headers.get("x-arky-tenant-id"), null);
    assert.equal(call.headers.get("x-arky-sales-channel-id"), null);
    if (!call.path.endsWith("/query")) assert.equal(call.body?.space_id, undefined);
  }
  for (const index of [0, 2, 6]) assert.equal("id" in calls[index].body, false);
  assert.equal("access" in shop, false);
});

test("a client company location or membership is created only under the app's canonical id, before any request", async (context) => {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ url, init });
    return response({ id: otherId });
  });
  const shop = storefrontCompanies();
  const space_id = storefrontIdentity.spaceId;
  for (const invented of [undefined, "depot-1", otherId.toUpperCase()]) {
    await assert.rejects(async () => shop.location.create({ space_id, id: invented, company_id: selectedTenantId, key: "buyer", legal_name: "Depot", shipping_address: null, billing_address: null, status: { type: "active" }, fields: [] }), {
      name: "TypeError",
      message: "The company location id must be a canonical UUID v4 picked by the app",
    });
    await assert.rejects(async () => shop.identityAccess.create({ space_id, id: invented, company_id: selectedTenantId, invite: { type: "email", email: "buyer@example.test", language: "bs" }, access_ids: [id], locations: { type: "all" } }), {
      name: "TypeError",
      message: "The company identity access id must be a canonical UUID v4 picked by the app",
    });
  }
  assert.equal(calls.length, 0);
});

function tenantCompanies() {
  return initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() }).companies;
}

test("the store's companies binds spaceId for getAccess, findAccess, update, location and membership", async (context) => {
  const space_id = storefrontIdentity.spaceId;
  const clientBase = `/v1/tenants/${space_id}`;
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
  assert.deepEqual(Object.keys(shop).sort(), ["create", "find", "findAssignableAccess", "findLocations", "findMemberships", "get", "getAccess", "identityAccess", "location", "update"]);
  assert.deepEqual(Object.keys(shop.location).sort(), ["create", "delete", "find", "get", "update"]);
  assert.deepEqual(Object.keys(shop.identityAccess).sort(), ["create", "delete", "find", "get", "resendInvite", "update"]);
  assert.equal("access" in shop, false);
  const companyUpdate = { expected_updated_at: now, legal_name: "Buyer 2", contact: null, billing_address: address };
  const locationCreate = { id: otherId, company_id: selectedTenantId, key: "buyer", legal_name: "Depot", contact: { email: "depot@example.test", language: "bs" }, shipping_address: address, billing_address: null, status: { type: "active" }, fields: [] };
  const locationUpdate = { expected_updated_at: now + 1, legal_name: "Depot 2", contact: null, shipping_address: null, billing_address: address, status: { type: "archived" } };
  const membershipCreate = { id, company_id: selectedTenantId, invite: { type: "email", email: "buyer@example.test", language: "bs" }, access_ids: [otherId], locations: { type: "all" } };
  const membershipUpdate = { expected_updated_at: now + 3, access_ids: [otherId], locations: { type: "ids", company_location_ids: [otherId] }, status: { type: "disabled" } };
  await shop.getAccess({ id: selectedTenantId });
  await shop.update({ id: selectedTenantId, ...companyUpdate, fields: detailBlocks, status: { type: "active" } });
  await shop.location.get({ id: otherId });
  await shop.location.create(locationCreate);
  await shop.location.update({ id: otherId, ...locationUpdate, fields: detailBlocks });
  assert.deepEqual(await shop.location.delete({ id: otherId, expected_updated_at: now + 2 }), { deleted: true });
  await shop.identityAccess.get({ id });
  await shop.identityAccess.create(membershipCreate);
  await shop.identityAccess.update({ id, ...membershipUpdate });
  assert.deepEqual(await shop.identityAccess.delete({ id, expected_updated_at: now + 4 }), { deleted: true });
  await shop.identityAccess.resendInvite({ id, expected_updated_at: now + 5 });
  await shop.findAssignableAccess({ id: selectedTenantId });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `${clientBase}/companies/${selectedTenantId}/access`, {}, null],
    ["PUT", `${clientBase}/companies/${selectedTenantId}`, {}, companyUpdate],
    ["GET", `${clientBase}/company-locations/${otherId}`, {}, null],
    ["POST", `${clientBase}/company-locations`, {}, locationCreate],
    ["PUT", `${clientBase}/company-locations/${otherId}`, {}, locationUpdate],
    ["DELETE", `${clientBase}/company-locations/${otherId}`, { expected_updated_at: String(now + 2) }, null],
    ["GET", `${clientBase}/company-identity-access/${id}`, {}, null],
    ["POST", `${clientBase}/company-identity-access`, {}, membershipCreate],
    ["PUT", `${clientBase}/company-identity-access/${id}`, {}, membershipUpdate],
    ["DELETE", `${clientBase}/company-identity-access/${id}`, { expected_updated_at: String(now + 4) }, null],
    ["POST", `${clientBase}/company-identity-access/${id}/resend-invite`, {}, { expected_updated_at: now + 5 }],
    ["GET", `${clientBase}/companies/${selectedTenantId}/assignable-access`, {}, null],
  ]);
  for (const call of calls) {
    assert.equal(call.headers.get("authorization"), `Bearer ${visitorToken}`);
    assert.equal(call.headers.get("x-arky-tenant-id"), null);
    assert.equal(call.headers.get("x-arky-sales-channel-id"), null);
  }
});

test("staff query companies, company locations, and company memberships through flat entity .find", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: null }));
  const admin = createArky({ apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  await admin.companies.find({ space_id: ids.tenant, index: "companies", ids: [ids.company] });
  await admin.companies.location.find({ space_id: ids.tenant, index: "company-locations", ids: [ids.companyLocation, ids.otherCompanyLocation] });
  await admin.companies.identityAccess.find({ space_id: ids.tenant, index: "company-identity-access", company_id: ids.company, email: "buyer@example.test" });
  await admin.companies.identityAccess.find({ space_id: ids.tenant, index: "company-identity-access", company_id: ids.company, identity_id: ids.user });
  await admin.companies.find({ space_id: ids.tenant, index: "companies", tax_registration_country: "HR", tax_registration_identifier: "HR12345678901", limit: 2 });
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body]), [
    ["POST", `/v1/tenants/${ids.tenant}/companies/query`, { index: "companies", ids: [ids.company] }],
    ["POST", `/v1/tenants/${ids.tenant}/company-locations/query`, { index: "company-locations", ids: [ids.companyLocation, ids.otherCompanyLocation] }],
    ["POST", `/v1/tenants/${ids.tenant}/company-identity-access/query`, { index: "company-identity-access", company_id: ids.company, email: "buyer@example.test" }],
    ["POST", `/v1/tenants/${ids.tenant}/company-identity-access/query`, { index: "company-identity-access", company_id: ids.company, identity_id: ids.user }],
    ["POST", `/v1/tenants/${ids.tenant}/companies/query`, { index: "companies", tax_registration_country: "HR", tax_registration_identifier: "HR12345678901", limit: 2 }],
  ]);
});

test("the site's company, location and member answers say what the caller itself may do with each record", async (context) => {
  const space_id = storefrontIdentity.spaceId;
  const clientBase = `/v1/tenants/${space_id}`;
  const company = { id: selectedTenantId, access: "write" };
  const location = { id: otherId, company_id: selectedTenantId, access: "read" };
  const membership = { id, company_id: selectedTenantId, access: "read" };
  context.mock.method(globalThis, "fetch", async (url) => {
    const target = new URL(url);
    if (target.pathname === `${clientBase}/company-identity-access/query`) return response({ items: [membership], cursor: null });
    if (target.pathname.startsWith(`${clientBase}/company-locations/`)) return response(location);
    return response(company);
  });
  const root = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  const shop = root.companies;

  assert.equal((await shop.update({ space_id, id: selectedTenantId, expected_updated_at: now, key: "buyer", legal_name: "Buyer", contact: null, billing_address: null })).access, "write");
  assert.equal((await shop.location.get({ space_id, id: otherId })).access, "read");
  assert.deepEqual((await shop.identityAccess.find({ space_id, index: "company-identity-access", limit: 10 })).items.map((item) => item.access), ["read"]);
});

test("company buyers page their own memberships and reached locations through scoped reads", async (context) => {
  const calls = [];
  const base = `/v1/tenants/${storefrontIdentity.spaceId}`;
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    const target = new URL(url);
    calls.push([init.method ?? "GET", target.pathname, Object.fromEntries(target.searchParams)]);
    assert.equal(new Headers(init.headers).get("authorization"), `Bearer ${visitorToken}`);
    return response({ items: [{ id, access: "read" }], cursor: "more" });
  });
  const companies = tenantCompanies();
  const memberships = await companies.findMemberships({ limit: 5, cursor: "next", identity_id: otherId });
  assert.equal(memberships.cursor, "more");
  const locations = await companies.findLocations({ company_id: selectedTenantId, limit: 1 });
  assert.equal(locations.items[0].access, "read");
  await assert.rejects(async () => companies.findLocations({}), TypeError);
  assert.deepEqual(calls, [
    ["GET", `${base}/company-identity-access/me`, { limit: "5", cursor: "next" }],
    ["GET", `${base}/companies/${selectedTenantId}/locations`, { limit: "1" }],
  ]);
});
