import assert from "node:assert/strict";
import test from "node:test";

import { createArky } from "../dist/index.js";
import { ids, recordFetch } from "./helpers/arky-fixtures.mjs";

const spaceId = "7b2d9e40-1c63-4f85-a9e7-3d0c5b8f2a16";
const ownerId = "0f4c7a29-5e13-4d86-b2a7-6c9e1f3d5b80";
const otherPlanId = "3b7d9f1a-5c2e-4f80-a4d6-8e0b2c4f6a81";
const otherAccessId = "c5e7091b-3d4f-4a62-b8c0-1f3e5d7a9b2c";

function admin() {
  return createArky({ apiUrl: "https://api.example.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
}

test("a Network space's staff assign a store its plan as a subscription and query the store's subscriptions by target_space_id", async (context) => {
  const member = {
    id: ids.subscription,
    space_id: ids.network,
    access_offering_id: ids.accessOffering,
    access_id: ids.access,
    subject: { type: "identity", identity_id: ownerId },
    target: { type: "space", space_id: spaceId },
    occurrence: null,
    effective_at: 1,
    valid_until: { type: "never" },
    remaining_renewals: null,
    renewal: { type: "never" },
    status: { type: "active" },
    version: { id: ids.credit, access_plan_id: ids.plan, access_id: ids.access, type: { type: "assigned", by_identity_id: ids.member, negotiated_minimum: false, effective_at: 1, timezone: "Europe/Sarajevo" } },
    benefits: [],
    pending: { type: "none" },
    created_at: 1,
    updated_at: 1,
  };
  const found = { ...member, end: { type: "never" }, first_order_id: null };
  const calls = recordFetch(context, (call) => call.path.endsWith("/query") ? { items: [found], cursor: null } : member);
  const client = admin();
  const api = client.commerce.subscription;
  const plan = {
    space_id: ids.network,
    id: ids.subscription,
    access_offering_id: ids.accessOffering,
    access_plan_id: ids.plan,
    access_id: ids.access,
    subject: { type: "identity", identity_id: ownerId },
    target: { type: "space", space_id: spaceId },
    valid_until: { type: "never" },
  };
  assert.deepEqual(await api.assign(plan), member);
  await api.assign({ ...plan, id: ids.member, access_plan_id: otherPlanId, access_id: otherAccessId, valid_until: { type: "at", at: 1_900_000_000_000 } });
  assert.deepEqual(await api.find({ space_id: ids.network, index: "subscriptions", target_space_id: spaceId, status: "active" }), { items: [found], cursor: null });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `/v1/spaces/${ids.network}/subscriptions/assign`, {}, { id: ids.subscription, access_offering_id: ids.accessOffering, access_plan_id: ids.plan, access_id: ids.access, subject: plan.subject, target: plan.target, valid_until: { type: "never" } }],
    ["POST", `/v1/spaces/${ids.network}/subscriptions/assign`, {}, { id: ids.member, access_offering_id: ids.accessOffering, access_plan_id: otherPlanId, access_id: otherAccessId, subject: plan.subject, target: plan.target, valid_until: { type: "at", at: 1_900_000_000_000 } }],
    ["POST", `/v1/spaces/${ids.network}/subscriptions/query`, {}, { index: "subscriptions", target_space_id: spaceId, status: "active" }],
  ]);
  await assert.rejects(async () => api.assign({ ...plan, id: "store-plan" }), TypeError);
  assert.equal(calls.length, 3);
  assert.equal("subscription" in admin().space, false);
});

test("a space's usage page lists the month counts so far beside the current numbers, with zero as the switch off the parent's logins", async (context) => {
  const usage = {
    space_id: spaceId,
    items: [
      { feature: "records", count: 40, allowance: { type: "limited", limit: 1000 } },
      { feature: "agent_seconds_month", count: 5_400, allowance: { type: "limited", limit: 36_000 } },
      { feature: "ai_spend_nanodollars_month", count: 129_000_000, allowance: { type: "unlimited" } },
      { feature: "transcriptions_month", count: 0, allowance: { type: "limited", limit: 0 } },
      { feature: "call_seconds_month", count: 7_200, allowance: { type: "limited", limit: 60_000 } },
      { feature: "sms_month", count: 40, allowance: { type: "limited", limit: 500 } },
      { feature: "viber_messages_month", count: 12, allowance: { type: "limited", limit: 500 } },
      { feature: "whatsapp_messages_month", count: 3, allowance: { type: "limited", limit: 500 } },
      { feature: "emails_month", count: 300, allowance: { type: "limited", limit: 5_000 } },
      { feature: "phone_messages_day", count: 7, allowance: { type: "limited", limit: 200 } },
    ],
  };
  const calls = recordFetch(context, () => usage);
  assert.deepEqual(await admin().space.usage.get({ space_id: spaceId }), usage);
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [["GET", `/v1/spaces/${spaceId}/usage`, {}, null]]);
});

test("a store without an active plan still reads its usage, every allowance none", async (context) => {
  const usage = {
    space_id: spaceId,
    items: [
      { feature: "records", count: 40, allowance: { type: "none" } },
      { feature: "space_grants", count: 1, allowance: { type: "none" } },
      { feature: "emails_month", count: 0, allowance: { type: "none" } },
    ],
  };
  const calls = recordFetch(context, () => usage);
  const read = await admin().space.usage.get({ space_id: spaceId });
  assert.deepEqual(read, usage);
  assert.ok(read.items.every((item) => item.allowance.type === "none"));
  assert.equal(calls.length, 1);
});

test("the plan read names its space and answers the store's active plan, or null without one", async (context) => {
  const plan = {
    grant_id: ids.accessGrant,
    access_id: ids.access,
    end: { type: "at", at: 1_900_000_000_000 },
    features: { space_grants: { type: "max", count: 10 }, space_locations: { type: "max", count: 3 }, booking_resources: { type: "unlimited" } },
  };
  const answers = [plan, null];
  const calls = recordFetch(context, () => answers.shift());
  assert.deepEqual(await admin().space.plan.get({ space_id: spaceId }), plan);
  assert.equal(await admin().space.plan.get({ space_id: spaceId }), null);
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `/v1/spaces/${spaceId}/plan`, {}, null],
    ["GET", `/v1/spaces/${spaceId}/plan`, {}, null],
  ]);
  for (const space_id of [undefined, "", "space-plan", spaceId.toUpperCase()]) {
    await assert.rejects(async () => admin().space.plan.get({ space_id }), TypeError);
  }
  assert.equal(calls.length, 2);
  assert.deepEqual(Object.keys(admin().space.plan), ["get"]);
});
