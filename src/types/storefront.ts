import type { Currency, PostalAddress, SortDirection, TaxMode } from "./common";
import type { StorefrontPaymentOption } from "./payment";
import type { Block } from "./block";
import type { CategoryEntry } from "./content";

export type StorefrontUserSignIn =
  | { type: "tenant" }
  | { type: "network"; network_id: string }
  | { type: "tenant_and_network"; network_id: string };

export interface StorefrontResolved {
  tenant_id: string;
}

export interface ResolveStorefrontParams {
  apiUrl?: string;
  hostname: string;
}

export interface StorefrontNetworkTenantLocation {
  id: string;
  key: string;
  address: PostalAddress;
  timezone: string;
}

export interface StorefrontNetworkTenant {
  tenant_id: string;
  name: string;
  booking_url: string | null;
  locations: StorefrontNetworkTenantLocation[];
}

export interface SearchStorefrontNetworkTenantsParams {
  query?: string;
  city?: string;
  category_ids?: string[];
  limit?: number;
  cursor?: string | null;
}

export interface StorefrontNetworkProduct {
  id: string;
  tenant_id: string;
  key: string;
  slugs: Record<string, string>;
  blocks: Block[];
  categories: CategoryEntry[];
}

export interface FindStorefrontNetworkProductsParams {
  category_id: string;
  limit?: number;
  cursor?: string | null;
}

export type StorefrontSeller = { type: "none" } | { type: "seller"; name: string; address: PostalAddress };

export type StorefrontBotCheck = { type: "none" } | { type: "turnstile"; site_key: string };

export interface StorefrontSetup {
  name: string;
  timezone: string;
  languages: string[];
  payment_options: StorefrontPaymentOption[];
  user_sign_in: StorefrontUserSignIn;
  seller: StorefrontSeller;
  bot_check: StorefrontBotCheck;
}

export interface StorefrontMarket {
  id: string;
  key: string;
  currency: Currency;
  tax_mode: TaxMode;
  payment_option_ids: string[];
}

export interface StorefrontLocation {
  id: string;
  key: string;
  address: PostalAddress;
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

