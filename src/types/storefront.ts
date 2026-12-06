import type { AgeRule, Currency, PostalAddress, SortDirection, TaxMode } from "./common";
import type { StorefrontPaymentOption } from "./payment";
import type { Block } from "./block";
import type { CategoryEntry } from "./content";
import type { Pin, SignInBirthDate, Signup } from "./permission";
import type { BookingSelfChanges, BookingServiceStatus, BookingWindow } from "./product";
import type { DocumentItem } from "./invoice";
import type { Duration, EpochMilliseconds } from "./time";

export interface GetStorefrontTenantByKeyParams {
  apiUrl?: string;
  network_tenant_id: string;
  key: string;
}

export interface GetStorefrontNetworkTenantParams {
  apiUrl?: string;
  network_tenant_id: string;
}

export interface ResolveStorefrontTenantParams {
  apiUrl?: string;
  domain: string;
}

export interface StorefrontNetworkTenantLocation {
  id: string;
  key: string;
  address: PostalAddress;
  timezone: string;
  blocks: Block[];
}

export interface StorefrontTenantSalesChannel {
  id: string;
  key: string;
  market_ids: string[];
}

export interface StorefrontTenantMarket {
  id: string;
  key: string;
  currency: Currency;
  countries: string[];
  blocks: Block[];
}

export interface StorefrontNetworkTenant {
  tenant_id: string;
  network_tenant_id: string | null;
  key: string;
  categories: CategoryEntry[];
  locations: StorefrontNetworkTenantLocation[];
  sales_channels: StorefrontTenantSalesChannel[];
  markets: StorefrontTenantMarket[];
}

export interface SearchStorefrontNetworkTenantsParams {
  query?: string;
  city?: string;
  category_ids?: string[];
  limit?: number;
  cursor?: string | null;
}

export interface FindStorefrontNetworkTenantsByIdsParams {
  ids: string[];
}

export interface StorefrontBookingResourcePlace {
  tenant_id: string;
  tenant_location_ids: string[];
}

export interface StorefrontNetworkBookingResource {
  id: string;
  key: string;
  slugs: Record<string, string>;
  blocks: Block[];
  categories: CategoryEntry[];
  timezone: string;
  places: StorefrontBookingResourcePlace[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface StorefrontNetworkBookingService {
  id: string;
  key: string;
  slugs: Record<string, string>;
  tenant_id: string;
  blocks: Block[];
  categories: CategoryEntry[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
  status: BookingServiceStatus;
  length: Duration;
  slot_interval: Duration;
  booking_window: BookingWindow;
  self_changes: BookingSelfChanges;
  age: AgeRule;
  tax_category_id: string;
  document_item: DocumentItem;
}

export interface SearchStorefrontNetworkBookingResourcesParams {
  query?: string;
  category_id?: string;
  limit?: number;
  cursor?: string | null;
}

export interface SearchStorefrontNetworkBookingServicesParams {
  query?: string;
  category_id?: string;
  limit?: number;
  cursor?: string | null;
}

export type StorefrontSeller = { type: "none" } | { type: "seller"; name: string; address: PostalAddress };

export type StorefrontSignIn =
  | { type: "phone"; signup: Signup; pin: Pin; birth_date: SignInBirthDate }
  | { type: "email"; signup: Signup; pin: Pin; birth_date: SignInBirthDate };

export interface StorefrontSetup {
  key: string;
  timezone: string;
  languages: string[];
  payment_options: StorefrontPaymentOption[];
  sign_in: StorefrontSignIn[];
  seller: StorefrontSeller;
}

export interface StorefrontMarket {
  id: string;
  key: string;
  currency: Currency;
  tax_mode: TaxMode;
  payment_option_ids: string[];
  blocks: Block[];
  countries: string[];
}

export interface StorefrontLocation {
  id: string;
  key: string;
  address: PostalAddress;
  timezone: string;
  blocks: Block[];
  pickup_point: boolean;
}

export interface FindStorefrontLocationsParams {
  key?: string;
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface FindStorefrontMarketsParams {
  key?: string;
  currency?: Currency;
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface StorefrontGetLocationParams {
  id: string;
}

export interface StorefrontGetMarketParams {
  id: string;
}

export interface StorefrontGetMarketByKeyParams {
  key: string;
}

