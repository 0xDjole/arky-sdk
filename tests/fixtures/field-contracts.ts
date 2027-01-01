import type {
  CollectionField,
  CollectionFieldDto,
  CollectionFieldParent,
  CollectionFieldType,
  CollectionFilter,
  CollectionRecordField,
  CollectionRecordFieldInput,
  CollectionRecordFieldTypeInput,
  CollectionRecordFieldTypeName,
  CollectionRecordLink,
  CollectionRecordLinkTypeName,
  FieldDelete,
  FieldQuery,
  IdentityFieldDelete,
  IdentityReferenceRules,
  LocalizedMarkdown,
  LocalizedText,
  RecordReferenceRules,
  ReferenceRules,
} from "arky-sdk";
import type { CollectionRecordField as PublicField } from "arky-sdk/types";
import { isRecordLink, recordField, recordFieldInput, recordLink, recordLinkTarget, selectLocalizedText } from "arky-sdk";

type AssertTrue<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type LocalizedQuery = Extract<FieldQuery, { type: "localized_text" }>;
type LocalizedTextFieldType = Extract<CollectionRecordField["type"], { type: "localized_text" }>;
type IdentityFieldType = Extract<CollectionRecordField["type"], { type: "identity" }>;
type ObjectFieldType = Extract<CollectionRecordField["type"], { type: "object" }>;
type LocalizedMarkdownFieldType = Extract<CollectionRecordField["type"], { type: "localized_markdown" }>;
type Accepts<T, V> = V extends T ? true : false;

export type FieldContracts = [
  AssertTrue<CollectionRecordField extends PublicField ? true : false>,
  AssertTrue<PublicField extends CollectionRecordField ? true : false>,
  AssertTrue<{} extends Pick<LocalizedTextFieldType, "value"> ? false : true>,
  AssertTrue<null extends LocalizedTextFieldType["value"] ? false : true>,
  AssertTrue<"localized_text" extends CollectionFieldType["type"] ? true : false>,
  AssertTrue<"localized_markdown" extends CollectionRecordFieldTypeName ? true : false>,
  AssertTrue<"email" extends CollectionRecordFieldTypeName ? true : false>,
  AssertTrue<"phone" extends CollectionRecordFieldTypeName ? true : false>,
  AssertTrue<"record" extends CollectionRecordFieldTypeName ? true : false>,
  AssertTrue<"digital_product" extends CollectionRecordFieldTypeName ? false : true>,
  AssertTrue<Equal<IdentityFieldType, { type: "identity"; identity_id: string }>>,
  AssertTrue<Equal<keyof CollectionRecordField, "id" | "field_id" | "key" | "type" | "unique_reference">>,
  AssertTrue<Equal<keyof CollectionRecordFieldInput, "id" | "key" | "type">>,
  AssertTrue<Equal<CollectionRecordFieldInput["type"], CollectionRecordFieldTypeInput>>,
  AssertTrue<Equal<CollectionRecordLinkTypeName, "access_offering" | "access_plan" | "product" | "product_variant" | "booking_service" | "booking_offering" | "booking_resource" | "shipping_method" | "price_list" | "market" | "sales_channel" | "location" | "company" | "company_location" | "identity" | "inbox_conversation" | "promotion" | "payment_option" | "layout" | "layout_element" | "inventory_item" | "cart" | "order" | "order_line" | "space" | "record" | "media">>,
  AssertTrue<Equal<Extract<CollectionRecordLink, { type: "access_plan" }>, { type: "access_plan"; access_plan_id: string }>>,
  AssertTrue<Equal<Extract<CollectionRecordLink, { type: "product_variant" }>, { type: "product_variant"; variant_id: string }>>,
  AssertTrue<Equal<Extract<CollectionRecordLink, { type: "inbox_conversation" }>, { type: "inbox_conversation"; conversation_id: string }>>,
  AssertTrue<Exclude<CollectionRecordLinkTypeName, CollectionFieldType["type"]> extends never ? true : false>,
  AssertTrue<Exclude<CollectionRecordLinkTypeName, FieldQuery["type"]> extends never ? true : false>,
  AssertTrue<Equal<Extract<CollectionFieldType, { type: "identity" }>, { type: "identity" } & IdentityReferenceRules>>,
  AssertTrue<Equal<Extract<CollectionFieldType, { type: "sales_channel" }>, { type: "sales_channel" } & ReferenceRules>>,
  AssertTrue<Equal<Extract<CollectionRecordLink, { type: "sales_channel" }>, { type: "sales_channel"; sales_channel_id: string }>>,
  AssertTrue<Equal<Extract<FieldQuery, { type: "sales_channel" }>, { type: "sales_channel"; key: string; sales_channel_ids: string[] }>>,
  AssertTrue<Equal<Extract<CollectionFieldType, { type: "record" }>, { type: "record" } & RecordReferenceRules>>,
  AssertTrue<Equal<ReferenceRules, { unique: boolean; on_delete: FieldDelete }>>,
  AssertTrue<Equal<RecordReferenceRules["collections"], CollectionFilter>>,
  AssertTrue<Equal<CollectionFilter, { type: "all" } | { type: "ids"; collection_ids: string[] }>>,
  AssertTrue<Equal<FieldDelete, { type: "refuse"; required: boolean } | { type: "clear" } | { type: "delete_record" }>>,
  AssertTrue<Equal<IdentityFieldDelete, { type: "refuse"; required: boolean } | { type: "keep"; required: boolean } | { type: "clear" } | { type: "delete_record" }>>,
  AssertTrue<Equal<IdentityReferenceRules, { unique: boolean; on_delete: IdentityFieldDelete }>>,
  AssertTrue<Equal<CollectionFieldParent, { type: "top_level" } | { type: "field"; parent_field_id: string }>>,
  AssertTrue<Equal<keyof CollectionField, "id" | "space_id" | "collection_id" | "parent" | "position" | "key" | "label" | "type" | "created_at" | "updated_at">>,
  AssertTrue<Equal<CollectionFieldDto, { id: string; parent: CollectionFieldParent; key: string; label: LocalizedText; type: CollectionFieldType }>>,
  AssertTrue<Equal<Extract<CollectionFieldType, { type: "array" }>, { type: "array"; required: boolean; items: import("arky-sdk").CountBounds }>>,
  AssertTrue<Equal<Extract<CollectionFieldType, { type: "object" }>, { type: "object"; required: boolean; fields: import("arky-sdk").CountBounds }>>,
  AssertTrue<Equal<Extract<CollectionFieldType, { type: "email" }>, { type: "email"; required: boolean }>>,
  AssertTrue<Equal<Extract<CollectionFieldType, { type: "phone" }>, { type: "phone"; required: boolean }>>,
  AssertTrue<Equal<Extract<FieldQuery, { type: "identity" }>, { type: "identity"; key: string; identity_ids: string[] }>>,
  AssertTrue<Equal<Extract<FieldQuery, { type: "product_variant" }>, { type: "product_variant"; key: string; variant_ids: string[] }>>,
  AssertTrue<Equal<ObjectFieldType["fields"], CollectionRecordField[]>>,
  AssertTrue<Equal<LocalizedMarkdownFieldType["value"], Record<string, string>>>,
  AssertTrue<Equal<LocalizedQuery["locale"], string>>,
  AssertTrue<{} extends Pick<LocalizedQuery, "locale"> ? false : true>,
  AssertTrue<Accepts<LocalizedTextFieldType["value"], { en: { type: "text"; value: "Shirt" } }> extends false ? true : false>,
];

const translations: LocalizedText = { en: "Shirt", "sr-Latn-BA": "Košulja" };
export const nameField: CollectionRecordFieldInput = { id: "name", key: "name", type: { type: "localized_text", value: translations } };
export const unsetName: CollectionRecordFieldInput = { id: "unset", key: "unset", type: { type: "localized_text", value: {} } };
export const pin: CollectionRecordFieldInput = { id: "pin", key: "pin", type: { type: "geo_location", value: { lat: 43.85, lon: 18.41 } } };
export const markdownNote: CollectionRecordFieldInput = { id: "note", key: "note", type: { type: "localized_markdown", value: { en: "Note" } satisfies LocalizedMarkdown } };
export const nameQuery: FieldQuery = { type: "localized_text", key: "name", locale: "sr-Latn-BA", values: ["Košulja"] };
export const selectedName: string | null = selectLocalizedText(translations, "sr-Latn-BA");
export const groupField: CollectionRecordFieldInput = { id: "group", key: "group", type: { type: "object", fields: [nameField] } };
export const planLink: { type: "access_plan"; access_plan_id: string } = recordLink("access_plan", "2f6b8d10-4c3e-4a5f-9b7d-1e8c0a2f4d69");
export const planField: CollectionRecordFieldInput = recordField("plan", planLink, "5d7f9b13-8e2a-4c6d-a0f1-3b5c7e9d1f24");
export const storedName: CollectionRecordField = {
  id: "7e1c3a5f-9d2b-4f68-8c0e-4a6b8d0f2c35",
  field_id: "9b3d5f71-0c4e-4a82-b6d8-2e4f6a8c0d17",
  key: "name",
  type: { type: "localized_text", value: translations },
  unique_reference: false,
};
export const sentBack: CollectionRecordFieldInput = recordFieldInput(storedName);

export function linkedId(value: CollectionRecordFieldTypeInput): string | null {
  return isRecordLink(value) ? recordLinkTarget(value) : null;
}
