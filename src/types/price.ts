import type { EpochMilliseconds } from "./time";
import type { Currency, Money, Schedule, SortDirection } from "./common";
import type { CategoryAssignment } from "./content";
import type { Field } from "./field";
import type { DocumentItem } from "./invoice";
import type { CheckoutMode } from "./permission";
import type {
  RecurringCadence,
  SubscriptionStay,
} from "./roleGroup";

export type { BillingInterval, RecurringCadence, SubscriptionStay, StayEnd } from "./roleGroup";

export type PriceStatus = { type: "active" } | { type: "archived" };

export type PriceStatusName = PriceStatus["type"];

export type RoleBilling = { type: "never" } | { type: "every"; cadence: RecurringCadence };

export type SubscriptionFeeTax =
  | { type: "none" }
  | { type: "direct"; tax_category_id: string; document_item: DocumentItem };

export type PriceTarget =
  | { type: "product_variant"; product_id: string; variant_id: string }
  | { type: "booking_offering"; booking_service_id: string; offering_id: string }
  | {
      type: "role";
      role_group_id: string;
      role_id: string;
      billing: RoleBilling;
      stay: SubscriptionStay;
      fee_tax: SubscriptionFeeTax;
    };

export type PriceTargetType = PriceTarget["type"];

export type PriceComparison = { type: "none" } | { type: "compare_at"; amount: number };

export interface PriceChange {
  effective_at: EpochMilliseconds;
  price: Money;
  comparison: PriceComparison;
}

export interface Price {
  id: string;
  tenant_id: string;
  tier: string;
  market_id: string;
  target: PriceTarget;
  amount: number;
  compare_at: PriceComparison;
  changes: PriceChange[];
  schedule: Schedule;
  status: PriceStatus;
  position: number;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface PriceRef {
  price_id: string;
}

export type AcceptedPrice =
  | { type: "listed"; price: PriceRef }
  | { type: "offer"; price: PriceRef };

export interface ClientPrice {
  id: string;
  tier: string;
  market_id: string;
  target: PriceTarget;
  unit_price: Money;
  compare_at_amount: number | null;
}

export interface FindPricesParams {
  tenant_id: string;
  tier?: string;
  market_id?: string;
  target_type?: PriceTargetType;
  product_id?: string;
  variant_id?: string;
  booking_service_id?: string;
  offering_id?: string;
  role_group_id?: string;
  role_id?: string;
  status?: PriceStatusName;
  sort_field?: "position" | "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface GetPriceParams {
  tenant_id: string;
  id: string;
}

export interface CreatePriceParams {
  tenant_id: string;
  id: string;
  tier: string;
  market_id: string;
  target: PriceTarget;
  amount: number;
  compare_at: PriceComparison;
  changes?: PriceChange[];
  schedule: Schedule;
  status: PriceStatus;
  position: number;
}

export interface UpdatePriceParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  tier: string;
  market_id: string;
  target: PriceTarget;
  amount: number;
  compare_at: PriceComparison;
  changes?: PriceChange[];
  schedule: Schedule;
  status: PriceStatus;
  position: number;
}

export interface DeletePriceParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export type PriceBatchOperation =
  | ({ type: "create" } & Omit<CreatePriceParams, "tenant_id">)
  | ({ type: "update" } & Omit<UpdatePriceParams, "tenant_id">)
  | ({ type: "delete" } & Omit<DeletePriceParams, "tenant_id">);

export interface BatchPricesParams {
  tenant_id: string;
  operations: PriceBatchOperation[];
}

export interface BatchPricesResult {
  created: Price[];
  updated: Price[];
  deleted: string[];
}

export type PriceCopyScope =
  | { type: "all" }
  | { type: "ids"; price_ids: string[] }
  | { type: "products"; product_ids: string[] }
  | { type: "booking_services"; booking_service_ids: string[] }
  | { type: "roles"; role_ids: string[] };

export interface CopyPricesParams {
  tenant_id: string;
  from_tier: string;
  from_market_id: string;
  to_tier: string;
  to_market_id: string;
  scope?: PriceCopyScope;
  factor?: number;
}

export interface PriceCopyResult {
  copied: number;
  skipped: number;
  prices: Price[];
}

export type CatalogItemRef =
  | { type: "product"; product_id: string }
  | { type: "booking_service"; booking_service_id: string }
  | { type: "role"; role_group_id: string; role_id: string };

export type CatalogItemType = CatalogItemRef["type"];

export type CatalogPriceBasis =
  | { type: "product_variant" }
  | { type: "booking_offering" }
  | { type: "role_one_time" }
  | { type: "role_every"; cadence: RecurringCadence };

export interface CatalogPriceSummary {
  basis: CatalogPriceBasis;
  min_amount: number;
  max_amount: number;
  price_count: number;
}

export interface CatalogRoleDefinition {
  role_group_id: string;
  role_id: string;
  key: string;
  slugs: Record<string, string>;
  fields: Field[];
  categories: CategoryAssignment[];
}

export interface CatalogItem {
  id: string;
  key: string;
  slugs: Record<string, string>;
  fields: Field[];
  categories: CategoryAssignment[];
  item: CatalogItemRef;
  currency: Currency;
  tier: string | null;
  market_id: string;
  eligible: boolean;
  sort_position: number;
  role: CatalogRoleDefinition | null;
  price_summary: CatalogPriceSummary | null;
  price: ClientPrice | null;
}

export interface CatalogAccessTier {
  tier: string;
  market_ids: string[];
}

export type CatalogAccessLevel =
  | { type: "none" }
  | { type: "browse" }
  | { type: "see_prices" }
  | { type: "buy"; mode: CheckoutMode };

export interface CatalogAccess {
  level: CatalogAccessLevel;
  default_tier: string | null;
  tiers: string[];
  market_ids: string[];
  role_group_ids: string[];
}

export interface CatalogContext {
  tenant_id: string;
  sales_channel_id: string;
  market_id?: string;
  tier?: string;
  language?: string;
  company_id?: string;
  company_location_id?: string;
}

export interface CatalogReadOptions extends CatalogContext {
  include_price?: boolean;
}

export interface GetClientCatalogAccessParams {
  tenant_id: string;
  sales_channel_id: string;
  market_id?: string;
  tier?: string;
  company_id?: string;
  company_location_id?: string;
}

export type CatalogItemSelection = "all" | "products" | "booking_services";

export interface FindClientCatalogItemsParams extends CatalogReadOptions {
  selection?: CatalogItemSelection;
  query?: string;
  category_id?: string;
  role_group_id?: string;
  eligible_only?: boolean;
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface GetClientCatalogItemByParentParams extends CatalogContext {
  item: CatalogItemRef;
}

export interface FindClientPricesParams extends CatalogReadOptions {
  target_type?: PriceTargetType;
  product_id?: string;
  variant_id?: string;
  booking_service_id?: string;
  offering_id?: string;
  role_group_id?: string;
  role_id?: string;
  limit?: number;
  cursor?: string | null;
}
