import { paymentAmounts, refundAmounts } from "arky-sdk";
import { paymentAmounts as utilsPaymentAmounts, refundAmounts as utilsRefundAmounts } from "arky-sdk/utils";
import type {
  MonriRefund,
  Payment,
  PaymentAmounts,
  PaymentRefundView,
  RecordedRefund,
  RecordedRefundMethod,
  StripeDashboardRefund,
  StripePaymentRefund,
  StripeRefund,
} from "arky-sdk";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;

type StaffRefundView =
  | { type: "stripe"; refund: StripeRefund }
  | { type: "stripe"; refund: StripeDashboardRefund }
  | { type: "monri"; refund: MonriRefund }
  | { type: "recorded"; refund: RecordedRefund };

declare const payments: Payment[];
declare const payment: Payment;
declare const refundView: StaffRefundView;
declare const sentWithIdentityDocument: RecordedRefund & {
  status: { type: "sent"; method: Extract<RecordedRefundMethod, { type: "cash_with_identity_document" }> };
};

export const totalAmounts: PaymentAmounts = paymentAmounts(payments);
export const singlePayment: PaymentAmounts = utilsPaymentAmounts([payment]);
export const refundSummary: { refunded: number; pending: number } = refundAmounts(refundView);
export const identityDocumentRefund: { refunded: number; pending: number } = utilsRefundAmounts({
  type: "recorded",
  refund: sentWithIdentityDocument,
});

export type PaymentAmountContracts = [
  Assert<Equal<Parameters<typeof paymentAmounts>[0], readonly Payment[]>>,
  Assert<Equal<Parameters<typeof refundAmounts>[0], PaymentRefundView>>,
  Assert<
    Equal<
      PaymentRefundView,
      | { type: "stripe"; refund: StripePaymentRefund }
      | { type: "monri"; refund: MonriRefund }
      | { type: "recorded"; refund: RecordedRefund }
    >
  >,
  Assert<StaffRefundView extends PaymentRefundView ? true : false>,
];
