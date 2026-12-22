import { paymentAmounts, refundAmounts } from "arky-sdk";
import { paymentAmounts as utilsPaymentAmounts, refundAmounts as utilsRefundAmounts } from "arky-sdk/utils";
import type {
  Payment,
  PaymentAmounts,
  PaymentRefund,
  PaymentRefundType,
  RecordedRefundMethod,
} from "arky-sdk";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;

type RefundOf<T extends PaymentRefundType["type"]> = PaymentRefund & { type: Extract<PaymentRefundType, { type: T }> };

declare const payments: Payment[];
declare const payment: Payment;
declare const stripeRefund: RefundOf<"stripe">;
declare const dashboardRefund: RefundOf<"stripe_dashboard">;
declare const monriRefund: RefundOf<"monri">;
declare const sentWithIdentityDocument: PaymentRefund & {
  type: {
    type: "recorded";
    status: { type: "sent"; sent: { method: Extract<RecordedRefundMethod, { type: "cash_with_identity_document" }> } };
  };
};

export const totalAmounts: PaymentAmounts = paymentAmounts(payments);
export const singlePayment: PaymentAmounts = utilsPaymentAmounts([payment]);
export const refundSummaries: { refunded: number; pending: number }[] = [
  refundAmounts(stripeRefund),
  refundAmounts(dashboardRefund),
  refundAmounts(monriRefund),
  ...payment.refunds.map(refundAmounts),
];
export const identityDocumentRefund: { refunded: number; pending: number } = utilsRefundAmounts(sentWithIdentityDocument);

export type PaymentAmountContracts = [
  Assert<Equal<Parameters<typeof paymentAmounts>[0], readonly Payment[]>>,
  Assert<Equal<Parameters<typeof refundAmounts>[0], PaymentRefund>>,
  Assert<Equal<ReturnType<typeof refundAmounts>, { refunded: number; pending: number }>>,
  Assert<Equal<Payment["refunds"], PaymentRefund[]>>,
];
