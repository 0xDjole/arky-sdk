import type { EpochMilliseconds } from "./time";
import type { AuthToken } from "./session";
import type { Actor, Currency, Money, PostalAddressInput, ProviderEffectError, ProviderOperationClaim, SortDirection, TaxMode } from "./common";
import type { PaymentRunsOn } from "./payment";
import type { NetworkPlan } from "./network";
import type { TenantInvoicing } from "./invoice";
import type { RoleGrant } from "./permission";

export type TenantType =
  | { type: "live"; identity_id: string }
  | { type: "test"; tenant_id: string };

export type TenantStatus =
  | { type: "active" }
  | { type: "suspended"; reason: string; at: EpochMilliseconds }
  | { type: "wiping" }
  | { type: "wiping_suspended"; reason: string; at: EpochMilliseconds }
  | { type: "deleting" };

export interface Tenant {
  id: string;
  network_id: string;
  key: string;
  timezone: string;
  languages: string[];
  type: TenantType;
  status: TenantStatus;
  roles: RoleGrant[];
  invoicing: TenantInvoicing;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface TenantRead extends Tenant {
  owner_email?: string;
}

export type TenantCancellationAccess =
  | { type: "trial"; trial_ends_at: EpochMilliseconds }
  | { type: "paid"; paid_until: EpochMilliseconds };

export type TenantPlanCard = {
  type: "stripe";
  provider_id: string;
  stripe_customer_id: string;
  stripe_payment_method_id: string;
  brand: string;
  last4: string;
  exp_month: number;
  exp_year: number;
};

export type TenantSubscriptionPlan =
  | { type: "granted"; plan_id: string }
  | { type: "trialing"; plan_id: string; trial_ends_at: EpochMilliseconds; card: TenantPlanCard }
  | { type: "active"; plan_id: string; paid_until: EpochMilliseconds; anchor: EpochMilliseconds; card: TenantPlanCard }
  | { type: "paid_lifetime"; plan_id: string; card: TenantPlanCard }
  | { type: "past_due"; plan_id: string; paid_until: EpochMilliseconds; card: TenantPlanCard }
  | { type: "trial_cancellation_scheduled"; plan_id: string; trial_ends_at: EpochMilliseconds; card: TenantPlanCard }
  | {
      type: "paid_cancellation_scheduled";
      plan_id: string;
      paid_until: EpochMilliseconds;
      anchor: EpochMilliseconds;
      card: TenantPlanCard;
    }
  | { type: "unpaid"; plan_id: string; card: TenantPlanCard }
  | { type: "cancelled"; plan_id: string };

export interface TenantSubscription {
  id: string;
  tenant_id: string;
  plan: TenantSubscriptionPlan;
  trial_used: boolean;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type TenantSubscriptionPayment =
  | { type: "none" }
  | {
      type: "stripe";
      payment_intent_id: string;
      publishable_key: string;
      client_secret: string;
      payment_method_id: string;
      runs_on: PaymentRunsOn;
    }
  | { type: "report"; payment_intent_id: string };

export type TenantPlanChargePurpose =
  | { type: "renewal"; plan_id: string; starts_at: EpochMilliseconds; anchor: EpochMilliseconds; months: number }
  | { type: "new_period"; plan_id: string; months: number }
  | { type: "lifetime"; plan_id: string }
  | { type: "switch"; plan_id: string; months: number }
  | { type: "switch_lifetime"; plan_id: string };

export type TenantPlanStripeChargeStatus =
  | { type: "pending" }
  | { type: "creating"; claim: ProviderOperationClaim }
  | {
      type: "confirming";
      stripe_payment_intent_id: string;
      attempt: number;
      retry_until: EpochMilliseconds;
      claim: ProviderOperationClaim;
    }
  | { type: "declined"; stripe_payment_intent_id: string; attempts: number; error: ProviderEffectError }
  | { type: "requires_action"; stripe_payment_intent_id: string; attempts: number }
  | { type: "action_reported"; stripe_payment_intent_id: string; attempts: number }
  | { type: "pay_unknown"; stripe_payment_intent_id: string; error: ProviderEffectError }
  | { type: "paid"; stripe_payment_intent_id: string }
  | { type: "lost"; error: ProviderEffectError }
  | { type: "refused"; error: ProviderEffectError }
  | { type: "cancel_requested"; stripe_payment_intent_id: string }
  | {
      type: "cancelling";
      stripe_payment_intent_id: string;
      retry_until: EpochMilliseconds;
      claim: ProviderOperationClaim;
    }
  | { type: "cancelled"; stripe_payment_intent_id: string }
  | { type: "cancel_unknown"; stripe_payment_intent_id: string; error: ProviderEffectError }
  | {
      type: "refunding";
      stripe_payment_intent_id: string;
      retry_until: EpochMilliseconds;
      claim: ProviderOperationClaim;
    }
  | { type: "refund_pending"; stripe_payment_intent_id: string; stripe_refund_id: string }
  | { type: "refunded"; stripe_payment_intent_id: string; stripe_refund_id: string }
  | { type: "refund_refused"; stripe_payment_intent_id: string; error: ProviderEffectError }
  | { type: "refund_unknown"; stripe_payment_intent_id: string; error: ProviderEffectError }
  | {
      type: "refund_failed";
      stripe_payment_intent_id: string;
      stripe_refund_id: string;
      error: ProviderEffectError;
    }
  | { type: "confirmed_paid"; stripe_payment_intent_id: string; by: Actor }
  | { type: "confirmed_refunded"; stripe_payment_intent_id: string; stripe_refund_id: string; by: Actor }
  | { type: "confirmed_not_paid"; stripe_payment_intent_id: string; by: Actor };

export type TenantPlanChargeType = {
  type: "stripe";
  provider_id: string;
  stripe_customer_id: string;
  stripe_payment_method_id: string;
  status: TenantPlanStripeChargeStatus;
};

export interface TenantPlanCharge {
  id: string;
  tenant_id: string;
  purpose: TenantPlanChargePurpose;
  money: Money;
  type: TenantPlanChargeType;
  waits_for_owner: boolean;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface ReportTenantPlanPaymentParams {
  tenant_id: string;
  payment_intent_id: string;
}

export interface FindTenantPlanChargesParams {
  tenant_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface FindWaitingTenantPlanChargesParams {
  network_id: string;
  provider_id: string;
  limit?: number;
  cursor?: string | null;
}

export type TenantPlanChargeSettlement =
  | { type: "paid" }
  | { type: "not_paid" }
  | { type: "refunded"; stripe_refund_id: string };

export interface SettleTenantPlanChargeParams {
  id: string;
  tenant_id: string;
  expected_updated_at: EpochMilliseconds;
  outcome: TenantPlanChargeSettlement;
}

export interface TenantCardSetup {
  provider_id: string;
  setup_intent_id: string;
  publishable_key: string;
  client_secret: string;
  runs_on: PaymentRunsOn;
}

export type FeatureType =
  | "collections"
  | "entries"
  | "booking_services"
  | "products"
  | "booking_resources"
  | "packages"
  | "media"
  | "members"
  | "categories"
  | "email_and_phone_rules"
  | "forms"
  | "webhooks"
  | "support_flows"
  | "broadcasts"
  | "test_tenants"
  | "tenant_locations";

export type MonthFeatureType =
  | "assistant_seconds_month"
  | "model_tokens_month"
  | "transcriptions_month"
  | "call_seconds_month"
  | "sms_month"
  | "viber_messages_month"
  | "whatsapp_messages_month"
  | "emails_month";

export type DayFeatureType = "phone_messages_day";

export type TenantUsageAllowance =
  | { type: "limited"; limit: number }
  | { type: "unlimited" };

export interface TenantUsageItem {
  feature: FeatureType | MonthFeatureType | DayFeatureType;
  count: number;
  allowance: TenantUsageAllowance;
}

export interface TenantUsageSummary {
  tenant_id: string;
  items: TenantUsageItem[];
}

export type TenantPlanStatus =
  | { type: "granted" }
  | { type: "trialing"; trial_ends_at: EpochMilliseconds }
  | { type: "active"; paid_until: EpochMilliseconds }
  | { type: "paid_lifetime" }
  | { type: "past_due"; paid_until: EpochMilliseconds }
  | { type: "cancellation_scheduled"; access: TenantCancellationAccess }
  | { type: "unpaid" }
  | { type: "cancelled" };

export interface TenantPlanSummary {
  tenant_id: string;
  plan: NetworkPlan;
  status: TenantPlanStatus;
}

export interface TenantCardSetupReference {
  provider_id: string;
  setup_intent_id: string;
}

export type CreateTenantPlan =
  | { type: "free"; plan_id: string }
  | { type: "card"; plan_id: string; provider_id: string; setup_intent_id: string }
  | { type: "grant"; plan_id: string };

export type CreateTenantOwner = { type: "caller" } | { type: "email"; email: string; language: string };

export interface OpenTenantOwner {
  type: "code";
  session_id: string;
  code: string;
}

export type CreateTenantType =
  | { type: "live"; network_id: string; plan: CreateTenantPlan; owner: CreateTenantOwner }
  | { type: "test"; tenant_id: string };

export interface CreateTenantMarketInput {
  id: string;
  key: string;
  currency: Currency;
  tax_mode: TaxMode;
}

export interface CreateTenantSalesChannelInput {
  id: string;
  key: string;
}

export interface CreateTenantParams {
  id: string;
  type: CreateTenantType;
  key: string;
  timezone: string;
  languages: string[];
  location_id: string;
  location_address: PostalAddressInput;
  market: CreateTenantMarketInput;
  sales_channel: CreateTenantSalesChannelInput;
}

export interface OpenTenantType {
  type: "live";
  network_id: string;
  plan: CreateTenantPlan;
  owner: OpenTenantOwner;
}

export interface OpenTenantParams {
  id: string;
  type: OpenTenantType;
  key: string;
  timezone: string;
  languages: string[];
  location_id: string;
  location_address: PostalAddressInput;
  market: CreateTenantMarketInput;
  sales_channel: CreateTenantSalesChannelInput;
}

export interface OpenedTenant {
  tenant: Tenant;
  session: AuthToken;
}

export interface UpdateTenantParams {
  id: string;
  expected_updated_at: EpochMilliseconds;
  key?: string;
  timezone?: string;
  languages?: string[];
}

export interface ReplaceTenantRolesParams {
  tenant_id: string;
  expected_updated_at: EpochMilliseconds;
  roles: RoleGrant[];
}


export interface GetTenantParams {
  id: string;
}

export type TenantSearchType = "live" | "test";

export type TenantSearchStatus = "active" | "suspended" | "wiping" | "wiping_suspended" | "deleting";

export interface FindTenantsParams {
  query?: string;
  type?: TenantSearchType;
  status?: TenantSearchStatus;
  sort_field?: "key";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface SuspendTenantParams {
  tenant_id: string;
  expected_updated_at: EpochMilliseconds;
  reason: string;
}

export interface ResumeTenantParams {
  tenant_id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface RequestTenantDeletionParams {
  id: string;
  expected_updated_at: EpochMilliseconds;
  confirmation: string;
}

export interface GetTenantSubscriptionParams {
  tenant_id: string;
}

export interface ChangeTenantPlanParams {
  tenant_id: string;
  plan_id: string;
  expected_updated_at: EpochMilliseconds;
  card?: TenantCardSetupReference | null;
}

export interface EndTenantGrantParams extends ChangeTenantPlanParams {}
export interface GrantTenantPlanParams {
  tenant_id: string;
  plan_id: string;
  expected_updated_at: EpochMilliseconds;
}
export interface SetTenantSubscriptionCardParams {
  tenant_id: string;
  provider_id: string;
  setup_intent_id: string;
  expected_updated_at: EpochMilliseconds;
}
export interface CancelTenantSubscriptionParams {
  tenant_id: string;
  expected_updated_at: EpochMilliseconds;
}
export interface CreateTenantCardSetupParams { network_id: string; id: string; tenant_id: string }
export interface FindTestTenantsParams { tenant_id: string; limit?: number; cursor?: string | null }
export interface FindTestTenantsByLiveTenantsParams { live_tenant_ids: string[]; limit?: number; cursor?: string | null }
export interface WipeTenantParams extends RequestTenantDeletionParams {}

export interface GetTenantUsageParams {
  tenant_id: string;
}

export interface GetTenantPlanParams {
  tenant_id: string;
}
