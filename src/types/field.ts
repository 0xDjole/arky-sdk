import type { CalendarDate, EpochMilliseconds } from "./time";
import type { Coordinates, LocalizedMarkdown, LocalizedText, SelectOption } from "./common";

export type CollectionRecordFieldType =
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
  | { type: "media"; media_id: string }
  | { type: "record"; record_id: string }
  | { type: "product"; product_id: string }
  | { type: "space"; space_id: string }
  | { type: "identity"; identity_id: string }
  | { type: "select_one"; option_key: string }
  | { type: "select_many"; option_keys: string[] }
  | { type: "booking_service"; booking_service_id: string }
  | { type: "booking_resource"; booking_resource_id: string }
  | { type: "array"; items: CollectionRecordField[] }
  | { type: "object"; fields: CollectionRecordField[] };

export type CollectionRecordFieldTypeName = CollectionRecordFieldType["type"];

export interface CollectionRecordField {
  id: string;
  key: string;
  type: CollectionRecordFieldType;
}

export type CollectionFilter =
  | { type: "all" }
  | { type: "ids"; collection_ids: string[] };

export type FieldDelete =
  | { type: "delete_record" }
  | { type: "clear" }
  | { type: "keep" };

export type CollectionFieldType =
  | {
      type: "text";
      required: boolean;
      min_length: number | null;
      max_length: number | null;
      pattern: string | null;
    }
  | { type: "localized_text"; required: boolean; languages: string[] }
  | {
      type: "markdown";
      required: boolean;
      min_length: number | null;
      max_length: number | null;
      pattern: string | null;
    }
  | { type: "localized_markdown"; required: boolean; languages: string[] }
  | { type: "email"; required: boolean }
  | { type: "phone"; required: boolean }
  | { type: "number"; required: boolean; min: number | null; max: number | null }
  | { type: "boolean"; required: boolean }
  | { type: "date"; required: boolean }
  | { type: "date_time"; required: boolean }
  | { type: "geo_location"; required: boolean }
  | { type: "media"; required: boolean }
  | { type: "record"; required: boolean; collections: CollectionFilter }
  | { type: "product"; required: boolean }
  | { type: "space"; required: boolean }
  | { type: "identity"; required: boolean; on_delete: FieldDelete }
  | { type: "select_one"; required: boolean; options: SelectOption[] }
  | {
      type: "select_many";
      required: boolean;
      options: SelectOption[];
      min_selected: number | null;
      max_selected: number | null;
    }
  | { type: "booking_service"; required: boolean }
  | { type: "booking_resource"; required: boolean }
  | {
      type: "array";
      items: FieldSchema[];
      min_items: number | null;
      max_items: number | null;
    }
  | {
      type: "object";
      fields: FieldSchema[];
      min_fields: number | null;
      max_fields: number | null;
    };

export interface FieldSchema {
  id: string;
  key: string;
  label: LocalizedText;
  type: CollectionFieldType;
}

export type FieldQueryOperation =
  | "equals"
  | "greater_than"
  | "greater_than_or_equal"
  | "less_than"
  | "less_than_or_equal";

export type FieldQuery =
  | { type: "text"; key: string; values: string[] }
  | { type: "localized_text"; key: string; locale: string; values: string[] }
  | { type: "number"; key: string; operation: FieldQueryOperation; value: number }
  | { type: "boolean"; key: string; value: boolean }
  | { type: "date"; key: string; operation: FieldQueryOperation; value: CalendarDate }
  | { type: "date_time"; key: string; operation: FieldQueryOperation; value: EpochMilliseconds }
  | { type: "space"; key: string; space_ids: string[] }
  | { type: "identity"; key: string; identity_ids: string[] }
  | { type: "select_one"; key: string; values: string[] }
  | { type: "select_many"; key: string; values: string[] }
  | { type: "booking_service"; key: string; booking_service_ids: string[] }
  | { type: "booking_resource"; key: string; booking_resource_ids: string[] };
