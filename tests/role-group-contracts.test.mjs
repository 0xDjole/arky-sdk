import assert from "node:assert/strict";
import test from "node:test";
import { createAdmin } from "../dist/admin.js";
import { createClient } from "../dist/client.js";
import { fixedIdFactories, recordFetch } from "./helpers/arky-fixtures.mjs";

const baseUrl = "https://api.role-groups.test";
const tenantId = "8ccad9a6-502e-440b-8373-b0fbaf36154c";
const salesChannelId = "4d2e8f10-6b37-4a95-9c12-7e3a5b0d8f14";
const marketId = "9c1d5e83-4a27-4f60-b8e2-6d3a0f7c1b94";
const groupId = "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d";
const roleGrantId = "2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e";
const identityId = "3c4d5e6f-7a8b-4c9d-0e1f-2a3b4c5d6e7f";
const companyId = "4d5e6f7a-8b9c-4d0e-1f2a-3b4c5d6e7f80";
const locationId = "5e6f7a8b-9c0d-4e1f-2a3b-4c5d6e7f8091";
const roleId = "6f7a8b9c-0d1e-4f2a-3b4c-5d6e7f8091a2";

test("admin and client roleGroup endpoints use exact routes and query scopes", async (context) => {
  const roleGroup = {
    id: groupId,
    tenant_id: tenantId,
    key: "memberships",
    fields: [],
    type: { type: "access" },
    created_at: 1,
    updated_at: 2,
  };
  const clientRoleGroup = {
    id: groupId,
    key: "memberships",
    fields: [],
    type: { type: "access" },
    roles: [],
    created_at: 1,
    updated_at: 2,
  };
  const calls = recordFetch(context, (call) => {
    if (call.method === "DELETE") return { deleted: true };
    if (call.path === `/v1/tenants/${tenantId}/role-groups`) return { items: [roleGroup], cursor: null };
    if (call.path.startsWith(`/v1/tenants/${tenantId}/role-groups`)) return roleGroup;
    if (call.path === `/v1/client/tenants/${tenantId}/role-groups`) return { items: [clientRoleGroup], cursor: null };
    return clientRoleGroup;
  });

  const admin = createAdmin({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const client = createClient({ apiUrl: baseUrl, ...fixedIdFactories });

  await admin.tenant.roleGroup.find({ tenant_id: tenantId, type: "access", status: "active", limit: 10 });
  await admin.tenant.roleGroup.get({ tenant_id: tenantId, id: groupId });
  await admin.tenant.roleGroup.getByKey({ tenant_id: tenantId, key: "memberships" });
  await admin.tenant.roleGroup.create({
    tenant_id: tenantId,
    id: groupId,
    key: "memberships",
    fields: [],
    type: { type: "access" },
  });
  await admin.tenant.roleGroup.update({
    tenant_id: tenantId,
    id: groupId,
    expected_updated_at: 2,
    key: "memberships",
    fields: [],
    type: { type: "access" },
  });
  await admin.tenant.roleGroup.delete({ tenant_id: tenantId, id: groupId, expected_updated_at: 2 });

  await client.commerce.roleGroup.find({
    tenant_id: tenantId,
    sales_channel_id: salesChannelId,
    market_id: marketId,
    tier: "vip",
    language: "en",
  });
  await client.commerce.roleGroup.get({
    tenant_id: tenantId,
    sales_channel_id: salesChannelId,
    id: groupId,
  });
  await client.commerce.roleGroup.getByKey({
    tenant_id: tenantId,
    sales_channel_id: salesChannelId,
    key: "memberships",
  });

  assert.equal(calls[0].method, "GET");
  assert.equal(calls[0].url.pathname, `/v1/tenants/${tenantId}/role-groups`);
  assert.deepEqual(Object.fromEntries(calls[0].url.searchParams), { type: "access", status: "active", limit: "10" });
  assert.equal(calls[1].url.pathname, `/v1/tenants/${tenantId}/role-groups/${groupId}`);
  assert.equal(calls[2].url.pathname, `/v1/tenants/${tenantId}/role-groups/by-key/memberships`);
  assert.equal(calls[3].method, "POST");
  assert.deepEqual(calls[3].body, { id: groupId, key: "memberships", fields: [], type: { type: "access" } });
  assert.equal(calls[4].method, "PUT");
  assert.equal(calls[4].url.pathname, `/v1/tenants/${tenantId}/role-groups/${groupId}`);
  assert.equal(calls[5].method, "DELETE");
  assert.equal(calls[5].url.searchParams.get("expected_updated_at"), "2");
  assert.equal(calls[6].url.pathname, `/v1/client/tenants/${tenantId}/role-groups`);
  assert.deepEqual(Object.fromEntries(calls[6].url.searchParams), {
    sales_channel_id: salesChannelId,
    market_id: marketId,
    tier: "vip",
    language: "en",
  });
  assert.equal(calls[7].url.pathname, `/v1/client/tenants/${tenantId}/role-groups/${groupId}`);
  assert.equal(calls[7].url.searchParams.get("sales_channel_id"), salesChannelId);
  assert.equal(calls[8].url.pathname, `/v1/client/tenants/${tenantId}/role-groups/by-key/memberships`);
  assert.equal(calls[8].url.searchParams.get("sales_channel_id"), salesChannelId);
});

test("admin roleGrant endpoints manage identity-direct and company-direct grants cleanly", async (context) => {
  const roleGrant = {
    id: roleGrantId,
    tenant_id: tenantId,
    type: { type: "identity_direct", role_ids: [roleId], identity_id: identityId },
    role_ids: [roleId],
    created_at: 1,
    updated_at: 2,
  };
  const calls = recordFetch(context, (call) => {
    if (call.method === "DELETE") return { deleted: true };
    if (call.path === `/v1/tenants/${tenantId}/role-grants`) return { items: [roleGrant], cursor: null };
    return roleGrant;
  });

  const admin = createAdmin({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  await admin.tenant.roleGrant.find({ tenant_id: tenantId, type: "identity_direct", identity_id: identityId });
  await admin.tenant.roleGrant.get({ tenant_id: tenantId, id: roleGrantId });
  await admin.tenant.roleGrant.createIdentityDirect({
    tenant_id: tenantId,
    id: roleGrantId,
    identity_id: identityId,
    role_ids: [roleId],
  });
  await admin.tenant.roleGrant.updateIdentityDirect({
    tenant_id: tenantId,
    id: roleGrantId,
    expected_updated_at: 2,
    role_ids: [roleId],
  });
  await admin.tenant.roleGrant.createCompanyDirect({
    tenant_id: tenantId,
    id: roleGrantId,
    company_id: companyId,
    locations: { type: "ids", company_location_ids: [locationId] },
    role_ids: [roleId],
  });
  await admin.tenant.roleGrant.updateCompanyDirect({
    tenant_id: tenantId,
    id: roleGrantId,
    expected_updated_at: 2,
    locations: { type: "all" },
    role_ids: [roleId],
  });
  const deleted = await admin.tenant.roleGrant.delete({
    tenant_id: tenantId,
    id: roleGrantId,
    expected_updated_at: 2,
  });

  assert.deepEqual(deleted, { deleted: true });
  assert.equal(calls[0].url.pathname, `/v1/tenants/${tenantId}/role-grants`);
  assert.deepEqual(Object.fromEntries(calls[0].url.searchParams), { type: "identity_direct", identity_id: identityId });
  assert.equal(calls[1].url.pathname, `/v1/tenants/${tenantId}/role-grants/${roleGrantId}`);
  assert.equal(calls[2].method, "POST");
  assert.equal(calls[2].url.pathname, `/v1/tenants/${tenantId}/role-grants/identity-direct`);
  assert.equal(calls[3].method, "PUT");
  assert.equal(calls[3].url.pathname, `/v1/tenants/${tenantId}/role-grants/${roleGrantId}/identity-direct`);
  assert.equal(calls[4].method, "POST");
  assert.equal(calls[4].url.pathname, `/v1/tenants/${tenantId}/role-grants/company-direct`);
  assert.deepEqual(calls[4].body.locations, { type: "ids", company_location_ids: [locationId] });
  assert.equal(calls[5].method, "PUT");
  assert.equal(calls[5].url.pathname, `/v1/tenants/${tenantId}/role-grants/${roleGrantId}/company-direct`);
  assert.equal(calls[6].method, "DELETE");
  assert.equal(calls[6].url.searchParams.get("expected_updated_at"), "2");
});
