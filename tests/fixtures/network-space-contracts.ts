import type {
  ApiToken,
  ApiTokenSpaces,
  ArkyClient,
  ArkyStoreConfig,
  CalendarDate,
  CalendarMonth,
  CarriedSignIn,
  StorefrontTarget,
  CreateApiTokenParams,
  CreateArkyConfig,
  CreateEveryoneAccessGrantParams,
  CreateNetworkSpaceOwner,
  CreateNetworkSpaceParams,
  CreateNetworkSpaceResend,
  CreateNetworkSpaceSms,
  CreateSpaceOwner,
  CreateSpaceParams,
  CreateSpaceType,
  DataResidency,
  DayFeatureType,
  EpochMilliseconds,
  FeatureType,
  FindSpaceChildrenParams,
  GetStandardSpaceParams,
  GetStandardSpacesUsageParams,
  Identity,
  IdentityBooking,
  MonthFeatureType,
  NetworkSpaceDomain,
  NetworkSpaceDomainStatus,
  NetworkSpaceStatus,
  MessageType,
  ParentSession,
  PlanFeatures,
  PlanLimit,
  ResumeSpaceParams,
  RetentionPolicy,
  SetDomainSubdomainsParams,
  Space,
  SpaceListing,
  SpaceRetention,
  SpaceSummary,
  SpaceType,
  StandardSubdomains,
  StandardSpace,
  StandardSpaceCounts,
  StandardSpaceMonthUsage,
  StandardSpaceStatus,
  StandardSpaceUsage,
  StandardSpaceUsageField,
  StandardSpacesUsage,
  SuspendSpaceParams,
  SpaceDomain,
  SpacePlan,
  TestStoreDelivery,
  SpaceUsageAllowance,
  SpaceUsageSummary,
  TestSpaceStatus,
  UsageByLogin,
  When,
  createArky,
  initialize,
  NetworkSpaceFindParams,
} from "arky-sdk";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type Arky = ReturnType<typeof createArky>;

export type NetworkSpaceContracts = [
  Assert<Equal<Parameters<typeof createArky>, [config?: CreateArkyConfig]>>,
  Assert<Equal<Parameters<typeof initialize>, [StorefrontTarget, ArkyStoreConfig]>>,
  Assert<Equal<StorefrontTarget, { spaceId: string; salesChannelId: string }>>,
  Assert<Equal<CreateArkyConfig["parentSession"], ParentSession | undefined>>,
  Assert<Equal<ParentSession, { readonly carrier: ArkyClient["carrier"] }>>,
  Assert<Equal<CarriedSignIn, { id: string; identity_id: string }>>,
  Assert<Equal<Arky["carrier"]["signedIn"], CarriedSignIn | null>>,
  Assert<Missing<CreateArkyConfig, "networkIdentity">>,
  Assert<Equal<Space["type"], SpaceType>>,
  Assert<Equal<Space["retention"], SpaceRetention[]>>,
  Assert<Equal<SpaceSummary["retention"], SpaceRetention[]>>,
  Assert<Equal<CreateSpaceParams["retention"], SpaceRetention[]>>,
  Assert<Equal<CreateNetworkSpaceParams["retention"], SpaceRetention[]>>,
  Assert<Equal<import("arky-sdk").UpdateSpaceParams["retention"], SpaceRetention[] | undefined>>,
  Assert<
    Equal<
      SpaceRetention,
      | { type: "audit_logs"; policy: RetentionPolicy }
      | { type: "actions"; policy: RetentionPolicy }
      | { type: "call_transcripts"; policy: RetentionPolicy }
      | { type: "messages"; policy: RetentionPolicy }
      | { type: "automation_runs"; policy: RetentionPolicy }
      | { type: "abandoned_carts"; policy: RetentionPolicy }
      | { type: "conversations"; policy: RetentionPolicy }
    >
  >,
  Assert<Equal<keyof Space, "id" | "key" | "type" | "report_timezone" | "effective_residency" | "network_people_scope" | "retention" | "created_at" | "updated_at">>,
  Assert<Missing<Space, "status" | "seller" | "invoicing" | "fulfillment">>,
  Assert<
    Equal<
      SpaceType,
      | { type: "isolated_network"; identity_id: string; status: NetworkSpaceStatus; domains: NetworkSpaceDomain[]; residency: DataResidency }
      | { type: "shared_network"; identity_id: string; status: NetworkSpaceStatus; domains: NetworkSpaceDomain[]; residency: DataResidency }
      | { type: "hybrid_network"; identity_id: string; status: NetworkSpaceStatus; domains: NetworkSpaceDomain[]; residency: DataResidency }
      | {
          type: "standard";
          network_space_id: string;
          identity_id: string;
          status: StandardSpaceStatus;
          domains: SpaceDomain[];
          residency: DataResidency;
        }
      | {
          type: "standard_test";
          network_space_id: string;
          standard_space_id: string;
          status: TestSpaceStatus;
          test_delivery: TestStoreDelivery;
        }
    >
  >,
  Assert<Equal<NetworkSpaceDomain, { domain: string; status: NetworkSpaceDomainStatus }>>,
  Assert<
    Equal<
      NetworkSpaceDomainStatus,
      { type: "pending"; txt_token: string } | { type: "active"; verified_at: EpochMilliseconds; subdomains: StandardSubdomains }
    >
  >,
  Assert<Equal<StandardSubdomains, { type: "off" } | { type: "enabled"; reserved_keys: string[] }>>,
  Assert<Missing<Space, "network_id" | "owner_identity_id" | "mode" | "domains">>,
  Assert<Equal<NetworkSpaceStatus, { type: "active" } | { type: "deleting" }>>,
  Assert<
    Equal<
      StandardSpaceStatus,
      | { type: "active" }
      | { type: "suspended"; reason: string; at: EpochMilliseconds }
      | { type: "archiving"; started_at: EpochMilliseconds }
      | { type: "archived"; at: EpochMilliseconds }
      | { type: "deleting" }
    >
  >,
  Assert<Equal<TestSpaceStatus, { type: "active" } | { type: "deleting" }>>,
  Assert<Equal<keyof SuspendSpaceParams, "space_id" | "expected_updated_at" | "reason">>,
  Assert<Equal<keyof ResumeSpaceParams, "space_id" | "expected_updated_at">>,
  Assert<Equal<Parameters<Arky["space"]["suspend"]>[0], SuspendSpaceParams>>,
  Assert<Equal<Parameters<Arky["space"]["resume"]>[0], ResumeSpaceParams>>,
  Assert<Equal<Awaited<ReturnType<Arky["space"]["suspend"]>>, Space>>,
  Assert<Equal<Awaited<ReturnType<Arky["space"]["resume"]>>, Space>>,
  Assert<Missing<Extract<SpaceType, { type: "standard" }>, "seller" | "invoicing" | "fulfillment" | "records">>,
  Assert<Equal<CreateSpaceParams["type"], CreateSpaceType>>,
  Assert<
    Equal<
      CreateSpaceType,
      { type: "standard"; network_space_id: string; owner: CreateSpaceOwner; network_access_ids: string[]; initial_plan?: import("arky-sdk").InitialPlan; residency: import("arky-sdk").DataResidency } | { type: "standard_test"; standard_space_id: string }
    >
  >,
  Assert<Equal<CreateSpaceOwner, { type: "caller" } | { type: "email"; email: string; language: string } | { type: "phone"; number: string; language: string }>>,
  Assert<Missing<CreateSpaceParams, "agreement" | "name" | "languages" | "timezone" | "location_id" | "location_address">>,
  Assert<Missing<Arky["space"], "open" | "subscription" | "agreement" | "apiKey" | "networkAccess" | "networkCategory" | "replaceStandardAccesss" | "setStandardSpaceRecords" | "seller" | "invoicing" | "wipe">>,
  Assert<Equal<keyof Arky["space"]["networks"], "create" | "changeType" | "find">>,
  Assert<Equal<Parameters<Arky["space"]["networks"]["changeType"]>[0], import("arky-sdk").ChangeNetworkTypeParams>>,
  Assert<Equal<Awaited<ReturnType<Arky["space"]["networks"]["changeType"]>>, Space>>,
  Assert<Equal<Parameters<Arky["space"]["networks"]["create"]>[0], CreateNetworkSpaceParams>>,
  Assert<Equal<Awaited<ReturnType<Arky["space"]["networks"]["create"]>>, Space>>,
  Assert<Equal<CreateNetworkSpaceParams["owner"], CreateNetworkSpaceOwner>>,
  Assert<Equal<CreateNetworkSpaceOwner, { type: "email"; email: string; language: string } | { type: "phone"; number: string; language: string; sms: CreateNetworkSpaceSms }>>,
  Assert<Equal<CreateNetworkSpaceParams["resend"], CreateNetworkSpaceResend>>,
  Assert<Equal<keyof CreateNetworkSpaceResend, "id" | "api_key" | "webhook_secret" | "sender_provider_id" | "from_address" | "from_name" | "sign_in_automation_id">>,
  Assert<Parameters<Arky["everyoneAccessGrant"]["create"]>[0] extends CreateEveryoneAccessGrantParams ? true : false>,
  Assert<Equal<Parameters<Arky["space"]["domains"]["setSubdomains"]>[0], SetDomainSubdomainsParams>>,
  Assert<Equal<SetDomainSubdomainsParams["subdomains"], StandardSubdomains>>,
  Assert<Equal<Exclude<keyof StandardSpace, keyof Space>, "owner" | "city" | "counts" | "usage" | "plan_grant">>,
  Assert<Equal<StandardSpace["usage"], StandardSpaceUsage>>,
  Assert<Equal<StandardSpace["plan_grant"], SpacePlan | null>>,
  Assert<
    Equal<
      StandardSpaceUsage,
      {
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
    >
  >,
  Assert<Equal<StandardSpaceUsageField, Exclude<keyof StandardSpaceUsage, "month">>>,
  Assert<Equal<StandardSpace["city"], string | null>>,
  Assert<Equal<StandardSpaceCounts, { space_grants: number; identities: number }>>,
  Assert<Equal<keyof Arky["space"]["standardSpaces"], "get" | "getUsage" | "find">>,
  Assert<Equal<keyof GetStandardSpaceParams, "space_id" | "standard_space_id" | "month">>,
  Assert<Equal<Awaited<ReturnType<Arky["space"]["standardSpaces"]["get"]>>, StandardSpace>>,
  Assert<Equal<GetStandardSpacesUsageParams, { space_id: string; month: CalendarMonth; ids: string[] }>>,
  Assert<Equal<Awaited<ReturnType<Arky["space"]["standardSpaces"]["getUsage"]>>, StandardSpacesUsage>>,
  Assert<Equal<keyof StandardSpacesUsage, "network_space_id" | "month" | "spaces" | "deleted_spaces">>,
  Assert<Equal<StandardSpacesUsage["spaces"], StandardSpaceMonthUsage[]>>,
  Assert<
    Equal<
      StandardSpaceMonthUsage,
      {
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
    >
  >,
  Assert<Equal<UsageByLogin, { own: number; parent: number }>>,
  Assert<Equal<SpacePlan, { grant_id: string; access_id: string; end: When; features: PlanFeatures }>>,
  Assert<Equal<Awaited<ReturnType<Arky["space"]["plan"]["get"]>>, SpacePlan | null>>,
  Assert<Equal<Awaited<ReturnType<Arky["space"]["usage"]["get"]>>, SpaceUsageSummary>>,
  Assert<Equal<SpaceUsageAllowance, { type: "limited"; limit: number } | { type: "unlimited" } | { type: "none" }>>,
  Assert<Equal<PlanLimit, { type: "unlimited" } | { type: "max"; count: number }>>,
  Assert<Equal<PlanFeatures, import("arky-sdk").PlanFeature[]>>,
  Assert<Equal<Extract<FeatureType, "test_spaces">, "test_spaces">>,
  Assert<Equal<Extract<FeatureType, "space_grants">, "space_grants">>,
  Assert<Equal<Extract<FeatureType, "members">, never>>,
  Assert<Equal<Extract<FeatureType, `${string}_month`>, never>>,
  Assert<
    Equal<
      MonthFeatureType,
      "agent_seconds_month" | "ai_spend_nanodollars_month" | "transcriptions_month" | "call_seconds_month" | "sms_month" | "viber_messages_month" | "whatsapp_messages_month" | "emails_month"
    >
  >,
  Assert<Equal<DayFeatureType, "phone_messages_day">>,
  Assert<Equal<Extract<FeatureType, "inboxes" | "desks">, "inboxes">>,
  Assert<Equal<Extract<FeatureType, "space_locations" | "member_calendars">, "space_locations">>,
  Assert<Equal<Extract<FeatureType, "templates" | "automations">, "automations">>,
  Assert<Missing<Identity, "access" | "email" | "test_spaces" | "blocks" | "status" | "channels" | "pin" | "addresses">>,
  Assert<Equal<Identity["space_id"], string>>,
  Assert<Equal<ApiToken["space_id"], string>>,
  Assert<Equal<ApiToken["spaces"], ApiTokenSpaces>>,
  Assert<Equal<CreateApiTokenParams["spaces"], ApiTokenSpaces>>,
  Assert<Equal<ApiToken["expires"], When>>,
  Assert<Equal<CreateApiTokenParams["expires"], When>>,
  Assert<Missing<ApiToken | CreateApiTokenParams, "standard_spaces" | "expiry">>,
  Assert<Missing<ApiToken, "permissions">>,
  Assert<Missing<CreateApiTokenParams, "permissions">>,
  Assert<Missing<Arky, "delegates" | "network">>,
  Assert<Missing<Arky["platform"], "administrator" | "networkProviderEvent" | "networkSmsPost" | "stripeBillingEvent" | "spacePlanCharge" | "resendEvent">>,
  Assert<Equal<Extract<MessageType, { type: `network_${string}` }>, never>>,
  Assert<Equal<Parameters<Arky["space"]["findStandardSpacesByIds"]>[0], FindSpaceChildrenParams>>,
  Assert<Equal<FindSpaceChildrenParams, { space_id: string; ids: string[] }>>,
  Assert<Equal<Awaited<ReturnType<Arky["space"]["findStandardSpacesByIds"]>>, SpaceListing[]>>,
  Assert<Equal<SpaceListing["network_space_id"], string | null>>,
  Assert<Missing<SpaceListing, "network_id">>,
  Assert<Equal<keyof IdentityBooking, "space_id" | "space_status" | "order_id" | "order_line_id" | "interval" | "status">>,
  Assert<Equal<NetworkSpaceFindParams["sort_field"], "key" | undefined>>,
];
