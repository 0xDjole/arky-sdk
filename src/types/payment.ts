import type { CalendarDate, EpochMilliseconds } from "./time";
import type { CollectionRecordField } from "./field";
import type {
  CommerceParty,
  CommercePartyQuery,
  LocalizedMarkdown,
  Money,
  ProviderEffectError,
  ProviderOperationClaim,
  SortDirection,
} from "./common";
import type { CardPaymentBinding } from "./subscription";
import type { ProviderStatus } from "./spaceProvider";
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
  | ({ type: "simulated_stripe" } & StripeConnection)
  | ({ type: "simulated_monri" } & MonriConnection);

export type PaymentOptionTypeName = PaymentOptionType["type"];

export type ClientPaymentOptionType = "cash_on_delivery" | "manual" | "stripe" | "monri";

export type PaymentOptionStatus = "active" | "disabled";

export interface PaymentOption {
  id: string;
  space_id: string;
  key: string;
  fields: CollectionRecordField[];
  type: PaymentOptionType;
  status: PaymentOptionStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface ClientPaymentOption {
  id: string;
  key: string;
  fields: CollectionRecordField[];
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
  | {
      type: "revoking";
      stripe_customer_id: string;
      stripe_payment_method_id: string;
      details: CardDetails;
      claim: ProviderOperationClaim;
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
  space_id: string;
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
  space_id: string;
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
  | {
      type: "revoking";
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
  "buyer_request" | "duplicate" | "fraudulent" | "space_closure" | "other";

export interface PaymentRefundAllocation {

  order_credit_line_id: string;
  amount: number;
}

export type PaymentRefundApplication =
  | { type: "commercial_credit"; allocations: PaymentRefundAllocation[] }
  | { type: "excess_collection"; reason: string };

export type FiscalCashier = { type: "none" } | { type: "named"; name: string; tax_id?: string | null };

export interface PaymentRefundRequest {
  cashier: FiscalCashier;
  reason: RefundReason;
  application: PaymentRefundApplication;
  notify_buyer: boolean;
}

export type StripeRefundStatus =
  | { type: "requested" }
  | { type: "creating"; claim?: ProviderOperationClaim }
  | {
      type: "unknown";
      stripe_refund_id: string | null;
      error?: ProviderEffectError;
      retry_at?: EpochMilliseconds;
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
  | { type: "confirmed_made"; stripe_refund_id: string }
  | { type: "confirmed_not_made" }
  | { type: "refused"; error?: ProviderEffectError }
  | { type: "not_sent"; error?: ProviderEffectError };

export interface StripeRefund {
  type: "stripe";
  id: string;
  money: Money;
  request?: PaymentRefundRequest;
  status: StripeRefundStatus;
  created_at: EpochMilliseconds;
}

export type StripeDashboardRefundSource =
  | { type: "unallocated"; reason: string | null }
  | { type: "allocated"; reason: string | null; application: PaymentRefundApplication };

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
  | { type: "cancelled"; stripe_refund_id: string }
  | { type: "confirmed_made"; stripe_refund_id: string }
  | { type: "confirmed_not_made" };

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
  response_code?: string;
  created_at: EpochMilliseconds;
}

export type MonriRefundStatus =
  | { type: "requested" }
  | { type: "sending"; claim?: ProviderOperationClaim }
  | { type: "unknown"; error?: ProviderEffectError; retry_at?: EpochMilliseconds }
  | { type: "succeeded"; transaction: MonriTransaction }
  | { type: "declined"; transaction: MonriTransaction }
  | { type: "not_sent"; error?: ProviderEffectError }
  | { type: "confirmed_made"; transaction_id: string }
  | { type: "confirmed_not_made" };

export interface MonriRefund {
  type: "monri";
  id: string;
  money: Money;
  request?: PaymentRefundRequest;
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
  | { type: "voided"; reason?: string; at: EpochMilliseconds };

export type RecordedRefundMethod =
  | { type: "cash" }
  | { type: "cash_with_identity_document"; number: string }
  | { type: "card" }
  | { type: "bank_transfer" }
  | { type: "other" };

export interface RecordedRefundSent {
  reference?: string;
  recorded_at: EpochMilliseconds;
  method: RecordedRefundMethod;
}

export interface RecordedRefundReturned {
  reference?: string;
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
  request?: PaymentRefundRequest;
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
  | { type: "creating"; claim?: ProviderOperationClaim }
  | { type: "unknown"; error?: ProviderEffectError; retry_at?: EpochMilliseconds }
  | { type: "open"; stripe_checkout_session_id: string }
  | { type: "closing"; stripe_checkout_session_id: string; call?: ProviderCallStatus }
  | {
      type: "paid";
      stripe_payment_intent_id: string;
      stripe_charge_id: string;
      amount: number;
    }
  | { type: "expired" }
  | { type: "failed"; error?: ProviderEffectError };

export interface StripeCheckoutPayment {
  return_url: string;
  expires_at: EpochMilliseconds;
  status: StripeCheckoutStatus;
  refunds: StripePaymentRefund[];
  disputes: StripeDispute[];
  receipt_device?: CardReceiptDevice;
}

export type CardPaymentPurpose = "renewal" | "card_update";

export type StripeCardPaymentStatus =
  | { type: "pending" }
  | { type: "charging"; claim?: ProviderOperationClaim }
  | { type: "unknown"; error?: ProviderEffectError; retry_at?: EpochMilliseconds }
  | { type: "requires_action"; stripe_payment_intent_id: string }
  | { type: "closing"; stripe_payment_intent_id: string; call?: ProviderCallStatus }
  | {
      type: "paid";
      stripe_payment_intent_id: string;
      stripe_charge_id: string;
      amount: number;
    }
  | { type: "cancelled"; stripe_payment_intent_id: string }
  | { type: "failed"; error?: ProviderEffectError }
  | { type: "confirmed_made"; stripe_payment_intent_id: string; stripe_charge_id: string }
  | { type: "confirmed_not_made" };

export interface StripeCardPayment {
  payment_method: CardPaymentBinding;
  purpose: CardPaymentPurpose;
  status: StripeCardPaymentStatus;
  refunds: StripePaymentRefund[];
  disputes: StripeDispute[];
  receipt_device?: CardReceiptDevice;
}

export type MonriCheckoutStatus =
  | { type: "pending" }
  | { type: "creating"; claim?: ProviderOperationClaim }
  | { type: "unknown"; error?: ProviderEffectError; retry_at?: EpochMilliseconds }
  | { type: "open" }
  | { type: "paid"; transaction: MonriTransaction }
  | { type: "failed"; error?: ProviderEffectError }
  | { type: "cancelled" }
  | { type: "confirmed_made"; transaction_id: string };

export interface MonriCheckoutPayment {
  status: MonriCheckoutStatus;
  refunds: MonriRefund[];
  receipt_device?: CardReceiptDevice;
}

export type MonriCardPaymentStatus =
  | { type: "pending" }
  | { type: "charging"; claim?: ProviderOperationClaim }
  | { type: "unknown"; error?: ProviderEffectError; retry_at?: EpochMilliseconds }
  | { type: "paid"; transaction: MonriTransaction }
  | { type: "declined"; transaction: MonriTransaction }
  | { type: "failed"; error?: ProviderEffectError }
  | { type: "confirmed_made"; transaction_id: string }
  | { type: "confirmed_not_made" };

export interface MonriCardPayment {
  payment_method: CardPaymentBinding;
  purpose: CardPaymentPurpose;
  status: MonriCardPaymentStatus;
  refunds: MonriRefund[];
  receipt_device?: CardReceiptDevice;
}

export interface RecordedPayment {
  method: RecordedMethod;
  reference?: string | null;
  cashier_identity_id?: string | null;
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
  | {
      type: "monri_movement_disagrees";
      transaction_id: string;
      operation: Exclude<AccountPaymentOperation, "refund_not_made">;
      amount: number;
      currency: string;
    }
  | { type: "account_outcome_disagrees"; operation: AccountPaymentOperation }
  | { type: "refund_amount_mismatch"; refund_id: string; reported: Money }
  | { type: "binding_mismatch"; intent_id: string }
  | { type: "refusal_disagrees"; http_status: number; intent_id: string; state: string }
  | { type: "unproven_card_attempt" }
  | { type: "unproven_refund"; refund_id: string };

export interface PaymentHold {
  id: string;
  reason?: PaymentHoldReason;
  opened_at: EpochMilliseconds;
  status: PaymentHoldStatus;
}

export type PaymentHoldStatus =
  | { type: "open" }
  | { type: "resolved"; note?: string; at: EpochMilliseconds };

export type PaymentVoid =
  | { type: "available" }
  | { type: "not_recorded" }
  | { type: "voided" }
  | { type: "refunded" }
  | { type: "receipted" };

export interface Payment {
  id: string;
  space_id: string;
  order_id: string;
  payment_option_id: string;
  payment_option_key: string;
  money: Money;
  type: PaymentType;
  holds: PaymentHold[];
  status: PaymentStatusName;
  void?: PaymentVoid;
  access?: PermissionAction;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface OrderPayments {
  order_id: string;
  payments: Payment[];
}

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

export interface FindPaymentOptionsParams {
  space_id: string;
  key?: string;
  type_name?: PaymentOptionTypeName;
  status?: PaymentOptionStatus;
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface PaymentOptionFindParams extends FindPaymentOptionsParams {
  index: string;
}

export interface GetPaymentOptionParams {
  space_id: string;
  id: string;
}

export interface GetPaymentOptionByKeyParams {
  space_id: string;
  key: string;
}

export interface CreatePaymentOptionParams {
  space_id: string;
  id: string;
  key: string;
  fields: CollectionRecordField[];
  type: "manual" | "cash_on_delivery";
  status: PaymentOptionStatus;
}

export interface CreateCardPaymentOptionParams {
  space_id: string;
  provider_id: string;
  id: string;
  key: string;
  fields: CollectionRecordField[];
  status: PaymentOptionStatus;
  saved_card_terms: LocalizedMarkdown;
}

export interface UpdatePaymentOptionParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  fields: CollectionRecordField[];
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
  space_id: string;
  limit?: number;
  cursor?: string | null;
};

export interface GetPaymentMethodParams {
  space_id: string;
  id: string;
}

export interface RequestPaymentMethodSetupParams {
  space_id: string;
  id: string;
  party: CommerceParty;
  payment_option_id: string;
  language: string;
  terms: string;
  accept_storage_and_off_session_use: true;
}

export interface CancelPaymentMethodSetupParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface RevokePaymentMethodParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export type ClientFindPaymentMethodsParams = CommercePartyQuery & {
  space_id: string;
  limit?: number;
  cursor?: string | null;
};

export interface ClientGetPaymentMethodParams {
  space_id: string;
  id: string;
}

export interface ClientRequestPaymentMethodSetupParams {
  space_id: string;
  id: string;
  party: CommerceParty;
  payment_option_id: string;
  language: string;
  terms: string;
  accept_storage_and_off_session_use: true;
}

export interface ClientCancelPaymentMethodSetupParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface ClientRevokePaymentMethodParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface FindPaymentsParams {
  space_id: string;
  order_ids?: string[];
  status?: PaymentStatusName;
  type?: PaymentTypeName;
  on_hold?: boolean;
  has_open_dispute?: boolean;
  has_unknown_refund?: boolean;
  created_at_from?: EpochMilliseconds;
  created_at_to?: EpochMilliseconds;
  method?: RecordedMethod["type"];
  cashier_identity_id?: string;
  location_id?: string;
  updated_at_from?: EpochMilliseconds;
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface PaymentFindParams extends FindPaymentsParams {
  index: string;
}

export interface GetPaymentParams {
  space_id: string;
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
  space_id: string;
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
  space_id: string;
  payment_id: string;
  expected_updated_at: EpochMilliseconds;
  reason: string;
}

export interface CancelPaymentParams {
  space_id: string;
  payment_id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface AllocatePaymentRefundParams {
  space_id: string;
  payment_id: string;
  refund_id: string;
  expected_updated_at: EpochMilliseconds;
  application: PaymentRefundApplication;
  cashier_name?: string | null;
}

export interface CreatePaymentRefundParams {
  space_id: string;
  payment_id: string;
  id: string;
  money: Money;
  reason: RefundReason;
  application: PaymentRefundApplication;
  notify_buyer: boolean;
  cashier_name?: string | null;
}

export interface RecordMadeRefundParams {
  space_id: string;
  payment_id: string;
  id: string;
  money: Money;
  reason: RefundReason;
  application: PaymentRefundApplication;
  notify_buyer: boolean;
  transaction_id: string;
  cashier_name?: string | null;
}

export type PaymentRefundReceiptInput =
  | { type: "sent"; reference: string; method: RecordedRefundMethod }
  | { type: "returned"; reference: string };

export interface RecordRefundReceiptParams {
  space_id: string;
  payment_id: string;
  refund_id: string;
  expected_updated_at: EpochMilliseconds;
  receipt: PaymentRefundReceiptInput;
}

export interface CancelPaymentRefundParams {
  space_id: string;
  payment_id: string;
  refund_id: string;
  expected_updated_at: EpochMilliseconds;
}

export type PaymentRefundResolution =
  | { type: "made"; transaction_id: string }
  | { type: "stripe_refund"; stripe_refund_id: string }
  | { type: "not_made" };

export type MonriConfirmation =
  { type: "made"; transaction_id: string } | { type: "not_made" };

export interface ResolvePaymentRefundParams {
  space_id: string;
  payment_id: string;
  refund_id: string;
  expected_updated_at: EpochMilliseconds;
  outcome: PaymentRefundResolution;
}

export type ChargeResolution =
  | { type: "made"; transaction_id: string }
  | { type: "payment_intent"; stripe_payment_intent_id: string; stripe_charge_id: string }
  | { type: "not_made" };

export interface ResolvePaymentChargeParams {
  space_id: string;
  payment_id: string;
  expected_updated_at: EpochMilliseconds;
  outcome: ChargeResolution;
}

export interface ResolvePaymentHoldParams {
  space_id: string;
  payment_id: string;
  expected_updated_at: EpochMilliseconds;
  hold_id: string;
  note: string;
}

export interface ExhaustedPayment {
  job_id: string;
  payment_option_id: string;
  type: "stripe" | "monri";
  received_at: EpochMilliseconds;
  budget_started_at: EpochMilliseconds;
  attempts: number;
}

export interface FindIncomingPaymentsParams {
  space_id: string;
  cursor?: string | null;
}

export interface RetryIncomingPaymentParams extends FindIncomingPaymentsParams {
  job_id: string;
  payment_option_id: string;
  expected_budget_started_at: EpochMilliseconds;
}

export interface DismissIncomingPaymentParams extends RetryIncomingPaymentParams {}
