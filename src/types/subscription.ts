import type { PlanFeatures } from "./space";
import type { EpochMilliseconds } from "./time";
import type {
  CommerceParty,
  Currency,
  DeliveryDestination,
  DeliveryDestinationInput,
  Money,
  EmailContact,
  OptionalAddress,
  PostalAddressInput,
  PurchaseOrder,
  TimeRange,
  When,
} from "./common";
import { ArkyError } from "./apiError";
import type { SubscriptionDeliveryRateOffer } from "./cart";
import type { UsageWindow } from "./order";
import type { AcceptedPrice } from "./price";
import type {
  AccessPlanFeeTax,
  AccessPlanSwitch,
  OneTimeStay,
  RecurringCadence,
  RenewalRules,
  CancellationSettlement,
  GrantItemDelivery,
  MinimumScope,
  GrantUnit,
  ItemReset,
  MeasuredVariant,
  SubscriptionStay,
} from "./accessOffering";

export type SwitchSettlementStatus =
  | { type: "reserved" }
  | { type: "applied"; order_credit_line_id: string }
  | { type: "released" };

export interface SwitchSettlement {
  source_order_id: string;
  amount_to_apply: number;
  refund_remainder: number;
  status: SwitchSettlementStatus;
}

export type SwitchResult =
  | { type: "difference_prorated"; charge: number }
  | { type: "difference_waived"; waived: number }
  | { type: "restarted_forfeit"; charge: number; forfeited: number }
  | { type: "restarted_apply"; charge: number; settlement: SwitchSettlement }
  | { type: "restarted_refund"; charge: number; settlement: SwitchSettlement };

export type SwitchAdjustment =
  | { type: "none" }
  | {
      type: "switched";
      source_order_line_id: string;
      from_access_plan_id: string;
      to_access_plan_id: string;
      covered_period: TimeRange;
      effective_at: EpochMilliseconds;
      source_total: number;
      target_total: number;
      result: SwitchResult;
    };

export interface CardPaymentBinding {
  payment_method_id: string;
  accepted_at: EpochMilliseconds;
}

export type SubscriptionPaymentMethod =
  | { type: "none" }
  | { type: "card"; binding: CardPaymentBinding };

export type OneTimeGrantStatus =
  | { type: "awaiting_activation" }
  | { type: "active" }
  | { type: "cancelled"; at: EpochMilliseconds };

export type SubscriptionBlockCause =
  | { type: "period_missed" }
  | { type: "order_unpaid"; order_id: string }
  | { type: "payment_method_not_ready" }
  | { type: "company_not_active" }
  | { type: "company_location_not_active" }
  | { type: "purchase_order_number_required" }
  | { type: "grant_item_unavailable"; grant_item_id: string }
  | { type: "no_tax_rule"; tax_category_id: string }
  | { type: "document_item_missing"; grant_item_id: string }
  | { type: "fee_document_item_missing" }
  | { type: "delivery_document_item_missing"; shipping_method_id: string }
  | { type: "no_fiscal_label"; tax_category_id: string }
  | { type: "place_of_sale_required" }
  | { type: "renewal_refused"; code: string };

export type SubscriptionPauseCause =
  | { type: "requested"; reason: string; resumes: When }
  | { type: "renewal_unpaid"; order_id: string };

export type RecurringGrantStatus =
  | { type: "awaiting_activation" }
  | { type: "active"; occurrence: number; renewal_end: When }
  | { type: "blocked"; occurrence: number; cause: SubscriptionBlockCause; blocked_at: EpochMilliseconds; renewal_end: When }
  | { type: "paused"; occurrence: number; cause: SubscriptionPauseCause; paused_at: EpochMilliseconds; renewal_end: When }
  | { type: "cancelled"; occurrence: number; ended_at: EpochMilliseconds };

export interface MinimumDescriptor {
  amount: number;
  unit: GrantUnit;
  variants: MeasuredVariant[];
  scope: MinimumScope;
}

export type UsageSource = { type: "own" } | { type: "continued"; origin_grant_item_id: string };

export type AccessGrantItemType =
  | { type: "get_product"; variant_id: string; quantity: number; delivery: GrantItemDelivery; allocation_weight: number }
  | { type: "rent_product"; variant_id: string; quantity: number; tax_category_id: string; allocation_weight: number }
  | { type: "booking_sessions"; booking_service_ids: string[]; sessions: number; reset: ItemReset; usage: UsageSource }
  | { type: "product_allowance"; variants: MeasuredVariant[]; amount: number; unit: GrantUnit; reset: ItemReset; usage: UsageSource }
  | { type: "purchase_limit"; variants: MeasuredVariant[]; amount: number; unit: GrantUnit; reset: ItemReset; usage: UsageSource }
  | ({ type: "purchase_minimum" } & MinimumDescriptor)
  | { type: "space_features"; features: PlanFeatures };

export type AccessGrantItemStatus =
  | { type: "scheduled" }
  | { type: "active" }
  | { type: "ended"; at: EpochMilliseconds };

export interface AccessGrantItemAllocation {
  grant_version_id: string;
  position: number;
}

export interface AccessGrantItem {
  id: string;
  space_id: string;
  grant_id: string;
  access_rule_id: string;
  status: AccessGrantItemStatus;
  allocations: AccessGrantItemAllocation[];
  type: AccessGrantItemType;
  effective_at: EpochMilliseconds;
  valid_until: When;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface GrantItemUsage {
  grant_item_id: string;
  window: UsageWindow;
  subscription_order_line_id: string | null;
  reserved: number;
  used: number;
}

export type SubscriptionRenewal =
  | { type: "never" }
  | {
      type: "every";
      next_occurrence_index: number;
      payment_method: SubscriptionPaymentMethod;
      renewal_end: When;
    };

export type SubscriptionStatus =
  | { type: "awaiting_activation" }
  | { type: "active" }
  | { type: "blocked"; cause: SubscriptionBlockCause; blocked_at: EpochMilliseconds }
  | { type: "paused"; cause: SubscriptionPauseCause; paused_at: EpochMilliseconds }
  | { type: "cancelled"; ended_at: EpochMilliseconds };

export type SubscriptionTarget =
  | { type: "self_subject" }
  | { type: "space"; space_id: string };

export interface AccessRuleChoice {
  access_rule_id: string;
  type: AccessGrantItemType;
}

export interface SubscriptionDeliveryTerms {
  id: string;
  access_rule_ids: string[];
  destination: DeliveryDestination;
  shipping_method_id: string;
  shipping_profile_id: string;
  base_fee: number;
}

export interface SubscriptionDeliveryTermsInput {
  id: string;
  access_rule_ids: string[];
  destination: DeliveryDestinationInput;
  shipping_method_id: string;
  shipping_profile_id: string;
  base_fee: number;
}

export interface SubscriptionPricedTerms {
  price: AcceptedPrice;
  unit_price: number;
  quantity: number;
  fee_tax: AccessPlanFeeTax;
  deliveries: SubscriptionDeliveryTerms[];
  billing_address: OptionalAddress;
  purchase_order: PurchaseOrder;
}

export type AccessGrantVersionType =
  | {
      type: "assigned";
      by_identity_id?: string;
      effective_at: EpochMilliseconds;
      timezone: string;
    }
  | {
      type: "one_time";
      priced: SubscriptionPricedTerms;
      stay: OneTimeStay;
      effective_at: EpochMilliseconds;
      timezone: string;
    }
  | {
      type: "recurring";
      priced: SubscriptionPricedTerms;
      renewal: RenewalRules;
      cadence: RecurringCadence;
      commitment: SubscriptionStay;
      effective_from_occurrence: number;
      timezone: string;
      anchor: EpochMilliseconds;
      anchor_occurrence_index: number;
    };

export type AccessGrantVersionOutcome =
  | { type: "replaced"; next_grant_version_id: string }
  | { type: "withdrawn"; reason: string }
  | { type: "expired"; reason: string }
  | { type: "grant_ended" };

export interface AccessGrantVersion {
  id: string;
  access_plan_id: string;
  access_id: string;
  type: AccessGrantVersionType;
}

export interface SubscriptionAgreement {
  version: AccessGrantVersion;
  benefits: AccessRuleChoice[];
}

export type SubscriptionPendingChange =
  | { type: "none" }
  | { type: "switch"; version: AccessGrantVersion; benefits: AccessRuleChoice[] };

export interface SubscriptionTermsAccessOffering {
  id: string;
  key: string;
}

export interface SubscriptionTermsAccess {
  id: string;
  key: string;
}

export interface SubscriptionTermsDetail extends SubscriptionAgreement {
  access_offering_id: string;
  access_offering: SubscriptionTermsAccessOffering;
  access: SubscriptionTermsAccess;
}

export interface Subscription {
  id: string;
  space_id: string;
  access_offering_id: string;
  access_id: string;
  subject: CommerceParty;
  target: SubscriptionTarget;
  occurrence: number | null;
  effective_at: EpochMilliseconds;
  valid_until: When;
  remaining_renewals: number | null;
  renewal: SubscriptionRenewal;
  status: SubscriptionStatus;
  version: AccessGrantVersion;
  benefits: AccessRuleChoice[];
  pending: SubscriptionPendingChange;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface SubscriptionDetail extends Subscription {
  switches?: AccessPlanSwitch[];
  items?: AccessGrantItem[];
  usage?: GrantItemUsage[];
  end: When;
}

export interface SubscriptionListItem extends SubscriptionDetail {
  first_order_id: string | null;
}

export type SubscriptionStatusName =
  | "awaiting_activation"
  | "active"
  | "blocked"
  | "paused"
  | "cancelled";

export type SubscriptionStart =
  | { type: "on_acceptance" }
  | { type: "scheduled"; starts_at: EpochMilliseconds }
  | { type: "switch"; grant_id: string; policy: AccessPlanSwitch }
  | { type: "amend"; grant_id: string; expected_updated_at: EpochMilliseconds; reason: string };

export type SubscriptionStartInput =
  | Exclude<SubscriptionStart, { type: "switch" }>
  | { type: "switch"; grant_id: string; policy?: AccessPlanSwitch };

export type ClientSubscriptionStart =
  | { type: "on_acceptance" }
  | { type: "scheduled"; starts_at: EpochMilliseconds }
  | { type: "switch"; grant_id: string; policy: AccessPlanSwitch }
  | { type: "amend"; grant_id: string; expected_updated_at: EpochMilliseconds };

export type SubscriptionOccurrence =
  | { type: "start"; starts_at: EpochMilliseconds }
  | { type: "period"; occurrence_index: number; period: TimeRange };

export interface SubscriptionProductChoice {
  access_rule_id: string;
  variant_id: string;
}

export type SubscriptionSnapshot =
  | {
      type: "one_time";
      access_offering_id: string;
      access_plan_id: string;
      access_id: string;
      stay: OneTimeStay;
      fee_tax: AccessPlanFeeTax;
      benefits: AccessRuleChoice[];
      price: AcceptedPrice;
      unit_price: number;
    }
  | {
      type: "recurring";
      access_offering_id: string;
      access_plan_id: string;
      access_id: string;
      cadence: RecurringCadence;
      commitment: SubscriptionStay;
      renewal: RenewalRules;
      fee_tax: AccessPlanFeeTax;
      benefits: AccessRuleChoice[];
      price: AcceptedPrice;
      unit_price: number;
    };

export type ClientGrantItemType =
  | { type: "space_features" }
  | { type: "get_product"; variant_id: string; quantity: number; delivery: GrantItemDelivery }
  | { type: "rent_product"; variant_id: string; quantity: number; tax_category_id: string }
  | { type: "booking_sessions"; booking_service_ids: string[]; sessions: number; reset: ItemReset }
  | { type: "product_allowance"; variants: MeasuredVariant[]; amount: number; unit: GrantUnit; reset: ItemReset }
  | { type: "purchase_limit"; variants: MeasuredVariant[]; amount: number; unit: GrantUnit; reset: ItemReset }
  | ({ type: "purchase_minimum" } & MinimumDescriptor);

export interface ClientAccessRuleChoice {
  access_rule_id: string;
  type: ClientGrantItemType;
}

export type SubscriptionSelfSnapshot =
  | {
      type: "one_time";
      access_offering_id: string;
      access_plan_id: string;
      access_id: string;
      stay: OneTimeStay;
      benefits: ClientAccessRuleChoice[];
    }
  | {
      type: "recurring";
      access_offering_id: string;
      access_plan_id: string;
      access_id: string;
      cadence: RecurringCadence;
      commitment: SubscriptionStay;
      benefits: ClientAccessRuleChoice[];
    };

export interface AccessGrantHistory extends SubscriptionAgreement {
  id: string;
  space_id: string;
  grant_id: string;
  access_offering_id: string;
  outcome: AccessGrantVersionOutcome;
  closed_at: EpochMilliseconds;
  access_offering: SubscriptionTermsAccessOffering;
  access: SubscriptionTermsAccess;
}

export interface SubscriptionDeliveryOptions {
  subscription: Subscription;
  grant_version_id: string;
  delivery_id: string;
  language: string;
  currency: Currency;
  destination: DeliveryDestination;
  offers: SubscriptionDeliveryRateOffer[];
}

export type CancelHorizon = { type: "immediate" } | { type: "period_end" };

export interface FindSubscriptionsParams {
  space_id: string;
  ids?: string[];
  identity_id?: string;
  company_id?: string;
  company_location_id?: string;
  access_offering_id?: string;
  access_id?: string;
  target_space_id?: string;
  renewal_type?: "never" | "every";
  status?: SubscriptionStatusName;
  limit?: number;
  cursor?: string | null;
}

export interface GetSubscriptionParams {
  space_id: string;
  id: string;
}

export interface AssignSubscriptionParams {
  minimum_amount?: number;
  space_id: string;
  id: string;
  access_offering_id: string;
  access_plan_id: string;
  access_id: string;
  subject: CommerceParty;
  target: SubscriptionTarget;
  valid_until: When;
}

export interface CancelSubscriptionBaseParams extends SubscriptionActionParams {
  horizon: CancelHorizon;
}

export interface ReviewSubscriptionCancellationParams extends CancelSubscriptionBaseParams {
  settlement: CancellationSettlement;
}

export interface SubscriptionCancellationReview {
  effective_at: EpochMilliseconds;
  settlement: CancellationSettlement;
  refund: Money | null;
}

export interface CancelSubscriptionParams extends CancelSubscriptionBaseParams {
  settlement?: CancellationSettlement;
  expected_refund?: Money | null;
}

export interface ScheduleSubscriptionEndParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  end_at: EpochMilliseconds;
  notify_user?: boolean;
}

export interface PauseSubscriptionParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  reason: string;
  resumes: When;
}

export interface SubscriptionActionParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface SkipNextSubscriptionRenewalParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  occurrence_index: number;
}

export interface SelectSubscriptionPaymentMethodParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  payment_method_id: string;
}

export interface ReviewSwitchSubscriptionParams {
  minimum_amount?: number | null;
  policy?: AccessPlanSwitch;
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  access_id: string;
  price_id: string;
  choices?: SubscriptionProductChoice[];
  deliveries?: SubscriptionDeliveryTermsInput[];
  reason?: string;
}

export interface SwitchSubscriptionParams {
  minimum_amount?: number | null;
  policy?: AccessPlanSwitch;
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  target_access_id: string;
  price_id: string;
  choices?: SubscriptionProductChoice[];
  deliveries?: SubscriptionDeliveryTermsInput[];
  reason?: string;
}

export interface RevokeSubscriptionParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  reason: string;
}

export interface ChangeSubscriptionTermsParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  quantity: number;
  choices?: SubscriptionProductChoice[];
  deliveries?: SubscriptionDeliveryTermsInput[];
  billing_address: PostalAddressInput | null;
  purchase_order: PurchaseOrder;
  reason: string;
}

export interface WithdrawSubscriptionTermsParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  reason: string;
  cashier_name?: string | null;
  cashier_tax_id?: string | null;
}

export interface FindSubscriptionHistoryParams {
  space_id: string;
  id: string;
  limit?: number;
  cursor?: string | null;
}

export interface SubscriptionFindParams {
  space_id: string;
  index: string;
  identity_id?: string;
  company_id?: string;
  company_location_id?: string;
  access_offering_id?: string;
  access_id?: string;
  target_space_id?: string;
  renewal_type?: "every" | "never";
  status?: SubscriptionStatusName;
  limit?: number;
  cursor?: string | null;
}

export interface ClientSubscriptionFindParams {
  space_id: string;
  index: string;
  company_id?: string;
  company_location_id?: string;
  status?: SubscriptionStatusName;
  limit?: number;
  cursor?: string | null;
}

export interface GetSubscriptionTermsParams {
  space_id: string;
  id: string;
  grant_version_id: string;
}

export interface GetSubscriptionCalendarParams {
  space_id: string;
  id: string;
}

export interface SubscriptionCalendar {
  subscription: SubscriptionDetail | Subscription;
  next: SubscriptionOccurrence | null;
  after_skip: SubscriptionOccurrence | null;
}

export interface FindSubscriptionChangesParams {
  space_id: string;
  id: string;
}

export type SubscriptionChangeAccess =
  | { type: "allowed" }
  | { type: "forbidden" }
  | { type: "change_scheduled" };

export interface SubscriptionChanges {
  grant_id: string;
  change: SubscriptionChangeAccess;
  select_payment_method: SubscriptionChangeAccess;
}

export interface GetSubscriptionDeliveryOptionsParams {
  space_id: string;
  id: string;
  delivery_id: string;
  expected_updated_at: EpochMilliseconds;
  grant_version_id: string;
  language: string;
  quantity: number;
  choices?: SubscriptionProductChoice[];
  deliveries?: SubscriptionDeliveryTermsInput[];
  billing_address: PostalAddressInput | null;
  purchase_order: PurchaseOrder;
}

export interface GetSubscriptionSwitchDeliveryOptionsParams {
  minimum_amount?: number | null;
  policy?: AccessPlanSwitch;
  space_id: string;
  id: string;
  delivery_id: string;
  expected_updated_at: EpochMilliseconds;
  grant_version_id: string;
  language: string;
  to_access_id: string;
  choices?: SubscriptionProductChoice[];
  price_id: string;
  deliveries?: SubscriptionDeliveryTermsInput[];
}

export interface SubscriptionSwitchReview {
  policy: AccessPlanSwitch | null;
  current_terms: SubscriptionAgreement;
  next_terms: SubscriptionAgreement;
  immediate_charge: number | null;
}

export interface SubscriptionTermsChange {
  subscription: Subscription;
  current_grant_version_id: string;
  next_grant_version_id: string | null;
  withdrawn_grant_version_id: string | null;
  immediate: boolean;
  prorated_charge: number | null;
}

export type SubscriptionJoinErrorCode =
  | "sign_in_required"
  | "email_mismatch"
  | "cannot_join_from_site"
  | "not_free"
  | "sign_up_expired";

const joinErrorBrand = Symbol.for("arky.commerce.SubscriptionJoinError");

export class SubscriptionJoinError extends ArkyError {
  readonly name: string = "SubscriptionJoinError";
  readonly [joinErrorBrand] = true;

  static [Symbol.hasInstance](value: unknown): boolean {
    return value instanceof Error && joinErrorBrand in value;
  }

  constructor(
    readonly code: SubscriptionJoinErrorCode,
    message: string,
  ) {
    super(code, message);
  }
}

export interface JoinFreeSubscriptionParams {
  minimum_amount?: number;
  access_plan_id?: string;
  access_offering_id: string;
  access_id: string;
  language: string;
  price_list_id?: string;
  email?: string;
}

export type ClientJoinFreeSubscriptionParams = JoinFreeSubscriptionParams & {
  space_id: string;
  sales_channel_id: string;
  market_id: string;
};

export type JoinFreeSubscriptionResult =
  | { type: "joined"; order_id: string }
  | { type: "already_subscribed"; grant_id: string };

export interface RequestNewsletterCodeParams {
  contact: EmailContact;
}

export type ClientRequestNewsletterCodeParams = RequestNewsletterCodeParams & {
  space_id: string;
};

export type RequestNewsletterCodeResult = { type: "code_sent" } | { type: "verified" };

export type JoinNewsletterParams = JoinFreeSubscriptionParams & {
  email: string;
  code?: string;
};

export type ClientJoinNewsletterParams = JoinNewsletterParams & {
  space_id: string;
  sales_channel_id: string;
  market_id: string;
};

export interface VerifiedJoinContact {
  contact: EmailContact;
}
