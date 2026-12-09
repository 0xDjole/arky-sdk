import type { Field } from "./field";
import type { ClientCollection, ClientRecord, Media, ClientFindCollectionRecordsParams } from "./content";

export interface ContentFields {
  readonly locale: string;
  readonly fields: Field[];
  field(key: string): Field | null;
  text(key: string): string | null;
  media(key: string): Media | null;
  object(key: string): ContentFields | null;
  list(key: string): ContentFields[];
}

export interface LoadedContent<T extends ClientCollection | ClientRecord> extends ContentFields {
  readonly record: T;
  readonly media_by_id: Readonly<Record<string, Media>>;
}

export type LoadContentRecordParams =
  | { id: string }
  | { collection_id: string; key: string };

export type LoadContentCollectionParams = { id: string } | { key: string };

export type LoadContentParams =
  | { collection: LoadContentCollectionParams }
  | { record: LoadContentRecordParams };

export type ClientLoadContentParams = LoadContentParams & {
  tenant_id: string;
  locale?: string;
};

export type LoadContentRecordsParams = ClientFindCollectionRecordsParams;

export type ClientLoadContentRecordsParams = ClientFindCollectionRecordsParams & {
  locale?: string;
};

export type LoadedContentFor<P extends LoadContentParams> = P extends { collection: LoadContentCollectionParams }
  ? LoadedContent<ClientCollection>
  : LoadedContent<ClientRecord>;
