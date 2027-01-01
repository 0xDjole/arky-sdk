import type { CalendarDate, EpochMilliseconds } from "./time";
import type { Coordinates, LocalizedMarkdown, LocalizedText, OptionalText, SelectOption } from "./common";

export type CountBounds =
  | { type: "none" }
  | { type: "min"; min: number }
  | { type: "max"; max: number }
  | { type: "between"; min: number; max: number };

export type NumberBounds =
  | { type: "none" }
  | { type: "min"; min: number }
  | { type: "max"; max: number }
  | { type: "between"; min: number; max: number };

export type CollectionRecordLink =
  | { type: "access_offering"; access_offering_id: string }
  | { type: "access_plan"; access_plan_id: string }
  | { type: "product"; product_id: string }
  | { type: "product_variant"; variant_id: string }
  | { type: "booking_service"; booking_service_id: string }
  | { type: "booking_offering"; booking_offering_id: string }
  | { type: "booking_resource"; booking_resource_id: string }
  | { type: "shipping_method"; shipping_method_id: string }
  | { type: "price_list"; price_list_id: string }
  | { type: "market"; market_id: string }
  | { type: "sales_channel"; sales_channel_id: string }
  | { type: "location"; location_id: string }
  | { type: "company"; company_id: string }
  | { type: "company_location"; company_location_id: string }
  | { type: "identity"; identity_id: string }
  | { type: "inbox_conversation"; conversation_id: string }
  | { type: "promotion"; promotion_id: string }
  | { type: "payment_option"; payment_option_id: string }
  | { type: "layout"; layout_id: string }
  | { type: "layout_element"; layout_element_id: string }
  | { type: "inventory_item"; inventory_item_id: string }
  | { type: "cart"; cart_id: string }
  | { type: "order"; order_id: string }
  | { type: "order_line"; order_line_id: string }
  | { type: "space"; space_id: string }
  | { type: "record"; record_id: string }
  | { type: "media"; media_id: string };

export type CollectionRecordLinkTypeName = CollectionRecordLink["type"];

export type CollectionRecordValue =
  | { type: "text"; value: string }
  | { type: "localized_text"; value: LocalizedText }
  | { type: "markdown"; value: string }
  | { type: "localized_markdown"; value: LocalizedMarkdown }
  | { type: "email"; value: string }
  | { type: "phone"; value: string }
  | { type: "number"; value: number }
  | { type: "boolean"; value: boolean }
  | { type: "date"; value: CalendarDate }
  | { type: "date_time"; value: EpochMilliseconds }
  | { type: "geo_location"; value: Coordinates }
  | { type: "select_one"; option_key: string }
  | { type: "select_many"; option_keys: string[] };

export type CollectionRecordFieldType =
  | CollectionRecordLink
  | CollectionRecordValue
  | { type: "array"; items: CollectionRecordField[] }
  | { type: "object"; fields: CollectionRecordField[] };

export type CollectionRecordFieldTypeName = CollectionRecordFieldType["type"];

export interface CollectionRecordField {
  id: string;
  field_id: string;
  key: string;
  type: CollectionRecordFieldType;
  unique_reference: boolean;
}

export type CollectionRecordFieldTypeInput =
  | CollectionRecordLink
  | CollectionRecordValue
  | { type: "array"; items: CollectionRecordFieldInput[] }
  | { type: "object"; fields: CollectionRecordFieldInput[] };

export interface CollectionRecordFieldInput {
  id: string;
  key: string;
  type: CollectionRecordFieldTypeInput;
}

export type CollectionFilter =
  | { type: "all" }
  | { type: "ids"; collection_ids: string[] };

export type FieldDelete =
  | { type: "refuse"; required: boolean }
  | { type: "clear" }
  | { type: "delete_record" };

export type IdentityFieldDelete =
  | { type: "refuse"; required: boolean }
  | { type: "keep"; required: boolean }
  | { type: "clear" }
  | { type: "delete_record" };

export interface ReferenceRules {
  unique: boolean;
  on_delete: FieldDelete;
}

export interface IdentityReferenceRules {
  unique: boolean;
  on_delete: IdentityFieldDelete;
}

export interface RecordReferenceRules {
  unique: boolean;
  on_delete: FieldDelete;
  collections: CollectionFilter;
}

export type CollectionFieldType =
  | ({ type: "access_offering" } & ReferenceRules)
  | ({ type: "access_plan" } & ReferenceRules)
  | ({ type: "product" } & ReferenceRules)
  | ({ type: "product_variant" } & ReferenceRules)
  | ({ type: "booking_service" } & ReferenceRules)
  | ({ type: "booking_offering" } & ReferenceRules)
  | ({ type: "booking_resource" } & ReferenceRules)
  | ({ type: "shipping_method" } & ReferenceRules)
  | ({ type: "price_list" } & ReferenceRules)
  | ({ type: "market" } & ReferenceRules)
  | ({ type: "sales_channel" } & ReferenceRules)
  | ({ type: "location" } & ReferenceRules)
  | ({ type: "company" } & ReferenceRules)
  | ({ type: "company_location" } & ReferenceRules)
  | ({ type: "identity" } & IdentityReferenceRules)
  | ({ type: "inbox_conversation" } & ReferenceRules)
  | ({ type: "promotion" } & ReferenceRules)
  | ({ type: "payment_option" } & ReferenceRules)
  | ({ type: "layout" } & ReferenceRules)
  | ({ type: "layout_element" } & ReferenceRules)
  | ({ type: "inventory_item" } & ReferenceRules)
  | ({ type: "cart" } & ReferenceRules)
  | ({ type: "order" } & ReferenceRules)
  | ({ type: "order_line" } & ReferenceRules)
  | ({ type: "space" } & ReferenceRules)
  | ({ type: "record" } & RecordReferenceRules)
  | ({ type: "media" } & ReferenceRules)
  | {
      type: "text";
      required: boolean;
      length: CountBounds;
      pattern: OptionalText;
    }
  | { type: "localized_text"; required: boolean; languages: string[] }
  | {
      type: "markdown";
      required: boolean;
      length: CountBounds;
      pattern: OptionalText;
    }
  | { type: "localized_markdown"; required: boolean; languages: string[] }
  | { type: "email"; required: boolean }
  | { type: "phone"; required: boolean }
  | { type: "number"; required: boolean; bounds: NumberBounds }
  | { type: "boolean"; required: boolean }
  | { type: "date"; required: boolean }
  | { type: "date_time"; required: boolean }
  | { type: "geo_location"; required: boolean }
  | { type: "select_one"; required: boolean; options: SelectOption[] }
  | {
      type: "select_many";
      required: boolean;
      options: SelectOption[];
      selected: CountBounds;
    }
  | { type: "array"; required: boolean; items: CountBounds }
  | { type: "object"; required: boolean; fields: CountBounds };

export type CollectionFieldTypeName = CollectionFieldType["type"];

export type CollectionFieldParent = { type: "top_level" } | { type: "field"; parent_field_id: string };

export interface CollectionField {
  id: string;
  space_id: string;
  collection_id: string;
  parent: CollectionFieldParent;
  position: number;
  key: string;
  label: LocalizedText;
  type: CollectionFieldType;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type CollectionFieldDto = Pick<CollectionField, "id" | "parent" | "key" | "label" | "type">;

export type FieldQueryOperation =
  | "equals"
  | "greater_than"
  | "greater_than_or_equal"
  | "less_than"
  | "less_than_or_equal";

export type FieldQuery =
  | { type: "access_offering"; key: string; access_offering_ids: string[] }
  | { type: "access_plan"; key: string; access_plan_ids: string[] }
  | { type: "product"; key: string; product_ids: string[] }
  | { type: "product_variant"; key: string; variant_ids: string[] }
  | { type: "booking_service"; key: string; booking_service_ids: string[] }
  | { type: "booking_offering"; key: string; booking_offering_ids: string[] }
  | { type: "booking_resource"; key: string; booking_resource_ids: string[] }
  | { type: "shipping_method"; key: string; shipping_method_ids: string[] }
  | { type: "price_list"; key: string; price_list_ids: string[] }
  | { type: "market"; key: string; market_ids: string[] }
  | { type: "sales_channel"; key: string; sales_channel_ids: string[] }
  | { type: "location"; key: string; location_ids: string[] }
  | { type: "company"; key: string; company_ids: string[] }
  | { type: "company_location"; key: string; company_location_ids: string[] }
  | { type: "identity"; key: string; identity_ids: string[] }
  | { type: "inbox_conversation"; key: string; conversation_ids: string[] }
  | { type: "promotion"; key: string; promotion_ids: string[] }
  | { type: "payment_option"; key: string; payment_option_ids: string[] }
  | { type: "layout"; key: string; layout_ids: string[] }
  | { type: "layout_element"; key: string; layout_element_ids: string[] }
  | { type: "inventory_item"; key: string; inventory_item_ids: string[] }
  | { type: "cart"; key: string; cart_ids: string[] }
  | { type: "order"; key: string; order_ids: string[] }
  | { type: "order_line"; key: string; order_line_ids: string[] }
  | { type: "space"; key: string; space_ids: string[] }
  | { type: "record"; key: string; record_ids: string[] }
  | { type: "media"; key: string; media_ids: string[] }
  | { type: "text"; key: string; values: string[] }
  | { type: "localized_text"; key: string; locale: string; values: string[] }
  | { type: "number"; key: string; operation: FieldQueryOperation; value: number }
  | { type: "boolean"; key: string; value: boolean }
  | { type: "date"; key: string; operation: FieldQueryOperation; value: CalendarDate }
  | { type: "date_time"; key: string; operation: FieldQueryOperation; value: EpochMilliseconds }
  | { type: "select_one"; key: string; values: string[] }
  | { type: "select_many"; key: string; values: string[] };
