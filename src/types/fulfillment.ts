import type { CalendarMonth, EpochMilliseconds } from "./time";
import type {
  CommerceParty,
  EmailContact,
  Money,
  OptionalText,
  PlaceOfSale,
  PostalAddress,
  SortDirection,
  UnitSpan,
} from "./common";
import type { FiscalJurisdiction } from "./market";
import type { DocumentItem } from "./invoice";
import type { DeliveryTiming } from "./order";
import type { GrantUnit, MinimumScope } from "./accessOffering";
import type { InventoryRequirement } from "./product";

export interface Tracking {
  carrier: string;
  number: string;
  url: OptionalText;
}

export type FulfillmentType =
  | {
      type: "order_delivery";
      order_id: string;
      order_delivery_id: string;
      timing: DeliveryTiming;
    }
  | {
      type: "rental_replacement";
      predecessor_inventory_unit_id: string;
      predecessor_fulfillment_line_id: string;
      predecessor_unit_index: number;
      overlap_authorized: boolean;
    };

export type ManualDeliveryLocation = { type: "unassigned" } | { type: "assigned"; location_id: string };

export type FulfillmentDestination =
  | { type: "address"; address: PostalAddress }
  | { type: "erased"; country: string };

export type FulfillmentMethod =
  | {
      type: "automatic_delivery";
      destination: FulfillmentDestination;
      location_id: string;
      trackings: Tracking[];
    }
  | {
      type: "manual_delivery";
      destination: FulfillmentDestination;
      location: ManualDeliveryLocation;
      trackings: Tracking[];
    }
  | { type: "pickup"; location_id: string };

export type FulfillmentHoldReason =
  | { type: "awaiting_payment" }
  | { type: "awaiting_location_choice" }
  | { type: "out_of_stock" }
  | { type: "space"; note: string }
  | { type: "handed_back"; note: string }
  | { type: "space_erased" }
  | { type: "handed_back_erased" };

export interface FulfillmentHold {
  id: string;
  reason: FulfillmentHoldReason;
  created_at: EpochMilliseconds;
}

export type FulfillmentExecutionTiming =
  | { type: "on_time" }
  | { type: "late"; reason: string };

export interface FulfillmentExecution {
  executed_at: EpochMilliseconds;
  timing: FulfillmentExecutionTiming;
}

export type FulfillmentStatus =
  | { type: "open" }
  | { type: "packed" }
  | { type: "ready"; ready_at: EpochMilliseconds }
  | { type: "dispatched"; execution: FulfillmentExecution }
  | { type: "delivered"; execution: FulfillmentExecution; delivered_at: EpochMilliseconds }
  | { type: "collected"; execution: FulfillmentExecution }
  | { type: "cancelled"; cancelled_at: EpochMilliseconds };

export type FulfillmentStatusName = FulfillmentStatus["type"];

export interface SelectedUnit {
  unit_index: number;
  inventory_unit_id: string;
}

export type RentalIssueStatus = { type: "included" } | { type: "cancelled" } | { type: "moved" };

export type FulfillmentLineType =
  | {
      type: "order_product";
      order_line_id: string;
      order_unit_spans: UnitSpan[];
      cancelled_units: UnitSpan[];
      moved_units: UnitSpan[];
    }
  | { type: "rental_issue"; rental_id: string; grant_version_id: string; status: RentalIssueStatus }
  | { type: "rental_replacement"; rental_id: string; grant_version_id: string };

export interface FulfillmentLine {
  id: string;
  space_id: string;
  fulfillment_id: string;
  position: number;
  type: FulfillmentLineType;
  selected_units: SelectedUnit[];
  lot_reference: OptionalText;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type FulfillmentBuyer =
  | { type: "identity"; identity_id: string }
  | { type: "company"; company_id: string; company_name: string }
  | {
      type: "company_location";
      company_id: string;
      company_name: string;
      company_location_id: string;
      company_location_name: string;
    };

export interface FulfillmentContact {
  email: EmailContact | null;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  buyer: FulfillmentBuyer;
}

export type FulfillmentPlaceOfSale =
  | { type: "none" }
  | { type: "location"; location_id: string; jurisdiction: FiscalJurisdiction | null };

export interface Fulfillment {
  id: string;
  space_id: string;
  type: FulfillmentType;
  method: FulfillmentMethod;
  holds: FulfillmentHold[];
  status: FulfillmentStatus;
  lines: FulfillmentLine[];
  order_number: string | null;
  contact: FulfillmentContact;
  place_of_sale: FulfillmentPlaceOfSale;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface FulfillmentItem {
  fulfillment_line_id: string;
  order_number: string | null;
  product_id: string;
  product_key: string;
  variant_id: string;
  variant_key: string;
  variant_sku: string | null;
  document_item: DocumentItem;
  quantity: number;
  inventory_requirements: InventoryRequirement[];
}

export interface FulfillmentSplitLine {
  fulfillment_line_id: string;
  unit_spans: UnitSpan[];
}

export interface FulfillmentPackLine {
  fulfillment_line_id: string;
  selected_units: SelectedUnit[];
  lot_reference: OptionalText;
}

export interface FulfillmentLotReference {
  fulfillment_line_id: string;
  lot_reference: string;
}

export type FulfillmentCommand =
  | { type: "move"; to_location_id: string }
  | {
      type: "split";
      fulfillment_id: string;
      to_location_id: string;
      lines: FulfillmentSplitLine[];
    }
  | { type: "hand_back"; note: string }
  | { type: "hold"; note: string }
  | { type: "release_hold"; hold_id: string }
  | { type: "pack"; lines: FulfillmentPackLine[] }
  | { type: "undo_packing" }
  | { type: "ready"; notify_user: boolean }
  | {
      type: "fulfill";
      timing: FulfillmentExecutionTiming;
      notify_user: boolean;
      trackings?: Tracking[];
      lot_references?: FulfillmentLotReference[];
    };

export interface GetFulfillmentParams {
  space_id: string;
  fulfillment_id: string;
}

export interface ActOnFulfillmentParams extends GetFulfillmentParams {
  expected_updated_at: EpochMilliseconds;
  command: FulfillmentCommand;
  fiscal_device_id: string | null;
  cashier_name?: string | null;
  cashier_tax_id?: string | null;
}

export interface UpdateFulfillmentTrackingParams extends GetFulfillmentParams {
  expected_updated_at: EpochMilliseconds;
  trackings: Tracking[];
}

export interface MarkFulfillmentDeliveredParams extends GetFulfillmentParams {
  expected_updated_at: EpochMilliseconds;
  delivered_at: EpochMilliseconds;
  notify_user: boolean;
}

export interface RecordPickupCashParams extends GetFulfillmentParams {
  id: string;
  expected_fulfillment_updated_at: EpochMilliseconds;
  fiscal_device_id: string | null;
  money: Money;
  reference: string | null;
  cashier_name?: string | null;
  cashier_tax_id?: string | null;
}

export interface PickupCash {
  order_id: string;
  place_of_sale: PlaceOfSale;
  due: Money;
}

export interface FindFulfillmentsParams {
  space_id: string;
  order_ids?: string[];
  rental_id?: string;
  location_id?: string;
  hold?: FulfillmentHoldReason["type"];
  on_hold?: boolean;
  inventory_item_id?: string;
  status?: FulfillmentStatusName;
  scheduled_from?: EpochMilliseconds;
  scheduled_to?: EpochMilliseconds;
  sort_field?: "created_at" | "updated_at" | "scheduled_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface FulfillmentFindParams extends FindFulfillmentsParams {
  index: string;
}

export interface FindFulfillmentsByOrderParams {
  space_id: string;
  order_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface FindFulfillmentsByRentalParams {
  space_id: string;
  rental_id: string;
  limit?: number;
  cursor?: string | null;
}

export type UserFulfillmentMethod =
  | { type: "delivery" }
  | { type: "pickup"; location_id: string };

export type UserFulfillmentStatus =
  | { type: "scheduled" }
  | { type: "pending" }
  | { type: "packed" }
  | { type: "ready_for_pickup"; ready_at: EpochMilliseconds }
  | { type: "dispatched"; dispatched_at: EpochMilliseconds }
  | { type: "delivered"; dispatched_at: EpochMilliseconds; delivered_at: EpochMilliseconds }
  | { type: "collected"; collected_at: EpochMilliseconds }
  | { type: "cancelled"; cancelled_at: EpochMilliseconds };

export interface UserOrderFulfillmentLine {
  order_line_id: string;
  unit_spans: UnitSpan[];
}

export interface UserOrderFulfillment {
  id: string;
  order_delivery_id: string;
  method: UserFulfillmentMethod;
  status: UserFulfillmentStatus;
  timing: DeliveryTiming;
  lines: UserOrderFulfillmentLine[];
  trackings: Tracking[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface FindUserOrderFulfillmentsParams {
  space_id: string;
  order_id: string;
  limit?: number;
  cursor?: string | null;
}

export type MinimumProgressUnavailableReason =
  | "no_minimum"
  | "incomplete_source_evidence"
  | "incomplete_return_evidence"
  | "arithmetic_overflow"
  | "history_limit"
  | "per_location";

export type MinimumProgressMonthState =
  | {
      type: "available";
      scope: MinimumScope;
      unit: GrantUnit;
      delivered_quantity: number;
      returned_quantity: number;
      current_quantity: number;
      minimum_quantity: number;
      remaining_quantity: number;
      grace: boolean;
      paused: boolean;
      inactive: boolean;
    }
  | { type: "unavailable"; reason: MinimumProgressUnavailableReason };

export interface MinimumProgressMonth {
  month: CalendarMonth;
  timezone: string;
  starts_at: EpochMilliseconds;
  ends_at: EpochMilliseconds;
  grant_id: string | null;
  progress: MinimumProgressMonthState;
}

export type MinimumProgressState =
  | { type: "available"; current: MinimumProgressMonth; history: MinimumProgressMonth[] }
  | { type: "unavailable"; reason: MinimumProgressUnavailableReason };

export interface MinimumProgress {
  party: CommerceParty;
  state: MinimumProgressState;
}

export type ClientGetMinimumProgressParams =
  | { space_id: string; identity_id: string; company_id?: never; company_location_id?: never }
  | { space_id: string; identity_id?: never; company_id: string; company_location_id?: never }
  | { space_id: string; identity_id?: never; company_id?: never; company_location_id: string };

export type GetMinimumProgressParams = ClientGetMinimumProgressParams;
