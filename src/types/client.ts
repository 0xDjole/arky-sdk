import type { Currency, PostalAddress, TaxMode } from "./common";
import type { StorefrontPaymentOption } from "./payment";
import type { Pin, Signup } from "./permission";
import type { BookingServiceStatus } from "./product";
import type { DocumentItem } from "./invoice";
import type { CalendarDate, Duration, EpochMilliseconds } from "./time";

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
  closed_days: CalendarDate[];
}

export interface SpaceListingSalesChannel {
  id: string;
  key: string;
  market_ids: string[];
}

export interface SpaceListingMarket {
  seller: SetupSeller;
  id: string;
  key: string;
  currency: Currency;
  countries: string[];
}

export interface SpaceListing {
  space_id: string;
  network_space_id: string | null;
  key: string;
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
  location_ids: string[];
}

export interface NetworkBookingResource {
  id: string;
  key: string;
  timezone: string;
  places: NetworkBookingResourcePlace[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface NetworkBookingService {
  id: string;
  space_id: string;
  key: string;
  status: BookingServiceStatus;
  length: Duration;
  tax_category_id: string;
  document_item: DocumentItem;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface SetupSeller {
  name: string;
  address: PostalAddress;
}

export type SetupSignIn =
  | { type: "phone"; signup: Signup; pin: Pin }
  | { type: "email"; signup: Signup; pin: Pin };

export interface SpaceSetup {
  key: string;
  payment_options: StorefrontPaymentOption[];
  sign_in: SetupSignIn[];
}

export interface PublicMarket {
  seller: SetupSeller;
  id: string;
  key: string;
  currency: Currency;
  tax_mode: TaxMode;
  payment_option_ids: string[];
  countries: string[];
}

export interface PublicLocation {
  id: string;
  key: string;
  address: PostalAddress;
  timezone: string;
  closed_days: CalendarDate[];
  pickup_point: boolean;
}
