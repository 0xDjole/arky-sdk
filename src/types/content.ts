import type { EpochMilliseconds } from "./time";
import type { Block, BlockQuery, BlockSchema } from "./block";
import type { Actor, Coordinates, LocalizedText, SelectOption, SortDirection } from "./common";
import type { PermissionAction } from "./permission";

export type CollectionStatus =
  | { type: "active" }
  | { type: "draft" }
  | { type: "archived" }
  | { type: "deleting" };

export type CollectionEditableStatus = Exclude<CollectionStatus, { type: "deleting" }>;

export type CollectionAudit = { type: "none" } | { type: "reads" } | { type: "writes" } | { type: "reads_and_writes" };

export interface Collection {
  id: string;
  tenant_id: string;
  key: string;
  schema: BlockSchema[];
  blocks: Block[];
  status: CollectionStatus;
  audit: CollectionAudit;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
  access: PermissionAction;
}

export interface StorefrontCollection {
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
  | { type: "final"; by: Actor; finalized_at: EpochMilliseconds }
  | {
      type: "withdrawn";
      finalized_by: Actor;
      finalized_at: EpochMilliseconds;
      by: Actor;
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

export interface StorefrontEntry {
  id: string;
  tenant_id: string;
  collection_id: string;
  key: string;
  blocks: Block[];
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
  | { type: "select_one"; id: string; key: string; label: LocalizedText; options: SelectOption[] }
  | { type: "select_many"; id: string; key: string; label: LocalizedText; options: SelectOption[] }
  | { type: "number"; id: string; key: string; label: LocalizedText; min: number | null; max: number | null }
  | { type: "boolean"; id: string; key: string; label: LocalizedText }
  | { type: "geo_location"; id: string; key: string; label: LocalizedText };

export type CategorySchemaType = CategorySchema["type"];

export type CategoryField =
  | { type: "select_one"; field_id: string; option_key: string }
  | { type: "select_many"; field_id: string; option_keys: string[] }
  | { type: "number"; field_id: string; value: number }
  | { type: "boolean"; field_id: string; value: boolean }
  | { type: "geo_location"; field_id: string; value: Coordinates };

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
  | { type: "network_tenant"; network_id: string }
  | { type: "network_booking_service"; network_id: string }
  | { type: "network_booking_resource"; network_id: string }
  | { type: "network_product"; network_id: string }
  | { type: "network_user"; network_id: string }
  | { type: "network_layout_element"; network_id: string }
  | { type: "tenant_booking_service"; tenant_id: string }
  | { type: "tenant_booking_resource"; tenant_id: string }
  | { type: "tenant_product"; tenant_id: string }
  | { type: "tenant_user"; tenant_id: string }
  | { type: "tenant_layout_element"; tenant_id: string };

export type CategoryTypeName = CategoryType["type"];

export type NetworkCategoryTypeName = Extract<CategoryType, { network_id: string }>["type"];

export type TenantCategoryTypeName = Extract<CategoryType, { tenant_id: string }>["type"];

export interface Category {
  id: string;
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

export type MediaVisibility = "public" | "private";

export interface Media {
  id: string;
  tenant_id: string;
  file_name: string;
  alt: LocalizedText | null;
  generation_id: string;
  visibility: MediaVisibility;
  content: MediaContent;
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

export interface StorefrontGetCollectionParams {
  id: string;
}

export interface StorefrontGetCollectionByKeyParams {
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
}

export interface DeleteCollectionParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface FindCollectionEntriesParams {
  tenant_id: string;
  collection_id: string;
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

export interface StorefrontFindCollectionEntriesParams {
  collection_id: string;
  query?: string;
  filters?: BlockQuery[];
  sort_field?: "key" | "status" | "created_at" | "updated_at";
  sort_direction?: SortDirection;
  created_at_from?: EpochMilliseconds;
  created_at_to?: EpochMilliseconds;
  limit?: number;
  cursor?: string | null;
}

export interface StorefrontFindEntriesByIdsParams {
  ids: string[];
  limit?: number;
  cursor?: never;
}

export type StorefrontFindEntriesParams = StorefrontFindCollectionEntriesParams | StorefrontFindEntriesByIdsParams;

export interface StorefrontFindEntryBySlugParams {
  collection_id: string;
  slug: string;
}

export interface StorefrontGetEntryParams {
  id: string;
}

export interface StorefrontGetEntryByKeyParams {
  collection_id: string;
  key: string;
}

export interface StorefrontEntryFileLinkParams {
  id: string;
  media_id: string;
  variant?: MediaImageSize;
}

export interface StorefrontFindMediaParams {
  ids: string[];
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
  variant?: MediaImageSize;
}

export interface FindCategoriesParams {
  tenant_id: string;
  type?: TenantCategoryTypeName;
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
  type: TenantCategoryTypeName;
  key: string;
}

export type StorefrontGetCategoryParams =
  | { id: string; type?: CategoryTypeName }
  | { slug: string; type: CategoryTypeName };

export interface StorefrontGetCategoryByKeyParams {
  type: CategoryTypeName;
  key: string;
}

export interface FindStorefrontNetworkCategoriesParams {
  type?: NetworkCategoryTypeName;
  parent_id?: string;
  limit?: number;
  cursor?: string | null;
}

export interface StorefrontFindCategoryChildrenParams {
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
  type: TenantCategoryTypeName;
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

export interface FindNetworkCategoriesParams {
  network_id: string;
  type?: NetworkCategoryTypeName;
  status?: CategoryStatus["type"];
  limit?: number;
  cursor?: string | null;
}

export interface GetNetworkCategoryParams {
  network_id: string;
  id: string;
}

export interface GetNetworkCategoryByKeyParams {
  network_id: string;
  type: NetworkCategoryTypeName;
  key: string;
}

export interface FindNetworkCategoryChildrenParams {
  network_id: string;
  id: string;
  limit?: number;
  cursor?: string | null;
}

export interface CreateNetworkCategoryParams {
  network_id: string;
  id: string;
  type: NetworkCategoryTypeName;
  key: string;
  parent_id: string | null;
  slugs: Record<string, string>;
  blocks: Block[];
  schema: CategorySchema[];
}

export interface UpdateNetworkCategoryParams {
  network_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key?: string;
  parent_id?: string | null;
  slugs?: Record<string, string>;
  blocks?: Block[];
  schema?: CategorySchema[];
  status?: CategoryEditableStatus;
}

export interface SetTenantNetworkCategoriesParams {
  tenant_id: string;
  expected_updated_at: EpochMilliseconds;
  categories: CategoryEntry[];
}

export type CreateMediaParams =
  | {
      tenant_id: string;
      id: string;
      file: File;
      visibility: MediaVisibility;
      alt?: LocalizedText | null;
      source_url?: never;
    }
  | {
      tenant_id: string;
      id: string;
      source_url: string;
      visibility: MediaVisibility;
      alt?: LocalizedText | null;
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
  alt: LocalizedText | null;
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
