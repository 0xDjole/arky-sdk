import type { Days, EpochMilliseconds } from "./time";

export interface PaginatedResponse<T> {
  items: T[];
  cursor: string | null;
}

export interface DeletedResponse {
  deleted: boolean;
}

export interface RemovedResponse {
  removed: boolean;
}

export type SortDirection = "asc" | "desc";

export type LocalizedText = Record<string, string>;

export type LocalizedMarkdown = Record<string, string>;

export interface SelectOption {
  key: string;
  label: LocalizedText;
}

export interface PostalAddress {
  name: OptionalText;
  company: OptionalText;
  street1: OptionalText;
  street2: OptionalText;
  city: OptionalText;
  state: OptionalText;
  postal_code: OptionalText;
  country: string;
  phone: OptionalPhone;
  email: OptionalEmail;
}

export interface PostalAddressInput {
  country: string;
  name?: string | null;
  company?: string | null;
  street1?: string | null;
  street2?: string | null;
  city?: string | null;
  state?: string | null;
  postal_code?: string | null;
  phone?: string | null;
  email?: string | null;
}

export interface EmailContact {
  email: string;
  language: string;
}

export interface Coordinates {
  lat: number;
  lon: number;
}

export type Schedule =
  | { type: "always" }
  | { type: "from"; starts_at: EpochMilliseconds }
  | { type: "window"; starts_at: EpochMilliseconds; ends_at: EpochMilliseconds };

export type When =
  | { type: "never" }
  | { type: "at"; at: EpochMilliseconds };

export interface TimeRange {
  from: EpochMilliseconds;
  to: EpochMilliseconds;
}

export interface UnitSpan {
  first_unit: number;
  quantity: number;
}

export interface TaxRate {
  numerator: number;
  denominator: number;
}

export type TaxMode = "exclusive" | "inclusive";

export const CURRENCY_MINOR_UNITS = {
  usd: 2, aed: 2, afn: 2, all: 2, amd: 2, ang: 2,
  aoa: 2, ars: 2, aud: 2, awg: 2, azn: 2, bam: 2,
  bbd: 2, bdt: 2, bhd: 3, bif: 0, bmd: 2, bnd: 2,
  bob: 2, brl: 2, bsd: 2, bwp: 2, byn: 2, bzd: 2,
  cad: 2, cdf: 2, chf: 2, clp: 0, cny: 2, cop: 2,
  crc: 2, cve: 2, czk: 2, djf: 0, dkk: 2, dop: 2,
  dzd: 2, egp: 2, etb: 2, eur: 2, fjd: 2, fkp: 2,
  gbp: 2, gel: 2, gip: 2, gmd: 2, gnf: 0, gtq: 2,
  gyd: 2, hkd: 2, hnl: 2, htg: 2, huf: 2, idr: 2,
  ils: 2, inr: 2, isk: 0, jmd: 2, jod: 3, jpy: 0,
  kes: 2, kgs: 2, khr: 2, kmf: 0, krw: 0, kwd: 3,
  kyd: 2, kzt: 2, lak: 2, lbp: 2, lkr: 2, lrd: 2,
  lsl: 2, mad: 2, mdl: 2, mga: 0, mkd: 2, mmk: 2,
  mnt: 2, mop: 2, mur: 2, mvr: 2, mwk: 2, mxn: 2,
  myr: 2, mzn: 2, nad: 2, ngn: 2, nio: 2, nok: 2,
  npr: 2, nzd: 2, omr: 3, pab: 2, pen: 2, pgk: 2,
  php: 2, pkr: 2, pln: 2, pyg: 0, qar: 2, ron: 2,
  rsd: 2, rub: 2, rwf: 0, sar: 2, sbd: 2, scr: 2,
  sek: 2, sgd: 2, shp: 2, sle: 2, sos: 2, srd: 2,
  std: 2, szl: 2, thb: 2, tjs: 2, tnd: 3, top: 2,
  try: 2, ttd: 2, twd: 2, tzs: 2, uah: 2, ugx: 0,
  uyu: 2, uzs: 2, vnd: 0, vuv: 0, wst: 2, xaf: 0,
  xcd: 2, xcg: 2, xof: 0, xpf: 0, yer: 2, zar: 2,
  zmw: 2,
} as const;

export type Currency = keyof typeof CURRENCY_MINOR_UNITS;

export interface Money {
  amount: number;
  currency: Currency;
}

export type AttachedRecord = { type: "none" } | { type: "record"; record_id: string };

export type Actor =
  | { type: "session"; identity_id: string; session_id: string }
  | { type: "delegate"; identity_id: string; session_id: string; for_identity_id: string }
  | { type: "api_token"; identity_id: string; api_token_id: string }
  | { type: "agent"; step_id: string; conversation_message_id: string }
  | { type: "platform" };

export type PlaceOfSale =
  | { type: "none" }
  | { type: "location"; location_id: string };

export type Party =
  | { type: "identity"; identity_id: string }
  | { type: "company"; company_id: string }
  | { type: "company_location"; company_location_id: string };

export type PartyQuery =
  | { identity_id?: string; company_id?: never; company_location_id?: never }
  | { identity_id?: never; company_id?: string; company_location_id?: never }
  | { identity_id?: never; company_id?: never; company_location_id?: string };

export type CompanyPartyQuery =
  | { company_id?: string; company_location_id?: never }
  | { company_id?: never; company_location_id?: string };

export type SessionAuthentication = { type: "anonymous" } | { type: "signed_in"; at: EpochMilliseconds };

export type Acting = { type: "self_only" } | { type: "delegate"; delegate_identity_id: string };

export type ContactName = { type: "none" } | { type: "name"; first_name: string; last_name: string };

export type OptionalText = { type: "none" } | { type: "text"; text: string };

export type OptionalLanguage = { type: "none" } | { type: "language"; language: string };

export type OptionalLocalizedText = { type: "none" } | { type: "text"; text: LocalizedText };

export type OptionalPhone = { type: "none" } | { type: "phone"; number: string };

export type OptionalEmail = { type: "none" } | { type: "email"; email: string };

export type Weight = { type: "none" } | { type: "grams"; grams: number };

export type OptionalEmailContact = { type: "none" } | { type: "email"; email: string; language: string };

export type OptionalAddress = { type: "none" } | { type: "address"; address: PostalAddress };

export type OptionalAddressInput = { type: "none" } | { type: "address"; address: PostalAddressInput };

export type SecretInput = { type: "keep" } | { type: "replace"; value: string };

export type DataResidency = "any" | "eu_only";

export type RetentionPolicy = { type: "forever" } | { type: "delete_after"; days: Days };

export type SpaceRetention =
  | { type: "audit_logs"; policy: RetentionPolicy }
  | { type: "actions"; policy: RetentionPolicy }
  | { type: "call_transcripts"; policy: RetentionPolicy }
  | { type: "messages"; policy: RetentionPolicy }
  | { type: "automation_runs"; policy: RetentionPolicy }
  | { type: "abandoned_carts"; policy: RetentionPolicy }
  | { type: "conversations"; policy: RetentionPolicy };

export type DeliveryDestination =
  | { type: "delivery"; address: PostalAddress }
  | { type: "pickup"; location_id: string; address: PostalAddress }
  | { type: "erased"; country: string };

export type DeliveryDestinationInput =
  | { type: "delivery"; address: PostalAddressInput }
  | { type: "pickup"; location_id: string; address: PostalAddressInput };

export type PurchaseOrder = { type: "none" } | { type: "number"; number: string };

export interface ProviderOperationClaim {
  id: string;
  started_at: EpochMilliseconds;
  deadline_at: EpochMilliseconds;
  fence: number;
}

export type ProviderAnswer =
  | { type: "none" }
  | { type: "http"; status: number; code: OptionalText }
  | { type: "report"; code: string };

export type ProviderEffectError =
  | { type: "provider_rejected"; message: string; answer: ProviderAnswer; at: EpochMilliseconds }
  | { type: "provider_call_not_started"; message: string; at: EpochMilliseconds }
  | { type: "unknown_outcome"; message: string; answer: ProviderAnswer; at: EpochMilliseconds };

export type Barcode =
  | { type: "piece"; code: string }
  | { type: "pack"; code: string; pieces: number };

export type BackorderLimit =
  | { type: "quantity"; max_quantity: number }
  | { type: "until"; until: EpochMilliseconds };

export type WithoutStock =
  | { type: "not_sold" }
  | { type: "sold" }
  | { type: "limited"; limits: BackorderLimit[] };

export type DoorSwing =
  | { type: "left_inward" }
  | { type: "right_inward" }
  | { type: "left_outward" }
  | { type: "right_outward" };

export type TestDeliveryRecipient =
  | { type: "email"; email: string }
  | { type: "phone"; number: string };

export type TestStoreDelivery =
  | { type: "simulated_only" }
  | { type: "live_to_recipients"; recipients: TestDeliveryRecipient[] };

export type SpaceActor =
  | { type: "identity"; identity_id: string }
  | { type: "api_token"; identity_id: string; api_token_id: string };
