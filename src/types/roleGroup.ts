import type { Days, Duration, EpochMilliseconds } from "./time";
import type { Currency, SortDirection } from "./common";
import type { Field } from "./field";
import type { CheckoutMode, RecordCondition, RolePermission } from "./permission";
import type { PriceComparison, RoleBilling, SubscriptionFeeTax } from "./price";

export type BillingInterval = "day" | "week" | "month" | "year";

export interface RecurringCadence {
  interval: BillingInterval;
  interval_count: number;
}

export type RoleGroupStatus = { type: "active" } | { type: "archived" };

export type RoleGroupStatusName = RoleGroupStatus["type"];

export type RenewalExhaustionAction = { type: "pause" } | { type: "cancel" };

export type UnpaidRenewalDisposition = { type: "retain_debt" } | { type: "cancel_unfulfilled" };

export type RenewalRecoveryPolicy = { type: "none" } | { type: "window"; duration: Duration };

export type RenewalReminder = { type: "none" } | { type: "before"; period: Days };

export type GroupRenewalPolicy =
  | { type: "one_time_only" }
  | {
      type: "recurring";
      on_exhaustion: RenewalExhaustionAction;
      unpaid_order: UnpaidRenewalDisposition;
      retry_offsets: Days[];
      recovery_window: RenewalRecoveryPolicy;
      reminder: RenewalReminder;
    };

export type GroupSwitchPolicy = { type: "enabled" } | { type: "disabled" };

export type RoleGroupType =
  | { type: "access" }
  | {
      type: "subscription";
      conditions: RecordCondition[];
      renewal: GroupRenewalPolicy;
      switches: GroupSwitchPolicy;
      status: RoleGroupStatus;
    };

export type RoleGroupTypeName = RoleGroupType["type"];

export interface RoleGroup {
  id: string;
  tenant_id: string;
  key: string;
  fields: Field[];
  type: RoleGroupType;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type StayEnd = { type: "free_cancel" } | { type: "auto_end" };

export type SubscriptionStay =
  | { type: "any_time" }
  | { type: "at_least"; length: RecurringCadence; then: StayEnd };

export type MinimumCounts =
  | { type: "variants"; variant_ids: string[] }
  | { type: "records"; record_ids: string[] };

export type MinimumScope = { type: "per_location" } | { type: "company_wide" };

export type EntitlementDelivery =
  | { type: "none" }
  | { type: "once_per_period"; offset: Days; window: Days }
  | {
      type: "repeating_in_period";
      cadence: RecurringCadence;
      count: EntitlementDeliveryCount;
      offset: Days;
      window: Days;
    };

export type EntitlementDeliveryCount = { type: "per_period" } | { type: "per_delivery" };

export type SessionReset = { type: "once" } | { type: "every"; cadence: RecurringCadence };

export type CatalogLevel =
  | { type: "browse" }
  | { type: "see_prices" }
  | { type: "buy"; mode: CheckoutMode };

export type CatalogTargetFilter =
  | { type: "products"; product_ids: string[] }
  | { type: "records"; record_ids: string[] }
  | { type: "booking_services"; booking_service_ids: string[] }
  | { type: "role_groups"; role_group_ids: string[] };

export type CatalogTargets =
  | { type: "all" }
  | { type: "filters"; filters: CatalogTargetFilter[] };

export type CatalogChannels =
  | { type: "all" }
  | { type: "ids"; sales_channel_ids: string[] };

export type RoleGroupErrorCode =
  | "ROLE_GROUP.TYPE_FIXED"
  | "ROLE.GROUP_FIXED"
  | "ROLE.SUBSCRIPTION_ENTITLEMENT_IN_ACCESS_GROUP"
  | "ROLE.PERMISSION_NOT_SUBSCRIBABLE"
  | "ROLE.TENANT_FEATURES_NETWORK_ONLY"
  | "ROLE_GRANT.DIRECT_CATALOG_ONLY";

export interface FindRoleGroupsParams {
  tenant_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface GetRoleGroupParams {
  tenant_id: string;
  id: string;
}

export interface GetRoleGroupByKeyParams {
  tenant_id: string;
  key: string;
}

export interface CreateRoleGroupParams {
  tenant_id: string;
  id: string;
  key: string;
  fields: Field[];
  type: RoleGroupType;
}

export interface UpdateRoleGroupParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key: string;
  fields: Field[];
  type: RoleGroupType;
}

export interface DeleteRoleGroupParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface ClientRoleGroupPrice {
  id: string;
  tier: string;
  market_id: string;
  currency: Currency;
  amount: number;
  compare_at: PriceComparison;
  billing: RoleBilling;
  stay: SubscriptionStay;
  fee_tax: SubscriptionFeeTax;
  position: number;
}

export interface ClientRoleGroupRole {
  id: string;
  role_group_position: number;
  key: string;
  fields: Field[];
  permissions: RolePermission[];
  prices: ClientRoleGroupPrice[];
}

export interface ClientRoleGroup {
  id: string;
  tenant_id: string;
  key: string;
  fields: Field[];
  renewal: GroupRenewalPolicy;
  switches: GroupSwitchPolicy;
  status: RoleGroupStatus;
  roles: ClientRoleGroupRole[];
  updated_at: EpochMilliseconds;
}

export interface FindClientRoleGroupsParams {
  tenant_id: string;
  sales_channel_id: string;
  market_id?: string;
  language?: string;
  company_id?: string;
  company_location_id?: string;
  limit?: number;
  cursor?: string | null;
}

export interface GetClientRoleGroupParams {
  tenant_id: string;
  sales_channel_id: string;
  market_id?: string;
  language?: string;
  company_id?: string;
  company_location_id?: string;
  id: string;
}

export interface GetClientRoleGroupByKeyParams {
  tenant_id: string;
  sales_channel_id: string;
  market_id?: string;
  language?: string;
  company_id?: string;
  company_location_id?: string;
  key: string;
}
