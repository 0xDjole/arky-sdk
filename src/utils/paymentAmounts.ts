import type { Payment, PaymentRefund, StripeDispute } from "../types/payment";

export interface PaymentAmounts {
  paid: number;
  refunded: number;
  refund_pending: number;
  disputed: number;
  net_paid: number;
}

function paid(payment: Payment): number {
  const type = payment.type;
  switch (type.type) {
    case "stripe_checkout":
      if (type.status.type === "paid") return type.status.amount;
      return type.status.type === "confirmed_made" ? payment.money.amount : 0;
    case "stripe_card":
      if (type.status.type === "paid") return type.status.amount;
      return type.status.type === "confirmed_made" ? payment.money.amount : 0;
    case "monri_checkout":
      if (type.status.type === "paid") return type.status.transaction.amount;
      return type.status.type === "confirmed_made" ? payment.money.amount : 0;
    case "monri_card":
      if (type.status.type === "paid") return type.status.transaction.amount;
      return type.status.type === "confirmed_made" ? payment.money.amount : 0;
    case "recorded":
      return type.status.type === "active" ? payment.money.amount : 0;
  }
}

const PENDING_STRIPE_REFUND_STATUSES: readonly string[] = [
  "requested",
  "sending",
  "unknown_before_id",
  "gave_up",
  "unknown",
  "pending",
];

const PENDING_MONRI_REFUND_STATUSES: readonly string[] = ["requested", "sending", "unknown"];

export function refundAmounts(refund: PaymentRefund): { refunded: number; pending: number } {
  const amount = refund.money.amount;
  const type = refund.type;
  switch (type.type) {
    case "stripe":
    case "stripe_dashboard": {
      const status = type.status.type;
      return {
        refunded: status === "succeeded" || status === "confirmed_made" ? amount : 0,
        pending: PENDING_STRIPE_REFUND_STATUSES.includes(status) ? amount : 0,
      };
    }
    case "monri": {
      const status = type.status;
      return {
        refunded:
          status.type === "succeeded"
            ? status.transaction.amount
            : status.type === "confirmed_made"
              ? amount
              : 0,
        pending: PENDING_MONRI_REFUND_STATUSES.includes(status.type) ? amount : 0,
      };
    }
    case "recorded": {
      const status = type.status.type;
      return {
        refunded: status === "sent" ? amount : 0,
        pending: status === "requested" ? amount : 0,
      };
    }
  }
}

function refunds(payment: Payment): { refunded: number; pending: number } {
  return payment.refunds.map(refundAmounts).reduce(
    (total, amounts) => ({
      refunded: total.refunded + amounts.refunded,
      pending: total.pending + amounts.pending,
    }),
    { refunded: 0, pending: 0 },
  );
}

export function disputeWithdrawnAmount(dispute: StripeDispute): number {
  const amount = dispute.balance_changes.reduce((total, change) => {
    if (change.type !== "withdrawn" && change.type !== "reinstated") return total;
    const counted = change.money.currency === dispute.money.currency ? change.money.amount : dispute.money.amount;
    return change.type === "withdrawn" ? total + counted : total - counted;
  }, 0);
  return Math.max(amount, 0);
}

function disputed(payment: Payment): number {
  const type = payment.type;
  if (type.type !== "stripe_checkout" && type.type !== "stripe_card") return 0;
  return type.disputes.reduce((total, dispute) => total + disputeWithdrawnAmount(dispute), 0);
}

export function paymentAmounts(payments: readonly Payment[]): PaymentAmounts {
  const [first] = payments;
  if (first && payments.some((payment) => payment.order_id !== first.order_id || payment.money.currency !== first.money.currency)) {
    throw new TypeError("Payment amounts add up the payments of one order in one currency");
  }
  const amounts: PaymentAmounts = { paid: 0, refunded: 0, refund_pending: 0, disputed: 0, net_paid: 0 };
  for (const payment of payments) {
    const settled = refunds(payment);
    amounts.paid += paid(payment);
    amounts.refunded += settled.refunded;
    amounts.refund_pending += settled.pending;
    amounts.disputed += disputed(payment);
  }
  amounts.net_paid = amounts.paid - amounts.refunded - amounts.disputed;
  return amounts;
}
