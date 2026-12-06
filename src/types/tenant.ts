import type { CalendarDate, CalendarMonth, EpochMilliseconds } from "./time";
import type { Currency, PostalAddressInput, SortDirection, TaxMode, When } from "./common";
import type { TenantInvoicing } from "./invoice";
import type { RoleGrant } from "./permission";
import type { CategoryEntry } from "./content";

export type TenantDomainStatus =
  | { type: "pending"; txt_token: string }
  | { type: "active"; verified_at: EpochMilliseconds };

export interface TenantDomain {
  domain: string;
  status: TenantDomainStatus;
}

export type StandardSubdomains = { type: "off" } | { type: "enabled"; reserved_keys: string[] };

export interface NetworkTenantDomain {
  domain: string;
  status: TenantDomainStatus;
  subdomains: StandardSubdomains;
}

export type TenantType =
  | { type: "network"; identity_id: string; domains: NetworkTenantDomain[]; standard_roles: RoleGrant[] }
  | {
      type: "standard";
      network_tenant_id: string;
      identity_id: string;
      domains: TenantDomain[];
      categories: CategoryEntry[];
    }
  | { type: "test"; tenant_id: string };

export type TenantTypeName = TenantType["type"];

export interface AddTenantDomainParams {
  tenant_id: string;
  domain: string;
}

export interface TenantDomainParams {
  tenant_id: string;
  domain: string;
}

export interface SetDomainSubdomainsParams {
  tenant_id: string;
  domain: string;
  expected_updated_at: EpochMilliseconds;
  subdomains: StandardSubdomains;
}

export type TenantStatus =
  | { type: "active" }
  | { type: "suspended"; reason: string; at: EpochMilliseconds }
  | { type: "wiping" }
  | { type: "wiping_suspended"; reason: string; at: EpochMilliseconds }
  | { type: "deleting" };

export interface Tenant {
  id: string;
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

export type PlanLimit = { type: "unlimited" } | { type: "max"; count: number };

export type FeatureType =
  | "collections"
  | "entries"
  | "booking_services"
  | "products"
  | "booking_resources"
  | "packages"
  | "media"
  | "team_seats"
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

export type PlanFeatures = Record<FeatureType | MonthFeatureType | DayFeatureType, PlanLimit>;

export type TenantUsageAllowance =
  | { type: "limited"; limit: number }
  | { type: "unlimited" }
  | { type: "none" };

export interface TenantUsageItem {
  feature: FeatureType | MonthFeatureType | DayFeatureType;
  count: number;
  allowance: TenantUsageAllowance;
}

export interface TenantUsageSummary {
  tenant_id: string;
  items: TenantUsageItem[];
}

export interface TenantPlan {
  package_member_id: string;
  package_id: string;
  end: When;
  features: PlanFeatures;
}

export type CreateTenantOwner =
  | { type: "caller" }
  | { type: "email"; email: string; language: string }
  | { type: "phone"; number: string; language: string };

export type CreateTenantType =
  | { type: "standard"; network_tenant_id: string; owner: CreateTenantOwner; initial_package_id?: string }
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

export type CreateNetworkTenantOwner =
  | { type: "email"; email: string; language: string }
  | { type: "phone"; number: string; language: string };

export interface CreateNetworkTenantResend {
  id: string;
  api_key: string;
  webhook_secret: string;
  email_address_id: string;
  from_address: string;
  from_name: string;
  sign_in_rule_id: string;
}

export interface CreateNetworkTenantParams {
  id: string;
  key: string;
  timezone: string;
  languages: string[];
  location_id: string;
  location_address: PostalAddressInput;
  market: CreateTenantMarketInput;
  sales_channel: CreateTenantSalesChannelInput;
  owner: CreateNetworkTenantOwner;
  resend: CreateNetworkTenantResend;
}

export interface FindNetworkTenantsParams {
  limit?: number;
  cursor?: string | null;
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

export interface ReplaceStandardRolesParams {
  tenant_id: string;
  expected_updated_at: EpochMilliseconds;
  standard_roles: RoleGrant[];
}

export interface SetStandardTenantCategoriesParams {
  tenant_id: string;
  expected_updated_at: EpochMilliseconds;
  categories: CategoryEntry[];
}

export interface GetTenantParams {
  id: string;
}

export type TenantSearchType = TenantTypeName;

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

export interface StandardTenantCounts {
  members: number;
  users: number;
}

export interface StandardTenantUsage {
  month: CalendarMonth;
  assistant_seconds: number;
  model_input_tokens: number;
  model_output_tokens: number;
  transcriptions: number;
  call_seconds: number;
  sms: number;
  viber_messages: number;
  whatsapp_messages: number;
  emails: number;
}

export interface StandardTenant extends Tenant {
  owner_email: string;
  city: string | null;
  counts: StandardTenantCounts;
  usage: StandardTenantUsage;
  plan_member: TenantPlan | null;
}

export interface FindStandardTenantsParams {
  tenant_id: string;
  month?: CalendarMonth;
  limit?: number;
  cursor?: string | null;
}

export type StandardTenantUsageField =
  | "assistant_seconds"
  | "model_input_tokens"
  | "model_output_tokens"
  | "transcriptions"
  | "call_seconds"
  | "sms"
  | "viber_messages"
  | "whatsapp_messages"
  | "emails";

interface SearchStandardTenantsFilters {
  tenant_id: string;
  query?: string;
  city?: string;
  status?: TenantSearchStatus;
  limit?: number;
  cursor?: string | null;
}

export type SearchStandardTenantsParams =
  | (SearchStandardTenantsFilters & { sort_direction?: SortDirection; sort_field?: never; month?: never })
  | (SearchStandardTenantsFilters & {
      sort_field: StandardTenantUsageField;
      month: CalendarMonth;
      sort_direction?: never;
    });

export interface GetStandardTenantParams {
  tenant_id: string;
  standard_tenant_id: string;
  month?: CalendarMonth;
}

export interface GetStandardTenantsUsageParams {
  tenant_id: string;
  month: CalendarMonth;
  ids: string[];
}

export interface UsageByLogin {
  own: number;
  parent: number;
}

export interface StandardTenantMonthUsage {
  tenant_id: string;
  sms_by_login: UsageByLogin;
  viber_messages_by_login: UsageByLogin;
  whatsapp_messages_by_login: UsageByLogin;
  emails_by_login: UsageByLogin;
  call_seconds_by_login: UsageByLogin;
  assistant_seconds_by_login: UsageByLogin;
  model_input_tokens_by_login: UsageByLogin;
  model_output_tokens_by_login: UsageByLogin;
  transcriptions_by_login: UsageByLogin;
  day: CalendarDate;
  phone_messages_day: number;
}

export interface StandardTenantsUsage {
  network_tenant_id: string;
  month: CalendarMonth;
  tenants: StandardTenantMonthUsage[];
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

export interface FindTestTenantsParams { tenant_id: string; limit?: number; cursor?: string | null }
export interface FindTestTenantsByLiveTenantsParams { live_tenant_ids: string[]; limit?: number; cursor?: string | null }
export interface WipeTenantParams extends RequestTenantDeletionParams {}

export interface GetTenantUsageParams {
  tenant_id: string;
}

export interface GetTenantPlanParams {
  tenant_id: string;
}
