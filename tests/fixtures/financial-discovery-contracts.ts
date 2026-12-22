import { createArky } from "arky-sdk";
import type {
  CreatePaymentRefundParams,
  FindOrderFinancialSummariesParams,
  FindPaymentsParams,
  OrderFinancialConcern,
  OrderFinancialSummary,
  OrderFinancialSummaryOfOrder,
  Payment,
  PaymentHold,
  PaymentHoldReason,
  PaymentHoldStatus,
  PaymentStatusName,
  PaymentType,
  RecordRefundReceiptParams,
  PaymentRefundReceiptInput,
  ResolvePaymentHoldParams,
  StripeDispute,
  StripeRefund,
  MonriRefund,
  RecordedRefund,
  Actor,
  AllocatePaymentRefundParams,
  CalendarDate,
  CardReceiptDevice,
  EpochMilliseconds,
  Money,
  RecordedMethod,
  RecordedPaymentStatus,
  RecordPaymentPart,
  RecordPaymentsParams,
  RecordedPayments,
  RecordedRefundMethod,
  FiscalReceipt,
  PaymentRefundAllocation,
  PaymentRefundApplication,
  StripeDashboardRefundSource,
  StripeDashboardRefund,
  StripePaymentRefund,
  PaymentRefundRequest,
  VoidPaymentParams,
} from "arky-sdk";

type Assert<T extends true> = T;
type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type RequiredField<T, K extends keyof T> = {} extends Pick<T, K> ? false : true;
type Arky = ReturnType<typeof createArky>;

const space_id = "d2a64f1b-8c37-4e59-b0a1-6f3e9c7d2b84";
const client = createArky({
  apiUrl: "https://example.test",
  apiToken: "arky_mt_ttttttttttttttttttttttttttttttttttttttttttA",
});
void client.commerce.payment.find({
  space_id,
  index: "payments",
  order_ids: ["b17a2c94-5d3e-4f61-8a07-9c2e4b6d1f38"],
  status: "unknown",
  type: "monri_card",
  on_hold: false,
  sort_field: "updated_at",
  sort_direction: "asc",
  limit: 25,
});
void client.commerce.order.findPayments({ space_id, order_id: "order" });
void client.commerce.order.getPayment({
  space_id,
  order_id: "order",
  payment_id: "payment",
});
const concerns: OrderFinancialConcern[] = [
  { type: "payment_hold", payment_id: "payment" },
  { type: "refund_unknown", payment_id: "payment", refund_id: "refund" },
  { type: "open_dispute", payment_id: "payment", dispute_id: "dispute" },
  { type: "excess_collection" },
];
void concerns;

export type FinancialContracts = [
  Assert<Missing<Arky["commerce"], "refund">>,
  Assert<Missing<Arky["commerce"], "dispute">>,
  Assert<Missing<Arky["commerce"]["payment"], "query">>,
  Assert<Missing<Arky["commerce"]["order"], "query">>,
  Assert<
    Equal<
      keyof Parameters<Arky["commerce"]["order"]["findPayments"]>[0],
      "space_id" | "order_id"
    >
  >,
  Assert<
    Equal<
      keyof Parameters<Arky["commerce"]["order"]["getPayment"]>[0],
      "space_id" | "order_id" | "payment_id"
    >
  >,
  Assert<Equal<NonNullable<FindPaymentsParams["status"]>, PaymentStatusName>>,
  Assert<Equal<FindPaymentsParams["order_ids"], string[] | undefined>>,
  Assert<Missing<FindPaymentsParams, "order_id">>,
  Assert<Equal<FindPaymentsParams["method"], "cash" | "card" | "bank_transfer" | "other" | undefined>>,
  Assert<Equal<Awaited<ReturnType<Arky["commerce"]["order"]["findPayments"]>>, Payment[]>>,
  Assert<RequiredField<Payment, "status">>,
  Assert<Missing<Payment, "status_revision">>,
  Assert<Equal<Payment["status"], PaymentStatusName>>,
  Assert<Equal<Payment["order_id"], string>>,
  Assert<Equal<Extract<PaymentStatusName, "voided">, "voided">>,
  Assert<Equal<PaymentType["type"], "stripe_checkout" | "stripe_card" | "monri_checkout" | "monri_card" | "recorded">>,
  Assert<Equal<Extract<PaymentType, { type: "stripe_checkout" | "stripe_card" | "monri_checkout" | "monri_card" }>["receipt_device"], CardReceiptDevice | undefined>>,
  Assert<Equal<CardReceiptDevice, { type: "no_receipt" } | { type: "device"; fiscal_device_id: string }>>,
  Assert<Equal<keyof Extract<PaymentType, { type: "recorded" }>, "type" | "method" | "reference" | "cashier_identity_id" | "status" | "refunds">>,
  Assert<Missing<Extract<PaymentType, { type: "recorded" }>, "collections" | "requested">>,
  Assert<Equal<RecordedMethod, { type: "cash" } | { type: "card" } | { type: "bank_transfer"; received_on: CalendarDate } | { type: "other" }>>,
  Assert<Equal<RecordedPaymentStatus, { type: "active" } | { type: "voided"; reason?: string; at: EpochMilliseconds }>>,
  Assert<Equal<Extract<StripeDashboardRefundSource, { type: "unallocated" }>, { type: "unallocated"; reason: string | null }>>,
  Assert<Equal<Extract<StripeDashboardRefundSource, { type: "allocated" }>, { type: "allocated"; reason: string | null; application: PaymentRefundApplication }>>,
  Assert<Equal<StripePaymentRefund, StripeRefund | StripeDashboardRefund>>,
  Assert<Equal<StripeRefund["request"], PaymentRefundRequest | undefined>>,
  Assert<Equal<StripeRefund["type"], "stripe">>,
  Assert<Equal<StripeDashboardRefund["type"], "stripe_dashboard">>,
  Assert<Equal<Extract<PaymentType, { type: "stripe_checkout" }>["refunds"], StripePaymentRefund[]>>,
  Assert<Equal<PaymentRefundApplication, { type: "commercial_credit"; allocations: PaymentRefundAllocation[] } | { type: "excess_collection"; reason: string }>>,
  Assert<
    Equal<
      NonNullable<FindPaymentsParams["sort_field"]>,
      "created_at" | "updated_at"
    >
  >,
  Assert<
    Equal<
      Extract<PaymentType, { type: "stripe_card" }>["refunds"],
      StripePaymentRefund[]
    >
  >,
  Assert<
    Equal<
      Extract<PaymentType, { type: "stripe_checkout" }>["disputes"],
      StripeDispute[]
    >
  >,
  Assert<
    Equal<
      Extract<PaymentType, { type: "monri_card" }>["refunds"],
      MonriRefund[]
    >
  >,
  Assert<
    Equal<
      Extract<PaymentType, { type: "recorded" }>["refunds"],
      RecordedRefund[]
    >
  >,
  Assert<Equal<Payment["holds"][number]["reason"], PaymentHoldReason | undefined>>,
  Assert<Missing<PaymentHold, "message">>,
  Assert<Equal<PaymentHoldReason["type"], "money_after_end" | "amount_mismatch" | "second_charge" | "unknown_provider_state" | "dispute_currency" | "monri_movement_disagrees" | "account_outcome_disagrees" | "refund_amount_mismatch" | "binding_mismatch" | "refusal_disagrees" | "unproven_card_attempt" | "unproven_refund">>,
  Assert<Equal<Extract<PaymentHoldReason, { type: "monri_movement_disagrees" }>, { type: "monri_movement_disagrees"; transaction_id: string; operation: "charge" | "refund" | "void"; amount: number; currency: string }>>,
  Assert<Equal<Extract<PaymentHoldReason, { type: "account_outcome_disagrees" }>["operation"], "charge" | "refund" | "void" | "refund_not_made">>,
  Assert<Equal<keyof Extract<PaymentHoldReason, { type: "amount_mismatch" }>, "type">>,
  Assert<Equal<keyof Extract<PaymentHoldReason, { type: "refund_amount_mismatch" }>, "type" | "refund_id" | "reported">>,
  Assert<Equal<Extract<PaymentHoldReason, { type: "unproven_refund" }>, { type: "unproven_refund"; refund_id: string }>>,
  Assert<Equal<keyof Extract<PaymentHoldReason, { type: "refusal_disagrees" }>, "type" | "http_status" | "intent_id" | "state">>,
  Assert<Equal<PaymentHold["status"], PaymentHoldStatus>>,
  Assert<Equal<PaymentHoldStatus["type"], "open" | "resolved">>,
  Assert<RequiredField<PaymentHold, "id">>,
  Assert<Equal<Parameters<Arky["commerce"]["payment"]["void"]>[0], VoidPaymentParams>>,
  Assert<Equal<Awaited<ReturnType<Arky["commerce"]["payment"]["void"]>>, Payment>>,
  Assert<Equal<keyof VoidPaymentParams, "space_id" | "payment_id" | "expected_updated_at" | "reason">>,
  Assert<Equal<Parameters<Arky["commerce"]["payment"]["record"]>[0], RecordPaymentsParams>>,
  Assert<Equal<Awaited<ReturnType<Arky["commerce"]["payment"]["record"]>>, RecordedPayments>>,
  Assert<Equal<RecordedPayments, { payments: Payment[]; fiscal_receipts: FiscalReceipt[] }>>,
  Assert<Equal<keyof RecordPaymentsParams, "space_id" | "order_id" | "fiscal_device_id" | "payments" | "cashier_name">>,
  Assert<Equal<RecordPaymentsParams["cashier_name"], string | null | undefined>>,
  Assert<Equal<RecordPaymentsParams["fiscal_device_id"], string | null>>,
  Assert<RequiredField<RecordPaymentsParams, "fiscal_device_id">>,
  Assert<Equal<RecordPaymentPart, { id: string; payment_option_id: string; money: Money; method: RecordedMethod; reference: string | null }>>,
  Assert<Equal<Parameters<Arky["commerce"]["payment"]["allocateRefund"]>[0], AllocatePaymentRefundParams>>,
  Assert<Equal<keyof AllocatePaymentRefundParams, "space_id" | "payment_id" | "refund_id" | "expected_updated_at" | "application" | "cashier_name">>,
  Assert<Equal<AllocatePaymentRefundParams["application"], PaymentRefundApplication>>,
  Assert<Missing<AllocatePaymentRefundParams, "allocations">>,
  Assert<Missing<Arky["commerce"]["payment"], "createManual" | "recordCollection" | "voidCollection">>,
  Assert<RequiredField<CreatePaymentRefundParams, "notify_buyer">>,
  Assert<Equal<CreatePaymentRefundParams["notify_buyer"], boolean>>,
  Assert<
    Equal<
      Parameters<Arky["commerce"]["payment"]["recordRefundReceipt"]>[0],
      RecordRefundReceiptParams
    >
  >,
  Assert<
    Equal<
      keyof RecordRefundReceiptParams,
      | "space_id"
      | "payment_id"
      | "refund_id"
      | "expected_updated_at"
      | "receipt"
    >
  >,
  Assert<Equal<keyof PaymentRefundReceiptInput, "type" | "reference">>,
  Assert<Equal<PaymentRefundReceiptInput["type"], "sent" | "returned">>,
  Assert<Equal<PaymentRefundReceiptInput, { type: "sent"; reference: string; method: RecordedRefundMethod } | { type: "returned"; reference: string }>>,
  Assert<
    Equal<
      keyof ResolvePaymentHoldParams,
      "space_id" | "payment_id" | "expected_updated_at" | "hold_id" | "note"
    >
  >,
  Assert<RequiredField<VoidPaymentParams, "expected_updated_at">>,
  Assert<
    Equal<
      Awaited<ReturnType<Arky["commerce"]["order"]["getFinancialSummary"]>>,
      OrderFinancialSummary
    >
  >,
  Assert<
    Equal<
      Parameters<Arky["commerce"]["order"]["findFinancialSummaries"]>[0],
      FindOrderFinancialSummariesParams
    >
  >,
  Assert<Equal<keyof FindOrderFinancialSummariesParams, "space_id" | "order_ids">>,
  Assert<Equal<FindOrderFinancialSummariesParams["order_ids"], string[]>>,
  Assert<
    Equal<
      Awaited<ReturnType<Arky["commerce"]["order"]["findFinancialSummaries"]>>,
      OrderFinancialSummaryOfOrder[]
    >
  >,
  Assert<Equal<keyof OrderFinancialSummaryOfOrder, "order_id" | "summary">>,
  Assert<Equal<OrderFinancialSummaryOfOrder["summary"], OrderFinancialSummary>>,
  Assert<
    Equal<
      OrderFinancialConcern["type"],
      | "payment_hold"
      | "payment_unknown"
      | "refund_unknown"
      | "open_dispute"
      | "excess_collection"
    >
  >,
];
