import assert from "node:assert/strict";
import test from "node:test";
import { createAdmin } from "../dist/admin.js";
import { createClient } from "../dist/client.js";
import { fixedIdFactories, ids, recordFetch, signedInStorage } from "./helpers/arky-fixtures.mjs";

const baseUrl = "https://api.subscriptions.test";
const tenantId = ids.tenant;
const salesChannelId = ids.channel;
const marketId = ids.market;
const subscriptionId = "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d";
const roleGroupId = "2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e";
const roleId = "3c4d5e6f-7a8b-4c9d-0e1f-2a3b4c5d6e7f";
const priceId = "4d5e6f7a-8b9c-4d0e-1f2a-3b4c5d6e7f80";
const deliveryId = "5e6f7a8b-9c0d-4e1f-2a3b-4c5d6e7f8091";
const identityId = ids.user;
const paymentMethodId = "7a8b9c0d-1e2f-4a3b-4c5d-6e7f8091a2b3";

const sampleSubscription = {
  id: subscriptionId,
  tenant_id: tenantId,
  role_group_id: roleGroupId,
  role_id: roleId,
  subject: { type: "identity", identity_id: identityId },
  target: { type: "self_subject" },
  renewal: {
    type: "every",
    next_occurrence_index: 1,
    payment_method: { type: "none" },
    status: { type: "active", renewal_end: { type: "at", at: 2_000_000 } },
    sessions_used: [],
  },
  terms: {
    type: "current",
    current: {
      role_id: roleId,
      origin: { type: "assigned", assigned: { assigned_at: 1, by_identity_id: identityId } },
      billing: { type: "never" },
      stay: { type: "any_time" },
      fee_tax: { type: "none" },
      schedule: { type: "never", effective_at: 1, timezone: "UTC" },
      entitlements: [],
    },
  },
  created_at: 1,
  updated_at: 10,
};

test("admin subscription lifecycle and history/orders hit exact endpoints", async (context) => {
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith("/switch/review")) {
      return { current_terms: sampleSubscription.terms.current, next_terms: sampleSubscription.terms.current, immediate_charge: null };
    }
    if (call.path.endsWith("/history") || call.path.endsWith("/orders") || call.path === `/v1/tenants/${tenantId}/subscriptions`) {
      return { items: [], cursor: null };
    }
    return sampleSubscription;
  });

  const admin = createAdmin({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  await admin.commerce.subscription.find({ tenant_id: tenantId, role_group_id: roleGroupId, status: "active" });
  await admin.commerce.subscription.get({ tenant_id: tenantId, id: subscriptionId });
  await admin.commerce.subscription.assign({
    tenant_id: tenantId,
    id: subscriptionId,
    role_group_id: roleGroupId,
    role_id: roleId,
    subject: { type: "identity", identity_id: identityId },
  });
  await admin.commerce.subscription.cancel({ tenant_id: tenantId, id: subscriptionId, expected_updated_at: 10, reason: "requested" });
  await admin.commerce.subscription.scheduleEnd({ tenant_id: tenantId, id: subscriptionId, expected_updated_at: 10 });
  await admin.commerce.subscription.pause({
    tenant_id: tenantId,
    id: subscriptionId,
    expected_updated_at: 10,
    reason: "travel",
    resumes: { type: "at", at: 3_000_000 },
  });
  await admin.commerce.subscription.resume({ tenant_id: tenantId, id: subscriptionId, expected_updated_at: 10 });
  await admin.commerce.subscription.skipNext({ tenant_id: tenantId, id: subscriptionId, expected_updated_at: 10, occurrence_index: 1 });
  await admin.commerce.subscription.selectPaymentMethod({
    tenant_id: tenantId,
    id: subscriptionId,
    expected_updated_at: 10,
    payment_method: { type: "card", binding: { payment_method_id: paymentMethodId, accepted_at: 5 } },
  });
  await admin.commerce.subscription.reviewSwitch({
    tenant_id: tenantId,
    id: subscriptionId,
    expected_updated_at: 10,
    role_id: roleId,
    price: { price_id: priceId },
  });
  await admin.commerce.subscription.switch({
    tenant_id: tenantId,
    id: subscriptionId,
    expected_updated_at: 10,
    role_id: roleId,
    price: { price_id: priceId },
  });
  await admin.commerce.subscription.revoke({ tenant_id: tenantId, id: subscriptionId, expected_updated_at: 10, reason: "fraud" });
  await admin.commerce.subscription.findHistory({ tenant_id: tenantId, id: subscriptionId, limit: 5 });
  await admin.commerce.subscription.findOrders({ tenant_id: tenantId, id: subscriptionId, limit: 5 });

  assert.deepEqual(
    calls.map((c) => `${c.method} ${c.url.pathname}`),
    [
      `GET /v1/tenants/${tenantId}/subscriptions`,
      `GET /v1/tenants/${tenantId}/subscriptions/${subscriptionId}`,
      `POST /v1/tenants/${tenantId}/subscriptions`,
      `POST /v1/tenants/${tenantId}/subscriptions/${subscriptionId}/cancel`,
      `POST /v1/tenants/${tenantId}/subscriptions/${subscriptionId}/schedule-end`,
      `POST /v1/tenants/${tenantId}/subscriptions/${subscriptionId}/pause`,
      `POST /v1/tenants/${tenantId}/subscriptions/${subscriptionId}/resume`,
      `POST /v1/tenants/${tenantId}/subscriptions/${subscriptionId}/skip-next`,
      `POST /v1/tenants/${tenantId}/subscriptions/${subscriptionId}/payment-method`,
      `POST /v1/tenants/${tenantId}/subscriptions/${subscriptionId}/switch/review`,
      `POST /v1/tenants/${tenantId}/subscriptions/${subscriptionId}/switch`,
      `POST /v1/tenants/${tenantId}/subscriptions/${subscriptionId}/revoke`,
      `GET /v1/tenants/${tenantId}/subscriptions/${subscriptionId}/history`,
      `GET /v1/tenants/${tenantId}/subscriptions/${subscriptionId}/orders`,
    ],
  );
});

test("client subscription lifecycle ensures session and calls client routes cleanly", async (context) => {
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith("/switch-delivery-options/" + deliveryId)) return [];
    if (call.path.endsWith("/switch/review")) {
      return { current_terms: sampleSubscription.terms.current, next_terms: sampleSubscription.terms.current, immediate_charge: null };
    }
    if (call.path.endsWith("/history") || call.path.endsWith("/orders") || call.path === `/v1/client/tenants/${tenantId}/subscriptions`) {
      return { items: [], cursor: null };
    }
    return sampleSubscription;
  });

  const client = createClient({
    apiUrl: baseUrl,
    ...fixedIdFactories,
    sessionStorage: signedInStorage(identityId),
  });

  await client.commerce.subscription.find({ tenant_id: tenantId, role_group_id: roleGroupId });
  await client.commerce.subscription.get({ tenant_id: tenantId, id: subscriptionId });
  await client.commerce.subscription.cancel({ tenant_id: tenantId, id: subscriptionId, expected_updated_at: 10 });
  await client.commerce.subscription.scheduleEnd({ tenant_id: tenantId, id: subscriptionId, expected_updated_at: 10 });
  await client.commerce.subscription.pause({
    tenant_id: tenantId,
    id: subscriptionId,
    expected_updated_at: 10,
    reason: "travel",
    resumes: { type: "at", at: 3_000_000 },
  });
  await client.commerce.subscription.resume({ tenant_id: tenantId, id: subscriptionId, expected_updated_at: 10 });
  await client.commerce.subscription.skipNext({ tenant_id: tenantId, id: subscriptionId, expected_updated_at: 10, occurrence_index: 1 });
  await client.commerce.subscription.selectPaymentMethod({
    tenant_id: tenantId,
    id: subscriptionId,
    expected_updated_at: 10,
    payment_method: { type: "none" },
  });
  await client.commerce.subscription.reviewSwitch({
    tenant_id: tenantId,
    id: subscriptionId,
    expected_updated_at: 10,
    role_id: roleId,
    price: { price_id: priceId },
  });
  await client.commerce.subscription.switch({
    tenant_id: tenantId,
    id: subscriptionId,
    expected_updated_at: 10,
    role_id: roleId,
    price: { price_id: priceId },
  });
  await client.commerce.subscription.findHistory({ tenant_id: tenantId, id: subscriptionId });
  await client.commerce.subscription.findOrders({ tenant_id: tenantId, id: subscriptionId });
  await client.commerce.subscription.getSwitchDeliveryOptions({
    tenant_id: tenantId,
    id: subscriptionId,
    delivery_id: deliveryId,
  });

  assert.deepEqual(
    calls.map((c) => `${c.method} ${c.url.pathname}`),
    [
      `GET /v1/client/tenants/${tenantId}/subscriptions`,
      `GET /v1/client/tenants/${tenantId}/subscriptions/${subscriptionId}`,
      `POST /v1/client/tenants/${tenantId}/subscriptions/${subscriptionId}/cancel`,
      `POST /v1/client/tenants/${tenantId}/subscriptions/${subscriptionId}/schedule-end`,
      `POST /v1/client/tenants/${tenantId}/subscriptions/${subscriptionId}/pause`,
      `POST /v1/client/tenants/${tenantId}/subscriptions/${subscriptionId}/resume`,
      `POST /v1/client/tenants/${tenantId}/subscriptions/${subscriptionId}/skip-next`,
      `POST /v1/client/tenants/${tenantId}/subscriptions/${subscriptionId}/payment-method`,
      `POST /v1/client/tenants/${tenantId}/subscriptions/${subscriptionId}/switch/review`,
      `POST /v1/client/tenants/${tenantId}/subscriptions/${subscriptionId}/switch`,
      `GET /v1/client/tenants/${tenantId}/subscriptions/${subscriptionId}/history`,
      `GET /v1/client/tenants/${tenantId}/subscriptions/${subscriptionId}/orders`,
      `GET /v1/client/tenants/${tenantId}/subscriptions/${subscriptionId}/switch-delivery-options/${deliveryId}`,
    ],
  );
  assert.equal(typeof client.commerce.subscription.joinFree, "function");
  assert.ok(salesChannelId && marketId);
});
