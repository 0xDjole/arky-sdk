import type { createArky, FeatureType, MonthFeatureType, DayFeatureType, FindSpacesParams, FindTestSpacesByLiveSpacesParams, PaginatedResponse, PlatformIdentitiesFindParams, PlatformSpaceTypeFilter, Space, SpaceSearchStatus, SpaceSearchType, AccessRuleType, PlanFeatures, PlanLimit, WebhookEventMetadata, WebhookEventScopeField, Identity, PlatformSpacesFindParams } from "arky-sdk";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type Arky = ReturnType<typeof createArky>;

export const spaces: FindSpacesParams = { query: "workspace", limit: 1, cursor: null, sort_field: "key", sort_direction: "desc" };

export type PlatformDiscoveryContracts = [
  Assert<Equal<NonNullable<FindSpacesParams["sort_field"]>, "key">>,
  Assert<Equal<NonNullable<FindSpacesParams["query"]>, string>>,
  Assert<Equal<NonNullable<FindSpacesParams["type"]>, SpaceSearchType>>,
  Assert<Equal<SpaceSearchType, "isolated_network" | "shared_network" | "hybrid_network" | "standard" | "standard_test">>,
  Assert<Equal<NonNullable<FindSpacesParams["status"]>, SpaceSearchStatus>>,
  Assert<Equal<SpaceSearchStatus, "active" | "suspended" | "archiving" | "archived" | "deleting">>,
  Assert<Equal<PlatformSpaceTypeFilter, SpaceSearchType>>,
  Assert<Equal<PlatformIdentitiesFindParams["sort_field"], "email" | undefined>>,
  Assert<Equal<Parameters<Arky["space"]["testSpaces"]["findByLiveSpaces"]>[0], FindTestSpacesByLiveSpacesParams>>,
  Assert<Equal<FindTestSpacesByLiveSpacesParams, { live_space_ids: string[]; limit?: number; cursor?: string | null }>>,
  Assert<Equal<Awaited<ReturnType<Arky["space"]["testSpaces"]["findByLiveSpaces"]>>, PaginatedResponse<Space>>>,
  Assert<Missing<Arky["space"], "find">>,
  Assert<Missing<Arky["space"]["networkSpace"], "query">>,
  Assert<Equal<Extract<AccessRuleType, { type: "space_features" }>["features"], PlanFeatures>>,
  Assert<Equal<PlanFeatures, Record<FeatureType | MonthFeatureType | DayFeatureType, PlanLimit>>>,
  Assert<Equal<Awaited<ReturnType<Arky["platform"]["findWebhookEvents"]>>, WebhookEventMetadata[]>>,
  Assert<Equal<Awaited<ReturnType<Arky["platform"]["findCurrencies"]>>, string[]>>,
  Assert<Equal<WebhookEventMetadata["scopes"], WebhookEventScopeField[]>>,
  Assert<Equal<WebhookEventScopeField, { field: string }>>,
  Assert<Equal<Awaited<ReturnType<Arky["platform"]["findIdentities"]>>, PaginatedResponse<Identity>>>,
  Assert<Equal<PlatformSpacesFindParams["sort_field"], "key" | undefined>>,
];
