import type { Block } from "./block";
import type { ClientCollection, ClientEntry, Media, ClientFindCollectionEntriesParams } from "./content";

export interface ContentBlocks {
  readonly locale: string;
  readonly blocks: Block[];
  block(key: string): Block | null;
  text(key: string): string | null;
  media(key: string): Media | null;
  object(key: string): ContentBlocks | null;
  list(key: string): ContentBlocks[];
}

export interface LoadedContent<T extends ClientCollection | ClientEntry> extends ContentBlocks {
  readonly record: T;
  readonly media_by_id: Readonly<Record<string, Media>>;
}

export type LoadContentEntryParams =
  | { id: string }
  | { collection_id: string; key: string }
  | { collection_id: string; slug: string };

export type LoadContentCollectionParams = { id: string } | { key: string };

export type LoadContentParams =
  | { collection: LoadContentCollectionParams }
  | { entry: LoadContentEntryParams };

export type ClientLoadContentParams = LoadContentParams & {
  tenant_id: string;
  locale?: string;
};

export type LoadContentEntriesParams = ClientFindCollectionEntriesParams;

export type ClientLoadContentEntriesParams = ClientFindCollectionEntriesParams & {
  locale?: string;
};

export type LoadedContentFor<P extends LoadContentParams> = P extends { collection: LoadContentCollectionParams }
  ? LoadedContent<ClientCollection>
  : LoadedContent<ClientEntry>;
