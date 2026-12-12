import assert from "node:assert/strict";
import test from "node:test";
import { createAdmin } from "../dist/admin.js";
import { createClient, initialize } from "../dist/client.js";
import { fixedIdFactories, ids, recordFetch, signedInStorage, storefrontIdentity } from "./helpers/arky-fixtures.mjs";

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
const termsId = "8b9c0d1e-2f3a-4b4c-8d6e-7f8091a2b3c4";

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

const sampleChange = {
  subscription: sampleSubscription,
  current_terms_id: termsId,
  next_terms_id: null,
  withdrawn_terms_id: null,
  immediate: false,
  prorated_charge: null,
};

const termsBody = {
  expected_updated_at: 10,
  quantity: 2,
  choices: [],
  deliveries: [],
  billing_address: { country: "US", street1: "1 Bryant Park" },
  purchase_order: { type: "number", number: "PO-7" },
  reason: "Bills go to the new office.",
};

const ownTermsBody = { ...termsBody, billing_address: null, purchase_order: { type: "none" } };

const termsChange = /\/(review|change|withdraw)-terms$/;

test("admin subscription lifecycle and history/orders hit exact endpoints", async (context) => {
  const calls = recordFetch(context, (call) => {
    if (termsChange.test(call.path)) return sampleChange;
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
    target: { type: "self_subject" },
    access_end: { type: "never" },
    timezone: "UTC",
  });
  await admin.commerce.subscription.cancel({
    tenant_id: tenantId,
    id: subscriptionId,
    expected_updated_at: 10,
    horizon: { type: "immediate" },
  });
  await admin.commerce.subscription.scheduleEnd({
    tenant_id: tenantId,
    id: subscriptionId,
    expected_updated_at: 10,
    end_at: 2_000_000,
  });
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
    payment_method_id: paymentMethodId,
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
    target_role_id: roleId,
    price_id: priceId,
  });
  assert.deepEqual(await admin.commerce.subscription.reviewTerms({ tenant_id: tenantId, id: subscriptionId, ...termsBody }), sampleChange);
  assert.deepEqual(await admin.commerce.subscription.changeTerms({ tenant_id: tenantId, id: subscriptionId, ...termsBody }), sampleChange);
  assert.deepEqual(
    await admin.commerce.subscription.withdrawTerms({
      tenant_id: tenantId,
      id: subscriptionId,
      expected_updated_at: 10,
      reason: "Stays monthly.",
      cashier_name: "Ana",
    }),
    sampleChange,
  );
  await admin.commerce.subscription.revoke({ tenant_id: tenantId, id: subscriptionId, expected_updated_at: 10, reason: "fraud" });
  await admin.commerce.subscription.findHistory({ tenant_id: tenantId, id: subscriptionId, limit: 5 });
  await admin.commerce.subscription.findOrders({ tenant_id: tenantId, id: subscriptionId, limit: 5 });

  assert.deepEqual(
    calls.map((c) => `${c.method} ${c.url.pathname}`),
    [
      `GET /v1/tenants/${tenantId}/subscriptions`,
      `GET /v1/tenants/${tenantId}/subscriptions/${subscriptionId}`,
      `POST /v1/tenants/${tenantId}/subscriptions/assign`,
      `POST /v1/tenants/${tenantId}/subscriptions/${subscriptionId}/cancel`,
      `POST /v1/tenants/${tenantId}/subscriptions/${subscriptionId}/schedule-end`,
      `POST /v1/tenants/${tenantId}/subscriptions/${subscriptionId}/pause`,
      `POST /v1/tenants/${tenantId}/subscriptions/${subscriptionId}/resume`,
      `POST /v1/tenants/${tenantId}/subscriptions/${subscriptionId}/skip-next`,
      `POST /v1/tenants/${tenantId}/subscriptions/${subscriptionId}/payment-method`,
      `POST /v1/tenants/${tenantId}/subscriptions/${subscriptionId}/switch/review`,
      `POST /v1/tenants/${tenantId}/subscriptions/${subscriptionId}/switch`,
      `POST /v1/tenants/${tenantId}/subscriptions/${subscriptionId}/review-terms`,
      `POST /v1/tenants/${tenantId}/subscriptions/${subscriptionId}/change-terms`,
      `POST /v1/tenants/${tenantId}/subscriptions/${subscriptionId}/withdraw-terms`,
      `POST /v1/tenants/${tenantId}/subscriptions/${subscriptionId}/revoke`,
      `GET /v1/tenants/${tenantId}/subscriptions/${subscriptionId}/history`,
      `GET /v1/tenants/${tenantId}/subscriptions/${subscriptionId}/orders`,
    ],
  );
  assert.deepEqual(calls.find((c) => c.url.pathname.endsWith("/schedule-end")).body, { expected_updated_at: 10, end_at: 2_000_000 });
  assert.deepEqual(calls.find((c) => c.url.pathname.endsWith("/payment-method")).body, {
    expected_updated_at: 10,
    payment_method_id: paymentMethodId,
  });
  assert.deepEqual(calls.find((c) => c.url.pathname.endsWith("/review-terms")).body, termsBody);
  assert.deepEqual(calls.find((c) => c.url.pathname.endsWith("/change-terms")).body, termsBody);
  assert.deepEqual(calls.find((c) => c.url.pathname.endsWith("/withdraw-terms")).body, {
    expected_updated_at: 10,
    reason: "Stays monthly.",
    cashier_name: "Ana",
  });
});

test("client subscription lifecycle ensures session and calls client routes cleanly", async (context) => {
  const calls = recordFetch(context, (call) => {
    if (termsChange.test(call.path)) return sampleChange;
    if (call.path.endsWith("/switch-delivery-options/" + deliveryId)) {
      return { subscription: sampleSubscription, terms_id: subscriptionId, delivery_id: deliveryId, language: "en", currency: "eur", destination: { type: "none" }, offers: [] };
    }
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

  await client.commerce.subscription.find({ tenant_id: tenantId });
  await client.commerce.subscription.get({ tenant_id: tenantId, id: subscriptionId });
  await client.commerce.subscription.cancel({ tenant_id: tenantId, id: subscriptionId, expected_updated_at: 10, horizon: { type: "period_end" } });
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
    payment_method_id: paymentMethodId,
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
    target_role_id: roleId,
    price_id: priceId,
  });
  assert.deepEqual(await client.commerce.subscription.reviewTerms({ tenant_id: tenantId, id: subscriptionId, ...ownTermsBody }), sampleChange);
  assert.deepEqual(await client.commerce.subscription.changeTerms({ tenant_id: tenantId, id: subscriptionId, ...ownTermsBody }), sampleChange);
  assert.deepEqual(
    await client.commerce.subscription.withdrawTerms({
      tenant_id: tenantId,
      id: subscriptionId,
      expected_updated_at: 10,
      reason: "Stays monthly.",
    }),
    sampleChange,
  );
  await client.commerce.subscription.findHistory({ tenant_id: tenantId, id: subscriptionId });
  await client.commerce.subscription.findOrders({ tenant_id: tenantId, id: subscriptionId });
  await client.commerce.subscription.getSwitchDeliveryOptions({
    tenant_id: tenantId,
    id: subscriptionId,
    delivery_id: deliveryId,
    expected_updated_at: 10,
    terms_id: subscriptionId,
    language: "en",
    to_role_id: roleId,
    price: { price_id: priceId },
  });

  assert.deepEqual(
    calls.map((c) => `${c.method} ${c.url.pathname}`),
    [
      `GET /v1/client/tenants/${tenantId}/subscriptions`,
      `GET /v1/client/tenants/${tenantId}/subscriptions/${subscriptionId}`,
      `POST /v1/client/tenants/${tenantId}/subscriptions/${subscriptionId}/cancel`,
      `POST /v1/client/tenants/${tenantId}/subscriptions/${subscriptionId}/pause`,
      `POST /v1/client/tenants/${tenantId}/subscriptions/${subscriptionId}/resume`,
      `POST /v1/client/tenants/${tenantId}/subscriptions/${subscriptionId}/skip-next`,
      `POST /v1/client/tenants/${tenantId}/subscriptions/${subscriptionId}/payment-method`,
      `POST /v1/client/tenants/${tenantId}/subscriptions/${subscriptionId}/switch/review`,
      `POST /v1/client/tenants/${tenantId}/subscriptions/${subscriptionId}/switch`,
      `POST /v1/client/tenants/${tenantId}/subscriptions/${subscriptionId}/review-terms`,
      `POST /v1/client/tenants/${tenantId}/subscriptions/${subscriptionId}/change-terms`,
      `POST /v1/client/tenants/${tenantId}/subscriptions/${subscriptionId}/withdraw-terms`,
      `GET /v1/client/tenants/${tenantId}/subscriptions/${subscriptionId}/history`,
      `GET /v1/client/tenants/${tenantId}/subscriptions/${subscriptionId}/orders`,
      `POST /v1/client/tenants/${tenantId}/subscriptions/${subscriptionId}/switch-delivery-options/${deliveryId}`,
    ],
  );
  assert.deepEqual(calls.find((c) => c.url.pathname.endsWith("/payment-method")).body, {
    expected_updated_at: 10,
    payment_method_id: paymentMethodId,
  });
  assert.deepEqual(calls.find((c) => c.url.pathname.endsWith("/review-terms")).body, ownTermsBody);
  assert.deepEqual(calls.find((c) => c.url.pathname.endsWith("/change-terms")).body, ownTermsBody);
  assert.deepEqual(calls.find((c) => c.url.pathname.endsWith("/withdraw-terms")).body, {
    expected_updated_at: 10,
    reason: "Stays monthly.",
  });
  assert.equal("scheduleEnd" in client.commerce.subscription, false);
  assert.equal(typeof client.commerce.subscription.joinFree, "function");
  assert.ok(salesChannelId && marketId);
});

test("the store's own terms actions call the client routes of the store's tenant", async (context) => {
  const calls = recordFetch(context, () => sampleChange);
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl: baseUrl, sessionStorage: signedInStorage(identityId) });

  await store.commerce.subscription.reviewTerms({ id: subscriptionId, ...ownTermsBody });
  await store.commerce.subscription.changeTerms({ id: subscriptionId, ...ownTermsBody });
  await store.commerce.subscription.withdrawTerms({ id: subscriptionId, expected_updated_at: 10, reason: "Stays monthly." });

  assert.deepEqual(
    calls.map((c) => `${c.method} ${c.url.pathname}`),
    [
      `POST /v1/client/tenants/${tenantId}/subscriptions/${subscriptionId}/review-terms`,
      `POST /v1/client/tenants/${tenantId}/subscriptions/${subscriptionId}/change-terms`,
      `POST /v1/client/tenants/${tenantId}/subscriptions/${subscriptionId}/withdraw-terms`,
    ],
  );
  assert.deepEqual(calls[0].body, ownTermsBody);
  assert.deepEqual(calls[2].body, { expected_updated_at: 10, reason: "Stays monthly." });
});

test("the client and the store read one terms revision by id with the current names of its role and role group", async (context) => {
  const termsDetail = {
    terms_id: termsId,
    role_group_id: roleGroupId,
    terms: sampleSubscription.terms.current,
    role_group: { id: roleGroupId, key: "coffee-plans", fields: [] },
    role: { id: roleId, key: "monthly-milk", fields: [] },
  };
  const calls = recordFetch(context, () => termsDetail);
  const client = createClient({
    apiUrl: baseUrl,
    ...fixedIdFactories,
    sessionStorage: signedInStorage(identityId),
  });
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl: baseUrl, sessionStorage: signedInStorage(identityId) });

  assert.deepEqual(
    await client.commerce.subscription.getTerms({ tenant_id: tenantId, id: subscriptionId, terms_id: termsId }),
    termsDetail,
  );
  assert.deepEqual(await store.commerce.subscription.getTerms({ id: subscriptionId, terms_id: termsId }), termsDetail);

  assert.deepEqual(
    calls.map((c) => `${c.method} ${c.url.pathname}`),
    [
      `GET /v1/client/tenants/${tenantId}/subscriptions/${subscriptionId}/terms/${termsId}`,
      `GET /v1/client/tenants/${tenantId}/subscriptions/${subscriptionId}/terms/${termsId}`,
    ],
  );
});
