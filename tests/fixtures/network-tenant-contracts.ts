import type {
  ApiToken,
  ApiTokenExpiry,
  ApiTokenStandardTenants,
  ArkyClient,
  ArkyStoreConfig,
  CalendarDate,
  CalendarMonth,
  CarriedSignIn,
  RecordAssignment,
  ClientTarget,
  CreateApiTokenParams,
  CreateArkyConfig,
  CreateDefaultAccessGrantParams,
  CreateNetworkTenantOwner,
  CreateNetworkTenantParams,
  CreateNetworkTenantResend,
  CreateTenantOwner,
  CreateTenantParams,
  CreateTenantType,
  DayFeatureType,
  EpochMilliseconds,
  FeatureType,
  FindSpaceChildrenParams,
  GetStandardTenantParams,
  GetStandardTenantsUsageParams,
  Identity,
  IdentityBooking,
  MonthFeatureType,
  NetworkTenantDomain,
  NetworkTenantDomainStatus,
  NetworkTenantStatus,
  OutgoingMessageType,
  ParentSession,
  PlanFeatures,
  PlanLimit,
  ResumeTenantParams,
  SetDomainSubdomainsParams,
  Space,
  SpaceListing,
  SpaceType,
  StandardSubdomains,
  StandardTenant,
  StandardTenantCounts,
  StandardTenantMonthUsage,
  StandardTenantStatus,
  StandardTenantUsage,
  StandardTenantUsageField,
  StandardTenantsUsage,
  SuspendTenantParams,
  TenantDomain,
  TenantFulfillmentRouting,
  TenantInvoicing,
  TenantPlan,
  TenantSearchStatus,
  TenantSellerState,
  TenantUsageAllowance,
  TenantUsageSummary,
  TestTenantStatus,
  UsageByLogin,
  When,
  createArky,
  initialize,
} from "arky-sdk";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type Arky = ReturnType<typeof createArky>;

export type NetworkTenantContracts = [
  Assert<Equal<Parameters<typeof createArky>, [config?: CreateArkyConfig]>>,
  Assert<Equal<Parameters<typeof initialize>, [ClientTarget, ArkyStoreConfig]>>,
  Assert<Equal<ClientTarget, { spaceId: string; salesChannelId: string }>>,
  Assert<Equal<CreateArkyConfig["parentSession"], ParentSession | undefined>>,
  Assert<Equal<ParentSession, { readonly carrier: ArkyClient["carrier"] }>>,
  Assert<Equal<CarriedSignIn, { id: string; identity_id: string }>>,
  Assert<Equal<Arky["carrier"]["signedIn"], CarriedSignIn | null>>,
  Assert<Missing<CreateArkyConfig, "networkIdentity">>,
  Assert<Equal<Space["type"], SpaceType>>,
  Assert<Equal<keyof Space, "id" | "key" | "timezone" | "languages" | "type" | "created_at" | "updated_at">>,
  Assert<Missing<Space, "status" | "seller" | "invoicing" | "fulfillment">>,
  Assert<
    Equal<
      SpaceType,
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
        }
    >
  >,
  Assert<Equal<NetworkTenantDomain, { domain: string; status: NetworkTenantDomainStatus }>>,
  Assert<
    Equal<
      NetworkTenantDomainStatus,
      { type: "pending"; txt_token: string } | { type: "active"; verified_at: EpochMilliseconds; subdomains: StandardSubdomains }
    >
  >,
  Assert<Equal<StandardSubdomains, { type: "off" } | { type: "enabled"; reserved_keys: string[] }>>,
  Assert<Missing<Space, "network_id" | "owner_identity_id" | "mode" | "domains">>,
  Assert<Equal<NetworkTenantStatus, { type: "active" } | { type: "deleting" }>>,
  Assert<
    Equal<
      StandardTenantStatus,
      | { type: "active" }
      | { type: "suspended"; reason: string; at: EpochMilliseconds }
      | { type: "archived"; at: EpochMilliseconds }
      | { type: "wiping" }
      | { type: "wiping_suspended"; reason: string; at: EpochMilliseconds }
      | { type: "deleting" }
    >
  >,
  Assert<Equal<TestTenantStatus, { type: "active" } | { type: "wiping" } | { type: "deleting" }>>,
  Assert<Equal<keyof SuspendTenantParams, "space_id" | "expected_updated_at" | "reason">>,
  Assert<Equal<keyof ResumeTenantParams, "space_id" | "expected_updated_at">>,
  Assert<Equal<Parameters<Arky["space"]["suspend"]>[0], SuspendTenantParams>>,
  Assert<Equal<Parameters<Arky["space"]["resume"]>[0], ResumeTenantParams>>,
  Assert<Equal<Awaited<ReturnType<Arky["space"]["suspend"]>>, Space>>,
  Assert<Equal<Awaited<ReturnType<Arky["space"]["resume"]>>, Space>>,
  Assert<Equal<Extract<SpaceType, { type: "standard" }>["invoicing"], TenantInvoicing>>,
  Assert<Equal<CreateTenantParams["type"], CreateTenantType>>,
  Assert<
    Equal<
      CreateTenantType,
      { type: "standard"; network_tenant_id: string; owner: CreateTenantOwner; initial_plan?: import("arky-sdk").InitialPlan } | { type: "standard_test"; standard_tenant_id: string }
    >
  >,
  Assert<Equal<CreateTenantOwner, { type: "caller" } | { type: "email"; email: string; language: string } | { type: "phone"; number: string; language: string }>>,
  Assert<Missing<CreateTenantParams, "agreement" | "name">>,
  Assert<Missing<Arky["space"], "open" | "subscription" | "agreement" | "apiKey" | "networkAccess" | "networkCategory" | "replaceStandardAccesss">>,
  Assert<Equal<keyof Arky["space"]["networkTenant"], "create" | "changeType" | "find">>,
  Assert<Equal<Parameters<Arky["space"]["networkTenant"]["changeType"]>[0], import("arky-sdk").ChangeNetworkTypeParams>>,
  Assert<Equal<Awaited<ReturnType<Arky["space"]["networkTenant"]["changeType"]>>, Space>>,
  Assert<Equal<Parameters<Arky["space"]["networkTenant"]["create"]>[0], CreateNetworkTenantParams>>,
  Assert<Equal<Awaited<ReturnType<Arky["space"]["networkTenant"]["create"]>>, Space>>,
  Assert<Equal<CreateNetworkTenantParams["owner"], CreateNetworkTenantOwner>>,
  Assert<Equal<CreateNetworkTenantOwner, { type: "email"; email: string; language: string } | { type: "phone"; number: string; language: string }>>,
  Assert<Equal<CreateNetworkTenantParams["resend"], CreateNetworkTenantResend>>,
  Assert<Equal<keyof CreateNetworkTenantResend, "id" | "api_key" | "webhook_secret" | "sender_provider_id" | "from_address" | "from_name" | "sign_in_rule_id">>,
  Assert<Parameters<Arky["defaultAccessGrant"]["create"]>[0] extends CreateDefaultAccessGrantParams ? true : false>,
  Assert<Equal<Parameters<Arky["space"]["domains"]["setSubdomains"]>[0], SetDomainSubdomainsParams>>,
  Assert<Equal<SetDomainSubdomainsParams["subdomains"], StandardSubdomains>>,
  Assert<Equal<Exclude<keyof StandardTenant, keyof Space>, "owner_email" | "city" | "counts" | "usage" | "plan_grant">>,
  Assert<Equal<StandardTenant["usage"], StandardTenantUsage>>,
  Assert<Equal<StandardTenant["plan_grant"], TenantPlan | null>>,
  Assert<
    Equal<
      StandardTenantUsage,
      {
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
    >
  >,
  Assert<Equal<StandardTenantUsageField, Exclude<keyof StandardTenantUsage, "month">>>,
  Assert<Equal<StandardTenant["city"], string | null>>,
  Assert<Equal<StandardTenantCounts, { members: number; users: number }>>,
  Assert<Equal<keyof Arky["space"]["standardTenants"], "get" | "getUsage" | "find">>,
  Assert<Equal<keyof GetStandardTenantParams, "space_id" | "standard_tenant_id" | "month">>,
  Assert<Equal<Awaited<ReturnType<Arky["space"]["standardTenants"]["get"]>>, StandardTenant>>,
  Assert<Equal<GetStandardTenantsUsageParams, { space_id: string; month: CalendarMonth; ids: string[] }>>,
  Assert<Equal<Awaited<ReturnType<Arky["space"]["standardTenants"]["getUsage"]>>, StandardTenantsUsage>>,
  Assert<Equal<keyof StandardTenantsUsage, "network_tenant_id" | "month" | "tenants">>,
  Assert<Equal<StandardTenantsUsage["tenants"], StandardTenantMonthUsage[]>>,
  Assert<
    Equal<
      StandardTenantMonthUsage,
      {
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
    >
  >,
  Assert<Equal<UsageByLogin, { own: number; parent: number }>>,
  Assert<Equal<TenantPlan, { grant_id: string; access_id: string; end: When; features: PlanFeatures }>>,
  Assert<Equal<Awaited<ReturnType<Arky["space"]["plan"]["get"]>>, TenantPlan | null>>,
  Assert<Equal<Awaited<ReturnType<Arky["space"]["usage"]["get"]>>, TenantUsageSummary>>,
  Assert<Equal<TenantUsageAllowance, { type: "limited"; limit: number } | { type: "unlimited" } | { type: "none" }>>,
  Assert<Equal<PlanLimit, { type: "unlimited" } | { type: "max"; count: number }>>,
  Assert<Equal<PlanFeatures, Record<FeatureType | MonthFeatureType | DayFeatureType, PlanLimit>>>,
  Assert<Equal<Extract<FeatureType, "test_tenants">, "test_tenants">>,
  Assert<Equal<Extract<FeatureType, "team_seats">, "team_seats">>,
  Assert<Equal<Extract<FeatureType, "members">, never>>,
  Assert<Equal<Extract<FeatureType, `${string}_month`>, never>>,
  Assert<
    Equal<
      MonthFeatureType,
      "agent_seconds_month" | "ai_spend_nanodollars_month" | "web_searches_month" | "transcriptions_month" | "call_seconds_month" | "sms_month" | "viber_messages_month" | "whatsapp_messages_month" | "emails_month"
    >
  >,
  Assert<Equal<DayFeatureType, "phone_messages_day">>,
  Assert<Equal<Extract<FeatureType, "inboxes" | "desks">, "inboxes">>,
  Assert<Equal<Extract<FeatureType, "tenant_locations" | "member_calendars">, "tenant_locations">>,
  Assert<Equal<Extract<FeatureType, "templates" | "email_and_phone_rules">, "email_and_phone_rules">>,
  Assert<Missing<Identity, "access" | "email" | "test_tenants" | "type" | "blocks">>,
  Assert<Equal<Identity["space_id"], string>>,
  Assert<Equal<ApiToken["space_id"], string>>,
  Assert<Equal<ApiToken["standard_tenants"], ApiTokenStandardTenants>>,
  Assert<Equal<ApiTokenStandardTenants, { type: "none" } | { type: "all" } | { type: "ids"; space_ids: string[] }>>,
  Assert<Equal<ApiToken["expiry"], ApiTokenExpiry>>,
  Assert<Missing<ApiToken, "permissions">>,
  Assert<Missing<CreateApiTokenParams, "permissions">>,
  Assert<Missing<Arky, "delegates" | "network">>,
  Assert<Missing<Arky["platform"], "administrator" | "networkProviderEvent" | "networkSmsPost" | "stripeBillingEvent" | "tenantPlanCharge" | "resendEvent">>,
  Assert<Equal<Extract<OutgoingMessageType, { type: `network_${string}` }>, never>>,
  Assert<Equal<Parameters<Arky["space"]["children"]>[0], FindSpaceChildrenParams>>,
  Assert<Equal<FindSpaceChildrenParams, { space_id: string; ids: string[] }>>,
  Assert<Equal<Awaited<ReturnType<Arky["space"]["children"]>>, SpaceListing[]>>,
  Assert<Equal<SpaceListing["network_tenant_id"], string | null>>,
  Assert<Missing<SpaceListing, "network_id">>,
  Assert<Equal<keyof IdentityBooking, "space_id" | "tenant_status" | "order_id" | "order_booking_line_item_id" | "total_interval" | "interval" | "status">>,
];
