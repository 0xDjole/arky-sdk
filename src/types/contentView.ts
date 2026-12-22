import type { CollectionRecordField } from "./field";
import type { Collection, ContentRecord, FindCollectionRecordsParams, Media } from "./content";
import type { RecordFindParams } from "./lookup";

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

export interface LoadedContent<T extends Collection | ContentRecord> extends ResolvedContentFields {
  readonly record: T;
}

export type LoadContentRecordParams =
  | { id: string }
  | { collection_id: string; key: string };

export type LoadContentCollectionParams = { id: string } | { key: string };

export type LoadContentParams =
  | { collection: LoadContentCollectionParams }
  | { record: LoadContentRecordParams };

export type LoadSpaceContentParams = LoadContentParams & {
  space_id: string;
  locale?: string;
};

export type LoadContentRecordsParams = FindCollectionRecordsParams | RecordFindParams;

export type LoadSpaceContentRecordsParams = LoadContentRecordsParams & {
  locale?: string;
};

export type LoadedContentFor<P extends LoadContentParams> = P extends { collection: LoadContentCollectionParams }
  ? LoadedContent<Collection>
  : LoadedContent<ContentRecord>;
