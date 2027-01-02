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
  RecordPaymentRefundReceiptParams,
  PaymentRefundReceiptInput,
  ResolvePaymentHoldParams,
  StripeDispute,
  AllocatePaymentRefundParams,
  CalendarDate,
  CardReceiptDevice,
  DashboardRefundAllocation,
  EpochMilliseconds,
  Money,
  OptionalText,
  PlaceOfSale,
  SpaceActor,
  RecordedMethod,
  RecordedPaymentStatus,
  RecordPaymentPart,
  RecordPaymentsParams,
  RecordedPayments,
  RecordedRefundMethod,
  FiscalReceipt,
  PaymentRefund,
  PaymentRefundAllocation,
  PaymentRefundApplication,
  PaymentRefundRequest,
  PaymentRefundType,
  RecordedRefundStatus,
  StripeDashboardRefundStatus,
  StripeRefundStatus,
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
  { type: "open_dispute", payment_id: "payment" },
  { type: "overpayment" },
];
void concerns;

export type FinancialContracts = [
  Assert<Missing<Arky["commerce"], "refund">>,
  Assert<Equal<keyof Arky["commerce"]["paymentRefund"], "create" | "recordMade" | "recordOutcome" | "cancel" | "resolve" | "allocate">>,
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
  Assert<Equal<Payment["refunds"], PaymentRefund[]>>,
  Assert<Equal<keyof PaymentRefund, "id" | "space_id" | "order_id" | "payment_id" | "money" | "type" | "created_at" | "updated_at">>,
  Assert<Equal<PaymentRefund["type"], PaymentRefundType>>,
  Assert<Equal<PaymentRefundType["type"], "stripe" | "stripe_dashboard" | "monri" | "recorded">>,
  Assert<Missing<PaymentType, "refunds">>,
  Assert<Equal<PaymentType["type"], "stripe_checkout" | "stripe_card" | "monri_checkout" | "monri_card" | "recorded">>,
  Assert<Equal<Extract<PaymentType, { type: "stripe_checkout" | "stripe_card" | "monri_checkout" | "monri_card" }>["receipt_device"], CardReceiptDevice | undefined>>,
  Assert<Equal<CardReceiptDevice, { type: "no_receipt" } | { type: "device"; fiscal_device_id: string }>>,
  Assert<Equal<keyof Extract<PaymentType, { type: "recorded" }>, "type" | "method" | "reference" | "recorded_by" | "place_of_sale" | "status">>,
  Assert<Equal<Extract<PaymentType, { type: "recorded" }>["reference"], OptionalText | undefined>>,
  Assert<Equal<SpaceActor, { type: "identity"; identity_id: string } | { type: "api_token"; identity_id: string; api_token_id: string }>>,
  Assert<Equal<Extract<PaymentType, { type: "stripe_card" }>["payment_method_id"], string>>,
  Assert<Missing<Extract<PaymentType, { type: "recorded" }>, "collections" | "requested">>,
  Assert<Equal<RecordedMethod, { type: "cash" } | { type: "card" } | { type: "bank_transfer"; received_on: CalendarDate } | { type: "other" }>>,
  Assert<Equal<RecordedPaymentStatus, { type: "active" } | { type: "voided"; reason?: string; at: EpochMilliseconds }>>,
  Assert<Equal<DashboardRefundAllocation, { type: "unallocated" } | { type: "commercial_credit"; allocations: PaymentRefundAllocation[]; cashier: import("arky-sdk").FiscalCashier; notify_party: boolean } | { type: "overpayment"; reason: string; cashier: import("arky-sdk").FiscalCashier; notify_party: boolean }>>,
  Assert<Equal<Extract<PaymentRefundType, { type: "stripe" }>["request"], PaymentRefundRequest | undefined>>,
  Assert<Equal<Extract<PaymentRefundType, { type: "stripe" }>["status"], StripeRefundStatus>>,
  Assert<Equal<StripeRefundStatus["type"], "requested" | "sending" | "unknown_before_id" | "unknown" | "pending" | "succeeded" | "returned" | "failed" | "cancelled" | "gave_up" | "refused" | "not_sent" | "confirmed_made" | "confirmed_not_made_before_id" | "confirmed_not_made">>,
  Assert<Missing<Extract<PaymentRefundType, { type: "stripe_dashboard" }>, "request">>,
  Assert<Equal<Extract<PaymentRefundType, { type: "stripe_dashboard" }>["reason"], OptionalText | undefined>>,
  Assert<Equal<Extract<PaymentRefundType, { type: "stripe_dashboard" }>["allocation"], DashboardRefundAllocation | undefined>>,
  Assert<Equal<Extract<PaymentRefundType, { type: "stripe_dashboard" }>["status"], StripeDashboardRefundStatus>>,
  Assert<Equal<Extract<PaymentRefundType, { type: "recorded" }>["status"], RecordedRefundStatus>>,
  Assert<Equal<PaymentRefundApplication, { type: "commercial_credit"; allocations: PaymentRefundAllocation[] } | { type: "overpayment"; reason: string }>>,
  Assert<
    Equal<
      NonNullable<FindPaymentsParams["sort_field"]>,
      "created_at" | "updated_at"
    >
  >,
  Assert<
    Equal<
      Extract<PaymentType, { type: "stripe_checkout" }>["disputes"],
      StripeDispute[]
    >
  >,
  Assert<Equal<Payment["holds"][number]["reason"], PaymentHoldReason | undefined>>,
  Assert<Missing<PaymentHold, "message">>,
  Assert<Equal<PaymentHoldReason["type"], "money_after_end" | "refund_after_end" | "second_charge" | "amount_mismatch" | "refund_amount_mismatch" | "dispute_currency_mismatch" | "charge_disagrees" | "refund_disagrees" | "void_disagrees" | "refusal_disagrees" | "belongs_elsewhere" | "close_failed" | "unproven_charge" | "unproven_refund" | "unknown_provider_state">>,
  Assert<Equal<Extract<PaymentHoldReason, { type: "charge_disagrees" }>, { type: "charge_disagrees"; object_id: string; state: string; reported: Money }>>,
  Assert<Equal<Extract<PaymentHoldReason, { type: "refund_disagrees" }>, { type: "refund_disagrees"; object_id: string; movement_ids: string[]; state: string; reported: Money }>>,
  Assert<Equal<keyof Extract<PaymentHoldReason, { type: "amount_mismatch" }>, "type">>,
  Assert<Equal<keyof Extract<PaymentHoldReason, { type: "refund_amount_mismatch" }>, "type" | "refund_id" | "reported">>,
  Assert<Equal<Extract<PaymentHoldReason, { type: "unproven_refund" }>, { type: "unproven_refund"; refund_id: string }>>,
  Assert<Equal<keyof Extract<PaymentHoldReason, { type: "refusal_disagrees" }>, "type" | "object_id" | "state">>,
  Assert<Equal<PaymentHold["status"], PaymentHoldStatus>>,
  Assert<Equal<PaymentHoldStatus["type"], "open" | "resolved">>,
  Assert<RequiredField<PaymentHold, "id">>,
  Assert<Equal<Parameters<Arky["commerce"]["payment"]["void"]>[0], VoidPaymentParams>>,
  Assert<Equal<Awaited<ReturnType<Arky["commerce"]["payment"]["void"]>>, Payment>>,
  Assert<Equal<keyof VoidPaymentParams, "space_id" | "payment_id" | "expected_updated_at" | "reason">>,
  Assert<Equal<Parameters<Arky["commerce"]["payment"]["record"]>[0], RecordPaymentsParams>>,
  Assert<Equal<Awaited<ReturnType<Arky["commerce"]["payment"]["record"]>>, RecordedPayments>>,
  Assert<Equal<RecordedPayments, { payments: Payment[]; fiscal_receipts: FiscalReceipt[] }>>,
  Assert<Equal<keyof RecordPaymentsParams, "space_id" | "order_id" | "fiscal_device_id" | "payments" | "cashier_name" | "cashier_tax_id">>,
  Assert<Equal<RecordPaymentsParams["cashier_name"], string | null | undefined>>,
  Assert<Equal<RecordPaymentsParams["cashier_tax_id"], string | null | undefined>>,
  Assert<Equal<RecordPaymentsParams["fiscal_device_id"], string | null>>,
  Assert<RequiredField<RecordPaymentsParams, "fiscal_device_id">>,
  Assert<Equal<RecordPaymentPart, { id: string; payment_option_id: string; money: Money; method: RecordedMethod; reference: string | null; place_of_sale: PlaceOfSale }>>,
  Assert<Equal<Parameters<Arky["commerce"]["paymentRefund"]["allocate"]>[0], AllocatePaymentRefundParams>>,
  Assert<Equal<keyof AllocatePaymentRefundParams, "space_id" | "payment_id" | "refund_id" | "expected_updated_at" | "application" | "notify_party" | "recorded" | "cashier_name" | "cashier_tax_id">>,
  Assert<RequiredField<AllocatePaymentRefundParams, "notify_party">>,
  Assert<Equal<AllocatePaymentRefundParams["application"], PaymentRefundApplication>>,
  Assert<Missing<AllocatePaymentRefundParams, "allocations">>,
  Assert<Missing<Arky["commerce"]["payment"], "createManual" | "recordCollection" | "voidCollection" | "createRefund" | "recordMadeRefund" | "recordRefundReceipt" | "cancelRefund" | "resolveRefund" | "allocateRefund">>,
  Assert<RequiredField<CreatePaymentRefundParams, "notify_party">>,
  Assert<Equal<CreatePaymentRefundParams["notify_party"], boolean>>,
  Assert<
    Equal<
      Parameters<Arky["commerce"]["paymentRefund"]["recordOutcome"]>[0],
      RecordPaymentRefundReceiptParams
    >
  >,
  Assert<
    Equal<
      keyof RecordPaymentRefundReceiptParams,
      | "space_id"
      | "payment_id"
      | "refund_id"
      | "expected_updated_at"
      | "receipt"
    >
  >,
  Assert<Equal<keyof PaymentRefundReceiptInput, "type">>,
  Assert<Equal<PaymentRefundReceiptInput["type"], "sent" | "returned">>,
  Assert<Equal<PaymentRefundReceiptInput, { type: "sent"; method: RecordedRefundMethod; place_of_sale: PlaceOfSale } | { type: "returned"; reference: string; returned_on: CalendarDate }>>,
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
      | "overpayment"
    >
  >,
];
