import type { CalendarDate } from "./time";
import type { Currency } from "./common";

export interface SpaceStatusCountSegments {
  products_by_status: "active" | "draft" | "archived";
  booking_services_by_status: "active" | "draft" | "archived" | "deleting";
  booking_resources_by_status: "active" | "draft" | "archived" | "deleting";
  collections_by_status: "active" | "draft" | "archived" | "deleting";
  records_by_status: "active" | "draft" | "scheduled" | "archived" | "deleting" | "final" | "withdrawn";
  broadcasts_by_status: "draft" | "scheduled" | "sending" | "sent";
  conversations_by_status: "flow" | "agent" | "waiting_for_space" | "waiting_for_identity" | "active" | "snoozed" | "resolved";
  carts_by_status: "active" | "abandoned" | "converted" | "superseded" | "merged" | "expired";
  identities_by_verification: "anonymous" | "verified";
  orders_by_status: "pending" | "confirmed" | "partially_cancelled" | "cancelled";
  order_product_items_by_status: "pending" | "confirmed" | "cancelled";
  open_recurring_subscriptions_by_status: "awaiting_activation" | "active" | "blocked" | "paused";
  open_rentals_by_status: "waiting" | "active" | "ending";
  open_payments_by_type: "stripe_checkout" | "stripe_card" | "monri_checkout" | "monri_card" | "recorded";
  open_shipments_by_type: "fulfillment_job" | "fulfillment";
}

export type SpaceStatusCountType = keyof SpaceStatusCountSegments;

export type SpaceCountDayType =
  | "products_created_day"
  | "booking_services_created_day"
  | "records_created_day"
  | "identities_created_day"
  | "orders_placed_day"
  | "page_views_day"
  | "booked_slots_day"
  | "missed_calls_day"
  | "call_seconds_day";

export type SpaceCountUniqueDayType = "unique_buyers_day" | "unique_visitors_day";

export type SpaceCountSegmentedDayType =
  | "placed_value_by_market_day"
  | "refunded_value_by_market_day"
  | "page_views_by_page_day"
  | "actions_by_key_day"
  | "page_views_by_country_day"
  | "page_views_by_referrer_day"
  | "calls_by_outcome_day"
  | "booked_minutes_by_resource_day"
  | "booking_lines_by_status_day"
  | "bookings_by_sales_channel_day"
  | "messages_sent_by_rule_day"
  | "booking_lines_by_resource_day"
  | "booking_lines_by_start_hour_day"
  | "invoices_issued_by_location_day"
  | "payments_by_method_day"
  | "payments_by_cashier_day"
  | "receivables_by_market_due_day"
  | "sales_by_access_offering_day";

export type SpaceCountMarketDayType =
  | "paid_value_by_location_day"
  | "invoiced_value_by_location_day"
  | "invoiced_value_by_service_day"
  | "paid_value_by_resource_day"
  | "paid_value_by_method_day"
  | "paid_value_by_cashier_day";

export type SpaceCountLocationDayType =
  | "booking_lines_by_location_status_day"
  | "bookings_by_location_sales_channel_day"
  | "booked_minutes_by_location_resource_day";

export type SpaceCountResourceDayType = "booking_lines_by_resource_status_day";

export type SpaceCountBookingOutcome = "attended" | "no_show" | "cancelled";

export type SpaceCountReportType =
  | SpaceCountDayType
  | SpaceCountUniqueDayType
  | SpaceCountSegmentedDayType
  | SpaceCountMarketDayType
  | SpaceCountLocationDayType
  | SpaceCountResourceDayType;

export interface SpaceCountSegment<Segment extends string = string> {
  segment: Segment;
  value: number;
}

export type SpaceStatusCount = {
  [Type in SpaceStatusCountType]: {
    type: Type;
    segments: SpaceCountSegment<SpaceStatusCountSegments[Type]>[];
  };
}[SpaceStatusCountType];

export interface SpaceStatusCounts {
  counts: SpaceStatusCount[];
}

export interface GetSpaceStatusCountsParams {
  space_id: string;
  types: SpaceStatusCountType[];
}

export type SpaceCountTotalRead =
  | { type: SpaceCountDayType | SpaceCountUniqueDayType; market_id?: never; location_id?: never; booking_resource_id?: never; segment?: never }
  | { type: SpaceCountSegmentedDayType; market_id?: never; location_id?: never; booking_resource_id?: never; segment: string }
  | { type: SpaceCountMarketDayType; market_id: string; location_id?: never; booking_resource_id?: never; segment: string }
  | { type: SpaceCountLocationDayType; market_id?: never; location_id: string; booking_resource_id?: never; segment: string }
  | { type: SpaceCountResourceDayType; market_id?: never; location_id?: never; booking_resource_id: string; segment: string };

export type SpaceCountBreakdownRead =
  | { type: SpaceCountSegmentedDayType; market_id?: never; location_id?: never; booking_resource_id?: never; limit?: number }
  | { type: SpaceCountMarketDayType; market_id: string; location_id?: never; booking_resource_id?: never; limit?: number }
  | { type: SpaceCountLocationDayType; market_id?: never; location_id: string; booking_resource_id?: never; limit?: number }
  | { type: SpaceCountResourceDayType; market_id?: never; location_id?: never; booking_resource_id: string; limit?: number };

export type SpaceCountSeriesRead =
  | { type: SpaceCountDayType; market_id?: never; location_id?: never; booking_resource_id?: never; segment?: never }
  | { type: SpaceCountSegmentedDayType; market_id?: never; location_id?: never; booking_resource_id?: never; segment: string }
  | { type: SpaceCountMarketDayType; market_id: string; location_id?: never; booking_resource_id?: never; segment: string }
  | { type: SpaceCountLocationDayType; market_id?: never; location_id: string; booking_resource_id?: never; segment: string }
  | { type: SpaceCountResourceDayType; market_id?: never; location_id?: never; booking_resource_id: string; segment: string };

export interface GetSpaceCountReportParams {
  space_id: string;
  from: CalendarDate;
  to: CalendarDate;
  totals?: SpaceCountTotalRead[];
  breakdowns?: SpaceCountBreakdownRead[];
  series?: SpaceCountSeriesRead[];
}

export interface SpaceCountTotal {
  type: SpaceCountReportType;
  market_id: string | null;
  location_id: string | null;
  booking_resource_id: string | null;
  segment: string | null;
  value: number;
}

export interface SpaceCountCurrencyValue {
  currency: Currency;
  value: number;
}

export type SpaceCountOtherValue =
  | { type: "count"; value: number }
  | { type: "money"; currencies: SpaceCountCurrencyValue[] };

export interface SpaceCountBreakdown {
  type: SpaceCountSegmentedDayType | SpaceCountMarketDayType | SpaceCountLocationDayType | SpaceCountResourceDayType;
  market_id: string | null;
  location_id: string | null;
  booking_resource_id: string | null;
  segments: SpaceCountSegment[];
  other_segments: number;
  other_value: SpaceCountOtherValue;
}

export interface SpaceCountPoint {
  day: CalendarDate;
  value: number;
}

export interface SpaceCountSeries {
  type: SpaceCountDayType | SpaceCountSegmentedDayType | SpaceCountMarketDayType | SpaceCountLocationDayType | SpaceCountResourceDayType;
  market_id: string | null;
  location_id: string | null;
  booking_resource_id: string | null;
  segment: string | null;
  points: SpaceCountPoint[];
}

export interface SpaceCountReport {
  from: CalendarDate;
  to: CalendarDate;
  totals: SpaceCountTotal[];
  breakdowns: SpaceCountBreakdown[];
  series: SpaceCountSeries[];
}
