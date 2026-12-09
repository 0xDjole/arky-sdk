import type { RequestOptions } from "../types/httpClient";
import type { Field } from "../types/field";
import type { PaginatedResponse } from "../types/common";
import type {
  ClientCollection,
  ClientRecord,
  Media,
  ClientFindRecordsParams,
  ClientGetRecordByKeyParams,
} from "../types/content";
import type {
  ContentFields,
  LoadContentCollectionParams,
  LoadContentRecordsParams,
  LoadContentRecordParams,
  LoadContentParams,
  LoadedContent,
} from "../types/contentView";
import { ArkyError } from "../types/apiError";
import { collectFieldReferences, selectLocalizedText } from "../utils/fields";

export interface ContentReads {
  getCollection(params: LoadContentCollectionParams, options?: RequestOptions): Promise<ClientCollection>;
  getRecord(params: { id: string }, options?: RequestOptions): Promise<ClientRecord>;
  getRecordByKey(params: Omit<ClientGetRecordByKeyParams, "tenant_id">, options?: RequestOptions): Promise<ClientRecord>;
  findRecords(
    params: ClientFindRecordsParams extends infer E ? (E extends unknown ? Omit<E, "tenant_id"> : never) : never,
    options?: RequestOptions,
  ): Promise<PaginatedResponse<ClientRecord>>;
  findMedia(params: { ids: string[] }, options?: RequestOptions): Promise<Media[]>;
}

function fieldOfType<T extends Field["type"]["type"]>(
  field: Field | null,
  key: string,
  types: readonly T[],
): (Omit<Field, "type"> & { type: Extract<Field["type"], { type: T }> }) | null {
  if (!field) return null;
  if (!(types as readonly string[]).includes(field.type.type)) {
    throw new TypeError(`The content field '${key}' is ${field.type.type}, not ${types.join(" or ")}`);
  }
  return field as Omit<Field, "type"> & { type: Extract<Field["type"], { type: T }> };
}

function contentFields(fields: Field[], locale: string, mediaById: Readonly<Record<string, Media>>): ContentFields {
  const find = (key: string): Field | null => fields.find((field) => field.key === key) ?? null;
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

async function readMedia(
  reads: ContentReads,
  records: readonly { fields: readonly Field[] }[],
  options?: RequestOptions,
): Promise<Record<string, Media>> {
  const ids = [...new Set(records.flatMap((record) => collectFieldReferences(record.fields).media_ids))];
  const media: Record<string, Media> = {};
  for (const item of await reads.findMedia({ ids }, options)) media[item.id] = item;
  return media;
}

function loaded<T extends ClientCollection | ClientRecord>(
  record: T,
  locale: string,
  mediaById: Readonly<Record<string, Media>>,
): LoadedContent<T> {
  return { ...contentFields(record.fields, locale, mediaById), record, media_by_id: mediaById };
}

async function readRecord(reads: ContentReads, params: LoadContentRecordParams, options?: RequestOptions): Promise<ClientRecord> {
  if ("id" in params) return reads.getRecord({ id: params.id }, options);
  return reads.getRecordByKey({ collection_id: params.collection_id, key: params.key }, options);
}

export async function loadContent(
  reads: ContentReads,
  params: LoadContentParams,
  locale: string,
  options?: RequestOptions,
): Promise<LoadedContent<ClientCollection> | LoadedContent<ClientRecord>> {
  if ("collection" in params) {
    const collection = await reads.getCollection(params.collection, options);
    return loaded(collection, locale, await readMedia(reads, [collection], options));
  }
  const record = await readRecord(reads, params.record, options);
  return loaded(record, locale, await readMedia(reads, [record], options));
}

export async function loadRecords(
  reads: ContentReads,
  params: Omit<LoadContentRecordsParams, "tenant_id">,
  locale: string,
  options?: RequestOptions,
): Promise<PaginatedResponse<LoadedContent<ClientRecord>>> {
  const page = await reads.findRecords(params, options);
  if (!page || !Array.isArray(page.items)) {
    throw new ArkyError("answer_mismatch", "The records read did not answer a page");
  }
  if (params.cursor && page.cursor === params.cursor) {
    throw new ArkyError("answer_mismatch", "The records page cursor did not advance");
  }
  const mediaById = await readMedia(reads, page.items, options);
  return {
    items: page.items.map((record) => loaded(record, locale, mediaById)),
    cursor: page.cursor,
  };
}
