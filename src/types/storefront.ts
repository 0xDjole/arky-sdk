import type { Currency, PostalAddress, SortDirection, TaxMode } from "./common";
import type { StorefrontPaymentOption } from "./payment";
import type { Block } from "./block";
import type { CategoryEntry } from "./content";
import type { Pin, Signup } from "./permission";

export interface GetStorefrontTenantByKeyParams {
  apiUrl?: string;
  network_id: string;
  key: string;
}

export interface StorefrontNetworkTenantLocation {
  id: string;
  key: string;
  address: PostalAddress;
  timezone: string;
}

export interface StorefrontNetworkTenant {
  tenant_id: string;
  key: string;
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

export type StorefrontSignIn =
  | { type: "phone"; signup: Signup; pin: Pin }
  | { type: "email"; signup: Signup; pin: Pin };

export interface StorefrontSetup {
  key: string;
  network_id: string;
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

