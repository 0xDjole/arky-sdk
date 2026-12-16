import type { CalendarDate, CalendarMonth, EpochMilliseconds } from "./time";
import type { Currency, PostalAddressInput, SortDirection, TaxMode, When } from "./common";
import type { TenantFulfillmentRouting } from "./fulfillment";
import type { TenantInvoicing, TenantSellerState } from "./invoice";
import type { QueryMode, RecordAssignment, RecordQuery } from "./content";

export type TenantDomainStatus =
  | { type: "pending"; txt_token: string }
  | { type: "active"; verified_at: EpochMilliseconds };

export interface TenantDomain {
  domain: string;
  status: TenantDomainStatus;
}

export type StandardSubdomains = { type: "off" } | { type: "enabled"; reserved_keys: string[] };

export type NetworkTenantDomainStatus =
  | { type: "pending"; txt_token: string }
  | { type: "active"; verified_at: EpochMilliseconds; subdomains: StandardSubdomains };

export interface NetworkTenantDomain {
  domain: string;
  status: NetworkTenantDomainStatus;
}

export type NetworkTenantStatus =
  | { type: "active" }
  | { type: "deleting" };

export type StandardTenantStatus =
  | { type: "active" }
  | { type: "suspended"; reason: string; at: EpochMilliseconds }
  | { type: "archived"; at: EpochMilliseconds }
  | { type: "wiping" }
  | { type: "wiping_suspended"; reason: string; at: EpochMilliseconds }
  | { type: "deleting" };

export type TestTenantStatus =
  | { type: "active" }
  | { type: "wiping" }
  | { type: "deleting" };

export type SpaceType =
  | { type: "isolated_network"; identity_id: string; status: NetworkTenantStatus; domains: NetworkTenantDomain[] }
  | { type: "shared_network"; identity_id: string; status: NetworkTenantStatus; domains: NetworkTenantDomain[] }
  | { type: "hybrid_network"; identity_id: string; status: NetworkTenantStatus; domains: NetworkTenantDomain[] }
  | {
      type: "standard";
      network_tenant_id: string;
      identity_id: string;
      status: StandardTenantStatus;
      domains: TenantDomain[];
      records: RecordAssignment[];
      seller: TenantSellerState;
      invoicing: TenantInvoicing;
      fulfillment: TenantFulfillmentRouting;
    }
  | {
      type: "standard_test";
      network_tenant_id: string;
      standard_tenant_id: string;
      status: TestTenantStatus;
      seller: TenantSellerState;
      invoicing: TenantInvoicing;
      fulfillment: TenantFulfillmentRouting;
    };

export type SpaceTypeName = SpaceType["type"];

export interface AddTenantDomainParams {
  space_id: string;
  domain: string;
}

export interface TenantDomainParams {
  space_id: string;
  domain: string;
}

export interface SetDomainSubdomainsParams {
  space_id: string;
  domain: string;
  expected_updated_at: EpochMilliseconds;
  subdomains: StandardSubdomains;
}

export interface Space {
  id: string;
  key: string;
  timezone: string;
  languages: string[];
  type: SpaceType;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface SpaceRead extends Space {
  owner_email?: string;
}

export type NetworkTenant = Space;

export type PlanLimit = { type: "unlimited" } | { type: "max"; count: number };

export type FeatureType =
  | "collections"
  | "records"
  | "booking_services"
  | "products"
  | "booking_resources"
  | "subscription_access"
  | "media"
  | "team_seats"
  | "email_and_phone_rules"
  | "webhooks"
  | "inboxes"
  | "agents"
  | "broadcasts"
  | "test_tenants"
  | "tenant_locations";

export type MonthFeatureType =
  | "agent_seconds_month"
  | "ai_spend_nanodollars_month"
  | "web_searches_month"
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
  space_id: string;
  items: TenantUsageItem[];
}

export interface TenantPlan {
  grant_id: string;
  access_id: string;
  end: When;
  features: PlanFeatures;
}

export type CreateTenantOwner =
  | { type: "caller" }
  | { type: "email"; email: string; language: string }
  | { type: "phone"; number: string; language: string };

export interface InitialPlan {
  offering_id: string;
  plan_id: string;
  sale?: { sales_channel_id: string; price_id: string };
}

export type CreateTenantType =
  | { type: "standard"; network_tenant_id: string; owner: CreateTenantOwner; initial_plan?: InitialPlan }
  | { type: "standard_test"; standard_tenant_id: string };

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
  sender_provider_id: string;
  from_address: string;
  from_name: string;
  sign_in_rule_id: string;
}

export interface ChangeNetworkTypeParams {
  space_id: string;
  expected_updated_at: EpochMilliseconds;
  type: "hybrid_network" | "shared_network";
}

export interface CreateNetworkTenantParams {
  id: string;
  type: "isolated_network" | "shared_network" | "hybrid_network";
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

export interface SetStandardTenantRecordsParams {
  space_id: string;
  expected_updated_at: EpochMilliseconds;
  records: RecordAssignment[];
}

export interface ArchiveTenantParams {
  space_id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface GetTenantParams {
  id: string;
}

export type TenantSearchType = SpaceTypeName;

export type TenantSearchStatus = "active" | "suspended" | "archived" | "wiping" | "wiping_suspended" | "deleting";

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
  agent_seconds: number;
  ai_spend_nanodollars: number;
  web_searches: number;
  model_input_tokens: number;
  model_cached_input_tokens: number;
  model_output_tokens: number;
  embedding_tokens: number;
  transcriptions: number;
  call_seconds: number;
  sms: number;
  viber_messages: number;
  whatsapp_messages: number;
  emails: number;
}

export interface StandardTenant extends Space {
  owner_email: string;
  city: string | null;
  counts: StandardTenantCounts;
  usage: StandardTenantUsage;
  plan_grant: TenantPlan | null;
}

export interface FindStandardTenantsParams {
  space_id: string;
  month?: CalendarMonth;
  limit?: number;
  cursor?: string | null;
}

export type StandardTenantUsageField =
  | "agent_seconds"
  | "ai_spend_nanodollars"
  | "web_searches"
  | "model_input_tokens"
  | "model_cached_input_tokens"
  | "model_output_tokens"
  | "embedding_tokens"
  | "transcriptions"
  | "call_seconds"
  | "sms"
  | "viber_messages"
  | "whatsapp_messages"
  | "emails";

export interface GetStandardTenantParams {
  space_id: string;
  standard_tenant_id: string;
  month?: CalendarMonth;
}

export interface GetStandardTenantsUsageParams {
  space_id: string;
  month: CalendarMonth;
  ids: string[];
}

export interface UsageByLogin {
  own: number;
  parent: number;
}

export interface StandardTenantMonthUsage {
  space_id: string;
  sms_by_login: UsageByLogin;
  viber_messages_by_login: UsageByLogin;
  whatsapp_messages_by_login: UsageByLogin;
  emails_by_login: UsageByLogin;
  call_seconds_by_login: UsageByLogin;
  agent_seconds_by_login: UsageByLogin;
  ai_spend_nanodollars_by_login: UsageByLogin;
  web_searches_by_login: UsageByLogin;
  model_input_tokens_by_login: UsageByLogin;
  model_cached_input_tokens_by_login: UsageByLogin;
  model_output_tokens_by_login: UsageByLogin;
  embedding_tokens_by_login: UsageByLogin;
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
  space_id: string;
  expected_updated_at: EpochMilliseconds;
  reason: string;
}

export interface ResumeTenantParams {
  space_id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface RequestTenantDeletionParams {
  id: string;
  expected_updated_at: EpochMilliseconds;
  confirmation: string;
}

export interface FindTestTenantsParams { space_id: string; limit?: number; cursor?: string | null }
export interface FindTestTenantsByLiveTenantsParams { live_tenant_ids: string[]; limit?: number; cursor?: string | null }
export interface WipeTenantParams extends RequestTenantDeletionParams {}

export interface GetTenantUsageParams {
  space_id: string;
}

export interface GetTenantPlanParams {
  space_id: string;
}

export interface SpaceChildrenFindParams {
  space_id: string;
  index: string;
  query?: string;
  mode?: QueryMode;
  records?: RecordQuery[];
  limit?: number;
  cursor?: string | null;
}

export interface StandardTenantsFindParams {
  space_id: string;
  index: string;
  query?: string;
  status?: TenantSearchStatus;
  limit?: number;
  cursor?: string | null;
  sort_direction?: SortDirection;
  sort_field?: StandardTenantUsageField;
  month?: CalendarMonth;
}

export interface NetworkTenantFindParams {
  space_id: string;
  index: string;
  query?: string;
  type?: TenantSearchType;
  status?: TenantSearchStatus;
  limit?: number;
  cursor?: string | null;
  sort_field?: string;
  sort_direction?: SortDirection;
}
