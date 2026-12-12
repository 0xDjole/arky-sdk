import {
  createAdmin,
  createClient,
  type Actor,
  type AuditLogType,
  type ClientCollection,
  type ClientCreateRecordParams,
  type ClientFindCollectionRecordsParams,
  type ClientFindRecordsByIdsParams,
  type ClientFindRecordsParams,
  type ClientGetRecordByKeyParams,
  type ClientRecord,
  type ClientRecordFileLinkParams,
  type Collection,
  type ContentRecord,
  type CreateRecordParams,
  type EpochMilliseconds,
  type FieldSchema,
  type FindCollectionRecordPageParams,
  type FindCollectionRecordsParams,
  type FindRecordsByIdsParams,
  type FindRecordsParams,
  type ImportRecordRow,
  type MediaImageSize,
  type PermissionAction,
  type PrintRecordParams,
  type PrivateFileLink,
  type RecordCreateStatus,
  type RecordEditableStatus,
  type RecordFileLinkParams,
  type RecordStatus,
  type UpdateRecordParams,
} from "arky-sdk";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type RequiredField<T, K extends keyof T> = {} extends Pick<T, K> ? false : true;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type Answer<T> = T extends (...args: never[]) => Promise<infer R> ? R : never;

const tenant_id = "7a3f9e21-5c84-4d06-b2e9-0f1d6c8a4b73";
const api = createAdmin({ apiUrl: "https://record.test" });
const clientDiscovery = {
  tenant_id,
  collection_id: "collection",
  query: "heading",
  sort_field: "key",
  sort_direction: "asc",
  limit: 1,
  cursor: null,
  filters: [{ type: "text", key: "heading", values: ["Exact title"] }, { type: "identity", key: "patient", identity_ids: ["user"] }],
} satisfies ClientFindRecordsParams;
const query: FindRecordsParams = {
  tenant_id,
  status: "active",
  collection_id: "collection",
  query: "heading",
  sort_field: "key",
  sort_direction: "asc",
  limit: 1,
  cursor: null,
  filters: [{ type: "text", key: "heading", values: ["Exact title"] }, { type: "identity", key: "patient", identity_ids: ["user"] }],
};
const page: Promise<{ items: ContentRecord[]; cursor: string | null }> = api.content.record.find(query);
const adminByIds: Promise<{ items: ContentRecord[]; cursor: string | null }> = api.content.record.find({ tenant_id, ids: ["record"] });
const adminByKey: Promise<ContentRecord> = api.content.record.getByKey({ tenant_id, collection_id: "collection", key: "guide" });
const onePerson: Promise<{ items: ContentRecord[]; cursor: string | null }> = api.content.collection.findRecords({ tenant_id, id: "collection", identity_id: "user", limit: 10 });
const drafts: Promise<{ items: ContentRecord[]; cursor: string | null }> = api.content.collection.findRecords({ tenant_id, id: "collection", status: "draft" });
const storefront = createClient({
  apiUrl: "https://record.test",
  createSessionId: () => "1d9e7b35-4a62-4c18-8e0f-5b3a7c2d9e14",
  createId: () => "5c0e7a92-3b14-4d68-9f2a-1e7c4b9d0a36",
  createOrderToken: () => `arky_ot_${"F".repeat(42)}A`,
});
const cursor: Promise<string | null> = storefront.content.record.find(clientDiscovery).then((result) => result.cursor);
const createdClient: Promise<ClientRecord> = storefront.content.record.create({ tenant_id, collection_id: "collection", key: "contact-message", fields: [] } satisfies ClientCreateRecordParams);
const byKey: Promise<ClientRecord> = storefront.content.record.getByKey({ tenant_id, collection_id: "collection", key: "guide" });
const byIds: Promise<{ items: ClientRecord[]; cursor: string | null }> = storefront.content.record.find({ tenant_id, ids: ["record"] });
void [page, adminByIds, adminByKey, onePerson, drafts, cursor, createdClient, byKey, byIds];

type Admin = ReturnType<typeof createAdmin>;
type Client = ReturnType<typeof createClient>;

export type RecordDiscoveryContracts = [
  Assert<Equal<FindRecordsParams, FindCollectionRecordsParams | FindRecordsByIdsParams>>,
  Assert<Equal<ClientFindRecordsParams, ClientFindCollectionRecordsParams | ClientFindRecordsByIdsParams>>,
  Assert<RequiredField<FindCollectionRecordsParams, "collection_id">>,
  Assert<RequiredField<ClientFindCollectionRecordsParams, "collection_id">>,
  Assert<Missing<FindCollectionRecordsParams, "key" | "slug" | "language">>,
  Assert<Missing<ClientFindCollectionRecordsParams, "key" | "slug" | "language" | "status">>,
  Assert<Equal<keyof FindRecordsByIdsParams, "tenant_id" | "ids" | "limit" | "cursor">>,
  Assert<Equal<keyof ClientFindRecordsByIdsParams, "tenant_id" | "ids" | "limit" | "cursor">>,
  Assert<Equal<FindRecordsByIdsParams["cursor"], undefined>>,
  Assert<Equal<ClientFindRecordsByIdsParams["cursor"], undefined>>,
  Assert<Equal<ClientGetRecordByKeyParams, { tenant_id: string; collection_id: string; key: string }>>,
  Assert<Equal<keyof FindCollectionRecordPageParams, "tenant_id" | "id" | "identity_id" | "status" | "limit" | "cursor">>,
  Assert<Equal<FindCollectionRecordPageParams["status"], RecordStatus["type"] | undefined>>,
  Assert<Equal<{ tenant_id: string; id: string; identity_id: string; status: "draft" } extends FindCollectionRecordPageParams ? true : false, false>>,
  Assert<Equal<keyof Admin["content"]["record"], "find" | "get" | "getByKey" | "create" | "import" | "update" | "delete" | "print" | "fileLink">>,
  Assert<Equal<keyof Client["content"]["record"], "find" | "get" | "getByKey" | "create" | "fileLink" | "share">>,
  Assert<Missing<Admin["content"], "privateCollection" | "privateEntry">>,
  Assert<Missing<Client, "userEntries">>,
  Assert<Equal<FindCollectionRecordsParams["sort_field"], "key" | "status" | "created_at" | "updated_at" | undefined>>,
  Assert<RequiredField<CreateRecordParams, "id">>,
  Assert<RequiredField<CreateRecordParams, "fields">>,
  Assert<Equal<CreateRecordParams["key"], string>>,
  Assert<RequiredField<CreateRecordParams, "key">>,
  Assert<Equal<CreateRecordParams["schema"], FieldSchema[]>>,
  Assert<RequiredField<CreateRecordParams, "schema">>,
  Assert<Equal<ImportRecordRow["key"], string>>,
  Assert<RequiredField<ImportRecordRow, "key">>,
  Assert<Equal<ImportRecordRow["schema"], FieldSchema[]>>,
  Assert<Equal<UpdateRecordParams["key"], string | undefined>>,
  Assert<Equal<UpdateRecordParams["schema"], FieldSchema[] | undefined>>,
  Assert<Equal<ClientCreateRecordParams["key"], string>>,
  Assert<RequiredField<ClientCreateRecordParams, "key">>,
  Assert<Missing<ClientCreateRecordParams, "schema">>,
  Assert<Missing<CreateRecordParams, "slugs" | "type">>,
  Assert<Missing<UpdateRecordParams, "slugs" | "type">>,
  Assert<Equal<UpdateRecordParams["status"], { type: "active" } | { type: "draft" } | { type: "archived" } | { type: "scheduled"; publish_at: EpochMilliseconds } | { type: "final" } | { type: "withdrawn" } | undefined>>,
  Assert<Equal<UpdateRecordParams["status"], RecordEditableStatus | undefined>>,
  Assert<Equal<CreateRecordParams["status"], RecordCreateStatus | undefined>>,
  Assert<Equal<Extract<RecordCreateStatus, { type: "withdrawn" }>, never>>,
  Assert<Equal<Extract<RecordCreateStatus, { type: "final" }>, { type: "final" }>>,
  Assert<Equal<Extract<RecordStatus, { type: "final" }>, { type: "final"; finalized_at: EpochMilliseconds }>>,
  Assert<Equal<Extract<RecordStatus, { type: "withdrawn" }>, { type: "withdrawn"; finalized_at: EpochMilliseconds; withdrawn_at: EpochMilliseconds }>>,
  Assert<Equal<Extract<Actor, { type: "arky" }>, { type: "arky" }>>,
  Assert<Equal<RecordStatus["type"], "active" | "draft" | "scheduled" | "archived" | "deleting" | "final" | "withdrawn">>,
  Assert<RequiredField<UpdateRecordParams, "expected_updated_at">>,
  Assert<Missing<Collection, "type">>,
  Assert<Equal<Collection["access"], PermissionAction>>,
  Assert<Missing<ClientCollection, "type" | "status" | "access">>,
  Assert<Missing<ContentRecord, "type" | "slugs">>,
  Assert<Equal<ContentRecord["key"], string>>,
  Assert<Equal<ContentRecord["schema"], FieldSchema[]>>,
  Assert<Equal<ContentRecord["access"], PermissionAction>>,
  Assert<Missing<ClientRecord, "type" | "validation_errors" | "access">>,
  Assert<Equal<ClientRecord["key"], string>>,
  Assert<Equal<ClientRecord["schema"], FieldSchema[]>>,
  Assert<Equal<PrintRecordParams, { tenant_id: string; id: string }>>,
  Assert<Equal<Answer<Admin["content"]["record"]["print"]>, ContentRecord>>,
  Assert<Equal<RecordFileLinkParams, { tenant_id: string; id: string; media_id: string; variant: MediaImageSize }>>,
  Assert<Equal<ClientRecordFileLinkParams, { tenant_id: string; id: string; media_id: string; variant: MediaImageSize }>>,
  Assert<Equal<Answer<Admin["content"]["record"]["fileLink"]>, PrivateFileLink>>,
  Assert<Equal<Answer<Client["content"]["record"]["fileLink"]>, PrivateFileLink>>,
  Assert<Equal<PrivateFileLink, { url: string; expires_at: EpochMilliseconds }>>,
  Assert<Equal<Extract<AuditLogType, { type: "record_printed" }>, { type: "record_printed"; collection_id: string; record_id: string; identity_ids: string[] }>>,
  Assert<Equal<Extract<AuditLogType, { type: "transcription_started" }>, { type: "transcription_started"; identity_ids: string[] }>>,
  Assert<Equal<Extract<AuditLogType, { type: "text_written" }>, { type: "text_written"; identity_ids: string[] }>>,
  Assert<Equal<Extract<AuditLogType, { type: "inbox_created" | "inbox_updated" | "inbox_deleted" }>, { type: "inbox_created"; inbox_id: string } | { type: "inbox_updated"; inbox_id: string } | { type: "inbox_deleted"; inbox_id: string }>>,
  Assert<Equal<Extract<AuditLogType["type"], `support_${string}`>, never>>,
  Assert<Equal<Extract<AuditLogType, { type: "record_file_read" }>, { type: "record_file_read"; collection_id: string; record_id: string; media_id: string; identity_ids: string[] }>>,
  Assert<Equal<Extract<AuditLogType, { type: "conversation_message_file_read" }>, { type: "conversation_message_file_read"; conversation_id: string; conversation_message_id: string; identity_id: string; media_id: string }>>,
  Assert<Equal<Extract<AuditLogType, { type: "record_created" | "record_updated" | "record_deleted" }>["identity_ids"], string[]>>,
  Assert<Equal<Extract<AuditLogType, { type: "record_read" }>, { type: "record_read"; collection_id: string; record_id: string; identity_ids: string[] }>>,
  Assert<Equal<Extract<AuditLogType, { type: "identity_channel_added" | "identity_channel_removed" }>, { type: "identity_channel_added"; identity_id: string } | { type: "identity_channel_removed"; identity_id: string }>>,
];
