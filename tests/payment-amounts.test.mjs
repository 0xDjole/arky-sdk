import assert from "node:assert/strict";
import test from "node:test";

import { disputeWithdrawnAmount, paymentAmounts, refundAmounts } from "../dist/index.js";
import { paymentAmounts as utilsPaymentAmounts } from "../dist/utils.js";
import { ids } from "./helpers/arky-fixtures.mjs";

const eur = (amount) => ({ amount, currency: "eur" });

function payment(id, amount, type, refunds = []) {
  return { id, space_id: ids.space, order_id: ids.order, payment_option_id: ids.paymentOption, payment_option_key: "desk", money: eur(amount), type, holds: [], refunds, status: "paid", created_at: 1, updated_at: 1 };
}

function refund(payment_id, id, amount, type) {
  return { id, space_id: ids.space, order_id: ids.order, payment_id, money: eur(amount), type, created_at: 1, updated_at: 1 };
}

const unallocated = { type: "stripe_dashboard", reason: { type: "none" }, allocation: { type: "unallocated" } };
const request = {
  cashier: { type: "named", name: "Ana", tax_id: { type: "none" } },
  reason: "buyer_request",
  application: { type: "excess_collection", reason: "Paid twice" },
  notify_buyer: false,
};
const error = { type: "unknown_outcome", message: "Timed out", answer: { type: "none" }, at: 1 };

const stripe = payment(ids.payment, 5000, {
  type: "stripe_checkout",
  return_url: "https://shop.example.test",
  expires_at: 1,
  status: { type: "paid", stripe_payment_intent_id: "pi_1", stripe_charge_id: "ch_1", amount: 5000 },
  disputes: [
    {
      id: "d1",
      stripe_dispute_id: "dp_1",
      money: eur(700),
      reason: "fraudulent",
      status: { type: "under_review" },
      balance_changes: [
        { type: "withdrawn", balance_transaction_id: "txn_2", money: eur(700) },
        { type: "reinstated", balance_transaction_id: "txn_3", money: eur(200) },
        { type: "fee", balance_transaction_id: "txn_4", money: eur(15) },
      ],
      created_at: 1,
    },
  ],
}, [
  refund(ids.payment, "r1", 1000, { ...unallocated, status: { type: "succeeded", stripe_refund_id: "re_1", balance_transaction_id: "txn_1" } }),
  refund(ids.payment, "r2", 500, { ...unallocated, status: { type: "pending", stripe_refund_id: "re_2" } }),
  refund(ids.payment, "r3", 300, { ...unallocated, status: { type: "failed", stripe_refund_id: "re_3" } }),
]);

const monri = payment(ids.otherOrder, 2000, {
  type: "monri_card",
  payment_method_id: ids.otherPaymentOption,
  accepted_at: 1,
  purpose: "renewal",
  status: { type: "confirmed_made", transaction_id: "9" },
}, [
  refund(ids.otherOrder, "m1", 400, { type: "monri", request, status: { type: "succeeded", transaction: { transaction_id: "10", amount: 350, response_code: "0000", created_at: 1 } } }),
  refund(ids.otherOrder, "m2", 100, { type: "monri", request, status: { type: "confirmed_made", transaction_id: "11" } }),
  refund(ids.otherOrder, "m3", 50, { type: "monri", request, status: { type: "sending" } }),
]);

const sent = { reference: "cash", recorded_at: 1, method: { type: "cash" } };
const cash = payment(ids.credit, 1000, {
  type: "recorded",
  method: { type: "cash" },
  reference: { type: "none" },
  cashier: { type: "identity", identity_id: ids.member },
  status: { type: "active" },
}, [
  refund(ids.credit, "x1", 200, { type: "recorded", request, status: { type: "sent", sent } }),
  refund(ids.credit, "x2", 100, { type: "recorded", request, status: { type: "requested" } }),
  refund(ids.credit, "x3", 50, { type: "recorded", request, status: { type: "returned", sent, returned: { reference: "cash", recorded_at: 1 } } }),
]);
const voidedCard = {
  ...payment(ids.line, 500, {
    type: "recorded",
    method: { type: "card" },
    reference: { type: "text", text: "Terminal slip 7" },
    cashier: { type: "none" },
    status: { type: "voided", reason: "Wrong", at: 2 },
  }),
  status: "voided",
};

test("paymentAmounts adds up paid, refunded, pending refunds and disputes the way Arky's order summary does", () => {
  assert.deepEqual(paymentAmounts([stripe, monri, cash, voidedCard]), { paid: 8000, refunded: 1650, refund_pending: 650, disputed: 500, net_paid: 5850 });
  assert.deepEqual(paymentAmounts([stripe]), { paid: 5000, refunded: 1000, refund_pending: 500, disputed: 500, net_paid: 3500 });
  assert.deepEqual(utilsPaymentAmounts([]), { paid: 0, refunded: 0, refund_pending: 0, disputed: 0, net_paid: 0 });
  assert.throws(() => paymentAmounts([stripe, { ...cash, order_id: ids.otherOrder }]), TypeError);
  assert.throws(() => paymentAmounts([stripe, { ...cash, money: { amount: 3000, currency: "bam" } }]), TypeError);
});

function disputedCheckout(money, dispute) {
  return {
    ...payment(ids.payment, money.amount, {
      type: "stripe_checkout",
      return_url: "https://shop.example.test",
      expires_at: 1,
      status: { type: "paid", stripe_payment_intent_id: "pi_9", stripe_charge_id: "ch_9", amount: money.amount },
      disputes: [dispute],
    }),
    money,
  };
}

function dispute(money, balanceChanges) {
  return { id: "d9", stripe_dispute_id: "dp_9", money, reason: "fraudulent", status: { type: "under_review" }, balance_changes: balanceChanges, created_at: 1 };
}

test("a reinstatement nets against its withdrawal", () => {
  const partly = dispute(eur(100), [
    { type: "withdrawn", balance_transaction_id: "txn_9", money: eur(100) },
    { type: "reinstated", balance_transaction_id: "txn_10", money: eur(60) },
  ]);
  assert.equal(disputeWithdrawnAmount(partly), 40);
  assert.equal(paymentAmounts([disputedCheckout(eur(5000), partly)]).disputed, 40);
});

test("a withdrawal in another currency counts as the dispute's amount", () => {
  const usd = (amount) => ({ amount, currency: "usd" });
  const converted = dispute(usd(10000), [{ type: "withdrawn", balance_transaction_id: "txn_11", money: eur(9215) }]);
  assert.equal(disputeWithdrawnAmount(converted), 10000);
  assert.equal(paymentAmounts([disputedCheckout(usd(10000), converted)]).disputed, 10000);
});

test("refundAmounts reads each refund row by its own type, the way paymentAmounts counts them", () => {
  assert.deepEqual(stripe.refunds.map(refundAmounts), [{ refunded: 1000, pending: 0 }, { refunded: 0, pending: 500 }, { refunded: 0, pending: 0 }]);
  assert.deepEqual(monri.refunds.map(refundAmounts), [{ refunded: 350, pending: 0 }, { refunded: 100, pending: 0 }, { refunded: 0, pending: 50 }]);
});

test("a Stripe refund a person confirmed as made counts as refunded, and one without an answer yet counts as pending", () => {
  const amounts = [
    { type: "requested" },
    { type: "sending" },
    { type: "unknown_before_id", error, retry_at: 5 },
    { type: "unknown_before_id_exhausted", error },
    { type: "unknown", stripe_refund_id: "re_9", error, retry_at: 5 },
    { type: "confirmed_made", stripe_refund_id: "re_9" },
    { type: "confirmed_not_made" },
    { type: "refused", error },
    { type: "not_sent", error },
    { type: "cancelled", stripe_refund_id: "re_9" },
    { type: "returned", stripe_refund_id: "re_9", balance_transaction_id: "txn_9", failure_balance_transaction_id: "txn_10" },
  ].map((status) => refundAmounts(refund(ids.payment, "r9", 100, { type: "stripe", request, status })));
  const pending = { refunded: 0, pending: 100 };
  const nothing = { refunded: 0, pending: 0 };
  assert.deepEqual(amounts, [pending, pending, pending, pending, pending, { refunded: 100, pending: 0 }, nothing, nothing, nothing, nothing, nothing]);
});

test("a recorded payment counts its whole money while active and nothing once voided", () => {
  assert.deepEqual(paymentAmounts([cash]), { paid: 1000, refunded: 200, refund_pending: 100, disputed: 0, net_paid: 800 });
  assert.deepEqual(paymentAmounts([voidedCard]), { paid: 0, refunded: 0, refund_pending: 0, disputed: 0, net_paid: 0 });
  assert.deepEqual(cash.refunds.map(refundAmounts), [{ refunded: 200, pending: 0 }, { refunded: 0, pending: 100 }, { refunded: 0, pending: 0 }]);
});

test("a staff payment adds up the same way, and a refund paid out in cash against an identity document counts once it is sent", () => {
  const identityDocument = { type: "cash_with_identity_document", document_type: "id_card", number: "0123456789" };
  const paidOut = (reference) => ({ reference, recorded_at: 2, method: identityDocument });
  const staffCash = {
    ...payment(ids.payment, 3000, {
      type: "recorded",
      method: { type: "cash" },
      reference: { type: "none" },
      cashier: { type: "identity", identity_id: ids.member },
      status: { type: "active" },
    }, [
      refund(ids.payment, "s1", 700, { type: "recorded", request, status: { type: "sent", sent: paidOut("Payout 7") } }),
      refund(ids.payment, "s2", 300, { type: "recorded", request, status: { type: "requested" } }),
      refund(ids.payment, "s3", 200, { type: "recorded", request, status: { type: "returned", sent: paidOut("Payout 8"), returned: { reference: "Came back", recorded_at: 3 } } }),
    ]),
    void: { type: "refunded" },
  };
  assert.deepEqual(paymentAmounts([staffCash]), { paid: 3000, refunded: 700, refund_pending: 300, disputed: 0, net_paid: 2300 });
  assert.deepEqual(utilsPaymentAmounts([staffCash]), paymentAmounts([staffCash]));
  assert.deepEqual(staffCash.refunds.map(refundAmounts), [{ refunded: 700, pending: 0 }, { refunded: 0, pending: 300 }, { refunded: 0, pending: 0 }]);
});

test("a card charge or a Monri page a person confirmed as made counts as paid, the way Arky counts it", () => {
  const card = payment(ids.payment, 1200, {
    type: "stripe_card",
    payment_method_id: ids.otherPaymentOption,
    accepted_at: 1,
    purpose: "renewal",
    status: { type: "confirmed_made", stripe_payment_intent_id: "pi_7", stripe_charge_id: "ch_7" },
    disputes: [],
  });
  const page = payment(ids.payment, 800, { type: "monri_checkout", status: { type: "confirmed_made", transaction_id: "77" } });
  assert.deepEqual(paymentAmounts([card, page]), { paid: 2000, refunded: 0, refund_pending: 0, disputed: 0, net_paid: 2000 });
  const cancelled = payment(ids.payment, 800, { type: "monri_checkout", status: { type: "cancelled" } });
  assert.equal(paymentAmounts([cancelled]).paid, 0);
});
