import assert from "node:assert/strict";
import test from "node:test";
import { createArky, paymentAmounts } from "../dist/index.js";
import { fixedIdFactories, ids, recordFetch, visitorStorage } from "./helpers/arky-fixtures.mjs";

const SPACE_ID = "d2a64f1b-8c37-4e59-b0a1-6f3e9c7d2b84";

test("payment reads keep the Server's status and a recorded payment's method, reference and cashier exactly as answered", async (context) => {
  const recorded = {
    id: ids.payment,
    space_id: SPACE_ID,
    order_id: "172454c6-6cbf-407f-9b65-8095860793d9",
    payment_option_id: "fa518caa-5597-4f10-aad6-8b0a771b9260",
    payment_option_key: "desk",
    money: { amount: 1500, currency: "eur" },
    type: {
      type: "recorded",
      method: { type: "bank_transfer", received_on: "2026-11-14" },
      reference: { type: "text", text: "Transfer 7" },
      cashier: { type: "identity", identity_id: ids.member },
      status: { type: "active" },
    },
    holds: [],
    refunds: [],
    status: "paid",
    created_at: 100,
    updated_at: 100,
  };
  const voided = {
    ...recorded,
    type: { ...recorded.type, status: { type: "voided", reason: "Wrong order", at: 200 } },
    status: "voided",
    updated_at: 200,
  };
  const returned = [recorded, voided];
  const calls = recordFetch(context, () => returned.shift());
  const api = createArky({
    apiUrl: "https://financial.example.test",
    apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA",
  }).commerce.payment;
  const before = await api.get({ space_id: SPACE_ID, id: ids.payment });
  const after = await api.get({ space_id: SPACE_ID, id: ids.payment });
  assert.deepEqual(before, recorded);
  assert.deepEqual(after, voided);
  assert.equal(after.status, "voided");
  assert.deepEqual(
    calls.map((call) => [call.method, call.path]),
    [
      ["GET", `/v1/spaces/${SPACE_ID}/payments/${ids.payment}`],
      ["GET", `/v1/spaces/${SPACE_ID}/payments/${ids.payment}`],
    ],
  );
});

test("payment discovery keeps combined scope, status, ordering and opaque continuations; a payment is read with its refunds and holds its disputes", async (context) => {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    const body = init.body ? JSON.parse(String(init.body)) : null;
    calls.push({ url: new URL(url), method: init.method || "GET", body });
    return Response.json(
      new URL(url).pathname.endsWith("/query") && calls.length === 1
        ? { items: [], cursor: "next-page+/=" }
        : [],
    );
  });
  const client = createArky({
    apiUrl: "https://financial.example.test",
    apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA",
  });
  const filter = {
    order_ids: [ids.order],
    status: "unknown",
    type: "recorded",
    on_hold: true,
    created_at_from: 1,
    created_at_to: 9,
    method: "cash",
    cashier_identity_id: ids.member,
    location_id: ids.companyLocation,
    updated_at_from: 5,
    sort_field: "updated_at",
    sort_direction: "asc",
    limit: 25,
    cursor: "opaque+/= č",
  };
  assert.deepEqual(
    await client.commerce.payment.find({ space_id: SPACE_ID, index: "payments", ...filter }),
    { items: [], cursor: "next-page+/=" },
  );
  assert.equal(calls[0].method, "POST");
  assert.equal(calls[0].url.pathname, `/v1/spaces/${SPACE_ID}/payments/query`);
  assert.deepEqual(calls[0].body, { index: "payments", ...filter });
  await client.commerce.order.findPayments({
    space_id: SPACE_ID,
    order_id: "order/a",
  });
  await client.commerce.order.getPayment({
    space_id: SPACE_ID,
    order_id: "order/a",
    payment_id: "payment/b",
  });
  await client.commerce.order.getFinancialSummary({
    space_id: SPACE_ID,
    id: "order/a",
  });
  assert.deepEqual(
    calls
      .slice(1)
      .map((call) => [call.method, call.url.pathname, call.url.search]),
    [
      ["GET", `/v1/spaces/${SPACE_ID}/orders/order%2Fa/payments`, ""],
      [
        "GET",
        `/v1/spaces/${SPACE_ID}/orders/order%2Fa/payments/payment%2Fb`,
        "",
      ],
      ["GET", `/v1/spaces/${SPACE_ID}/orders/order%2Fa/financial-summary`, ""],
    ],
  );
  for (const removed of ["refund", "dispute", "paymentDispute", "capture"])
    assert.equal(removed in client.commerce, false, removed);
  for (const removed of [
    "createManual", "recordCollection", "voidCollection",
    "createRefund", "recordMadeRefund", "recordRefundReceipt", "cancelRefund", "resolveRefund", "allocateRefund",
  ])
    assert.equal(removed in client.commerce.payment, false, removed);
});

test("a list reads its Orders' financial summaries in one GET that names the Orders as one JSON id list", async (context) => {
  const orderIds = [
    "172454c6-6cbf-407f-9b65-8095860793d9",
    "5b8e2f14-7c39-4a06-9d1e-3f6a8c2b7d40",
  ];
  const summary = {
    currency: "eur",
    total: 1000,
    active_credit: 0,
    due: 1000,
    paid: 600,
    refunded: 0,
    refund_pending: 0,
    disputed: 0,
    net_paid: 600,
    outstanding: 400,
    excess: 0,
    concerns: [{ type: "payment_hold", payment_id: ids.payment }],
  };
  const answer = orderIds.map((order_id) => ({ order_id, summary }));
  const calls = recordFetch(context, () => answer);
  const api = createArky({
    apiUrl: "https://financial.example.test",
    apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA",
  }).commerce.order;
  const request = { space_id: SPACE_ID, order_ids: orderIds };
  const original = structuredClone(request);
  assert.deepEqual(await api.findFinancialSummaries(request), answer);
  assert.deepEqual(request, original);
  assert.deepEqual(
    calls.map(({ method, path, query, body }) => [method, path, query, body]),
    [
      [
        "GET",
        `/v1/spaces/${SPACE_ID}/orders/financial-summaries`,
        { order_ids: JSON.stringify(orderIds) },
        null,
      ],
    ],
  );
  await assert.rejects(
    async () => api.findFinancialSummaries({ space_id: "space", order_ids: orderIds }),
    {
      name: "TypeError",
      message: "A Space target must be an explicit canonical UUID-v4",
    },
  );
  assert.equal(calls.length, 1);
});

test("a buyer reads an order's payments on the client by the space, order and payment ids only", async (context) => {
  const clientSpaceId = "5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19";
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ url: new URL(url), method: init.method || "GET" });
    return Response.json([]);
  });
  const client = createArky({
    ...fixedIdFactories,
    apiUrl: "https://financial.example.test",
    sessionStorage: visitorStorage(),
  });
  await client.commerce.order.findPayments({
    space_id: clientSpaceId,
    order_id: "order/a",
  });
  await client.commerce.order.getPayment({
    space_id: clientSpaceId,
    order_id: "order/a",
    payment_id: "payment/b",
  });
  assert.deepEqual(
    calls.map((call) => [call.method, call.url.pathname, call.url.search]),
    [
      ["GET", `/v1/spaces/${clientSpaceId}/orders/order%2Fa/payments`, ""],
      ["GET", `/v1/spaces/${clientSpaceId}/orders/order%2Fa/payments/payment%2Fb`, ""],
    ],
  );
});

test("a buyer's copy of a recorded refund keeps how the money went back, on a sent and on a returned refund", async (context) => {
  const byBankTransfer = { type: "sent", sent: { recorded_at: 1763240000000, method: { type: "bank_transfer" } } };
  const inCash = { type: "sent", sent: { recorded_at: 1763240000500, method: { type: "cash" } } };
  const bounced = {
    type: "returned",
    sent: { recorded_at: 1763240001000, method: { type: "card" } },
    returned: { recorded_at: 1763250000000 },
  };
  const refund = (id, amount, status) => ({
    id,
    space_id: ids.space,
    order_id: ids.order,
    payment_id: ids.payment,
    money: { amount, currency: "eur" },
    type: { type: "recorded", status },
    created_at: 1763239000000,
    updated_at: 1763250000000,
  });
  const payment = {
    id: ids.payment,
    space_id: ids.space,
    order_id: ids.order,
    payment_option_id: ids.paymentOption,
    payment_option_key: "desk",
    money: { amount: 1500, currency: "eur" },
    type: {
      type: "recorded",
      method: { type: "cash" },
      status: { type: "active" },
    },
    holds: [],
    refunds: [
      refund("6e2a9d47-1b85-4c30-9f7e-2d4c8a1b5e93", 500, byBankTransfer),
      refund("2d8f4b61-9c37-4e05-a1b8-5f3c7e9d0a26", 300, inCash),
      refund("9a4c1e85-3f62-4d97-b0e3-7c5a2d8f1b49", 200, bounced),
    ],
    status: "paid",
    created_at: 1763230000000,
    updated_at: 1763250000000,
  };
  const paths = [];
  context.mock.method(globalThis, "fetch", async (url) => {
    const path = new URL(url).pathname;
    paths.push(path);
    return Response.json(path.endsWith("/payments") ? [payment] : payment);
  });
  const client = createArky({
    ...fixedIdFactories,
    apiUrl: "https://financial.example.test",
    sessionStorage: visitorStorage(),
  });
  const listed = await client.commerce.order.findPayments({ space_id: ids.space, order_id: ids.order });
  const read = await client.commerce.order.getPayment({ space_id: ids.space, order_id: ids.order, payment_id: ids.payment });
  assert.deepEqual(listed, [payment]);
  assert.deepEqual(read, payment);
  assert.deepEqual(read.refunds.map((each) => each.type.status), [byBankTransfer, inCash, bounced]);
  assert.deepEqual(read.refunds[2].type.status.sent.method, { type: "card" });
  assert.equal("method" in read.refunds[2].type.status.returned, false);
  assert.deepEqual(paymentAmounts([read]), { paid: 1500, refunded: 800, refund_pending: 0, disputed: 0, net_paid: 700 });
  assert.deepEqual(paths, [`/v1/spaces/${ids.space}/orders/${ids.order}/payments`, `/v1/spaces/${ids.space}/orders/${ids.order}/payments/${ids.payment}`]);
});

test("financial list failures are errors, not empty pages or replacement money commands", async (context) => {
  const methods = [];
  context.mock.method(globalThis, "fetch", async (_url, init = {}) => {
    methods.push(init.method || "GET");
    return Response.json(
      { message: "Discovery unavailable", status_code: 409 },
      { status: 409 },
    );
  });
  const client = createArky({
    apiUrl: "https://financial.example.test",
    apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA",
  });
  await assert.rejects(
    client.commerce.payment.find({ space_id: SPACE_ID, index: "payments" }),
    (error) => error.statusCode === 409,
  );
  await assert.rejects(
    client.jobs.find({ space_id: SPACE_ID, type: "incoming_payment" }),
    (error) => error.statusCode === 409,
  );
  assert.deepEqual(methods, ["POST", "GET"]);
  for (const read of [
    () => client.commerce.payment.find({ space_id: "", index: "payments" }),
    () => client.jobs.find({ type: "incoming_payment" }),
  ]) {
    await assert.rejects(async () => read(), {
      name: "TypeError",
      message: "A Space target must be an explicit canonical UUID-v4",
    });
  }
  assert.deepEqual(methods, ["POST", "GET"]);
});

test("payment voids and whole-refund receipts carry only their existing identities and versioned facts", async (context) => {
  const calls = recordFetch(context, () => ({ id: ids.payment }));
  const { payment, paymentRefund } = createArky({
    apiUrl: "https://financial.example.test",
    apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA",
  }).commerce;
  const refundId = "6e2a9d47-1b85-4c30-9f7e-2d4c8a1b5e93";
  const application = {
    type: "excess_collection",
    reason: "Duplicate transfer",
  };
  const request = {
    space_id: SPACE_ID,
    payment_id: ids.payment,
    id: refundId,
    money: { amount: 1200, currency: "eur" },
    reason: "duplicate",
    application,
    notify_party: false,
  };
  const original = structuredClone(request);
  await paymentRefund.create(request);
  await paymentRefund.create(request);
  await paymentRefund.recordOutcome({
    space_id: SPACE_ID,
    payment_id: ids.payment,
    refund_id: refundId,
    expected_updated_at: 8,
    receipt: {
      type: "sent",
      reference: "Bank payout 1",
      method: { type: "bank_transfer", reference: "Bank payout 1", sent_on: "2027-01-01" },
      place_of_sale: { type: "none" },
      money: request.money,
      allocations: [],
      sent_id: "retired",
    },
    id: "retired-receipt",
  });
  await paymentRefund.recordOutcome({
    space_id: SPACE_ID,
    payment_id: ids.payment,
    refund_id: refundId,
    expected_updated_at: 9,
    receipt: { type: "returned", reference: "Bank return 1", returned_on: "2027-01-02", method: { type: "cash" } },
  });
  await payment.void({
    space_id: SPACE_ID,
    payment_id: ids.payment,
    expected_updated_at: 10,
    reason: "Mistyped transfer",
    id: "unrelated",
  });
  assert.deepEqual(request, original);
  const base = `/v1/spaces/${SPACE_ID}/payments/${ids.payment}`;
  const body = {
    id: refundId,
    money: request.money,
    reason: "duplicate",
    application,
    notify_party: false,
  };
  assert.deepEqual(
    calls.map(({ method, path, body }) => [method, path, body]),
    [
      ["POST", `${base}/refunds`, body],
      ["POST", `${base}/refunds`, body],
      [
        "POST",
        `${base}/refunds/${refundId}/receipts`,
        {
          expected_updated_at: 8,
          receipt: { type: "sent", method: { type: "bank_transfer", reference: "Bank payout 1", sent_on: "2027-01-01" }, place_of_sale: { type: "none" } },
        },
      ],
      [
        "POST",
        `${base}/refunds/${refundId}/receipts`,
        {
          expected_updated_at: 9,
          receipt: { type: "returned", reference: "Bank return 1", returned_on: "2027-01-02" },
        },
      ],
      [
        "POST",
        `${base}/void`,
        { expected_updated_at: 10, reason: "Mistyped transfer" },
      ],
    ],
  );
});

test("hold resolution names the retained hold and leaves recorded history intact in SDK reads", async (context) => {
  const holdId = "531b79f6-86d4-48cd-a241-73b7f16256b6";
  const payment = {
    id: ids.payment,
    space_id: SPACE_ID,
    order_id: ids.order,
    payment_option_id: ids.paymentOption,
    payment_option_key: "desk",
    money: { amount: 1200, currency: "eur" },
    type: {
      type: "recorded",
      method: { type: "bank_transfer", received_on: "2026-11-01" },
      reference: { type: "text", text: "Original typo" },
      cashier: { type: "identity", identity_id: ids.member },
      status: { type: "voided", reason: "Wrong transfer", at: 2 },
    },
    holds: [
      {
        id: holdId,
        reason: { type: "money_after_end" },
        opened_at: 3,
        status: { type: "resolved", note: "Matched and returned", at: 5 },
      },
    ],
    refunds: [
      {
        id: "6e2a9d47-1b85-4c30-9f7e-2d4c8a1b5e93",
        space_id: SPACE_ID,
        order_id: ids.order,
        payment_id: ids.payment,
        money: { amount: 1200, currency: "eur" },
        type: {
          type: "recorded",
          request: {
            cashier: { type: "none" },
            reason: "duplicate",
            application: { type: "excess_collection", reason: "Duplicate transfer" },
            notify_party: true,
          },
          status: {
            type: "returned",
            sent: { reference: { type: "text", text: "Payout 1" }, recorded_at: 3, method: { type: "bank_transfer" } },
            returned: { reference: "Return 1", recorded_at: 4 },
          },
        },
        created_at: 2,
        updated_at: 4,
      },
    ],
    status: "voided",
    created_at: 1,
    updated_at: 5,
  };
  const calls = recordFetch(context, () => payment);
  const api = createArky({
    apiUrl: "https://financial.example.test",
    apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA",
  }).commerce.payment;
  const request = {
    space_id: SPACE_ID,
    payment_id: ids.payment,
    expected_updated_at: 4,
    hold_id: holdId,
    note: "Matched and returned",
    index: 0,
  };
  assert.deepEqual(await api.resolveHold(request), payment);
  assert.deepEqual(
    await api.get({ space_id: SPACE_ID, id: ids.payment }),
    payment,
  );
  assert.deepEqual(calls[0].body, {
    expected_updated_at: 4,
    hold_id: holdId,
    note: "Matched and returned",
  });
  assert.equal(
    calls[0].path,
    `/v1/spaces/${SPACE_ID}/payments/${ids.payment}/resolve-hold`,
  );
  assert.equal(calls[1].method, "GET");
  const read = await api.get({ space_id: SPACE_ID, id: ids.payment });
  assert.deepEqual(read.refunds[0].type.status.sent, { reference: { type: "text", text: "Payout 1" }, recorded_at: 3, method: { type: "bank_transfer" } });
  assert.deepEqual(read.refunds[0].type.status.returned, { reference: "Return 1", recorded_at: 4 });
});

test("a buyer reads the payments of several of her Orders in one request, with no Order token", async (context) => {
  const answer = [{ order_id: ids.order, payments: [] }];
  const calls = recordFetch(context, () => answer);
  const store = createArky({ ...fixedIdFactories, apiUrl: "https://financial.example.test", sessionStorage: visitorStorage() });
  assert.deepEqual(await store.commerce.order.findOrdersPayments({ space_id: SPACE_ID, order_ids: [ids.order, ids.otherOrder] }), answer);
  assert.deepEqual(calls.map(({ method, path, query }) => [method, path, query]), [
    ["GET", `/v1/spaces/${SPACE_ID}/order-payments`, { order_ids: JSON.stringify([ids.order, ids.otherOrder]) }],
  ]);
  assert.equal(calls[0].headers.get("x-arky-order-token"), null);
});
