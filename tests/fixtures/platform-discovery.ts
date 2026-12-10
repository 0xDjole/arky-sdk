import type { createAdmin } from "arky-sdk/admin";
import type { FeatureType, MonthFeatureType, DayFeatureType, FindTenantsParams, FindTestTenantsByLiveTenantsParams, PaginatedResponse, Tenant, TenantSearchStatus, TenantSearchType, RolePermission, PlanFeatures, PlanLimit, WebhookEventMetadata, WebhookEventScopeField } from "arky-sdk";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Admin = ReturnType<typeof createAdmin>;

export const tenants: FindTenantsParams = { query: "workspace", limit: 1, cursor: null, sort_field: "key", sort_direction: "desc" };

export type PlatformDiscoveryContracts = [
  Assert<Equal<NonNullable<FindTenantsParams["sort_field"]>, "key">>,
  Assert<Equal<NonNullable<FindTenantsParams["query"]>, string>>,
  Assert<Equal<NonNullable<FindTenantsParams["type"]>, TenantSearchType>>,
  Assert<Equal<TenantSearchType, "isolated_network" | "shared_network" | "standard" | "standard_test">>,
  Assert<Equal<NonNullable<FindTenantsParams["status"]>, TenantSearchStatus>>,
  Assert<Equal<TenantSearchStatus, "active" | "suspended" | "archived" | "wiping" | "wiping_suspended" | "deleting">>,
  Assert<Equal<Parameters<Admin["tenant"]["testTenants"]["findByLiveTenants"]>[0], FindTestTenantsByLiveTenantsParams>>,
  Assert<Equal<FindTestTenantsByLiveTenantsParams, { live_tenant_ids: string[]; limit?: number; cursor?: string | null }>>,
  Assert<Equal<Awaited<ReturnType<Admin["tenant"]["testTenants"]["findByLiveTenants"]>>, PaginatedResponse<Tenant>>>,
  Assert<Equal<NonNullable<Parameters<Admin["tenant"]["find"]>[0]>, FindTenantsParams>>,
  Assert<Equal<Awaited<ReturnType<Admin["tenant"]["find"]>>, PaginatedResponse<Tenant>>>,
  Assert<Equal<Extract<RolePermission, { type: "tenant_features" }>["features"], PlanFeatures>>,
  Assert<Equal<PlanFeatures, Record<FeatureType | MonthFeatureType | DayFeatureType, PlanLimit>>>,
  Assert<Equal<Awaited<ReturnType<Admin["networkTenant"]["find"]>>, PaginatedResponse<Tenant>>>,
  Assert<Equal<Awaited<ReturnType<Admin["platform"]["findWebhookEvents"]>>, WebhookEventMetadata[]>>,
  Assert<Equal<Awaited<ReturnType<Admin["platform"]["findCurrencies"]>>, string[]>>,
  Assert<Equal<WebhookEventMetadata["scopes"], WebhookEventScopeField[]>>,
  Assert<Equal<WebhookEventScopeField, { field: string }>>,
];
