import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";
import { errorResponse, recordFetch } from "./helpers/arky-fixtures.mjs";

const SPACE_ID = "8b2f4d6a-1c93-4e57-a0b8-6d4e2f1c9a35";
const categoryId = "5c1e7a93-2b48-4d06-9f3e-8a1c6d0b4e27";
const methodId = "9d4b2e61-7a35-4c08-b1f9-3e6a0c8d5b72";
const zoneId = "2e8a6c14-9b37-4d50-a2f8-6c1e4b9d0a35";
const profileId = "3f9b7d25-0c48-4e61-b3a9-7d2f5c0e1b46";
const locationId = "4a0c8e36-1d59-4f72-84ba-8e3a6d1f2c57";

function arky() {
  return createArky({ apiUrl: "https://api.example.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
}

function space() {
  return arky().space;
}

test("a tax category carries its rules with exact treatments and explicit schedule boundaries", async (context) => {
  const calls = recordFetch(context, (call) => call.method === "DELETE" ? { deleted: true } : { id: categoryId });
  const rules = [
    {
      id: "rule-1",
      areas: [{ type: "country", country: "US" }],
      treatment: {
        type: "rates",
        components: [
          { id: "first", title: "Exact rate", code: { type: "text", text: "vat" }, calculation: { type: "compound_percentage", rate: { numerator: 1, denominator: 3 } } },
          { id: "second", title: "Per item", code: { type: "none" }, calculation: { type: "fixed_per_unit", amounts: [{ amount: 42, currency: "eur" }, { amount: 82, currency: "bam" }] } },
        ],
      },
      schedule: { type: "from", starts_at: 1_900_000_000_123 },
    },
    { id: "rule-2", areas: [{ type: "country", country: "US" }], treatment: { type: "zero_rated", reason: "Exports" }, schedule: { type: "always" } },
  ];
  const api = space().taxCategory;
  await api.create({ space_id: SPACE_ID, id: categoryId, key: "standard", rules, status: { type: "active" } });
  await api.update({ space_id: SPACE_ID, id: categoryId, expected_updated_at: 100, rules });
  await api.update({ space_id: SPACE_ID, id: categoryId, expected_updated_at: 101, status: { type: "archived" } });
  assert.deepEqual(await api.delete({ space_id: SPACE_ID, id: categoryId, expected_updated_at: 102 }), { deleted: true });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `/v1/spaces/${SPACE_ID}/tax-categories`, {}, { id: categoryId, key: "standard", rules, status: { type: "active" } }],
    ["PUT", `/v1/spaces/${SPACE_ID}/tax-categories/${categoryId}`, {}, { expected_updated_at: 100, rules }],
    ["PUT", `/v1/spaces/${SPACE_ID}/tax-categories/${categoryId}`, {}, { expected_updated_at: 101, status: { type: "archived" } }],
    ["DELETE", `/v1/spaces/${SPACE_ID}/tax-categories/${categoryId}`, { expected_updated_at: "102" }, null],
  ]);
  assert.equal("taxRule" in space(), false);
});

test("a shipping method carries its rates with their fulfillment, schedules and prices", async (context) => {
  const calls = recordFetch(context, () => ({ id: methodId }));
  const rates = [
    {
      id: "rate-1",
      key: "standard",
      zone_id: zoneId,
      shipping_profile_id: profileId,
      conditions: [],
      pricing: { type: "flat", amount: 495, free_above: { type: "never" } },
      fulfillment: { type: "manual_delivery", location_ids: [locationId] },
      delivery_estimate: { type: "none" },
      schedule: { type: "always" },
      priority: 0,
      status: { type: "active" },
    },
    {
      id: "rate-2",
      key: "heavy",
      zone_id: zoneId,
      shipping_profile_id: profileId,
      conditions: [{ type: "minimum_weight_grams", grams: 1000 }],
      pricing: {
        type: "weight_tiered",
        tiers: [{ type: "up_to", grams: 5000, amount: 900 }, { type: "above", amount: 1500 }],
        free_above: { type: "subtotal", amount: 10_000 },
      },
      fulfillment: { type: "automatic_delivery", location_ids: [locationId], pick: { type: "in_list_order" }, split: { type: "when_needed" } },
      delivery_estimate: { type: "business_days", min: 1, max: 3 },
      schedule: { type: "window", starts_at: 1_900_000_000_123, ends_at: 1_900_000_000_456 },
      priority: 1,
      status: { type: "archived" },
    },
  ];
  const api = space().shippingMethod;
  const create = { id: methodId, key: "courier", type: { type: "delivery" }, tax: { type: "category", tax_category_id: categoryId }, document_item: { type: "named", name: "Courier", unit: "pcs" }, rates, status: { type: "active" } };
  await api.create({ space_id: SPACE_ID, ...create });
  await api.update({ space_id: SPACE_ID, id: methodId, expected_updated_at: 100, rates, status: { type: "archived" } });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${SPACE_ID}/shipping-methods`, create],
    ["PUT", `/v1/spaces/${SPACE_ID}/shipping-methods/${methodId}`, { expected_updated_at: 100, rates, status: { type: "archived" } }],
  ]);
  for (const removed of ["shippingRate", "marketZone"]) assert.equal(removed in space(), false, removed);
});

const owners = [
  ["zone", "zones", "zones", { market_id: "market", key: "eu" }, { market_id: "market" }],
  ["shippingMethod", "shipping-methods", "shipping_methods", { key: "pickup", status: "active", type: "pickup", location_id: "location" }, {}],
  ["shippingProfile", "shipping-profiles", "shipping_profiles", { key: "bulky" }, {}],
  ["taxCategory", "tax-categories", "tax_categories", { key: "reduced" }, {}],
];

for (const [owner, path, index, scope, byKey] of owners) {
  test(`${owner} keeps combined query filters, reads by id or key, and deletes with the version`, async (context) => {
    let failure = null;
    const calls = recordFetch(context, (call) => {
      if (failure) return errorResponse(failure);
      if (call.method === "DELETE") return { deleted: true };
      return call.path.endsWith("/query") ? { items: [], cursor: "after" } : { id: "record" };
    });
    const client = arky();
    const api = client.space[owner];
    const filters = { ...scope, sort_field: "updated_at", sort_direction: "asc", limit: 50, cursor: "previous" };
    assert.deepEqual(await api.find({ space_id: SPACE_ID, index, ...filters }), { items: [], cursor: "after" });
    await api.get({ space_id: SPACE_ID, id: "record/1" });
    await api.getByKey({ space_id: SPACE_ID, key: "by/key", ...byKey });
    assert.deepEqual(await api.delete({ space_id: SPACE_ID, id: "record", expected_updated_at: 1 }), { deleted: true });
    assert.deepEqual(calls.map(({ method, path: called, query, body }) => [method, called, query, body]), [
      ["POST", `/v1/spaces/${SPACE_ID}/${path}/query`, {}, { index, ...filters }],
      ["GET", `/v1/spaces/${SPACE_ID}/${path}/record%2F1`, {}, null],
      ["GET", `/v1/spaces/${SPACE_ID}/${path}/by-key/by%2Fkey`, byKey, null],
      ["DELETE", `/v1/spaces/${SPACE_ID}/${path}/record`, { expected_updated_at: "1" }, null],
    ]);
    for (const status of [403, 404, 409, 503]) {
      failure = status;
      const before = calls.length;
      await assert.rejects(api.find({ space_id: SPACE_ID, index, ...filters }), (error) => error.statusCode === status);
      assert.equal(calls.length - before, 1);
    }
    await assert.rejects(async () => api.find({ space_id: undefined, index, ...filters }), TypeError);
    await assert.rejects(async () => api.delete({ space_id: "chosen", id: "record", expected_updated_at: 1 }), TypeError);
  });
}

test("zones are created under an app-picked id inside their market and edited by version", async (context) => {
  const calls = recordFetch(context, () => ({ id: zoneId }));
  const api = space().zone;
  const areas = [{ type: "country", country: "BA" }, { type: "postal_code_prefix", country: "HR", prefix: "21" }];
  await api.create({ space_id: SPACE_ID, id: zoneId, market_id: "market", key: "balkans", areas, status: { type: "active" } });
  await api.update({ space_id: SPACE_ID, id: zoneId, expected_updated_at: 4, areas: areas.slice(0, 1), status: { type: "archived" } });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${SPACE_ID}/zones`, { id: zoneId, market_id: "market", key: "balkans", areas, status: { type: "active" } }],
    ["PUT", `/v1/spaces/${SPACE_ID}/zones/${zoneId}`, { expected_updated_at: 4, areas: areas.slice(0, 1), status: { type: "archived" } }],
  ]);
  await assert.rejects(async () => api.create({ space_id: SPACE_ID, id: "balkans", market_id: "market", key: "balkans", areas, status: { type: "active" } }), TypeError);
  assert.equal(calls.length, 2);
});
