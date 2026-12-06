import type { Block } from "../types/block";
import type { LocalizedMarkdown, LocalizedText } from "../types/common";
import type { Media, MediaImageSize } from "../types/content";

type BlockContainer = { blocks?: readonly Block[] | null };

export function findBlock(entry: BlockContainer | null | undefined, key: string): Block | undefined {
  return entry?.blocks?.find((block) => block.key === key);
}

export function selectLocalizedText(
  value: Readonly<LocalizedText | LocalizedMarkdown> | null | undefined,
  locale: string,
): string | null {
  if (!value) return null;
  return Object.prototype.hasOwnProperty.call(value, locale) ? value[locale] : null;
}

export function blockContent(block: Block, locale: string): unknown {
  switch (block.type) {
    case "localized_text":
    case "localized_markdown":
    case "slug":
      return selectLocalizedText(block.value, locale);
    case "array":
      return block.value.map((item) => blockContent(item, locale));
    case "object":
      return Object.fromEntries(block.value.map((field) => [field.key, blockContent(field, locale)]));
    default:
      return block.value;
  }
}

export function getBlockValue<T = unknown>(entry: BlockContainer | null | undefined, key: string): T | null {
  return (findBlock(entry, key)?.value as T | undefined) ?? null;
}

export function getBlockContentValue(
  entry: BlockContainer | null | undefined,
  key: string,
  locale: string,
): unknown {
  const block = findBlock(entry, key);
  return block ? blockContent(block, locale) : null;
}

export function getBlockTextValue(block: Block | null | undefined, locale: string): string {
  if (!block || block.value === null) return "";
  switch (block.type) {
    case "text":
    case "markdown":
      return block.value;
    case "localized_text":
    case "localized_markdown":
    case "slug":
      return selectLocalizedText(block.value, locale) ?? "";
    case "number":
    case "boolean":
    case "date":
    case "date_time":
      return String(block.value);
    default:
      return "";
  }
}

export function getBlockValues(entry: BlockContainer | null | undefined, key: string): Block[] {
  const block = findBlock(entry, key);
  return block?.type === "array" ? block.value : [];
}

export function getBlockLabel(block: Pick<Block, "key"> | null | undefined): string {
  return block?.key.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase()) ?? "";
}

export function formatBlockValue(block: Block | null | undefined, locale: string): string {
  if (!block || block.value === null) return "";
  if (block.type === "date_time") return new Date(block.value).toLocaleString(locale);
  if (block.type === "date") return new Date(`${block.value}T00:00:00Z`).toLocaleDateString(locale, { timeZone: "UTC" });
  if (block.type === "geo_location")
    return block.value.type === "coordinates" ? `${block.value.latitude}, ${block.value.longitude}` : "";
  if (block.type === "array" || block.type === "object") return "";
  return getBlockTextValue(block, locale);
}

export interface BlockReferences {
  media_ids: string[];
  entry_ids: string[];
  form_ids: string[];
  product_ids: string[];
}

export function collectBlockReferences(blocks: readonly Block[]): BlockReferences {
  const mediaIds = new Set<string>();
  const entryIds = new Set<string>();
  const formIds = new Set<string>();
  const productIds = new Set<string>();

  function visit(block: Block): void {
    if (block.type === "media" && block.value) mediaIds.add(block.value);
    if (block.type === "entry" && block.value) entryIds.add(block.value);
    if (block.type === "form" && block.value) formIds.add(block.value);
    if (block.type === "product" && block.value) productIds.add(block.value);
    if (block.type === "array" || block.type === "object") block.value.forEach(visit);
  }

  blocks.forEach(visit);
  return {
    media_ids: [...mediaIds],
    entry_ids: [...entryIds],
    form_ids: [...formIds],
    product_ids: [...productIds],
  };
}

export function getImageUrl(media: Media | null | undefined, size: MediaImageSize = "original"): string | null {
  if (!media || media.type.type !== "public") return null;
  const content = media.type.content;
  if (content.type === "image") return content[size].url;
  return content.original.url;
}
