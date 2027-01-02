import { epochMilliseconds } from "arky-sdk";
import type {
  CardReceiptDevice,
  EpochMilliseconds,
  MonriCardPaymentStatus,
  MonriCheckoutStatus,
  MonriRefundStatus,
  MonriTransaction,
  OptionalText,
  Payment,
  PaymentRefund,
  PaymentRefundType,
  PaymentType,
  PaymentTypeName,
  RecordedRefundMethod,
  RecordedRefundReturned,
  RecordedRefundSent,
  RecordedRefundStatus,
  SpaceActor,
  TaxCoreDocumentType,
  RecordedMethod,
  RecordedPaymentStatus,
  PaymentRefundRequest,
  PaymentRefundApplication,
  StripeCheckoutStatus,
  StripeCardPaymentStatus,
  StripeDispute,
  DashboardRefundAllocation,
  StripeDashboardRefundStatus,
  StripeRefundStatus,
  PaymentStatusName,
  PaymentVoid,
  PermissionAction,
} from "arky-sdk";

type Assert<T extends true> = T;
type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type Of<T extends PaymentTypeName> = Extract<PaymentType, { type: T }>;
type RefundOf<T extends PaymentRefundType["type"]> = Extract<PaymentRefundType, { type: T }>;

const at = epochMilliseconds(1_700_000_000_000);
const transaction: MonriTransaction = {
  transaction_id: "18446744073709551615",
  amount: 4000,
  response_code: "0000",
  created_at: at,
};
const refund: PaymentRefund = {
  id: "550e8400-e29b-41d4-a716-446655440000",
  space_id: "5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19",
  order_id: "4a2c7c0d-4389-4aae-b3d7-02ff834a024d",
  payment_id: "f17c0b95-2e4d-4a83-9b6c-31d5e8a70f24",
  money: { amount: 4000, currency: "bam" },
  type: {
    type: "monri",
    request: {
      cashier: { type: "online" },
      reason: "party_request",
      application: {
        type: "commercial_credit",
        allocations: [
          {
            order_credit_line_id: "allocation",
            amount: 4000,
          },
        ],
      },
      notify_party: false,
    },
    status: { type: "succeeded", transaction },
  },
  created_at: at,
  updated_at: at,
};

export const monriPayment: Payment = {
  id: "f17c0b95-2e4d-4a83-9b6c-31d5e8a70f24",
  space_id: "5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19",
  order_id: "4a2c7c0d-4389-4aae-b3d7-02ff834a024d",
  payment_option_id: "5b8c1e47-3d29-4a6f-9c15-7e0d2f4a8b31",
  payment_option_key: "monri-cards",
  money: { amount: 4000, currency: "bam" },
  type: {
    type: "monri_checkout",
    status: { type: "paid", transaction, paid_at: at },
    receipt_device: { type: "device", fiscal_device_id: "2d7f9b14-6c38-4a05-9e21-8b4c0f6a3d57" },
  },
  holds: [],
  refunds: [refund],
  status: "paid",
  void: { type: "not_recorded" },
  access: "read",
  created_at: at,
  updated_at: at,
};

export const recordedPayment: Payment = {
  ...monriPayment,
  status: "voided",
  void: { type: "voided" },
  id: "a7c3e1f5-6b28-4d90-9e4a-2f8d0b6c1e73",
  type: {
    type: "recorded",
    method: { type: "cash" },
    reference: { type: "text", text: "Wrong cash entry" },
    recorded_by: { type: "identity", identity_id: "ca60db1c-68d1-42d5-8b55-8a1e04f2cb2f" },
    place_of_sale: { type: "none" },
    status: {
      type: "voided",
      reason: "No cash changed hands",
      at,
    },
  },
  refunds: [
    {
      id: "6e2a9d47-1b85-4c30-9f7e-2d4c8a1b5e93",
      space_id: "5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19",
      order_id: "4a2c7c0d-4389-4aae-b3d7-02ff834a024d",
      payment_id: "a7c3e1f5-6b28-4d90-9e4a-2f8d0b6c1e73",
      money: { amount: 4000, currency: "bam" },
      type: {
        type: "recorded",
        request: {
          cashier: { type: "named", name: "Ana Kovač", tax_id: { type: "none" } },
          reason: "party_request",
          application: { type: "overpayment", reason: "Extra cash" },
          notify_party: true,
        },
        status: {
          type: "returned",
          sent: {
            recorded_at: at,
            method: { type: "cash", reference: { type: "text", text: "Payout 1" } },
            recorded_by: { type: "identity", identity_id: "ca60db1c-68d1-42d5-8b55-8a1e04f2cb2f" },
            place_of_sale: { type: "none" },
          },
          returned: {
            reference: { type: "text", text: "Returned cash" },
            returned_on: "2027-01-01",
            recorded_at: at,
          },
        },
      },
      created_at: at,
      updated_at: at,
    },
  ],
  holds: [
    {
      id: "531b79f6-86d4-48cd-a241-73b7f16256b6",
      reason: { type: "money_after_end" },
      opened_at: at,
      status: {
        type: "resolved",
        note: "Returned to the user",
        at,
      },
    },
    {
      id: "90ce1835-5c4b-47de-9f81-38980b7e7bcd",
      reason: { type: "money_after_end" },
      opened_at: at,
      status: { type: "open" },
    },
  ],
};

export type PaymentRecordContracts = [
  Assert<
    Equal<
      PaymentTypeName,
      | "stripe_checkout"
      | "stripe_card"
      | "monri_checkout"
      | "monri_card"
      | "recorded"
    >
  >,
  Assert<Missing<Payment, "route" | "captures" | "refund_ids" | "status_revision">>,
  Assert<Equal<Payment["status"], PaymentStatusName>>,
  Assert<Equal<Payment["void"], PaymentVoid | undefined>>,
  Assert<Equal<Payment["access"], PermissionAction | undefined>>,
  Assert<Equal<PaymentVoid["type"], "available" | "not_recorded" | "voided" | "refunded" | "receipted">>,
  Assert<Equal<Extract<PaymentVoid, { type: "receipted" }>, { type: "receipted" }>>,
  Assert<Equal<"invoice_id" extends keyof Payment ? true : false, false>>,
  Assert<Equal<Payment["refunds"], PaymentRefund[]>>,
  Assert<Missing<PaymentType, "refunds">>,
  Assert<Equal<keyof PaymentRefund, "id" | "space_id" | "order_id" | "payment_id" | "money" | "type" | "created_at" | "updated_at">>,
  Assert<Equal<RefundOf<"monri">["status"], MonriRefundStatus>>,
  Assert<Equal<Of<"stripe_checkout">["disputes"], StripeDispute[]>>,
  Assert<Equal<Of<"recorded">["reference"], OptionalText | undefined>>,
  Assert<Equal<Of<"recorded">["recorded_by"], SpaceActor>>,
  Assert<Equal<Of<"recorded">["method"], RecordedMethod>>,
  Assert<Equal<Of<"recorded">["status"], RecordedPaymentStatus>>,
  Assert<Missing<Of<"recorded">, "collections" | "requested" | "receipt_device">>,
  Assert<Equal<Of<"monri_checkout">["receipt_device"], CardReceiptDevice | undefined>>,
  Assert<Equal<Of<"stripe_card">["receipt_device"], CardReceiptDevice | undefined>>,
  Assert<Equal<MonriTransaction["transaction_id"], string>>,
  Assert<
    Missing<
      Of<"monri_checkout">,
      "session" | "client_secret" | "authorization_void" | "transaction_type"
    >
  >,
  Assert<
    Equal<
      MonriCheckoutStatus["type"],
      | "pending"
      | "creating"
      | "unknown"
      | "open"
      | "paid"
      | "failed"
      | "cancelled"
      | "confirmed_made"
    >
  >,
  Assert<
    Equal<
      Extract<MonriCheckoutStatus, { type: "paid" }>["transaction"],
      MonriTransaction
    >
  >,
  Assert<
    Equal<
      Extract<MonriRefundStatus, { type: "confirmed_made" }>["transaction_id"],
      string
    >
  >,
  Assert<
    Equal<
      Extract<MonriCardPaymentStatus, { type: "declined" }>["transaction"],
      MonriTransaction
    >
  >,
  Assert<
    Equal<PaymentRefundApplication["type"], "commercial_credit" | "overpayment">
  >,
  Assert<Equal<DashboardRefundAllocation["type"], "unallocated" | "commercial_credit" | "overpayment">>,
  Assert<Equal<RefundOf<"stripe_dashboard">["status"], StripeDashboardRefundStatus>>,
  Assert<Equal<StripeDashboardRefundStatus["type"], "unknown" | "pending" | "succeeded" | "returned" | "failed" | "cancelled" | "confirmed_made" | "confirmed_not_made">>,
  Assert<Equal<Extract<StripeCardPaymentStatus, { type: "confirmed_made" }>, { type: "confirmed_made"; stripe_payment_intent_id: string; stripe_charge_id: string; paid_at: EpochMilliseconds }>>,
  Assert<Equal<Extract<MonriCheckoutStatus, { type: "confirmed_made" }>, { type: "confirmed_made"; transaction_id: string; paid_at: EpochMilliseconds }>>,
  Assert<Equal<RecordedPaymentStatus["type"], "active" | "voided">>,
  Assert<Equal<RefundOf<"recorded">["status"], RecordedRefundStatus>>,
  Assert<Equal<RecordedMethod["type"], "cash" | "card" | "bank_transfer" | "other">>,
  Assert<
    Equal<
      RecordedRefundStatus["type"],
      "requested" | "sent" | "returned" | "cancelled"
    >
  >,
  Assert<
    Equal<
      keyof RecordedRefundSent,
      "recorded_at" | "method" | "recorded_by" | "place_of_sale"
    >
  >,
  Assert<Equal<RecordedRefundSent["method"], RecordedRefundMethod>>,
  Assert<
    Equal<
      RecordedRefundMethod,
      | { type: "cash"; reference: OptionalText }
      | { type: "cash_with_identity_document"; document_type: TaxCoreDocumentType; number: string; reference: OptionalText }
      | { type: "cash_with_identity_document_erased"; document_type: TaxCoreDocumentType; reference: OptionalText }
      | { type: "card"; reference: OptionalText }
      | { type: "bank_transfer"; reference: string; sent_on: string }
      | { type: "other"; reference: OptionalText }
    >
  >,
  Assert<
    Equal<
      RecordedRefundReturned,
      { reference?: OptionalText; returned_on: string; recorded_at: EpochMilliseconds }
    >
  >,
  Assert<Missing<RefundOf<"recorded">, "receipts">>,
  Assert<
    Equal<
      Extract<RecordedRefundStatus, { type: "sent" }>,
      { type: "sent"; sent: RecordedRefundSent }
    >
  >,
  Assert<
    Equal<
      Extract<RecordedRefundStatus, { type: "returned" }>["sent"],
      RecordedRefundSent
    >
  >,
  Assert<
    Equal<
      Extract<RecordedRefundStatus, { type: "returned" }>["returned"],
      RecordedRefundReturned
    >
  >,
  Assert<Missing<RecordedRefundReturned, "method">>,
  Assert<Equal<PaymentRefundRequest["notify_party"], boolean>>,
  Assert<Equal<PaymentRefundRequest["cashier"], { type: "online" } | { type: "named"; name: string; tax_id: OptionalText }>>,
  Assert<
    Equal<
      StripeCardPaymentStatus["type"],
      | "pending"
      | "charging"
      | "unknown_before_id"
      | "unknown"
      | "requires_action"
      | "closing"
      | "paid"
      | "cancelled"
      | "failed"
      | "confirmed_made"
      | "confirmed_not_made"
    >
  >,
  Assert<
    Equal<
      StripeCheckoutStatus["type"],
      | "pending"
      | "creating"
      | "unknown"
      | "open"
      | "closing"
      | "paid"
      | "expired"
      | "failed"
      | "confirmed_made"
      | "confirmed_not_made"
    >
  >,
  Assert<
    Equal<Extract<StripeRefundStatus, { type: "requires_action" }>, never>
  >,
  Assert<Equal<Extract<StripeRefundStatus, { type: "gave_up" }>["type"], "gave_up">>,
  Assert<
    Equal<
      PaymentStatusName,
      | "pending"
      | "open"
      | "requires_action"
      | "closing"
      | "paid"
      | "expired"
      | "cancelled"
      | "declined"
      | "failed"
      | "unknown"
      | "voided"
    >
  >,
  Assert<
    Missing<
      Extract<StripeCheckoutStatus, { type: "paid" }>,
      "account_id" | "connected_account_id"
    >
  >,
];
