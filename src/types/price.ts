import type { EpochMilliseconds } from "./time";
import type { Currency, Money, SortDirection, TaxMode } from "./common";
import type { IndexRecordQuery } from "./lookup";
import type { RecurringCadence } from "./accessOffering";
import type { CheckoutMode } from "./permission";

export type { OneTimeStay, RecurringCadence, RecurringInterval, SubscriptionStay } from "./accessOffering";

export type PriceListStatus = { type: "active" } | { type: "archived" };

export type PriceChoice =
  | { type: "product_variant"; variant_id: string }
  | { type: "booking_offering"; booking_offering_id: string }
  | { type: "access_plan"; access_plan_id: string };

export type PriceListStatusName = PriceListStatus["type"];

export interface PriceList {
  id: string;
  space_id: string;
  key: string;
  status: PriceListStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface FindPriceListsParams {
  space_id: string;
  key?: string;
  status?: PriceListStatusName;
  sort_field?: "key" | "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface PriceListFindParams extends FindPriceListsParams {
  index: string;
}

export interface GetPriceListParams {
  space_id: string;
  id: string;
}

export interface GetPriceListByKeyParams {
  space_id: string;
  key: string;
}

export interface CreatePriceListParams {
  space_id: string;
  id: string;
  key: string;
  status: PriceListStatus;
}

export interface UpdatePriceListParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key: string;
  status: PriceListStatus;
}

export interface DeletePriceListParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export type PriceStatus = { type: "active" } | { type: "archived" };

export type PriceStatusName = PriceStatus["type"];

export type AccessBilling = { type: "never" } | { type: "every"; cadence: RecurringCadence };

export type PriceTarget =
  | { type: "product_variant"; product_id: string; variant_id: string }
  | { type: "booking_offering_per_guest"; booking_offering_id: string }
  | { type: "booking_offering_per_visit"; booking_offering_id: string }
  | { type: "access_plan"; access_offering_id: string; access_plan_id: string };

export type PriceTargetType = PriceTarget["type"];

export type BookingPriceUnit = { type: "per_guest" } | { type: "per_visit" };

export type PriceComparison = { type: "none" } | { type: "compare_at"; amount: number };

export interface PriceBreak {
  min_quantity: number;
  amount: number;
  compare_at: PriceComparison;
}

export type VolumePricing =
  | { type: "flat"; amount: number; compare_at: PriceComparison }
  | { type: "volume"; amount: number; compare_at: PriceComparison; breaks: PriceBreak[] };

export type ProductDeposit =
  | { type: "full" }
  | { type: "percentage"; basis_points: number }
  | { type: "fixed_per_unit"; amount: number }
  | { type: "fixed_per_line"; amount: number };

export type PerGuestDeposit =
  | { type: "full" }
  | { type: "percentage"; basis_points: number }
  | { type: "fixed_per_guest"; amount: number }
  | { type: "fixed_per_booking"; amount: number };

export type BookingVisitDeposit =
  | { type: "full" }
  | { type: "percentage"; basis_points: number }
  | { type: "fixed"; amount: number };

export type LowestBefore = { type: "none" } | { type: "amount"; amount: number };

export type ProductPriceChange =
  | {
      type: "amount";
      effective_at: EpochMilliseconds;
      amount: number;
      compare_at: PriceComparison;
      breaks: PriceBreak[];
      deposit: ProductDeposit;
    }
  | { type: "end"; effective_at: EpochMilliseconds };

export type PerGuestPriceChange =
  | {
      type: "amount";
      effective_at: EpochMilliseconds;
      amount: number;
      compare_at: PriceComparison;
      breaks: PriceBreak[];
      deposit: PerGuestDeposit;
    }
  | { type: "end"; effective_at: EpochMilliseconds };

export type BookingVisitPriceChange =
  | {
      type: "amount";
      effective_at: EpochMilliseconds;
      amount: number;
      compare_at: PriceComparison;
      deposit: BookingVisitDeposit;
    }
  | { type: "end"; effective_at: EpochMilliseconds };

export type AccessPlanPriceChange =
  | {
      type: "amount";
      effective_at: EpochMilliseconds;
      amount: number;
      compare_at: PriceComparison;
    }
  | { type: "end"; effective_at: EpochMilliseconds };

export type PriceType =
  | {
      type: "product_variant";
      product_id: string;
      variant_id: string;
      changes: ProductPriceChange[];
    }
  | {
      type: "booking_offering_per_guest";
      booking_offering_id: string;
      changes: PerGuestPriceChange[];
    }
  | {
      type: "booking_offering_per_visit";
      booking_offering_id: string;
      changes: BookingVisitPriceChange[];
    }
  | {
      type: "access_plan";
      access_offering_id: string;
      access_plan_id: string;
      changes: AccessPlanPriceChange[];
    };

export type PriceTypeName = PriceType["type"];

export interface Price {
  id: string;
  space_id: string;
  price_list_id: string;
  market_id: string;
  type: PriceType;
  status: PriceStatus;
  position: number;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type AcceptedPrice =
  | { type: "listed"; price_id: string }
  | { type: "offer"; price_id: string };

export type CatalogAccessLevel =
  | { type: "browse" }
  | { type: "see_prices" }
  | { type: "buy"; mode: CheckoutMode };

export type BookingDeposit =
  | { type: "full" }
  | { type: "percentage"; basis_points: number }
  | { type: "fixed_per_guest"; amount: number }
  | { type: "fixed_per_booking"; amount: number };

export interface StorefrontPrice {
  level: CatalogAccessLevel;
  price_list_id: string;
  price_id: string;
  tax_mode: TaxMode;
  unit_price: Money;
  compare_at: number | null;
  lowest_before: LowestBefore;
  priced_at: EpochMilliseconds;
}

export interface StorefrontProductPrice extends StorefrontPrice {
  breaks: PriceBreak[];
  deposit: ProductDeposit;
}

export interface StorefrontBookingPrice extends StorefrontPrice {
  breaks: PriceBreak[];
  deposit: BookingDeposit;
}

export type PriceParentFilter =
  | { type: "product"; product_id: string }
  | { type: "booking_service"; booking_service_id: string }
  | { type: "access_offering"; access_offering_id: string };

export interface FindPricesParams {
  space_id: string;
  price_list_id?: string;
  market_id?: string;
  parent?: PriceParentFilter;
  limit?: number;
  cursor?: string | null;
}

export interface GetPriceParams {
  space_id: string;
  id: string;
}

export interface GetPriceByTargetParams {
  space_id: string;
  market_id: string;
  price_list_id: string;
  target: PriceTarget;
}

export interface CreatePriceParams {
  space_id: string;
  id: string;
  price_list_id: string;
  market_id: string;
  type: PriceType;
  status: PriceStatus;
  position: number;
}

export interface UpdatePriceParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  type: PriceType;
  status: PriceStatus;
  position: number;
}

export interface DeletePriceParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export type PriceBatchOperation =
  | { type: "create"; price: Omit<CreatePriceParams, "space_id"> }
  | { type: "update"; price: Omit<UpdatePriceParams, "space_id"> }
  | ({ type: "delete" } & Omit<DeletePriceParams, "space_id">);

export interface BatchPricesParams {
  space_id: string;
  operations: PriceBatchOperation[];
}

export type PriceBatchItemResult =
  | { type: "saved"; price: Price }
  | { type: "deleted"; id: string; deleted: boolean };

export interface CopyPricesParams {
  space_id: string;
  source_market_id: string;
  source_price_list_id: string;
  target_market_id: string;
  target_price_list_id: string;
  cursor?: string | null;
}

export interface PriceCopyResult {
  copied: number;
  skipped: number;
  skipped_archived: number;
  cursor: string | null;
}

export type CatalogItemRecordType = "product" | "booking_service";

export type CatalogItemRef =
  | { type: "product"; product_id: string }
  | { type: "booking_service"; booking_service_id: string };

export type CatalogItemType = CatalogItemRef["type"];

export type CatalogPriceBasis =
  | { type: "product_unit" }
  | { type: "booking_per_guest" }
  | { type: "booking_per_visit" };

export interface CatalogPriceSummary {
  basis: CatalogPriceBasis;
  min_amount: number;
  max_amount: number;
  price_count: number;
  matching_min_amount?: number;
}

export type CatalogSort = "position" | "starting_price";

export interface CatalogPriceFilter {
  min_amount?: number | null;
  max_amount?: number | null;
}

export interface CatalogItem {
  level: CatalogAccessLevel;
  id: string;
  space_id: string;
  market_id: string;
  price_list_id: string;
  type: CatalogItemRecordType;
  item: CatalogItemRef;
  currency: Currency;
  sort_position: number;
  price_summaries: CatalogPriceSummary[];
}

export type CatalogPriceListLevel = CatalogAccessLevel;

export interface CatalogAccessPriceList {
  price_list_id: string;
  key: string;
  item_type: CatalogItemType;
  level: CatalogPriceListLevel;
}

export interface CatalogAccess {
  space_id: string;
  market_id: string;
  sales_channel_id: string;
  browse: CatalogItemType[];
  price_lists: CatalogAccessPriceList[];
}

export interface CatalogContext {
  space_id: string;
  sales_channel_id: string;
  market_id?: string;
  price_list_id?: string;
  company_id?: string;
  company_location_id?: string;
}

export interface CatalogReadOptions extends CatalogContext {
  include_price?: boolean;
}

export interface GetCatalogAccessParams {
  space_id: string;
  sales_channel_id: string;
  market_id?: string;
  company_id?: string;
  company_location_id?: string;
}

type CatalogQueryMode =
  | { mode?: never; sort?: CatalogSort; direction?: SortDirection }
  | { mode: "keyword"; query: string; sort?: CatalogSort; direction?: SortDirection }
  | { mode: "semantic" | "hybrid"; query: string; sort?: never; direction?: never };

type CatalogQueryParamsBase = {
  company_id?: string;
  company_location_id?: string;
  include_price?: boolean;
  buy_only?: boolean;
  types?: CatalogItemRecordType[];
  records?: IndexRecordQuery[];
  choices?: IndexRecordQuery[];
  price?: CatalogPriceFilter;
  price_basis?: CatalogPriceBasis;
  query?: string;
  limit?: number;
  cursor?: string | null;
  space_id?: never;
  values?: never;
};

export type CatalogQueryParams = CatalogQueryParamsBase & CatalogQueryMode;

export type CatalogFindParams = {
  space_id: string;
  index: string;
} & Omit<CatalogQueryParamsBase, "space_id"> & CatalogQueryMode;
