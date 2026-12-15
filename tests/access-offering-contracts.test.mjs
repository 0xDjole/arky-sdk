import assert from "node:assert/strict";
import test from "node:test";
import { createAdmin } from "../dist/admin.js";
import { createClient } from "../dist/client.js";
import { fixedIdFactories, recordFetch } from "./helpers/arky-fixtures.mjs";

const baseUrl = "https://api.access-offerings.test";
const tenantId = "8ccad9a6-502e-440b-8373-b0fbaf36154c";
const salesChannelId = "4d2e8f10-6b37-4a95-9c12-7e3a5b0d8f14";
const marketId = "9c1d5e83-4a27-4f60-b8e2-6d3a0f7c1b94";
const offeringId = "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d";
const grantId = "2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e";
const identityId = "3c4d5e6f-7a8b-4c9d-0e1f-2a3b4c5d6e7f";
const companyId = "4d5e6f7a-8b9c-4d0e-1f2a-3b4c5d6e7f80";
const locationId = "5e6f7a8b-9c0d-4e1f-2a3b-4c5d6e7f8091";
const accessId = "6f7a8b9c-0d1e-4f2a-8b4c-5d6e7f8091a2";

test("admin and client accessOffering endpoints use exact routes and query scopes", async (context) => {
  const accessOffering = {
    id: offeringId,
    tenant_id: tenantId,
    key: "memberships",
    fields: [],
    ownership: "exclusive",
    conditions: [],
    status: { type: "active" },
    created_at: 1,
    updated_at: 2,
  };
  const clientAccessOffering = {
    id: offeringId,
    tenant_id: tenantId,
    key: "memberships",
    fields: [],
    ownership: "exclusive",
    status: { type: "active" },
    plans: [],
    updated_at: 2,
  };
  const calls = recordFetch(context, (call) => {
    if (call.method === "DELETE") return { deleted: true };
    if (call.path === `/v1/tenants/${tenantId}/access-offerings`) return { items: [accessOffering], cursor: null };
    if (call.path.startsWith(`/v1/tenants/${tenantId}/access-offerings`)) return accessOffering;
    if (call.path === `/v1/client/tenants/${tenantId}/access-offerings`) return { items: [clientAccessOffering], cursor: null };
    return clientAccessOffering;
  });

  const admin = createAdmin({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const client = createClient({ apiUrl: baseUrl, ...fixedIdFactories });

  await admin.tenant.accessOffering.find({ tenant_id: tenantId, limit: 10 });
  await admin.tenant.accessOffering.get({ tenant_id: tenantId, id: offeringId });
  await admin.tenant.accessOffering.getByKey({ tenant_id: tenantId, key: "memberships" });
  await admin.tenant.accessOffering.create({
    tenant_id: tenantId,
    id: offeringId,
    key: "memberships",
    fields: [],
    ownership: "exclusive",
    conditions: [],
    status: { type: "active" },
  });
  await admin.tenant.accessOffering.update({
    tenant_id: tenantId,
    id: offeringId,
    expected_updated_at: 2,
    key: "memberships",
    fields: [],
    ownership: "exclusive",
    conditions: [],
    status: { type: "active" },
  });
  await admin.tenant.accessOffering.delete({ tenant_id: tenantId, id: offeringId, expected_updated_at: 2 });

  await client.commerce.accessOffering.find({
    tenant_id: tenantId,
    sales_channel_id: salesChannelId,
    market_id: marketId,
    language: "en",
  });
  await client.commerce.accessOffering.get({
    tenant_id: tenantId,
    sales_channel_id: salesChannelId,
    id: offeringId,
  });
  await client.commerce.accessOffering.getByKey({
    tenant_id: tenantId,
    sales_channel_id: salesChannelId,
    key: "memberships",
  });

  assert.equal(calls[0].method, "GET");
  assert.equal(calls[0].url.pathname, `/v1/tenants/${tenantId}/access-offerings`);
  assert.deepEqual(Object.fromEntries(calls[0].url.searchParams), { limit: "10" });
  assert.equal(calls[1].url.pathname, `/v1/tenants/${tenantId}/access-offerings/${offeringId}`);
  assert.equal(calls[2].url.pathname, `/v1/tenants/${tenantId}/access-offerings/by-key/memberships`);
  assert.equal(calls[3].method, "POST");
  assert.deepEqual(calls[3].body, { id: offeringId, key: "memberships", fields: [], ownership: "exclusive", conditions: [], status: { type: "active" } });
  assert.equal(calls[4].method, "PUT");
  assert.deepEqual(calls[4].body, { expected_updated_at: 2, key: "memberships", fields: [], ownership: "exclusive", conditions: [], status: { type: "active" } });
  assert.equal(calls[4].url.pathname, `/v1/tenants/${tenantId}/access-offerings/${offeringId}`);
  assert.equal(calls[5].method, "DELETE");
  assert.equal(calls[5].url.searchParams.get("expected_updated_at"), "2");
  assert.equal(calls[6].url.pathname, `/v1/client/tenants/${tenantId}/access-offerings`);
  assert.deepEqual(Object.fromEntries(calls[6].url.searchParams), {
    sales_channel_id: salesChannelId,
    market_id: marketId,
    language: "en",
  });
  assert.equal(calls[7].url.pathname, `/v1/client/tenants/${tenantId}/access-offerings/${offeringId}`);
  assert.equal(calls[7].url.searchParams.get("sales_channel_id"), salesChannelId);
  assert.equal(calls[8].url.pathname, `/v1/client/tenants/${tenantId}/access-offerings/by-key/memberships`);
  assert.equal(calls[8].url.searchParams.get("sales_channel_id"), salesChannelId);
});

test("admin accessGrant endpoints manage identity-direct and company-direct grants cleanly", async (context) => {
  const accessGrant = {
    id: grantId,
    tenant_id: tenantId,
    identity_id: identityId,
    by_identity_id: identityId,
    effective_at: 1,
    timezone: "UTC",
    access_id: accessId,
    valid_until: { type: "never" },
    created_at: 1,
    updated_at: 2,
  };
  const calls = recordFetch(context, (call) => {
    if (call.method === "DELETE") return { deleted: true };
    if (call.path.endsWith("/identity-direct") || call.path.endsWith("/company-direct")) {
      if (call.method === "GET") return { items: [accessGrant], cursor: null };
    }
    return accessGrant;
  });

  const admin = createAdmin({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  await admin.tenant.accessGrant.findIdentityDirect({ tenant_id: tenantId, identity_id: identityId });
  await admin.tenant.accessGrant.getIdentityDirect({ tenant_id: tenantId, id: grantId });
  await admin.tenant.accessGrant.createIdentityDirect({
    tenant_id: tenantId,
    id: grantId,
    identity_id: identityId,
    access_id: accessId,
    valid_until: { type: "never" },
  });
  await admin.tenant.accessGrant.updateIdentityDirect({
    tenant_id: tenantId,
    id: grantId,
    expected_updated_at: 2,
    access_id: accessId,
    valid_until: { type: "never" },
  });
  const deletedIdentity = await admin.tenant.accessGrant.deleteIdentityDirect({
    tenant_id: tenantId,
    id: grantId,
    expected_updated_at: 2,
  });
  await admin.tenant.accessGrant.findCompanyDirect({ tenant_id: tenantId, company_id: companyId });
  await admin.tenant.accessGrant.getCompanyDirect({ tenant_id: tenantId, id: grantId });
  await admin.tenant.accessGrant.createCompanyDirect({
    tenant_id: tenantId,
    id: grantId,
    company_id: companyId,
    locations: { type: "ids", company_location_ids: [locationId] },
    access_id: accessId,
    valid_until: { type: "never" },
  });
  await admin.tenant.accessGrant.updateCompanyDirect({
    tenant_id: tenantId,
    id: grantId,
    expected_updated_at: 2,
    locations: { type: "all" },
    access_id: accessId,
    valid_until: { type: "never" },
  });
  const deletedCompany = await admin.tenant.accessGrant.deleteCompanyDirect({
    tenant_id: tenantId,
    id: grantId,
    expected_updated_at: 2,
  });

  for (const call of [calls[2], calls[3], calls[7], calls[8]]) {
    assert.equal(call.body.access_id, accessId);
    assert.deepEqual(call.body.valid_until, { type: "never" });
    assert.equal("access_ids" in call.body, false);
  }
  assert.deepEqual(deletedIdentity, { deleted: true });
  assert.deepEqual(deletedCompany, { deleted: true });
  assert.equal(calls[0].url.pathname, `/v1/tenants/${tenantId}/access-grants/identity-direct`);
  assert.deepEqual(Object.fromEntries(calls[0].url.searchParams), { identity_id: identityId });
  assert.equal(calls[1].url.pathname, `/v1/tenants/${tenantId}/access-grants/identity-direct/${grantId}`);
  assert.equal(calls[2].method, "POST");
  assert.equal(calls[2].url.pathname, `/v1/tenants/${tenantId}/access-grants/identity-direct`);
  assert.equal(calls[3].method, "PUT");
  assert.equal(calls[3].url.pathname, `/v1/tenants/${tenantId}/access-grants/identity-direct/${grantId}`);
  assert.equal(calls[4].method, "DELETE");
  assert.equal(calls[4].url.pathname, `/v1/tenants/${tenantId}/access-grants/identity-direct/${grantId}`);
  assert.equal(calls[4].url.searchParams.get("expected_updated_at"), "2");
  assert.equal(calls[5].url.pathname, `/v1/tenants/${tenantId}/access-grants/company-direct`);
  assert.deepEqual(Object.fromEntries(calls[5].url.searchParams), { company_id: companyId });
  assert.equal(calls[6].url.pathname, `/v1/tenants/${tenantId}/access-grants/company-direct/${grantId}`);
  assert.equal(calls[7].method, "POST");
  assert.equal(calls[7].url.pathname, `/v1/tenants/${tenantId}/access-grants/company-direct`);
  assert.deepEqual(calls[7].body.locations, { type: "ids", company_location_ids: [locationId] });
  assert.equal(calls[8].method, "PUT");
  assert.equal(calls[8].url.pathname, `/v1/tenants/${tenantId}/access-grants/company-direct/${grantId}`);
  assert.equal(calls[9].method, "DELETE");
  assert.equal(calls[9].url.pathname, `/v1/tenants/${tenantId}/access-grants/company-direct/${grantId}`);
  assert.equal(calls[9].url.searchParams.get("expected_updated_at"), "2");
});

test("access plans keep the offering in the route and issued access fixed on update", async (context) => {
  const scope = { tenant_id: tenantId, offering_id: offeringId };
  const plan = {
    id: grantId, access_id: accessId, fields: [], position: 1, status: { type: "active" },
    type: { type: "one_time", stay: { type: "any_time" } }, switches: [],
    archive_plan: { id: companyId, expected_updated_at: 90 },
  };
  const updated = {
    expected_updated_at: 100, fields: [], position: 2, status: { type: "archived" },
    switches: [{ to_plan_id: companyId, actor: "buyer", timing: "on_confirmation", billing: { type: "one_time", unused: "forfeit" }, commitment: "keep", usage: "continue_compatible" }],
  };
  const path = `/v1/tenants/${tenantId}/access-offerings/${offeringId}/plans`;
  const calls = recordFetch(context, (call) =>
    call.method === "GET" && call.path === path ? { items: [], cursor: null } : { ...plan, ...scope },
  );
  const admin = createAdmin({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  await admin.tenant.accessOffering.createPlan({ ...scope, ...plan });
  await admin.tenant.accessOffering.getPlan({ ...scope, id: plan.id });
  await admin.tenant.accessOffering.updatePlan({ ...scope, id: plan.id, ...updated });
  await admin.tenant.accessOffering.findPlans({ ...scope, status: "archived", limit: 10, cursor: "page-2" });
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [
    ["POST", path], ["GET", path + "/" + plan.id], ["PUT", path + "/" + plan.id], ["GET", path],
  ]);
  assert.deepEqual(calls[0].body, plan);
  assert.deepEqual(calls[2].body, updated);
  assert.deepEqual(calls[3].query, { status: "archived", limit: "10", cursor: "page-2" });
});

test("a customer change previews one page and controls the same source plan by version", async (context) => {
  const scope = { tenant_id: tenantId, offering_id: offeringId, id: grantId };
  const root = "/v1/tenants/" + tenantId + "/access-offerings/" + offeringId + "/plans/" + grantId + "/migration/";
  const progress = { examined: 5, applied: 1, scheduled: 2, proposed: 1, skipped: 1, skip_reasons: [{ reason: "conflict", count: 1 }] };
  const calls = recordFetch(context, (call) => call.path === root + "preview"
    ? { progress, cursor: "remaining" }
    : { ...scope, migration: { type: "running", run: { progress } } });
  const { accessOffering } = createAdmin({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" }).tenant;
  const terms = {
    expected_updated_at: 100,
    segments: [{
      market_id: companyId, tier: "retail", source_price_id: accessId, accepted_unit_price: 1500,
      change: {
        type: "reprice", timing: "next_renewal",
        price: { price_id: accessId, price_updated_at: 105, unit_amount: 1200, fee_tax: { type: "none" } },
      },
    }],
  };
  const page = await accessOffering.previewMigration({ ...scope, ...terms, cursor: "after" });
  assert.deepEqual(page, { progress, cursor: "remaining" });
  const running = await accessOffering.startMigration({ ...scope, ...terms });
  assert.deepEqual(running.migration.run.progress, progress);
  await accessOffering.pauseMigration({ ...scope, expected_updated_at: 101 });
  await accessOffering.resumeMigration({ ...scope, expected_updated_at: 102 });
  await accessOffering.stopMigration({ ...scope, expected_updated_at: 103 });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", root + "preview", { ...terms, cursor: "after" }],
    ["POST", root + "start", terms],
    ["POST", root + "pause", { expected_updated_at: 101 }],
    ["POST", root + "resume", { expected_updated_at: 102 }],
    ["POST", root + "stop", { expected_updated_at: 103 }],
  ]);
});
