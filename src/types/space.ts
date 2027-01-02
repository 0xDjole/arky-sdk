import type { CalendarDate, CalendarMonth, EpochMilliseconds } from "./time";
import type { Currency, DataResidency, SortDirection, SpaceRetention, TaxMode, TestStoreDelivery, When } from "./common";
import type { QueryMode } from "./content";
import type { IndexRecordQuery } from "./lookup";

export type SpaceDomainStatus =
  | { type: "pending"; txt_token: string }
  | { type: "active"; verified_at: EpochMilliseconds };

export interface SpaceDomain {
  domain: string;
  status: SpaceDomainStatus;
}

export type StandardSubdomains = { type: "off" } | { type: "enabled"; reserved_keys: string[] };

export type NetworkSpaceDomainStatus =
  | { type: "pending"; txt_token: string }
  | { type: "active"; verified_at: EpochMilliseconds; subdomains: StandardSubdomains };

export interface NetworkSpaceDomain {
  domain: string;
  status: NetworkSpaceDomainStatus;
}

export type NetworkSpaceStatus =
  | { type: "active" }
  | { type: "deleting" };

export type StandardSpaceStatus =
  | { type: "active" }
  | { type: "suspended"; reason: string; at: EpochMilliseconds }
  | { type: "archiving"; started_at: EpochMilliseconds }
  | { type: "archived"; at: EpochMilliseconds }
  | { type: "deleting" };

export type TestSpaceStatus =
  | { type: "active" }
  | { type: "deleting" };

export type NetworkPeopleScope = "isolated" | "shared" | "hybrid";

export type SpaceType =
  | {
      type: "isolated_network";
      identity_id: string;
      residency: DataResidency;
      status: NetworkSpaceStatus;
      domains: NetworkSpaceDomain[];
    }
  | {
      type: "shared_network";
      identity_id: string;
      residency: DataResidency;
      status: NetworkSpaceStatus;
      domains: NetworkSpaceDomain[];
    }
  | {
      type: "hybrid_network";
      identity_id: string;
      residency: DataResidency;
      status: NetworkSpaceStatus;
      domains: NetworkSpaceDomain[];
    }
  | {
      type: "standard";
      network_space_id: string;
      identity_id: string;
      residency: DataResidency;
      status: StandardSpaceStatus;
      domains: SpaceDomain[];
    }
  | {
      type: "standard_test";
      network_space_id: string;
      standard_space_id: string;
      status: TestSpaceStatus;
      test_delivery: TestStoreDelivery;
    };

export type SpaceTypeName = SpaceType["type"];

export interface AddSpaceDomainParams {
  space_id: string;
  domain: string;
  expected_updated_at: EpochMilliseconds;
}

export interface VerifySpaceDomainParams {
  space_id: string;
  domain: string;
}

export interface ActivateSpaceDomainParams {
  space_id: string;
  domain: string;
  expected_updated_at: EpochMilliseconds;
}

export interface RemoveSpaceDomainParams {
  space_id: string;
  domain: string;
  expected_updated_at: EpochMilliseconds;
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
  type: SpaceType;
  network_people_scope: NetworkPeopleScope;
  report_timezone: string;
  effective_residency: DataResidency;
  retention: SpaceRetention[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface SpaceSummary {
  id: string;
  key: string;
  type: SpaceType;
  report_timezone: string;
  retention: SpaceRetention[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface SpaceOwner {
  identity_id: string;
  email: string | null;
  phone: string | null;
}

export interface SpaceRead extends Space {
  owner?: SpaceOwner;
}

export type NetworkSpace = SpaceSummary;

export type PlanLimit = { type: "unlimited" } | { type: "max"; count: number };

export type FeatureType =
  | "collections"
  | "records"
  | "booking_services"
  | "products"
  | "booking_resources"
  | "sellable_accesses"
  | "media"
  | "space_grants"
  | "automations"
  | "webhooks"
  | "inboxes"
  | "identity_batches"
  | "test_spaces"
  | "space_locations";

export type MonthFeatureType =
  | "agent_seconds_month"
  | "ai_spend_nanodollars_month"
  | "transcriptions_month"
  | "call_seconds_month"
  | "sms_month"
  | "viber_messages_month"
  | "whatsapp_messages_month"
  | "emails_month";

export type DayFeatureType = "phone_messages_day";

export type PlanFeature =
  | { type: "collections"; limit: PlanLimit }
  | { type: "records"; limit: PlanLimit }
  | { type: "booking_services"; limit: PlanLimit }
  | { type: "products"; limit: PlanLimit }
  | { type: "booking_resources"; limit: PlanLimit }
  | { type: "sellable_accesses"; limit: PlanLimit }
  | { type: "media"; limit: PlanLimit }
  | { type: "space_grants"; limit: PlanLimit }
  | { type: "automations"; limit: PlanLimit }
  | { type: "webhooks"; limit: PlanLimit }
  | { type: "inboxes"; limit: PlanLimit }
  | { type: "identity_batches"; limit: PlanLimit }
  | { type: "test_spaces"; limit: PlanLimit }
  | { type: "space_locations"; limit: PlanLimit }
  | { type: "agent_seconds_month"; limit: PlanLimit }
  | { type: "ai_spend_nanodollars_month"; limit: PlanLimit }
  | { type: "transcriptions_month"; limit: PlanLimit }
  | { type: "call_seconds_month"; limit: PlanLimit }
  | { type: "sms_month"; limit: PlanLimit }
  | { type: "viber_messages_month"; limit: PlanLimit }
  | { type: "whatsapp_messages_month"; limit: PlanLimit }
  | { type: "phone_messages_day"; limit: PlanLimit }
  | { type: "emails_month"; limit: PlanLimit };

export type PlanFeatures = PlanFeature[];

export type SpaceUsageAllowance =
  | { type: "limited"; limit: number }
  | { type: "unlimited" }
  | { type: "none" };

export interface SpaceUsageItem {
  feature: FeatureType | MonthFeatureType | DayFeatureType;
  count: number;
  allowance: SpaceUsageAllowance;
}

export interface SpaceUsageSummary {
  space_id: string;
  items: SpaceUsageItem[];
}

export interface SpacePlan {
  grant_id: string;
  access_id: string;
  end: When;
  features: PlanFeatures;
}

export type CreateSpaceOwner =
  | { type: "caller" }
  | { type: "email"; email: string; language: string }
  | { type: "phone"; number: string; language: string };

export interface InitialPlanSale {
  language: string;
  sales_channel_id: string;
  price_id: string;
}

export interface InitialPlan {
  access_offering_id: string;
  access_plan_id: string;
  sale?: InitialPlanSale;
}

export type CreateSpaceType =
  | {
      type: "standard";
      network_space_id: string;
      owner: CreateSpaceOwner;
      network_access_ids: string[];
      initial_plan?: InitialPlan;
      residency: DataResidency;
    }
  | { type: "standard_test"; standard_space_id: string };

export interface CreateSpaceMarketInput {
  id: string;
  key: string;
  currency: Currency;
  tax_mode: TaxMode;
  seller: import("./market").MarketSeller;
}

export interface CreateSpaceSalesChannelInput {
  id: string;
  key: string;
}

export interface CreateSpaceParams {
  id: string;
  type: CreateSpaceType;
  key: string;
  report_timezone: string;
  retention: SpaceRetention[];
  market: CreateSpaceMarketInput;
  sales_channel: CreateSpaceSalesChannelInput;
}

export type SmsSender = { type: "name"; name: string } | { type: "number"; number: string };

export interface CreateNetworkSpaceSms {
  id: string;
  account_sid: string;
  auth_token: string;
  sender_provider_id: string;
  sender: SmsSender;
  sign_in_automation_id: string;
}

export type CreateNetworkSpaceOwner =
  | { type: "email"; email: string; language: string }
  | { type: "phone"; number: string; language: string; sms: CreateNetworkSpaceSms };

export interface CreateNetworkSpaceResend {
  id: string;
  api_key: string;
  webhook_secret: string;
  sender_provider_id: string;
  from_address: string;
  from_name: string;
  sign_in_automation_id: string;
}

export interface ChangeNetworkTypeParams {
  space_id: string;
  expected_updated_at: EpochMilliseconds;
  type: "hybrid_network" | "shared_network";
}

export interface CreateNetworkSpaceParams {
  id: string;
  type: "isolated_network" | "shared_network" | "hybrid_network";
  key: string;
  report_timezone: string;
  residency: DataResidency;
  retention: SpaceRetention[];
  market: CreateSpaceMarketInput;
  sales_channel: CreateSpaceSalesChannelInput;
  owner: CreateNetworkSpaceOwner;
  resend: CreateNetworkSpaceResend;
}

export interface FindNetworkSpacesParams {
  limit?: number;
  cursor?: string | null;
}

export interface UpdateSpaceParams {
  id: string;
  expected_updated_at: EpochMilliseconds;
  key?: string;
  residency?: DataResidency;
  retention?: SpaceRetention[];
}

export interface ArchiveSpaceParams {
  space_id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface GetSpaceParams {
  id: string;
}

export type SpaceSearchType = SpaceTypeName;

export type SpaceSearchStatus = "active" | "suspended" | "archiving" | "archived" | "deleting";

export interface FindSpacesParams {
  query?: string;
  type?: SpaceSearchType;
  status?: SpaceSearchStatus;
  sort_field?: "key";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface StandardSpaceCounts {
  space_grants: number;
  identities: number;
}

export interface StandardSpaceUsage {
  month: CalendarMonth;
  agent_seconds: number;
  ai_spend_nanodollars: number;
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

export interface StandardSpace extends Space {
  owner: SpaceOwner;
  city: string | null;
  counts: StandardSpaceCounts;
  usage: StandardSpaceUsage;
  plan_grant: SpacePlan | null;
}

export interface FindStandardSpacesParams {
  space_id: string;
  month?: CalendarMonth;
  limit?: number;
  cursor?: string | null;
}

export type StandardSpaceUsageField =
  | "agent_seconds"
  | "ai_spend_nanodollars"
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

export interface GetStandardSpaceParams {
  space_id: string;
  standard_space_id: string;
  month?: CalendarMonth;
}

export interface GetStandardSpacesUsageParams {
  space_id: string;
  month: CalendarMonth;
  ids: string[];
}

export interface UsageByLogin {
  own: number;
  parent: number;
}

export interface StandardSpaceMonthUsage {
  space_id: string;
  sms_by_login: UsageByLogin;
  viber_messages_by_login: UsageByLogin;
  whatsapp_messages_by_login: UsageByLogin;
  emails_by_login: UsageByLogin;
  call_seconds_by_login: UsageByLogin;
  agent_seconds_by_login: UsageByLogin;
  ai_spend_nanodollars_by_login: UsageByLogin;
  model_input_tokens_by_login: UsageByLogin;
  model_cached_input_tokens_by_login: UsageByLogin;
  model_output_tokens_by_login: UsageByLogin;
  embedding_tokens_by_login: UsageByLogin;
  transcriptions_by_login: UsageByLogin;
  day: CalendarDate;
  phone_messages_day: number;
}

export interface DeletedStandardSpaceUsage {
  space_id: string;
  key: string;
  retain_until: EpochMilliseconds;
  sms_by_login: UsageByLogin;
  viber_messages_by_login: UsageByLogin;
  whatsapp_messages_by_login: UsageByLogin;
  emails_by_login: UsageByLogin;
  call_seconds_by_login: UsageByLogin;
  agent_seconds_by_login: UsageByLogin;
  ai_spend_nanodollars_by_login: UsageByLogin;
  model_input_tokens_by_login: UsageByLogin;
  model_cached_input_tokens_by_login: UsageByLogin;
  model_output_tokens_by_login: UsageByLogin;
  embedding_tokens_by_login: UsageByLogin;
  transcriptions_by_login: UsageByLogin;
  day: CalendarDate;
  phone_messages_day: number;
}

export interface StandardSpacesUsage {
  network_space_id: string;
  month: CalendarMonth;
  spaces: StandardSpaceMonthUsage[];
  deleted_spaces: DeletedStandardSpaceUsage[];
}

export interface SuspendSpaceParams {
  space_id: string;
  expected_updated_at: EpochMilliseconds;
  reason: string;
}

export interface ResumeSpaceParams {
  space_id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface TransferSpaceOwnershipParams {
  space_id: string;
  target_identity_id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface SetTestDeliveryParams {
  space_id: string;
  test_delivery: TestStoreDelivery;
  expected_updated_at: EpochMilliseconds;
}

export interface RequestSpaceDeletionParams {
  id: string;
  expected_updated_at: EpochMilliseconds;
  confirmation: string;
  acknowledge_open_disputes: boolean;
  acknowledge_retained_records: boolean;
}

export interface FindTestSpacesParams { space_id: string; limit?: number; cursor?: string | null }
export interface FindTestSpacesByLiveSpacesParams { live_space_ids: string[]; limit?: number; cursor?: string | null }

export interface GetSpaceUsageParams {
  space_id: string;
}

export interface GetSpacePlanParams {
  space_id: string;
}

export interface SpaceChildrenFindParams {
  space_id: string;
  index: string;
  query?: string;
  mode?: QueryMode;
  records?: IndexRecordQuery[];
  limit?: number;
  cursor?: string | null;
}

export interface StandardSpacesFindParams {
  space_id: string;
  index: string;
  query?: string;
  status?: SpaceSearchStatus;
  limit?: number;
  cursor?: string | null;
  sort_direction?: SortDirection;
  sort_field?: StandardSpaceUsageField;
  month?: CalendarMonth;
}

export interface NetworkSpaceFindParams {
  space_id: string;
  index: string;
  query?: string;
  type?: SpaceSearchType;
  status?: SpaceSearchStatus;
  limit?: number;
  cursor?: string | null;
  sort_field?: "key";
  sort_direction?: SortDirection;
}
