import type { GrantUnit } from "./accessOffering";
import type { CalendarDate, Duration, EpochMilliseconds } from "./time";
import type { CollectionRecordField, FieldQuery } from "./field";
import type { CompanyPartyQuery, Money, PaginatedResponse, Schedule, SortDirection } from "./common";
import type { MediaContent, RecordAssignment, DirectRecordQuery } from "./content";
import type { RecordCondition } from "./permission";
import type { CatalogContext, CatalogReadOptions, ClientPrice, PriceChange, PriceComparison, PriceStatus } from "./price";
import type { BookingResourceQueryParams, BookingServiceQueryParams, ProductQueryParams } from "./lookup";
import type { DocumentItem, OptionalText } from "./invoice";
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
  slugs: Record<string, string>;
  fields: CollectionRecordField[];
  records: RecordAssignment[];
  collection_id: string | null;
  status: ProductStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface ProductReference {
  id: string;
  key: string;
  fields: CollectionRecordField[];
}

export interface InventoryRequirement {
  inventory_item_id: string;
  quantity: number;
}

export type BackorderPolicy = { type: "disallow" } | { type: "allow" };

export type ProductFulfillment =
  | { type: "none" }
  | {
      type: "physical";
      shipping_profile_id: string;
      inventory_requirements: InventoryRequirement[];
      backorder: BackorderPolicy;
      measure: ProductVariantMeasure;
    }
  | { type: "digital"; media_ids: string[] };

export type ProductVariantStatus =
  | { type: "active" }
  | { type: "draft" }
  | { type: "archived" };

export type ProductVariantEditableStatus = ProductVariantStatus;

export type ProductVariantMeasure =
  { type: "not_counted" } | { type: "counts"; amount: number; unit: GrantUnit };

export interface ProductVariant {
  id: string;
  space_id: string;
  product_id: string;
  sku: OptionalText;
  fields: CollectionRecordField[];
  fulfillment: ProductFulfillment;
  tax_category_id: string;
  document_item: DocumentItem;
  position: number;
  barcode: OptionalText;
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
  slugs: Record<string, string>;
  fields: CollectionRecordField[];
  records: RecordAssignment[];
  status: BookingServiceStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
  length: Duration;
  slot_interval: Duration;
  booking_window: BookingWindow;
  self_changes: BookingSelfChanges;
  conditions: RecordCondition[];
  collection_id: string | null;
  tax_category_id: string;
  document_item: DocumentItem;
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

export interface BookingHours {
  weekly_availability: Partial<Record<Weekday, WorkingWindow[]>>;
  date_overrides: Record<CalendarDate, WorkingWindow[]>;
}

export interface BookingResourceWindow {
  location_id: string;
  from: Duration;
  to: Duration;
}

export interface BookingResourceDateEntry {
  location_id: string;
  windows: WorkingWindow[];
}

export interface BookingResourceHours {
  weekly_availability: Partial<Record<Weekday, BookingResourceWindow[]>>;
  date_overrides: Record<CalendarDate, BookingResourceDateEntry[]>;
}

export type BookingResourceType = { type: "general" } | { type: "identity"; identity_id: string };

export type BookingResourceRefusalCode =
  | "BOOKING_RESOURCE.NOT_RECEIVING_BOOKINGS"
  | "BOOKING_RESOURCE.TIME_UNAVAILABLE"
  | "BOOKING_RESOURCE.TIME_IN_USE"
  | "BOOKING_RESOURCE.BOOKINGS_OUTSTANDING"
  | "BOOKING_RESOURCE.IDENTITY_TAKEN"
  | "BOOKING_RESOURCE.SELF_BOOKING";

export interface BookingResourceDailyLimit {
  space_id: string;
  booking_service_id: string;
  bookings: number;
}

export interface BookingResourceDailyLimitInput {
  booking_service_id: string;
  bookings: number;
}

export interface BookingResourceTimeOff {
  id: string;
  from: EpochMilliseconds;
  to: EpochMilliseconds;
}

export type BookingWindowOpening = { type: "any_time" } | { type: "before_start"; period: Duration };

export interface BookingWindow {
  opens: BookingWindowOpening;
  closes_before_start: Duration;
}

export type BookingSelfChanges = { type: "not_allowed" } | { type: "until_before_start"; period: Duration };

export type BookingOfferingHours = { type: "all" } | { type: "only"; hours: BookingHours };

export type BookingOfferingResources =
  | { type: "record"; record_id: string; parent_key: string }
  | { type: "ids"; booking_resource_ids: string[] };

export interface BookingOfferingTime {
  from: Duration;
  to: Duration;
}

export type BookingOfferingLocations =
  | { type: "all" }
  | { type: "ids"; location_ids: string[] }
  | { type: "elsewhere"; location_id: string };

export type BookingOfferingSupplementResources =
  | { type: "all" }
  | { type: "record"; record_id: string; parent_key: string }
  | { type: "ids"; booking_resource_ids: string[] };

export interface BookingOfferingSupplement {
  required: boolean;
  booking_service_id: string;
  resources: BookingOfferingSupplementResources;
  from: Duration;
}

export type BookingOfferingStatus =
  | { type: "draft" }
  | { type: "active" }
  | { type: "archived" };

export type BookingOfferingEditableStatus = BookingOfferingStatus;

export type BookingResourceDemand = { type: "party" } | { type: "fixed"; units: number };

export interface BookingOffering {
  resource_demand: BookingResourceDemand;
  id: string;
  space_id: string;
  booking_service_id: string;
  resources: BookingOfferingResources;
  times: BookingOfferingTime[];
  locations: BookingOfferingLocations;
  hours: BookingOfferingHours;
  supplements: BookingOfferingSupplement[];
  status: BookingOfferingStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type BookingResourceStatus =
  | { type: "draft" }
  | { type: "active" }
  | { type: "archived" }
  | { type: "deleting" };

export type BookingResourceEditableStatus = Exclude<BookingResourceStatus, { type: "deleting" }>;

export interface BookingResource {
  id: string;
  space_id: string;
  type: BookingResourceType;
  key: string;
  slugs: Record<string, string>;
  status: BookingResourceStatus;
  fields: CollectionRecordField[];
  records: RecordAssignment[];
  timezone: string;
  capacity: number;
  hard_capacity: boolean;
  hours: BookingResourceHours;
  daily_limits: BookingResourceDailyLimit[];
  time_off: BookingResourceTimeOff[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
  access: PermissionAction;
}

export interface ProductVariantFile {
  id: string;
  file_name: string;
  content: MediaContent;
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

export interface ClientProduct {
  id: string;
  key: string;
  slugs: Record<string, string>;
  fields: CollectionRecordField[];
  records: RecordAssignment[];
  collection_id: string | null;
}

export type ClientVariantFulfillment =
  | { type: "none" }
  | { type: "physical"; backorder: BackorderPolicy }
  | { type: "digital" };

export interface ClientProductVariant {
  id: string;
  product_id: string;
  sku: OptionalText;
  barcode: OptionalText;
  position: number;
  fields: CollectionRecordField[];
  fulfillment: ClientVariantFulfillment;
  in_stock: boolean;
  status: ProductVariantStatus;
  price: ClientPrice | null;
}

export interface ClientBookingService {
  id: string;
  space_id: string;
  key: string;
  slugs: Record<string, string>;
  fields: CollectionRecordField[];
  records: RecordAssignment[];
  status: BookingServiceStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
  length: Duration;
  slot_interval: Duration;
  booking_window: BookingWindow;
  self_changes: BookingSelfChanges;
  conditions: RecordCondition[];
  collection_id: string | null;
  tax_category_id: string;
  document_item: DocumentItem;
}

export type ClientBookingOffering = BookingOffering & { price: ClientPrice | null };

export interface ClientBookingResource {
  id: string;
  key: string;
  slugs: Record<string, string>;
  status: BookingResourceStatus;
  fields: CollectionRecordField[];
  records: RecordAssignment[];
  timezone: string;
  capacity: number;
  hours: BookingResourceHours;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface BookingSlotPick {
  booking_service_id: string;
  from: Duration;
  booking_offering_id?: string | null;
  resource: { type: "any" } | { type: "resource"; booking_resource_id: string };
  supplements: BookingSlotPick[];
}

export interface BookingSlotSelection {
  booking_offering_id?: string | null;
  supplements?: BookingSlotPick[];
  capacity_units?: number;
}

export interface AvailabilityService {
  booking_service_id: string;
  booking_offering_id: string;
  booking_resource_id: string;
  service_key: string;
  resource_key: string;
  from: Duration;
  interval: { from: EpochMilliseconds; to: EpochMilliseconds };
  unit_amount: number;
  supplements: AvailabilityService[];
}

export interface AvailabilitySlot {
  services?: AvailabilityService[];
  service_subtotal?: Money;
  from: EpochMilliseconds;
  to: EpochMilliseconds;
  spots: number;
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
  resource_fields: CollectionRecordField[];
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

export interface LibraryAsset {
  id: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  download_reference: string;
}

export interface LibraryProduct {
  product_id: string;
  presentation: LibraryItem | null;
  assets: PaginatedResponse<LibraryAsset>;
}

export interface DigitalDownload {
  url: string;
  expires_at: EpochMilliseconds;
  file_name: string;
  mime_type: string;
}

export interface FindProductsParams {
  space_id: string;
  ids?: string[];
  query?: string;
  record_query?: DirectRecordQuery[];
  filters?: FieldQuery[];
  variant_filters?: FieldQuery[];
  status?: ProductStatus["type"];
  sort_field?: "key" | "created_at" | "updated_at" | "status";
  sort_direction?: SortDirection;
  created_at_from?: EpochMilliseconds;
  created_at_to?: EpochMilliseconds;
  limit?: number;
  cursor?: string | null;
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
  slugs: Record<string, string>;
  fields: CollectionRecordField[];
  records: RecordAssignment[];
  collection_id?: string | null;
  status?: ProductEditableStatus;
}

export interface ImportProductVariant {
  id: string;
  sku: OptionalText;
  fields: CollectionRecordField[];
  fulfillment: ProductFulfillment;
  tax_category_id: string;
  document_item: DocumentItem;
  position: number;
  barcode: OptionalText;
  status?: ProductVariantEditableStatus;
}

export interface ImportProductPriceFields {
  id: string;
  amount: number;
  compare_at: PriceComparison;
  changes: PriceChange[];
  schedule: Schedule;
  status: PriceStatus;
}

export interface ImportProductPrice {
  variant_id: string;
  price: ImportProductPriceFields;
}

export interface ImportProductItem {
  tier: string;
  market_id: string;
  prices: ImportProductPrice[];
}

export interface ImportProductRow {
  id: string;
  key?: string;
  slugs?: Record<string, string>;
  fields?: CollectionRecordField[];
  records?: RecordAssignment[];
  collection_id?: string | null;
  status?: ProductEditableStatus;
  variants?: ImportProductVariant[];
  prices?: ImportProductItem[];
}

export interface ImportProductsParams {
  space_id: string;
  rows: ImportProductRow[];
}

export type ImportProductRowOutcome =
  | { type: "created" }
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
  rows_existing: number;
  rows_failed: number;
  rows: ImportProductRowResult[];
}

export interface UpdateProductParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key?: string;
  slugs?: Record<string, string>;
  fields?: CollectionRecordField[];
  records?: RecordAssignment[];
  collection_id?: string | null;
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
  sku: OptionalText;
  fields: CollectionRecordField[];
  fulfillment: ProductFulfillment;
  tax_category_id: string;
  document_item: DocumentItem;
  position: number;
  barcode: OptionalText;
  status?: ProductVariantEditableStatus;
}

export interface UpdateProductVariantParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  sku: OptionalText;
  fields: CollectionRecordField[];
  fulfillment: ProductFulfillment;
  tax_category_id: string;
  document_item: DocumentItem;
  position: number;
  barcode: OptionalText;
  status: ProductVariantEditableStatus;
}

export interface GetProductVariantParams {
  space_id: string;
  id: string;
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

export interface FindBookingServicesParams {
  space_id: string;
  ids?: string[];
  query?: string;
  status?: BookingServiceStatus["type"];
  record_query?: DirectRecordQuery[];
  sort_field?: "key" | "status" | "created_at" | "updated_at";
  sort_direction?: SortDirection;
  created_at_from?: EpochMilliseconds;
  created_at_to?: EpochMilliseconds;
  limit?: number;
  cursor?: string | null;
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
  slugs: Record<string, string>;
  fields: CollectionRecordField[];
  records: RecordAssignment[];
  status?: BookingServiceEditableStatus;
  length: Duration;
  slot_interval: Duration;
  booking_window: BookingWindow;
  self_changes: BookingSelfChanges;
  conditions?: RecordCondition[];
  collection_id?: string | null;
  tax_category_id: string;
  document_item: DocumentItem;
}

export interface UpdateBookingServiceParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key?: string;
  slugs?: Record<string, string>;
  fields?: CollectionRecordField[];
  records?: RecordAssignment[];
  status?: BookingServiceEditableStatus;
  length?: Duration;
  slot_interval?: Duration;
  booking_window?: BookingWindow;
  self_changes?: BookingSelfChanges;
  conditions?: RecordCondition[];
  collection_id?: string | null;
  tax_category_id?: string;
  document_item?: DocumentItem;
}

export interface DeleteBookingServiceParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface FindBookingResourcesParams {
  space_id: string;
  ids?: string[];
  query?: string;
  status?: BookingResourceStatus["type"];
  record_query?: DirectRecordQuery[];
  sort_field?: "key" | "status" | "created_at" | "updated_at";
  sort_direction?: SortDirection;
  created_at_from?: EpochMilliseconds;
  created_at_to?: EpochMilliseconds;
  limit?: number;
  cursor?: string | null;
}

export interface GetBookingResourceParams {
  space_id: string;
  id: string;
}

export interface GetBookingResourceByKeyParams {
  space_id: string;
  key: string;
}

export interface CreateBookingResourceParams {
  space_id: string;
  id: string;
  type: BookingResourceType;
  hours?: BookingResourceHours;
  key: string;
  slugs: Record<string, string>;
  fields: CollectionRecordField[];
  records: RecordAssignment[];
  timezone: string;
  capacity: number;
  hard_capacity?: boolean;
  status?: BookingResourceEditableStatus;
  daily_limits?: BookingResourceDailyLimitInput[];
}

export interface UpdateBookingResourceParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key?: string;
  slugs?: Record<string, string>;
  fields?: CollectionRecordField[];
  records?: RecordAssignment[];
  timezone?: string;
  capacity?: number;
  hard_capacity?: boolean;
  status?: BookingResourceEditableStatus;
  hours?: BookingResourceHours;
  daily_limits?: BookingResourceDailyLimitInput[];
  time_off?: BookingResourceTimeOff[];
}

export interface DeleteBookingResourceParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface UpdateBookingResourceLocationHoursParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  hours: BookingResourceHours;
  daily_limits?: BookingResourceDailyLimitInput[];
}

export interface FindParentBookingResourcesParams {
  space_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface CreateOwnBookingResourceParams {
  id: string;
  slugs?: Record<string, string>;
  fields?: CollectionRecordField[];
  records?: RecordAssignment[];
  timezone: string;
  hours?: BookingResourceHours;
  time_off?: BookingResourceTimeOff[];
}

export interface UpdateOwnBookingResourceParams {
  expected_updated_at: EpochMilliseconds;
  slugs?: Record<string, string>;
  fields?: CollectionRecordField[];
  records?: RecordAssignment[];
  timezone?: string;
  hours?: BookingResourceHours;
  time_off?: BookingResourceTimeOff[];
}

export interface CreateBookingOfferingParams {
  space_id: string;
  id: string;
  booking_service_id: string;
  resources: BookingOfferingResources;
  times: BookingOfferingTime[];
  locations: BookingOfferingLocations;
  hours: BookingOfferingHours;
  resource_demand?: BookingResourceDemand;
  supplements?: BookingOfferingSupplement[];
  status: BookingOfferingEditableStatus;
}

export interface UpdateBookingOfferingParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  resources?: BookingOfferingResources;
  times?: BookingOfferingTime[];
  locations?: BookingOfferingLocations;
  hours?: BookingOfferingHours;
  resource_demand?: BookingResourceDemand;
  supplements?: BookingOfferingSupplement[];
  status?: BookingOfferingEditableStatus;
}

export interface GetBookingOfferingParams {
  space_id: string;
  id: string;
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

export interface FindFieldTargetBookingServicesParams {
  space_id: string;
  field_target_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface FindAllBookingResourcesParams {
  space_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface FindRecordBookingResourcesParams {
  space_id: string;
  record_id: string;
  parent_key: string;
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

export type GetClientProductParams = CatalogContext & ({ id: string } | { slug: string });

export type GetClientProductByKeyParams = CatalogContext & {
  key: string;
};

export type FindClientProductsByIdsParams = CatalogContext & {
  ids: string[];
};

export type FindClientProductVariantsParams = CatalogReadOptions & {
  product_id: string;
  limit?: number;
  cursor?: string | null;
};

export type FindClientProductVariantsByIdsParams = CatalogReadOptions & {
  ids: string[];
};

export type GetClientProductVariantByIdParams = CatalogReadOptions & {
  id: string;
};

export type GetClientProductVariantParams = CatalogReadOptions & {
  product_id: string;
  id: string;
};

export type FindClientBookingServicesByIdsParams = CatalogReadOptions & {
  ids: string[];
};

export type GetClientBookingServiceParams = CatalogContext & ({ id: string } | { slug: string });

export type GetClientBookingServiceByKeyParams = CatalogContext & {
  key: string;
};

export type FindClientBookingOfferingsParams = CatalogReadOptions & {
  booking_service_id: string;
  limit?: number;
  cursor?: string | null;
};

export type GetClientBookingOfferingParams = CatalogReadOptions & {
  id: string;
};

export type FindClientBookingOfferingsByIdsParams = CatalogReadOptions & {
  ids: string[];
};

export type GetClientAvailabilityParams = CatalogReadOptions & {
  selection?: BookingSlotSelection;
  booking_service_id: string;
  location_id: string;
  from: EpochMilliseconds;
  to: EpochMilliseconds;
  booking_resource_id?: string;
  limit?: number;
  cursor?: string | null;
};

export type GetClientBookingResourceParams = CatalogContext & {
  id: string;
  offering_id: string;
};

export type FindClientBookingResourcesByIdsParams = CatalogContext & {
  ids: string[];
  offering_id: string;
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

export type FindLibraryAssetsParams = CompanyPartyQuery & {
  space_id: string;
  product_id: string;
  limit?: number;
  cursor?: string | null;
};

export type DownloadLibraryAssetParams = CompanyPartyQuery & {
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
  status?: string;
  sort_field?: string;
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export type BookingServiceFindParams = {
  space_id: string;
  index: string;
} & BookingServiceQueryParams;

export type BookingResourceFindParams = {
  space_id: string;
  index: string;
} & BookingResourceQueryParams;

export interface BookingOfferingFindParams {
  space_id: string;
  index: string;
  booking_service_id?: string;
  booking_resource_id?: string;
  status?: BookingOfferingStatus["type"];
  sort_field?: string;
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export type LibraryBeneficiary =
  | { type: "identity"; identity_id: string }
  | { type: "company"; company_id: string };

export type LibraryCompanyScope =
  | { type: "company"; company_id: string }
  | { type: "company_location"; company_id: string; company_location_id: string };

export interface LibraryGrant {
  space_id: string;
  source_id: string;
  line_id: string;
  product_id: string;
  variant_id: string;
  beneficiary: LibraryBeneficiary;
  company: LibraryCompanyScope | null;
  created_at: EpochMilliseconds;
}

export interface LibraryAssetCandidate {
  space_id: string;
  source_id: string;
  line_id: string;
  product_id: string;
  variant_id: string;
  media_id: string;
  created_at: EpochMilliseconds;
}

export interface LibraryGrantsFindParams {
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

export interface LibraryAssetsFindParams {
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
