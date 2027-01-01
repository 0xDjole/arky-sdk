import type { CalendarDate } from "./time";
import type { Currency } from "./common";

export interface SpaceStatusCountSegments {
  products_by_status: "active" | "draft" | "archived";
  booking_services_by_status: "active" | "draft" | "archived";
  booking_resources_by_status: "active" | "draft" | "archived" | "deleting";
  collections_by_status: "active" | "draft" | "archived" | "deleting";
  records_by_status: "active" | "draft" | "scheduled" | "archived" | "deleting" | "final" | "withdrawn";
  automations_by_status: "draft" | "active" | "paused";
  conversations_by_status: "flow" | "agent" | "waiting_for_space" | "waiting_for_party" | "peer_chat" | "snoozed" | "resolved";
  carts_by_status: "active" | "abandoned" | "converted" | "superseded" | "merged" | "expired";
  identities_by_verification: "unverified" | "verified";
  orders_by_status: "pending" | "confirmed" | "partially_cancelled" | "cancelled";
  order_product_lines_by_status: "pending" | "confirmed" | "cancelled";
  open_recurring_subscriptions_by_status: "awaiting_activation" | "active" | "blocked" | "paused";
  open_rentals_by_status: "waiting" | "active" | "ending";
  open_fulfillments: "open";
  open_payments_by_type: "stripe_checkout" | "stripe_card" | "monri_checkout" | "monri_card" | "recorded";
}

export type SpaceStatusCountType = keyof SpaceStatusCountSegments;

export type SpaceCountDayType =
  | "products_created_day"
  | "booking_services_created_day"
  | "records_created_day"
  | "identities_created_day"
  | "orders_placed_day"
  | "page_views_day"
  | "booking_lines_day"
  | "missed_calls_day"
  | "call_seconds_day";

export type SpaceCountUniqueDayType = "unique_identities_day" | "unique_visitors_day" | "unique_visitors_by_sales_channel_day";

export type SpaceCountSegmentedDayType =
  | "placed_value_by_market_day"
  | "refunded_value_by_market_day"
  | "page_views_by_page_day"
  | "actions_by_key_day"
  | "page_views_by_country_day"
  | "page_views_by_referrer_day"
  | "page_views_by_sales_channel_day"
  | "calls_by_outcome_day"
  | "booked_minutes_by_resource_day"
  | "booking_lines_by_status_day"
  | "booking_lines_by_sales_channel_day"
  | "messages_sent_by_automation_day"
  | "ai_spend_nanodollars_by_step_day"
  | "booking_lines_by_resource_day"
  | "booking_lines_by_start_hour_day"
  | "invoices_issued_by_location_day"
  | "payments_by_method_day"
  | "payments_recorded_by_day"
  | "receivables_by_market_due_day"
  | "new_subscriptions_by_access_offering_day";

export type SpaceCountMarketDayType =
  | "paid_value_by_location_day"
  | "invoiced_value_by_location_day"
  | "invoiced_value_by_service_day"
  | "paid_value_by_resource_day"
  | "paid_value_by_method_day"
  | "paid_value_recorded_by_day";

export type SpaceCountLocationDayType =
  | "booking_lines_by_location_status_day"
  | "booking_lines_by_location_sales_channel_day"
  | "booked_minutes_by_location_resource_day";

export type SpaceCountResourceDayType = "booking_lines_by_resource_status_day";

export type SpaceCountBaseType =
  | "collections"
  | "records"
  | "booking_services"
  | "products"
  | "booking_resources"
  | "sellable_accesses"
  | "media"
  | "space_grants"
  | "automations"
  | "webhooks"
  | "inboxes"
  | "identity_batches"
  | "test_spaces"
  | "locations";

export type SpaceCountMonthType =
  | "booking_lines_month"
  | "products_created_month"
  | "booking_services_created_month"
  | "records_created_month"
  | "identities_created_month"
  | "orders_placed_month"
  | "page_views_month"
  | "placed_value_by_market_month"
  | "page_views_by_page_month"
  | "actions_by_key_month"
  | "page_views_by_country_month"
  | "page_views_by_referrer_month"
  | "page_views_by_sales_channel_month"
  | "refunded_value_by_market_month"
  | "unique_identities_month"
  | "unique_visitors_month"
  | "unique_visitors_by_sales_channel_month"
  | "calls_by_outcome_month"
  | "booked_minutes_by_resource_month"
  | "booking_lines_by_status_month"
  | "booking_lines_by_sales_channel_month"
  | "paid_value_by_location_month"
  | "booking_lines_by_location_status_month"
  | "booking_lines_by_location_sales_channel_month"
  | "messages_sent_by_automation_month"
  | "booking_lines_by_resource_month"
  | "booking_lines_by_resource_status_month"
  | "booked_minutes_by_location_resource_month"
  | "invoices_issued_by_location_month"
  | "invoiced_value_by_location_month"
  | "invoiced_value_by_service_month"
  | "paid_value_by_resource_month"
  | "payments_by_method_month"
  | "paid_value_by_method_month"
  | "payments_recorded_by_month"
  | "paid_value_recorded_by_month"
  | "receivables_by_market_due_month"
  | "new_subscriptions_by_access_offering_month"
  | "delivered_by_subscription_party_month"
  | "returned_by_subscription_party_month"
  | "agent_seconds_by_login_month"
  | "ai_spend_nanodollars_by_login_month"
  | "ai_spend_nanodollars_by_step_month"
  | "model_input_tokens_by_login_month"
  | "model_cached_input_tokens_by_login_month"
  | "model_output_tokens_by_login_month"
  | "embedding_tokens_by_login_month"
  | "transcriptions_by_login_month"
  | "call_seconds_by_login_month"
  | "sms_by_login_month"
  | "viber_messages_by_login_month"
  | "whats_app_messages_by_login_month"
  | "emails_by_login_month";

export type SpaceCountOtherStatusType =
  | "uses_by_promotion"
  | "uses_by_promotion_code"
  | "experiment_variant_eligible"
  | "experiment_variant_converted"
  | "experiment_variant_excluded"
  | "experiment_variant_awaiting_day"
  | "experiment_variant_kept_converted"
  | "experiment_variant_kept_excluded"
  | "experiment_variant_kept_unconverted_day";

export type SpaceCountBookingOutcome = "attended" | "no_show" | "cancelled";

export type SpaceCountReportType =
  | SpaceCountBaseType
  | SpaceStatusCountType
  | SpaceCountOtherStatusType
  | SpaceCountDayType
  | SpaceCountUniqueDayType
  | SpaceCountSegmentedDayType
  | SpaceCountMarketDayType
  | SpaceCountLocationDayType
  | SpaceCountResourceDayType
  | SpaceCountMonthType;

export type SpaceCountType = SpaceCountReportType;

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
  type: SpaceCountReportType;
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
  type: SpaceCountType;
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
