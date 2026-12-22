import assert from "node:assert/strict";
import test from "node:test";

import { createArky } from "../dist/index.js";
import { apiUrl, errorResponse, fixedIdFactories, ids, storefrontIdentity, recordFetch, visitorStorage, visitorToken } from "./helpers/arky-fixtures.mjs";

const spaceId = "5d1e8b24-9c63-4a07-b2f5-8e3a6c0d9f41";
const otherSpaceId = "a7c3e915-2d48-4b6f-8e01-3f9b5d7c2a64";
const paymentId = ids.payment;
const refundId = "6e2a9d47-1b85-4c30-9f7e-2d4c8a1b5e93";
const money = { amount: 1200, currency: "eur" };
const application = {
  type: "commercial_credit",
  allocations: [{ order_credit_line_id: "allocation", amount: 1200 }],
};

function client() {
  return createArky({ apiUrl: apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
}

function payments() {
  return client().commerce.payment;
}

function refunds() {
  return client().commerce.paymentRefund;
}

test("payment query keeps native filters and its continuation on the named space, and an Order's payments are read through the Order", async (context) => {
  const calls = recordFetch(context, (call) => (call.path.includes("/orders/") ? [] : { items: [], cursor: null }));
  const filters = { status: "unknown", type: "monri_checkout", on_hold: true, updated_at_from: 5, sort_field: "updated_at", sort_direction: "asc", limit: 10, cursor: "next" };
  await payments().find({ space_id: spaceId, index: "payments", ...filters, order_ids: [ids.order, ids.otherOrder] });
  await payments().get({ space_id: otherSpaceId, id: paymentId });
  const orders = client().commerce.order;
  assert.deepEqual(await orders.findPayments({ space_id: spaceId, order_id: ids.order }), []);
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [
    ["POST", `/v1/spaces/${spaceId}/payments/query`],
    ["GET", `/v1/spaces/${otherSpaceId}/payments/${paymentId}`],
    ["GET", `/v1/spaces/${spaceId}/orders/${ids.order}/payments`],
  ]);
  assert.deepEqual(calls[0].body, { index: "payments", ...filters, order_ids: [ids.order, ids.otherOrder] });
});

test("recorded payments carry the app-picked id, the exact money and how it came, on the invoice they pay", async (context) => {
  const calls = recordFetch(context, () => ({ payments: [{ id: paymentId }], fiscal_receipts: [] }));
  const part = { id: paymentId, payment_option_id: ids.paymentOption, money, method: { type: "bank_transfer", received_on: "2026-11-14" }, reference: "Bank transfer 42" };
  await payments().record({ space_id: spaceId, order_id: ids.order, fiscal_device_id: null, payments: [part] });
  await payments().record({ space_id: spaceId, order_id: ids.order, fiscal_device_id: null, payments: [part], cashier_name: "Ana Kovač", cashier_tax_id: "01234567890" });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${spaceId}/orders/${ids.order}/payments`, { fiscal_device_id: null, payments: [part] }],
    ["POST", `/v1/spaces/${spaceId}/orders/${ids.order}/payments`, { fiscal_device_id: null, payments: [part], cashier_name: "Ana Kovač", cashier_tax_id: "01234567890" }],
  ]);
  for (const removed of ["createManual", "recordCollection", "voidCollection"]) assert.equal(removed in payments(), false, removed);
});

test("a refund is a record of its own on its payment: create, record receipts, cancel and resolve an unclear Monri refund", async (context) => {
  const calls = recordFetch(context, () => ({ id: paymentId }));
  const api = refunds();
  for (const removed of ["refund", "capture", "dispute"]) {
    assert.equal(removed in client().commerce, false, removed);
  }
  for (const removed of ["createRefund", "recordMadeRefund", "recordRefundReceipt", "cancelRefund", "resolveRefund", "allocateRefund"]) {
    assert.equal(removed in payments(), false, removed);
  }
  await api.create({ space_id: spaceId, payment_id: paymentId, id: refundId, money, reason: "buyer_request", application, notify_buyer: true });
  await api.recordReceipt({ space_id: spaceId, payment_id: paymentId, refund_id: refundId, expected_updated_at: 2, receipt: { type: "sent", reference: "SEPA-1", method: { type: "bank_transfer" } } });
  await api.cancel({ space_id: spaceId, payment_id: paymentId, refund_id: refundId, expected_updated_at: 3 });
  await api.resolve({ space_id: spaceId, payment_id: paymentId, refund_id: refundId, expected_updated_at: 4, outcome: { type: "made", transaction_id: "18446744073709551615" } });
  const base = `/v1/spaces/${spaceId}/payments/${paymentId}/refunds`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", base, { id: refundId, money, reason: "buyer_request", application, notify_buyer: true }],
    ["POST", `${base}/${refundId}/receipts`, { expected_updated_at: 2, receipt: { type: "sent", reference: "SEPA-1", method: { type: "bank_transfer" } } }],
    ["POST", `${base}/${refundId}/cancel`, { expected_updated_at: 3 }],
    ["POST", `${base}/${refundId}/resolve`, { expected_updated_at: 4, outcome: { type: "made", transaction_id: "18446744073709551615" } }],
  ]);
});

test("an unclear charge, a hold and a void each name the payment and its version, and nothing cancels a payment any more", async (context) => {
  const calls = recordFetch(context, () => ({ id: paymentId }));
  const api = payments();
  await api.resolveCharge({ space_id: spaceId, payment_id: paymentId, expected_updated_at: 5, outcome: { type: "not_made" } });
  await api.resolveHold({ space_id: spaceId, payment_id: paymentId, expected_updated_at: 6, hold_id: "native-hold", note: "Reviewed original provider evidence" });
  await api.void({ space_id: spaceId, payment_id: paymentId, expected_updated_at: 7, reason: "Recorded twice" });
  const base = `/v1/spaces/${spaceId}/payments/${paymentId}`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${base}/resolve-charge`, { expected_updated_at: 5, outcome: { type: "not_made" } }],
    ["POST", `${base}/resolve-hold`, { expected_updated_at: 6, hold_id: "native-hold", note: "Reviewed original provider evidence" }],
    ["POST", `${base}/void`, { expected_updated_at: 7, reason: "Recorded twice" }],
  ]);
  assert.equal(typeof api.cancel, "function");
  assert.equal(typeof api.dismissIncoming, "function");
});

test("money commands refuse an invented id or space before any request", async (context) => {
  const calls = recordFetch(context, () => ({ id: paymentId }));
  const api = payments();
  const cases = [
    [() => api.record({ space_id: spaceId, order_id: ids.order, fiscal_device_id: null, payments: [{ id: "payment", payment_option_id: ids.paymentOption, money, method: { type: "cash" }, reference: null }] }), "The payment id must be a canonical UUID v4 picked by the app"],
    [() => refunds().create({ space_id: spaceId, payment_id: paymentId, id: refundId.toUpperCase(), money, reason: "other", application, notify_buyer: false }), "The refund id must be a canonical UUID v4 picked by the app"],
    [() => api.void({ space_id: "space", payment_id: paymentId, expected_updated_at: 1, reason: "Wrong" }), "A Space target must be an explicit canonical UUID-v4"],
  ];
  for (const [call, message] of cases) await assert.rejects(async () => call(), { name: "TypeError", message });
  assert.equal(calls.length, 0);
});

test("a refused money command is propagated once with its code and never retried", async (context) => {
  for (const status of [403, 409, 422, 503]) {
    const calls = recordFetch(context, () => errorResponse(status, "PAYMENT.REFUSED", "Refused"));
    await assert.rejects(refunds().create({ space_id: spaceId, payment_id: paymentId, id: refundId, money, reason: "duplicate", application, notify_buyer: false }), (error) => error.statusCode === status && error.code === "PAYMENT.REFUSED");
    assert.equal(calls.length, 1);
    context.mock.restoreAll();
  }
});

test("only incoming payment jobs past their retry budget can be listed and retried on the same page", async (context) => {
  const item = { type: "monri", payment_option_id: ids.paymentOption, job_id: "job-42", received_at: 4, budget_started_at: 9, attempts: 5 };
  const page = { items: [item], cursor: "later" };
  const calls = recordFetch(context, (call) => call.method === "GET" ? page : { success: true });
  const request = { space_id: spaceId, cursor: "next" };
  assert.deepEqual(await payments().findIncoming({ ...request, status: "review" }), page);
  const retry = { ...request, job_id: item.job_id, payment_option_id: item.payment_option_id, expected_budget_started_at: item.budget_started_at };
  assert.deepEqual(await payments().retryIncoming({ ...retry, resolution: "ignore" }), { success: true });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `/v1/spaces/${spaceId}/incoming-payments`, { cursor: "next" }, null],
    ["POST", `/v1/spaces/${spaceId}/incoming-payments/retry`, {}, { cursor: "next", job_id: "job-42", payment_option_id: ids.paymentOption, expected_budget_started_at: 9 }],
  ]);
});

test("a stale incoming payment retry returns the conflict without a second command", async (context) => {
  const calls = recordFetch(context, () => errorResponse(409, "CONFLICT", "The job changed"));
  await assert.rejects(
    payments().retryIncoming({ space_id: spaceId, job_id: "job-42", payment_option_id: ids.paymentOption, expected_budget_started_at: 9 }),
    (error) => error.statusCode === 409,
  );
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].body, { job_id: "job-42", payment_option_id: ids.paymentOption, expected_budget_started_at: 9 });
});

test("a refund made in Monri's back office is recorded under the app's refund id with its transaction", async (context) => {
  const calls = recordFetch(context, () => ({ id: paymentId }));
  const request = { space_id: spaceId, payment_id: paymentId, id: refundId, money, reason: "buyer_request", application, notify_buyer: true, transaction_id: "monri-refund-42", cashier_name: "Ana Kovač", cashier_tax_id: "01234567890" };
  const before = structuredClone(request);
  assert.deepEqual(await refunds().recordMade(request), { id: paymentId });
  assert.deepEqual(request, before);
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `/v1/spaces/${spaceId}/payments/${paymentId}/refunds/made`, {}, { id: refundId, money, reason: "buyer_request", application, notify_buyer: true, transaction_id: "monri-refund-42", cashier_name: "Ana Kovač", cashier_tax_id: "01234567890" }],
  ]);
  for (const id of [undefined, "refund-1", refundId.toUpperCase()]) {
    await assert.rejects(async () => refunds().recordMade({ ...request, id }), {
      name: "TypeError",
      message: "The refund id must be a canonical UUID v4 picked by the app",
    });
  }
  await assert.rejects(async () => refunds().recordMade({ ...request, space_id: "space/one" }), TypeError);
  assert.equal(calls.length, 1);
});

test("a buyer reads their own order's payments through client routes", async (context) => {
  const calls = recordFetch(context, (call) => call.path.endsWith("/payments") ? [] : { id: paymentId });
  const orders = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() }).commerce.order;
  await orders.findPayments({ space_id: storefrontIdentity.spaceId, order_id: ids.order });
  await orders.getPayment({ space_id: storefrontIdentity.spaceId, order_id: ids.order, payment_id: paymentId });
  await orders.resumePayment({ space_id: storefrontIdentity.spaceId, order_id: ids.order });
  const clientBase = `/v1/spaces/${storefrontIdentity.spaceId}`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["GET", `${clientBase}/orders/${ids.order}/payments`, null],
    ["GET", `${clientBase}/orders/${ids.order}/payments/${paymentId}`, null],
    ["POST", `${clientBase}/orders/${ids.order}/payment-action`, null],
  ]);
  for (const call of calls) assert.equal(call.headers.get("authorization"), `Bearer ${visitorToken}`);
});
