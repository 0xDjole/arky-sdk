import type { RequestOptions } from "../types/httpClient";
import type { CollectionRecordField } from "../types/field";
import type { PaginatedResponse } from "../types/common";
import type {
  CollectionRecord,
  FindCollectionRecordPageParams,
  GetCollectionRecordByKeyParams,
  LinkedCollectionRecords,
  Media,
} from "../types/content";
import type {
  ContentFields,
  LinkedContent,
  LoadContentParams,
  LoadLinkedContentParams,
  LoadedContent,
  ResolvedContentFields,
} from "../types/contentView";
import type { StorefrontCollectionRecordFindParams } from "../types/lookup";
import { ArkyError } from "../types/apiError";
import { collectFieldReferences, selectLocalizedText } from "../utils/fields";

type CollectionPage = Omit<FindCollectionRecordPageParams, "space_id" | "id"> & { collection_id: string };
type IndexPage = StorefrontCollectionRecordFindParams;

export interface ContentReads {
  getRecord(params: { id: string }, options?: RequestOptions): Promise<CollectionRecord>;
  getRecordByKey(params: Omit<GetCollectionRecordByKeyParams, "space_id">, options?: RequestOptions): Promise<CollectionRecord>;
  findCollectionRecords(params: CollectionPage, options?: RequestOptions): Promise<PaginatedResponse<CollectionRecord>>;
  queryRecords(params: IndexPage, options?: RequestOptions): Promise<PaginatedResponse<CollectionRecord>>;
  findLinkedRecords(params: LoadLinkedContentParams, options?: RequestOptions): Promise<LinkedCollectionRecords[]>;
  getMedia(params: { id: string }, options?: RequestOptions): Promise<Media>;
  getMediaByIds?(params: { ids: string[] }, options?: RequestOptions): Promise<Media[]>;
}

function fieldOfType<T extends CollectionRecordField["type"]["type"]>(
  field: CollectionRecordField | null,
  key: string,
  types: readonly T[],
): (Omit<CollectionRecordField, "type"> & { type: Extract<CollectionRecordField["type"], { type: T }> }) | null {
  if (!field) return null;
  if (!(types as readonly string[]).includes(field.type.type)) {
    throw new TypeError(`The content field '${key}' is ${field.type.type}, not ${types.join(" or ")}`);
  }
  return field as Omit<CollectionRecordField, "type"> & { type: Extract<CollectionRecordField["type"], { type: T }> };
}

function contentFields(fields: CollectionRecordField[], locale: string, mediaById: Readonly<Record<string, Media>>): ContentFields {
  const find = (key: string): CollectionRecordField | null => fields.find((field) => field.key === key) ?? null;
  return {
    locale,
    fields,
    field: find,
    text(key) {
      const field = fieldOfType(find(key), key, ["text", "markdown", "localized_text", "localized_markdown"] as const);
      if (!field) return null;
      if (field.type.type === "text" || field.type.type === "markdown") return field.type.value;
      return selectLocalizedText(field.type.value, locale);
    },
    media(key) {
      const field = fieldOfType(find(key), key, ["media"] as const);
      if (!field) return null;
      return mediaById[field.type.media_id] ?? null;
    },
    object(key) {
      const field = fieldOfType(find(key), key, ["object"] as const);
      return field ? contentFields(field.type.fields, locale, mediaById) : null;
    },
    list(key) {
      const field = fieldOfType(find(key), key, ["array"] as const);
      if (!field) return [];
      return field.type.items.map((item) =>
        contentFields(item.type.type === "object" ? item.type.fields : [item], locale, mediaById),
      );
    },
  };
}

const MEDIA_BY_IDS_CHUNK_SIZE = 100;

async function readMedia(
  reads: Pick<ContentReads, "getMedia" | "getMediaByIds">,
  records: readonly { fields: readonly CollectionRecordField[] }[],
  options?: RequestOptions,
): Promise<Record<string, Media>> {
  const ids = [...new Set(records.flatMap((record) => collectFieldReferences(record.fields).media_ids))];
  const media: Record<string, Media> = {};
  if (ids.length === 0) return media;
  if (reads.getMediaByIds) {
    const chunks: string[][] = [];
    for (let index = 0; index < ids.length; index += MEDIA_BY_IDS_CHUNK_SIZE) {
      chunks.push(ids.slice(index, index + MEDIA_BY_IDS_CHUNK_SIZE));
    }
    const pages = await Promise.all(chunks.map((chunk) => reads.getMediaByIds!({ ids: chunk }, options)));
    for (const items of pages) {
      for (const item of items) media[item.id] = item;
    }
    return media;
  }
  const loadedMedia = await Promise.all(ids.map((id) => reads.getMedia({ id }, options)));
  for (const item of loadedMedia) media[item.id] = item;
  return media;
}

function loaded(record: CollectionRecord, locale: string, mediaById: Readonly<Record<string, Media>>): LoadedContent {
  return { ...contentFields(record.fields, locale, mediaById), record, media_by_id: mediaById };
}

async function readRecord(reads: ContentReads, params: LoadContentParams, options?: RequestOptions): Promise<CollectionRecord> {
  if ("id" in params) return reads.getRecord({ id: params.id }, options);
  return reads.getRecordByKey({ collection_id: params.collection_id, key: params.key }, options);
}

export async function resolveFields(
  reads: Pick<ContentReads, "getMedia" | "getMediaByIds">,
  fields: CollectionRecordField[],
  locale: string,
  options?: RequestOptions,
): Promise<ResolvedContentFields> {
  const mediaById = await readMedia(reads, [{ fields }], options);
  return { ...contentFields(fields, locale, mediaById), media_by_id: mediaById };
}

export async function loadContent(
  reads: ContentReads,
  params: LoadContentParams,
  locale: string,
  options?: RequestOptions,
): Promise<LoadedContent> {
  const record = await readRecord(reads, params, options);
  return loaded(record, locale, await readMedia(reads, [record], options));
}

export async function loadLinkedRecords(
  reads: ContentReads,
  params: LoadLinkedContentParams,
  locale: string,
  options?: RequestOptions,
): Promise<LinkedContent> {
  const linked = await reads.findLinkedRecords(params, options);
  const mediaById = await readMedia(reads, linked.flatMap((target) => target.records), options);
  return Object.fromEntries(
    linked.map((target) => [target.target_id, target.records.map((record) => loaded(record, locale, mediaById))]),
  );
}

export async function loadRecords(
  reads: ContentReads,
  params: CollectionPage | IndexPage,
  locale: string,
  options?: RequestOptions,
): Promise<PaginatedResponse<LoadedContent>> {
  const named = "index" in params;
  const page = named ? await reads.queryRecords(params, options) : await reads.findCollectionRecords(params, options);
  const cursor = params.cursor;
  if (!page || !Array.isArray(page.items)) {
    throw new ArkyError("answer_mismatch", "The records read did not answer a page");
  }
  if (cursor && page.cursor === cursor) {
    throw new ArkyError("answer_mismatch", "The records page cursor did not advance");
  }
  const mediaById = await readMedia(reads, page.items, options);
  return {
    items: page.items.map((record) => loaded(record, locale, mediaById)),
    cursor: page.cursor,
  };
}
