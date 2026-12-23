import assert from "node:assert/strict";
import test from "node:test";
import { createArky, initialize } from "../dist/index.js";
import { fixedIdFactories, ids, recordFetch, signedInStorage, storefrontIdentity } from "./helpers/arky-fixtures.mjs";

const baseUrl = "https://api.subscriptions.test";
const spaceId = ids.space;
const salesChannelId = ids.channel;
const marketId = ids.market;
const subscriptionId = "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d";
const offeringId = "2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e";
const planId = "015b9ad2-a52d-48bb-b6fd-d09df6b996d1";
const accessId = "3c4d5e6f-7a8b-4c9d-0e1f-2a3b4c5d6e7f";
const priceId = "4d5e6f7a-8b9c-4d0e-1f2a-3b4c5d6e7f80";
const deliveryId = "5e6f7a8b-9c0d-4e1f-2a3b-4c5d6e7f8091";
const identityId = ids.user;
const paymentMethodId = "7a8b9c0d-1e2f-4a3b-4c5d-6e7f8091a2b3";
const grantVersionId = "8b9c0d1e-2f3a-4b4c-8d6e-7f8091a2b3c4";

const buyerPolicy = {
  to_access_plan_id: "0297a4ae-a7b9-4883-988e-d4c523f5f942",
  actor: "buyer",
  mode: { type: "at_next_renewal" },
  commitment: "keep",
  usage: "continue_compatible",
};
const operatorPolicy = { ...buyerPolicy, actor: "operator", usage: "fresh" };
const version = {
  id: grantVersionId,
  access_plan_id: planId,
  access_id: accessId,
  type: { type: "assigned", by_identity_id: identityId, negotiated_minimum: false, effective_at: 1, timezone: "UTC" },
};
const sampleSubscription = {
  id: subscriptionId,
  space_id: spaceId,
  access_offering_id: offeringId,
  access_id: accessId,
  subject: { type: "identity", identity_id: identityId },
  target: { type: "self_subject" },
  occurrence: null,
  effective_at: 1,
  valid_until: { type: "at", at: 2_000_000 },
  remaining_renewals: null,
  renewal: { type: "never" },
  status: { type: "active" },
  version,
  benefits: [],
  pending: { type: "none" },
  created_at: 1,
  updated_at: 10,
};

const sampleDetail = { ...sampleSubscription, end: sampleSubscription.valid_until };

const sampleChange = {
  subscription: sampleSubscription,
  current_grant_version_id: grantVersionId,
  next_grant_version_id: null,
  withdrawn_grant_version_id: null,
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
      return { policy: null, current_terms: { version, benefits: [] }, next_terms: { version, benefits: [] }, immediate_charge: null };
    }
    if (call.path.endsWith("/history") || call.path.endsWith("/orders") || call.path.endsWith("/query")) {
      return { items: [], cursor: null };
    }
    return sampleDetail;
  });

  const admin = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  await admin.commerce.subscription.find({ space_id: spaceId, index: "subscriptions", access_offering_id: offeringId, status: "active" });
  assert.deepEqual(await admin.commerce.subscription.get({ space_id: spaceId, id: subscriptionId }), sampleDetail);
  const assignment = {
    id: subscriptionId,
    access_offering_id: offeringId,
    access_plan_id: planId,
    access_id: accessId,
    subject: { type: "identity", identity_id: identityId },
    target: { type: "self_subject" },
    valid_until: { type: "at", at: 2_000_000 },
  };
  await admin.commerce.subscription.assign({ space_id: spaceId, ...assignment });
  await admin.commerce.subscription.cancel({
    space_id: spaceId,
    id: subscriptionId,
    expected_updated_at: 10,
    horizon: { type: "immediate" },
  });
  await admin.commerce.subscription.scheduleEnd({
    space_id: spaceId,
    id: subscriptionId,
    expected_updated_at: 10,
    end_at: 2_000_000,
  });
  await admin.commerce.subscription.pause({
    space_id: spaceId,
    id: subscriptionId,
    expected_updated_at: 10,
    reason: "travel",
    resumes: { type: "at", at: 3_000_000 },
  });
  await admin.commerce.subscription.resume({ space_id: spaceId, id: subscriptionId, expected_updated_at: 10 });
  await admin.commerce.subscription.skipNext({ space_id: spaceId, id: subscriptionId, expected_updated_at: 10, occurrence_index: 1 });
  await admin.commerce.subscription.selectPaymentMethod({
    space_id: spaceId,
    id: subscriptionId,
    expected_updated_at: 10,
    payment_method_id: paymentMethodId,
  });
  await admin.commerce.subscription.reviewSwitch({
    policy: operatorPolicy,
    space_id: spaceId,
    id: subscriptionId,
    expected_updated_at: 10,
    access_id: accessId,
    price_id: priceId,
  });
  await admin.commerce.subscription.switch({
    policy: operatorPolicy,
    space_id: spaceId,
    id: subscriptionId,
    expected_updated_at: 10,
    target_access_id: accessId,
    price_id: priceId,
  });
  assert.deepEqual(await admin.commerce.subscription.reviewTerms({ space_id: spaceId, id: subscriptionId, ...termsBody }), sampleChange);
  assert.deepEqual(await admin.commerce.subscription.changeTerms({ space_id: spaceId, id: subscriptionId, ...termsBody }), sampleChange);
  assert.deepEqual(
    await admin.commerce.subscription.withdrawTerms({
      space_id: spaceId,
      id: subscriptionId,
      expected_updated_at: 10,
      reason: "Stays monthly.",
      cashier_name: "Ana",
      cashier_tax_id: "01234567890",
    }),
    sampleChange,
  );
  await admin.commerce.subscription.revoke({ space_id: spaceId, id: subscriptionId, expected_updated_at: 10, reason: "fraud" });
  await admin.commerce.subscription.findHistory({ space_id: spaceId, id: subscriptionId, limit: 5 });
  await admin.commerce.subscription.findOrders({ space_id: spaceId, id: subscriptionId, limit: 5 });

  assert.deepEqual(
    calls.map((c) => `${c.method} ${c.url.pathname}`),
    [
      `POST /v1/spaces/${spaceId}/subscriptions/query`,
      `GET /v1/spaces/${spaceId}/subscriptions/${subscriptionId}`,
      `POST /v1/spaces/${spaceId}/subscriptions/assign`,
      `POST /v1/spaces/${spaceId}/subscriptions/${subscriptionId}/cancel`,
      `POST /v1/spaces/${spaceId}/subscriptions/${subscriptionId}/schedule-end`,
      `POST /v1/spaces/${spaceId}/subscriptions/${subscriptionId}/pause`,
      `POST /v1/spaces/${spaceId}/subscriptions/${subscriptionId}/resume`,
      `POST /v1/spaces/${spaceId}/subscriptions/${subscriptionId}/skip-next`,
      `POST /v1/spaces/${spaceId}/subscriptions/${subscriptionId}/payment-method`,
      `POST /v1/spaces/${spaceId}/subscriptions/${subscriptionId}/switch/review`,
      `POST /v1/spaces/${spaceId}/subscriptions/${subscriptionId}/switch`,
      `POST /v1/spaces/${spaceId}/subscriptions/${subscriptionId}/review-terms`,
      `POST /v1/spaces/${spaceId}/subscriptions/${subscriptionId}/change-terms`,
      `POST /v1/spaces/${spaceId}/subscriptions/${subscriptionId}/withdraw-terms`,
      `POST /v1/spaces/${spaceId}/subscriptions/${subscriptionId}/revoke`,
      `GET /v1/spaces/${spaceId}/subscriptions/${subscriptionId}/history`,
      `GET /v1/spaces/${spaceId}/subscriptions/${subscriptionId}/orders`,
    ],
  );
  assert.deepEqual(calls[0].body, { index: "subscriptions", access_offering_id: offeringId, status: "active" });
  assert.deepEqual(calls[2].body, assignment);
  assert.deepEqual(calls[9].body, { policy: operatorPolicy, expected_updated_at: 10, access_id: accessId, price_id: priceId });
  assert.deepEqual(calls[10].body.policy, operatorPolicy);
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
    cashier_tax_id: "01234567890",
  });
});

test("admin reviews and confirms the exact cancellation refund", async (context) => {
  const refund = { currency: "eur", amount: 1250 };
  const review = { settlement: "refund_unused", effective_at: 1000, refund };
  const calls = recordFetch(context, (call) => call.path.endsWith("/cancel/review") ? review : sampleDetail);
  const admin = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const base = { space_id: spaceId, id: subscriptionId };
  const body = { expected_updated_at: 10, horizon: { type: "immediate" }, settlement: "refund_unused" };
  const result = await admin.commerce.subscription.reviewCancellation({ ...base, ...body });
  assert.deepEqual(result, review);
  await admin.commerce.subscription.cancel({ ...base, ...body, expected_refund: result.refund });
  const path = `/v1/spaces/${spaceId}/subscriptions/${subscriptionId}/cancel`;
  assert.deepEqual(calls.map(({ method, url, body }) => [method, url.pathname, body]), [
    ["POST", `${path}/review`, body],
    ["POST", path, { ...body, expected_refund: refund }],
  ]);
});

test("client subscription lifecycle ensures session and calls client routes cleanly", async (context) => {
  const calls = recordFetch(context, (call) => {
    if (termsChange.test(call.path)) return sampleChange;
    if (call.path.endsWith("/switch-delivery-options/" + deliveryId)) {
      return { subscription: sampleSubscription, grant_version_id: grantVersionId, delivery_id: deliveryId, language: "en", currency: "eur", destination: { type: "delivery", address: { country: "US", street1: "1 Bryant Park" } }, offers: [] };
    }
    if (call.path.endsWith("/switch/review")) {
      return { policy: null, current_terms: { version, benefits: [] }, next_terms: { version, benefits: [] }, immediate_charge: null };
    }
    if (call.path.endsWith("/history") || call.path.endsWith("/orders") || call.path.endsWith("/query")) {
      return { items: [], cursor: null };
    }
    return sampleDetail;
  });

  const client = createArky({
    apiUrl: baseUrl,
    ...fixedIdFactories,
    sessionStorage: signedInStorage(identityId),
  });

  await client.commerce.subscription.find({ space_id: spaceId, index: "subscriptions" });
  await client.commerce.subscription.get({ space_id: spaceId, id: subscriptionId });
  assert.equal(typeof client.commerce.subscription.reviewCancellation, "function");
  await client.commerce.subscription.cancel({
    space_id: spaceId, id: subscriptionId, expected_updated_at: 10, horizon: { type: "period_end" },
    settlement: "refund_full", expected_refund: { currency: "eur", amount: 1250 },
  });
  assert.deepEqual(calls[2].body, {
    expected_updated_at: 10,
    horizon: { type: "period_end" },
    settlement: "refund_full",
    expected_refund: { currency: "eur", amount: 1250 },
  });
  await client.commerce.subscription.pause({
    space_id: spaceId,
    id: subscriptionId,
    expected_updated_at: 10,
    reason: "travel",
    resumes: { type: "at", at: 3_000_000 },
  });
  await client.commerce.subscription.resume({ space_id: spaceId, id: subscriptionId, expected_updated_at: 10 });
  await client.commerce.subscription.skipNext({ space_id: spaceId, id: subscriptionId, expected_updated_at: 10, occurrence_index: 1 });
  await client.commerce.subscription.selectPaymentMethod({
    space_id: spaceId,
    id: subscriptionId,
    expected_updated_at: 10,
    payment_method_id: paymentMethodId,
  });
  await client.commerce.subscription.reviewSwitch({
    policy: buyerPolicy,
    space_id: spaceId,
    id: subscriptionId,
    expected_updated_at: 10,
    access_id: accessId,
    price_id: priceId,
  });
  await client.commerce.subscription.switch({
    policy: buyerPolicy,
    space_id: spaceId,
    id: subscriptionId,
    expected_updated_at: 10,
    target_access_id: accessId,
    price_id: priceId,
  });
  assert.deepEqual(await client.commerce.subscription.reviewTerms({ space_id: spaceId, id: subscriptionId, ...ownTermsBody }), sampleChange);
  assert.deepEqual(await client.commerce.subscription.changeTerms({ space_id: spaceId, id: subscriptionId, ...ownTermsBody }), sampleChange);
  assert.deepEqual(
    await client.commerce.subscription.withdrawTerms({
      space_id: spaceId,
      id: subscriptionId,
      expected_updated_at: 10,
      reason: "Stays monthly.",
    }),
    sampleChange,
  );
  await client.commerce.subscription.findHistory({ space_id: spaceId, id: subscriptionId });
  await client.commerce.subscription.findOrders({ space_id: spaceId, id: subscriptionId });
  await client.commerce.subscription.getSwitchDeliveryOptions({
    policy: buyerPolicy,
    space_id: spaceId,
    id: subscriptionId,
    delivery_id: deliveryId,
    expected_updated_at: 10,
    grant_version_id: grantVersionId,
    language: "en",
    to_access_id: accessId,
    price_id: priceId,
  });

  assert.deepEqual(
    calls.map((c) => `${c.method} ${c.url.pathname}`),
    [
      `POST /v1/spaces/${spaceId}/subscriptions/query`,
      `GET /v1/spaces/${spaceId}/subscriptions/${subscriptionId}`,
      `POST /v1/spaces/${spaceId}/subscriptions/${subscriptionId}/cancel`,
      `POST /v1/spaces/${spaceId}/subscriptions/${subscriptionId}/pause`,
      `POST /v1/spaces/${spaceId}/subscriptions/${subscriptionId}/resume`,
      `POST /v1/spaces/${spaceId}/subscriptions/${subscriptionId}/skip-next`,
      `POST /v1/spaces/${spaceId}/subscriptions/${subscriptionId}/payment-method`,
      `POST /v1/spaces/${spaceId}/subscriptions/${subscriptionId}/switch/review`,
      `POST /v1/spaces/${spaceId}/subscriptions/${subscriptionId}/switch`,
      `POST /v1/spaces/${spaceId}/subscriptions/${subscriptionId}/review-terms`,
      `POST /v1/spaces/${spaceId}/subscriptions/${subscriptionId}/change-terms`,
      `POST /v1/spaces/${spaceId}/subscriptions/${subscriptionId}/withdraw-terms`,
      `GET /v1/spaces/${spaceId}/subscriptions/${subscriptionId}/history`,
      `GET /v1/spaces/${spaceId}/subscriptions/${subscriptionId}/orders`,
      `POST /v1/spaces/${spaceId}/subscriptions/${subscriptionId}/switch-delivery-options/${deliveryId}`,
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
  assert.deepEqual(calls[7].body.policy, buyerPolicy);
  assert.deepEqual(calls[8].body.policy, buyerPolicy);
  assert.deepEqual(calls[14].body.policy, buyerPolicy);
  assert.equal(calls[14].body.grant_version_id, grantVersionId);
  assert.equal(typeof client.commerce.subscription.scheduleEnd, "function");
  assert.equal(typeof client.commerce.cart.joinFreeSubscription, "function");
  assert.ok(salesChannelId && marketId);
});

test("the store's own terms actions call the client routes of the store's space", async (context) => {
  const calls = recordFetch(context, () => sampleChange);
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl: baseUrl, sessionStorage: signedInStorage(identityId) });
  assert.equal(typeof store.commerce.subscription.joinFree, "function");
  assert.equal("reviewCancellation" in store.commerce.subscription, false);

  await store.commerce.subscription.reviewTerms({ id: subscriptionId, ...ownTermsBody });
  await store.commerce.subscription.changeTerms({ id: subscriptionId, ...ownTermsBody });
  await store.commerce.subscription.withdrawTerms({ id: subscriptionId, expected_updated_at: 10, reason: "Stays monthly." });

  assert.deepEqual(
    calls.map((c) => `${c.method} ${c.url.pathname}`),
    [
      `POST /v1/spaces/${spaceId}/subscriptions/${subscriptionId}/review-terms`,
      `POST /v1/spaces/${spaceId}/subscriptions/${subscriptionId}/change-terms`,
      `POST /v1/spaces/${spaceId}/subscriptions/${subscriptionId}/withdraw-terms`,
    ],
  );
  assert.deepEqual(calls[0].body, ownTermsBody);
  assert.deepEqual(calls[2].body, { expected_updated_at: 10, reason: "Stays monthly." });
});

test("the client and the store read one grant version by id with the current keys of its access and access offering", async (context) => {
  const termsDetail = {
    version,
    benefits: [],
    access_offering_id: offeringId,
    access_offering: { id: offeringId, key: "coffee-plans" },
    access: { id: accessId, key: "monthly-milk" },
  };
  const calls = recordFetch(context, () => termsDetail);
  const client = createArky({
    apiUrl: baseUrl,
    ...fixedIdFactories,
    sessionStorage: signedInStorage(identityId),
  });
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl: baseUrl, sessionStorage: signedInStorage(identityId) });
  assert.equal(typeof store.commerce.subscription.joinFree, "function");
  assert.equal("reviewCancellation" in store.commerce.subscription, false);

  assert.deepEqual(
    await client.commerce.subscription.getTerms({ space_id: spaceId, id: subscriptionId, grant_version_id: grantVersionId }),
    termsDetail,
  );
  assert.deepEqual(await store.commerce.subscription.getTerms({ id: subscriptionId, grant_version_id: grantVersionId }), termsDetail);

  assert.deepEqual(
    calls.map((c) => `${c.method} ${c.url.pathname}`),
    [
      `GET /v1/spaces/${spaceId}/subscriptions/${subscriptionId}/terms/${grantVersionId}`,
      `GET /v1/spaces/${spaceId}/subscriptions/${subscriptionId}/terms/${grantVersionId}`,
    ],
  );
});
