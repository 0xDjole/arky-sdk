import type { createArky, FeatureType, MonthFeatureType, DayFeatureType, FindTenantsParams, FindTestTenantsByLiveTenantsParams, PaginatedResponse, Space, TenantSearchStatus, TenantSearchType, AccessRule, PlanFeatures, PlanLimit, WebhookEventMetadata, WebhookEventScopeField } from "arky-sdk";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type Arky = ReturnType<typeof createArky>;

export const tenants: FindTenantsParams = { query: "workspace", limit: 1, cursor: null, sort_field: "key", sort_direction: "desc" };

export type PlatformDiscoveryContracts = [
  Assert<Equal<NonNullable<FindTenantsParams["sort_field"]>, "key">>,
  Assert<Equal<NonNullable<FindTenantsParams["query"]>, string>>,
  Assert<Equal<NonNullable<FindTenantsParams["type"]>, TenantSearchType>>,
  Assert<Equal<TenantSearchType, "isolated_network" | "shared_network" | "hybrid_network" | "standard" | "standard_test">>,
  Assert<Equal<NonNullable<FindTenantsParams["status"]>, TenantSearchStatus>>,
  Assert<Equal<TenantSearchStatus, "active" | "suspended" | "archived" | "wiping" | "wiping_suspended" | "deleting">>,
  Assert<Equal<Parameters<Arky["space"]["testTenants"]["findByLiveTenants"]>[0], FindTestTenantsByLiveTenantsParams>>,
  Assert<Equal<FindTestTenantsByLiveTenantsParams, { live_tenant_ids: string[]; limit?: number; cursor?: string | null }>>,
  Assert<Equal<Awaited<ReturnType<Arky["space"]["testTenants"]["findByLiveTenants"]>>, PaginatedResponse<Space>>>,
  Assert<Missing<Arky["space"], "find">>,
  Assert<Missing<Arky["space"]["networkTenant"], "query">>,
  Assert<Equal<Extract<AccessRule, { type: "tenant_features" }>["features"], PlanFeatures>>,
  Assert<Equal<PlanFeatures, Record<FeatureType | MonthFeatureType | DayFeatureType, PlanLimit>>>,
  Assert<Equal<Awaited<ReturnType<Arky["platform"]["findWebhookEvents"]>>, WebhookEventMetadata[]>>,
  Assert<Equal<Awaited<ReturnType<Arky["platform"]["findCurrencies"]>>, string[]>>,
  Assert<Equal<WebhookEventMetadata["scopes"], WebhookEventScopeField[]>>,
  Assert<Equal<WebhookEventScopeField, { field: string }>>,
];
