import type { Coordinates, OptionalText, SortDirection } from "./common";
import type { FieldQuery, FieldQueryOperation } from "./field";
import type { IdentityScope } from "./session";
import type { CalendarDate, EpochMilliseconds } from "./time";
import type { IdentitySearchSnapshot, IdentitySearchType } from "./user";

export type ProductLookupField = "key" | "status" | "created_at" | "updated_at";

type EmbeddingDimensions = 256 | 512 | 1024 | 1536;

export type EmbeddedField =
  | { type: "key" }
  | { type: "field"; field_id: string }
  | ({ type: "linked" } & IndexLinkedField);

export type EmbeddingConfig = {
  fields: EmbeddedField[];
  provider_id: string;
} & (
  | { model: "text-embedding-3-large"; dimensions: EmbeddingDimensions | 3072 }
  | { model: "text-embedding-3-small"; dimensions: EmbeddingDimensions }
);

export type IndexEmbedding = { type: "none" } | { type: "embedded"; config: EmbeddingConfig };

export type IndexTexts =
  | { type: "none" }
  | { type: "all" }
  | { type: "fields"; fields: IndexLinkedField[] };

export type IndexReplacement =
  | { type: "none" }
  | { type: "replaces"; index_id: string };

export type IndexLanguage = { type: "all" } | { type: "language"; language: string };

export type IndexSpaces = { type: "all" } | { type: "selected"; space_ids: string[] };

export interface IndexLink {
  collection_id: string;
  link_field_id: string;
  field_ids: string[];
  parent_field_ids: string[];
}

export interface IndexRequiredRecords {
  collection_id: string;
  link_field_id: string;
  field_id: string;
  record_ids: string[];
}

export interface IndexLinkedField {
  collection_id: string;
  link_field_id: string;
  field_id: string;
}

export type IndexRecordQuery =
  | { type: "linked_to"; record_ids: string[]; include_descendants: boolean }
  | ({ type: "reference"; ids: string[] } & IndexLinkedField)
  | ({ type: "text"; values: string[] } & IndexLinkedField)
  | ({ type: "localized_text"; locale: string; values: string[] } & IndexLinkedField)
  | ({ type: "number"; operation: FieldQueryOperation; value: number } & IndexLinkedField)
  | ({ type: "boolean"; value: boolean } & IndexLinkedField)
  | ({ type: "date"; operation: FieldQueryOperation; value: CalendarDate } & IndexLinkedField)
  | ({ type: "date_time"; operation: FieldQueryOperation; value: EpochMilliseconds } & IndexLinkedField)
  | ({ type: "select_any"; option_keys: string[] } & IndexLinkedField)
  | ({ type: "select_all"; option_keys: string[] } & IndexLinkedField)
  | ({ type: "geo_location"; center: Coordinates; radius_meters: number } & IndexLinkedField);

export type ListSource =
  | "identity_bookings"
  | "locations"
  | "markets"
  | "sales_channels"
  | "payment_options"
  | "zones"
  | "tax_categories"
  | "shipping_profiles"
  | "shipping_methods"
  | "price_lists"
  | "access_offerings"
  | "inboxes"
  | "access"
  | "space_grants"
  | "everyone_access_grants"
  | "audit_logs"
  | "jobs"
  | "automations"
  | "automation_runs"
  | "fiscal_devices"
  | "fiscal_receipts"
  | "experiments"
  | "layouts"
  | "standard_spaces"
  | "networks";

export type RecordAggregateMetric =
  | { type: "count" }
  | { type: "average"; field_id: string };

export type IndexType =
  | { type: "product_search"; texts: IndexTexts; links: IndexLink[]; embedding: IndexEmbedding }
  | {
      type: "catalog_item_search";
      sales_channel_id: string;
      market_id: string;
      price_list_id: string;
      language: IndexLanguage;
      texts: IndexTexts;
      links: IndexLink[];
      embedding: IndexEmbedding;
    }
  | { type: "record_search"; collection_id: string; sort_field_ids: string[]; embedding: IndexEmbedding }
  | {
      type: "record_aggregate";
      collection_id: string;
      group_by_field_id: string;
      metric: RecordAggregateMetric;
    }
  | {
      type: "booking_service_search";
      links: IndexLink[];
      required: IndexRequiredRecords[];
      embedding: IndexEmbedding;
    }
  | {
      type: "booking_resource_search";
      links: IndexLink[];
      required: IndexRequiredRecords[];
      embedding: IndexEmbedding;
    }
  | {
      type: "network_space_search";
      spaces: IndexSpaces;
      links: IndexLink[];
      required: IndexRequiredRecords[];
      embedding: IndexEmbedding;
    }
  | {
      type: "network_booking_service_search";
      spaces: IndexSpaces;
      links: IndexLink[];
      required: IndexRequiredRecords[];
      embedding: IndexEmbedding;
    }
  | {
      type: "network_booking_resource_search";
      spaces: IndexSpaces;
      links: IndexLink[];
      required: IndexRequiredRecords[];
      embedding: IndexEmbedding;
    }
  | {
      type: "identity_search";
      links: IndexLink[];
      required: IndexRequiredRecords[];
    }
  | {
      type: "identity_record_search";
      identity_index_id: string;
      record_lookup_id: string;
    }
  | { type: "platform_identity_search" }
  | { type: "platform_space_search" }
  | { type: "space_search" }
  | { type: "space_grant_search" }
  | { type: "identity_space_grant_search" }
  | { type: "own_space_grant_search" }
  | { type: "message_search" }
  | { type: "suppression_search" }
  | { type: "action_search" }
  | { type: "subscription_search" }
  | { type: "company_search" }
  | { type: "company_location_search" }
  | { type: "company_grant_search" }
  | { type: "collection_search" }
  | { type: "media_search" }
  | { type: "product_variant_search" }
  | { type: "digital_purchase_search" }
  | { type: "digital_library_file_search" }
  | { type: "booking_offering_search" }
  | { type: "promotion_search" }
  | { type: "promotion_code_search" }
  | { type: "inventory_item_search" }
  | { type: "inventory_level_search" }
  | { type: "inventory_movement_search" }
  | { type: "inventory_unit_search" }
  | { type: "cart_search" }
  | { type: "order_search" }
  | { type: "order_booking_line_search" }
  | { type: "order_invoice_search" }
  | { type: "payment_search" }
  | { type: "fulfillment_search" }
  | { type: "rental_search" }
  | { type: "return_search" }
  | { type: "conversation_search" }
  | { type: "call_search" }
  | { type: "record_lookup"; collection_id: string; field_ids: string[]; unique: boolean }
  | { type: "product_lookup"; fields: ProductLookupField[]; unique: boolean }
  | { type: "list"; source: ListSource };

export type IndexTypeName = IndexType["type"];

export type IndexCleanup =
  | { type: "waiting" }
  | { type: "claimed"; claim_id: string; attempt: number }
  | { type: "exhausted" }
  | { type: "complete" };

export type IndexFailure =
  | { type: "duplicate_values"; item_ids: [string, string] }
  | { type: "invalid_item"; item_id: string }
  | { type: "resource_limit_exceeded" }
  | { type: "attempts_exhausted" }
  | { type: "internal_error" };

export type IndexStatus =
  | { type: "queued"; attempt: number }
  | { type: "finding_end"; claim_id: string; attempt: number }
  | {
      type: "copying";
      claim_id: string;
      upper_bound: string;
      after: OptionalText;
      processed: number;
      attempt: number;
    }
  | { type: "copied"; claim_id: string; processed: number; attempt: number }
  | { type: "ready" }
  | { type: "failed"; reason: IndexFailure; cleanup: IndexCleanup }
  | { type: "removing"; cleanup: IndexCleanup };

export interface Index {
  id: string;
  space_id: string;
  key: string;
  type: IndexType;
  status: IndexStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface AvailableIndex {
  id: string;
  key: string;
  type: IndexTypeName;
}

export type IndexTarget =
  | "catalog_items"
  | "products"
  | "product_variants"
  | "collections"
  | "records"
  | "media"
  | "booking_services"
  | "booking_resources"
  | "booking_offerings"
  | "spaces"
  | "identities"
  | "identity_records"
  | "access"
  | "access_offerings"
  | "subscriptions"
  | "companies"
  | "company_locations"
  | "company_grants"
  | "carts"
  | "orders"
  | "order_booking_lines"
  | "order_invoices"
  | "payments"
  | "promotions"
  | "promotion_codes"
  | "inventory_items"
  | "inventory_levels"
  | "inventory_movements"
  | "inventory_units"
  | "fulfillments"
  | "rentals"
  | "returns"
  | "conversations"
  | "calls"
  | "messages"
  | "suppressions"
  | "actions"
  | "digital_purchases"
  | "digital_library_files"
  | "locations"
  | "markets"
  | "sales_channels"
  | "payment_options"
  | "zones"
  | "tax_categories"
  | "shipping_profiles"
  | "shipping_methods"
  | "price_lists"
  | "inboxes"
  | "audit_logs"
  | "jobs"
  | "automations"
  | "automation_runs"
  | "fiscal_devices"
  | "fiscal_receipts"
  | "experiments"
  | "layouts"
  | "platform_spaces"
  | "platform_identities"
  | "space_grants"
  | "everyone_access_grants"
  | "standard_spaces"
  | "networks";

export interface CreateIndexParams {
  space_id: string;
  id: string;
  key: string;
  type: IndexType;
  replaces?: IndexReplacement;
}

export interface FindIndexesParams {
  space_id: string;
  status?: IndexStatus["type"];
  limit?: number;
  cursor?: string | null;
}

export interface GetIndexParams {
  space_id: string;
  id: string;
}

export interface GetIndexByKeyParams {
  space_id: string;
  key: string;
}

export interface DeleteIndexParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface AvailableIndexesParams {
  space_id: string;
  target: IndexTarget;
  collection_id?: string;
}

type Lower<T> = { gt: T; gte?: never } | { gte: T; gt?: never };
type Upper<T> = { lt: T; lte?: never } | { lte: T; lt?: never };
type Bounds<T> =
  | (Lower<T> & (Upper<T> | { lt?: never; lte?: never }))
  | (Upper<T> & { gt?: never; gte?: never });

export type LookupRange = Bounds<number> | Bounds<string>;
export type LookupScalar = string | number;

export interface LookupQueryParams {
  values: [...LookupScalar[], LookupScalar | LookupRange];
  direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface ListQueryParams {
  limit?: number;
  cursor?: string | null;
}

export interface CollectionQueryParams {
  query?: string;
  limit?: number;
  cursor?: string | null;
}

export type RecordStatusFilter =
  | "draft"
  | "scheduled"
  | "scheduled_failed"
  | "active"
  | "draft_update"
  | "scheduled_update"
  | "scheduled_update_failed"
  | "archived"
  | "final"
  | "withdrawn"
  | "deleting";

export interface CollectionRecordSearchParams {
  identity_key?: string;
  query?: string;
  mode?: "keyword" | "semantic" | "hybrid";
  status?: RecordStatusFilter;
  filters?: FieldQuery[];
  sort_field?: "key" | "status" | "created_at" | "updated_at" | (string & {});
  sort_direction?: SortDirection;
  created_at_from?: EpochMilliseconds;
  created_at_to?: EpochMilliseconds;
  limit?: number;
  cursor?: string | null;
}

export type CollectionRecordQueryParams = LookupQueryParams | CollectionRecordSearchParams;

export interface CollectionFindParams {
  space_id: string;
  index: string;
  key?: string;
  query?: string;
  status?: "active" | "draft" | "archived" | "deleting";
  sort_field?: "key" | "status" | "created_at" | "updated_at";
  sort_direction?: SortDirection;
  created_at_from?: EpochMilliseconds;
  created_at_to?: EpochMilliseconds;
  limit?: number;
  cursor?: string | null;
}

export type CollectionRecordFindParams = {
  space_id: string;
  collection_id: string;
  index: string;
} & CollectionRecordQueryParams;

export type StorefrontCollectionRecordFindParams =
  | ({ collection_id: string; index: string } & Omit<CollectionRecordSearchParams, "status">)
  | ({ collection_id: string; index: string } & LookupQueryParams);

export interface ProductSearchQueryParams {
  query?: string;
  mode?: "keyword" | "semantic" | "hybrid";
  status?: "active" | "draft" | "archived";
  records?: IndexRecordQuery[];
  sort_field?: "key" | "position" | "status" | "created_at" | "updated_at";
  sort_direction?: SortDirection;
  created_at_from?: EpochMilliseconds;
  created_at_to?: EpochMilliseconds;
  limit?: number;
  cursor?: string | null;
}

export type ProductQueryParams = LookupQueryParams | ProductSearchQueryParams;

export interface BookingServiceQueryParams {
  status?: "draft" | "active" | "archived";
  sort_field?: "key" | "position" | "status" | "created_at" | "updated_at";
  sort_direction?: SortDirection;
  created_at_from?: EpochMilliseconds;
  created_at_to?: EpochMilliseconds;
  query?: string;
  mode?: "keyword" | "semantic" | "hybrid";
  records?: IndexRecordQuery[];
  limit?: number;
  cursor?: string | null;
}

export interface StorefrontBookingServiceQueryParams {
  sales_channel_id?: string;
  market_id?: string;
  price_list_id?: string;
  company_id?: string;
  company_location_id?: string;
  include_price?: boolean;
  query?: string;
  mode?: "keyword" | "semantic" | "hybrid";
  records?: IndexRecordQuery[];
  limit?: number;
  cursor?: string | null;
}

export interface BookingResourceQueryParams {
  query?: string;
  status?: "draft" | "active" | "archived" | "deleting";
  records?: IndexRecordQuery[];
  sort_field?: "key" | "position" | "status" | "created_at" | "updated_at";
  sort_direction?: SortDirection;
  created_at_from?: EpochMilliseconds;
  created_at_to?: EpochMilliseconds;
  limit?: number;
  cursor?: string | null;
}

export interface StorefrontBookingResourceQueryParams {
  sales_channel_id?: string;
  market_id?: string;
  price_list_id?: string;
  company_id?: string;
  company_location_id?: string;
  booking_offering_id?: string;
  query?: string;
  mode?: "keyword" | "semantic" | "hybrid";
  records?: IndexRecordQuery[];
  limit?: number;
  cursor?: string | null;
}

export interface NetworkSpaceQueryParams {
  query?: string;
  mode?: "keyword" | "semantic" | "hybrid";
  records?: IndexRecordQuery[];
  limit?: number;
  cursor?: string | null;
}

export interface IdentityQueryParams {
  identity_scope?: IdentityScope;
  query?: string;
  records?: IndexRecordQuery[];
  type?: IdentitySearchType;
  has_contact?: boolean;
  has_cart?: boolean;
  has_order?: boolean;
  has_user_action?: boolean;
  has_delegate?: boolean;
  sort_field?: "id" | "email" | "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export type IdentityRecordAnyPresent =
  | "contact"
  | "order"
  | { collection_id: string; link_field_id: string; field_id: string };

export type IdentityRecordFieldFilter =
  | { type: "missing"; field_id: string }
  | { type: "present"; field_id: string }
  | { type: "text"; field_id: string; values: string[] }
  | { type: "identity"; field_id: string; identity_ids: string[] }
  | {
      type: "date";
      field_id: string;
      operation: "equals" | "greater_than" | "greater_than_or_equal" | "less_than" | "less_than_or_equal";
      value: string;
    };

export interface IdentityRecordQueryParams {
  query?: string;
  any_present?: IdentityRecordAnyPresent[];
  records?: IndexRecordQuery[];
  filters?: IdentityRecordFieldFilter[];
  direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export type IdentityRecordEntry = { type: "no_local_record" } | { type: "local_record"; record_id: string };

export interface IdentityRecordRow {
  identity: IdentitySearchSnapshot;
  entry: IdentityRecordEntry;
}

export type CatalogItemQueryParams = import("./price").CatalogQueryParams;

export type IdentityFindParams = {
  space_id: string;
  index: string;
} & IdentityQueryParams;

export type IdentityRecordsFindParams = {
  space_id: string;
  index: string;
} & IdentityRecordQueryParams;

export type IdentityRecordMatch = IdentityRecordRow;

export type PlatformSpaceTypeFilter =
  | "isolated_network"
  | "shared_network"
  | "hybrid_network"
  | "standard"
  | "standard_test";

export type PlatformSpaceStatusFilter =
  | "active"
  | "suspended"
  | "archiving"
  | "archived"
  | "deleting";

export interface PlatformSpacesFindParams {
  space_id: string;
  index: string;
  query?: string;
  type?: PlatformSpaceTypeFilter;
  status?: PlatformSpaceStatusFilter;
  limit?: number;
  cursor?: string | null;
  sort_field?: "key";
  sort_direction?: SortDirection;
}

export interface PlatformIdentitiesFindParams {
  space_id: string;
  index: string;
  query?: string;
  limit?: number;
  cursor?: string | null;
  sort_field?: "email";
  sort_direction?: SortDirection;
}

export interface MeFindBookingsParams {
  space_id: string;
  index: string;
  from?: EpochMilliseconds;
  to?: EpochMilliseconds;
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface MeFindSpaceGrantsParams {
  index: string;
  limit?: number;
  cursor?: string | null;
}

export interface MeFindSpacesParams {
  index: string;
  query?: string;
  type?: PlatformSpaceTypeFilter;
  status?: PlatformSpaceStatusFilter;
  limit?: number;
  cursor?: string | null;
  sort_field?: "key";
  sort_direction?: SortDirection;
}
