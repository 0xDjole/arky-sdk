import assert from "node:assert/strict";
import test from "node:test";
import { createAdmin } from "../dist/admin.js";
import { apiUrl, errorResponse, ids, recordFetch } from "./helpers/arky-fixtures.mjs";

function admin() {
  return createAdmin({ apiUrl, apiToken: `arky_api_${"a".repeat(42)}A` });
}

const firstMarket = { id: ids.market, key: "eu", currency: "eur", tax_mode: "inclusive" };
const firstChannel = { id: ids.channel, key: "web" };

function storeTenant(overrides = {}) {
  return {
    id: ids.tenant,
    key: "klinika",
    timezone: "Europe/Sarajevo",
    languages: ["bs"],
    type: {
      type: "standard",
      network_tenant_id: ids.network,
      identity_id: ids.member,
      status: { type: "active" },
      domains: [],
      categories: [],
      seller: { type: "none" },
      invoicing: { type: "outside" },
      fulfillment: { rules: [], otherwise: { location_ids: [], assign: { type: "manual" } } },
    },
    created_at: 2,
    updated_at: 2,
    ...overrides,
  };
}

test("a Standard tenant's create names its Network tenant, its owner and its first plan, and a test tenant names its live tenant", async (context) => {
  const calls = recordFetch(context, (call) => ({ id: call.body.id, type: call.body.type }));
  const tenant = {
    id: ids.tenant,
    key: "shop",
    timezone: "Europe/Sarajevo",
    languages: ["en"],
    market: firstMarket,
    sales_channel: firstChannel,
    location_id: ids.picked,
    location_address: { country: "BA" },
  };
  const client = admin();
  const planned = { ...tenant, type: { type: "standard", network_tenant_id: ids.network, owner: { type: "caller" }, initial_package_id: ids.plan } };
  assert.deepEqual(await client.tenant.create(planned), { id: ids.tenant, type: planned.type });
  assert.deepEqual(calls.at(-1).body, planned);
  const owned = { ...tenant, type: { type: "standard", network_tenant_id: ids.network, owner: { type: "email", email: "owner@clinic.example.test", language: "bs" } } };
  await client.tenant.create(owned);
  assert.deepEqual(calls.at(-1).body.type, { type: "standard", network_tenant_id: ids.network, owner: { type: "email", email: "owner@clinic.example.test", language: "bs" } });
  await client.tenant.create({ ...tenant, type: { type: "standard", network_tenant_id: ids.network, owner: { type: "phone", number: "+38761222333", language: "bs" }, initial_package_id: ids.plan } });
  assert.deepEqual(calls.at(-1).body.type.owner, { type: "phone", number: "+38761222333", language: "bs" });
  await client.tenant.create({ ...tenant, id: ids.otherTenant, key: "shop-test", type: { type: "standard_test", standard_tenant_id: ids.tenant } });
  assert.deepEqual(calls.at(-1).body.type, { type: "standard_test", standard_tenant_id: ids.tenant });
  assert.ok(calls.every((call) => call.path === "/v1/tenants" && call.method === "POST" && !("mode" in call.body)));
  await assert.rejects(async () => client.tenant.create({ ...planned, id: "shop" }), TypeError);
  assert.equal(calls.length, 4);
  assert.equal("open" in client.tenant, false);
});

test("a platform admin opens a Network tenant with its owner and its first Resend login, and lists Network tenants a page at a time", async (context) => {
  const network = {
    id: ids.network,
    key: "clinics",
    timezone: "Europe/Sarajevo",
    languages: ["bs", "en"],
    type: { type: "shared_network", identity_id: ids.member, status: { type: "active" }, domains: [] },
    created_at: 1,
    updated_at: 1,
  };
  const calls = recordFetch(context, (call) => call.method === "GET" ? { items: [network], cursor: "next:+/=" } : network);
  const api = admin().networkTenant;
  const create = {
    id: ids.network,
    type: "shared_network",
    key: "clinics",
    timezone: "Europe/Sarajevo",
    languages: ["bs", "en"],
    location_id: ids.picked,
    location_address: { country: "BA", city: "Sarajevo" },
    market: firstMarket,
    sales_channel: firstChannel,
    owner: { type: "email", email: "owner@clinics.example.test", language: "bs" },
    resend: {
      id: ids.otherCart,
      api_key: "re_fixture",
      webhook_secret: "whsec_fixture",
      email_address_id: ids.thirdCart,
      from_address: "sign-in@clinics.example.test",
      from_name: "Klinike",
      sign_in_rule_id: ids.form,
    },
  };
  assert.deepEqual(await api.create(create), network);
  assert.deepEqual(await api.find({ limit: 20 }), { items: [network], cursor: "next:+/=" });
  await api.find({ limit: 20, cursor: "next:+/=" });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", "/v1/network-tenants", {}, create],
    ["GET", "/v1/network-tenants", { limit: "20" }, null],
    ["GET", "/v1/network-tenants", { limit: "20", cursor: "next:+/=" }, null],
  ]);
  await assert.rejects(async () => api.create({ ...create, id: "clinics" }), TypeError);
  assert.equal(calls.length, 3);
  assert.equal("network" in admin(), false);
});

test("default role grants, a domain's subdomains, its Resend login's standard addresses and its phone channel keys change by version", async (context) => {
  const calls = recordFetch(context, () => ({ id: ids.network }));
  const client = admin();
  const tenant_id = ids.network;
  const id = ids.picked;
  assert.equal("replaceStandardRoles" in client.tenant, false);
  await client.tenant.defaultRoleGrant.create({ tenant_id, id, scope: { type: "standard_tenants" }, conditions: [{ type: "phone" }, { type: "pin" }], role_ids: [ids.plan] });
  await client.tenant.domains.setSubdomains({ tenant_id, domain: "clinics.example.test", expected_updated_at: 4, subdomains: { type: "enabled", reserved_keys: ["www", "admin"] } });
  await client.tenant.domains.setSubdomains({ tenant_id, domain: "clinics.example.test", expected_updated_at: 5, subdomains: { type: "off" } });
  await client.tenant.provider.setResendStandardAddresses({ tenant_id, id, expected_updated_at: 6, standard_addresses: { type: "domain", domain: "shops.clinics.example.test" } });
  await client.tenant.provider.replaceWhatsAppKeys({ tenant_id, id, expected_updated_at: 7, access_token: "wa-next", webhook_secret: "wa-secret-next" });
  await client.tenant.provider.replaceViberKeys({ tenant_id, id, expected_updated_at: 8, api_key: "viber-next", webhook_secret: "viber-secret-next" });
  const path = `/v1/tenants/${tenant_id}`;
  const providers = `${path}/tenant-providers`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `${path}/default-role-grants`, {}, { id, scope: { type: "standard_tenants" }, conditions: [{ type: "phone" }, { type: "pin" }], role_ids: [ids.plan] }],
    ["PUT", `${path}/domains/clinics.example.test/subdomains`, {}, { expected_updated_at: 4, subdomains: { type: "enabled", reserved_keys: ["www", "admin"] } }],
    ["PUT", `${path}/domains/clinics.example.test/subdomains`, {}, { expected_updated_at: 5, subdomains: { type: "off" } }],
    ["PUT", `${providers}/resend/${id}/standard-addresses`, {}, { expected_updated_at: 6, standard_addresses: { type: "domain", domain: "shops.clinics.example.test" } }],
    ["PUT", `${providers}/${id}/whatsapp-keys`, {}, { expected_updated_at: 7, access_token: "wa-next", webhook_secret: "wa-secret-next" }],
    ["PUT", `${providers}/${id}/viber-keys`, {}, { expected_updated_at: 8, api_key: "viber-next", webhook_secret: "viber-secret-next" }],
  ]);
  await assert.rejects(async () => client.tenant.provider.replaceWhatsAppKeys({ tenant_id, id: "login", expected_updated_at: 7, access_token: "wa", webhook_secret: "wa" }), TypeError);
  await assert.rejects(async () => client.tenant.defaultRoleGrant.create({ tenant_id: "network", id, scope: { type: "tenant" }, conditions: [], role_ids: [ids.plan] }), TypeError);
  assert.equal(calls.length, 6);
});

test("a Network tenant's Turnstile login a role still asks for is refused as PROVIDER.IN_USE when disabled or deleted", async (context) => {
  const refusal = () => errorResponse(409, "PROVIDER.IN_USE", "A role asks for this provider's challenge; give those roles another challenge provider or Instant first");
  const calls = recordFetch(context, refusal);
  const provider = admin().tenant.provider;
  const tenant_id = ids.network;
  const id = ids.picked;
  await assert.rejects(provider.setStatus({ tenant_id, id, expected_updated_at: 3, status: "disabled" }), (error) => error.statusCode === 409 && error.code === "PROVIDER.IN_USE");
  await assert.rejects(provider.delete({ tenant_id, id, expected_updated_at: 3 }), (error) => error.statusCode === 409 && error.code === "PROVIDER.IN_USE");
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [
    ["PUT", `/v1/tenants/${tenant_id}/tenant-providers/${id}/status`],
    ["DELETE", `/v1/tenants/${tenant_id}/tenant-providers/${id}`],
  ]);
});

test("tenant children and wipes send only their own inputs", async (context) => {
  const calls = recordFetch(context, () => ({ id: ids.tenant }));
  const tenant = admin().tenant;
  await tenant.testTenants.find({ tenant_id: ids.tenant, limit: 10, cursor: "children" });
  await tenant.wipe({ id: ids.tenant, confirmation: "Shop", expected_updated_at: 1 });
  const path = `/v1/tenants/${ids.tenant}`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `${path}/test-tenants`, { limit: "10", cursor: "children" }, null],
    ["POST", `${path}/wipe`, {}, { confirmation: "Shop", expected_updated_at: 1 }],
  ]);
});

test("the tenant list filters by type and status, and the test tenants of a page's live tenants come in one read", async (context) => {
  const testTenant = { id: ids.otherTenant, type: { type: "standard_test", network_tenant_id: ids.network, standard_tenant_id: ids.tenant } };
  const calls = recordFetch(context, (call) => (call.path === "/v1/tenants/test-tenants" ? { items: [testTenant], cursor: "more" } : { items: [], cursor: null }));
  const tenant = admin().tenant;
  await tenant.find({ type: "standard", status: "active", limit: 20 });
  await tenant.find({ type: "shared_network" });
  await tenant.find({ status: "wiping_suspended" });
  assert.deepEqual(await tenant.testTenants.findByLiveTenants({ live_tenant_ids: [ids.tenant, ids.otherTenant], limit: 50 }), { items: [testTenant], cursor: "more" });
  await tenant.testTenants.findByLiveTenants({ live_tenant_ids: [ids.tenant, ids.otherTenant], cursor: "more" });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", "/v1/tenants", { type: "standard", status: "active", limit: "20" }, null],
    ["GET", "/v1/tenants", { type: "shared_network" }, null],
    ["GET", "/v1/tenants", { status: "wiping_suspended" }, null],
    ["GET", "/v1/tenants/test-tenants", { live_tenant_ids: JSON.stringify([ids.tenant, ids.otherTenant]), limit: "50" }, null],
    ["GET", "/v1/tenants/test-tenants", { live_tenant_ids: JSON.stringify([ids.tenant, ids.otherTenant]), cursor: "more" }, null],
  ]);
});

test("a Network tenant's Standard tenants page by the Network tenant with the opaque continuation and an optional month", async (context) => {
  const usage = { month: "2026-11", agent_seconds: 0, web_searches: 0, model_input_tokens: 0, model_output_tokens: 0, transcriptions: 0, call_seconds: 0, sms: 0, viber_messages: 0, whatsapp_messages: 0, emails: 0 };
  const tenant = { ...storeTenant(), owner_email: "owner@clinic.example.test", city: "Sarajevo", counts: { members: 5, users: 120 }, usage, plan_member: null };
  const calls = recordFetch(context, (_call, count) => count === 1 ? { items: [tenant], cursor: "next:+/=" } : { items: [], cursor: null });
  const tenants = admin().tenant.standardTenants;
  const first = await tenants.find({ tenant_id: ids.network, limit: 1 });
  assert.deepEqual(first, { items: [tenant], cursor: "next:+/=" });
  await tenants.find({ tenant_id: ids.network, limit: 1, cursor: first.cursor, month: "2026-10" });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `/v1/tenants/${ids.network}/standard-tenants`, { limit: "1" }, null],
    ["GET", `/v1/tenants/${ids.network}/standard-tenants`, { limit: "1", cursor: "next:+/=", month: "2026-10" }, null],
  ]);
  for (const tenant_id of [undefined, "", "network", ids.network.toUpperCase()]) {
    await assert.rejects(async () => tenants.find({ tenant_id }), TypeError);
  }
  assert.equal(calls.length, 2);
});

test("a Network tenant searches its Standard tenants by name, city and status, a page at a time", async (context) => {
  const calls = recordFetch(context, (_call, count) => count === 1 ? { items: [], cursor: "next:+/=" } : { items: [], cursor: null });
  const tenants = admin().tenant.standardTenants;
  const first = await tenants.search({ tenant_id: ids.network, query: "Klinika", city: "Sarajevo", status: "active", limit: 25, sort_direction: "desc" });
  await tenants.search({ tenant_id: ids.network, query: "Klinika", cursor: first.cursor });
  await tenants.search({ tenant_id: ids.network });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `/v1/tenants/${ids.network}/standard-tenants/search`, { query: "Klinika", city: "Sarajevo", status: "active", limit: "25", sort_direction: "desc" }, null],
    ["GET", `/v1/tenants/${ids.network}/standard-tenants/search`, { query: "Klinika", cursor: "next:+/=" }, null],
    ["GET", `/v1/tenants/${ids.network}/standard-tenants/search`, {}, null],
  ]);
  for (const tenant_id of [undefined, "network", ids.network.toUpperCase()]) {
    await assert.rejects(async () => tenants.search({ tenant_id }), TypeError);
  }
  assert.equal(calls.length, 3);
});

test("a Network tenant sorts its Standard tenants by one usage number of a named month, most first, and each carries that month's usage", async (context) => {
  const usage = { month: "2026-11", agent_seconds: 5_400, web_searches: 0, model_input_tokens: 120_000, model_output_tokens: 9_000, transcriptions: 14, call_seconds: 7_200, sms: 40, viber_messages: 22, whatsapp_messages: 9, emails: 300 };
  const tenant = { ...storeTenant(), owner_email: "owner@clinic.example.test", city: "Sarajevo", counts: { members: 5, users: 120 }, usage, plan_member: null };
  const calls = recordFetch(context, () => ({ items: [tenant], cursor: null }));
  const tenants = admin().tenant.standardTenants;
  const fields = ["agent_seconds", "web_searches", "model_input_tokens", "model_output_tokens", "transcriptions", "call_seconds", "sms", "viber_messages", "whatsapp_messages", "emails"];
  for (const sort_field of fields) {
    assert.deepEqual((await tenants.search({ tenant_id: ids.network, sort_field, month: "2026-11" })).items[0].usage, usage);
  }
  await tenants.search({ tenant_id: ids.network, query: "Klinika", sort_field: "model_output_tokens", month: "2026-10", limit: 10 });
  assert.deepEqual(calls.map(({ query }) => query.sort_field), [...fields, "model_output_tokens"]);
  assert.deepEqual(calls.at(-1).query, { query: "Klinika", sort_field: "model_output_tokens", month: "2026-10", limit: "10" });
  for (const call of calls) {
    assert.equal(call.path, `/v1/tenants/${ids.network}/standard-tenants/search`);
    assert.equal("sort_direction" in call.query, false);
  }
});

test("a Network tenant reads its Standard tenants' usage of a named month by login, own and parent", async (context) => {
  const byLogin = (own, parent) => ({ own, parent });
  const store = {
    tenant_id: ids.tenant,
    sms_by_login: byLogin(12, 30),
    viber_messages_by_login: byLogin(40, 4),
    whatsapp_messages_by_login: byLogin(18, 0),
    emails_by_login: byLogin(250, 40),
    call_seconds_by_login: byLogin(3_600, 0),
    agent_seconds_by_login: byLogin(600, 120),
    web_searches_by_login: byLogin(0, 0),
    model_input_tokens_by_login: byLogin(9_000, 0),
    model_output_tokens_by_login: byLogin(700, 0),
    transcriptions_by_login: byLogin(3, 1),
    day: "2026-11-30",
    phone_messages_day: 7,
  };
  const usage = { network_tenant_id: ids.network, month: "2026-11", tenants: [store, { ...store, tenant_id: ids.otherTenant }] };
  const calls = recordFetch(context, () => usage);
  assert.deepEqual(await admin().tenant.standardTenants.getUsage({ tenant_id: ids.network, month: "2026-11", ids: [ids.tenant, ids.otherTenant] }), usage);
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `/v1/tenants/${ids.network}/standard-tenants/usage`, { month: "2026-11", ids: JSON.stringify([ids.tenant, ids.otherTenant]) }, null],
  ]);
});

test("a Network tenant's all-stores team keeps its Network tenant, target and version", async (context) => {
  const calls = recordFetch(context, () => ({ id: ids.picked }));
  const team = admin().tenant.standardTenants.identityRoles;
  const tenant_id = ids.network;
  const id = ids.picked;
  const invite = { type: "email", email: "team@example.test", language: "bs" };
  await team.find({ tenant_id, limit: 10, cursor: "members" });
  await team.invite({ tenant_id, id, invite, role_ids: [ids.plan] });
  await team.updateRoles({ tenant_id, id, expected_updated_at: 4, role_ids: [ids.plan] });
  await team.changeStatus({ tenant_id, id, expected_updated_at: 5, status: { type: "disabled" } });
  await team.delete({ tenant_id, id, expected_updated_at: 6 });
  await team.getOwn({ tenant_id });
  await team.acceptInvite({ tenant_id, id, expected_updated_at: 7 });
  const path = `/v1/tenants/${tenant_id}/standard-tenants/identity-roles`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", path, { limit: "10", cursor: "members" }, null],
    ["POST", path, {}, { id, invite, role_ids: [ids.plan] }],
    ["PUT", `${path}/${id}/roles`, {}, { expected_updated_at: 4, role_ids: [ids.plan] }],
    ["PUT", `${path}/${id}/status`, {}, { expected_updated_at: 5, status: { type: "disabled" } }],
    ["DELETE", `${path}/${id}`, { expected_updated_at: "6" }, null],
    ["GET", `${path}/me`, {}, null],
    ["POST", `${path}/${id}/accept`, {}, { expected_updated_at: 7 }],
  ]);
  await assert.rejects(async () => team.invite({ tenant_id, id: "member", invite, role_ids: [] }), TypeError);
  assert.equal("agreement" in admin().tenant, false);
  assert.equal(calls.length, 7);
});

test("a tenant's suspension and its lifting send only the reason and the version they read", async (context) => {
  const suspended = { type: "suspended", reason: "Unpaid since March", at: 1_900_000_000_000 };
  const calls = recordFetch(context, (call) => ({ id: ids.tenant, status: call.path.endsWith("/suspend") ? suspended : { type: "active" } }));
  const tenant = admin().tenant;
  assert.deepEqual(await tenant.suspend({ tenant_id: ids.tenant, expected_updated_at: 3, reason: "Unpaid since March" }), { id: ids.tenant, status: suspended });
  assert.deepEqual(await tenant.resume({ tenant_id: ids.tenant, expected_updated_at: 4 }), { id: ids.tenant, status: { type: "active" } });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `/v1/tenants/${ids.tenant}/suspend`, {}, { expected_updated_at: 3, reason: "Unpaid since March" }],
    ["POST", `/v1/tenants/${ids.tenant}/resume`, {}, { expected_updated_at: 4 }],
  ]);
  await assert.rejects(async () => tenant.suspend({ tenant_id: "tenant", expected_updated_at: 3, reason: "Unpaid" }), TypeError);
  await assert.rejects(async () => tenant.resume({ tenant_id: "tenant", expected_updated_at: 4 }), TypeError);
  assert.equal(calls.length, 2);
});

test("a Standard tenant's read names its Network tenant and itself and answers the counts, city, owner email, usage and plan member", async (context) => {
  const store = {
    ...storeTenant(),
    owner_email: "owner@clinic.example.test",
    city: "Sarajevo",
    counts: { members: 5, users: 120 },
    usage: { month: "2026-11", agent_seconds: 0, web_searches: 0, model_input_tokens: 0, model_output_tokens: 0, transcriptions: 0, call_seconds: 0, sms: 3, viber_messages: 1, whatsapp_messages: 0, emails: 9 },
    plan_member: { package_member_id: ids.packageMember, package_id: ids.plan, end: { type: "never" }, features: { team_seats: { type: "max", count: 10 } } },
  };
  const calls = recordFetch(context, () => store);
  const tenants = admin().tenant.standardTenants;
  assert.deepEqual(await tenants.get({ tenant_id: ids.network, standard_tenant_id: ids.tenant }), store);
  await tenants.get({ tenant_id: ids.network, standard_tenant_id: ids.tenant, month: "2026-11" });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `/v1/tenants/${ids.network}/standard-tenants/${ids.tenant}`, {}, null],
    ["GET", `/v1/tenants/${ids.network}/standard-tenants/${ids.tenant}`, { month: "2026-11" }, null],
  ]);
  await assert.rejects(async () => tenants.get({ tenant_id: ids.network, standard_tenant_id: "tenant" }), TypeError);
  await assert.rejects(async () => tenants.get({ tenant_id: "network", standard_tenant_id: ids.tenant }), TypeError);
  assert.equal(calls.length, 2);
});

test("a tenant's own domain is added, verified, activated and removed by name, each answering the tenant with its domains", async (context) => {
  const pending = { domain: "clinic.example.test", status: { type: "pending", txt_token: "arky-verify-1" } };
  const tenantRecord = storeTenant({
    type: {
      type: "standard",
      network_tenant_id: ids.network,
      identity_id: ids.member,
      status: { type: "active" },
      domains: [pending],
      categories: [],
      seller: { type: "none" },
      invoicing: { type: "outside" },
      fulfillment: { rules: [], otherwise: { location_ids: [], assign: { type: "manual" } } },
    },
  });
  const calls = recordFetch(context, () => tenantRecord);
  const domains = admin().tenant.domains;
  const target = { tenant_id: ids.tenant, domain: "clinic.example.test" };
  assert.deepEqual(await domains.add(target), tenantRecord);
  assert.deepEqual(await domains.verify(target), tenantRecord);
  assert.deepEqual(await domains.activate(target), tenantRecord);
  assert.deepEqual(await domains.remove(target), tenantRecord);
  const path = `/v1/tenants/${ids.tenant}/domains`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", path, {}, { domain: "clinic.example.test" }],
    ["POST", `${path}/clinic.example.test/verify`, {}, null],
    ["POST", `${path}/clinic.example.test/activate`, {}, null],
    ["DELETE", `${path}/clinic.example.test`, {}, null],
  ]);
});
