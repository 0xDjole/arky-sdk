import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";
import { fixedIdFactories, ids, recordFetch } from "./helpers/arky-fixtures.mjs";

const baseUrl = "https://api.access-offerings.test";
const spaceId = "8ccad9a6-502e-440b-8373-b0fbaf36154c";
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
    space_id: spaceId,
    key: "memberships",
    ownership: "exclusive",
    conditions: [],
    status: { type: "active" },
    created_at: 1,
    updated_at: 2,
  };
  const clientAccessOffering = {
    id: offeringId,
    space_id: spaceId,
    key: "memberships",
    ownership: "exclusive",
    status: { type: "active" },
    plans: [],
    updated_at: 2,
  };
  const calls = recordFetch(context, (call) => {
    if (call.method === "DELETE") return { deleted: true };
    if (call.path === `/v1/spaces/${spaceId}/access-offerings/query`) return { items: [accessOffering], cursor: null };
    if (call.path.startsWith(`/v1/spaces/${spaceId}/access-offerings/catalog`)) {
      return call.path.endsWith("/catalog") ? { items: [clientAccessOffering], cursor: null } : clientAccessOffering;
    }
    if (call.path.startsWith(`/v1/spaces/${spaceId}/access-offerings`)) return accessOffering;
    return clientAccessOffering;
  });

  const arky = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA", ...fixedIdFactories });

  await arky.commerce.accessOffering.find({ space_id: spaceId, index: "access-offerings", limit: 10 });
  await arky.commerce.accessOffering.get({ space_id: spaceId, id: offeringId });
  await arky.commerce.accessOffering.getByKey({ space_id: spaceId, key: "memberships" });
  await arky.commerce.accessOffering.create({
    space_id: spaceId,
    id: offeringId,
    key: "memberships",
    ownership: "exclusive",
    conditions: [],
    status: { type: "active" },
  });
  await arky.commerce.accessOffering.update({
    space_id: spaceId,
    id: offeringId,
    expected_updated_at: 2,
    key: "memberships",
    ownership: "exclusive",
    conditions: [],
    status: { type: "active" },
  });
  await arky.commerce.accessOffering.delete({ space_id: spaceId, id: offeringId, expected_updated_at: 2 });

  await arky.commerce.accessOffering.catalog.find({
    space_id: spaceId,
    sales_channel_id: salesChannelId,
    market_id: marketId,
  });
  await arky.commerce.accessOffering.catalog.get({
    space_id: spaceId,
    sales_channel_id: salesChannelId,
    id: offeringId,
  });
  await arky.commerce.accessOffering.catalog.getByKey({
    space_id: spaceId,
    sales_channel_id: salesChannelId,
    key: "memberships",
  });

  assert.equal(calls[0].method, "POST");
  assert.equal(calls[0].url.pathname, `/v1/spaces/${spaceId}/access-offerings/query`);
  assert.deepEqual(calls[0].body, { index: "access-offerings", limit: 10 });
  assert.equal(calls[1].url.pathname, `/v1/spaces/${spaceId}/access-offerings/${offeringId}`);
  assert.equal(calls[2].url.pathname, `/v1/spaces/${spaceId}/access-offerings/by-key/memberships`);
  assert.equal(calls[3].method, "POST");
  assert.deepEqual(calls[3].body, { id: offeringId, key: "memberships", ownership: "exclusive", conditions: [], status: { type: "active" } });
  assert.equal(calls[4].method, "PUT");
  assert.deepEqual(calls[4].body, { expected_updated_at: 2, key: "memberships", ownership: "exclusive", conditions: [], status: { type: "active" } });
  assert.equal(calls[4].url.pathname, `/v1/spaces/${spaceId}/access-offerings/${offeringId}`);
  assert.equal(calls[5].method, "DELETE");
  assert.equal(calls[5].url.searchParams.get("expected_updated_at"), "2");
  assert.equal(calls[6].url.pathname, `/v1/spaces/${spaceId}/access-offerings/catalog`);
  assert.deepEqual(Object.fromEntries(calls[6].url.searchParams), {
    sales_channel_id: salesChannelId,
    market_id: marketId,
  });
  assert.equal(calls[7].url.pathname, `/v1/spaces/${spaceId}/access-offerings/catalog/${offeringId}`);
  assert.equal(calls[7].url.searchParams.get("sales_channel_id"), salesChannelId);
  assert.equal(calls[8].url.pathname, `/v1/spaces/${spaceId}/access-offerings/catalog/by-key/memberships`);
  assert.equal(calls[8].url.searchParams.get("sales_channel_id"), salesChannelId);
});

test("admin accessGrant endpoints manage identity-direct and company-direct grants cleanly", async (context) => {
  const accessGrant = {
    id: grantId,
    space_id: spaceId,
    identity_id: identityId,
    target: { type: "self_subject" },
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

  const arky = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  await arky.accessGrant.findIdentityDirect({ space_id: spaceId, identity_id: identityId });
  await arky.accessGrant.getIdentityDirect({ space_id: spaceId, id: grantId });
  await arky.accessGrant.createIdentityDirect({
    space_id: spaceId,
    id: grantId,
    identity_id: identityId,
    access_id: accessId,
    valid_until: { type: "never" },
  });
  await arky.accessGrant.updateIdentityDirect({
    space_id: spaceId,
    id: grantId,
    expected_updated_at: 2,
    access_id: accessId,
    valid_until: { type: "never" },
  });
  const deletedIdentity = await arky.accessGrant.deleteIdentityDirect({
    space_id: spaceId,
    id: grantId,
    expected_updated_at: 2,
  });
  await arky.accessGrant.findCompanyDirect({ space_id: spaceId, company_id: companyId });
  await arky.accessGrant.getCompanyDirect({ space_id: spaceId, id: grantId });
  await arky.accessGrant.createCompanyDirect({
    space_id: spaceId,
    id: grantId,
    company_id: companyId,
    locations: { type: "ids", company_location_ids: [locationId] },
    access_id: accessId,
    valid_until: { type: "never" },
  });
  await arky.accessGrant.updateCompanyDirect({
    space_id: spaceId,
    id: grantId,
    expected_updated_at: 2,
    locations: { type: "all" },
    access_id: accessId,
    valid_until: { type: "never" },
  });
  const deletedCompany = await arky.accessGrant.deleteCompanyDirect({
    space_id: spaceId,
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
  assert.equal(calls[0].url.pathname, `/v1/spaces/${spaceId}/access-grants/identity-direct`);
  assert.deepEqual(Object.fromEntries(calls[0].url.searchParams), { identity_id: identityId });
  assert.equal(calls[1].url.pathname, `/v1/spaces/${spaceId}/access-grants/identity-direct/${grantId}`);
  assert.equal(calls[2].method, "POST");
  assert.equal(calls[2].url.pathname, `/v1/spaces/${spaceId}/access-grants/identity-direct`);
  assert.equal(calls[3].method, "PUT");
  assert.equal(calls[3].url.pathname, `/v1/spaces/${spaceId}/access-grants/identity-direct/${grantId}`);
  assert.equal(calls[4].method, "DELETE");
  assert.equal(calls[4].url.pathname, `/v1/spaces/${spaceId}/access-grants/identity-direct/${grantId}`);
  assert.equal(calls[4].url.searchParams.get("expected_updated_at"), "2");
  assert.equal(calls[5].url.pathname, `/v1/spaces/${spaceId}/access-grants/company-direct`);
  assert.deepEqual(Object.fromEntries(calls[5].url.searchParams), { company_id: companyId });
  assert.equal(calls[6].url.pathname, `/v1/spaces/${spaceId}/access-grants/company-direct/${grantId}`);
  assert.equal(calls[7].method, "POST");
  assert.equal(calls[7].url.pathname, `/v1/spaces/${spaceId}/access-grants/company-direct`);
  assert.deepEqual(calls[7].body.locations, { type: "ids", company_location_ids: [locationId] });
  assert.equal(calls[8].method, "PUT");
  assert.equal(calls[8].url.pathname, `/v1/spaces/${spaceId}/access-grants/company-direct/${grantId}`);
  assert.equal(calls[9].method, "DELETE");
  assert.equal(calls[9].url.pathname, `/v1/spaces/${spaceId}/access-grants/company-direct/${grantId}`);
  assert.equal(calls[9].url.searchParams.get("expected_updated_at"), "2");
});

test("access plans keep the offering in the route and issued access fixed on update", async (context) => {
  const scope = { space_id: spaceId, access_offering_id: offeringId };
  const plan = {
    id: grantId, key: "monthly", access_id: accessId, position: 1, status: { type: "active" },
    type: { type: "one_time", stay: { type: "any_time" } }, timezone: "Europe/Sarajevo", fee_tax: { type: "none" }, switches: [],
    archive_plan: { id: companyId, expected_updated_at: 90 },
  };
  const updated = {
    expected_updated_at: 100, key: "monthly-2027", position: 2, status: { type: "archived" },
    fee_tax: { type: "taxed", tax_category_id: identityId, document_item: { type: "named", name: "Membership", unit: "month" } },
    switches: [
      { to_access_plan_id: companyId, actor: "buyer", mode: { type: "one_time_on_confirmation" }, commitment: "keep", usage: "continue_compatible" },
      { to_access_plan_id: locationId, actor: "operator", mode: { type: "restart_period_on_confirmation", unused: "forfeit" }, commitment: "start_new", usage: "fresh" },
    ],
  };
  const path = `/v1/spaces/${spaceId}/access-offerings/${offeringId}/plans`;
  const calls = recordFetch(context, (call) =>
    call.method === "GET" && call.path === path ? { items: [], cursor: null } : { ...plan, ...scope },
  );
  const arky = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  await arky.commerce.accessOffering.createPlan({ ...scope, ...plan });
  await arky.commerce.accessOffering.getPlan({ ...scope, id: plan.id });
  await arky.commerce.accessOffering.getPlanByKey({ ...scope, key: "monthly" });
  await arky.commerce.accessOffering.updatePlan({ ...scope, id: plan.id, ...updated });
  await arky.commerce.accessOffering.findPlans({ ...scope, status: "archived", limit: 10, cursor: "page-2" });
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [
    ["POST", path], ["GET", path + "/" + plan.id], ["GET", path + "/by-key/monthly"], ["PUT", path + "/" + plan.id], ["GET", path],
  ]);
  assert.deepEqual(calls[0].body, plan);
  assert.deepEqual(calls[3].body, updated);
  assert.deepEqual(calls[4].query, { status: "archived", limit: "10", cursor: "page-2" });
});

test("an unused access plan is deleted by its version, and the offering stays in the route", async (context) => {
  const calls = recordFetch(context, () => ({ deleted: true }));
  const arky = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const scope = { space_id: spaceId, access_offering_id: offeringId, id: grantId };
  assert.deepEqual(await arky.commerce.accessOffering.deletePlan({ ...scope, expected_updated_at: 100 }), { deleted: true });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["DELETE", `/v1/spaces/${spaceId}/access-offerings/${offeringId}/plans/${grantId}`, { expected_updated_at: "100" }, null],
  ]);
  await assert.rejects(async () => arky.commerce.accessOffering.deletePlan({ ...scope, id: "basic", expected_updated_at: 100 }), TypeError);
  await assert.rejects(async () => arky.commerce.accessOffering.deletePlan({ ...scope, access_offering_id: "clinic", expected_updated_at: 100 }), TypeError);
  assert.equal(calls.length, 1);
});

test("a move of customers previews one page, starts under the app's id and is controlled by the plan's version", async (context) => {
  const scope = { space_id: spaceId, access_offering_id: offeringId, id: grantId };
  const jobId = "7a8b9c0d-1e2f-4a3b-8c5d-6e7f8091a2b3";
  const plan = `/v1/spaces/${spaceId}/access-offerings/${offeringId}/plans/${grantId}`;
  const progress = { examined: 5, applied: 1, scheduled: 2, skipped: 2, skip_reasons: [{ reason: "conflict", count: 2 }] };
  const segments = [{
    market_id: companyId, price_list_id: ids.priceList, source_price_id: accessId, accepted_unit_price: 1500,
    change: {
      type: "reprice", timing: "next_renewal",
      price: { price_id: accessId, price_updated_at: 105, unit_amount: 1200, fee_tax: { type: "none" } },
    },
  }];
  const job = {
    id: jobId, space_id: spaceId,
    type: { type: "access_plan_migration", access_plan_id: grantId, by_identity_id: identityId, segments, progress, status: { type: "running", cursor: { type: "start" } } },
    created_at: 100, updated_at: 100,
  };
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith("/preview")) return { progress, cursor: "remaining" };
    return call.path.endsWith("/migrations") ? { items: [job], cursor: null } : job;
  });
  const { accessOffering } = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" }).commerce;
  assert.deepEqual(await accessOffering.previewMigration({ ...scope, expected_updated_at: 100, segments, cursor: "after" }), { progress, cursor: "remaining" });
  const running = await accessOffering.startMigration({ ...scope, job_id: jobId, expected_updated_at: 100, segments });
  assert.deepEqual(running, job);
  assert.deepEqual((await accessOffering.findMigrations({ ...scope, limit: 5, cursor: "older" })).items, [job]);
  await accessOffering.pauseMigration({ ...scope, expected_updated_at: 101 });
  await accessOffering.resumeMigration({ ...scope, expected_updated_at: 102 });
  await accessOffering.stopMigration({ ...scope, expected_updated_at: 103 });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `${plan}/migration/preview`, {}, { expected_updated_at: 100, segments, cursor: "after" }],
    ["POST", `${plan}/migration/start`, {}, { id: jobId, expected_updated_at: 100, segments }],
    ["GET", `${plan}/migrations`, { limit: "5", cursor: "older" }, null],
    ["POST", `${plan}/migration/pause`, {}, { expected_updated_at: 101 }],
    ["POST", `${plan}/migration/resume`, {}, { expected_updated_at: 102 }],
    ["POST", `${plan}/migration/stop`, {}, { expected_updated_at: 103 }],
  ]);
  await assert.rejects(async () => accessOffering.startMigration({ ...scope, job_id: "move", expected_updated_at: 100, segments }), {
    name: "TypeError", message: "The job id must be a canonical UUID v4 picked by the app",
  });
  await assert.rejects(async () => accessOffering.startMigration({ ...scope, expected_updated_at: 100, segments }), TypeError);
  assert.equal(calls.length, 6);
});

test("the jobs of a space are listed by type and retried or dismissed at the version read", async (context) => {
  const job = {
    id: grantId, space_id: spaceId,
    type: { type: "incoming_email", provider_id: accessId, from: "buyer@example.test", recipients: ["shop@example.test"], received_at: 90, attempts: 5 },
    created_at: 90, updated_at: 95,
  };
  const calls = recordFetch(context, (call) => {
    if (call.method === "POST") return { success: true };
    return call.path.endsWith("/jobs") ? { items: [job], cursor: null } : job;
  });
  const { jobs } = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  assert.deepEqual(await jobs.find({ space_id: spaceId, type: "incoming_email", limit: 20, cursor: "next" }), { items: [job], cursor: null });
  assert.deepEqual(await jobs.get({ space_id: spaceId, id: grantId }), job);
  assert.deepEqual(await jobs.retry({ space_id: spaceId, id: grantId, expected_updated_at: 95 }), { success: true });
  assert.deepEqual(await jobs.dismiss({ space_id: spaceId, id: grantId, expected_updated_at: 95 }), { success: true });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `/v1/spaces/${spaceId}/jobs`, { type: "incoming_email", limit: "20", cursor: "next" }, null],
    ["GET", `/v1/spaces/${spaceId}/jobs/${grantId}`, {}, null],
    ["POST", `/v1/spaces/${spaceId}/jobs/${grantId}/retry`, {}, { expected_updated_at: 95 }],
    ["POST", `/v1/spaces/${spaceId}/jobs/${grantId}/dismiss`, {}, { expected_updated_at: 95 }],
  ]);
});
