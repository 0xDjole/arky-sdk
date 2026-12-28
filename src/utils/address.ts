import type {
  LocalizedText,
  OptionalEmail,
  OptionalLocalizedText,
  OptionalPhone,
  OptionalText,
  PostalAddress,
  PostalAddressInput,
} from "../types/common";

export const COUNTRIES_WITHOUT_POSTAL_CODES: readonly string[] = Object.freeze([
  "AE", "AG", "AO", "AQ", "AW", "BF", "BI", "BJ", "BO", "BQ", "BS", "BV", "BW", "BZ", "CD", "CF",
  "CG", "CI", "CK", "CM", "CW", "DJ", "DM", "ER", "FJ", "GA", "GD", "GH", "GM", "GQ", "GY", "HK",
  "JM", "KI", "KM", "KN", "LC", "LY", "ML", "MO", "MR", "MS", "MW", "NR", "NU", "PA", "PS", "QA",
  "RW", "SB", "SC", "SL", "SR", "SS", "ST", "SX", "SY", "TD", "TF", "TG", "TK", "TL", "TO", "TV",
  "UG", "VU", "WS", "YE", "ZW",
]);

export const COUNTRIES_WITH_SHIPPING_STATES: readonly string[] = Object.freeze(["US", "CA", "AU"]);

export interface PostalAddressDraft {
  name: string | null;
  company: string | null;
  street1: string | null;
  street2: string | null;
  city: string | null;
  state: string | null;
  postal_code: string | null;
  country: string;
  phone: string | null;
  email: string | null;
}

export type PostalAddressField = keyof PostalAddressDraft;
export type PostalAddressTextField = Exclude<PostalAddressField, "country">;

export const POSTAL_ADDRESS_FIELDS = [
  "name",
  "company",
  "street1",
  "street2",
  "city",
  "state",
  "postal_code",
  "country",
  "phone",
  "email",
] as const satisfies readonly PostalAddressField[];

export type ShippingAddressField = "name" | "street1" | "city" | "country" | "postal_code" | "state";

export function optionalText(value: string | null | undefined): OptionalText {
  return value == null || value.trim() === "" ? { type: "none" } : { type: "text", text: value };
}

export function fromOptionalText(value: OptionalText | null | undefined): string | null {
  return value && value.type === "text" ? value.text : null;
}

export function optionalPhone(value: string | null | undefined): OptionalPhone {
  const trimmed = value?.trim() ?? "";
  return trimmed === "" ? { type: "none" } : { type: "phone", number: trimmed };
}

export function fromOptionalPhone(value: OptionalPhone | null | undefined): string | null {
  return value && value.type === "phone" ? value.number : null;
}

export function optionalEmail(value: string | null | undefined): OptionalEmail {
  const trimmed = value?.trim() ?? "";
  return trimmed === "" ? { type: "none" } : { type: "email", email: trimmed };
}

export function fromOptionalEmail(value: OptionalEmail | null | undefined): string | null {
  return value && value.type === "email" ? value.email : null;
}

export function optionalLocalizedText(value: Readonly<LocalizedText> | null | undefined): OptionalLocalizedText {
  if (!value) return { type: "none" };
  const cleaned: LocalizedText = {};
  for (const [locale, text] of Object.entries(value)) {
    if (typeof text === "string" && text.trim() !== "") cleaned[locale] = text;
  }
  return Object.keys(cleaned).length > 0 ? { type: "text", text: cleaned } : { type: "none" };
}

export function fromOptionalLocalizedText(value: OptionalLocalizedText | null | undefined): LocalizedText | null {
  return value && value.type === "text" ? value.text : null;
}

export function isPostalAddress(value: PostalAddress | PostalAddressInput | PostalAddressDraft): value is PostalAddress {
  return typeof value.name === "object" && value.name !== null;
}

function readOptionalTextField(value: OptionalText | string | null | undefined): string | null {
  if (typeof value === "string" || value == null) return value ?? null;
  return fromOptionalText(value);
}

function readOptionalPhoneField(value: OptionalPhone | string | null | undefined): string | null {
  if (typeof value === "string" || value == null) return value ?? null;
  return fromOptionalPhone(value);
}

function readOptionalEmailField(value: OptionalEmail | string | null | undefined): string | null {
  if (typeof value === "string" || value == null) return value ?? null;
  return fromOptionalEmail(value);
}

export function blankPostalAddressDraft(): PostalAddressDraft {
  return {
    name: null,
    company: null,
    street1: null,
    street2: null,
    city: null,
    state: null,
    postal_code: null,
    country: "",
    phone: null,
    email: null,
  };
}

export function postalAddressField(
  address: PostalAddress | PostalAddressInput | PostalAddressDraft,
  field: PostalAddressField,
): string | null {
  if (field === "country") return address.country;
  if (field === "phone") return readOptionalPhoneField(address.phone);
  if (field === "email") return readOptionalEmailField(address.email);
  return readOptionalTextField(address[field]);
}

export function postalAddressDraft(address: PostalAddress | PostalAddressInput | PostalAddressDraft): PostalAddressDraft;
export function postalAddressDraft(
  address: PostalAddress | PostalAddressInput | PostalAddressDraft | null,
): PostalAddressDraft | null;
export function postalAddressDraft(
  address: PostalAddress | PostalAddressInput | PostalAddressDraft | null,
): PostalAddressDraft | null {
  if (!address) return null;
  return {
    name: postalAddressField(address, "name"),
    company: postalAddressField(address, "company"),
    street1: postalAddressField(address, "street1"),
    street2: postalAddressField(address, "street2"),
    city: postalAddressField(address, "city"),
    state: postalAddressField(address, "state"),
    postal_code: postalAddressField(address, "postal_code"),
    country: address.country,
    phone: postalAddressField(address, "phone"),
    email: postalAddressField(address, "email"),
  };
}

export function toPostalAddress(address: PostalAddress | PostalAddressInput | PostalAddressDraft): PostalAddress;
export function toPostalAddress(
  address: PostalAddress | PostalAddressInput | PostalAddressDraft | null,
): PostalAddress | null;
export function toPostalAddress(
  address: PostalAddress | PostalAddressInput | PostalAddressDraft | null,
): PostalAddress | null {
  if (!address) return null;
  const draft = postalAddressDraft(address);
  return {
    name: optionalText(draft.name),
    company: optionalText(draft.company),
    street1: optionalText(draft.street1),
    street2: optionalText(draft.street2),
    city: optionalText(draft.city),
    state: optionalText(draft.state),
    postal_code: optionalText(draft.postal_code),
    country: draft.country,
    phone: optionalPhone(draft.phone),
    email: optionalEmail(draft.email),
  };
}

export function toPostalAddressInput(
  address: PostalAddress | PostalAddressInput | PostalAddressDraft,
): PostalAddressInput {
  const draft = postalAddressDraft(address);
  const clean = (value: string | null) => {
    const trimmed = value?.trim() ?? "";
    return trimmed === "" ? null : trimmed;
  };
  return {
    country: draft.country.trim().replace(/[a-z]/g, (letter) => letter.toUpperCase()),
    name: clean(draft.name),
    company: clean(draft.company),
    street1: clean(draft.street1),
    street2: clean(draft.street2),
    city: clean(draft.city),
    state: clean(draft.state),
    postal_code: clean(draft.postal_code),
    phone: clean(draft.phone),
    email: clean(draft.email),
  };
}

export function samePostalAddress(
  left: PostalAddress | PostalAddressInput | PostalAddressDraft | null | undefined,
  right: PostalAddress | PostalAddressInput | PostalAddressDraft | null | undefined,
): boolean {
  if (!left && !right) return true;
  if (!left || !right) return false;
  return JSON.stringify(postalAddressDraft(left)) === JSON.stringify(postalAddressDraft(right));
}

function missing(value: OptionalText | string | null | undefined): boolean {
  const text = readOptionalTextField(value);
  return text === null || text.trim() === "";
}

export function missingShippingFields(address: PostalAddress | PostalAddressInput): ShippingAddressField[] {
  const country = address.country.trim().replace(/[a-z]/g, (letter) => letter.toUpperCase());
  const fields: ShippingAddressField[] = [];
  if (missing(address.name)) fields.push("name");
  if (missing(address.street1)) fields.push("street1");
  if (missing(address.city)) fields.push("city");
  if (!/^[A-Z]{2}$/.test(country)) fields.push("country");
  if (!COUNTRIES_WITHOUT_POSTAL_CODES.includes(country) && missing(address.postal_code)) fields.push("postal_code");
  if (COUNTRIES_WITH_SHIPPING_STATES.includes(country) && missing(address.state)) fields.push("state");
  return fields;
}
