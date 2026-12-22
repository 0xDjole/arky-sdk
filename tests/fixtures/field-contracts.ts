import type { CollectionRecordField, FieldQuery, LocalizedMarkdown, LocalizedText, FieldDelete, CollectionFieldType, CollectionRecordFieldTypeName } from "arky-sdk";
import type { CollectionRecordField as PublicField } from "arky-sdk/types";
import { selectLocalizedText } from "arky-sdk";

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
  AssertTrue<Equal<Extract<CollectionFieldType, { type: "identity" }>, { type: "identity"; required: boolean; on_delete: FieldDelete }>>,
  AssertTrue<Equal<FieldDelete, { type: "delete_record" } | { type: "clear" } | { type: "keep" }>>,
  AssertTrue<Equal<Extract<CollectionFieldType, { type: "email" }>, { type: "email"; required: boolean }>>,
  AssertTrue<Equal<Extract<CollectionFieldType, { type: "phone" }>, { type: "phone"; required: boolean }>>,
  AssertTrue<Equal<Extract<FieldQuery, { type: "identity" }>, { type: "identity"; key: string; identity_ids: string[] }>>,
  AssertTrue<Equal<ObjectFieldType["fields"], CollectionRecordField[]>>,
  AssertTrue<Equal<LocalizedMarkdownFieldType["value"], Record<string, string>>>,
  AssertTrue<Equal<LocalizedQuery["locale"], string>>,
  AssertTrue<{} extends Pick<LocalizedQuery, "locale"> ? false : true>,
  AssertTrue<Accepts<LocalizedTextFieldType["value"], { en: { type: "text"; value: "Shirt" } }> extends false ? true : false>,
];

const translations: LocalizedText = { en: "Shirt", "sr-Latn-BA": "Košulja" };
export const nameField: CollectionRecordField = { id: "name", key: "name", type: { type: "localized_text", value: translations } };
export const unsetName: CollectionRecordField = { id: "unset", key: "unset", type: { type: "localized_text", value: {} } };
export const pin: CollectionRecordField = { id: "pin", key: "pin", type: { type: "geo_location", value: { lat: 43.85, lon: 18.41 } } };
export const markdownNote: CollectionRecordField = { id: "note", key: "note", type: { type: "localized_markdown", value: { en: "Note" } satisfies LocalizedMarkdown } };
export const nameQuery: FieldQuery = { type: "localized_text", key: "name", locale: "sr-Latn-BA", values: ["Košulja"] };
export const selectedName: string | null = selectLocalizedText(translations, "sr-Latn-BA");
export const groupField: CollectionRecordField = { id: "group", key: "group", type: { type: "object", fields: [nameField] } };
