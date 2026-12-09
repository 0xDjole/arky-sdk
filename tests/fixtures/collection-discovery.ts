import { createAdmin, epochMilliseconds, type Collection, type CollectionCleanup, type CollectionCleanupReference, type CollectionStatus, type CreateCollectionParams,
  type FindCollectionsParams, type GetCollectionCleanupParams, type UpdateCollectionParams, type ContentRecord, type RecordStatus, type UpdateRecordParams } from "arky-sdk";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type RequiredField<T, K extends keyof T> = {} extends Pick<T, K> ? false : true;

export type ScheduledRecordContracts = [
  Assert<Equal<Extract<RecordStatus, { type: "scheduled" }>, { type: "scheduled"; publish_at: ReturnType<typeof epochMilliseconds> }>>,
  Assert<RequiredField<ContentRecord, "validation_errors">>,
  Assert<Equal<ContentRecord["validation_errors"], { field: string; error: string }[]>>,
  Assert<Equal<Extract<NonNullable<UpdateRecordParams["status"]>, { type: "scheduled" }>, Extract<RecordStatus, { type: "scheduled" }>>>,
];

const tenant_id = "7a3f9e21-5c84-4d06-b2e9-0f1d6c8a4b73";
const api = createAdmin({ apiUrl: "https://content.test" }).content.collection;
const filters: FindCollectionsParams = { tenant_id, query: "guides", key: "guides", ids: ["collection"],
  status: "archived", sort_field: "key", sort_direction: "asc", limit: 1, cursor: null,
  created_at_from: epochMilliseconds(0), created_at_to: epochMilliseconds(2) };
const page: Promise<{ items: Collection[]; cursor: string | null }> = api.find(filters);
const status: CollectionStatus = { type: "archived" };
const create: CreateCollectionParams = { tenant_id, id: "2c4e6a8b-0d1f-4a3c-9e5b-7d9f1b3d5e6a", key: "guides", schema: [], fields: [] };
const update: UpdateCollectionParams = { tenant_id, id: "collection", expected_updated_at: epochMilliseconds(1), status: { type: "archived" } };
void [page, status, create, update];

export type CollectionDiscoveryContracts = [
  Assert<Equal<UpdateCollectionParams["status"], { type: "active" } | { type: "draft" } | { type: "archived" } | undefined>>,
  Assert<Equal<FindCollectionsParams["status"], "active" | "draft" | "archived" | "deleting" | undefined>>,
  Assert<Equal<FindCollectionsParams["sort_field"], "key" | "status" | "created_at" | "updated_at" | undefined>>,
  Assert<RequiredField<CreateCollectionParams, "id">>,
  Assert<RequiredField<CreateCollectionParams, "schema">>,
  Assert<RequiredField<CreateCollectionParams, "fields">>,
  Assert<RequiredField<CreateCollectionParams, "tenant_id">>,
  Assert<RequiredField<UpdateCollectionParams, "expected_updated_at">>,
  Assert<Equal<Parameters<typeof api.getCleanup>[0], GetCollectionCleanupParams>>,
  Assert<Equal<GetCollectionCleanupParams, { tenant_id: string; id: string }>>,
  Assert<Equal<Awaited<ReturnType<typeof api.getCleanup>>, CollectionCleanup>>,
  Assert<Equal<CollectionCleanup["type"], "running" | "stopped_at_record" | "stopped_at_collection">>,
  Assert<Equal<Extract<CollectionCleanup, { type: "stopped_at_record" }>, { type: "stopped_at_record"; record_id: string; blocked_by: CollectionCleanupReference[] }>>,
  Assert<Equal<Extract<CollectionCleanup, { type: "stopped_at_collection" }>, { type: "stopped_at_collection"; blocked_by: CollectionCleanupReference[] }>>,
  Assert<Equal<CollectionCleanupReference, { table: string; id: string; path: string }>>,
];
