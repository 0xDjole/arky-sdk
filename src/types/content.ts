import type { CalendarDate, EpochMilliseconds } from "./time";
import type { Block, BlockQuery, BlockSchema } from "./block";
import type { Actor, Coordinates, LocalizedText, SelectOption, SortDirection } from "./common";
import type { PermissionAction } from "./permission";
import type { ApiErrorResponse } from "./apiError";

export type CollectionStatus =
  | { type: "active" }
  | { type: "draft" }
  | { type: "archived" }
  | { type: "deleting" };

export type CollectionEditableStatus = Exclude<CollectionStatus, { type: "deleting" }>;

export type CollectionAudit = { type: "none" } | { type: "reads" } | { type: "writes" } | { type: "reads_and_writes" };

export type CollectionEmbedding =
  | { type: "none" }
  | { type: "enabled"; provider_id: string; field_keys: string[] };

export interface Collection {
  id: string;
  tenant_id: string;
  key: string;
  schema: BlockSchema[];
  blocks: Block[];
  status: CollectionStatus;
  audit: CollectionAudit;
  embedding: CollectionEmbedding;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
  access: PermissionAction;
}

export interface ClientCollection {
  id: string;
  tenant_id: string;
  key: string;
  schema: BlockSchema[];
  blocks: Block[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface CollectionCleanupReference {
  table: string;
  id: string;
  path: string;
}

export type CollectionCleanup =
  | { type: "running" }
  | { type: "stopped_at_entry"; entry_id: string; blocked_by: CollectionCleanupReference[] }
  | { type: "stopped_at_collection"; blocked_by: CollectionCleanupReference[] };

export type EntryStatus =
  | { type: "active" }
  | { type: "draft" }
  | { type: "scheduled"; publish_at: EpochMilliseconds }
  | { type: "archived" }
  | { type: "deleting" }
  | { type: "final"; actor: Actor; finalized_at: EpochMilliseconds }
  | {
      type: "withdrawn";
      finalized_actor: Actor;
      finalized_at: EpochMilliseconds;
      withdrawn_actor: Actor;
      withdrawn_at: EpochMilliseconds;
    };

export type EntryEditableStatus =
  | { type: "active" }
  | { type: "draft" }
  | { type: "scheduled"; publish_at: EpochMilliseconds }
  | { type: "archived" }
  | { type: "final" }
  | { type: "withdrawn" };

export type EntryCreateStatus = Exclude<EntryEditableStatus, { type: "withdrawn" }>;

export interface Entry {
  id: string;
  tenant_id: string;
  collection_id: string;
  key: string;
  blocks: Block[];
  status: EntryStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
  validation_errors: { field: string; error: string }[];
  access: PermissionAction;
}

export interface ClientEntry {
  id: string;
  tenant_id: string;
  collection_id: string;
  key: string;
  blocks: Block[];
  status: EntryStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface PrivateFileLink {
  url: string;
  expires_at: EpochMilliseconds;
}

export type CategoryStatus =
  | { type: "active" }
  | { type: "draft" }
  | { type: "archived" }
  | { type: "deleting" };

export type CategoryEditableStatus = Exclude<CategoryStatus, { type: "deleting" }>;

export type CategorySchema =
  | { type: "text"; id: string; key: string; label: LocalizedText; min_length: number | null; max_length: number | null; pattern: string | null }
  | { type: "markdown"; id: string; key: string; label: LocalizedText; max_length: number | null }
  | { type: "select_one"; id: string; key: string; label: LocalizedText; options: SelectOption[] }
  | { type: "select_many"; id: string; key: string; label: LocalizedText; options: SelectOption[] }
  | { type: "number"; id: string; key: string; label: LocalizedText; min: number | null; max: number | null }
  | { type: "boolean"; id: string; key: string; label: LocalizedText }
  | { type: "date"; id: string; key: string; label: LocalizedText }
  | { type: "geo_location"; id: string; key: string; label: LocalizedText }
  | { type: "media"; id: string; key: string; label: LocalizedText; max_files: number };

export type CategorySchemaType = CategorySchema["type"];

export type CategoryField =
  | { type: "text"; field_id: string; value: string }
  | { type: "markdown"; field_id: string; value: string }
  | { type: "select_one"; field_id: string; option_key: string }
  | { type: "select_many"; field_id: string; option_keys: string[] }
  | { type: "number"; field_id: string; value: number }
  | { type: "boolean"; field_id: string; value: boolean }
  | { type: "date"; field_id: string; value: CalendarDate }
  | { type: "geo_location"; field_id: string; value: Coordinates }
  | { type: "media"; field_id: string; media_ids: string[] };

export interface CategoryEntry {
  category_id: string;
  fields: CategoryField[];
}

export type CategoryNumberOperation =
  | "less_than"
  | "less_than_or_equal"
  | "equals"
  | "greater_than_or_equal"
  | "greater_than";

export type CategoryFieldQuery =
  | { type: "select"; key: string; option_keys: string[] }
  | { type: "number"; key: string; operation: CategoryNumberOperation; value: number }
  | { type: "boolean"; key: string; value: boolean }
  | { type: "geo_location"; key: string; center: Coordinates; radius_meters: number };

export interface CategoryQuery {
  category_id: string;
  query: CategoryFieldQuery[];
}

export type CategoryType =
  | { type: "standard_tenant" }
  | { type: "booking_service" }
  | { type: "booking_resource" }
  | { type: "product" }
  | { type: "identity" }
  | { type: "layout_element" };

export type CategoryTypeName = CategoryType["type"];

export interface Category {
  id: string;
  tenant_id: string;
  type: CategoryType;
  key: string;
  parent_id: string | null;
  slugs: Record<string, string>;
  blocks: Block[];
  schema: CategorySchema[];
  status: CategoryStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type ImageFormat = "jpeg" | "png" | "webp" | "gif";

export type VideoFormat = "mp4" | "webm" | "quicktime";

export type AudioFormat = "mp3" | "wav";

export interface MediaFile {
  size_bytes: number;
  sha256: string;
  url: string | null;
}

export interface MediaImage {
  size_bytes: number;
  sha256: string;
  width_px: number;
  height_px: number;
  url: string | null;
}

export type MediaContent =
  | {
      type: "image";
      format: ImageFormat;
      original: MediaImage;
      thumbnail: MediaImage;
      small: MediaImage;
      medium: MediaImage;
      large: MediaImage;
    }
  | { type: "video"; format: VideoFormat; original: MediaFile }
  | { type: "audio"; format: AudioFormat; original: MediaFile }
  | { type: "pdf"; original: MediaFile };

export type MediaContentType = MediaContent["type"];

export type MediaImageSize = "original" | "thumbnail" | "small" | "medium" | "large";

export type MediaStatus = { type: "active" } | { type: "deleting" };

export interface PrivateMediaFile {
  size_bytes: number;
  sha256: string;
}

export interface PrivateMediaImage {
  size_bytes: number;
  sha256: string;
  width_px: number;
  height_px: number;
}

export type PrivateMediaContent =
  | {
      type: "image";
      format: ImageFormat;
      original: PrivateMediaImage;
      thumbnail: PrivateMediaImage;
      small: PrivateMediaImage;
      medium: PrivateMediaImage;
      large: PrivateMediaImage;
    }
  | { type: "video"; format: VideoFormat; original: PrivateMediaFile }
  | { type: "audio"; format: AudioFormat; original: PrivateMediaFile }
  | { type: "pdf"; original: PrivateMediaFile }
  | { type: "binary"; mime_type: string; original: PrivateMediaFile };

export type MediaType =
  | { type: "public"; generation_id: string; alt: LocalizedText; content: MediaContent }
  | { type: "private"; content: PrivateMediaContent };

export type MediaTypeName = MediaType["type"];

export interface Media {
  id: string;
  tenant_id: string;
  file_name: string;
  actor: Actor;
  type: MediaType;
  status: MediaStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface FindCollectionsParams {
  tenant_id: string;
  ids?: string[];
  key?: string;
  query?: string;
  status?: CollectionStatus["type"];
  sort_field?: "key" | "status" | "created_at" | "updated_at";
  sort_direction?: SortDirection;
  created_at_from?: EpochMilliseconds;
  created_at_to?: EpochMilliseconds;
  limit?: number;
  cursor?: string | null;
}

export interface GetCollectionParams {
  tenant_id: string;
  id: string;
}

export interface GetCollectionByKeyParams {
  tenant_id: string;
  key: string;
}

export type FindCollectionEntryPageParams =
  | { tenant_id: string; id: string; identity_id: string; status?: undefined; limit?: number; cursor?: string | null }
  | { tenant_id: string; id: string; identity_id?: undefined; status?: EntryStatus["type"]; limit?: number; cursor?: string | null };

export interface GetCollectionCleanupParams {
  tenant_id: string;
  id: string;
}

export interface ClientGetCollectionParams {
  tenant_id: string;
  id: string;
}

export interface ClientGetCollectionByKeyParams {
  tenant_id: string;
  key: string;
}

export interface CreateCollectionParams {
  tenant_id: string;
  id: string;
  key: string;
  schema: BlockSchema[];
  blocks: Block[];
  status?: CollectionEditableStatus;
  audit?: CollectionAudit;
  embedding?: CollectionEmbedding;
}

export interface UpdateCollectionParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key?: string;
  schema?: BlockSchema[];
  blocks?: Block[];
  status?: CollectionEditableStatus;
  audit?: CollectionAudit;
  embedding?: CollectionEmbedding;
}

export interface DeleteCollectionParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface FindCollectionEntriesParams {
  tenant_id: string;
  collection_id: string;
  identity_key?: string;
  status?: EntryStatus["type"];
  query?: string;
  filters?: BlockQuery[];
  sort_field?: "key" | "status" | "created_at" | "updated_at";
  sort_direction?: SortDirection;
  created_at_from?: EpochMilliseconds;
  created_at_to?: EpochMilliseconds;
  limit?: number;
  cursor?: string | null;
}

export interface FindEntriesByIdsParams {
  tenant_id: string;
  ids: string[];
  limit?: number;
  cursor?: never;
}

export type FindEntriesParams = FindCollectionEntriesParams | FindEntriesByIdsParams;

export interface ClientFindCollectionEntriesParams {
  tenant_id: string;
  collection_id: string;
  identity_key?: string;
  query?: string;
  filters?: BlockQuery[];
  sort_field?: "key" | "status" | "created_at" | "updated_at";
  sort_direction?: SortDirection;
  created_at_from?: EpochMilliseconds;
  created_at_to?: EpochMilliseconds;
  limit?: number;
  cursor?: string | null;
}

export interface ClientFindEntriesByIdsParams {
  tenant_id: string;
  ids: string[];
  limit?: number;
  cursor?: never;
}

export type ClientFindEntriesParams = ClientFindCollectionEntriesParams | ClientFindEntriesByIdsParams;

export interface ClientFindEntryBySlugParams {
  tenant_id: string;
  collection_id: string;
  slug: string;
}

export interface ClientGetEntryParams {
  tenant_id: string;
  id: string;
}

export interface ClientGetEntryByKeyParams {
  tenant_id: string;
  collection_id: string;
  key: string;
}

export interface ClientEntryFileLinkParams {
  tenant_id: string;
  id: string;
  media_id: string;
  variant: MediaImageSize;
}

export interface ClientShareEntryParams {
  tenant_id: string;
  entry_id: string;
  target_tenant_id: string;
  target_doctor_id: string;
}

export interface ClientFindMediaParams {
  tenant_id: string;
  ids: string[];
}

export interface ClientCreateMediaParams {
  tenant_id: string;
  id: string;
  file: File;
}

export interface GetEntryParams {
  tenant_id: string;
  id: string;
}

export interface GetEntryByKeyParams {
  tenant_id: string;
  collection_id: string;
  key: string;
}

export interface CreateEntryParams {
  tenant_id: string;
  id: string;
  collection_id: string;
  key: string;
  blocks: Block[];
  status?: EntryCreateStatus;
}

export interface ImportEntryRow {
  id: string;
  key: string;
  blocks: Block[];
  status?: EntryCreateStatus;
}

export interface ImportEntriesParams {
  tenant_id: string;
  collection_id: string;
  rows: ImportEntryRow[];
}

export type ImportEntryRowOutcome =
  | { type: "created" }
  | { type: "existing" }
  | { type: "failed"; error: ApiErrorResponse };

export interface ImportEntryRowResult {
  row: number;
  entry_id: string;
  outcome: ImportEntryRowOutcome;
}

export interface ImportEntriesResult {
  rows_total: number;
  entries_created: number;
  rows_existing: number;
  rows_failed: number;
  rows: ImportEntryRowResult[];
}

export interface UpdateEntryParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key?: string;
  blocks?: Block[];
  status?: EntryEditableStatus;
}

export interface DeleteEntryParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface PrintEntryParams {
  tenant_id: string;
  id: string;
}

export interface EntryFileLinkParams {
  tenant_id: string;
  id: string;
  media_id: string;
  variant: MediaImageSize;
}

export interface FindCategoriesParams {
  tenant_id: string;
  type?: CategoryTypeName;
  ids?: string[];
  parent_id?: string;
  key?: string;
  query?: string;
  status?: CategoryStatus["type"];
  sort_field?: "key" | "status" | "created_at" | "updated_at";
  sort_direction?: SortDirection;
  created_at_from?: EpochMilliseconds;
  created_at_to?: EpochMilliseconds;
  limit?: number;
  cursor?: string | null;
}

export interface GetCategoryParams {
  tenant_id: string;
  id: string;
}

export interface GetCategoryByKeyParams {
  tenant_id: string;
  type: CategoryTypeName;
  key: string;
}

export type ClientGetCategoryParams =
  | { tenant_id: string; id: string; type?: CategoryTypeName }
  | { tenant_id: string; slug: string; type: CategoryTypeName };

export interface ClientGetCategoryByKeyParams {
  tenant_id: string;
  type: CategoryTypeName;
  key: string;
}

export interface FindClientNetworkCategoriesParams {
  network_tenant_id: string;
  type?: CategoryTypeName;
  parent_id?: string;
  limit?: number;
  cursor?: string | null;
}

export interface ClientFindCategoryChildrenParams {
  tenant_id: string;
  id: string;
  limit?: number;
  cursor?: string | null;
}

export interface FindCategoryChildrenParams {
  tenant_id: string;
  id: string;
  limit?: number;
  cursor?: string | null;
}

export interface CreateCategoryParams {
  tenant_id: string;
  id: string;
  type: CategoryTypeName;
  key: string;
  parent_id: string | null;
  slugs: Record<string, string>;
  blocks: Block[];
  schema: CategorySchema[];
}

export interface UpdateCategoryParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key?: string;
  parent_id?: string | null;
  slugs?: Record<string, string>;
  blocks?: Block[];
  schema?: CategorySchema[];
  status?: CategoryEditableStatus;
}

export interface DeleteCategoryParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export type CreateMediaParams =
  | {
      tenant_id: string;
      id: string;
      file: File;
      type: MediaTypeName;
      alt?: LocalizedText;
      source_url?: never;
    }
  | {
      tenant_id: string;
      id: string;
      source_url: string;
      type: MediaTypeName;
      alt?: LocalizedText;
      file?: never;
    };

export interface GetMediaParams {
  tenant_id: string;
  id: string;
}

export interface FindMediaParams {
  tenant_id: string;
  ids?: string[];
  query?: string;
  type?: MediaContentType;
  sort_field?: "file_name" | "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface UpdateMediaParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  alt: LocalizedText;
}

export interface ReplaceMediaContentParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  file: File;
}

export interface DeleteMediaParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

