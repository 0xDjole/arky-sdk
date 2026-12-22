import type { CollectionRecordField } from "../types/field";
import type { LocalizedMarkdown, LocalizedText } from "../types/common";
import type { Media, MediaImageSize } from "../types/content";

type FieldContainer = { fields?: readonly CollectionRecordField[] | null };

export function findField(container: FieldContainer | null | undefined, key: string): CollectionRecordField | undefined {
  return container?.fields?.find((field) => field.key === key);
}

export function selectLocalizedText(
  value: Readonly<LocalizedText | LocalizedMarkdown> | null | undefined,
  locale: string,
): string | null {
  if (!value) return null;
  return Object.prototype.hasOwnProperty.call(value, locale) ? value[locale] : null;
}

export function fieldContent(field: CollectionRecordField, locale: string): unknown {
  const value = field.type;
  switch (value.type) {
    case "localized_text":
    case "localized_markdown":
      return selectLocalizedText(value.value, locale);
    case "text":
    case "markdown":
    case "email":
    case "phone":
    case "number":
    case "boolean":
    case "date":
    case "date_time":
    case "geo_location":
      return value.value;
    case "media":
      return value.media_id;
    case "record":
      return value.record_id;
    case "product":
      return value.product_id;
    case "space":
      return value.space_id;
    case "identity":
      return value.identity_id;
    case "select_one":
      return value.option_key;
    case "select_many":
      return value.option_keys;
    case "booking_service":
      return value.booking_service_id;
    case "booking_resource":
      return value.booking_resource_id;
    case "array":
      return value.items.map((item) => fieldContent(item, locale));
    case "object":
      return Object.fromEntries(value.fields.map((item) => [item.key, fieldContent(item, locale)]));
  }
}

export function getFieldValue<T = unknown>(container: FieldContainer | null | undefined, key: string): T | null {
  const field = findField(container, key);
  if (!field) return null;
  const value = field.type;
  switch (value.type) {
    case "media":
      return value.media_id as T;
    case "record":
      return value.record_id as T;
    case "product":
      return value.product_id as T;
    case "space":
      return value.space_id as T;
    case "identity":
      return value.identity_id as T;
    case "select_one":
      return value.option_key as T;
    case "select_many":
      return value.option_keys as T;
    case "booking_service":
      return value.booking_service_id as T;
    case "booking_resource":
      return value.booking_resource_id as T;
    case "array":
      return value.items as T;
    case "object":
      return value.fields as T;
    default:
      return value.value as T;
  }
}

export function getFieldContentValue(
  container: FieldContainer | null | undefined,
  key: string,
  locale: string,
): unknown {
  const field = findField(container, key);
  return field ? fieldContent(field, locale) : null;
}

export function getFieldTextValue(field: CollectionRecordField | null | undefined, locale: string): string {
  if (!field) return "";
  const value = field.type;
  switch (value.type) {
    case "text":
    case "markdown":
    case "email":
    case "phone":
      return value.value;
    case "localized_text":
    case "localized_markdown":
      return selectLocalizedText(value.value, locale) ?? "";
    case "number":
    case "boolean":
    case "date":
    case "date_time":
      return String(value.value);
    default:
      return "";
  }
}

export function getFieldValues(container: FieldContainer | null | undefined, key: string): CollectionRecordField[] {
  const field = findField(container, key);
  return field?.type.type === "array" ? field.type.items : [];
}

export function getFieldLabel(field: Pick<CollectionRecordField, "key"> | null | undefined): string {
  return field?.key.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase()) ?? "";
}

export function formatFieldValue(field: CollectionRecordField | null | undefined, locale: string): string {
  if (!field) return "";
  const value = field.type;
  if (value.type === "date_time") return new Date(value.value).toLocaleString(locale);
  if (value.type === "date") return new Date(`${value.value}T00:00:00Z`).toLocaleDateString(locale, { timeZone: "UTC" });
  if (value.type === "geo_location") return `${value.value.lat}, ${value.value.lon}`;
  if (value.type === "array" || value.type === "object") return "";
  return getFieldTextValue(field, locale);
}

export interface FieldReferences {
  media_ids: string[];
  record_ids: string[];
  product_ids: string[];
}

export function collectFieldReferences(fields: readonly CollectionRecordField[]): FieldReferences {
  const mediaIds = new Set<string>();
  const recordIds = new Set<string>();
  const productIds = new Set<string>();

  function visit(field: CollectionRecordField): void {
    const value = field.type;
    if (value.type === "media") mediaIds.add(value.media_id);
    if (value.type === "record") recordIds.add(value.record_id);
    if (value.type === "product") productIds.add(value.product_id);
    if (value.type === "array") value.items.forEach(visit);
    if (value.type === "object") value.fields.forEach(visit);
  }

  fields.forEach(visit);
  return {
    media_ids: [...mediaIds],
    record_ids: [...recordIds],
    product_ids: [...productIds],
  };
}

export function getImageUrl(media: Media | null | undefined, size: MediaImageSize = "original"): string | null {
  if (!media || media.type.type !== "public") return null;
  const content = media.type.content;
  if (content.type === "image") return content[size].url;
  return content.original.url;
}
