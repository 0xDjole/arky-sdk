import type { CollectionRecordField } from "./field";
import type {
  CollectionRecord,
  FindCollectionRecordsParams,
  FindLinkedCollectionRecordsParams,
  Media,
} from "./content";
import type { CollectionRecordFindParams } from "./lookup";

export interface ContentFields {
  readonly locale: string;
  readonly fields: CollectionRecordField[];
  field(key: string): CollectionRecordField | null;
  text(key: string): string | null;
  media(key: string): Media | null;
  object(key: string): ContentFields | null;
  list(key: string): ContentFields[];
}

export interface ResolvedContentFields extends ContentFields {
  readonly media_by_id: Readonly<Record<string, Media>>;
}

export interface LoadedContent extends ResolvedContentFields {
  readonly record: CollectionRecord;
}

export type LoadContentParams =
  | { id: string }
  | { collection_id: string; key: string };

export type LoadSpaceContentParams = LoadContentParams & {
  space_id: string;
  locale?: string;
};

export type LoadContentRecordsParams = FindCollectionRecordsParams | CollectionRecordFindParams;

export type LoadSpaceContentRecordsParams = LoadContentRecordsParams & {
  locale?: string;
};

export type LoadLinkedContentParams = Omit<FindLinkedCollectionRecordsParams, "space_id">;

export type LoadSpaceLinkedContentParams = FindLinkedCollectionRecordsParams & {
  locale?: string;
};

export type LinkedContent = Readonly<Record<string, LoadedContent[]>>;
