import type { CalendarDate, Duration, EpochMilliseconds } from "./time";
import type {
  Party,
  PartyQuery,
  LocalizedMarkdown,
  Money,
  OptionalText,
  PlaceOfSale,
  ProviderEffectError,
  ProviderOperationClaim,
  SortDirection,
  SpaceActor,
} from "./common";
import type { ProviderEnvironment, ProviderStatus } from "./spaceProvider";
import type { FiscalReceipt, TaxCoreDocumentType } from "./fiscalReceipt";
import type { PermissionAction } from "./permission";

export type PaymentRunsOn =
  | { type: "provider" }
  | { type: "simulator"; api_url: string };

export type PreviousWebhookSecret = { type: "none" } | { type: "overlap"; expires_at: EpochMilliseconds };

export interface StripeWebhookEndpoint {
  endpoint_id: string;
  previous_signing_secret: PreviousWebhookSecret;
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

export type PaymentMethodTerms = { type: "disabled" } | { type: "enabled"; terms: LocalizedMarkdown };

export interface StripeCheckoutLogin {
  provider_id: string;
  provider_status: ProviderStatus;
  provider_updated_at: EpochMilliseconds;
  account_id: string;
  environment: ProviderEnvironment;
  publishable_key: string;
  charges_enabled: boolean;
  account_checked_at: EpochMilliseconds;
  webhook: StripeWebhook;
  payment_method_terms: PaymentMethodTerms;
}

export interface MonriConnection {
  provider_id: string;
  provider_status: ProviderStatus;
  provider_updated_at: EpochMilliseconds;
  environment: ProviderEnvironment;
  previous_webhook_secret: PreviousWebhookSecret;
  payment_method_terms: PaymentMethodTerms;
}

export type PaymentOptionType =
  | { type: "cash_on_delivery" }
  | { type: "manual" }
  | { type: "manual_prepaid"; pays_within: Duration }
  | ({ type: "stripe" } & StripeCheckoutLogin)
  | ({ type: "monri" } & MonriConnection);

export type PaymentOptionTypeName = PaymentOptionType["type"];

export type PaymentOptionStatus = { type: "active" } | { type: "disabled" };

export interface PaymentOption {
  id: string;
  space_id: string;
  key: string;
  type: PaymentOptionType;
  status: PaymentOptionStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface StorefrontPaymentOption {
  id: string;
  key: string;
  type: PaymentOptionTypeName;
  pays_within?: Duration;
  payment_method_terms: LocalizedMarkdown | null;
}

export type ConsentActor =
  | { type: "party"; identity_id: string }
  | { type: "space"; actor: SpaceActor };

export interface PaymentMethodConsent {
  accepted_at: EpochMilliseconds;
  accepted_by: ConsentActor;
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
  | { type: "revoked" }
  | { type: "detached_at_stripe"; stripe_customer_id: string }
  | { type: "gave_up"; stripe_customer_id: string };

export interface StripeCard {
  stripe_customer_id: string;
  stripe_payment_method_id: string;
  details: CardDetails;
}

export type StripeDedicatedStatus =
  | { type: "requested" }
  | { type: "creating_customer"; claim: ProviderOperationClaim }
  | { type: "unknown_before_customer"; error: ProviderEffectError }
  | { type: "creating_setup"; stripe_customer_id: string; claim: ProviderOperationClaim }
  | {
      type: "unknown_before_setup";
      stripe_customer_id: string;
      error: ProviderEffectError;
    }
  | {
      type: "requires_action";
      stripe_customer_id: string;
      stripe_setup_intent_id: string;
      stripe_status: string;
    }
  | { type: "ready"; card: StripeCard }
  | { type: "revoking"; card: StripeCard; claim: ProviderOperationClaim }
  | { type: "failed"; error: ProviderEffectError }
  | { type: "cancelled" }
  | { type: "removed"; details: CardDetails; reason: CardRemoval };

export type StripeFromPaymentStatus =
  | { type: "requested" }
  | { type: "ready"; card: StripeCard }
  | { type: "revoking"; card: StripeCard; claim: ProviderOperationClaim }
  | { type: "failed"; error: ProviderEffectError }
  | { type: "removed"; details: CardDetails; reason: CardRemoval };

export interface MonriCardToken {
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
  | { type: "reported"; token: MonriCardToken; details: CardDetails }
  | { type: "ready"; token: MonriCardToken; details: CardDetails }
  | { type: "failed"; error: MonriCardFailure }
  | { type: "removed"; details: CardDetails };

export type PaymentMethodType =
  | { type: "stripe_dedicated"; status: StripeDedicatedStatus }
  | { type: "stripe_from_payment"; payment_id: string; status: StripeFromPaymentStatus }
  | { type: "monri"; payment_id: string; status: MonriCardStatus };

export interface PaymentMethod {
  id: string;
  space_id: string;
  party: Party;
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

export interface StorefrontPaymentMethod {
  id: string;
  space_id: string;
  party: Party;
  payment_option_id: string;
  consent: StorefrontPaymentMethodConsent;
  type: StorefrontPaymentMethodType;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface StorefrontPaymentMethodConsent {
  accepted_at: EpochMilliseconds;
  language: string;
  terms: string;
}

export type StorefrontPaymentMethodType =
  | { type: "stripe_dedicated"; status: StorefrontStripeDedicatedStatus }
  | { type: "stripe_from_payment"; payment_id: string; status: StorefrontStripeFromPaymentStatus }
  | { type: "monri"; payment_id: string; status: StorefrontMonriCardStatus };

export type StorefrontCardRemoval = { type: "revoked" } | { type: "detached_at_stripe" } | { type: "gave_up" };

export type StorefrontStripeDedicatedStatus =
  | { type: "requested" }
  | { type: "creating_customer" }
  | { type: "unknown_before_customer" }
  | { type: "creating_setup"; stripe_customer_id: string }
  | { type: "unknown_before_setup"; stripe_customer_id: string }
  | {
      type: "requires_action";
      stripe_customer_id: string;
      stripe_setup_intent_id: string;
      stripe_status: string;
    }
  | { type: "ready"; card: StripeCard }
  | { type: "revoking"; card: StripeCard }
  | { type: "failed" }
  | { type: "cancelled" }
  | { type: "removed"; details: CardDetails; reason: StorefrontCardRemoval };

export type StorefrontStripeFromPaymentStatus =
  | { type: "requested" }
  | { type: "ready"; card: StripeCard }
  | { type: "revoking"; card: StripeCard }
  | { type: "failed" }
  | { type: "removed"; details: CardDetails; reason: StorefrontCardRemoval };

export type StorefrontMonriCardStatus =
  | { type: "requested" }
  | { type: "reported"; details: CardDetails }
  | { type: "ready"; details: CardDetails }
  | { type: "failed" }
  | { type: "removed"; details: CardDetails };

export interface StorefrontPaymentMethodSetupStart {
  method: StorefrontPaymentMethod;
  client_secret: string | null;
  publishable_key: string | null;
  runs_on: PaymentRunsOn;
}

export type ProviderCallStatus =
  | { type: "requested" }
  | { type: "sending"; claim: ProviderOperationClaim }
  | { type: "unknown"; error: ProviderEffectError; retry_at: EpochMilliseconds }
  | { type: "gave_up"; error: ProviderEffectError }
  | { type: "refused"; error: ProviderEffectError }
  | { type: "not_sent"; error: ProviderEffectError };

export type CardReceiptDevice =
  | { type: "no_receipt" }
  | { type: "device"; fiscal_device_id: string };

export type RefundReason =
  "party_request" | "duplicate" | "fraudulent" | "other";

export interface PaymentRefundAllocation {
  order_credit_line_id: string;
  amount: number;
}

export type PaymentRefundApplication =
  | { type: "commercial_credit"; allocations: PaymentRefundAllocation[] }
  | { type: "overpayment"; reason: string };

export type FiscalCashier = { type: "online" } | { type: "named"; name: string; tax_id: OptionalText };

export interface PaymentRefundRequest {
  cashier: FiscalCashier;
  reason: RefundReason;
  application: PaymentRefundApplication;
  notify_party: boolean;
}

export type StripeRefundStatus =
  | { type: "requested" }
  | { type: "sending"; claim?: ProviderOperationClaim }
  | { type: "unknown_before_id"; error?: ProviderEffectError; retry_at?: EpochMilliseconds }
  | { type: "gave_up"; error?: ProviderEffectError }
  | {
      type: "unknown";
      stripe_refund_id: string;
      error?: ProviderEffectError;
    }
  | { type: "pending"; stripe_refund_id: string }
  | { type: "succeeded"; stripe_refund_id: string; balance_transaction_id: string; refunded_at: EpochMilliseconds }
  | {
      type: "returned";
      stripe_refund_id: string;
      balance_transaction_id: string;
      failure_balance_transaction_id: string;
      code: OptionalText;
      refunded_at: EpochMilliseconds;
      returned_at: EpochMilliseconds;
    }
  | { type: "failed"; stripe_refund_id: string; code: OptionalText }
  | { type: "cancelled"; stripe_refund_id: string }
  | { type: "refused"; error?: ProviderEffectError }
  | { type: "not_sent"; error?: ProviderEffectError }
  | { type: "confirmed_made"; stripe_refund_id: string; refunded_at: EpochMilliseconds }
  | { type: "confirmed_not_made_before_id" }
  | { type: "confirmed_not_made"; stripe_refund_id: string };

export type DashboardRefundAllocation =
  | { type: "unallocated" }
  | {
      type: "commercial_credit";
      allocations: PaymentRefundAllocation[];
      cashier: FiscalCashier;
      notify_party: boolean;
    }
  | {
      type: "overpayment";
      reason: string;
      cashier: FiscalCashier;
      notify_party: boolean;
    };

export type StripeDashboardRefundStatus =
  | {
      type: "unknown";
      stripe_refund_id: string;
      error?: ProviderEffectError;
    }
  | { type: "pending"; stripe_refund_id: string }
  | { type: "succeeded"; stripe_refund_id: string; balance_transaction_id: string; refunded_at: EpochMilliseconds }
  | {
      type: "returned";
      stripe_refund_id: string;
      balance_transaction_id: string;
      failure_balance_transaction_id: string;
      code: OptionalText;
      refunded_at: EpochMilliseconds;
      returned_at: EpochMilliseconds;
    }
  | { type: "failed"; stripe_refund_id: string; code: OptionalText }
  | { type: "cancelled"; stripe_refund_id: string }
  | { type: "confirmed_made"; stripe_refund_id: string; refunded_at: EpochMilliseconds }
  | { type: "confirmed_not_made"; stripe_refund_id: string };

export interface MonriTransaction {
  transaction_id: string;
  amount: number;
  response_code?: string;
  created_at: EpochMilliseconds;
}

export type MonriRefundStatus =
  | { type: "requested" }
  | { type: "sending"; claim?: ProviderOperationClaim }
  | { type: "unknown"; error?: ProviderEffectError }
  | { type: "succeeded"; transaction: MonriTransaction }
  | { type: "declined"; transaction: MonriTransaction }
  | { type: "not_sent"; error?: ProviderEffectError }
  | { type: "confirmed_made"; transaction_id: string; refunded_at: EpochMilliseconds }
  | { type: "confirmed_not_made" };

export type RecordedMethod =
  | { type: "cash" }
  | { type: "card" }
  | { type: "bank_transfer"; received_on: CalendarDate }
  | { type: "other" };

export type RecordedPaymentStatus =
  | { type: "active" }
  | { type: "voided"; reason?: string; at: EpochMilliseconds };

export type RecordedRefundMethod =
  | { type: "cash"; reference: OptionalText }
  | { type: "cash_with_identity_document"; document_type: TaxCoreDocumentType; number: string; reference: OptionalText }
  | { type: "cash_with_identity_document_erased"; document_type: TaxCoreDocumentType; reference: OptionalText }
  | { type: "card"; reference: OptionalText }
  | { type: "bank_transfer"; reference: string; sent_on: CalendarDate }
  | { type: "other"; reference: OptionalText };

export interface RecordedRefundSent {
  recorded_at: EpochMilliseconds;
  method: RecordedRefundMethod;
  recorded_by: SpaceActor;
  place_of_sale: PlaceOfSale;
}

export interface RecordedRefundReturned {
  reference?: OptionalText;
  returned_on: CalendarDate;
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

export type PaymentRefundType =
  | { type: "stripe"; request?: PaymentRefundRequest; status: StripeRefundStatus }
  | {
      type: "stripe_dashboard";
      reason?: OptionalText;
      allocation?: DashboardRefundAllocation;
      status: StripeDashboardRefundStatus;
    }
  | { type: "monri"; request?: PaymentRefundRequest; status: MonriRefundStatus }
  | { type: "recorded"; request?: PaymentRefundRequest; status: RecordedRefundStatus };

export type PaymentRefundTypeName = PaymentRefundType["type"];

export interface PaymentRefund {
  id: string;
  space_id: string;
  order_id: string;
  payment_id: string;
  money: Money;
  type: PaymentRefundType;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type DisputeStatus =
  | { type: "warning_needs_response"; due_at: EpochMilliseconds }
  | { type: "warning_response_not_allowed" }
  | { type: "warning_under_review" }
  | { type: "warning_closed" }
  | { type: "needs_response"; due_at: EpochMilliseconds }
  | { type: "response_not_allowed" }
  | { type: "under_review" }
  | { type: "won" }
  | { type: "lost" }
  | { type: "prevented" }
  | { type: "unknown" };

export type DisputeBalanceChange =
  | { type: "withdrawn"; balance_transaction_id?: string; money: Money }
  | { type: "reinstated"; balance_transaction_id?: string; money: Money }
  | { type: "fee"; balance_transaction_id?: string; money: Money };

export interface StripeDispute {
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
      paid_at: EpochMilliseconds;
    }
  | { type: "expired" }
  | { type: "failed"; error?: ProviderEffectError }
  | {
      type: "confirmed_made";
      stripe_payment_intent_id: string;
      stripe_charge_id: string;
      paid_at: EpochMilliseconds;
    }
  | { type: "confirmed_not_made" };

export type CardPaymentPurpose = "renewal" | "card_update";

export type StripeCardPaymentStatus =
  | { type: "pending" }
  | { type: "charging"; claim?: ProviderOperationClaim }
  | { type: "unknown_before_id"; error?: ProviderEffectError; retry_at?: EpochMilliseconds }
  | { type: "unknown"; error?: ProviderEffectError }
  | { type: "requires_action"; stripe_payment_intent_id: string; at: EpochMilliseconds }
  | { type: "closing"; stripe_payment_intent_id: string; call?: ProviderCallStatus }
  | {
      type: "paid";
      stripe_payment_intent_id: string;
      stripe_charge_id: string;
      amount: number;
      paid_at: EpochMilliseconds;
    }
  | { type: "cancelled"; stripe_payment_intent_id: string }
  | { type: "failed"; error?: ProviderEffectError }
  | {
      type: "confirmed_made";
      stripe_payment_intent_id: string;
      stripe_charge_id: string;
      paid_at: EpochMilliseconds;
    }
  | { type: "confirmed_not_made" };

export type MonriCheckoutStatus =
  | { type: "pending" }
  | { type: "creating"; claim?: ProviderOperationClaim }
  | { type: "unknown"; error?: ProviderEffectError }
  | { type: "open" }
  | { type: "paid"; transaction: MonriTransaction; paid_at: EpochMilliseconds }
  | { type: "failed"; error?: ProviderEffectError }
  | { type: "cancelled" }
  | { type: "confirmed_made"; transaction_id: string; paid_at: EpochMilliseconds };

export type MonriCardPaymentStatus =
  | { type: "pending" }
  | { type: "charging"; claim?: ProviderOperationClaim }
  | { type: "unknown"; error?: ProviderEffectError }
  | { type: "paid"; transaction: MonriTransaction; paid_at: EpochMilliseconds }
  | { type: "declined"; transaction: MonriTransaction }
  | { type: "failed"; error?: ProviderEffectError }
  | { type: "confirmed_made"; transaction_id: string; paid_at: EpochMilliseconds }
  | { type: "confirmed_not_made" };

export type PaymentType =
  | {
      type: "stripe_checkout";
      return_url: string;
      expires_at: EpochMilliseconds;
      status: StripeCheckoutStatus;
      disputes: StripeDispute[];
      receipt_device?: CardReceiptDevice;
    }
  | {
      type: "stripe_card";
      payment_method_id: string;
      accepted_at: EpochMilliseconds;
      purpose: CardPaymentPurpose;
      status: StripeCardPaymentStatus;
      disputes: StripeDispute[];
      receipt_device?: CardReceiptDevice;
    }
  | { type: "monri_checkout"; status: MonriCheckoutStatus; receipt_device?: CardReceiptDevice }
  | {
      type: "monri_card";
      payment_method_id: string;
      accepted_at: EpochMilliseconds;
      purpose: CardPaymentPurpose;
      status: MonriCardPaymentStatus;
      receipt_device?: CardReceiptDevice;
    }
  | {
      type: "recorded";
      method: RecordedMethod;
      reference?: OptionalText;
      recorded_by: SpaceActor;
      place_of_sale: PlaceOfSale;
      status: RecordedPaymentStatus;
    };

export type PaymentTypeName = PaymentType["type"];

export type PaymentHoldReason =
  | { type: "money_after_end" }
  | { type: "refund_after_end"; refund_id: string }
  | { type: "second_charge"; object_id: string }
  | { type: "amount_mismatch" }
  | { type: "refund_amount_mismatch"; refund_id: string; reported: Money }
  | { type: "dispute_currency_mismatch" }
  | { type: "charge_disagrees"; object_id: string; state: string; reported: Money }
  | { type: "refund_disagrees"; object_id: string; movement_ids: string[]; state: string; reported: Money }
  | { type: "void_disagrees"; object_id: string; state: string; reported: Money }
  | { type: "refusal_disagrees"; object_id: string; state: string }
  | { type: "belongs_elsewhere"; object_id: string }
  | { type: "close_failed"; object_id: string }
  | { type: "unproven_charge" }
  | { type: "unproven_refund"; refund_id: string }
  | { type: "unknown_provider_state"; object_id: string; state: string };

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
  refunds: PaymentRefund[];
  status: PaymentStatusName;
  void?: PaymentVoid;
  access?: PermissionAction;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface PaymentsByOrder {
  order_id: string;
  payments: Payment[];
}

export interface OrderCheckoutPayment {
  payment: Payment;
  action: CheckoutPaymentAction;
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
  environment: ProviderEnvironment;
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
  status?: PaymentOptionStatus["type"];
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

export type LocalPaymentOptionType =
  | { type: "manual" }
  | { type: "manual_prepaid"; pays_within: Duration }
  | { type: "cash_on_delivery" };

export interface CreatePaymentOptionParams {
  space_id: string;
  id: string;
  key: string;
  type: LocalPaymentOptionType;
  status: PaymentOptionStatus;
}

export interface CreateCardPaymentOptionParams {
  space_id: string;
  provider_id: string;
  id: string;
  key: string;
  status: PaymentOptionStatus;
  payment_method_terms: PaymentMethodTerms;
}

export interface UpdatePaymentOptionParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  status: PaymentOptionStatus;
  payment_method_terms: PaymentMethodTerms | null;
  pays_within: Duration | null;
}

export type FindPaymentMethodsParams = (
  | (PartyQuery & { payment_option_id?: never })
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
  party: Party;
  payment_option_id: string;
  language: string;
  terms: string;
  accept_storage_and_off_session_use: boolean;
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

export type StorefrontFindPaymentMethodsParams = PartyQuery & {
  space_id: string;
  limit?: number;
  cursor?: string | null;
};

export interface StorefrontGetPaymentMethodParams {
  space_id: string;
  id: string;
}

export interface StorefrontRequestPaymentMethodSetupParams {
  space_id: string;
  id: string;
  party: Party;
  payment_option_id: string;
  language: string;
  terms: string;
  accept_storage_and_off_session_use: boolean;
}

export interface StorefrontCancelPaymentMethodSetupParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface StorefrontRevokePaymentMethodParams {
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
  recorded_by_identity_id?: string;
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
  place_of_sale: PlaceOfSale;
}

export interface RecordPaymentsParams {
  space_id: string;
  order_id: string;
  fiscal_device_id: string | null;
  payments: RecordPaymentPart[];
  cashier_name?: string | null;
  cashier_tax_id?: string | null;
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
  notify_party: boolean;
  recorded?: boolean;
  cashier_name?: string | null;
  cashier_tax_id?: string | null;
}

export interface CreatePaymentRefundParams {
  space_id: string;
  payment_id: string;
  id: string;
  money: Money;
  reason: RefundReason;
  application: PaymentRefundApplication;
  notify_party: boolean;
  recorded: boolean;
  cashier_name?: string | null;
  cashier_tax_id?: string | null;
}

export interface RecordMadePaymentRefundParams {
  space_id: string;
  payment_id: string;
  id: string;
  money: Money;
  reason: RefundReason;
  application: PaymentRefundApplication;
  notify_party: boolean;
  transaction_id: string;
  refunded_at: EpochMilliseconds;
  cashier_name?: string | null;
  cashier_tax_id?: string | null;
}

export type PaymentRefundReceiptInput =
  | { type: "sent"; method: RecordedRefundMethod; place_of_sale: PlaceOfSale }
  | { type: "returned"; reference: string; returned_on: CalendarDate };

export interface RecordPaymentRefundReceiptParams {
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
  | { type: "made"; transaction_id: string; refunded_at: EpochMilliseconds }
  | { type: "stripe_refund"; stripe_refund_id: string; refunded_at: EpochMilliseconds }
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
  | { type: "made"; transaction_id: string; paid_at: EpochMilliseconds }
  | { type: "payment_intent"; stripe_payment_intent_id: string; stripe_charge_id: string; paid_at: EpochMilliseconds }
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
