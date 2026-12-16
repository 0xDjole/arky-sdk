import type { Currency, PostalAddress, TaxMode } from "./common";
import type { ClientPaymentOption } from "./payment";
import type { Field } from "./field";
import type { Pin, RecordCondition, Signup } from "./permission";
import type { RecordAssignment } from "./content";
import type { BookingSelfChanges, BookingServiceStatus, BookingWindow } from "./product";
import type { DocumentItem } from "./invoice";
import type { Duration, EpochMilliseconds } from "./time";

export interface GetSpaceChildByKeyParams {
  apiUrl?: string;
  space_id: string;
  key: string;
}

export interface GetSpaceSetupParams {
  space_id: string;
}

export interface GetSpaceListingParams {
  space_id: string;
}

export interface ResolveSpaceParams {
  apiUrl?: string;
  domain: string;
}

export interface SpaceListingLocation {
  id: string;
  key: string;
  address: PostalAddress;
  timezone: string;
  fields: Field[];
}

export interface SpaceListingSalesChannel {
  id: string;
  key: string;
  market_ids: string[];
}

export interface SpaceListingMarket {
  id: string;
  key: string;
  currency: Currency;
  countries: string[];
  fields: Field[];
}

export interface SpaceListing {
  space_id: string;
  network_tenant_id: string | null;
  key: string;
  records: RecordAssignment[];
  locations: SpaceListingLocation[];
  sales_channels: SpaceListingSalesChannel[];
  markets: SpaceListingMarket[];
}

export interface FindSpaceChildrenParams {
  space_id: string;
  ids: string[];
}

export interface NetworkBookingResourcePlace {
  space_id: string;
  tenant_location_ids: string[];
}

export interface NetworkBookingResource {
  id: string;
  key: string;
  slugs: Record<string, string>;
  fields: Field[];
  records: RecordAssignment[];
  timezone: string;
  places: NetworkBookingResourcePlace[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface NetworkBookingService {
  id: string;
  key: string;
  slugs: Record<string, string>;
  space_id: string;
  fields: Field[];
  records: RecordAssignment[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
  status: BookingServiceStatus;
  length: Duration;
  slot_interval: Duration;
  booking_window: BookingWindow;
  self_changes: BookingSelfChanges;
  conditions: RecordCondition[];
  collection_id: string | null;
  tax_category_id: string;
  document_item: DocumentItem;
}

export type SetupSeller = { type: "none" } | { type: "seller"; name: string; address: PostalAddress };

export type SetupSignIn =
  | { type: "phone"; signup: Signup; pin: Pin }
  | { type: "email"; signup: Signup; pin: Pin };

export interface SpaceSetup {
  key: string;
  timezone: string;
  languages: string[];
  payment_options: ClientPaymentOption[];
  sign_in: SetupSignIn[];
  seller: SetupSeller;
}

export interface PublicMarket {
  id: string;
  key: string;
  currency: Currency;
  tax_mode: TaxMode;
  payment_option_ids: string[];
  fields: Field[];
  countries: string[];
}

export interface PublicLocation {
  id: string;
  key: string;
  address: PostalAddress;
  timezone: string;
  fields: Field[];
  pickup_point: boolean;
}
