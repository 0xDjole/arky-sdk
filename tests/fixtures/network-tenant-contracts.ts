import type { createAdmin, createClient, initialize } from "arky-sdk";
import type {
  AllStandardTenantsIdentityRoles,
  ApiToken,
  ApiTokenExpiry,
  ApiTokenStandardTenants,
  ArkyStoreConfig,
  CalendarDate,
  CalendarMonth,
  CarriedSignIn,
  CategoryAssignment,
  ClientNetworkTenant,
  ClientOptions,
  ClientTarget,
  CreateApiTokenParams,
  CreateDefaultRoleGrantParams,
  CreateNetworkTenantOwner,
  CreateNetworkTenantParams,
  CreateNetworkTenantResend,
  CreateTenantOwner,
  CreateTenantParams,
  CreateTenantType,
  DayFeatureType,
  EpochMilliseconds,
  FeatureType,
  FindClientNetworkTenantsByIdsParams,
  FindNetworkTenantsParams,
  FindOwnBookingsParams,
  FindStandardTenantsParams,
  GetStandardTenantParams,
  GetStandardTenantsUsageParams,
  Identity,
  IdentityBooking,
  ListedAllStandardTenantsIdentityRoles,
  MonthFeatureType,
  NetworkTenantDomain,
  NetworkTenantDomainStatus,
  NetworkTenantStatus,
  OutgoingMessageType,
  PaginatedResponse,
  ParentSession,
  PlanFeatures,
  PlanLimit,
  ProviderEvent,
  ProviderEventType,
  ResumeTenantParams,
  SearchClientNetworkTenantsParams,
  SearchStandardTenantsParams,
  SetDomainSubdomainsParams,
  StandardSubdomains,
  StandardTenant,
  StandardTenantCounts,
  StandardTenantMonthUsage,
  StandardTenantStatus,
  StandardTenantUsage,
  StandardTenantUsageField,
  StandardTenantsUsage,
  SuspendTenantParams,
  Tenant,
  TenantDomain,
  TenantFulfillmentRouting,
  TenantInvoicing,
  TenantPlan,
  TenantSearchStatus,
  TenantSellerState,
  TenantType,
  TenantUsageAllowance,
  TenantUsageSummary,
  TestTenantStatus,
  TwilioSmsEvent,
  UsageByLogin,
  When,
} from "arky-sdk";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type Admin = ReturnType<typeof createAdmin>;
type Client = ReturnType<typeof createClient>;

export type NetworkTenantContracts = [
  Assert<Equal<Parameters<typeof createClient>, [ClientOptions]>>,
  Assert<Equal<Parameters<typeof initialize>, [ClientTarget, ArkyStoreConfig]>>,
  Assert<Equal<ClientTarget, { tenantId: string; salesChannelId: string }>>,
  Assert<Equal<ClientOptions["parentSession"], ParentSession | undefined>>,
  Assert<Equal<ParentSession, { readonly carrier: Client["carrier"] }>>,
  Assert<Equal<CarriedSignIn, { id: string; identity_id: string }>>,
  Assert<Equal<Client["carrier"]["signedIn"], CarriedSignIn | null>>,
  Assert<Equal<Client["carrier"], Admin["carrier"]>>,
  Assert<Missing<ClientOptions, "networkIdentity">>,
  Assert<Equal<Tenant["type"], TenantType>>,
  Assert<Equal<keyof Tenant, "id" | "key" | "timezone" | "languages" | "type" | "created_at" | "updated_at">>,
  Assert<Missing<Tenant, "status" | "seller" | "invoicing" | "fulfillment">>,
  Assert<
    Equal<
      TenantType,
      | { type: "isolated_network"; identity_id: string; status: NetworkTenantStatus; domains: NetworkTenantDomain[] }
      | { type: "shared_network"; identity_id: string; status: NetworkTenantStatus; domains: NetworkTenantDomain[] }
      | {
          type: "standard";
          network_tenant_id: string;
          identity_id: string;
          status: StandardTenantStatus;
          domains: TenantDomain[];
          categories: CategoryAssignment[];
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
  Assert<Missing<Tenant, "network_id" | "owner_identity_id" | "mode" | "domains">>,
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
  Assert<Equal<keyof SuspendTenantParams, "tenant_id" | "expected_updated_at" | "reason">>,
  Assert<Equal<keyof ResumeTenantParams, "tenant_id" | "expected_updated_at">>,
  Assert<Equal<Parameters<Admin["tenant"]["suspend"]>[0], SuspendTenantParams>>,
  Assert<Equal<Parameters<Admin["tenant"]["resume"]>[0], ResumeTenantParams>>,
  Assert<Equal<Awaited<ReturnType<Admin["tenant"]["suspend"]>>, Tenant>>,
  Assert<Equal<Awaited<ReturnType<Admin["tenant"]["resume"]>>, Tenant>>,
  Assert<Equal<Extract<TenantType, { type: "standard" }>["invoicing"], TenantInvoicing>>,
  Assert<Equal<CreateTenantParams["type"], CreateTenantType>>,
  Assert<
    Equal<
      CreateTenantType,
      { type: "standard"; network_tenant_id: string; owner: CreateTenantOwner; initial_package_id?: string } | { type: "standard_test"; standard_tenant_id: string }
    >
  >,
  Assert<Equal<CreateTenantOwner, { type: "caller" } | { type: "email"; email: string; language: string } | { type: "phone"; number: string; language: string }>>,
  Assert<Missing<CreateTenantParams, "agreement" | "name">>,
  Assert<Missing<Admin["tenant"], "open" | "subscription" | "agreement" | "apiKey" | "networkRole" | "networkCategory" | "replaceStandardRoles">>,
  Assert<Equal<keyof Admin["networkTenant"], "find" | "create">>,
  Assert<Equal<Parameters<Admin["networkTenant"]["create"]>[0], CreateNetworkTenantParams>>,
  Assert<Equal<Awaited<ReturnType<Admin["networkTenant"]["create"]>>, Tenant>>,
  Assert<Equal<CreateNetworkTenantParams["owner"], CreateNetworkTenantOwner>>,
  Assert<Equal<CreateNetworkTenantOwner, { type: "email"; email: string; language: string } | { type: "phone"; number: string; language: string }>>,
  Assert<Equal<CreateNetworkTenantParams["resend"], CreateNetworkTenantResend>>,
  Assert<Equal<keyof CreateNetworkTenantResend, "id" | "api_key" | "webhook_secret" | "email_address_id" | "from_address" | "from_name" | "sign_in_rule_id">>,
  Assert<Equal<Parameters<Admin["networkTenant"]["find"]>[0], FindNetworkTenantsParams | undefined>>,
  Assert<Equal<Awaited<ReturnType<Admin["networkTenant"]["find"]>>, PaginatedResponse<Tenant>>>,
  Assert<Equal<Parameters<Admin["tenant"]["defaultRoleGrant"]["create"]>[0], CreateDefaultRoleGrantParams>>,
  Assert<Equal<Parameters<Admin["tenant"]["domains"]["setSubdomains"]>[0], SetDomainSubdomainsParams>>,
  Assert<Equal<SetDomainSubdomainsParams["subdomains"], StandardSubdomains>>,
  Assert<Equal<Exclude<keyof StandardTenant, keyof Tenant>, "owner_email" | "city" | "counts" | "usage" | "plan_member">>,
  Assert<Equal<StandardTenant["usage"], StandardTenantUsage>>,
  Assert<Equal<StandardTenant["plan_member"], TenantPlan | null>>,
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
  Assert<Equal<keyof Admin["tenant"]["standardTenants"], "find" | "search" | "get" | "getUsage" | "identityRoles">>,
  Assert<Equal<keyof GetStandardTenantParams, "tenant_id" | "standard_tenant_id" | "month">>,
  Assert<Equal<keyof FindStandardTenantsParams, "tenant_id" | "month" | "limit" | "cursor">>,
  Assert<Equal<Awaited<ReturnType<Admin["tenant"]["standardTenants"]["get"]>>, StandardTenant>>,
  Assert<Equal<Awaited<ReturnType<Admin["tenant"]["standardTenants"]["find"]>>, PaginatedResponse<StandardTenant>>>,
  Assert<Equal<keyof SearchStandardTenantsParams, "tenant_id" | "query" | "city" | "status" | "limit" | "cursor" | "sort_direction" | "sort_field" | "month">>,
  Assert<Equal<Extract<SearchStandardTenantsParams, { sort_field: StandardTenantUsageField }>["month"], CalendarMonth>>,
  Assert<Equal<Extract<SearchStandardTenantsParams, { sort_field: StandardTenantUsageField }>["sort_direction"], undefined>>,
  Assert<Equal<Extract<SearchStandardTenantsParams, { sort_field?: never }>["month"], undefined>>,
  Assert<Equal<SearchStandardTenantsParams["status"], TenantSearchStatus | undefined>>,
  Assert<Missing<SearchStandardTenantsParams, "plan_status">>,
  Assert<Equal<Awaited<ReturnType<Admin["tenant"]["standardTenants"]["search"]>>["items"][number], StandardTenant>>,
  Assert<Equal<GetStandardTenantsUsageParams, { tenant_id: string; month: CalendarMonth; ids: string[] }>>,
  Assert<Equal<Awaited<ReturnType<Admin["tenant"]["standardTenants"]["getUsage"]>>, StandardTenantsUsage>>,
  Assert<Equal<keyof StandardTenantsUsage, "network_tenant_id" | "month" | "tenants">>,
  Assert<Equal<StandardTenantsUsage["tenants"], StandardTenantMonthUsage[]>>,
  Assert<
    Equal<
      StandardTenantMonthUsage,
      {
        tenant_id: string;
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
  Assert<Equal<keyof Admin["tenant"]["standardTenants"]["identityRoles"], "find" | "invite" | "updateRoles" | "changeStatus" | "delete" | "getOwn" | "acceptInvite">>,
  Assert<Equal<Awaited<ReturnType<Admin["tenant"]["standardTenants"]["identityRoles"]["find"]>>["items"][number], ListedAllStandardTenantsIdentityRoles>>,
  Assert<Equal<Awaited<ReturnType<Admin["tenant"]["standardTenants"]["identityRoles"]["getOwn"]>>, AllStandardTenantsIdentityRoles | null>>,
  Assert<Equal<keyof AllStandardTenantsIdentityRoles, "id" | "network_tenant_id" | "role_ids" | "status" | "created_at" | "updated_at">>,
  Assert<Equal<TenantPlan, { package_member_id: string; package_id: string; end: When; features: PlanFeatures }>>,
  Assert<Equal<Awaited<ReturnType<Admin["tenant"]["plan"]["get"]>>, TenantPlan | null>>,
  Assert<Equal<Awaited<ReturnType<Admin["tenant"]["usage"]["get"]>>, TenantUsageSummary>>,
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
  Assert<Equal<Identity["tenant_id"], string>>,
  Assert<Equal<ApiToken["tenant_id"], string>>,
  Assert<Equal<ApiToken["standard_tenants"], ApiTokenStandardTenants>>,
  Assert<Equal<ApiTokenStandardTenants, { type: "none" } | { type: "all" } | { type: "ids"; tenant_ids: string[] }>>,
  Assert<Equal<ApiToken["expiry"], ApiTokenExpiry>>,
  Assert<Missing<ApiToken, "permissions">>,
  Assert<Missing<CreateApiTokenParams, "permissions">>,
  Assert<Missing<Admin, "network" | "delegates">>,
  Assert<Missing<Admin["platform"], "administrator" | "networkProviderEvent" | "networkSmsPost" | "stripeBillingEvent" | "tenantPlanCharge" | "resendEvent">>,
  Assert<Equal<keyof ProviderEvent, "id" | "tenant_id" | "provider_event_id" | "type" | "status" | "created_at" | "updated_at">>,
  Assert<Equal<Extract<ProviderEventType, { type: `network_${string}` | "stripe_billing" }>, never>>,
  Assert<Equal<Extract<ProviderEventType, { type: "twilio_sms" }>, { type: "twilio_sms"; provider_id: string; outgoing_message_id: string; event: TwilioSmsEvent }>>,
  Assert<Equal<Extract<ProviderEventType, { type: "viber" }>["outgoing_message_id"], string>>,
  Assert<Equal<Extract<ProviderEventType, { type: "whats_app" }>["outgoing_message_id"], string>>,
  Assert<Equal<Extract<ProviderEventType, { type: "twilio_sms_received" }>, { type: "twilio_sms_received"; provider_id: string; message: { message_id: string; from: string; to: string; text: string; received_at: EpochMilliseconds } }>>,
  Assert<Equal<Extract<ProviderEventType, { type: "whats_app_received" }>, { type: "whats_app_received"; provider_id: string; message: { message_id: string; from: string; to: string; text: string; received_at: EpochMilliseconds } }>>,
  Assert<Equal<TwilioSmsEvent, { type: "sent"; message_sid: string } | { type: "delivered"; message_sid: string } | { type: "failed"; message_sid: string; code: string }>>,
  Assert<Equal<Extract<OutgoingMessageType, { type: `network_${string}` }>, never>>,
  Assert<Equal<keyof Client["network"], "get" | "tenants" | "bookingResources" | "bookingServices" | "categories">>,
  Assert<Equal<Awaited<ReturnType<Client["network"]["get"]>>, ClientNetworkTenant>>,
  Assert<Equal<Parameters<Client["network"]["tenants"]["findByIds"]>[0], FindClientNetworkTenantsByIdsParams>>,
  Assert<Equal<FindClientNetworkTenantsByIdsParams, { network_tenant_id: string; ids: string[] }>>,
  Assert<Equal<Awaited<ReturnType<Client["network"]["tenants"]["findByIds"]>>, PaginatedResponse<ClientNetworkTenant>>>,
  Assert<Equal<keyof SearchClientNetworkTenantsParams, "network_tenant_id" | "query" | "city" | "category_ids" | "limit" | "cursor">>,
  Assert<Equal<ClientNetworkTenant["network_tenant_id"], string | null>>,
  Assert<Missing<ClientNetworkTenant, "network_id">>,
  Assert<Missing<Client["network"], "products">>,
  Assert<Equal<Parameters<Client["identity"]["bookings"]["find"]>[0], FindOwnBookingsParams | undefined>>,
  Assert<Equal<keyof FindOwnBookingsParams, "from" | "to" | "sort_direction" | "limit" | "cursor">>,
  Assert<Equal<FindOwnBookingsParams["sort_direction"], "asc" | "desc" | undefined>>,
  Assert<Equal<Awaited<ReturnType<Client["identity"]["bookings"]["find"]>>["items"][number], IdentityBooking>>,
];
