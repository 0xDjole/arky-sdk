import type {
  OptionalEmail,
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

export type ShippingAddressField = "name" | "street1" | "city" | "country" | "postal_code" | "state";

export function optionalText(value: string | null | undefined): OptionalText {
  return value == null ? { type: "none" } : { type: "text", text: value };
}

export function fromOptionalText(value: OptionalText | null | undefined): string | null {
  return value && value.type === "text" ? value.text : null;
}

export function optionalPhone(value: string | null | undefined): OptionalPhone {
  return value == null ? { type: "none" } : { type: "phone", number: value };
}

export function fromOptionalPhone(value: OptionalPhone | null | undefined): string | null {
  return value && value.type === "phone" ? value.number : null;
}

export function optionalEmail(value: string | null | undefined): OptionalEmail {
  return value == null ? { type: "none" } : { type: "email", email: value };
}

export function fromOptionalEmail(value: OptionalEmail | null | undefined): string | null {
  return value && value.type === "email" ? value.email : null;
}

export function isPostalAddress(value: PostalAddress | PostalAddressInput): value is PostalAddress {
  return typeof value.name === "object" && value.name !== null;
}

export function toPostalAddressInput(address: PostalAddress | PostalAddressInput): PostalAddressInput {
  if (!isPostalAddress(address)) return address;
  return {
    name: fromOptionalText(address.name),
    company: fromOptionalText(address.company),
    street1: fromOptionalText(address.street1),
    street2: fromOptionalText(address.street2),
    city: fromOptionalText(address.city),
    state: fromOptionalText(address.state),
    postal_code: fromOptionalText(address.postal_code),
    country: address.country,
    phone: fromOptionalPhone(address.phone),
    email: fromOptionalEmail(address.email),
  };
}

function textValue(value: OptionalText | string | null | undefined): string | null {
  if (typeof value === "string" || value == null) return value ?? null;
  return fromOptionalText(value);
}

function missing(value: OptionalText | string | null | undefined): boolean {
  const text = textValue(value);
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
