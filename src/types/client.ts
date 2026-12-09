import type { Currency, PostalAddress, SortDirection, TaxMode } from "./common";
import type { ClientPaymentOption } from "./payment";
import type { Field } from "./field";
import type { CategoryCondition, Pin, Signup } from "./permission";
import type { CategoryAssignment } from "./content";
import type { BookingSelfChanges, BookingServiceStatus, BookingWindow } from "./product";
import type { DocumentItem } from "./invoice";
import type { Duration, EpochMilliseconds } from "./time";

export interface GetClientTenantByKeyParams {
  apiUrl?: string;
  network_tenant_id: string;
  key: string;
}

export interface GetClientNetworkTenantParams {
  apiUrl?: string;
  network_tenant_id: string;
}

export interface ResolveClientTenantParams {
  apiUrl?: string;
  domain: string;
}

export interface ClientNetworkTenantLocation {
  id: string;
  key: string;
  address: PostalAddress;
  timezone: string;
  fields: Field[];
}

export interface ClientTenantSalesChannel {
  id: string;
  key: string;
  market_ids: string[];
}

export interface ClientTenantMarket {
  id: string;
  key: string;
  currency: Currency;
  countries: string[];
  fields: Field[];
}

export interface ClientNetworkTenant {
  tenant_id: string;
  network_tenant_id: string | null;
  key: string;
  categories: CategoryAssignment[];
  locations: ClientNetworkTenantLocation[];
  sales_channels: ClientTenantSalesChannel[];
  markets: ClientTenantMarket[];
}

export interface SearchClientNetworkTenantsParams {
  network_tenant_id: string;
  query?: string;
  city?: string;
  category_ids?: string[];
  limit?: number;
  cursor?: string | null;
}

export interface FindClientNetworkTenantsByIdsParams {
  network_tenant_id: string;
  ids: string[];
}

export interface ClientBookingResourcePlace {
  tenant_id: string;
  tenant_location_ids: string[];
}

export interface ClientNetworkBookingResource {
  id: string;
  key: string;
  slugs: Record<string, string>;
  fields: Field[];
  categories: CategoryAssignment[];
  timezone: string;
  places: ClientBookingResourcePlace[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface ClientNetworkBookingService {
  id: string;
  key: string;
  slugs: Record<string, string>;
  tenant_id: string;
  fields: Field[];
  categories: CategoryAssignment[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
  status: BookingServiceStatus;
  length: Duration;
  slot_interval: Duration;
  booking_window: BookingWindow;
  self_changes: BookingSelfChanges;
  conditions: CategoryCondition[];
  collection_id: string | null;
  tax_category_id: string;
  document_item: DocumentItem;
}

export interface SearchClientNetworkBookingResourcesParams {
  network_tenant_id: string;
  query?: string;
  category_id?: string;
  limit?: number;
  cursor?: string | null;
}

export interface SearchClientNetworkBookingServicesParams {
  network_tenant_id: string;
  query?: string;
  category_id?: string;
  limit?: number;
  cursor?: string | null;
}

export type ClientSeller = { type: "none" } | { type: "seller"; name: string; address: PostalAddress };

export type ClientSignIn =
  | { type: "phone"; signup: Signup; pin: Pin }
  | { type: "email"; signup: Signup; pin: Pin };

export interface ClientSetup {
  key: string;
  timezone: string;
  languages: string[];
  payment_options: ClientPaymentOption[];
  sign_in: ClientSignIn[];
  seller: ClientSeller;
}

export interface ClientMarket {
  id: string;
  key: string;
  currency: Currency;
  tax_mode: TaxMode;
  payment_option_ids: string[];
  fields: Field[];
  countries: string[];
}

export interface ClientLocation {
  id: string;
  key: string;
  address: PostalAddress;
  timezone: string;
  fields: Field[];
  pickup_point: boolean;
}

export interface FindClientLocationsParams {
  tenant_id: string;
  key?: string;
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface FindClientMarketsParams {
  tenant_id: string;
  key?: string;
  currency?: Currency;
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface ClientGetLocationParams {
  tenant_id: string;
  id: string;
}

export interface ClientGetMarketParams {
  tenant_id: string;
  id: string;
}

export interface ClientGetMarketByKeyParams {
  tenant_id: string;
  key: string;
}
