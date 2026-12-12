import type { EpochMilliseconds } from "./time";
import type { Currency, Money, Schedule, SortDirection, TaxMode } from "./common";
import type { RecordQuery } from "./content";
import type { FieldQuery } from "./field";
import type { DocumentItem } from "./invoice";
import type { CatalogLevel, CatalogTargets } from "./roleGroup";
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
  tier: string;
  price_id: string;
  tax_mode: TaxMode;
  unit_price: Money;
  compare_at: number | null;
  priced_at: EpochMilliseconds;
}

export type PriceParentFilter =
  | { type: "product"; product_id: string }
  | { type: "booking_service"; booking_service_id: string }
  | { type: "role_group"; role_group_id: string };

export interface FindPricesParams {
  tenant_id: string;
  tier?: string;
  market_id?: string;
  parent?: PriceParentFilter;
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
  changes: PriceChange[];
  schedule: Schedule;
  status: PriceStatus;
  position: number;
}

export interface UpdatePriceParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  amount: number;
  compare_at: PriceComparison;
  changes: PriceChange[];
  schedule: Schedule;
  status: PriceStatus;
  position: number;
}

export interface DeletePriceParams {
  tenant_id: string;
  id: string;
}

export type PriceBatchOperation =
  | ({ type: "create" } & Omit<CreatePriceParams, "tenant_id">)
  | ({ type: "update" } & Omit<UpdatePriceParams, "tenant_id">)
  | { type: "delete"; id: string };

export interface BatchPricesParams {
  tenant_id: string;
  operations: PriceBatchOperation[];
}

export type PriceBatchItemResult =
  | ({ type: "saved" } & Price)
  | { type: "deleted"; id: string; deleted: boolean };

export interface CopyPricesParams {
  tenant_id: string;
  source_market_id: string;
  source_tier: string;
  target_market_id: string;
  target_tier: string;
  cursor?: string | null;
}

export interface PriceCopyResult {
  copied: number;
  skipped: number;
  cursor: string | null;
}

export type CatalogItemRecordType = "product" | "booking_service";

export type CatalogItemRef =
  | { type: "product"; product_id: string }
  | { type: "booking_service"; booking_service_id: string };

export type CatalogItemType = CatalogItemRef["type"];

export type CatalogPriceBasis =
  | { type: "product_unit" }
  | { type: "booking_offering" }
  | { type: "role_one_time" }
  | { type: "role_every"; cadence: RecurringCadence };

export interface CatalogPriceSummary {
  basis: CatalogPriceBasis;
  min_amount: number;
  max_amount: number;
  price_count: number;
}

export type CatalogSort = "position" | "starting_price";

export interface CatalogPriceFilter {
  min_amount?: number | null;
  max_amount?: number | null;
}

export interface CatalogItemsSelection {
  types: CatalogItemRecordType[];
  records: RecordQuery[];
  fields: FieldQuery[];
  price?: CatalogPriceFilter | null;
  price_basis?: CatalogPriceBasis | null;
  text?: string | null;
  sort?: CatalogSort;
  direction?: SortDirection;
}

export interface CatalogItem {
  id: string;
  tenant_id: string;
  market_id: string;
  tier: string;
  type: CatalogItemRecordType;
  item: CatalogItemRef;
  currency: Currency;
  sort_position: number;
  price_summary: CatalogPriceSummary | null;
}

export interface CatalogAccessTier {
  tier: string;
  level: CatalogLevel;
  targets: CatalogTargets;
}

export interface CatalogAccess {
  tenant_id: string;
  market_id: string;
  sales_channel_id: string;
  tiers: CatalogAccessTier[];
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
  language?: string;
  company_id?: string;
  company_location_id?: string;
}

export interface FindClientCatalogItemsParams {
  tenant_id: string;
  sales_channel_id: string;
  market_id?: string;
  language?: string;
  tier: string;
  company_id?: string;
  company_location_id?: string;
  include_price?: boolean;
  selection?: CatalogItemsSelection;
  limit?: number;
  cursor?: string | null;
}
