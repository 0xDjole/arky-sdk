import {
  createArky,
  epochMilliseconds,
  type Collection,
  type CollectionCleanup,
  type CollectionCleanupReference,
  type CollectionField,
  type CollectionFieldDto,
  type CollectionStatus,
  type CollectionRecord,
  type CreateCollectionParams,
  type GetCollectionCleanupParams,
  type CollectionRecordStatus,
  type UpdateCollectionParams,
  type UpdateCollectionRecordParams,
  type StorefrontCollection,
  type When,
  type initialize,
} from "arky-sdk";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type RequiredField<T, K extends keyof T> = {} extends Pick<T, K> ? false : true;
type OptionalField<T, K extends keyof T> = {} extends Pick<T, K> ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;

export type ScheduledRecordContracts = [
  Assert<Equal<Extract<CollectionRecordStatus, { type: "scheduled" }>, { type: "scheduled"; publish_at: ReturnType<typeof epochMilliseconds>; unpublish: When }>>,
  Assert<OptionalField<CollectionRecord, "validation_errors">>,
  Assert<Equal<CollectionRecord["validation_errors"], { field: string; error: string }[] | undefined>>,
  Assert<Equal<Extract<NonNullable<UpdateCollectionRecordParams["status"]>, { type: "scheduled" }>, { type: "scheduled"; publish_at: ReturnType<typeof epochMilliseconds>; unpublish: When }>>,
];

const space_id = "7a3f9e21-5c84-4d06-b2e9-0f1d6c8a4b73";
const arky = createArky({ apiUrl: "https://content.test" });
const api = arky.content.collection;
const page: Promise<{ items: Collection[]; cursor: string | null }> = api.find({
  space_id,
  index: "collections",
  query: "guides",
  limit: 1,
  cursor: null,
});
const status: CollectionStatus = { type: "archived" };
const create: CreateCollectionParams = {
  space_id,
  id: "2c4e6a8b-0d1f-4a3c-9e5b-7d9f1b3d5e6a",
  key: "guides",
  fields: [],
  audit: { type: "none" },
  retention: { type: "forever" },
  status: { type: "active" },
};
const update: UpdateCollectionParams = { space_id, id: "collection", expected_updated_at: epochMilliseconds(1), status: { type: "archived" } };
void [page, status, create, update];

type StoreCollections = ReturnType<typeof initialize>["content"]["collection"];

export type CollectionDiscoveryContracts = [
  Assert<Missing<typeof api, "query">>,
  Assert<Equal<UpdateCollectionParams["status"], { type: "active" } | { type: "draft" } | { type: "archived" } | undefined>>,
  Assert<RequiredField<CreateCollectionParams, "id">>,
  Assert<RequiredField<CreateCollectionParams, "fields">>,
  Assert<Equal<CreateCollectionParams["fields"], CollectionFieldDto[]>>,
  Assert<Equal<UpdateCollectionParams["fields"], CollectionFieldDto[] | undefined>>,
  Assert<Equal<Collection["fields"], CollectionField[]>>,
  Assert<Missing<CreateCollectionParams | UpdateCollectionParams | Collection, "schema">>,
  Assert<RequiredField<CreateCollectionParams, "space_id">>,
  Assert<RequiredField<UpdateCollectionParams, "expected_updated_at">>,
  Assert<Equal<Parameters<typeof api.getCleanup>[0], GetCollectionCleanupParams>>,
  Assert<Equal<GetCollectionCleanupParams, { space_id: string; id: string }>>,
  Assert<Equal<Awaited<ReturnType<typeof api.getCleanup>>, CollectionCleanup>>,
  Assert<Equal<CollectionCleanup["type"], "running" | "stopped_at_record" | "stopped_at_collection">>,
  Assert<Equal<Extract<CollectionCleanup, { type: "stopped_at_record" }>, { type: "stopped_at_record"; record_id: string; blocked_by: CollectionCleanupReference[] }>>,
  Assert<Equal<Extract<CollectionCleanup, { type: "stopped_at_collection" }>, { type: "stopped_at_collection"; blocked_by: CollectionCleanupReference[] }>>,
  Assert<Equal<CollectionCleanupReference, { table: string; id: string; path: string }>>,
  Assert<Equal<Awaited<ReturnType<typeof api.get>>, Collection>>,
  Assert<Equal<Awaited<ReturnType<StoreCollections["get"]>>, StorefrontCollection>>,
  Assert<Equal<Awaited<ReturnType<StoreCollections["getByKey"]>>, StorefrontCollection>>,
  Assert<Equal<keyof StorefrontCollection, "id" | "space_id" | "key" | "fields" | "challenge" | "administered" | "created_at" | "updated_at">>,
];
