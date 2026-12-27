import type {
  CollectionRecordField,
  CollectionRecordFieldInput,
  CollectionRecordFieldTypeInput,
  CollectionRecordLink,
  CollectionRecordLinkTypeName,
} from "../types/field";
import { defaultCreateId } from "./ids";

type RecordLinkOf<T extends CollectionRecordLinkTypeName> = Extract<CollectionRecordLink, { type: T }>;

type RecordLinkIdKeys = {
  readonly [T in CollectionRecordLinkTypeName]: Exclude<keyof RecordLinkOf<T>, "type">;
};

const RECORD_LINK_ID_KEYS: RecordLinkIdKeys = {
  access_offering: "access_offering_id",
  access_plan: "access_plan_id",
  product: "product_id",
  product_variant: "variant_id",
  booking_service: "booking_service_id",
  booking_offering: "booking_offering_id",
  booking_resource: "booking_resource_id",
  shipping_method: "shipping_method_id",
  price_list: "price_list_id",
  market: "market_id",
  sales_channel: "sales_channel_id",
  location: "location_id",
  company: "company_id",
  company_location: "company_location_id",
  identity: "identity_id",
  inbox_conversation: "conversation_id",
  promotion: "promotion_id",
  payment_option: "payment_option_id",
  layout: "layout_id",
  layout_element: "layout_element_id",
  inventory_item: "inventory_item_id",
  cart: "cart_id",
  order: "order_id",
  order_line: "order_line_id",
  space: "space_id",
  record: "record_id",
  media: "media_id",
};

export const RECORD_LINK_TYPES: readonly CollectionRecordLinkTypeName[] = Object.freeze(
  Object.keys(RECORD_LINK_ID_KEYS) as CollectionRecordLinkTypeName[],
);

export function isRecordLink(value: CollectionRecordFieldTypeInput): value is CollectionRecordLink {
  return Object.prototype.hasOwnProperty.call(RECORD_LINK_ID_KEYS, value.type);
}

export function recordLink<T extends CollectionRecordLinkTypeName>(type: T, targetId: string): RecordLinkOf<T> {
  if (typeof targetId !== "string" || !targetId.trim()) {
    throw new TypeError(`A ${type} link needs the id of its target`);
  }
  return { type, [RECORD_LINK_ID_KEYS[type]]: targetId } as unknown as RecordLinkOf<T>;
}

export function recordLinkTarget(link: CollectionRecordLink): string {
  return (link as unknown as Record<string, string>)[RECORD_LINK_ID_KEYS[link.type]]!;
}

export function recordField(
  key: string,
  type: CollectionRecordFieldTypeInput,
  id: string = defaultCreateId("record field"),
): CollectionRecordFieldInput {
  return { id, key, type };
}

export function recordFieldInput(field: CollectionRecordField): CollectionRecordFieldInput {
  const { id, key, type } = field;
  if (type.type === "array") return { id, key, type: { type: "array", items: type.items.map(recordFieldInput) } };
  if (type.type === "object") return { id, key, type: { type: "object", fields: type.fields.map(recordFieldInput) } };
  return { id, key, type };
}

export function collectRecordLinks(fields: readonly CollectionRecordFieldInput[]): CollectionRecordLink[] {
  const links = new Map<string, CollectionRecordLink>();
  const visit = (field: CollectionRecordFieldInput): void => {
    const value = field.type;
    if (value.type === "array") value.items.forEach(visit);
    else if (value.type === "object") value.fields.forEach(visit);
    else if (isRecordLink(value)) links.set(`${value.type}:${recordLinkTarget(value)}`, value);
  };
  fields.forEach(visit);
  return [...links.values()];
}
