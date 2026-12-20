import { marketSeller } from "./helpers/arky-fixtures.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";
import { apiUrl, errorResponse, fixedIdFactories, ids, recordFetch } from "./helpers/arky-fixtures.mjs";

function admin() {
  return createArky({ apiUrl, apiToken: `arky_api_${"a".repeat(42)}A` });
}

const firstMarket = { id: ids.market, key: "eu", currency: "eur", tax_mode: "inclusive", seller: marketSeller() };
const firstChannel = { id: ids.channel, key: "web" };

function storeTenant(overrides = {}) {
  return {
    id: ids.tenant,
    key: "klinika",
    type: {
      type: "standard",
      network_tenant_id: ids.network,
      identity_id: ids.member,
      status: { type: "active" },
      domains: [],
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
    market: firstMarket,
    sales_channel: firstChannel,
  };
  const client = admin();
  const planned = { ...tenant, type: { type: "standard", network_tenant_id: ids.network, owner: { type: "caller" }, initial_plan: { offering_id: ids.accessOffering, plan_id: ids.plan } } };
  assert.deepEqual(await client.space.create(planned), { id: ids.tenant, type: planned.type });
  assert.deepEqual(calls.at(-1).body, planned);
  const owned = { ...tenant, type: { type: "standard", network_tenant_id: ids.network, owner: { type: "email", email: "owner@clinic.example.test", language: "bs" } } };
  await client.space.create(owned);
  assert.deepEqual(calls.at(-1).body.type, { type: "standard", network_tenant_id: ids.network, owner: { type: "email", email: "owner@clinic.example.test", language: "bs" } });
  await client.space.create({ ...tenant, type: { type: "standard", network_tenant_id: ids.network, owner: { type: "phone", number: "+38761222333", language: "bs" }, initial_plan: { offering_id: ids.accessOffering, plan_id: ids.plan } } });
  assert.deepEqual(calls.at(-1).body.type.owner, { type: "phone", number: "+38761222333", language: "bs" });
  await client.space.create({ ...tenant, id: ids.otherTenant, key: "shop-test", type: { type: "standard_test", standard_tenant_id: ids.tenant } });
  assert.deepEqual(calls.at(-1).body.type, { type: "standard_test", standard_tenant_id: ids.tenant });
  assert.ok(calls.every((call) => call.path === "/v1/tenants" && call.method === "POST" && !("mode" in call.body)));
  await assert.rejects(async () => client.space.create({ ...planned, id: "shop" }), TypeError);
  assert.equal(calls.length, 4);
  assert.equal("open" in client.space, false);
});

test("a platform admin opens a Network tenant with its owner and its first Resend login, and lists Network tenants a page at a time", async (context) => {
  const network = {
    id: ids.network,
    key: "clinics",
    type: { type: "shared_network", identity_id: ids.member, status: { type: "active" }, domains: [] },
    created_at: 1,
    updated_at: 1,
  };
  const calls = recordFetch(context, (call) => (call.method === "POST" && call.path.endsWith("/query") ? { items: [network], cursor: "next:+/=" } : network));
  const api = admin().space.networkTenant;
  const create = {
    id: ids.network,
    type: "shared_network",
    key: "clinics",
    market: firstMarket,
    sales_channel: firstChannel,
    owner: { type: "email", email: "owner@clinics.example.test", language: "bs" },
    resend: {
      id: ids.otherCart,
      api_key: "re_fixture",
      webhook_secret: "whsec_fixture",
      sender_provider_id: ids.thirdCart,
      from_address: "sign-in@clinics.example.test",
      from_name: "Klinike",
      sign_in_rule_id: ids.form,
    },
  };
  assert.deepEqual(await api.create(create), network);
  const queried = await api.find({ space_id: ids.network, index: "network_tenants", limit: 20 });
  assert.deepEqual(queried, { items: [network], cursor: "next:+/=" });
  await api.find({ space_id: ids.network, index: "network_tenants", limit: 20, cursor: "next:+/=" });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", "/v1/network-tenants", {}, create],
    ["POST", `/v1/tenants/${ids.network}/network-tenants/query`, {}, { index: "network_tenants", limit: 20 }],
    ["POST", `/v1/tenants/${ids.network}/network-tenants/query`, {}, { index: "network_tenants", limit: 20, cursor: "next:+/=" }],
  ]);
  await assert.rejects(async () => api.create({ ...create, id: "clinics" }), TypeError);
  assert.equal(calls.length, 3);
  assert.equal("network" in admin(), false);
  assert.equal("index" in admin(), true);
});

test("default access grants, a domain's subdomains, its Resend login's standard addresses and its phone channel keys change by version", async (context) => {
  const calls = recordFetch(context, () => ({ id: ids.network }));
  const client = admin();
  const space_id = ids.network;
  const id = ids.picked;
  assert.equal("replaceStandardAccesss" in client.space, false);
  await client.defaultAccessGrant.create({ space_id, id, parties: [{ type: "identity_network" }, { type: "identity_private" }], access_ids: [ids.plan] });
  await client.defaultAccessGrant.create({ space_id, id, parties: [{ type: "platform_self" }], access_ids: [ids.plan] });
  await client.space.domains.setSubdomains({ space_id, domain: "clinics.example.test", expected_updated_at: 4, subdomains: { type: "enabled", reserved_keys: ["www", "admin"] } });
  await client.space.domains.setSubdomains({ space_id, domain: "clinics.example.test", expected_updated_at: 5, subdomains: { type: "off" } });
  await client.space.provider.setResendStandardAddresses({ space_id, id, expected_updated_at: 6, standard_addresses: { type: "domain", domain: "shops.clinics.example.test" } });
  await client.space.provider.replaceWhatsAppKeys({ space_id, id, expected_updated_at: 7, access_token: "wa-next", webhook_secret: "wa-secret-next" });
  await client.space.provider.replaceViberKeys({ space_id, id, expected_updated_at: 8, api_key: "viber-next", webhook_secret: "viber-secret-next" });
  const path = `/v1/tenants/${space_id}`;
  const providers = `${path}/tenant-providers`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `${path}/default-access-grants`, {}, { id, parties: [{ type: "identity_network" }, { type: "identity_private" }], access_ids: [ids.plan] }],
    ["POST", `${path}/default-access-grants`, {}, { id, parties: [{ type: "platform_self" }], access_ids: [ids.plan] }],
    ["PUT", `${path}/domains/clinics.example.test/subdomains`, {}, { expected_updated_at: 4, subdomains: { type: "enabled", reserved_keys: ["www", "admin"] } }],
    ["PUT", `${path}/domains/clinics.example.test/subdomains`, {}, { expected_updated_at: 5, subdomains: { type: "off" } }],
    ["PUT", `${providers}/resend/${id}/standard-addresses`, {}, { expected_updated_at: 6, standard_addresses: { type: "domain", domain: "shops.clinics.example.test" } }],
    ["PUT", `${providers}/${id}/whatsapp-keys`, {}, { expected_updated_at: 7, access_token: "wa-next", webhook_secret: "wa-secret-next" }],
    ["PUT", `${providers}/${id}/viber-keys`, {}, { expected_updated_at: 8, api_key: "viber-next", webhook_secret: "viber-secret-next" }],
  ]);
  await assert.rejects(async () => client.space.provider.replaceWhatsAppKeys({ space_id, id: "login", expected_updated_at: 7, access_token: "wa", webhook_secret: "wa" }), TypeError);
  await assert.rejects(async () => client.defaultAccessGrant.create({ space_id: "network", id, parties: [{ type: "company" }], access_ids: [ids.plan] }), TypeError);
  await assert.rejects(async () => client.defaultAccessGrant.create({ space_id, id, parties: [{ type: "platform_self" }, { type: "identity_network" }], access_ids: [ids.plan] }), TypeError);
  assert.equal(calls.length, 7);
});

test("a Network tenant's Turnstile login a access still asks for is refused as PROVIDER.IN_USE when disabled or deleted", async (context) => {
  const refusal = () => errorResponse(409, "PROVIDER.IN_USE", "A access asks for this provider's challenge; give those access_definitions another challenge provider or Instant first");
  const calls = recordFetch(context, refusal);
  const provider = admin().space.provider;
  const space_id = ids.network;
  const id = ids.picked;
  await assert.rejects(provider.setStatus({ space_id, id, expected_updated_at: 3, status: "disabled" }), (error) => error.statusCode === 409 && error.code === "PROVIDER.IN_USE");
  await assert.rejects(provider.delete({ space_id, id, expected_updated_at: 3 }), (error) => error.statusCode === 409 && error.code === "PROVIDER.IN_USE");
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [
    ["PUT", `/v1/tenants/${space_id}/tenant-providers/${id}/status`],
    ["DELETE", `/v1/tenants/${space_id}/tenant-providers/${id}`],
  ]);
});

test("both named clinic reads send one JSON id list and return the server's listings in order", async (context) => {
  const wanted = [ids.tenant, ids.otherTenant];
  const items = wanted.map((space_id) => ({ space_id, key: space_id, locations: [] }));
  const calls = recordFetch(context, () => ({ items, cursor: null }));
  const { space } = createArky({ apiUrl });
  for (const load of [space.children, space.findChildrenByIds]) {
    assert.deepEqual(await load({ space_id: ids.network, ids: [] }), []);
    assert.deepEqual(await load({ space_id: ids.network, ids: wanted }), items);
  }
  assert.equal(calls.length, 2);
  for (const call of calls) {
    assert.equal(call.method, "GET");
    assert.equal(call.path, `/v1/tenants/${ids.network}/children`);
    assert.deepEqual(call.query, { ids: JSON.stringify(wanted) });
    assert.equal(call.body, null);
  }
});

test("tenant children send only their own inputs and the wipe route is absent", async (context) => {
  const calls = recordFetch(context, () => ({ id: ids.tenant }));
  const space = admin().space;
  await space.testTenants.find({ space_id: ids.tenant, limit: 10, cursor: "children" });
  assert.equal("wipe" in space, false);
  assert.equal("setStandardTenantRecords" in space, false);
  const path = `/v1/tenants/${ids.tenant}`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `${path}/test-tenants`, { limit: "10", cursor: "children" }, null],
  ]);
});

test("the tenant list filters by type and status, and the test tenants of a page's live tenants come in one read", async (context) => {
  const testTenant = { id: ids.otherTenant, type: { type: "standard_test", network_tenant_id: ids.network, standard_tenant_id: ids.tenant } };
  const calls = recordFetch(context, (call) => (call.path === "/v1/tenants/test-tenants" ? { items: [testTenant], cursor: "more" } : { items: [], cursor: null }));
  const space = admin().space;
  assert.equal("find" in space, false);
  await space.standardTenants.find({ space_id: ids.network, index: "standard_tenants", status: "active", limit: 20 });
  await space.standardTenants.find({ space_id: ids.network, index: "standard_tenants", status: "suspended" });
  assert.deepEqual(await space.testTenants.findByLiveTenants({ live_tenant_ids: [ids.tenant, ids.otherTenant], limit: 50 }), { items: [testTenant], cursor: "more" });
  await space.testTenants.findByLiveTenants({ live_tenant_ids: [ids.tenant, ids.otherTenant], cursor: "more" });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `/v1/tenants/${ids.network}/standard-tenants/query`, {}, { index: "standard_tenants", status: "active", limit: 20 }],
    ["POST", `/v1/tenants/${ids.network}/standard-tenants/query`, {}, { index: "standard_tenants", status: "suspended" }],
    ["GET", "/v1/tenants/test-tenants", { live_tenant_ids: JSON.stringify([ids.tenant, ids.otherTenant]), limit: "50" }, null],
    ["GET", "/v1/tenants/test-tenants", { live_tenant_ids: JSON.stringify([ids.tenant, ids.otherTenant]), cursor: "more" }, null],
  ]);
});

test("a Network tenant's Standard tenants query through standardTenants.find with opaque cursor and optional month", async (context) => {
  const usage = { month: "2026-11", agent_seconds: 0, web_searches: 0, model_input_tokens: 0, model_output_tokens: 0, transcriptions: 0, call_seconds: 0, sms: 0, viber_messages: 0, whatsapp_messages: 0, emails: 0 };
  const tenant = { ...storeTenant(), owner_email: "owner@clinic.example.test", city: "Sarajevo", counts: { members: 5, users: 120 }, usage, plan_grant: null };
  const calls = recordFetch(context, (_call, count) => count === 1 ? { items: [tenant], cursor: "next:+/=" } : { items: [], cursor: null });
  const arky = admin();
  assert.equal("query" in arky.space.standardTenants, false);
  const first = await arky.space.standardTenants.find({ space_id: ids.network, index: "staff", query: "Klinika", status: "active", limit: 25, sort_direction: "desc" });
  await arky.space.standardTenants.find({ space_id: ids.network, index: "staff", query: "Klinika", cursor: first.cursor, month: "2026-10" });
  await arky.space.standardTenants.find({ space_id: ids.network, index: "staff" });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/tenants/${ids.network}/standard-tenants/query`, { index: "staff", query: "Klinika", status: "active", limit: 25, sort_direction: "desc" }],
    ["POST", `/v1/tenants/${ids.network}/standard-tenants/query`, { index: "staff", query: "Klinika", cursor: "next:+/=", month: "2026-10" }],
    ["POST", `/v1/tenants/${ids.network}/standard-tenants/query`, { index: "staff" }],
  ]);
  for (const space_id of [undefined, "", "network", ids.network.toUpperCase()]) {
    await assert.rejects(async () => arky.space.standardTenants.find({ space_id, index: "staff" }), TypeError);
  }
  assert.equal(calls.length, 3);
});

test("a Network tenant sorts its Standard tenants by one usage number of a named month, most first, and each carries that month's usage", async (context) => {
  const usage = { month: "2026-11", agent_seconds: 5_400, web_searches: 0, model_input_tokens: 120_000, model_output_tokens: 9_000, transcriptions: 14, call_seconds: 7_200, sms: 40, viber_messages: 22, whatsapp_messages: 9, emails: 300 };
  const tenant = { ...storeTenant(), owner_email: "owner@clinic.example.test", city: "Sarajevo", counts: { members: 5, users: 120 }, usage, plan_grant: null };
  const calls = recordFetch(context, () => ({ items: [tenant], cursor: null }));
  const arky = admin();
  const fields = ["agent_seconds", "web_searches", "model_input_tokens", "model_output_tokens", "transcriptions", "call_seconds", "sms", "viber_messages", "whatsapp_messages", "emails"];
  for (const sort_field of fields) {
    assert.deepEqual((await arky.space.standardTenants.find({ space_id: ids.network, index: "staff", sort_field, month: "2026-11" })).items[0].usage, usage);
  }
  await arky.space.standardTenants.find({ space_id: ids.network, index: "staff", query: "Klinika", sort_field: "model_output_tokens", month: "2026-10", limit: 10 });
  assert.deepEqual(calls.map(({ body }) => body.sort_field), [...fields, "model_output_tokens"]);
  assert.deepEqual(calls.at(-1).body, { index: "staff", query: "Klinika", sort_field: "model_output_tokens", month: "2026-10", limit: 10 });
  for (const call of calls) {
    assert.equal(call.path, `/v1/tenants/${ids.network}/standard-tenants/query`);
    assert.equal("sort_direction" in call.body, false);
  }
});

test("a Network tenant reads its Standard tenants' usage of a named month by login, own and parent", async (context) => {
  const byLogin = (own, parent) => ({ own, parent });
  const store = {
    space_id: ids.tenant,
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
  const usage = { network_tenant_id: ids.network, month: "2026-11", tenants: [store, { ...store, space_id: ids.otherTenant }] };
  const calls = recordFetch(context, () => usage);
  assert.deepEqual(await admin().space.standardTenants.getUsage({ space_id: ids.network, month: "2026-11", ids: [ids.tenant, ids.otherTenant] }), usage);
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `/v1/tenants/${ids.network}/standard-tenants/usage`, { month: "2026-11", ids: JSON.stringify([ids.tenant, ids.otherTenant]) }, null],
  ]);
});

test("a Network tenant's Standard tenants hold no all-stores team API", () => {
  assert.equal("identityAccess" in admin().space.standardTenants, false);
  assert.equal("agreement" in admin().space, false);
});

test("a tenant's suspension and its lifting send only the reason and the version they read", async (context) => {
  const suspended = { type: "suspended", reason: "Unpaid since March", at: 1_900_000_000_000 };
  const calls = recordFetch(context, (call) => ({ id: ids.tenant, status: call.path.endsWith("/suspend") ? suspended : { type: "active" } }));
  const tenant = admin().space;
  assert.deepEqual(await tenant.suspend({ space_id: ids.tenant, expected_updated_at: 3, reason: "Unpaid since March" }), { id: ids.tenant, status: suspended });
  assert.deepEqual(await tenant.resume({ space_id: ids.tenant, expected_updated_at: 4 }), { id: ids.tenant, status: { type: "active" } });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `/v1/tenants/${ids.tenant}/suspend`, {}, { expected_updated_at: 3, reason: "Unpaid since March" }],
    ["POST", `/v1/tenants/${ids.tenant}/resume`, {}, { expected_updated_at: 4 }],
  ]);
  await assert.rejects(async () => tenant.suspend({ space_id: "tenant", expected_updated_at: 3, reason: "Unpaid" }), TypeError);
  await assert.rejects(async () => tenant.resume({ space_id: "tenant", expected_updated_at: 4 }), TypeError);
  assert.equal(calls.length, 2);
});

test("a Standard tenant's read names its Network tenant and itself and answers the counts, city, owner email, usage and plan member", async (context) => {
  const store = {
    ...storeTenant(),
    owner_email: "owner@clinic.example.test",
    city: "Sarajevo",
    counts: { members: 5, users: 120 },
    usage: { month: "2026-11", agent_seconds: 0, web_searches: 0, model_input_tokens: 0, model_output_tokens: 0, transcriptions: 0, call_seconds: 0, sms: 3, viber_messages: 1, whatsapp_messages: 0, emails: 9 },
    plan_grant: { grant_id: ids.accessGrant, access_id: ids.plan, end: { type: "never" }, features: { team_seats: { type: "max", count: 10 } } },
  };
  const calls = recordFetch(context, () => store);
  const tenants = admin().space.standardTenants;
  assert.deepEqual(await tenants.get({ space_id: ids.network, standard_tenant_id: ids.tenant }), store);
  await tenants.get({ space_id: ids.network, standard_tenant_id: ids.tenant, month: "2026-11" });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `/v1/tenants/${ids.network}/standard-tenants/${ids.tenant}`, {}, null],
    ["GET", `/v1/tenants/${ids.network}/standard-tenants/${ids.tenant}`, { month: "2026-11" }, null],
  ]);
  await assert.rejects(async () => tenants.get({ space_id: ids.network, standard_tenant_id: "tenant" }), TypeError);
  await assert.rejects(async () => tenants.get({ space_id: "network", standard_tenant_id: ids.tenant }), TypeError);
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
    },
  });
  const calls = recordFetch(context, () => tenantRecord);
  const domains = admin().space.domains;
  const target = { space_id: ids.tenant, domain: "clinic.example.test" };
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

test("default audiences and access conditions travel on their own resources", async (context) => {
  const calls = recordFetch(context, () => ({ id: ids.network }));
  const { access, defaultAccessGrant } = admin();
  const space_id = ids.network;
  const id = ids.picked;
  const definition = { space_id, id: ids.plan, key: "patient", fields: [], rules: [{ type: "identity_recovery" }] };
  const conditions = [{ type: "phone" }, { type: "pin" }];
  const parties = [{ type: "identity_network" }, { type: "identity_private" }];
  const grant = { space_id, id, access_ids: [ids.plan] };
  await access.create({ ...definition, conditions });
  await access.update({ ...definition, expected_updated_at: 1, conditions: [] });
  await defaultAccessGrant.create({ ...grant, parties });
  await defaultAccessGrant.update({ ...grant, expected_updated_at: 2 });
  await defaultAccessGrant.update({ space_id, id, expected_updated_at: 3, parties: [{ type: "company" }] });
  const root = `/v1/tenants/${space_id}`;
  const { rules, fields, key } = definition;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${root}/access`, { id: ids.plan, key, fields, rules, conditions }],
    ["PUT", `${root}/access/${ids.plan}`, { expected_updated_at: 1, key, fields, rules, conditions: [] }],
    ["POST", `${root}/default-access-grants`, { id, parties, access_ids: [ids.plan] }],
    ["PATCH", `${root}/default-access-grants/${id}`, { expected_updated_at: 2, access_ids: [ids.plan] }],
    ["PATCH", `${root}/default-access-grants/${id}`, { expected_updated_at: 3, parties: [{ type: "company" }] }],
  ]);
  assert.throws(() => defaultAccessGrant.create(grant), TypeError);
  for (const invalid of [null, [], [parties[0], parties[0]], [{ type: "identities" }], [{ type: "platform_self" }, { type: "identity_network" }]]) {
    assert.throws(() => defaultAccessGrant.create({ ...grant, parties: invalid }), TypeError);
    assert.throws(() => defaultAccessGrant.update({ ...grant, expected_updated_at: 3, parties: invalid }), TypeError);
  }
  assert.throws(() => defaultAccessGrant.create({ ...grant, parties, conditions }), TypeError);
  assert.throws(() => defaultAccessGrant.update({ ...grant, expected_updated_at: 3, party: parties[0] }), TypeError);
  assert.throws(() => access.create({ ...definition, conditions: null }), TypeError);
  assert.throws(() => access.update({ ...definition, expected_updated_at: 3, conditions: null }), TypeError);
  assert.equal(calls.length, 5);
});

test("entity-owned query endpoints route to POST /v1/tenants/{space_id}/<entity>/query and /v1/identities/me/<entity>/query", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: null }));
  const instance = admin();
  const net = createArky({ apiUrl, ...fixedIdFactories });
  assert.equal("network" in instance, false);
  assert.equal("register" in instance.identities, false);
  assert.equal("queryBookingItems" in instance.commerce.order, false);
  await instance.me.findMemberships({ index: "my-memberships", limit: 20 });
  await instance.me.findSpaces({ index: "my-spaces", limit: 20 });
  await instance.me.findBookings({ space_id: ids.tenant, index: "my-bookings", limit: 20 });
  await instance.space.standardTenants.find({ space_id: ids.network, index: "staff", query: "Klinika" });
  await instance.identities.find({ space_id: ids.tenant, index: "people", query: "ana" });
  await instance.identities.find({ space_id: ids.tenant, index: "patients", any_present: ["phone"] });
  await instance.commerce.order.findBookingItems({ space_id: ids.tenant, index: "lines", limit: 10 });
  await net.commerce.catalog.find({ space_id: ids.network, index: "storefront", query: "Sarajevo" });
  await net.commerce.bookingService.find({ space_id: ids.network, index: "storefront-services", query: "Pregled" });
  await net.commerce.bookingResource.find({ space_id: ids.network, index: "storefront-resources", query: "Dr" });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", "/v1/identities/me/memberships/query", { index: "my-memberships", limit: 20 }],
    ["POST", "/v1/identities/me/spaces/query", { index: "my-spaces", limit: 20 }],
    ["POST", "/v1/identities/me/bookings/query", { space_id: ids.tenant, index: "my-bookings", limit: 20 }],
    ["POST", `/v1/tenants/${ids.network}/standard-tenants/query`, { index: "staff", query: "Klinika" }],
    ["POST", `/v1/tenants/${ids.tenant}/identities/query`, { index: "people", query: "ana" }],
    ["POST", `/v1/tenants/${ids.tenant}/identities/query`, { index: "patients", any_present: ["phone"] }],
    ["POST", `/v1/tenants/${ids.tenant}/orders/booking-items/query`, { index: "lines", limit: 10 }],
    ["POST", `/v1/tenants/${ids.network}/catalog-items/query`, { index: "storefront", query: "Sarajevo" }],
    ["POST", `/v1/tenants/${ids.network}/booking-services/query`, { index: "storefront-services", query: "Pregled" }],
    ["POST", `/v1/tenants/${ids.network}/booking-resources/query`, { index: "storefront-resources", query: "Dr" }],
  ]);
});
