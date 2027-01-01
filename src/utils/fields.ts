import type {
  CollectionFieldParent,
  CollectionRecordFieldInput,
} from "../types/field";
import type { LocalizedMarkdown, LocalizedText } from "../types/common";
import { collectRecordLinks, isRecordLink, recordLinkTarget } from "./links";

type FieldContainer<F extends CollectionRecordFieldInput = CollectionRecordFieldInput> = {
  fields?: readonly F[] | null;
};

export function findField<F extends CollectionRecordFieldInput>(
  container: FieldContainer<F> | null | undefined,
  key: string,
): F | undefined {
  return container?.fields?.find((field) => field.key === key);
}

export function topLevelFields<F extends { parent: CollectionFieldParent }>(fields: readonly F[]): F[] {
  return fields.filter((field) => field.parent.type === "top_level");
}

export function childFields<F extends { parent: CollectionFieldParent }>(fields: readonly F[], parentFieldId: string): F[] {
  return fields.filter((field) => field.parent.type === "field" && field.parent.parent_field_id === parentFieldId);
}

export function selectLocalizedText(
  value: Readonly<LocalizedText | LocalizedMarkdown> | null | undefined,
  locale: string,
): string | null {
  if (!value) return null;
  return Object.prototype.hasOwnProperty.call(value, locale) ? value[locale] : null;
}

export function firstLocalizedText(
  value: Readonly<LocalizedText | LocalizedMarkdown> | null | undefined,
  preferredLocales: readonly string[] = [],
): string | null {
  if (!value) return null;
  for (const locale of preferredLocales) {
    const selected = selectLocalizedText(value, locale);
    if (typeof selected === "string" && selected.trim() !== "") return selected;
  }
  for (const text of Object.values(value)) {
    if (typeof text === "string" && text.trim() !== "") return text;
  }
  return null;
}

export function localizedText(
  value: Readonly<LocalizedText | LocalizedMarkdown> | null | undefined,
  locale?: string,
  fallbackLocales: readonly string[] = [],
): string | null {
  const preferred = locale ? [locale, ...fallbackLocales] : fallbackLocales;
  return firstLocalizedText(value, preferred);
}

export function fieldContent(field: CollectionRecordFieldInput, locale: string): unknown {
  const value = field.type;
  if (isRecordLink(value)) return recordLinkTarget(value);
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
    case "select_one":
      return value.option_key;
    case "select_many":
      return value.option_keys;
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
  if (isRecordLink(value)) return recordLinkTarget(value) as T;
  switch (value.type) {
    case "select_one":
      return value.option_key as T;
    case "select_many":
      return value.option_keys as T;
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

export function getFieldTextValue(field: CollectionRecordFieldInput | null | undefined, locale: string): string {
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

export function getFieldValues(container: FieldContainer | null | undefined, key: string): CollectionRecordFieldInput[] {
  const field = findField(container, key);
  return field?.type.type === "array" ? field.type.items : [];
}

export function getFieldLabel(field: Pick<CollectionRecordFieldInput, "key"> | null | undefined): string {
  return field?.key.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase()) ?? "";
}

export function formatFieldValue(field: CollectionRecordFieldInput | null | undefined, locale: string): string {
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

export function collectFieldReferences(fields: readonly CollectionRecordFieldInput[]): FieldReferences {
  const links = collectRecordLinks(fields);
  return {
    media_ids: links.flatMap((link) => (link.type === "media" ? [link.media_id] : [])),
    record_ids: links.flatMap((link) => (link.type === "record" ? [link.record_id] : [])),
    product_ids: links.flatMap((link) => (link.type === "product" ? [link.product_id] : [])),
  };
}
