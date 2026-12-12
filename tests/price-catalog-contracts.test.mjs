import assert from "node:assert/strict";
import test from "node:test";
import { createAdmin } from "../dist/admin.js";
import { createClient } from "../dist/client.js";
import { fixedIdFactories, recordFetch } from "./helpers/arky-fixtures.mjs";

const baseUrl = "https://api.price-catalog.test";
const tenantId = "8ccad9a6-502e-440b-8373-b0fbaf36154c";
const salesChannelId = "4d2e8f10-6b37-4a95-9c12-7e3a5b0d8f14";
const marketId = "9c1d5e83-4a27-4f60-b8e2-6d3a0f7c1b94";
const targetMarketId = "0f4e8b26-7a13-4c95-b2e8-6f1a3d9c5e71";
const priceId = "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d";
const productId = "2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e";
const variantId = "3c4d5e6f-7a8b-4c9d-0e1f-2a3b4c5d6e7f";
const roleGroupId = "4d5e6f7a-8b9c-4d0e-1f2a-3b4c5d6e7f80";

test("admin commerce price CRUD, batch, and copy hit exact routes", async (context) => {
  const price = {
    id: priceId,
    tenant_id: tenantId,
    tier: "retail",
    market_id: marketId,
    target: { type: "product_variant", product_id: productId, variant_id: variantId },
    amount: 2500,
    compare_at: { type: "none" },
    changes: [],
    schedule: { type: "always" },
    status: { type: "active" },
    position: 0,
    created_at: 1,
    updated_at: 2,
  };
  const calls = recordFetch(context, (call) => {
    if (call.method === "DELETE") return { deleted: true, id: priceId };
    if (call.path.endsWith("/prices/batch")) return [{ id: priceId, status: "ok", price }];
    if (call.path.endsWith("/prices/copy")) return { copied: 1, skipped: 0, cursor: null };
    if (call.path.endsWith("/prices") && call.method === "GET") return { items: [price], cursor: null };
    return price;
  });

  const admin = createAdmin({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });

  await admin.commerce.price.find({
    tenant_id: tenantId,
    tier: "retail",
    market_id: marketId,
    parent: { type: "product", product_id: productId },
  });
  await admin.commerce.price.get({ tenant_id: tenantId, id: priceId });
  await admin.commerce.price.create({
    tenant_id: tenantId,
    id: priceId,
    tier: "retail",
    market_id: marketId,
    target: { type: "product_variant", product_id: productId, variant_id: variantId },
    amount: 2500,
    compare_at: { type: "none" },
    changes: [],
    schedule: { type: "always" },
    status: { type: "active" },
    position: 0,
  });
  await admin.commerce.price.update({
    tenant_id: tenantId,
    id: priceId,
    expected_updated_at: 2,
    amount: 2700,
    compare_at: { type: "compare_at", amount: 3000 },
    changes: [],
    schedule: { type: "always" },
    status: { type: "active" },
    position: 0,
  });
  await admin.commerce.price.batch({
    tenant_id: tenantId,
    operations: [{ type: "delete", id: priceId }],
  });
  await admin.commerce.price.copy({
    tenant_id: tenantId,
    source_market_id: marketId,
    source_tier: "retail",
    target_market_id: targetMarketId,
    target_tier: "wholesale",
  });
  await admin.commerce.price.delete({ tenant_id: tenantId, id: priceId });

  assert.equal(calls[0].url.pathname, `/v1/tenants/${tenantId}/prices`);
  assert.deepEqual(Object.fromEntries(calls[0].url.searchParams), {
    tier: "retail",
    market_id: marketId,
    parent: JSON.stringify({ type: "product", product_id: productId }),
  });
  assert.equal(calls[1].url.pathname, `/v1/tenants/${tenantId}/prices/${priceId}`);
  assert.equal(calls[2].method, "POST");
  assert.equal(calls[2].url.pathname, `/v1/tenants/${tenantId}/prices`);
  assert.deepEqual(calls[2].body.changes, []);
  assert.equal(calls[3].method, "PUT");
  assert.equal("tier" in calls[3].body, false);
  assert.equal("market_id" in calls[3].body, false);
  assert.equal("target" in calls[3].body, false);
  assert.deepEqual(calls[3].body.changes, []);
  assert.equal(calls[4].url.pathname, `/v1/tenants/${tenantId}/prices/batch`);
  assert.equal(calls[5].url.pathname, `/v1/tenants/${tenantId}/prices/copy`);
  assert.equal(calls[5].body.source_tier, "retail");
  assert.equal(calls[5].body.target_tier, "wholesale");
  assert.equal(calls[6].method, "DELETE");
  assert.equal(calls[6].url.search, "");
});

test("client commerce catalog endpoints forward query scope cleanly without headers", async (context) => {
  const access = {
    tenant_id: tenantId,
    market_id: marketId,
    sales_channel_id: salesChannelId,
    tiers: [{ tier: "retail", level: { type: "buy", mode: { type: "instant" } }, targets: { type: "all" } }],
  };
  const item = {
    id: productId,
    tenant_id: tenantId,
    market_id: marketId,
    tier: "retail",
    type: "product",
    item: { type: "product", product_id: productId },
    currency: "usd",
    sort_position: 0,
    price_summary: { basis: { type: "product_unit" }, min_amount: 1200, max_amount: 1500, price_count: 2 },
  };
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith("/catalog-access")) return access;
    if (call.path.endsWith("/catalog-items")) return { items: [item], cursor: null };
    return { items: [], cursor: null };
  });

  const selection = { types: ["product"], records: [], fields: [] };
  const client = createClient({ apiUrl: baseUrl, ...fixedIdFactories });
  await client.commerce.catalog.getAccess({
    tenant_id: tenantId,
    sales_channel_id: salesChannelId,
    market_id: marketId,
  });
  await client.commerce.catalog.findItems({
    tenant_id: tenantId,
    sales_channel_id: salesChannelId,
    market_id: marketId,
    tier: "retail",
    language: "en",
    include_price: true,
    selection,
  });

  assert.equal(calls[0].url.pathname, `/v1/client/tenants/${tenantId}/catalog-access`);
  assert.deepEqual(Object.fromEntries(calls[0].url.searchParams), {
    sales_channel_id: salesChannelId,
    market_id: marketId,
  });
  assert.equal(calls[1].url.pathname, `/v1/client/tenants/${tenantId}/catalog-items`);
  assert.equal(calls[1].url.searchParams.get("sales_channel_id"), salesChannelId);
  assert.equal(calls[1].url.searchParams.get("tier"), "retail");
  assert.deepEqual(JSON.parse(calls[1].url.searchParams.get("selection")), selection);
  assert.equal(calls[1].url.searchParams.get("include_price"), "true");
  assert.equal("getItemByParent" in client.commerce.catalog, false);
  assert.equal("findPrices" in client.commerce.catalog, false);
  for (const call of calls) {
    assert.equal(call.headers.has("x-arky-tenant-id"), false);
    assert.equal(call.headers.has("x-arky-sales-channel-id"), false);
    assert.equal(call.headers.has("x-arky-market"), false);
  }
});
