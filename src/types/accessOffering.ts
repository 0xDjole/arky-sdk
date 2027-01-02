import type { AccessDetail, AccessProductChoice, AccessRuleInput } from "./access";
import type { Days, Duration, EpochMilliseconds } from "./time";
import type { Currency } from "./common";
import type { AccessForm, CheckoutMode } from "./permission";
import type { PlanFeatures } from "./space";
import type { CatalogAccessLevel, LowestBefore, PriceComparison } from "./price";
import type { DocumentItem } from "./invoice";

export type RecurringInterval = "day" | "week" | "month" | "year";

export interface RecurringCadence {
  interval: RecurringInterval;
  interval_count: number;
}

export interface StayLength {
  interval: RecurringInterval;
  interval_count: number;
}

export type AccessOfferingStatus = { type: "active" } | { type: "archived" };

export type AccessOfferingStatusName = AccessOfferingStatus["type"];

export type RenewalExhaustionAction = { type: "pause" } | { type: "cancel" };

export type UnpaidRenewalDisposition = { type: "retain_debt" } | { type: "cancel_unfulfilled" };

export type RenewalReminder = { type: "none" } | { type: "before"; period: Days };

export type AccessGrace = { type: "none" } | { type: "for"; duration: Duration };

export interface RenewalRules {
  reminder: RenewalReminder;
  retry_offsets: Days[];
  access_grace: AccessGrace;
  on_exhaustion: RenewalExhaustionAction;
  unpaid_renewal: UnpaidRenewalDisposition;
}

export type AccessOfferingOwnership = { type: "exclusive" } | { type: "multiple" };

export interface AccessOffering {
  id: string;
  space_id: string;
  key: string;
  position: number;
  ownership: AccessOfferingOwnership;
  status: AccessOfferingStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type SubscriptionStay =
  | { type: "any_time" }
  | { type: "at_least"; periods: number }
  | { type: "fixed"; periods: number };

export type OneTimeStay =
  | { type: "any_time" }
  | { type: "at_least"; length: StayLength }
  | { type: "fixed"; length: StayLength };

export type MinimumAmount =
  | { type: "fixed"; amount: number }
  | { type: "negotiated"; min: number; max: number };

export type MinimumCounts =
  | { type: "variants"; variant_ids: string[] }
  | {
      type: "records";
      collection_id: string;
      link_field_id: string;
      field_id: string;
      record_ids: string[];
    };

export type MinimumScope = { type: "per_location" } | { type: "company_wide" };

export type GrantItemDelivery =
  | { type: "none" }
  | { type: "once_per_period"; offset: Days; window: Days }
  | {
      type: "repeating_in_period";
      cadence: RecurringCadence;
      count: GrantItemDeliveryCount;
      offset: Days;
      window: Days;
    };

export type GrantItemDeliveryCount = { type: "per_period" } | { type: "per_delivery" };

export type ItemReset =
  | { type: "lifetime" }
  | { type: "calendar_month" }
  | { type: "interval"; cadence: RecurringCadence }
  | { type: "paid_period" }
  | { type: "inside_paid_period"; cadence: RecurringCadence };

export type GrantUnit = { type: "piece" } | { type: "millilitre" } | { type: "gram" };

export interface MeasuredVariant {
  variant_id: string;
  amount_per_unit: number;
}

export type CatalogLevel =
  | { type: "browse" }
  | { type: "see_prices"; price_list_ids: string[] }
  | { type: "buy"; price_list_ids: string[]; mode: CheckoutMode; forms: AccessForm[] };

export type CatalogTargetFilter =
  | { type: "products"; product_ids: string[] }
  | { type: "booking_services"; booking_service_ids: string[] }
  | { type: "access_offerings"; access_offering_ids: string[] }
  | {
      type: "records";
      collection_id: string;
      link_field_id: string;
      field_id: string;
      record_ids: string[];
    };

export type CatalogTargets =
  | { type: "all" }
  | { type: "all_except"; filters: CatalogTargetFilter[] }
  | { type: "filters"; filters: CatalogTargetFilter[] };

export type CatalogChannels =
  | { type: "all" }
  | { type: "by_id"; sales_channel_ids: string[] };

export type AccessOfferingErrorCode =
  | "ACCESS.AUTOMATIC_ENTITLEMENT_LIMIT"
  | "ACCESS.NOT_SUBSCRIBABLE"
  | "ACCESS.PERMISSION_NOT_SUBSCRIBABLE"
  | "ACCESS.SPACE_FEATURES_NETWORK_ONLY"
  | "ACCESS.SPACE_GRANT_RULES_ONLY"
  | "ACCESS_GRANT.DIRECT_NON_SPACE_ONLY"
  | "ACCESS_GRANT.DIRECT_NO_PLAN_BENEFITS"
  | "ACCESS_GRANT.ITEMS_TOO_LARGE"
  | "ACCESS_GRANT.SIGN_IN_REQUIRED"
  | "ACCESS_GRANT.SPACE_HAS_PLAN"
  | "ACCESS_GRANT.WRONG_TYPE"
  | "ACCESS_PLAN.KEY_TAKEN"
  | "ACCESS_PLAN.LIMIT";

export interface FindAccessOfferingsParams {
  space_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface GetAccessOfferingParams {
  space_id: string;
  id: string;
}

export interface GetAccessOfferingByKeyParams {
  space_id: string;
  key: string;
}

export interface CreateAccessOfferingParams {
  space_id: string;
  id: string;
  key: string;
  position: number;
  ownership: AccessOfferingOwnership;
  status: AccessOfferingStatus;
}

export interface UpdateAccessOfferingParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key: string;
  position: number;
  ownership: AccessOfferingOwnership;
  status: AccessOfferingStatus;
}

export interface DeleteAccessOfferingParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export type AccessPlanStatus = { type: "active" } | { type: "archived" };

export type AccessPlanFeeTax =
  | { type: "none" }
  | { type: "taxed"; tax_category_id: string; document_item: DocumentItem };

export type SwitchActor = "party" | "space";
export type SwitchTiming = "on_confirmation" | "next_renewal" | "next_local_month" | "end_of_stay";
export type MigrationMoment = "next_renewal" | "end_of_stay";
export type BenefitsMoment = "at_once" | "next_renewal" | "end_of_stay";
export type MigrationEnding =
  | "at_next_renewal"
  | "at_end_of_stay"
  | "at_next_local_month"
  | "at_once"
  | "at_once_refund_unused"
  | "at_once_refund_full";
export type MigrationSkipReason =
  | "ambiguous_benefit"
  | "ambiguous_price"
  | "benefit_mismatch"
  | "party_acceptance_required"
  | "party_unavailable"
  | "cadence_review_required"
  | "stay_review_required"
  | "conflicting_instruction"
  | "delivery_review_required"
  | "effective_date_passed"
  | "fee_tax_changed"
  | "history_review_required"
  | "individual_checkout_required"
  | "invalid_schedule"
  | "invalid_terms"
  | "negotiated_price"
  | "no_future_stay"
  | "not_a_purchase"
  | "not_current"
  | "outside_scope"
  | "paid_value_review_required"
  | "payment_method_unavailable"
  | "other_market_or_promotion"
  | "price_not_selected"
  | "settlement_required"
  | "source_changed"
  | "unchanged"
  | "unresolved_payment"
  | "withdrawn_change";
export type SwitchStay = "keep" | "start_new" | "waive";
export type UsageTransfer = "continue_compatible" | "fresh";

export type SwitchMode =
  | { type: "at_next_renewal" }
  | { type: "at_end_of_stay" }
  | { type: "keep_period_prorate_difference" }
  | { type: "keep_period_waive_difference" }
  | { type: "restart_period_apply_unused" }
  | { type: "restart_period_refund_unused" }
  | { type: "restart_period_forfeit_unused" }
  | { type: "one_time_on_confirmation" }
  | { type: "one_time_at_next_local_month" };

export interface AccessPlanSwitch {
  to_access_plan_id: string;
  actor: SwitchActor;
  mode: SwitchMode;
  stay: SwitchStay;
  usage: UsageTransfer;
}

export interface ReviewedPrice {
  price_id: string;
  price_updated_at: EpochMilliseconds;
  unit_amount: number;
  fee_tax: AccessPlanFeeTax;
}

export interface ReviewedDestination {
  access_plan_updated_at: EpochMilliseconds;
  access_updated_at: EpochMilliseconds;
  price: ReviewedPrice;
}

export type CancellationSettlement = "no_refund" | "refund_unused" | "refund_full";

export type MigrationBenefit =
  | {
      type: "get_product";
      access_rule_id: string;
      variant_ids: string[];
      quantity: number;
      delivery: GrantItemDelivery;
      allocation_weight: number;
    }
  | {
      type: "rent_product";
      access_rule_id: string;
      variant_id: string;
      quantity: number;
      tax_category_id: string;
      allocation_weight: number;
    }
  | {
      type: "booking_sessions";
      access_rule_id: string;
      booking_service_ids: string[];
      sessions: number;
      reset: ItemReset;
    }
  | {
      type: "product_allowance";
      access_rule_id: string;
      variant_ids: string[];
      amount: number;
      unit: GrantUnit;
      reset: ItemReset;
    }
  | {
      type: "purchase_limit";
      access_rule_id: string;
      variant_ids: string[];
      amount: number;
      unit: GrantUnit;
      reset: ItemReset;
    }
  | {
      type: "purchase_minimum";
      access_rule_id: string;
      amount: MinimumAmount;
      unit: GrantUnit;
      counts: MinimumCounts;
      scope: MinimumScope;
    }
  | { type: "space_features"; access_rule_id: string; features: PlanFeatures };

export type MigrationChange =
  | {
      type: "switch";
      to_access_plan_id: string;
      moment: MigrationMoment;
      stay: SwitchStay;
      usage: UsageTransfer;
      destination: ReviewedDestination;
    }
  | { type: "reprice"; price: ReviewedPrice; moment: MigrationMoment }
  | { type: "update_benefits"; terms: MigrationBenefit[]; moment: BenefitsMoment; usage: UsageTransfer }
  | { type: "cancel"; ending: MigrationEnding };

export interface MigrationSegment {
  change: MigrationChange;
  source_price_id: string;
  accepted_unit_price: number;
}

export interface MigrationSkipCount {
  reason: MigrationSkipReason;
  count: number;
}

export interface MigrationProgress {
  applied: number;
  scheduled: number;
  skip_reasons: MigrationSkipCount[];
}

export interface MigrationPreview {
  progress: MigrationProgress;
  cursor: string | null;
}

export type AccessPlanType =
  | { type: "one_time"; stay: OneTimeStay }
  | {
      type: "recurring";
      cadence: RecurringCadence;
      stay: SubscriptionStay;
      renewal: RenewalRules;
    };

export interface AccessPlan {
  id: string;
  space_id: string;
  access_offering_id: string;
  key: string;
  access_id: string;
  position: number;
  type: AccessPlanType;
  timezone: string;
  fee_tax: AccessPlanFeeTax;
  switches: AccessPlanSwitch[];
  status: AccessPlanStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface GetAccessPlanParams {
  space_id: string;
  access_offering_id: string;
  id: string;
}

export interface GetAccessPlanByKeyParams {
  space_id: string;
  access_offering_id: string;
  key: string;
}

export interface FindMigrationsParams extends GetAccessPlanParams {
  limit?: number;
  cursor?: string | null;
}

export interface DeleteAccessPlanParams {
  space_id: string;
  access_offering_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface FindAccessPlansParams {
  space_id: string;
  access_offering_id: string;
  status: AccessPlanStatus["type"];
  limit?: number;
  cursor?: string | null;
}

export type CreateAccessPlanParams = Omit<AccessPlan, "created_at" | "updated_at"> & {
  archive_plan?: { id: string; expected_updated_at: EpochMilliseconds };
};

export interface ControlMigrationParams extends GetAccessPlanParams {
  expected_updated_at: EpochMilliseconds;
}

export interface StartMigrationParams extends ControlMigrationParams {
  job_id: string;
  segments: MigrationSegment[];
}

export interface PreviewMigrationParams extends ControlMigrationParams {
  segments: MigrationSegment[];
  cursor?: string | null;
}

export type UpdateAccessPlanParams = Pick<
  AccessPlan,
  "space_id" | "access_offering_id" | "id" | "key" | "position" | "fee_tax" | "switches" | "status"
> & { expected_updated_at: EpochMilliseconds };

export interface StorefrontAccessOfferingPrice {
  level: CatalogAccessLevel;
  id: string;
  price_list_id: string;
  market_id: string;
  currency: Currency;
  amount: number;
  compare_at: PriceComparison;
  lowest_before: LowestBefore;
  fee_tax: AccessPlanFeeTax;
}

export interface AccessOfferingDetail extends AccessOffering {
  accesses: AccessDetail[];
  plans: AccessPlan[];
}

export interface StorefrontAccessOfferingPlan {
  id: string;
  key: string;
  type: AccessPlanType;
  timezone: string;
  switches: AccessPlanSwitch[];
  access_id: string;
  access_key: string;
  position: number;
  product_choices: AccessProductChoice[];
  rules: AccessRuleInput[];
  prices: StorefrontAccessOfferingPrice[];
}

export interface StorefrontAccessOffering {
  ownership: AccessOfferingOwnership;
  id: string;
  space_id: string;
  key: string;
  position: number;
  status: AccessOfferingStatus;
  plans: StorefrontAccessOfferingPlan[];
  updated_at: EpochMilliseconds;
}

export interface FindStorefrontAccessOfferingsParams {
  space_id: string;
  sales_channel_id: string;
  market_id?: string;
  company_id?: string;
  company_location_id?: string;
  limit?: number;
  cursor?: string | null;
}

export interface GetStorefrontAccessOfferingParams {
  space_id: string;
  sales_channel_id: string;
  market_id?: string;
  company_id?: string;
  company_location_id?: string;
  id: string;
}

export interface GetStorefrontAccessOfferingByKeyParams {
  space_id: string;
  sales_channel_id: string;
  market_id?: string;
  company_id?: string;
  company_location_id?: string;
  key: string;
}

export interface AccessOfferingFindParams {
  space_id: string;
  index: string;
  limit?: number;
  cursor?: string | null;
}
