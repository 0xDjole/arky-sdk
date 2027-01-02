import {
  createArky,
  epochMilliseconds,
  type CollectionRecord,
  type CreateCollectionRecordParams,
  type FindCollectionRecordPageParams,
  type GetCollectionRecordByKeyParams,
  type CollectionRecordStatus,
  type FindLinkedCollectionRecordsParams,
  type LinkedCollectionRecords,
  type UpdateCollectionRecordParams,
  recordField,
  recordLink,
  type StorefrontCollectionRecordFindParams,
  type CollectionRecordSearchParams,
  initialize,
} from "arky-sdk";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;

const space_id = "7a3f9e21-5c84-4d06-b2e9-0f1d6c8a4b73";
const arky = createArky({
  apiUrl: "https://record.test",
  createSessionId: () => "1d9e7b35-4a62-4c18-8e0f-5b3a7c2d9e14",
  createId: () => "5c0e7a92-3b14-4d68-9f2a-1e7c4b9d0a36",
  createOrderToken: () => `arky_ot_${"F".repeat(42)}A`,
});
const page: Promise<{ items: CollectionRecord[]; cursor: string | null }> = arky.content.collectionRecord.find({
  space_id,
  collection_id: "collection",
  index: "records",
  status: "active",
  query: "heading",
  sort_field: "key",
  sort_direction: "asc",
  limit: 1,
  cursor: null,
  filters: [
    { type: "text", key: "heading", values: ["Exact title"] },
    { type: "identity", key: "patient", identity_ids: ["user"] },
    { type: "product", key: "product", product_ids: ["product"] },
  ],
});
const byKey: Promise<CollectionRecord> = arky.content.collectionRecord.getByKey({ space_id, collection_id: "collection", key: "guide" });
const onePerson: Promise<{ items: CollectionRecord[]; cursor: string | null }> = arky.content.collection.findRecords({
  space_id,
  id: "collection",
  identity_id: "user",
  limit: 10,
});
const drafts: Promise<{ items: CollectionRecord[]; cursor: string | null }> = arky.content.collection.findRecords({
  space_id,
  id: "collection",
  status: "draft",
});
const created: Promise<CollectionRecord> = arky.content.collectionRecord.create({
  space_id,
  collection_id: "collection",
  key: "contact-message",
  fields: [recordField("product", recordLink("product", "4d6f8a0c-2e1b-4c3d-9f5e-7a8b0c1d2e3f"))],
  status: { type: "draft" },
} satisfies CreateCollectionRecordParams);
const updated: Promise<CollectionRecord> = arky.content.collectionRecord.update({
  space_id,
  id: "6b8d0f2a-4c3e-4f5a-8b7d-9c0e1f2a3b4c",
  expected_updated_at: epochMilliseconds(1),
  clear_value_ids: ["1e3a5c7d-9f0b-4e2c-a4d6-8b0c2e4f6a7d"],
} satisfies UpdateCollectionRecordParams);
const linked: Promise<LinkedCollectionRecords[]> = arky.content.collectionRecord.findLinked({
  space_id,
  collection_id: "collection",
  link_field_id: "product",
  target_ids: ["4d6f8a0c-2e1b-4c3d-9f5e-7a8b0c1d2e3f"],
});
void [page, byKey, onePerson, drafts, created, updated, linked];

type Arky = ReturnType<typeof createArky>;
type StoreContent = ReturnType<typeof initialize>["content"];

export type RecordDiscoveryContracts = [
  Assert<Equal<GetCollectionRecordByKeyParams, { space_id: string; collection_id: string; key: string }>>,
  Assert<Equal<keyof FindCollectionRecordPageParams, "space_id" | "id" | "identity_id" | "identity_key" | "status" | "limit" | "cursor">>,
  Assert<Equal<{ space_id: string; id: string; identity_id: string; identity_key: string } extends FindCollectionRecordPageParams ? true : false, true>>,
  Assert<Equal<{ space_id: string; id: string; identity_key: string } extends FindCollectionRecordPageParams ? true : false, false>>,
  Assert<Equal<keyof Parameters<StoreContent["collection"]["findRecords"]>[0], "id" | "identity_id" | "identity_key" | "status" | "limit" | "cursor">>,
  Assert<Equal<Parameters<StoreContent["collection"]["findRecords"]>[0]["status"], CollectionRecordStatus["type"] | undefined>>,
  Assert<Equal<Parameters<StoreContent["collectionRecord"]["create"]>[0]["status"], { type: "active"; unpublish: import("arky-sdk").When } | { type: "draft" } | { type: "final" }>>,
  Assert<Equal<Parameters<StoreContent["collectionRecord"]["update"]>[0]["status"], { type: "active"; unpublish: import("arky-sdk").When } | undefined>>,
  Assert<Equal<CollectionRecordSearchParams["status"], "draft" | "scheduled" | "scheduled_failed" | "active" | "draft_update" | "scheduled_update" | "scheduled_update_failed" | "archived" | "final" | "withdrawn" | "deleting" | undefined>>,
  Assert<Equal<CollectionRecordSearchParams["sort_field"], "key" | "status" | "created_at" | "updated_at" | (string & {}) | undefined>>,
  Assert<Missing<Exclude<StorefrontCollectionRecordFindParams, { values: unknown }>, "status">>,
  Assert<Equal<FindCollectionRecordPageParams["status"], CollectionRecordStatus["type"] | undefined>>,
  Assert<Equal<{ space_id: string; id: string; identity_id: string; status: "draft" } extends FindCollectionRecordPageParams ? true : false, false>>,
  Assert<Equal<keyof Arky["content"]["collectionRecord"], "aggregate" | "find" | "findLinked" | "get" | "getByKey" | "create" | "import" | "update" | "delete" | "print" | "fileLink">>,
  Assert<Missing<Arky["content"]["collectionRecord"], "query">>,
  Assert<Missing<Arky["content"], "record">>,
  Assert<Equal<FindLinkedCollectionRecordsParams, { space_id: string; collection_id: string; link_field_id: string; target_ids: string[] }>>,
];
