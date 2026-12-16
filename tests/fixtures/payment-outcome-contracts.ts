import { latestPayment, paymentOutcome } from "arky-sdk";
import { latestPayment as utilsLatestPayment, paymentOutcome as utilsPaymentOutcome } from "arky-sdk/utils";
import type { Payment, PaymentOutcome } from "arky-sdk";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;

declare const payment: Payment;
declare const payments: Payment[];

export const outcome: PaymentOutcome = paymentOutcome(payment);
export const utilsOutcome: PaymentOutcome = utilsPaymentOutcome(payment);
export const latest: Payment | null = latestPayment(payments);
export const utilsLatest: Payment | null = utilsLatestPayment(payments);

export type PaymentOutcomeContracts = [
  Assert<Equal<Parameters<typeof paymentOutcome>[0], Payment>>,
  Assert<Equal<Parameters<typeof utilsPaymentOutcome>[0], Payment>>,
];
