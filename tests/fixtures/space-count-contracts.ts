import type {
  createArky,
  Currency,
  SpaceCountBookingOutcome,
  SpaceCountBreakdown,
  SpaceCountBreakdownRead,
  SpaceCountOtherValue,
  GetSpaceCountReportParams,
  GetSpaceStatusCountsParams,
  SpaceCountDayType,
  SpaceCountReportType,
  SpaceCountSegmentedDayType,
  SpaceCountSeriesRead,
  SpaceCountTotal,
  SpaceCountTotalRead,
  SpaceStatusCount,
  SpaceStatusCountSegments,
  SpaceStatusCountType,
} from "arky-sdk";

type Admin = ReturnType<typeof createArky>;
type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Accepts<T, V> = V extends T ? true : false;
type Segment<Type extends SpaceStatusCountType> = Extract<SpaceStatusCount, { type: Type }>["segments"][number]["segment"];

export type SpaceCountContracts = [
  Assert<Equal<SpaceCountBreakdown["other_value"], SpaceCountOtherValue>>,
  Assert<Equal<SpaceCountOtherValue, { type: "count"; value: number } | { type: "money"; currencies: { currency: Currency; value: number }[] }>>,
  Assert<Equal<SpaceStatusCountSegments["open_recurring_subscriptions_by_status"], "awaiting_activation" | "active" | "blocked" | "paused">>,
  Assert<Equal<SpaceStatusCountSegments["open_rentals_by_status"], "waiting" | "active" | "ending">>,
  Assert<
    Equal<
      SpaceStatusCountSegments["open_payments_by_type"],
      "stripe_checkout" | "stripe_card" | "monri_checkout" | "monri_card" | "recorded"
    >
  >,
  Assert<Equal<SpaceStatusCountSegments["identities_by_verification"], "unverified" | "verified">>,
  Assert<Equal<"users_by_link" extends SpaceStatusCountType ? true : false, false>>,
  Assert<Equal<SpaceStatusCountSegments["open_fulfillments"], "open">>,
  Assert<Equal<SpaceStatusCountSegments["automations_by_status"], "draft" | "active" | "paused">>,
  Assert<Equal<SpaceStatusCountSegments["booking_services_by_status"], "active" | "draft" | "archived">>,
  Assert<Equal<SpaceStatusCountSegments["conversations_by_status"], "flow" | "agent" | "waiting_for_space" | "waiting_for_party" | "peer_chat" | "snoozed" | "resolved">>,
  Assert<Equal<Segment<"conversations_by_status">, SpaceStatusCountSegments["conversations_by_status"]>>,
  Assert<Equal<Segment<"open_recurring_subscriptions_by_status">, SpaceStatusCountSegments["open_recurring_subscriptions_by_status"]>>,
  Assert<Equal<Segment<"open_rentals_by_status">, SpaceStatusCountSegments["open_rentals_by_status"]>>,
  Assert<Equal<Segment<"open_payments_by_type">, SpaceStatusCountSegments["open_payments_by_type"]>>,
  Assert<Equal<Segment<"open_fulfillments">, SpaceStatusCountSegments["open_fulfillments"]>>,
  Assert<Equal<Accepts<SpaceStatusCountType, "open_shipments_by_type">, false>>,
  Assert<Accepts<SpaceCountDayType, "booking_lines_day">>,
  Assert<Equal<Extract<SpaceCountReportType, `booking_lines_${string}`>, "booking_lines_day" | "booking_lines_month" | "booking_lines_by_status_day" | "booking_lines_by_sales_channel_day" | "booking_lines_by_resource_day" | "booking_lines_by_start_hour_day" | "booking_lines_by_location_status_day" | "booking_lines_by_location_sales_channel_day" | "booking_lines_by_resource_status_day" | "booking_lines_by_status_month" | "booking_lines_by_sales_channel_month" | "booking_lines_by_location_status_month" | "booking_lines_by_location_sales_channel_month" | "booking_lines_by_resource_month" | "booking_lines_by_resource_status_month">>,
  Assert<Accepts<SpaceCountTotalRead, { type: "booking_lines_day" }>>,
  Assert<Equal<Accepts<SpaceCountTotalRead, { type: "booking_lines_day"; segment: string }>, false>>,
  Assert<Accepts<SpaceCountSeriesRead, { type: "booking_lines_day" }>>,
  Assert<Accepts<SpaceCountTotal["type"], "booking_lines_day">>,
  Assert<Equal<Accepts<SpaceStatusCountType, "booking_lines_day">, false>>,
  Assert<Equal<Accepts<SpaceCountReportType, "open_payments_by_type">, true>>,
  Assert<Equal<SpaceCountBookingOutcome, "attended" | "no_show" | "cancelled">>,
  Assert<Accepts<SpaceCountReportType, "booked_minutes_by_resource_day">>,
  Assert<Accepts<SpaceCountReportType, "booking_lines_by_status_day">>,
  Assert<Accepts<SpaceCountReportType, "booking_lines_by_sales_channel_day">>,
  Assert<Accepts<SpaceCountReportType, "paid_value_by_location_day">>,
  Assert<Accepts<SpaceCountReportType, "messages_sent_by_automation_day">>,
  Assert<Equal<Accepts<SpaceCountReportType, "messages_sent_by_notification_day">, false>>,
  Assert<Accepts<SpaceCountTotalRead, { type: "booking_lines_by_status_day"; segment: string }>>,
  Assert<Accepts<SpaceCountTotalRead, { type: "paid_value_by_location_day"; market_id: string; segment: string }>>,
  Assert<Equal<Accepts<SpaceCountTotalRead, { type: "paid_value_by_location_day"; segment: string }>, false>>,
  Assert<Equal<Accepts<SpaceCountTotalRead, { type: "booked_minutes_by_resource_day"; market_id: string; segment: string }>, false>>,
  Assert<Accepts<SpaceCountBreakdownRead, { type: "messages_sent_by_automation_day"; limit: number }>>,
  Assert<Accepts<SpaceCountBreakdownRead, { type: "paid_value_by_location_day"; market_id: string }>>,
  Assert<Equal<Accepts<SpaceCountBreakdownRead, { type: "paid_value_by_location_day" }>, false>>,
  Assert<Accepts<SpaceCountSeriesRead, { type: "paid_value_by_location_day"; market_id: string; segment: string }>>,
  Assert<Accepts<SpaceCountTotalRead, { type: "booking_lines_by_location_status_day"; location_id: string; segment: string }>>,
  Assert<Equal<Accepts<SpaceCountTotalRead, { type: "booking_lines_by_location_status_day"; segment: string }>, false>>,
  Assert<Accepts<SpaceCountBreakdownRead, { type: "booking_lines_by_location_sales_channel_day"; location_id: string; limit: number }>>,
  Assert<Equal<Accepts<SpaceCountBreakdownRead, { type: "booking_lines_by_status_day"; location_id: string }>, false>>,
  Assert<Equal<SpaceCountTotal["location_id"], string | null>>,
  Assert<Equal<SpaceCountBreakdown["location_id"], string | null>>,
  Assert<Equal<Accepts<SpaceStatusCountSegments["identities_by_verification"], "linked">, false>>,
  Assert<Equal<SpaceCountTotal["market_id"], string | null>>,
  Assert<Equal<SpaceCountBreakdown["market_id"], string | null>>,
  Assert<Equal<Parameters<Admin["space"]["counts"]["getStatuses"]>[0], GetSpaceStatusCountsParams>>,
  Assert<Equal<Parameters<Admin["space"]["counts"]["getReport"]>[0], GetSpaceCountReportParams>>,
  Assert<Accepts<SpaceCountTotalRead, { type: "booking_lines_by_resource_status_day"; booking_resource_id: string; segment: string }>>,
  Assert<Equal<Accepts<SpaceCountTotalRead, { type: "booking_lines_by_resource_status_day"; segment: string }>, false>>,
  Assert<Accepts<SpaceCountBreakdownRead, { type: "booking_lines_by_resource_status_day"; booking_resource_id: string }>>,
  Assert<Equal<Accepts<SpaceCountBreakdownRead, { type: "booking_lines_by_status_day"; booking_resource_id: string }>, false>>,
  Assert<Accepts<SpaceCountTotalRead, { type: "booked_minutes_by_location_resource_day"; location_id: string; segment: string }>>,
  Assert<Accepts<SpaceCountTotalRead, { type: "paid_value_by_method_day"; market_id: string; segment: string }>>,
  Assert<Accepts<SpaceCountBreakdownRead, { type: "payments_recorded_by_day"; limit: number }>>,
  Assert<Accepts<SpaceCountReportType, "new_subscriptions_by_access_offering_day">>,
  Assert<Accepts<SpaceCountSegmentedDayType, "booking_lines_by_start_hour_day">>,
  Assert<Accepts<SpaceCountSeriesRead, { type: "booking_lines_by_start_hour_day"; segment: "9" }>>,
  Assert<Equal<Accepts<SpaceCountSeriesRead, { type: "booking_lines_by_start_hour_day"; market_id: string; segment: "9" }>, false>>,
  Assert<Equal<Accepts<SpaceCountReportType, "booking_lines_by_start_hour_month">, false>>,
  Assert<Accepts<SpaceCountReportType, "receivables_by_market_due_day">>,
  Assert<Accepts<SpaceCountReportType, "invoices_issued_by_location_day">>,
  Assert<Accepts<SpaceCountReportType, "invoiced_value_by_service_day">>,
  Assert<Accepts<SpaceCountReportType, "paid_value_by_resource_day">>,
  Assert<Equal<Accepts<SpaceCountReportType, "new_subscriptions_by_access_offering_month">, true>>,
  Assert<Equal<SpaceCountTotal["booking_resource_id"], string | null>>,
  Assert<Equal<SpaceCountBreakdown["booking_resource_id"], string | null>>,
];

export const openWork: GetSpaceStatusCountsParams = {
  space_id: "6d2b8f41-3a75-4c09-9e1d-7b5c2a8f0e36",
  types: [
    "open_recurring_subscriptions_by_status",
    "open_rentals_by_status",
    "open_payments_by_type",
    "open_fulfillments",
  ],
};

export const upcomingBookings: GetSpaceCountReportParams = {
  space_id: "6d2b8f41-3a75-4c09-9e1d-7b5c2a8f0e36",
  from: "2026-10-17",
  to: "2027-10-16",
  totals: [{ type: "booking_lines_day" }],
};

export const deskReport: GetSpaceCountReportParams = {
  space_id: "6d2b8f41-3a75-4c09-9e1d-7b5c2a8f0e36",
  from: "2026-10-01",
  to: "2026-10-31",
  totals: [
    { type: "booking_lines_by_status_day", segment: "no_show" },
    { type: "paid_value_by_location_day", market_id: "1c8e4a97-5d23-4f60-b9a1-3e7d5c0b2f84", segment: "3f9d2c71-6b84-4e05-a1d3-9c7e5b2a0f68" },
  ],
  breakdowns: [
    { type: "booked_minutes_by_resource_day" },
    { type: "paid_value_by_location_day", market_id: "1c8e4a97-5d23-4f60-b9a1-3e7d5c0b2f84", limit: 5 },
  ],
};
