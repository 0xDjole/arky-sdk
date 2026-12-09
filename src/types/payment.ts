import type { CalendarDate, EpochMilliseconds } from "./time";
import type { Field } from "./field";
import type {
  CommerceParty,
  CommercePartyQuery,
  LocalizedMarkdown,
  Money,
  ProviderEffectError,
  ProviderOperationClaim,
  SortDirection,
} from "./common";
import type { PackageMemberCard, PackageMemberSelfCard } from "./packageMember";
import type { EmailFailure } from "./notification";
import type { ProviderStatus } from "./tenantProvider";
import type { FiscalReceipt } from "./fiscalReceipt";
import type { PermissionAction } from "./permission";

export type MonriEnvironment = "test" | "live";

export type PaymentRunsOn =
  | { type: "provider" }
  | { type: "simulator"; api_url: string };

export interface StripeSigningSecretOverlap {
  expires_at: EpochMilliseconds;
}

export interface StripeWebhookEndpoint {
  endpoint_id: string;
  enabled_events: string[];
  previous_signing_secret: StripeSigningSecretOverlap | null;
}

export type StripeWebhook =
  | { type: "not_configured" }
  | ({ type: "awaiting_first_event" } & StripeWebhookEndpoint)
  | ({ type: "verified" } & StripeWebhookEndpoint);

export type StripeSetupProblem =
  | { type: "charges_disabled" }
  | { type: "webhook_secret_missing" }
  | { type: "webhook_unreadable" }
  | { type: "webhook_missing" }
  | { type: "webhook_duplicated"; webhook_ids: string[] }
  | { type: "webhook_disabled" }
  | { type: "webhook_events_missing"; events: string[] }
  | { type: "webhook_replaced"; saved_webhook_id: string };

export interface StripeSetup {
  webhook_address: string;
  events: string[];
  webhook_id: string | null;
  problems: StripeSetupProblem[];
}

export interface StripeConnection {
  provider_id: string;
  provider_status: ProviderStatus;
  provider_updated_at: EpochMilliseconds;
  account_id: string;
  livemode: boolean;
  publishable_key: string;
  charges_enabled: boolean;
  account_checked_at: EpochMilliseconds;
  webhook: StripeWebhook;
  saved_card_terms: LocalizedMarkdown;
}

export interface MonriConnection {
  provider_id: string;
  provider_status: ProviderStatus;
  provider_updated_at: EpochMilliseconds;
  environment: MonriEnvironment;
  saved_card_terms: LocalizedMarkdown;
}

export type PaymentOptionType =
  | { type: "cash_on_delivery" }
  | { type: "manual" }
  | ({ type: "stripe" } & StripeConnection)
  | ({ type: "monri" } & MonriConnection)
  | ({ type: "arky_stripe" } & StripeConnection)
  | ({ type: "arky_monri" } & MonriConnection);

export type PaymentOptionTypeName = PaymentOptionType["type"];

export type ClientPaymentOptionType = "cash_on_delivery" | "manual" | "stripe" | "monri";

export type PaymentOptionStatus = "active" | "disabled";

export interface PaymentOption {
  id: string;
  tenant_id: string;
  key: string;
  fields: Field[];
  type: PaymentOptionType;
  status: PaymentOptionStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface ClientPaymentOption {
  id: string;
  key: string;
  fields: Field[];
  type: ClientPaymentOptionType;
  saved_card_terms: LocalizedMarkdown | null;
}

export interface PaymentMethodConsent {
  accepted_at: EpochMilliseconds;
  language: string;
  terms: string;
}

export interface CardDetails {
  brand: string;
  last4: string;
  exp_month: number;
  exp_year: number;
}

export type CardRemoval =
  { type: "revoked" } | { type: "detached_at_stripe" };

export type StripeCardSetup =
  { type: "from_payment"; payment_id: string } | { type: "dedicated" };

export type StripeCardStatus =
  | { type: "requested" }
  | { type: "creating_customer"; claim: ProviderOperationClaim }
  | {
      type: "creating_setup";
      stripe_customer_id: string;
      claim: ProviderOperationClaim;
    }
  | {
      type: "unknown";
      stripe_customer_id: string | null;
      error: ProviderEffectError;
      retry_at: EpochMilliseconds;
    }
  | {
      type: "requires_action";
      stripe_customer_id: string;
      stripe_setup_intent_id: string;
      action_reference: string;
    }
  | {
      type: "ready";
      stripe_customer_id: string;
      stripe_payment_method_id: string;
      details: CardDetails;
    }
  | { type: "failed"; error: ProviderEffectError }
  | { type: "cancelled" }
  | { type: "removed"; details: CardDetails; reason: CardRemoval };

export interface StripeCard {
  setup: StripeCardSetup;
  status: StripeCardStatus;
}

export interface MonriCardToken {
  merchant_fingerprint: string;
  card_fingerprint: string;
}

export type MonriCardFailure =
  | { type: "already_saved" }
  | { type: "details_invalid" }
  | { type: "not_returned" }
  | { type: "invalid" }
  | { type: "provider_error"; error: ProviderEffectError };

export type MonriCardStatus =
  | { type: "requested" }
  | { type: "ready"; token: MonriCardToken; details: CardDetails }
  | { type: "failed"; reason: MonriCardFailure }
  | { type: "cancelled" }
  | { type: "removed"; details: CardDetails; reason: CardRemoval };

export interface MonriCard {
  payment_id: string;
  status: MonriCardStatus;
}

export type PaymentMethodType =
  ({ type: "stripe" } & StripeCard) | ({ type: "monri" } & MonriCard);

export interface PaymentMethod {
  id: string;
  tenant_id: string;
  party: CommerceParty;
  payment_option_id: string;
  consent: PaymentMethodConsent;
  type: PaymentMethodType;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface PaymentMethodSetupStart {
  method: PaymentMethod;
  client_secret: string | null;
  publishable_key: string | null;
  runs_on: PaymentRunsOn;
}

export interface ClientPaymentMethod {
  id: string;
  tenant_id: string;
  party: CommerceParty;
  payment_option_id: string;
  consent: ClientPaymentMethodConsent;
  type: ClientPaymentMethodType;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface ClientPaymentMethodConsent {
  accepted_at: EpochMilliseconds;
  language: string;
  terms: string;
}

export type ClientPaymentMethodType =
  | ({ type: "stripe" } & ClientStripeCard)
  | ({ type: "monri" } & ClientMonriCard);

export type ClientCardRemoval = { type: "revoked" } | { type: "detached_at_stripe" };

export interface ClientStripeCard {
  setup: StripeCardSetup;
  status: ClientStripeCardStatus;
}

export type ClientStripeCardStatus =
  | { type: "requested" }
  | { type: "creating_customer" }
  | { type: "creating_setup"; stripe_customer_id: string }
  | { type: "unknown"; stripe_customer_id: string | null }
  | {
      type: "requires_action";
      stripe_customer_id: string;
      stripe_setup_intent_id: string;
      action_reference: string;
    }
  | {
      type: "ready";
      stripe_customer_id: string;
      stripe_payment_method_id: string;
      details: CardDetails;
    }
  | { type: "failed" }
  | { type: "cancelled" }
  | { type: "removed"; details: CardDetails; reason: ClientCardRemoval };

export interface ClientMonriCard {
  payment_id: string;
  status: ClientMonriCardStatus;
}

export type ClientMonriCardStatus =
  | { type: "requested" }
  | { type: "ready"; details: CardDetails }
  | { type: "failed" }
  | { type: "cancelled" }
  | { type: "removed"; details: CardDetails; reason: ClientCardRemoval };

export interface ClientPaymentMethodSetupStart {
  method: ClientPaymentMethod;
  client_secret: string | null;
  publishable_key: string | null;
  runs_on: PaymentRunsOn;
}

export type ProviderCallStatus =
  | { type: "requested" }
  | { type: "sending"; claim: ProviderOperationClaim }
  | { type: "unknown"; error: ProviderEffectError; retry_at: EpochMilliseconds }
  | { type: "refused"; error: ProviderEffectError }
  | { type: "not_sent"; error: ProviderEffectError };

export type CardReceiptDevice =
  | { type: "no_receipt" }
  | { type: "device"; fiscal_device_id: string };

export type RefundReason =
  "buyer_request" | "duplicate" | "fraudulent" | "tenant_closure" | "other";

export interface RefundAllocation {
  order_credit_id: string;
  order_credit_allocation_id: string;
  amount: number;
}

export type RefundApplication =
  | { type: "commercial_credit"; allocations: RefundAllocation[] }
  | { type: "excess_collection"; reason: string };

export type FiscalCashier = { type: "none" } | { type: "named"; name: string; tax_id?: string | null };

export interface RefundRequest {
  cashier: FiscalCashier;
  reason: RefundReason;
  application: RefundApplication;
  notify_buyer: boolean;
}

export type StripeRefundStatus =
  | { type: "requested" }
  | { type: "creating"; claim: ProviderOperationClaim }
  | {
      type: "unknown";
      stripe_refund_id: string | null;
      error: ProviderEffectError;
      retry_at: EpochMilliseconds;
    }
  | { type: "pending"; stripe_refund_id: string }
  | {
      type: "succeeded";
      stripe_refund_id: string;
      balance_transaction_id: string;
    }
  | {
      type: "returned";
      stripe_refund_id: string;
      balance_transaction_id: string;
      failure_balance_transaction_id: string;
    }
  | { type: "failed"; stripe_refund_id: string }
  | { type: "cancelled"; stripe_refund_id: string }
  | { type: "refused"; error: ProviderEffectError }
  | { type: "not_sent"; error: ProviderEffectError };

export interface StripeRefund {
  type: "stripe";
  id: string;
  money: Money;
  request: RefundRequest;
  status: StripeRefundStatus;
  created_at: EpochMilliseconds;
}

export type StripeDashboardRefundSource =
  | { type: "unallocated"; reason: string | null }
  | { type: "allocated"; reason: string | null; application: RefundApplication };

export type StripeDashboardRefundStatus =
  | {
      type: "unknown";
      stripe_refund_id: string | null;
      error: ProviderEffectError;
      retry_at: EpochMilliseconds;
    }
  | { type: "pending"; stripe_refund_id: string }
  | {
      type: "succeeded";
      stripe_refund_id: string;
      balance_transaction_id: string;
    }
  | {
      type: "returned";
      stripe_refund_id: string;
      balance_transaction_id: string;
      failure_balance_transaction_id: string;
    }
  | { type: "failed"; stripe_refund_id: string }
  | { type: "cancelled"; stripe_refund_id: string };

export interface StripeDashboardRefund {
  type: "stripe_dashboard";
  id: string;
  money: Money;
  source: StripeDashboardRefundSource;
  status: StripeDashboardRefundStatus;
  created_at: EpochMilliseconds;
}

export type StripePaymentRefund = StripeRefund | StripeDashboardRefund;

export interface MonriTransaction {
  transaction_id: string;
  amount: number;
  response_code: string;
  created_at: EpochMilliseconds;
}

export type MonriRefundStatus =
  | { type: "requested" }
  | { type: "sending"; claim: ProviderOperationClaim }
  | { type: "unknown"; error: ProviderEffectError; retry_at: EpochMilliseconds }
  | { type: "succeeded"; transaction: MonriTransaction }
  | { type: "declined"; transaction: MonriTransaction }
  | { type: "not_sent"; error: ProviderEffectError }
  | { type: "confirmed_made"; transaction_id: string }
  | { type: "confirmed_not_made" };

export interface MonriRefund {
  type: "monri";
  id: string;
  money: Money;
  request: RefundRequest;
  status: MonriRefundStatus;
  created_at: EpochMilliseconds;
}

export type RecordedMethod =
  | { type: "cash" }
  | { type: "card" }
  | { type: "bank_transfer"; received_on: CalendarDate }
  | { type: "other" };

export type RecordedPaymentStatus =
  | { type: "active" }
  | { type: "voided"; reason: string; at: EpochMilliseconds };

export type RecordedRefundMethod =
  | { type: "cash" }
  | { type: "cash_with_identity_document"; number: string }
  | { type: "card" }
  | { type: "bank_transfer" }
  | { type: "other" };

export type ClientRecordedRefundMethod =
  | { type: "cash" }
  | { type: "card" }
  | { type: "bank_transfer" }
  | { type: "other" };

export interface RecordedRefundSent {
  reference: string;
  recorded_at: EpochMilliseconds;
  method: RecordedRefundMethod;
}

export interface RecordedRefundReturned {
  reference: string;
  recorded_at: EpochMilliseconds;
}

export type RecordedRefundStatus =
  | { type: "requested" }
  | { type: "sent"; sent: RecordedRefundSent }
  | {
      type: "returned";
      sent: RecordedRefundSent;
      returned: RecordedRefundReturned;
    }
  | { type: "cancelled" };

export interface RecordedRefund {
  type: "recorded";
  id: string;
  money: Money;
  request: RefundRequest;
  status: RecordedRefundStatus;
  created_at: EpochMilliseconds;
}

export type DisputeResponse =
  { type: "due_at"; due_at: EpochMilliseconds } | { type: "not_allowed" };

export type DisputeStatus =
  | { type: "warning_needs_response"; response: DisputeResponse }
  | { type: "warning_under_review" }
  | { type: "warning_closed" }
  | { type: "needs_response"; response: DisputeResponse }
  | { type: "under_review" }
  | { type: "won" }
  | { type: "lost" }
  | { type: "prevented" };

export type DisputeBalanceChange =
  | { type: "withdrawn"; balance_transaction_id: string; money: Money }
  | { type: "reinstated"; balance_transaction_id: string; money: Money }
  | { type: "fee"; balance_transaction_id: string; money: Money };

export interface StripeDispute {
  id: string;
  stripe_dispute_id: string;
  money: Money;
  reason: string;
  status: DisputeStatus;
  balance_changes: DisputeBalanceChange[];
  created_at: EpochMilliseconds;
}

export type StripeCheckoutStatus =
  | { type: "pending" }
  | { type: "creating"; claim: ProviderOperationClaim }
  | { type: "unknown"; error: ProviderEffectError; retry_at: EpochMilliseconds }
  | { type: "open"; stripe_checkout_session_id: string }
  | { type: "closing"; stripe_checkout_session_id: string; call: ProviderCallStatus }
  | {
      type: "paid";
      stripe_payment_intent_id: string;
      stripe_charge_id: string;
      amount: number;
    }
  | { type: "expired" }
  | { type: "failed"; error: ProviderEffectError };

export interface StripeCheckoutPayment {
  return_url: string;
  expires_at: EpochMilliseconds;
  status: StripeCheckoutStatus;
  refunds: StripePaymentRefund[];
  disputes: StripeDispute[];
  receipt_device: CardReceiptDevice;
}

export type CardPaymentPurpose = "renewal" | "card_update";

export type StripeCardPaymentStatus =
  | { type: "pending" }
  | { type: "charging"; claim: ProviderOperationClaim }
  | { type: "unknown"; error: ProviderEffectError; retry_at: EpochMilliseconds }
  | { type: "requires_action"; stripe_payment_intent_id: string }
  | { type: "closing"; stripe_payment_intent_id: string; call: ProviderCallStatus }
  | {
      type: "paid";
      stripe_payment_intent_id: string;
      stripe_charge_id: string;
      amount: number;
    }
  | { type: "cancelled"; stripe_payment_intent_id: string }
  | { type: "failed"; error: ProviderEffectError }
  | { type: "confirmed_made"; stripe_payment_intent_id: string }
  | { type: "confirmed_not_made" };

export interface StripeCardPayment {
  payment_method: PackageMemberCard;
  purpose: CardPaymentPurpose;
  status: StripeCardPaymentStatus;
  refunds: StripePaymentRefund[];
  disputes: StripeDispute[];
  receipt_device: CardReceiptDevice;
}

export type MonriCheckoutStatus =
  | { type: "pending" }
  | { type: "creating"; claim: ProviderOperationClaim }
  | { type: "unknown"; error: ProviderEffectError; retry_at: EpochMilliseconds }
  | { type: "open" }
  | { type: "paid"; transaction: MonriTransaction }
  | { type: "failed"; error: ProviderEffectError }
  | { type: "cancelled" }
  | { type: "confirmed_made"; transaction_id: string };

export interface MonriCheckoutPayment {
  status: MonriCheckoutStatus;
  refunds: MonriRefund[];
  receipt_device: CardReceiptDevice;
}

export type MonriCardPaymentStatus =
  | { type: "pending" }
  | { type: "charging"; claim: ProviderOperationClaim }
  | { type: "unknown"; error: ProviderEffectError; retry_at: EpochMilliseconds }
  | { type: "paid"; transaction: MonriTransaction }
  | { type: "declined"; transaction: MonriTransaction }
  | { type: "failed"; error: ProviderEffectError }
  | { type: "confirmed_made"; transaction_id: string }
  | { type: "confirmed_not_made" };

export interface MonriCardPayment {
  payment_method: PackageMemberCard;
  purpose: CardPaymentPurpose;
  status: MonriCardPaymentStatus;
  refunds: MonriRefund[];
  receipt_device: CardReceiptDevice;
}

export interface RecordedPayment {
  method: RecordedMethod;
  reference: string | null;
  cashier_identity_id: string | null;
  status: RecordedPaymentStatus;
  refunds: RecordedRefund[];
}

export type PaymentType =
  | ({ type: "stripe_checkout" } & StripeCheckoutPayment)
  | ({ type: "stripe_card" } & StripeCardPayment)
  | ({ type: "monri_checkout" } & MonriCheckoutPayment)
  | ({ type: "monri_card" } & MonriCardPayment)
  | ({ type: "recorded" } & RecordedPayment);

export type PaymentTypeName = PaymentType["type"];

export type AccountPaymentOperation = "charge" | "refund" | "void" | "refund_not_made";

export type PaymentHoldReason =
  | { type: "money_after_end" }
  | { type: "amount_mismatch" }
  | { type: "second_charge" }
  | { type: "unknown_provider_state"; object_id: string; state: string }
  | { type: "dispute_currency" }
  | { type: "account_outcome_disagrees"; operation: AccountPaymentOperation }
  | { type: "refund_amount_mismatch"; refund_id: string; reported: Money }
  | { type: "binding_mismatch"; intent_id: string }
  | { type: "refusal_disagrees"; http_status: number; intent_id: string; state: string }
  | { type: "unproven_card_attempt" }
  | { type: "unproven_refund"; refund_id: string };

export interface PaymentHold {
  id: string;
  reason: PaymentHoldReason;
  opened_at: EpochMilliseconds;
  status: PaymentHoldStatus;
}

export type PaymentHoldStatus =
  | { type: "open" }
  | { type: "resolved"; note: string; at: EpochMilliseconds };

export type PaymentVoid =
  | { type: "available" }
  | { type: "not_recorded" }
  | { type: "voided" }
  | { type: "refunded" }
  | { type: "receipted" };

export interface Payment {
  id: string;
  tenant_id: string;
  order_id: string;
  payment_option_id: string;
  payment_option_key: string;
  money: Money;
  type: PaymentType;
  holds: PaymentHold[];
  status: PaymentStatusName;
  void: PaymentVoid;
  access: PermissionAction;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface ClientPayment {
  id: string;
  tenant_id: string;
  order_id: string;
  payment_option_id: string;
  payment_option_key: string;
  money: Money;
  type: ClientPaymentType;
  holds: ClientPaymentHold[];
  status: PaymentStatusName;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type ClientPaymentType =
  | ({ type: "stripe_checkout" } & ClientStripeCheckoutPayment)
  | ({ type: "stripe_card" } & ClientStripeCardPayment)
  | ({ type: "monri_checkout" } & ClientMonriCheckoutPayment)
  | ({ type: "monri_card" } & ClientMonriCardPayment)
  | ({ type: "recorded" } & ClientRecordedPayment);

export interface ClientStripeCheckoutPayment {
  return_url: string;
  expires_at: EpochMilliseconds;
  status: ClientStripeCheckoutStatus;
  refunds: ClientStripeRefund[];
  disputes: StripeDispute[];
}

export type ClientStripeCheckoutStatus =
  | { type: "pending" }
  | { type: "creating" }
  | { type: "unknown" }
  | { type: "open"; stripe_checkout_session_id: string }
  | { type: "closing"; stripe_checkout_session_id: string }
  | {
      type: "paid";
      stripe_payment_intent_id: string;
      stripe_charge_id: string;
      amount: number;
    }
  | { type: "expired" }
  | { type: "failed" };

export interface ClientStripeCardPayment {
  payment_method: PackageMemberSelfCard;
  purpose: CardPaymentPurpose;
  status: ClientStripeCardPaymentStatus;
  refunds: ClientStripeRefund[];
  disputes: StripeDispute[];
}

export type ClientStripeCardPaymentStatus =
  | { type: "pending" }
  | { type: "charging" }
  | { type: "unknown" }
  | { type: "requires_action"; stripe_payment_intent_id: string }
  | { type: "closing"; stripe_payment_intent_id: string }
  | {
      type: "paid";
      stripe_payment_intent_id: string;
      stripe_charge_id: string;
      amount: number;
    }
  | { type: "cancelled"; stripe_payment_intent_id: string }
  | { type: "failed" }
  | { type: "confirmed_made"; stripe_payment_intent_id: string }
  | { type: "confirmed_not_made" };

export interface ClientMonriCheckoutPayment {
  status: ClientMonriCheckoutStatus;
  refunds: ClientMonriRefund[];
}

export type ClientMonriCheckoutStatus =
  | { type: "pending" }
  | { type: "creating" }
  | { type: "unknown" }
  | { type: "open" }
  | { type: "paid"; transaction: ClientMonriTransaction }
  | { type: "failed" }
  | { type: "cancelled" }
  | { type: "confirmed_made"; transaction_id: string };

export interface ClientOrderPayments {
  order_id: string;
  payments: ClientPayment[];
}

export interface ClientMonriTransaction {
  transaction_id: string;
  amount: number;
  created_at: EpochMilliseconds;
}

export interface ClientMonriCardPayment {
  payment_method: PackageMemberSelfCard;
  purpose: CardPaymentPurpose;
  status: ClientMonriCardPaymentStatus;
  refunds: ClientMonriRefund[];
}

export type ClientMonriCardPaymentStatus =
  | { type: "pending" }
  | { type: "charging" }
  | { type: "unknown" }
  | { type: "paid"; transaction: ClientMonriTransaction }
  | { type: "declined"; transaction: ClientMonriTransaction }
  | { type: "failed" }
  | { type: "confirmed_made"; transaction_id: string }
  | { type: "confirmed_not_made" };

export interface ClientRecordedPayment {
  method: RecordedMethod;
  status: ClientRecordedPaymentStatus;
  refunds: ClientRecordedRefund[];
}

export type ClientRecordedPaymentStatus =
  | { type: "active" }
  | { type: "voided"; at: EpochMilliseconds };

export interface ClientStripeRefund {
  id: string;
  money: Money;
  status: ClientStripeRefundStatus;
  created_at: EpochMilliseconds;
}

export type ClientStripeRefundStatus =
  | { type: "requested" }
  | { type: "creating" }
  | { type: "unknown"; stripe_refund_id: string | null }
  | { type: "pending"; stripe_refund_id: string }
  | {
      type: "succeeded";
      stripe_refund_id: string;
      balance_transaction_id: string;
    }
  | {
      type: "returned";
      stripe_refund_id: string;
      balance_transaction_id: string;
      failure_balance_transaction_id: string;
    }
  | { type: "failed"; stripe_refund_id: string }
  | { type: "cancelled"; stripe_refund_id: string }
  | { type: "refused" }
  | { type: "not_sent" };

export interface ClientMonriRefund {
  id: string;
  money: Money;
  status: ClientMonriRefundStatus;
  created_at: EpochMilliseconds;
}

export type ClientMonriRefundStatus =
  | { type: "requested" }
  | { type: "sending" }
  | { type: "unknown" }
  | { type: "succeeded"; transaction: ClientMonriTransaction }
  | { type: "declined"; transaction: ClientMonriTransaction }
  | { type: "not_sent" }
  | { type: "confirmed_made"; transaction_id: string }
  | { type: "confirmed_not_made" };

export interface ClientRecordedRefund {
  id: string;
  money: Money;
  status: ClientRecordedRefundStatus;
  created_at: EpochMilliseconds;
}

export interface ClientRecordedRefundSent {
  recorded_at: EpochMilliseconds;
  method: ClientRecordedRefundMethod;
}

export interface ClientRecordedRefundReturned {
  recorded_at: EpochMilliseconds;
}

export type ClientRecordedRefundStatus =
  | { type: "requested" }
  | { type: "sent"; sent: ClientRecordedRefundSent }
  | {
      type: "returned";
      sent: ClientRecordedRefundSent;
      returned: ClientRecordedRefundReturned;
    }
  | { type: "cancelled" };

export interface ClientPaymentHold {
  id: string;
  opened_at: EpochMilliseconds;
  status: ClientPaymentHoldStatus;
}

export type ClientPaymentHoldStatus =
  | { type: "open" }
  | { type: "resolved"; at: EpochMilliseconds };

export type PaymentStatusName =
  | "pending"
  | "open"
  | "requires_action"
  | "paid"
  | "expired"
  | "cancelled"
  | "declined"
  | "failed"
  | "unknown"
  | "closing"
  | "voided";

export interface MonriComponentsAction {
  type: "monri_components";
  environment: MonriEnvironment;
  authenticity_token: string;
  client_secret: string;
  save_card: boolean;
  runs_on: PaymentRunsOn;
}

export interface StripeEmbeddedCheckoutPaymentAction {
  type: "stripe_embedded_checkout";
  publishable_key: string;
  client_secret: string;
  expires_at: EpochMilliseconds;
  runs_on: PaymentRunsOn;
}

export interface StripeCardConfirmationPaymentAction {
  type: "stripe_card_confirmation";
  publishable_key: string;
  client_secret: string;
  stripe_payment_method_id: string;
  runs_on: PaymentRunsOn;
}

export type CheckoutPaymentAction =
  | { type: "none" }
  | StripeEmbeddedCheckoutPaymentAction
  | MonriComponentsAction
  | StripeCardConfirmationPaymentAction;

export interface StripeEvent {
  event_type: string;
  object_id: string;
}

export interface ResendEvent {
  event_type: string;
  email_id: string;
  occurred_at: EpochMilliseconds;
  outgoing_message_id: string | null;
  message_id: string | null;
  from: string | null;
  recipients: string[];
  failure: EmailReportFailure;
}

export type EmailReportFailure = { type: "none" } | { type: "failed"; failure: EmailFailure };

export type MonriTransactionType =
  "authorize" | "purchase" | "capture" | "refund" | "void";

export type MonriTransactionStatus = "approved" | "declined";

export interface MonriTransactionFact {
  transaction_id: string;
  order_number: string;
  amount: number;
  currency: string;
  transaction_type: MonriTransactionType;
  status: MonriTransactionStatus;
  response_code: string;
  created_at: EpochMilliseconds;
}

export type TwilioCallStatus = "ringing" | "in_progress" | "completed" | "busy" | "no_answer" | "failed" | "canceled";

export type TwilioCallEvent =
  | { type: "incoming"; call_sid: string; from: string | null }
  | { type: "status"; call_sid: string; status: TwilioCallStatus }
  | { type: "menu_answered"; call_sid: string; step_key: string; digit: number | null }
  | { type: "ring_ended"; call_sid: string; step_key: string; answered: boolean }
  | { type: "recording_completed"; call_sid: string; recording_sid: string };

export type ElevenLabsCallEvent = { type: "transcription"; conversation_id: string };

export type PaymentProviderEventType =
  | {
      type: "stripe_payments";
      payment_option_id: string;
      event: StripeEvent;
    }
  | {
      type: "monri_payments";
      payment_option_id: string;
      transaction: MonriTransactionFact;
    };

export type ResendProviderEventType = { type: "resend"; provider_id: string; event: ResendEvent };

export type TwilioSmsEvent =
  | { type: "sent"; message_sid: string }
  | { type: "delivered"; message_sid: string }
  | { type: "failed"; message_sid: string; code: string };

export type PhoneMessageEvent =
  | { type: "sent"; message_id: string }
  | { type: "delivered"; message_id: string }
  | { type: "failed"; message_id: string; code: string };

export interface ReceivedPhoneMessage {
  message_id: string;
  from: string;
  to: string;
  text: string;
  received_at: EpochMilliseconds;
}

export type TwilioSmsReceivedProviderEventType = {
  type: "twilio_sms_received";
  provider_id: string;
  message: ReceivedPhoneMessage;
};

export interface ReceivedInstagramMessage {
  message_id: string;
  from_igsid: string;
  to_igsid: string;
  text: string;
  received_at: EpochMilliseconds;
}

export type InstagramReceivedProviderEventType = {
  type: "instagram_received";
  provider_id: string;
  message: ReceivedInstagramMessage;
};

export type InstagramProviderEventType = {
  type: "instagram";
  provider_id: string;
  outgoing_message_id: string;
  event: PhoneMessageEvent;
};

export type WhatsAppReceivedProviderEventType = {
  type: "whats_app_received";
  provider_id: string;
  message: ReceivedPhoneMessage;
};

export type TwilioSmsProviderEventType = {
  type: "twilio_sms";
  provider_id: string;
  outgoing_message_id: string;
  event: TwilioSmsEvent;
};

export type ViberProviderEventType = {
  type: "viber";
  provider_id: string;
  outgoing_message_id: string;
  event: PhoneMessageEvent;
};

export type WhatsAppProviderEventType = {
  type: "whats_app";
  provider_id: string;
  outgoing_message_id: string;
  event: PhoneMessageEvent;
};

export type TwilioCallProviderEventType = {
  type: "twilio_call";
  provider_id: string;
  phone_number_id: string;
  event: TwilioCallEvent;
};

export type ElevenLabsCallProviderEventType = {
  type: "eleven_labs_call";
  provider_id: string;
  conversation_message_id: string;
  event: ElevenLabsCallEvent;
};

export type ProviderEventType =
  | ResendProviderEventType
  | TwilioSmsProviderEventType
  | ViberProviderEventType
  | WhatsAppProviderEventType
  | TwilioSmsReceivedProviderEventType
  | WhatsAppReceivedProviderEventType
  | InstagramProviderEventType
  | InstagramReceivedProviderEventType
  | TwilioCallProviderEventType
  | ElevenLabsCallProviderEventType
  | PaymentProviderEventType;

export type ProviderEventTarget =
  | { type: "conversation_message"; conversation_message_id: string }
  | { type: "outgoing_message"; outgoing_message_id: string }
  | { type: "suppression"; suppression_id: string }
  | { type: "payment"; payment_id: string }
  | { type: "payment_method"; payment_method_id: string };

export type ProviderEventReviewTarget =
  | { type: "unmatched" }
  | { type: "matched"; target: ProviderEventTarget };

export type ProviderEventWaitReason =
  | { type: "received" }
  | { type: "unmatched"; reason: string }
  | { type: "retry"; reason: string };

export type ProviderEventStatus =
  | {
      type: "waiting";
      attempt: number;
      next_at: EpochMilliseconds;
      reason: ProviderEventWaitReason;
    }
  | { type: "processing"; attempt: number; until: EpochMilliseconds }
  | { type: "applied"; to: ProviderEventTarget; at: EpochMilliseconds }
  | { type: "ignored"; reason: string; at: EpochMilliseconds }
  | { type: "review"; reason: string; target: ProviderEventReviewTarget };

export type ProviderEventStatusName =
  "waiting" | "unmatched" | "processing" | "applied" | "ignored" | "review";

export interface ProviderEventOf<Type extends ProviderEventType> {
  id: string;
  tenant_id: string;
  provider_event_id: string;
  type: Type;
  status: ProviderEventStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type ProviderEvent = ProviderEventOf<ProviderEventType>;

export type PaymentProviderEvent = ProviderEventOf<PaymentProviderEventType>;

export type ResendProviderEvent = ProviderEventOf<ResendProviderEventType>;

export type TwilioCallProviderEvent = ProviderEventOf<TwilioCallProviderEventType>;

export type TwilioSmsProviderEvent = ProviderEventOf<TwilioSmsProviderEventType>;

export type TwilioSmsReceivedProviderEvent = ProviderEventOf<TwilioSmsReceivedProviderEventType>;

export type ElevenLabsCallProviderEvent = ProviderEventOf<ElevenLabsCallProviderEventType>;

export type ViberProviderEvent = ProviderEventOf<ViberProviderEventType>;

export type WhatsAppProviderEvent = ProviderEventOf<WhatsAppProviderEventType>;

export type WhatsAppReceivedProviderEvent = ProviderEventOf<WhatsAppReceivedProviderEventType>;

export type InstagramProviderEvent = ProviderEventOf<InstagramProviderEventType | InstagramReceivedProviderEventType>;

export type ProviderEventResolution = "apply" | "ignore";

export interface FindPaymentOptionsParams {
  tenant_id: string;
  key?: string;
  type_name?: PaymentOptionTypeName;
  status?: PaymentOptionStatus;
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface GetPaymentOptionParams {
  tenant_id: string;
  id: string;
}

export interface GetPaymentOptionByKeyParams {
  tenant_id: string;
  key: string;
}

export interface CreatePaymentOptionParams {
  tenant_id: string;
  id: string;
  key: string;
  fields: Field[];
  type: "manual" | "cash_on_delivery";
  status: PaymentOptionStatus;
}

export interface CreateCardPaymentOptionParams {
  tenant_id: string;
  provider_id: string;
  id: string;
  key: string;
  fields: Field[];
  status: PaymentOptionStatus;
  saved_card_terms: LocalizedMarkdown;
}

export interface UpdatePaymentOptionParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  fields: Field[];
  status: PaymentOptionStatus;
  saved_card_terms: LocalizedMarkdown | null;
}

export type FindPaymentMethodsParams = (
  | (CommercePartyQuery & { payment_option_id?: never })
  | {
      identity_id?: never;
      company_id?: never;
      company_location_id?: never;
      payment_option_id?: string;
    }
) & {
  tenant_id: string;
  limit?: number;
  cursor?: string | null;
};

export interface GetPaymentMethodParams {
  tenant_id: string;
  id: string;
}

export interface RequestPaymentMethodSetupParams {
  tenant_id: string;
  id: string;
  party: CommerceParty;
  payment_option_id: string;
  language: string;
  terms: string;
  accept_storage_and_off_session_use: true;
}

export interface CancelPaymentMethodSetupParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface RevokePaymentMethodParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export type ClientFindPaymentMethodsParams = CommercePartyQuery & {
  tenant_id: string;
  limit?: number;
  cursor?: string | null;
};

export interface ClientGetPaymentMethodParams {
  tenant_id: string;
  id: string;
}

export interface ClientRequestPaymentMethodSetupParams {
  tenant_id: string;
  id: string;
  party: CommerceParty;
  payment_option_id: string;
  language: string;
  terms: string;
  accept_storage_and_off_session_use: true;
}

export interface ClientCancelPaymentMethodSetupParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface ClientRevokePaymentMethodParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface FindPaymentsParams {
  tenant_id: string;
  order_ids?: string[];
  status?: PaymentStatusName;
  type?: PaymentTypeName;
  on_hold?: boolean;
  created_at_from?: EpochMilliseconds;
  created_at_to?: EpochMilliseconds;
  method?: RecordedMethod["type"];
  cashier_identity_id?: string;
  tenant_location_id?: string;
  updated_at_from?: EpochMilliseconds;
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface GetPaymentParams {
  tenant_id: string;
  id: string;
}

export interface RecordPaymentPart {
  id: string;
  payment_option_id: string;
  money: Money;
  method: RecordedMethod;
  reference: string | null;
}

export interface RecordPaymentsParams {
  tenant_id: string;
  order_id: string;
  fiscal_device_id: string | null;
  payments: RecordPaymentPart[];
  cashier_name?: string | null;
}

export interface RecordedPayments {
  payments: Payment[];
  fiscal_receipts: FiscalReceipt[];
}

export interface VoidPaymentParams {
  tenant_id: string;
  payment_id: string;
  expected_updated_at: EpochMilliseconds;
  reason: string;
}

export interface AllocatePaymentRefundParams {
  tenant_id: string;
  payment_id: string;
  refund_id: string;
  expected_updated_at: EpochMilliseconds;
  application: RefundApplication;
  cashier_name?: string | null;
}

export interface CreatePaymentRefundParams {
  tenant_id: string;
  payment_id: string;
  id: string;
  money: Money;
  reason: RefundReason;
  application: RefundApplication;
  notify_buyer: boolean;
  cashier_name?: string | null;
}

export interface RecordMadeRefundParams {
  tenant_id: string;
  payment_id: string;
  id: string;
  money: Money;
  reason: RefundReason;
  application: RefundApplication;
  notify_buyer: boolean;
  transaction_id: string;
  cashier_name?: string | null;
}

export type RefundReceiptInput =
  | { type: "sent"; reference: string; method: RecordedRefundMethod }
  | { type: "returned"; reference: string };

export interface RecordRefundReceiptParams {
  tenant_id: string;
  payment_id: string;
  refund_id: string;
  expected_updated_at: EpochMilliseconds;
  receipt: RefundReceiptInput;
}

export interface CancelPaymentRefundParams {
  tenant_id: string;
  payment_id: string;
  refund_id: string;
  expected_updated_at: EpochMilliseconds;
}

export type MonriConfirmation =
  { type: "made"; transaction_id: string } | { type: "not_made" };

export interface ResolvePaymentRefundParams {
  tenant_id: string;
  payment_id: string;
  refund_id: string;
  expected_updated_at: EpochMilliseconds;
  outcome: MonriConfirmation;
}

export type ChargeResolution =
  | { type: "made"; transaction_id: string }
  | { type: "payment_intent"; stripe_payment_intent_id: string }
  | { type: "not_made" };

export interface ResolvePaymentChargeParams {
  tenant_id: string;
  payment_id: string;
  expected_updated_at: EpochMilliseconds;
  outcome: ChargeResolution;
}

export interface ResolvePaymentHoldParams {
  tenant_id: string;
  payment_id: string;
  expected_updated_at: EpochMilliseconds;
  hold_id: string;
  note: string;
}

export interface FindPaymentProviderEventsParams {
  tenant_id: string;
  payment_option_id: string;
  status: ProviderEventStatusName;
  limit?: number;
  cursor?: string | null;
}

export interface GetPaymentProviderEventParams {
  tenant_id: string;
  id: string;
}

export interface ResolvePaymentProviderEventParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  resolution: ProviderEventResolution;
}
