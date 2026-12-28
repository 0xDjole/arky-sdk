import type { AccessDetail, AccessProductChoice, AccessRuleInput } from "./access";
import type { Days, Duration, EpochMilliseconds } from "./time";
import type { Currency } from "./common";
import type { AccessForm, CheckoutMode, RecordCondition } from "./permission";
import type { PlanFeatures } from "./space";
import type { AccessBilling, CatalogAccessLevel, PriceComparison } from "./price";
import type { DocumentItem } from "./invoice";

export type BillingInterval = "day" | "week" | "month" | "year";

export interface RecurringCadence {
  interval: BillingInterval;
  interval_count: number;
}

export interface StayLength {
  interval: BillingInterval;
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

export type RenewalPolicy = { type: "one_time_only" } | ({ type: "recurring" } & RenewalRules);

export type AccessOfferingOwnership = "exclusive" | "multiple";

export interface AccessOffering {
  id: string;
  space_id: string;
  key: string;
  ownership: AccessOfferingOwnership;
  conditions: RecordCondition[];
  status: AccessOfferingStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type StayEnd = { type: "free_cancel" } | { type: "auto_end" };

export type SubscriptionStay =
  | { type: "any_time" }
  | { type: "periods"; count: number; then: StayEnd };

export type OneTimeStay =
  | { type: "any_time" }
  | { type: "at_least"; length: StayLength; then: StayEnd };

export type GrantStay =
  | { type: "any_time" }
  | { type: "at_least"; length: StayLength; then: StayEnd }
  | { type: "periods"; count: number; then: StayEnd };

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
  | { type: "ids"; sales_channel_ids: string[] };

export type AccessOfferingErrorCode =
  | "ACCESS.PERMISSION_NOT_SUBSCRIBABLE"
  | "ACCESS.SPACE_FEATURES_NETWORK_ONLY"
  | "ACCESS_GRANT.DIRECT_NON_STAFF_ONLY"
  | "ACCESS_GRANT.DIRECT_NO_PLAN_BENEFITS"
  | "ACCESS_GRANT.SPACE_HAS_PLAN"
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
  ownership: AccessOfferingOwnership;
  conditions: RecordCondition[];
  status: AccessOfferingStatus;
}

export interface UpdateAccessOfferingParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key: string;
  ownership: AccessOfferingOwnership;
  conditions: RecordCondition[];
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

export type SwitchTiming = "on_confirmation" | "next_renewal" | "next_local_month" | "end_of_commitment";
export type PeriodAdjustment = "prorate_difference" | "waive";
export type UnusedValue = "apply_to_new_order" | "refund" | "forfeit";
export type SwitchCommitment = "keep" | "start_new" | "waive";
export type UsageTransfer = "continue_compatible" | "fresh";

export type SwitchMode =
  | { type: "at_next_renewal" }
  | { type: "at_end_of_commitment" }
  | { type: "keep_period_on_confirmation"; adjustment: PeriodAdjustment }
  | { type: "restart_period_on_confirmation"; unused: UnusedValue }
  | { type: "one_time_on_confirmation" }
  | { type: "one_time_at_next_local_month" };

export interface AccessPlanSwitch {
  to_access_plan_id: string;
  actor: "buyer" | "operator";
  mode: SwitchMode;
  commitment: SwitchCommitment;
  usage: UsageTransfer;
}

export interface ReviewedPrice {
  price_id: string;
  price_updated_at: EpochMilliseconds;
  unit_amount: number;
  fee_tax: AccessPlanFeeTax;
}

export interface ReviewedDestination {
  access_plan_id: string;
  access_plan_updated_at: EpochMilliseconds;
  access_id: string;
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
  | { type: "switch"; policy: AccessPlanSwitch; destination: ReviewedDestination }
  | { type: "reprice"; price: ReviewedPrice; timing: SwitchTiming }
  | { type: "update_benefits"; terms: MigrationBenefit[]; timing: SwitchTiming; usage: UsageTransfer }
  | { type: "cancel"; timing: SwitchTiming; settlement: CancellationSettlement };

export interface MigrationSegment {
  change: MigrationChange;
  market_id: string;
  price_list_id: string;
  source_price_id: string;
  accepted_unit_price: number;
}

export interface MigrationSkipCount {
  reason: string;
  count: number;
}

export interface MigrationProgress {
  examined: number;
  applied: number;
  scheduled: number;
  skipped: number;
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
      commitment: SubscriptionStay;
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

export interface ClientAccessOfferingPrice {
  level: CatalogAccessLevel;
  id: string;
  price_list_id: string;
  market_id: string;
  currency: Currency;
  amount: number;
  compare_at: PriceComparison;
  billing: AccessBilling;
  stay: GrantStay;
  fee_tax: AccessPlanFeeTax;
  position: number;
}

export interface AccessOfferingDetail extends AccessOffering {
  accesses: AccessDetail[];
  plans: AccessPlan[];
}

export interface ClientAccessOfferingPlan {
  access_plan_id: string;
  access_plan_key: string;
  type: AccessPlanType;
  timezone: string;
  switches: AccessPlanSwitch[];
  id: string;
  position: number;
  key: string;
  product_choices: AccessProductChoice[];
  rules: AccessRuleInput[];
  prices: ClientAccessOfferingPrice[];
}

export interface ClientAccessOffering {
  ownership: AccessOfferingOwnership;
  id: string;
  space_id: string;
  key: string;
  status: AccessOfferingStatus;
  plans: ClientAccessOfferingPlan[];
  updated_at: EpochMilliseconds;
}

export interface FindClientAccessOfferingsParams {
  space_id: string;
  sales_channel_id: string;
  market_id?: string;
  company_id?: string;
  company_location_id?: string;
  limit?: number;
  cursor?: string | null;
}

export interface GetClientAccessOfferingParams {
  space_id: string;
  sales_channel_id: string;
  market_id?: string;
  company_id?: string;
  company_location_id?: string;
  id: string;
}

export interface GetClientAccessOfferingByKeyParams {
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
