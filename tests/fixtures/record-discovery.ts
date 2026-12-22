import {
  createArky,
  type ContentRecord,
  type CreateRecordParams,
  type FindCollectionRecordPageParams,
  type GetRecordByKeyParams,
  type RecordQueryParams,
  type CollectionRecordStatus,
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
const page: Promise<{ items: ContentRecord[]; cursor: string | null }> = arky.content.record.find({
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
  ],
});
const byKey: Promise<ContentRecord> = arky.content.record.getByKey({ space_id, collection_id: "collection", key: "guide" });
const onePerson: Promise<{ items: ContentRecord[]; cursor: string | null }> = arky.content.collection.findRecords({
  space_id,
  id: "collection",
  identity_id: "user",
  limit: 10,
});
const drafts: Promise<{ items: ContentRecord[]; cursor: string | null }> = arky.content.collection.findRecords({
  space_id,
  id: "collection",
  status: "draft",
});
const created: Promise<ContentRecord> = arky.content.record.create({
  space_id,
  collection_id: "collection",
  key: "contact-message",
  fields: [],
} satisfies CreateRecordParams);
void [page, byKey, onePerson, drafts, created];

type Arky = ReturnType<typeof createArky>;

export type RecordDiscoveryContracts = [
  Assert<Equal<GetRecordByKeyParams, { space_id: string; collection_id: string; key: string }>>,
  Assert<Equal<keyof FindCollectionRecordPageParams, "space_id" | "id" | "identity_id" | "status" | "limit" | "cursor">>,
  Assert<Equal<FindCollectionRecordPageParams["status"], CollectionRecordStatus["type"] | undefined>>,
  Assert<Equal<{ space_id: string; id: string; identity_id: string; status: "draft" } extends FindCollectionRecordPageParams ? true : false, false>>,
  Assert<Equal<keyof Arky["content"]["record"], "find" | "get" | "getByKey" | "create" | "import" | "update" | "delete" | "print" | "fileLink">>,
  Assert<Missing<Arky["content"]["record"], "query">>,
];
