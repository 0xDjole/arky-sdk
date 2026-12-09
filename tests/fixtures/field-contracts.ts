import type { Field, FieldQuery, LocalizedMarkdown, LocalizedText, IdentityFieldDelete, FieldSchemaType, FieldTypeName } from "arky-sdk";
import type { Field as PublicField } from "arky-sdk/types";
import { selectLocalizedText } from "arky-sdk/client";

type AssertTrue<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type LocalizedQuery = Extract<FieldQuery, { type: "localized_text" }>;
type LocalizedTextFieldType = Extract<Field["type"], { type: "localized_text" }>;
type IdentityFieldType = Extract<Field["type"], { type: "identity" }>;
type ObjectFieldType = Extract<Field["type"], { type: "object" }>;
type LocalizedMarkdownFieldType = Extract<Field["type"], { type: "localized_markdown" }>;
type Accepts<T, V> = V extends T ? true : false;

export type FieldContracts = [
  AssertTrue<Field extends PublicField ? true : false>,
  AssertTrue<PublicField extends Field ? true : false>,
  AssertTrue<{} extends Pick<LocalizedTextFieldType, "value"> ? false : true>,
  AssertTrue<null extends LocalizedTextFieldType["value"] ? false : true>,
  AssertTrue<"localized_text" extends FieldSchemaType["type"] ? true : false>,
  AssertTrue<"localized_markdown" extends FieldTypeName ? true : false>,
  AssertTrue<"email" extends FieldTypeName ? true : false>,
  AssertTrue<"phone" extends FieldTypeName ? true : false>,
  AssertTrue<"record" extends FieldTypeName ? true : false>,
  AssertTrue<"digital_product" extends FieldTypeName ? false : true>,
  AssertTrue<Equal<IdentityFieldType, { type: "identity"; identity_id: string }>>,
  AssertTrue<Equal<Extract<FieldSchemaType, { type: "identity" }>, { type: "identity"; required: boolean; on_delete: IdentityFieldDelete }>>,
  AssertTrue<Equal<IdentityFieldDelete, { type: "delete_record" } | { type: "clear" } | { type: "keep" }>>,
  AssertTrue<Equal<Extract<FieldSchemaType, { type: "email" }>, { type: "email"; required: boolean }>>,
  AssertTrue<Equal<Extract<FieldSchemaType, { type: "phone" }>, { type: "phone"; required: boolean }>>,
  AssertTrue<Equal<Extract<FieldQuery, { type: "identity" }>, { type: "identity"; key: string; identity_ids: string[] }>>,
  AssertTrue<Equal<ObjectFieldType["fields"], Field[]>>,
  AssertTrue<Equal<LocalizedMarkdownFieldType["value"], Record<string, string>>>,
  AssertTrue<Equal<LocalizedQuery["locale"], string>>,
  AssertTrue<{} extends Pick<LocalizedQuery, "locale"> ? false : true>,
  AssertTrue<Accepts<LocalizedTextFieldType["value"], { en: { type: "text"; value: "Shirt" } }> extends false ? true : false>,
];

const translations: LocalizedText = { en: "Shirt", "sr-Latn-BA": "Košulja" };
export const nameField: Field = { id: "name", key: "name", type: { type: "localized_text", value: translations } };
export const unsetName: Field = { id: "unset", key: "unset", type: { type: "localized_text", value: {} } };
export const pin: Field = { id: "pin", key: "pin", type: { type: "geo_location", value: { lat: 43.85, lon: 18.41 } } };
export const markdownNote: Field = { id: "note", key: "note", type: { type: "localized_markdown", value: { en: "Note" } satisfies LocalizedMarkdown } };
export const nameQuery: FieldQuery = { type: "localized_text", key: "name", locale: "sr-Latn-BA", values: ["Košulja"] };
export const selectedName: string | null = selectLocalizedText(translations, "sr-Latn-BA");
export const groupField: Field = { id: "group", key: "group", type: { type: "object", fields: [nameField] } };
