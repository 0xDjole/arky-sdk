import type { EpochMilliseconds } from "./time";
import type { Field, FieldQuery, FieldSchema } from "./field";
import type { Coordinates, Key, LocalizedText, SortDirection } from "./common";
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
  schema: FieldSchema[];
  fields: Field[];
  status: CollectionStatus;
  audit: CollectionAudit;
  embedding: CollectionEmbedding;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
  access: PermissionAction;
}

export type ChallengeWidget = { type: "turnstile"; site_key: string };

export interface ClientCollection {
  id: string;
  tenant_id: string;
  key: string;
  schema: FieldSchema[];
  fields: Field[];
  challenge?: ChallengeWidget;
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
  | { type: "stopped_at_record"; record_id: string; blocked_by: CollectionCleanupReference[] }
  | { type: "stopped_at_collection"; blocked_by: CollectionCleanupReference[] };

export type RecordStatus =
  | { type: "active" }
  | { type: "draft" }
  | { type: "scheduled"; publish_at: EpochMilliseconds }
  | { type: "archived" }
  | { type: "deleting" }
  | { type: "final"; finalized_at: EpochMilliseconds }
  | {
      type: "withdrawn";
      finalized_at: EpochMilliseconds;
      withdrawn_at: EpochMilliseconds;
    };

export type RecordEditableStatus =
  | { type: "active" }
  | { type: "draft" }
  | { type: "scheduled"; publish_at: EpochMilliseconds }
  | { type: "archived" }
  | { type: "final" }
  | { type: "withdrawn" };

export type RecordCreateStatus = Exclude<RecordEditableStatus, { type: "withdrawn" }>;

export interface ContentRecord {
  id: string;
  tenant_id: string;
  collection_id: string;
  key: Key;
  fields: Field[];
  status: RecordStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
  validation_errors: { field: string; error: string }[];
  access: PermissionAction;
}

export interface ClientRecord {
  id: string;
  tenant_id: string;
  collection_id: string;
  key: Key;
  fields: Field[];
  status: RecordStatus;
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

export interface CategoryAssignment {
  category_id: string;
  fields: Field[];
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
  | { type: "layout_element" }
  | { type: "conversation" };

export type CategoryTypeName = CategoryType["type"];

export interface Category {
  id: string;
  tenant_id: string;
  type: CategoryType;
  key: string;
  parent_id: string | null;
  slugs: Record<string, string>;
  fields: Field[];
  schema: FieldSchema[];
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
  | { type: "pdf"; original: MediaFile }
  | { type: "binary"; mime_type: string; original: MediaFile };

export type MediaContentType = MediaContent["type"];

export type MediaImageSize = "original" | "thumbnail" | "small" | "medium" | "large";

export type MediaStatus = { type: "active" } | { type: "deleting" };

export type MediaType =
  | { type: "public"; generation_id: string; alt: LocalizedText; content: MediaContent }
  | { type: "private"; identity_id: string | null; content: MediaContent };

export type MediaTypeName = MediaType["type"];

export interface Media {
  id: string;
  tenant_id: string;
  file_name: string;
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

export type FindCollectionRecordPageParams =
  | { tenant_id: string; id: string; identity_id: string; status?: undefined; limit?: number; cursor?: string | null }
  | { tenant_id: string; id: string; identity_id?: undefined; status?: RecordStatus["type"]; limit?: number; cursor?: string | null };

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
  schema: FieldSchema[];
  fields: Field[];
  status?: CollectionEditableStatus;
  audit?: CollectionAudit;
  embedding?: CollectionEmbedding;
}

export interface UpdateCollectionParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key?: string;
  schema?: FieldSchema[];
  fields?: Field[];
  status?: CollectionEditableStatus;
  audit?: CollectionAudit;
  embedding?: CollectionEmbedding;
}

export interface DeleteCollectionParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface FindCollectionRecordsParams {
  tenant_id: string;
  collection_id: string;
  identity_key?: string;
  status?: RecordStatus["type"];
  query?: string;
  filters?: FieldQuery[];
  sort_field?: "key" | "status" | "created_at" | "updated_at";
  sort_direction?: SortDirection;
  created_at_from?: EpochMilliseconds;
  created_at_to?: EpochMilliseconds;
  limit?: number;
  cursor?: string | null;
}

export interface FindRecordsByIdsParams {
  tenant_id: string;
  ids: string[];
  limit?: number;
  cursor?: never;
}

export type FindRecordsParams = FindCollectionRecordsParams | FindRecordsByIdsParams;

export interface ClientFindCollectionRecordsParams {
  tenant_id: string;
  collection_id: string;
  identity_key?: string;
  query?: string;
  filters?: FieldQuery[];
  sort_field?: "key" | "status" | "created_at" | "updated_at";
  sort_direction?: SortDirection;
  created_at_from?: EpochMilliseconds;
  created_at_to?: EpochMilliseconds;
  limit?: number;
  cursor?: string | null;
}

export interface ClientFindRecordsByIdsParams {
  tenant_id: string;
  ids: string[];
  limit?: number;
  cursor?: never;
}

export type ClientFindRecordsParams = ClientFindCollectionRecordsParams | ClientFindRecordsByIdsParams;

export interface ClientGetRecordParams {
  tenant_id: string;
  id: string;
}

export interface ClientGetRecordByKeyParams {
  tenant_id: string;
  collection_id: string;
  key: string;
}

export interface ClientCreateRecordParams {
  tenant_id: string;
  id?: string;
  collection_id: string;
  key?: Key;
  fields: Field[];
  status?: RecordCreateStatus;
  language?: string;
  challenge_token?: string;
}

export interface ClientRecordFileLinkParams {
  tenant_id: string;
  id: string;
  media_id: string;
  variant: MediaImageSize;
}

export interface ClientShareRecordParams {
  tenant_id: string;
  record_id: string;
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

export interface GetRecordParams {
  tenant_id: string;
  id: string;
}

export interface GetRecordByKeyParams {
  tenant_id: string;
  collection_id: string;
  key: string;
}

export interface CreateRecordParams {
  tenant_id: string;
  id: string;
  collection_id: string;
  key?: Key;
  fields: Field[];
  status?: RecordCreateStatus;
}

export interface ImportRecordRow {
  id: string;
  key?: Key;
  fields: Field[];
  status?: RecordCreateStatus;
}

export interface ImportRecordsParams {
  tenant_id: string;
  collection_id: string;
  rows: ImportRecordRow[];
}

export type ImportRecordRowOutcome =
  | { type: "created" }
  | { type: "existing" }
  | { type: "failed"; error: ApiErrorResponse };

export interface ImportRecordRowResult {
  row: number;
  record_id: string;
  outcome: ImportRecordRowOutcome;
}

export interface ImportRecordsResult {
  rows_total: number;
  records_created: number;
  rows_existing: number;
  rows_failed: number;
  rows: ImportRecordRowResult[];
}

export interface UpdateRecordParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key?: Key;
  fields?: Field[];
  status?: RecordEditableStatus;
}

export interface DeleteRecordParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface PrintRecordParams {
  tenant_id: string;
  id: string;
}

export interface RecordFileLinkParams {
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
  | { tenant_id: string; id: string; type?: CategoryTypeName; language?: string }
  | { tenant_id: string; slug: string; type: CategoryTypeName; language?: string };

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
  fields: Field[];
  schema: FieldSchema[];
}

export interface UpdateCategoryParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key?: string;
  parent_id?: string | null;
  slugs?: Record<string, string>;
  fields?: Field[];
  schema?: FieldSchema[];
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
