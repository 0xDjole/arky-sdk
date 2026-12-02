import { createAdmin, createStorefront, type Collection, type Entry, type StorefrontCollection, type StorefrontEntry, type EpochMilliseconds, type FindCollectionEntriesParams,
  type FindCollectionEntryPageParams, type FindEntriesByIdsParams, type FindEntriesParams, type UpdateEntryParams, type CreateEntryParams, type StorefrontFindCollectionEntriesParams,
  type StorefrontFindEntriesByIdsParams, type StorefrontFindEntriesParams, type StorefrontFindEntryBySlugParams, type StorefrontGetEntryByKeyParams, type StorefrontEntryFileLinkParams,
  type PrintEntryParams, type EntryFileLinkParams, type PrivateFileLink, type PermissionAction, type MediaImageSize, type EntryStatus, type AuditAction, type Actor, type EntryEditableStatus, type EntryCreateStatus } from "../../dist/index.js";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type RequiredField<T, K extends keyof T> = {} extends Pick<T, K> ? false : true;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type Answer<T> = T extends (...args: never[]) => Promise<infer R> ? R : never;

const tenant_id = "7a3f9e21-5c84-4d06-b2e9-0f1d6c8a4b73";
const api = createAdmin({ apiUrl: "https://entry.test" });
const discovery = { collection_id: "collection", query: "heading",
  sort_field: "key", sort_direction: "asc", limit: 1, cursor: null,
  filters: [{ type: "text", key: "heading", values: ["Exact title"] }, { type: "identity", key: "patient", identity_ids: ["user"] }] } satisfies StorefrontFindEntriesParams;
const query: FindEntriesParams = { tenant_id, status: "active", ...discovery };
const page: Promise<{ items: Entry[]; cursor: string | null }> = api.content.entry.find(query);
const adminByIds: Promise<{ items: Entry[]; cursor: string | null }> = api.content.entry.find({ tenant_id, ids: ["entry"] });
const adminByKey: Promise<Entry> = api.content.entry.getByKey({ tenant_id, collection_id: "collection", key: "guide" });
const onePerson: Promise<{ items: Entry[]; cursor: string | null }> = api.content.collection.findEntries({ tenant_id, id: "collection", identity_id: "user", limit: 10 });
const drafts: Promise<{ items: Entry[]; cursor: string | null }> = api.content.collection.findEntries({ tenant_id, id: "collection", status: "draft" });
const storefront = createStorefront({ tenantId: "5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19", salesChannelId: "e5a8c2d7-3b91-4f06-9d4e-1c7b6a0f3e28" }, { apiUrl: "https://entry.test", market: "market-contract", createVisitorIdentity: () => ({ identity_id: "6c1f4e2a-9b37-4d85-a0c6-2e7b9d1f3a58", session_id: "8f2b6d41-3c95-4e07-b1a8-7d4c0e9f2b63" }), createSessionId: () => "1d9e7b35-4a62-4c18-8e0f-5b3a7c2d9e14", createId: () => "5c0e7a92-3b14-4d68-9f2a-1e7c4b9d0a36", createOrderToken: () => `arky_ot_${"F".repeat(42)}A` });
const cursor: Promise<string | null> = storefront.content.entry.find(discovery).then((result) => result.cursor);
const bySlug: Promise<StorefrontEntry> = storefront.content.entry.getBySlug({ collection_id: "collection", slug: "guide" });
const byKey: Promise<StorefrontEntry> = storefront.content.entry.getByKey({ collection_id: "collection", key: "guide" });
const byIds: Promise<{ items: StorefrontEntry[]; cursor: string | null }> = storefront.content.entry.find({ ids: ["entry"] });
void [page, adminByIds, adminByKey, onePerson, drafts, cursor, bySlug, byKey, byIds];

type Admin = ReturnType<typeof createAdmin>;
type Storefront = ReturnType<typeof createStorefront>;

export type EntryDiscoveryContracts = [
  Assert<Equal<FindEntriesParams, FindCollectionEntriesParams | FindEntriesByIdsParams>>,
  Assert<Equal<StorefrontFindEntriesParams, StorefrontFindCollectionEntriesParams | StorefrontFindEntriesByIdsParams>>,
  Assert<RequiredField<FindCollectionEntriesParams, "collection_id">>,
  Assert<RequiredField<StorefrontFindCollectionEntriesParams, "collection_id">>,
  Assert<Missing<FindCollectionEntriesParams, "key" | "slug" | "language">>,
  Assert<Missing<StorefrontFindCollectionEntriesParams, "key" | "slug" | "language" | "status">>,
  Assert<Equal<keyof FindEntriesByIdsParams, "tenant_id" | "ids" | "limit" | "cursor">>,
  Assert<Equal<keyof StorefrontFindEntriesByIdsParams, "ids" | "limit" | "cursor">>,
  Assert<Equal<FindEntriesByIdsParams["cursor"], undefined>>,
  Assert<Equal<StorefrontFindEntriesByIdsParams["cursor"], undefined>>,
  Assert<Equal<StorefrontFindEntryBySlugParams, { collection_id: string; slug: string }>>,
  Assert<Equal<StorefrontGetEntryByKeyParams, { collection_id: string; key: string }>>,
  Assert<Equal<keyof FindCollectionEntryPageParams, "tenant_id" | "id" | "identity_id" | "status" | "limit" | "cursor">>,
  Assert<Equal<FindCollectionEntryPageParams["status"], EntryStatus["type"] | undefined>>,
  Assert<Equal<{ tenant_id: string; id: string; identity_id: string; status: "draft" } extends FindCollectionEntryPageParams ? true : false, false>>,
  Assert<Equal<keyof Admin["content"]["entry"], "find" | "get" | "getByKey" | "create" | "update" | "delete" | "print" | "fileLink">>,
  Assert<Equal<keyof Storefront["content"]["entry"], "find" | "get" | "getByKey" | "getBySlug" | "fileLink">>,
  Assert<Missing<Admin["content"], "privateCollection" | "privateEntry">>,
  Assert<Missing<Storefront, "userEntries">>,
  Assert<Equal<FindCollectionEntriesParams["sort_field"], "key" | "status" | "created_at" | "updated_at" | undefined>>,
  Assert<RequiredField<CreateEntryParams, "id">>,
  Assert<RequiredField<CreateEntryParams, "key">>,
  Assert<RequiredField<CreateEntryParams, "blocks">>,
  Assert<Missing<CreateEntryParams, "slugs" | "type">>,
  Assert<Missing<UpdateEntryParams, "slugs" | "type">>,
  Assert<Equal<UpdateEntryParams["status"], { type: "active" } | { type: "draft" } | { type: "archived" } | { type: "scheduled"; publish_at: EpochMilliseconds } | { type: "final" } | { type: "withdrawn" } | undefined>>,
  Assert<Equal<UpdateEntryParams["status"], EntryEditableStatus | undefined>>,
  Assert<Equal<CreateEntryParams["status"], EntryCreateStatus | undefined>>,
  Assert<Equal<Extract<EntryCreateStatus, { type: "withdrawn" }>, never>>,
  Assert<Equal<Extract<EntryCreateStatus, { type: "final" }>, { type: "final" }>>,
  Assert<Equal<Extract<EntryStatus, { type: "final" }>, { type: "final"; by: Actor; finalized_at: EpochMilliseconds }>>,
  Assert<Equal<Extract<EntryStatus, { type: "withdrawn" }>, { type: "withdrawn"; finalized_by: Actor; finalized_at: EpochMilliseconds; by: Actor; withdrawn_at: EpochMilliseconds }>>,
  Assert<Equal<Extract<Actor, { type: "arky" }>, { type: "arky" }>>,
  Assert<Equal<EntryStatus["type"], "active" | "draft" | "scheduled" | "archived" | "deleting" | "final" | "withdrawn">>,
  Assert<RequiredField<UpdateEntryParams, "expected_updated_at">>,
  Assert<Missing<Collection, "type">>,
  Assert<Equal<Collection["access"], PermissionAction>>,
  Assert<Missing<StorefrontCollection, "type" | "status" | "access">>,
  Assert<Missing<Entry, "type" | "slugs">>,
  Assert<Equal<Entry["key"], string>>,
  Assert<Equal<Entry["access"], PermissionAction>>,
  Assert<Missing<StorefrontEntry, "type" | "status" | "validation_errors" | "access">>,
  Assert<Equal<StorefrontEntry["key"], string>>,
  Assert<Equal<PrintEntryParams, { tenant_id: string; id: string }>>,
  Assert<Equal<Answer<Admin["content"]["entry"]["print"]>, Entry>>,
  Assert<Equal<EntryFileLinkParams, { tenant_id: string; id: string; media_id: string; variant?: MediaImageSize }>>,
  Assert<Equal<StorefrontEntryFileLinkParams, { id: string; media_id: string; variant?: MediaImageSize }>>,
  Assert<Equal<Answer<Admin["content"]["entry"]["fileLink"]>, PrivateFileLink>>,
  Assert<Equal<Answer<Storefront["content"]["entry"]["fileLink"]>, PrivateFileLink>>,
  Assert<Equal<PrivateFileLink, { url: string; expires_at: EpochMilliseconds }>>,
  Assert<Equal<Extract<AuditAction, { action: "entry_printed" }>, { action: "entry_printed"; collection_id: string; entry_id: string; identity_ids: string[] }>>,
  Assert<Equal<Extract<AuditAction, { action: "transcription_started" }>, { action: "transcription_started"; identity_ids: string[] }>>,
  Assert<Equal<Extract<AuditAction, { action: "text_written" }>, { action: "text_written"; identity_ids: string[] }>>,
  Assert<Equal<Extract<AuditAction, { action: "desk_created" | "desk_updated" | "desk_deleted" }>, { action: "desk_created"; desk_id: string } | { action: "desk_updated"; desk_id: string } | { action: "desk_deleted"; desk_id: string }>>,
  Assert<Equal<Extract<AuditAction["action"], `support_${string}`>, never>>,
  Assert<Equal<Extract<AuditAction, { action: "entry_file_read" }>, { action: "entry_file_read"; collection_id: string; entry_id: string; media_id: string; identity_ids: string[] }>>,
  Assert<Equal<Extract<AuditAction, { action: "entry_created" | "entry_updated" | "entry_deleted" }>["identity_ids"], string[]>>,
  Assert<Equal<Extract<AuditAction, { action: "entry_read" }>, { action: "entry_read"; collection_id: string; entry_id: string; identity_ids: string[] }>>,
  Assert<Equal<Extract<AuditAction, { action: "entry_list_read" }>, never>>,
  Assert<Equal<Extract<AuditAction, { owner: unknown }>["action"], "note_created" | "note_updated" | "note_deleted" | "note_list_read">>,
  Assert<Equal<Extract<AuditAction, { action: "user_login_added" | "user_login_removed" }>, { action: "user_login_added"; identity_id: string } | { action: "user_login_removed"; identity_id: string }>>,
  Assert<Equal<Extract<AuditAction, { action: "user_guardian_added" }>, { action: "user_guardian_added"; identity_id: string; guardian_identity_id: string }>>,
  Assert<Equal<Extract<AuditAction, { action: "user_guardian_removed" }>, { action: "user_guardian_removed"; identity_id: string; guardian_identity_id: string }>>,
  Assert<Equal<Extract<AuditAction, { action: "user_link_added" | "user_link_removed" }>, never>>,
];
