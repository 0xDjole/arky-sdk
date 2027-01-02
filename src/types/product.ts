import type { CalendarDate, Duration, EpochMilliseconds } from "./time";
import type {
  Barcode,
  CompanyPartyQuery,
  Money,
  OptionalText,
  PaginatedResponse,
  SortDirection,
  TimeRange,
  WithoutStock,
} from "./common";
import type { MediaType } from "./content";
import type {
  BookingPriceUnit,
  CatalogContext,
  CatalogReadOptions,
  StorefrontBookingPrice,
  StorefrontProductPrice,
  PriceStatus,
  ProductPriceChange,
} from "./price";
import type {
  BookingResourceQueryParams,
  BookingServiceQueryParams,
  ProductQueryParams,
  StorefrontBookingResourceQueryParams,
  StorefrontBookingServiceQueryParams,
} from "./lookup";
import type { DocumentItem } from "./invoice";
import type { PermissionAction } from "./permission";
import type { ApiErrorResponse } from "./apiError";

export type ProductStatus =
  | { type: "active" }
  | { type: "draft" }
  | { type: "archived" };

export type ProductEditableStatus = ProductStatus;

export interface Product {
  id: string;
  space_id: string;
  key: string;
  position: number;
  status: ProductStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface ProductReference {
  id: string;
  key: string;
}

export interface InventoryRequirement {
  inventory_item_id: string;
  quantity: number;
}

export type ProductFulfillment =
  | { type: "none" }
  | { type: "digital"; media_ids: string[] }
  | {
      type: "physical";
      shipping_profile_id: string;
      inventory_requirements: InventoryRequirement[];
      without_stock: WithoutStock;
    }
  | {
      type: "physical_grams";
      shipping_profile_id: string;
      inventory_requirements: InventoryRequirement[];
      without_stock: WithoutStock;
      grams_per_unit: number;
    }
  | {
      type: "physical_millilitres";
      shipping_profile_id: string;
      inventory_requirements: InventoryRequirement[];
      without_stock: WithoutStock;
      millilitres_per_unit: number;
    };

export type ProductVariantStatus =
  | { type: "active" }
  | { type: "draft" }
  | { type: "archived" };

export type ProductVariantEditableStatus = ProductVariantStatus;

export interface ProductVariant {
  id: string;
  space_id: string;
  product_id: string;
  key: string;
  sku: OptionalText;
  barcodes: Barcode[];
  fulfillment: ProductFulfillment;
  tax_category_id: string;
  document_item: DocumentItem;
  position: number;
  status: ProductVariantStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type BookingServiceStatus =
  | { type: "draft" }
  | { type: "active" }
  | { type: "archived" };

export type BookingServiceEditableStatus = BookingServiceStatus;

export interface BookingService {
  id: string;
  space_id: string;
  key: string;
  position: number;
  status: BookingServiceStatus;
  tax_category_id: string;
  document_item: DocumentItem;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
  access: PermissionAction;
}

export type Weekday =
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday";

export interface WorkingWindow {
  from: Duration;
  to: Duration;
}

export type WorkingHours =
  | { type: "weekday"; weekday: Weekday; windows: WorkingWindow[] }
  | { type: "day"; day: CalendarDate; windows: WorkingWindow[] }
  | { type: "day_closed"; day: CalendarDate };

export type WeeklyHours = WorkingHours[];

export type BookingResourceHours =
  | { type: "weekday"; weekday: Weekday; location_id: string; windows: WorkingWindow[] }
  | { type: "day"; day: CalendarDate; location_id: string; windows: WorkingWindow[] }
  | { type: "day_closed"; day: CalendarDate; location_id: string };

export interface BookingResourceDayHours {
  location_id: string;
  windows: WorkingWindow[];
}

export type BookingResourceType = { type: "general" } | { type: "identity"; identity_id: string };

export type BookingResourceDailyLimit =
  | { type: "service"; space_id: string; booking_service_id: string; bookings: number }
  | { type: "all_services"; space_id: string; bookings: number };

export type BookingResourceDailyLimitInput =
  | { type: "service"; booking_service_id: string; bookings: number }
  | { type: "all_services"; bookings: number };

export interface BookingResourceTimeOff {
  interval: TimeRange;
}

export interface BookingResourceSchedule {
  timezone: string;
  hours: BookingResourceHours[];
  time_off: BookingResourceTimeOff[];
  daily_limits: BookingResourceDailyLimit[];
}

export type BookingResourceCapacity =
  | { type: "hard"; units: number }
  | { type: "overbookable"; units: number };

export type BookingWindow =
  | { type: "no_advance_limit"; closes_before_start: Duration }
  | { type: "advance_limit"; opens_before_start: Duration; closes_before_start: Duration };

export type BookingOfferingHours = { type: "all" } | { type: "only"; hours: WeeklyHours };

export type BookingOfferingLocations =
  | { type: "all" }
  | { type: "ids"; location_ids: string[] }
  | { type: "elsewhere"; location_id: string };

export type HierarchyField = { type: "none" } | { type: "parent_field"; parent_field_id: string };

export type BookingOfferingCandidates =
  | { type: "ids"; booking_resource_ids: string[] }
  | {
      type: "by_record";
      collection_id: string;
      resource_field_id: string;
      classification_field_id: string;
      record_id: string;
      hierarchy: HierarchyField;
    };

export type BookingResourceDemand = { type: "per_guest" } | { type: "fixed"; units: number };

export type BookingOfferingTime =
  | { type: "fixed"; from: Duration; to: Duration }
  | { type: "until_service_end"; from: Duration; offset: Duration }
  | { type: "until_visit_end"; from: Duration; offset: Duration };

export type BookingAddonAnchor =
  | { type: "visit_start" }
  | { type: "main_start" }
  | { type: "main_end" }
  | { type: "visit_end" };

export interface BookingAddonTiming {
  anchor: BookingAddonAnchor;
  offset: Duration;
}

export type BookingOfferingRuleType =
  | {
      type: "resource";
      candidates: BookingOfferingCandidates;
      demand: BookingResourceDemand;
      times: BookingOfferingTime[];
    }
  | {
      type: "addon";
      booking_offering_ids: string[];
      timing: BookingAddonTiming;
    };

export interface BookingOfferingRule {
  id: string;
  space_id: string;
  booking_offering_id: string;
  position: number;
  required: boolean;
  type: BookingOfferingRuleType;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type BookingOfferingRuleInput = Pick<BookingOfferingRule, "id" | "required" | "type">;

export interface BookingOfferingHolds {
  party_confirms_within: Duration;
  prepared_cart_confirms_within: Duration;
  pays_within: Duration;
  max_per_identity: number;
}

export type BookingOfferingStatus =
  | { type: "draft" }
  | { type: "active" }
  | { type: "archived" };

export type BookingOfferingEditableStatus = BookingOfferingStatus;

export type BookingOfferingType =
  | { type: "regular"; length: Duration; holds: BookingOfferingHolds; slot_interval: Duration }
  | { type: "addon"; length: Duration };

export type StorefrontBookingOfferingType = { type: "regular"; length: Duration; slot_interval: Duration };

export interface BookingOffering {
  id: string;
  space_id: string;
  key: string;
  position: number;
  booking_service_id: string;
  type: BookingOfferingType;
  locations: BookingOfferingLocations;
  hours: BookingOfferingHours;
  booking_window: BookingWindow;
  rules: BookingOfferingRule[];
  status: BookingOfferingStatus;
  updated_at: EpochMilliseconds;
}

export interface BookingResourcePick {
  rule_id: string;
  booking_resource_id: string;
}

export type BookingPick =
  | { type: "resource"; rule_id: string; booking_resource_id: string }
  | { type: "offering"; rule_id: string; booking_offering_id: string; resources: BookingResourcePick[] };

export type BookingResourceStatus =
  | { type: "draft" }
  | { type: "active" }
  | { type: "archived" }
  | { type: "deleting" };

export type BookingResourceEditableStatus = Exclude<BookingResourceStatus, { type: "deleting" }>;

export interface AffectedBookingVisit {
  order_line_id: string;
  location_id: string;
  from: EpochMilliseconds;
  to: EpochMilliseconds;
}

export interface BookingResource {
  id: string;
  space_id: string;
  key: string;
  position: number;
  type: BookingResourceType;
  status: BookingResourceStatus;
  capacity: BookingResourceCapacity;
  schedule: BookingResourceSchedule;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
  access: PermissionAction;
  affected_visits?: AffectedBookingVisit[];
}

export interface ProductVariantFile {
  id: string;
  file_name: string;
  type: MediaType;
  created_at: EpochMilliseconds;
}

export interface FindProductVariantFilesParams {
  space_id: string;
  id: string;
}

export interface GetProductVariantFileParams {
  space_id: string;
  id: string;
  media_id: string;
}

export interface StorefrontProduct {
  id: string;
  key: string;
}

export type StorefrontVariantFulfillment =
  | { type: "none" }
  | { type: "digital" }
  | { type: "physical"; without_stock: WithoutStock };

export interface StorefrontProductVariant {
  id: string;
  product_id: string;
  key: string;
  sku: OptionalText;
  barcodes: Barcode[];
  position: number;
  fulfillment: StorefrontVariantFulfillment;
  in_stock: boolean;
  status: ProductVariantStatus;
  price: StorefrontProductPrice | null;
}

export type StorefrontBookingService = Omit<BookingService, "access">;

export type StorefrontBookingOffering = Omit<BookingOffering, "type"> & {
  type: StorefrontBookingOfferingType;
  price: StorefrontBookingPrice | null;
  price_unit: BookingPriceUnit | null;
};

export interface StorefrontBookingResource {
  id: string;
  key: string;
  position: number;
  type: BookingResourceType["type"];
  status: BookingResourceStatus;
  capacity: BookingResourceCapacity;
  schedule: Omit<BookingResourceSchedule, "time_off" | "daily_limits">;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface BookingSlotSelection {
  guests?: number;
  booking_offering_id?: string | null;
  picks?: BookingPick[];
}

export interface BookingPlanResource {
  rule_id: string;
  booking_resource_id: string;
  units: number;
  intervals: TimeRange[];
}

export interface BookingPlanAddon {
  rule_id: string;
  booking_offering_id: string;
  booking_service_id: string;
  tax_category_id: string;
  document_item: DocumentItem;
  interval: TimeRange;
  resources: BookingPlanResource[];
}

export interface BookingPlan {
  booking_offering_id: string;
  booking_service_id: string;
  location_id: string;
  timezone: string;
  interval: TimeRange;
  visit_end: EpochMilliseconds;
  resources: BookingPlanResource[];
  addons: BookingPlanAddon[];
  spots: number;
}

export interface AvailabilityResource {
  rule_id: string;
  booking_resource_id: string;
  resource_key: string;
  units: number;
  intervals: TimeRange[];
}

export interface AvailabilityAddon {
  rule_id: string;
  booking_offering_id: string;
  booking_service_id: string;
  service_key: string;
  interval: TimeRange;
  resources: AvailabilityResource[];
  amount: number | null;
}

export interface AvailabilitySlot {
  from: EpochMilliseconds;
  to: EpochMilliseconds;
  spots: number;
  interval: TimeRange;
  resources: AvailabilityResource[];
  addons: AvailabilityAddon[];
  picks: BookingPick[];
  service_subtotal?: Money;
}

export interface DaySlots {
  date: CalendarDate;
  slots: AvailabilitySlot[];
}

export interface BookingResourceAvailability {
  booking_offering_id: string;
  location_id: string;
  booking_resource_id: string;
  resource_key: string;
  timezone: string;
  days: DaySlots[];
}

export interface AvailabilityResponse {
  from: EpochMilliseconds;
  to: EpochMilliseconds;
  booking_resources: BookingResourceAvailability[];
  cursor: string | null;
}

export interface LibraryItem {
  product_id: string;
  product_key: string;
}

export interface DigitalLibraryFile {
  id: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  download_reference: string;
}

export interface LibraryProduct {
  product_id: string;
  presentation: LibraryItem | null;
  assets: PaginatedResponse<DigitalLibraryFile>;
}

export interface DigitalDownload {
  url: string;
  expires_at: EpochMilliseconds;
  file_name: string;
  mime_type: string;
}

export interface GetProductParams {
  space_id: string;
  id: string;
}

export interface GetProductByKeyParams {
  space_id: string;
  key: string;
}

export interface CreateProductParams {
  space_id: string;
  id: string;
  key: string;
  position: number;
  status: ProductEditableStatus;
}

export interface ExportProductsParams {
  space_id: string;
  limit?: number;
  cursor?: string | null;
}

export type ProductImportRevision =
  | { type: "new" }
  | { type: "existing"; updated_at: EpochMilliseconds };

export interface ImportProductVariant {
  id: string;
  key: string;
  sku: OptionalText;
  barcodes: Barcode[];
  fulfillment: ProductFulfillment;
  tax_category_id: string;
  document_item: DocumentItem;
  position: number;
  status: ProductVariantEditableStatus;
  revision: ProductImportRevision;
}

export interface ImportProductPriceFields {
  id: string;
  changes: ProductPriceChange[];
  status: PriceStatus;
  revision: ProductImportRevision;
}

export interface ImportProductPrice {
  variant_id: string;
  price: ImportProductPriceFields;
}

export interface ImportProductItem {
  price_list_id: string;
  market_id: string;
  prices: ImportProductPrice[];
}

export interface ImportProductRow {
  id: string;
  key: string;
  position: number;
  status: ProductEditableStatus;
  revision: ProductImportRevision;
  variants: ImportProductVariant[];
  prices: ImportProductItem[];
}

export interface ImportProductsParams {
  space_id: string;
  rows: ImportProductRow[];
}

export type ImportProductRowOutcome =
  | { type: "created" }
  | { type: "updated" }
  | { type: "existing" }
  | { type: "failed"; error: ApiErrorResponse };

export interface ImportProductRowResult {
  row: number;
  product_id: string;
  outcome: ImportProductRowOutcome;
}

export interface ImportProductsResult {
  rows_total: number;
  products_created: number;
  products_updated: number;
  rows_existing: number;
  rows_failed: number;
  rows: ImportProductRowResult[];
}

export interface UpdateProductParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key?: string;
  position?: number;
  status?: ProductEditableStatus;
}

export interface DeleteProductParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface CreateProductVariantParams {
  space_id: string;
  id: string;
  product_id: string;
  key: string;
  sku: OptionalText;
  barcodes: Barcode[];
  fulfillment: ProductFulfillment;
  tax_category_id: string;
  document_item: DocumentItem;
  position: number;
  status: ProductVariantEditableStatus;
}

export interface UpdateProductVariantParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key: string;
  sku: OptionalText;
  barcodes: Barcode[];
  fulfillment: ProductFulfillment;
  tax_category_id: string;
  document_item: DocumentItem;
  position: number;
  status: ProductVariantEditableStatus;
}

export interface GetProductVariantParams {
  space_id: string;
  id: string;
}

export interface GetProductVariantByKeyParams {
  space_id: string;
  product_id: string;
  key: string;
}

export interface GetProductVariantByBarcodeParams {
  space_id: string;
  barcode: string;
}

export interface FindProductVariantsBySearchParams {
  space_id: string;
  ids?: never;
  product_id?: string;
  sku?: string;
  status?: ProductVariantStatus["type"];
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface FindProductVariantsByIdsParams {
  space_id: string;
  ids: string[];
  product_id?: never;
  sku?: never;
  status?: never;
  sort_field?: never;
  sort_direction?: never;
  limit?: never;
  cursor?: never;
}

export type FindProductVariantsParams = FindProductVariantsBySearchParams | FindProductVariantsByIdsParams;

export interface DeleteProductVariantParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface GetBookingServiceParams {
  space_id: string;
  id: string;
}

export interface GetBookingServiceByKeyParams {
  space_id: string;
  key: string;
}

export interface CreateBookingServiceParams {
  space_id: string;
  id: string;
  key: string;
  position: number;
  status: BookingServiceEditableStatus;
  tax_category_id: string;
  document_item: DocumentItem;
}

export interface UpdateBookingServiceParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key?: string;
  position?: number;
  status?: BookingServiceEditableStatus;
  tax_category_id?: string;
  document_item?: DocumentItem;
}

export interface DeleteBookingServiceParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface GetBookingResourceParams {
  space_id: string;
  id: string;
}

export interface GetBookingResourceByKeyParams {
  space_id: string;
  key: string;
}

export interface BookingResourceScheduleInput {
  timezone: string;
  hours: BookingResourceHours[];
  time_off: BookingResourceTimeOff[];
  daily_limits: BookingResourceDailyLimitInput[];
}

export interface CreateBookingResourceParams {
  space_id: string;
  id: string;
  key: string;
  position: number;
  type: BookingResourceType;
  status: BookingResourceEditableStatus;
  capacity: BookingResourceCapacity;
  schedule: BookingResourceScheduleInput;
}

export interface UpdateBookingResourceParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key?: string;
  position?: number;
  status?: BookingResourceEditableStatus;
  capacity?: BookingResourceCapacity;
  schedule?: BookingResourceScheduleInput;
}

export interface DeleteBookingResourceParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface ReleaseBookingResourceHoldsParams {
  space_id: string;
  id: string;
  date: CalendarDate;
}

export interface ReleasedBookingResourceHolds {
  released: number;
}

export interface UpdateBookingResourceLocationHoursParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  hours: BookingResourceHours[];
  daily_limits?: BookingResourceDailyLimitInput[];
}

export interface FindParentBookingResourcesParams {
  space_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface FindBookingResourcesByIdentityParams {
  space_id: string;
  identity_id: string;
  limit?: number;
  cursor?: string | null;
}

export type OwnBookingResourceScheduleInput = Omit<BookingResourceScheduleInput, "daily_limits">;

export interface FindOwnBookingResourcesParams {
  limit?: number;
  cursor?: string | null;
}

export interface CreateOwnBookingResourceParams {
  id: string;
  key: string;
  schedule: OwnBookingResourceScheduleInput;
}

export interface UpdateOwnBookingResourceParams {
  id: string;
  expected_updated_at: EpochMilliseconds;
  schedule: OwnBookingResourceScheduleInput;
}

export interface CreateBookingOfferingParams {
  space_id: string;
  id: string;
  key: string;
  position: number;
  booking_service_id: string;
  type: BookingOfferingType;
  locations: BookingOfferingLocations;
  hours: BookingOfferingHours;
  booking_window: BookingWindow;
  rules: BookingOfferingRuleInput[];
  status: BookingOfferingEditableStatus;
}

export interface UpdateBookingOfferingParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key?: string;
  position?: number;
  type?: BookingOfferingType;
  locations?: BookingOfferingLocations;
  hours?: BookingOfferingHours;
  booking_window?: BookingWindow;
  rules?: BookingOfferingRuleInput[];
  status?: BookingOfferingEditableStatus;
}

export interface GetBookingOfferingParams {
  space_id: string;
  id: string;
}

export interface GetBookingOfferingByKeyParams {
  space_id: string;
  key: string;
}

export interface DeleteBookingOfferingParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface FindBookingOfferingsBySearchParams {
  space_id: string;
  ids?: never;
  booking_service_id?: string;
  booking_resource_id?: string;
  status?: BookingOfferingStatus["type"];
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface FindBookingOfferingsByIdsParams {
  space_id: string;
  ids: string[];
  booking_service_id?: never;
  booking_resource_id?: never;
  status?: never;
  sort_field?: never;
  sort_direction?: never;
  limit?: number;
  cursor?: never;
}

export type FindBookingOfferingsParams = FindBookingOfferingsBySearchParams | FindBookingOfferingsByIdsParams;

export interface FindAllBookingOfferingsParams {
  space_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface FindServiceBookingOfferingsParams {
  space_id: string;
  booking_service_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface FindResourceBookingOfferingsParams {
  space_id: string;
  booking_resource_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface FindAllBookingServicesParams {
  space_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface FindAllBookingResourcesParams {
  space_id: string;
  limit?: number;
  cursor?: string | null;
}

export type GetAvailabilityParams = {
  selection?: BookingSlotSelection;
  space_id: string;
  booking_service_id: string;
  location_id: string;
  from: EpochMilliseconds;
  to: EpochMilliseconds;
  booking_resource_id?: string;
  limit?: number;
  cursor?: string | null;
} & (
  | { moving_order_id: string; moving_order_line_id: string }
  | { moving_order_id?: never; moving_order_line_id?: never }
);

export type GetStorefrontProductParams = CatalogContext & {
  id: string;
};

export type GetStorefrontProductByKeyParams = CatalogContext & {
  key: string;
};

export type FindStorefrontProductsByIdsParams = CatalogContext & {
  ids: string[];
};

export type FindStorefrontProductVariantsParams = CatalogReadOptions & {
  product_id: string;
  include_price: boolean;
  limit?: number;
  cursor?: string | null;
};

export type FindStorefrontProductVariantsByIdsParams = CatalogReadOptions & {
  ids: string[];
};

export type GetStorefrontProductVariantByIdParams = CatalogReadOptions & {
  id: string;
};

export type GetStorefrontProductVariantParams = CatalogReadOptions & {
  product_id: string;
  id: string;
};

export type FindStorefrontBookingServicesByIdsParams = CatalogReadOptions & {
  ids: string[];
};

export type GetStorefrontBookingServiceParams = CatalogContext & {
  id: string;
};

export type GetStorefrontBookingServiceByKeyParams = CatalogContext & {
  key: string;
};

export type FindStorefrontBookingOfferingsParams = CatalogReadOptions & {
  booking_service_id: string;
  include_price: boolean;
  limit?: number;
  cursor?: string | null;
};

export type GetStorefrontBookingOfferingParams = CatalogReadOptions & {
  id: string;
};

export type FindStorefrontBookingOfferingsByIdsParams = CatalogReadOptions & {
  ids: string[];
};

export type GetStorefrontAvailabilityParams = CatalogReadOptions & {
  selection?: BookingSlotSelection;
  booking_service_id: string;
  location_id: string;
  from: EpochMilliseconds;
  to: EpochMilliseconds;
  booking_resource_id?: string;
  limit?: number;
  cursor?: string | null;
};

export type GetStorefrontBookingResourceParams = CatalogContext & {
  id: string;
  booking_offering_id: string;
};

export type FindStorefrontBookingResourcesByIdsParams = CatalogContext & {
  ids: string[];
  booking_offering_id: string;
};

export type FindLibraryParams = CompanyPartyQuery & {
  space_id: string;
  limit?: number;
  cursor?: string | null;
};

export type GetLibraryProductParams = CompanyPartyQuery & {
  space_id: string;
  product_id: string;
  limit?: number;
  cursor?: string | null;
};

export type FindDigitalLibraryFilesParams = CompanyPartyQuery & {
  space_id: string;
  product_id: string;
  limit?: number;
  cursor?: string | null;
};

export type DownloadDigitalLibraryFileParams = CompanyPartyQuery & {
  space_id: string;
  product_id: string;
  media_id: string;
  reference: string;
};

export type ProductFindParams = {
  space_id: string;
  index: string;
} & ProductQueryParams;

export interface ProductVariantFindParams {
  space_id: string;
  index: string;
  product_id?: string;
  sku?: string;
  status?: ProductVariantStatus["type"];
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export type BookingServiceFindParams = {
  space_id: string;
  index: string;
} & BookingServiceQueryParams;

export type StorefrontBookingServiceFindParams = {
  space_id: string;
  index: string;
} & StorefrontBookingServiceQueryParams;

export type BookingResourceFindParams = {
  space_id: string;
  index: string;
} & BookingResourceQueryParams;

export type StorefrontBookingResourceFindParams = {
  space_id: string;
  index: string;
} & StorefrontBookingResourceQueryParams;

export interface BookingOfferingFindParams {
  space_id: string;
  index: string;
  booking_service_id?: string;
  booking_resource_id?: string;
  status?: BookingOfferingStatus["type"];
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export type DigitalLibraryOwner =
  | { type: "identity"; identity_id: string }
  | { type: "company"; company_id: string }
  | { type: "company_location"; company_id: string; company_location_id: string };

export interface DigitalPurchase {
  space_id: string;
  source_id: string;
  line_id: string;
  product_id: string;
  variant_id: string;
  owner: DigitalLibraryOwner;
  created_at: EpochMilliseconds;
}

export interface DigitalLibraryFileCandidate {
  space_id: string;
  source_id: string;
  line_id: string;
  product_id: string;
  variant_id: string;
  media_id: string;
  created_at: EpochMilliseconds;
}

export interface DigitalPurchasesFindParams {
  space_id: string;
  index: string;
  order_id?: string;
  product_id?: string;
  variant_id?: string;
  identity_id?: string;
  company_id?: string;
  company_location_id?: string;
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface DigitalLibraryFilesFindParams {
  space_id: string;
  index: string;
  order_id?: string;
  product_id?: string;
  variant_id?: string;
  media_id?: string;
  identity_id?: string;
  company_id?: string;
  company_location_id?: string;
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}
