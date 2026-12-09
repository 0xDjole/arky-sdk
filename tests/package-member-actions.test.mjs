import assert from "node:assert/strict";
import test from "node:test";
import { createAdmin } from "../dist/admin.js";
import { createClient } from "../dist/client.js";
import { apiUrl, errorResponse, fixedIdFactories, ids, storefrontIdentity, recordFetch, visitorStorage, visitorToken } from "./helpers/arky-fixtures.mjs";

const clientBase = `/v1/client/tenants/${storefrontIdentity.tenantId}`;

const tenant = "56c82765-4f5a-47e9-bd6d-dba7c6354919";
const otherTenant = "e5f1a9c3-7b24-4d68-a0e2-9c4b7d1f3e85";
const memberId = "0d4b8c62-3a75-4f0e-9a52-3e2bb2a3d5f1";
const methodId = "4c2e7b19-6f3a-4d8e-b1c5-9a0d2e7f3b64";
const memberPackageId = "7e3a9c51-2b84-4d6f-a0c7-5e1d3b9f2a68";
const termsId = "5b1e9d37-2c84-4a06-b3f9-7d2e0c4a8f61";
const packageId = "e4c8a2f6-1b73-4d95-a0e7-5f2c9b6d3a18";
const version = 1_700_000_000_000;
const choices = [{ package_item_id: "dc78a8a7-27c3-47c2-8063-2f62c7f7a661", variant_id: ids.variant }];

function members() {
  return createAdmin({ apiUrl: "https://api.example.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" }).commerce.packageMember;
}

function change(member = { id: memberId }) {
  return { package_member: member, created: null, withdrawn: null };
}

test("cancelling, pausing, resuming and revoking each send one action with the member version and no hidden identity", async (context) => {
  const result = { id: memberId, status: { type: "active" } };
  const calls = recordFetch(context, () => result);
  const api = members();
  const actions = [
    ["cancel", "cancel", { notify_user: false }],
    ["pause", "pause", { reason: "User is travelling", resumes: { type: "at", at: 1_800_000_000_000 } }],
    ["resume", "resume", {}],
    ["revoke", "revoke", { reason: "Contract ended early" }],
  ];
  for (const [call, verb, fields] of actions) {
    const params = { tenant_id: tenant, id: memberId, expected_updated_at: version, ...fields };
    const before = structuredClone(params);
    assert.deepEqual(await api[call](params), result);
    assert.deepEqual(await api[call](params), result);
    assert.deepEqual(params, before);
    assert.deepEqual(calls.at(-1).body, calls.at(-2).body);
    assert.deepEqual(calls.at(-1).body, { expected_updated_at: version, ...fields });
    assert.equal(calls.at(-1).path, `/v1/tenants/${tenant}/package-members/${memberId}/${verb}`);
  }
  await assert.rejects(async () => api.pause({ id: memberId, expected_updated_at: 1, reason: "Travel" }), TypeError);
  assert.equal(calls.length, 8);
  assert.ok(calls.every((call) => call.method === "POST" && call.url.search === "" && !("tenant_id" in call.body) && !("id" in call.body)));
  for (const removed of ["control", "calendarOptions", "changeCalendar", "changePaymentMethod", "changePlan", "reviewCalendarChange", "reviewPaymentMethodChange", "reviewPlanChange"]) {
    assert.equal(removed in api, false, removed);
  }
});

test("a skipped purchase, a payment method, a scheduled end, a switch and a withdrawal go to the named tenant with the same body", async (context) => {
  const calls = recordFetch(context, (call) => /\/(review-switch|switch|withdraw-terms)$/.test(call.path) ? change() : { id: memberId });
  const api = members();
  const switchTo = { expected_updated_at: version, to_package_id: memberPackageId, choices, price: { package_id: packageId, package_item_id: ids.packageItem, price_id: ids.price }, deliveries: [], reason: "Upgrade" };
  const before = structuredClone(switchTo);
  await api.skipNext({ tenant_id: tenant, id: memberId, expected_updated_at: version, occurrence_index: 4 });
  await api.selectPaymentMethod({ tenant_id: otherTenant, id: memberId, expected_updated_at: version, payment_method_id: methodId });
  await api.scheduleEnd({ tenant_id: tenant, id: memberId, expected_updated_at: version, end_at: 1_800_000_000_000, notify_user: true });
  assert.deepEqual(await api.reviewSwitch({ tenant_id: tenant, id: memberId, ...switchTo }), change());
  await api.switch({ tenant_id: tenant, id: memberId, ...switchTo });
  await api.withdrawTerms({ tenant_id: tenant, id: memberId, expected_updated_at: version, terms_id: termsId, reason: "Entered by mistake" });
  assert.deepEqual(switchTo, before);
  const base = `/v1/tenants/${tenant}/package-members/${memberId}`;
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body]), [
    ["POST", `${base}/skip-next`, { expected_updated_at: version, occurrence_index: 4 }],
    ["POST", `/v1/tenants/${otherTenant}/package-members/${memberId}/select-payment-method`, { expected_updated_at: version, payment_method_id: methodId }],
    ["POST", `${base}/schedule-end`, { expected_updated_at: version, end_at: 1_800_000_000_000, notify_user: true }],
    ["POST", `${base}/review-switch`, switchTo],
    ["POST", `${base}/switch`, switchTo],
    ["POST", `${base}/withdraw-terms`, { expected_updated_at: version, terms_id: termsId, reason: "Entered by mistake" }],
  ]);
  assert.equal("language" in calls[2].body, false);
  assert.equal("rentals" in calls[4].body, false);
  await assert.rejects(async () => api.selectPaymentMethod({ id: memberId, expected_updated_at: version, payment_method_id: methodId }), TypeError);
  assert.equal(calls.length, 6);
  assert.ok(calls.every((call) => call.url.search === "" && !("tenant_id" in call.body)));
});

test("a switch whose price source can't sell the new package is refused as TARGET_NOT_PRICED and never retried from another package", async (context) => {
  const calls = recordFetch(context, () => errorResponse(409, "PACKAGE_MEMBER.TARGET_NOT_PRICED", "This package doesn't sell the new package to this buyer"));
  const api = members();
  const switchTo = { tenant_id: tenant, id: memberId, expected_updated_at: version, to_package_id: memberPackageId, choices, price: { package_id: packageId, package_item_id: ids.packageItem, price_id: ids.price }, deliveries: [], reason: "Upgrade" };
  for (const call of ["reviewSwitch", "switch"]) {
    await assert.rejects(api[call](switchTo), (error) => {
      assert.equal(error.code, "PACKAGE_MEMBER.TARGET_NOT_PRICED");
      assert.equal(error.statusCode, 409);
      return true;
    });
  }
  const base = `/v1/tenants/${tenant}/package-members/${memberId}`;
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body]), [
    ["POST", `${base}/review-switch`, { expected_updated_at: version, to_package_id: memberPackageId, choices, price: { package_id: packageId, package_item_id: ids.packageItem, price_id: ids.price }, deliveries: [], reason: "Upgrade" }],
    ["POST", `${base}/switch`, { expected_updated_at: version, to_package_id: memberPackageId, choices, price: { package_id: packageId, package_item_id: ids.packageItem, price_id: ids.price }, deliveries: [], reason: "Upgrade" }],
  ]);
});

test("a member whose first Order has no place of sale reads blocked with place_of_sale_required, and resuming it ends with PLACE_OF_SALE_REQUIRED", async (context) => {
  const blocked = { id: memberId, status: { type: "blocked", cause: { type: "place_of_sale_required" }, blocked_at: 5 } };
  const answers = [
    blocked,
    { ...blocked, status: { ...blocked.status } },
    errorResponse(409, "PACKAGE_MEMBER.PLACE_OF_SALE_REQUIRED", "The member's first Order has no place of sale, which this tenant's fiscal location requires; sell the package again at a place"),
  ];
  const calls = recordFetch(context, () => answers.shift());
  const api = members();
  assert.deepEqual((await api.get({ tenant_id: tenant, id: memberId })).status, { type: "blocked", cause: { type: "place_of_sale_required" }, blocked_at: 5 });
  const client = createClient({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() }).commerce.packageMember;
  assert.deepEqual((await client.get({ tenant_id: storefrontIdentity.tenantId, id: memberId })).status.cause, { type: "place_of_sale_required" });
  await assert.rejects(api.resume({ tenant_id: tenant, id: memberId, expected_updated_at: version }), (error) => error.statusCode === 409 && error.code === "PACKAGE_MEMBER.PLACE_OF_SALE_REQUIRED");
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body]), [
    ["GET", `/v1/tenants/${tenant}/package-members/${memberId}`, null],
    ["GET", `${clientBase}/package-members/${memberId}`, null],
    ["POST", `/v1/tenants/${tenant}/package-members/${memberId}/resume`, { expected_updated_at: version }],
  ]);
});

test("a renewing switch names a delivery for the new package's shipping profile, and a switch without it is refused as DELIVERY_REQUIRED", async (context) => {
  const address = { name: "User", company: null, street1: "2 New Street", street2: null, city: "Sarajevo", state: null, postal_code: "71000", country: "BA", phone: null, email: null };
  const delivery = {
    id: "8a3f6c21-4d97-4b05-9e18-2c7b5d0a3f64",
    package_item_ids: [choices[0].package_item_id],
    destination: { type: "delivery", address },
    shipping_method_id: methodId,
    shipping_profile_id: "fb14f4a3-a278-43f5-8497-f0d9a8ee2548",
    base_fee: 600,
  };
  let refuse = true;
  const calls = recordFetch(context, () => refuse
    ? errorResponse(409, "PACKAGE_MEMBER.DELIVERY_REQUIRED", "The new package ships or lends goods of a shipping profile the member's terms don't deliver; name a delivery for them")
    : change());
  const api = members();
  const switchTo = { tenant_id: tenant, id: memberId, expected_updated_at: version, to_package_id: memberPackageId, choices, price: { package_id: packageId, package_item_id: ids.packageItem, price_id: ids.price }, deliveries: [], reason: "Add the print edition" };
  await assert.rejects(api.reviewSwitch(switchTo), (error) => {
    assert.equal(error.code, "PACKAGE_MEMBER.DELIVERY_REQUIRED");
    assert.equal(error.statusCode, 409);
    return true;
  });
  refuse = false;
  const named = { ...switchTo, deliveries: [delivery] };
  const before = structuredClone(named);
  assert.deepEqual(await api.reviewSwitch(named), change());
  assert.deepEqual(await api.switch(named), change());
  assert.deepEqual(named, before);
  const base = `/v1/tenants/${tenant}/package-members/${memberId}`;
  const { tenant_id: _tenant, id: _id, ...body } = named;
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body]), [
    ["POST", `${base}/review-switch`, { ...body, deliveries: [] }],
    ["POST", `${base}/review-switch`, body],
    ["POST", `${base}/switch`, body],
  ]);
});

test("the calendar reads the member's next occurrence and the one after a skip", async (context) => {
  const calendar = {
    package_member: { id: memberId },
    next: { type: "period", occurrence_index: 4, period: { from: 1, to: 2 } },
    after_skip: { type: "period", occurrence_index: 5, period: { from: 2, to: 3 } },
  };
  const calls = recordFetch(context, () => calendar);
  const api = members();
  assert.deepEqual(await api.getCalendar({ tenant_id: tenant, id: memberId }), calendar);
  const base = `/v1/tenants/${tenant}/package-members/${memberId}`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `${base}/calendar`, {}, null],
  ]);
});

test("staff read which member changes they may make, so the Admin shows only the controls the change routes allow", async (context) => {
  const changes = { package_member_id: memberId, change: { type: "forbidden" }, select_payment_method: { type: "change_scheduled" } };
  const calls = recordFetch(context, () => changes);
  const read = await members().getChanges({ tenant_id: tenant, id: memberId });
  assert.deepEqual(read, changes);
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `/v1/tenants/${tenant}/package-members/${memberId}/changes`, {}, null],
  ]);
  await assert.rejects(async () => members().getChanges({ id: memberId }), TypeError);
  assert.equal(calls.length, 1);
});

test("a buyer acts on and reads their own member through client routes including scheduleEnd and gets their own view back", async (context) => {
  const self = { id: memberId, status: { type: "paused", cause: { type: "requested", resumes: { type: "never" } }, paused_at: 5 } };
  const detail = {
    member_terms: { id: termsId },
    terms: {},
    package: { id: memberPackageId, key: "gold-2025", blocks: [{ id: ids.line, key: "name", type: "text", value: "Gold" }] },
  };
  const calls = recordFetch(context, (call) => {
    if (/\/(review-switch|switch|withdraw-terms)$/.test(call.path)) return change(self);
    if (call.path.endsWith("/calendar")) return { package_member: self, next: null, after_skip: null };
    if (call.method === "GET" && (call.path.endsWith("/orders") || call.path === `${clientBase}/package-members`)) return { items: [], cursor: null };
    if (call.path.includes("/terms/")) return detail;
    return self;
  });
  const tenant_id = storefrontIdentity.tenantId;
  const api = createClient({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() }).commerce.packageMember;
  const switchTo = { tenant_id, id: memberId, expected_updated_at: version, to_package_id: memberPackageId, choices, price: { package_id: packageId, package_item_id: ids.packageItem, price_id: ids.price }, deliveries: [], reason: "Upgrade" };
  assert.deepEqual(await api.pause({ tenant_id, id: memberId, expected_updated_at: 5, reason: "Travel", resumes: { type: "never" } }), self);
  await api.resume({ tenant_id, id: memberId, expected_updated_at: 6 });
  await api.cancel({ tenant_id, id: memberId, expected_updated_at: 7 });
  await api.scheduleEnd({ tenant_id, id: memberId, expected_updated_at: 7, end_at: 1_800_000_000_000, notify_user: false });
  await api.skipNext({ tenant_id, id: memberId, expected_updated_at: 8, occurrence_index: 3 });
  await api.selectPaymentMethod({ tenant_id, id: memberId, expected_updated_at: 9, payment_method_id: methodId });
  assert.deepEqual(await api.reviewSwitch(switchTo), change(self));
  await api.switch(switchTo);
  await api.withdrawTerms({ tenant_id, id: memberId, expected_updated_at: 10, terms_id: termsId, reason: "Changed my mind" });
  await api.getCalendar({ tenant_id, id: memberId });
  await api.get({ tenant_id, id: memberId });
  assert.deepEqual(await api.getTerms({ tenant_id, package_member_id: memberId, terms_id: termsId }), detail);
  await api.findOrders({ tenant_id, id: memberId, limit: 5, cursor: "next" });
  await api.find({ tenant_id, company_location_id: ids.companyLocation, status: "active", limit: 5 });
  const base = `${clientBase}/package-members/${memberId}`;
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.query, call.body]), [
    ["POST", `${base}/pause`, {}, { expected_updated_at: 5, reason: "Travel", resumes: { type: "never" } }],
    ["POST", `${base}/resume`, {}, { expected_updated_at: 6 }],
    ["POST", `${base}/cancel`, {}, { expected_updated_at: 7 }],
    ["POST", `${base}/schedule-end`, {}, { expected_updated_at: 7, end_at: 1_800_000_000_000, notify_user: false }],
    ["POST", `${base}/skip-next`, {}, { expected_updated_at: 8, occurrence_index: 3 }],
    ["POST", `${base}/select-payment-method`, {}, { expected_updated_at: 9, payment_method_id: methodId }],
    ["POST", `${base}/review-switch`, {}, { expected_updated_at: version, to_package_id: memberPackageId, choices, price: { package_id: packageId, package_item_id: ids.packageItem, price_id: ids.price }, deliveries: [], reason: "Upgrade" }],
    ["POST", `${base}/switch`, {}, { expected_updated_at: version, to_package_id: memberPackageId, choices, price: { package_id: packageId, package_item_id: ids.packageItem, price_id: ids.price }, deliveries: [], reason: "Upgrade" }],
    ["POST", `${base}/withdraw-terms`, {}, { expected_updated_at: 10, terms_id: termsId, reason: "Changed my mind" }],
    ["GET", `${base}/calendar`, {}, null],
    ["GET", base, {}, null],
    ["GET", `${base}/terms/${termsId}`, {}, null],
    ["GET", `${base}/orders`, { limit: "5", cursor: "next" }, null],
    ["GET", `${clientBase}/package-members`, { company_location_id: ids.companyLocation, status: "active", limit: "5" }, null],
  ]);
  for (const call of calls) {
    assert.equal(call.headers.get("authorization"), `Bearer ${visitorToken}`);
    assert.equal(call.headers.has("x-arky-sales-channel"), false);
    assert.equal(call.body !== null && "tenant_id" in call.body, false);
    assert.equal("sales_channel_id" in call.query, false);
  }
});

test("staff read package members by ids or by renewal type, their current terms by ids, a member's Orders oldest first, and packages by ids", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: null }));
  const admin = createAdmin({ apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" }).commerce;
  await admin.packageMember.find({ tenant_id: ids.tenant, ids: [ids.packageMember] });
  await admin.packageMember.find({ tenant_id: ids.tenant, renewal_type: "every", limit: 20 });
  await admin.packageMember.findCurrent({ tenant_id: ids.tenant, ids: [ids.packageMember] });
  await admin.packageMember.findOrders({ tenant_id: ids.tenant, id: ids.packageMember, sort_direction: "asc", limit: 1 });
  await admin.package.findByIds({ tenant_id: ids.tenant, ids: [ids.package, ids.otherPackage] });
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.query]), [
    ["GET", `/v1/tenants/${ids.tenant}/package-members`, { ids: JSON.stringify([ids.packageMember]) }],
    ["GET", `/v1/tenants/${ids.tenant}/package-members`, { renewal_type: "every", limit: "20" }],
    ["GET", `/v1/tenants/${ids.tenant}/package-members/current`, { ids: JSON.stringify([ids.packageMember]) }],
    ["GET", `/v1/tenants/${ids.tenant}/package-members/${ids.packageMember}/orders`, { sort_direction: "asc", limit: "1" }],
    ["GET", `/v1/tenants/${ids.tenant}/packages/by-ids`, { ids: JSON.stringify([ids.package, ids.otherPackage]) }],
  ]);
});
