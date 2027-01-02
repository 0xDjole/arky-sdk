import type { EpochMilliseconds } from "./time";
import type { CollectionField, CollectionFieldDto, CollectionRecordField, CollectionRecordFieldInput } from "./field";
import type { Actor, LocalizedText, OptionalLocalizedText, RetentionPolicy, SelectOption, SortDirection, When } from "./common";
import type { CollectionAction } from "./permission";
import type { ApiErrorResponse } from "./apiError";

export type CollectionStatus =
  | { type: "active" }
  | { type: "draft" }
  | { type: "archived" }
  | { type: "deleting" };

export type CollectionEditableStatus = Exclude<CollectionStatus, { type: "deleting" }>;

export type CollectionAudit = { type: "none" } | { type: "writes" } | { type: "reads_and_writes" };

export interface Collection {
  id: string;
  space_id: string;
  key: string;
  fields: CollectionField[];
  status: CollectionStatus;
  audit: CollectionAudit;
  retention: RetentionPolicy;
  challenge?: ChallengeWidget;
  access: CollectionAction;
  administered: boolean;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type StorefrontCollection = Omit<Collection, "status" | "audit" | "retention" | "access">;

export type ChallengeWidget = { type: "turnstile"; site_key: string };

export interface CollectionCleanupReference {
  table: string;
  id: string;
  path: string;
}

export type CollectionCleanup =
  | { type: "running" }
  | { type: "stopped_at_record"; record_id: string; blocked_by: CollectionCleanupReference[] }
  | { type: "stopped_at_collection"; blocked_by: CollectionCleanupReference[] };

export type AskedField =
  | { type: "question"; field_id: string; label: LocalizedText }
  | { type: "choice"; field_id: string; label: LocalizedText; chosen: SelectOption[] };

export type PublicationFailure =
  | { type: "values_no_longer_fit" }
  | { type: "key_taken" }
  | { type: "link_taken"; field_id: string }
  | { type: "lookup_value_taken"; field_ids: string[] }
  | { type: "link_target_gone"; field_id: string }
  | { type: "live_record_archived" }
  | { type: "live_record_not_active" }
  | { type: "held_by_cart" };

export type CollectionRecordStatus =
  | { type: "active"; unpublish: When }
  | { type: "draft" }
  | { type: "scheduled"; publish_at: EpochMilliseconds; unpublish: When }
  | { type: "scheduled_failed"; publish_at: EpochMilliseconds; unpublish: When; reason: PublicationFailure }
  | { type: "draft_update"; record_id: string }
  | {
      type: "scheduled_update";
      record_id: string;
      publish_at: EpochMilliseconds;
      unpublish: When;
    }
  | {
      type: "scheduled_update_failed";
      record_id: string;
      publish_at: EpochMilliseconds;
      unpublish: When;
      reason: PublicationFailure;
    }
  | { type: "archived" }
  | { type: "deleting" }
  | { type: "final"; finalized_at: EpochMilliseconds; finalized_by: Actor; asked: AskedField[] }
  | {
      type: "withdrawn";
      finalized_at: EpochMilliseconds;
      withdrawn_at: EpochMilliseconds;
      finalized_by: Actor;
      withdrawn_by: Actor;
      asked: AskedField[];
    };

export type CollectionRecordEditableStatus =
  | { type: "active"; unpublish: When }
  | { type: "draft" }
  | { type: "scheduled"; publish_at: EpochMilliseconds; unpublish: When }
  | { type: "draft_update"; record_id: string }
  | {
      type: "scheduled_update";
      record_id: string;
      publish_at: EpochMilliseconds;
      unpublish: When;
    }
  | { type: "archived" }
  | { type: "final" }
  | { type: "withdrawn" };

export type CollectionRecordCreateStatus = Exclude<CollectionRecordEditableStatus, { type: "withdrawn" }>;

export interface CollectionRecord {
  id: string;
  space_id: string;
  collection_id: string;
  key: string;
  fields: CollectionRecordField[];
  status: CollectionRecordStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
  validation_errors?: { field: string; error: string }[];
  access: CollectionAction;
}

export interface PrivateFileLink {
  url: string;
  expires_at: EpochMilliseconds;
}

export type QueryMode = "keyword" | "semantic" | "hybrid";

export type ImageFormat = "jpeg" | "png" | "webp" | "gif";

export type VideoFormat = "mp4" | "webm" | "quicktime";

export type AudioFormat = "mp3" | "wav";

export interface MediaFile {
  size_bytes: number;
  sha256: string;
  url?: string;
}

export interface MediaImage {
  size_bytes: number;
  sha256: string;
  width_px: number;
  height_px: number;
  url?: string;
}

export type MediaImageSize = "original" | "thumbnail" | "small" | "medium" | "large";

export type ImageSize =
  | { type: "thumbnail"; image: MediaImage }
  | { type: "small"; image: MediaImage }
  | { type: "medium"; image: MediaImage }
  | { type: "large"; image: MediaImage };

export type MediaFocalPoint =
  | { type: "center" }
  | { type: "point"; x_permille: number; y_permille: number };

export type MediaType =
  | {
      type: "public_image";
      generation_id: string;
      alt: OptionalLocalizedText;
      focal_point: MediaFocalPoint;
      format: ImageFormat;
      original: MediaImage;
      sizes: ImageSize[];
    }
  | {
      type: "public_video";
      generation_id: string;
      alt: OptionalLocalizedText;
      format: VideoFormat;
      original: MediaFile;
    }
  | {
      type: "public_audio";
      generation_id: string;
      format: AudioFormat;
      original: MediaFile;
    }
  | {
      type: "public_pdf";
      generation_id: string;
      original: MediaFile;
    }
  | {
      type: "private_space_image";
      focal_point: MediaFocalPoint;
      format: ImageFormat;
      original: MediaImage;
      sizes: ImageSize[];
    }
  | { type: "private_space_video"; format: VideoFormat; original: MediaFile }
  | { type: "private_space_audio"; format: AudioFormat; original: MediaFile }
  | { type: "private_space_pdf"; original: MediaFile }
  | { type: "private_space_binary"; mime_type: string; original: MediaFile }
  | {
      type: "private_identity_image";
      identity_id: string;
      focal_point: MediaFocalPoint;
      format: ImageFormat;
      original: MediaImage;
      sizes: ImageSize[];
    }
  | { type: "private_identity_video"; identity_id: string; format: VideoFormat; original: MediaFile }
  | { type: "private_identity_audio"; identity_id: string; format: AudioFormat; original: MediaFile }
  | { type: "private_identity_pdf"; identity_id: string; original: MediaFile }
  | {
      type: "private_identity_binary";
      identity_id: string;
      mime_type: string;
      original: MediaFile;
    };

export type MediaTypeName = MediaType["type"];

export type MediaVisibility = "public" | "private";

export type MediaContentType = "image" | "video" | "audio" | "pdf" | "binary";

export interface Media {
  id: string;
  space_id: string;
  file_name: string;
  type: MediaType;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface GetCollectionParams {
  space_id: string;
  id: string;
}

export interface GetCollectionByKeyParams {
  space_id: string;
  key: string;
}

export type FindCollectionRecordPageParams =
  | { space_id: string; id: string; identity_id: string; identity_key?: string; status?: undefined; limit?: number; cursor?: string | null }
  | { space_id: string; id: string; identity_id?: undefined; identity_key?: undefined; status?: CollectionRecordStatus["type"]; limit?: number; cursor?: string | null };

export interface GetCollectionCleanupParams {
  space_id: string;
  id: string;
}

export interface CreateCollectionParams {
  space_id: string;
  id: string;
  key: string;
  fields: CollectionFieldDto[];
  audit: CollectionAudit;
  retention: RetentionPolicy;
  status: CollectionEditableStatus;
}

export interface UpdateCollectionParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key?: string;
  fields?: CollectionFieldDto[];
  audit?: CollectionAudit;
  retention?: RetentionPolicy;
  status?: CollectionEditableStatus;
}

export interface DeleteCollectionParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export type FindCollectionRecordsParams =
  | { space_id: string; collection_id: string; identity_id: string; identity_key?: string; status?: undefined; limit?: number; cursor?: string | null }
  | { space_id: string; collection_id: string; identity_id?: undefined; identity_key?: undefined; status?: CollectionRecordStatus["type"]; limit?: number; cursor?: string | null };

export interface FindLinkedCollectionRecordsParams {
  space_id: string;
  collection_id: string;
  link_field_id: string;
  target_ids: string[];
}

export interface LinkedCollectionRecords {
  target_id: string;
  records: CollectionRecord[];
}

export interface AggregateCollectionRecordsParams {
  space_id: string;
  collection_id: string;
  index: string;
  group_keys?: string[];
  limit?: number;
  cursor?: string | null;
}

export interface RecordAggregateGroup {
  group_key: string;
  count: number;
  average?: string;
}

export interface GetCollectionRecordParams {
  space_id: string;
  id: string;
}

export interface GetCollectionRecordByKeyParams {
  space_id: string;
  collection_id: string;
  key: string;
}

export interface CreateCollectionRecordParams {
  space_id: string;
  id?: string;
  collection_id: string;
  key: string;
  fields: CollectionRecordFieldInput[];
  status: CollectionRecordCreateStatus;
  language?: string;
  challenge_token?: string;
}

export type StorefrontCreateCollectionRecordParams = Omit<CreateCollectionRecordParams, "status"> & {
  status: Extract<CollectionRecordCreateStatus, { type: "active" | "draft" | "final" }>;
};

export interface ImportCollectionRecordRow {
  id: string;
  key: string;
  fields: CollectionRecordFieldInput[];
  status: CollectionRecordCreateStatus;
}

export interface ImportCollectionRecordsParams {
  space_id: string;
  collection_id: string;
  rows: ImportCollectionRecordRow[];
}

export type ImportCollectionRecordRowOutcome =
  | { type: "created" }
  | { type: "existing" }
  | { type: "failed"; error: ApiErrorResponse };

export interface ImportCollectionRecordRowResult {
  row: number;
  record_id: string;
  outcome: ImportCollectionRecordRowOutcome;
}

export interface ImportCollectionRecordsResult {
  rows_total: number;
  records_created: number;
  rows_existing: number;
  rows_failed: number;
  rows: ImportCollectionRecordRowResult[];
}

export interface UpdateCollectionRecordParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key?: string;
  fields?: CollectionRecordFieldInput[];
  clear_value_ids?: string[];
  status?: CollectionRecordEditableStatus;
}

export type StorefrontUpdateCollectionRecordParams = Omit<UpdateCollectionRecordParams, "status"> & {
  status?: Extract<CollectionRecordEditableStatus, { type: "active" }>;
};

export interface DeleteCollectionRecordParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface PrintCollectionRecordParams {
  space_id: string;
  id: string;
}

export interface CollectionRecordFileLinkParams {
  space_id: string;
  id: string;
  media_id: string;
  variant: MediaImageSize;
}

export type CreateMediaParams =
  | {
      space_id: string;
      id: string;
      file: File;
      type: MediaVisibility;
      alt?: OptionalLocalizedText;
      source_url?: never;
    }
  | {
      space_id: string;
      id: string;
      source_url: string;
      type: MediaVisibility;
      alt?: OptionalLocalizedText;
      file?: never;
    };

export interface GetMediaParams {
  space_id: string;
  id: string;
}

export interface FindMediaByIdsParams {
  space_id: string;
  ids: string[];
}

export interface FindMediaParams {
  space_id: string;
  ids?: string[];
  query?: string;
  type?: MediaContentType;
  sort_field?: "file_name" | "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface MediaFindParams {
  space_id: string;
  index: string;
  query?: string;
  type?: MediaContentType;
  sort_field?: "file_name" | "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface UpdateMediaParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  alt: OptionalLocalizedText;
  focal_point?: MediaFocalPoint;
}

export interface ReplaceMediaContentParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  file: File;
}

export interface DeleteMediaParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}
