import type {
  AuditActor,
  AuditLogType,
  AuditSubjectType,
  BookingOffering,
  BookingPick,
  BookingPlan,
  BookingResource,
  BookingResourcePick,
  CartBookingSession,
  CartLineType,
  CartLineTypeInput,
  CreateBookingOfferingParams,
  EpochMilliseconds,
  OrderBookingAttendance,
  OrderBookingChange,
  OrderBookingChangeType,
  OrderBookingItem,
  OrderBookingItemUpdate,
  OrderBookingResource,
  BookingSupplementPrice,
  BookingSupplementStatus,
  OrderBookingLine,
  OrderBookingStatusFilter,
  OrderBookingSupplementLine,
  OwnBookingChange,
  QuoteBookingAvailability,
  QuoteBookingLine,
  ResizeOrderBookingItemParams,
  TakeOffOrderBookingSupplementParams,
  TimeRange,
  UpdateBookingOfferingParams,
  UpdateOrderBookingItemParams,
  VisitStep,
  createArky,
  When,
} from "arky-sdk";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type RequiredField<T, K extends keyof T> = {} extends Pick<T, K> ? false : true;
type Missing<T, K extends PropertyKey> = Extract<K, keyof T> extends never ? true : false;
type OrderApi = ReturnType<typeof createArky>["commerce"]["order"];
type SoldVisit = OrderBookingLine["type"];
type SoldSupplement = OrderBookingSupplementLine["type"];
type CartVisit = Extract<CartLineType, { type: "booking" }>;
type CartVisitInput = Extract<CartLineTypeInput, { type: "booking" }>;

export type CalendarContracts = [
  Assert<Missing<SoldVisit, "booking_type" | "reschedules" | "supplements" | "fields">>,
  Assert<Missing<CartVisit, "booking_type" | "resource" | "supplements" | "fields">>,
  Assert<Missing<CartVisitInput, "booking_type" | "resource" | "supplements" | "fields">>,
  Assert<Missing<QuoteBookingLine, "booking_type">>,
  Assert<Equal<SoldVisit["location_id"], string>>,
  Assert<Equal<SoldVisit["changes"], OrderBookingChange[]>>,
  Assert<Equal<SoldVisit["resources"], OrderBookingResource[]>>,
  Assert<Equal<SoldVisit["record_ids"], string[]>>,
  Assert<Equal<SoldVisit["own_change"], OwnBookingChange | undefined>>,
  Assert<Equal<OwnBookingChange, { type: "not_allowed" } | { type: "allowed_until"; at: EpochMilliseconds }>>,
  Assert<Equal<OrderBookingResource, { rule_id: string; booking_resource_id: string; units: number; intervals: TimeRange[] }>>,
  Assert<Equal<OrderBookingItem["supplements"], OrderBookingSupplementLine[]>>,
  Assert<Equal<SoldSupplement["parent_order_line_id"], string>>,
  Assert<Equal<SoldSupplement["rule_id"], string>>,
  Assert<Equal<SoldSupplement["price"], BookingSupplementPrice>>,
  Assert<Equal<SoldSupplement["status"], BookingSupplementStatus>>,
  Assert<Equal<BookingSupplementPrice["type"], "included" | "listed">>,
  Assert<Equal<BookingSupplementStatus["type"], "booked" | "removed" | "visit_cancelled">>,
  Assert<Equal<OrderBookingChange["type"], OrderBookingChangeType>>,
  Assert<Equal<OrderBookingChangeType["type"], "moved" | "supplement_moved" | "supplement_added" | "offering_changed">>,
  Assert<RequiredField<CartVisit, "location_id" | "picks" | "session" | "allow_overbook">>,
  Assert<RequiredField<CartVisitInput, "location_id">>,
  Assert<RequiredField<CartVisitInput, "guests">>,
  Assert<Equal<RequiredField<CartVisitInput, "picks">, false>>,
  Assert<Equal<CartVisit["picks"], BookingPick[]>>,
  Assert<Equal<CartVisitInput["picks"], BookingPick[] | undefined>>,
  Assert<Equal<CartVisit["session"], CartBookingSession>>,
  Assert<Equal<CartBookingSession, { type: "none" } | { type: "from_grant"; grant_id: string; grant_item_id: string }>>,
  Assert<Equal<OrderBookingAttendance["type"], "upcoming" | "waiting" | "in_progress" | "attended" | "no_show">>,
  Assert<Equal<Extract<OrderBookingAttendance, { type: "waiting" }>, { type: "waiting"; arrived: EpochMilliseconds }>>,
  Assert<Equal<Extract<OrderBookingAttendance, { type: "in_progress" }>, { type: "in_progress"; arrived: EpochMilliseconds; started: EpochMilliseconds }>>,
  Assert<
    Equal<
      Extract<OrderBookingAttendance, { type: "attended" }>,
      { type: "attended"; arrived: When; started: When; finished: EpochMilliseconds }
    >
  >,
  Assert<Equal<Extract<OrderBookingAttendance, { type: "no_show" }>, { type: "no_show"; marked: EpochMilliseconds }>>,
  Assert<Equal<VisitStep, "upcoming" | "waiting" | "in_progress" | "attended" | "no_show">>,
  Assert<Equal<Extract<OrderBookingStatusFilter, "waiting" | "in_progress">, "waiting" | "in_progress">>,
  Assert<Equal<Extract<QuoteBookingAvailability, { type: "history" }>, { type: "history"; plan: BookingPlan }>>,
  Assert<RequiredField<ResizeOrderBookingItemParams, "ends_at">>,
  Assert<Missing<BookingOffering, "max_per_day">>,
  Assert<Missing<CreateBookingOfferingParams, "max_per_day">>,
  Assert<Missing<UpdateBookingOfferingParams, "max_per_day">>,
  Assert<RequiredField<BookingResource["schedule"], "daily_limits">>,
  Assert<
    Equal<
      Extract<AuditLogType, { type: "order_booking_line_waiting" | "order_booking_line_in_progress" }>["type"],
      "order_booking_line_waiting" | "order_booking_line_in_progress"
    >
  >,
  Assert<
    Equal<
      Extract<AuditLogType, { type: "order_booking_line_upcoming" }>,
      { type: "order_booking_line_upcoming"; order_id: string; order_line_id: string }
    >
  >,
  Assert<Equal<Parameters<OrderApi["stepBookingItem"]>[0]["step"], VisitStep>>,
  Assert<Equal<Parameters<OrderApi["updateBookingItem"]>[0], UpdateOrderBookingItemParams>>,
  Assert<Equal<UpdateOrderBookingItemParams["update"], OrderBookingItemUpdate>>,
  Assert<Equal<OrderBookingItemUpdate["type"], "start" | "length" | "branch" | "offering" | "resource" | "supplement" | "add_supplement">>,
  Assert<Equal<Extract<OrderBookingItemUpdate, { type: "resource" }>, { type: "resource"; rule_id: string; booking_resource_id: string }>>,
  Assert<Equal<Extract<OrderBookingItemUpdate, { type: "add_supplement" }>, { type: "add_supplement"; rule_id: string; booking_offering_id: string; resources: BookingResourcePick[] }>>,
  Assert<RequiredField<UpdateOrderBookingItemParams, "notify_user">>,
  Assert<Equal<Parameters<OrderApi["takeOffBookingSupplement"]>[0], TakeOffOrderBookingSupplementParams>>,
  Assert<RequiredField<TakeOffOrderBookingSupplementParams, "line_id">>,
  Assert<RequiredField<TakeOffOrderBookingSupplementParams, "order_credit_id">>,
  Assert<Equal<keyof Pick<OrderApi, "resizeBookingItem" | "cancelBookingSeries" | "rescheduleBookingSeries" | "stepBookingItem">, "resizeBookingItem" | "cancelBookingSeries" | "rescheduleBookingSeries" | "stepBookingItem">>,
  Assert<Missing<OrderApi, "markBookingItemWaiting" | "startBookingItem" | "attendBookingItem" | "markBookingItemNoShow">>,
  Assert<
    Equal<
      Extract<AuditLogType, { type: "order_booking_line_reminder_requested" }>,
      { type: "order_booking_line_reminder_requested"; order_id: string; order_line_id: string; automation_trigger_id: string }
    >
  >,
  Assert<Equal<Extract<AuditLogType, { type: "space_access_grant_created" }>, { type: "space_access_grant_created"; grant_id: string }>>,
  Assert<Equal<Extract<AuditLogType, { type: "identity_suspended" }>, { type: "identity_suspended"; identity_id: string; reason: string }>>,
  Assert<Equal<Extract<AuditLogType, { type: "api_token_created" }>, { type: "api_token_created"; identity_id: string; api_token_id: string }>>,
  Assert<Equal<Extract<AuditLogType, { type: "space_identity_access_grant_created" }>, { type: "space_identity_access_grant_created"; grant_id: string; identity_id: string }>>,
  Assert<Equal<Extract<AuditLogType, { type: "record_shared" }>, never>>,
  Assert<Equal<Extract<AuditLogType, { type: "company_access_grant_created" }>, { type: "company_access_grant_created"; company_id: string; grant_id: string }>>,
  Assert<Equal<Extract<AuditLogType, { type: "space_plan_charge_settled" | "space_subscription_created" | "digital_asset_created" }>, never>>,
  Assert<Equal<Extract<AuditLogType, { type: "fiscal_receipt_delivery_requested" }>, { type: "fiscal_receipt_delivery_requested"; fiscal_receipt_id: string }>>,
  Assert<Equal<Extract<AuditLogType, { type: "order_receipt_resend_requested" }>, { type: "order_receipt_resend_requested"; order_id: string }>>,
  Assert<
    Equal<
      Extract<AuditLogType, { type: "invoice_reissued" }>,
      { type: "invoice_reissued"; order_id: string; order_invoice_id: string; reversal_order_invoice_id: string; replacement_order_invoice_id: string }
    >
  >,
  Assert<Equal<Extract<AuditLogType, { type: "identity_merged" }>, { type: "identity_merged"; source_identity_id: string; target_identity_id: string }>>,
  Assert<Equal<Extract<AuditLogType, { type: "space_wiped" }>, never>>,
  Assert<Equal<Extract<AuditLogType, { type: "sign_in_failed" }>, { type: "sign_in_failed"; identity_id: string }>>,
  Assert<Equal<Extract<AuditLogType, { type: "sign_in_failed_unknown_identity" }>, { type: "sign_in_failed_unknown_identity" }>>,
  Assert<Equal<AuditActor["type"], "session" | "session_with_ip" | "delegate" | "delegate_with_ip" | "api_token" | "api_token_with_ip" | "agent" | "anonymous" | "anonymous_with_ip" | "platform">>,
  Assert<Equal<Extract<AuditActor, { type: "session_with_ip" | "delegate_with_ip" | "api_token_with_ip" }>["ip"], string>>,
  Assert<Equal<Extract<AuditActor, { type: "delegate" }>, { type: "delegate"; identity_id: string; session_id: string; for_identity_id: string }>>,
  Assert<Missing<Extract<AuditActor, { type: "session" }>, "ip">>,
  Assert<Equal<import("arky-sdk").AuditLog["created_at"], import("arky-sdk").EpochMilliseconds>>,
  Assert<Equal<Extract<AuditLogType, { type: "prices_copied" | "subscription_assigned" | "subscription_revoked" | `${"identity" | "company"}_direct_access_grant_${string}` }>, never>>,
  Assert<Equal<Extract<AuditLogType, { type: "company_created" }>, { type: "company_created"; company_id: string }>>,
  Assert<Equal<Extract<AuditLogType, { type: "subscription_cancellation_accepted" }>, { type: "subscription_cancellation_accepted"; grant_id: string }>>,
  Assert<Equal<Extract<AuditSubjectType, "default_access_grant" | "space_access_grant" | "agent_access_grant" | "company_access_grant" | "api_token">, "default_access_grant" | "space_access_grant" | "agent_access_grant" | "company_access_grant" | "api_token">>,
  Assert<Equal<Extract<AuditSubjectType, "all_standard_spaces_identity_access" | "space_identity_access" | "company_identity_access">, never>>,
  Assert<Equal<Extract<AuditSubjectType, "space_plan_charge" | "space_subscription" | "digital_asset">, never>>,
  Assert<Equal<Extract<AuditSubjectType, "inbox" | "agent">, "inbox">>,
  Assert<Equal<Extract<AuditSubjectType, "agent">, never>>,
  Assert<Equal<Extract<AuditLogType, { type: "agent_access_grant_created" | "agent_access_grant_updated" | "agent_access_grant_deleted" }>,
    | { type: "agent_access_grant_created"; grant_id: string; step_id: string; inbox_id: string }
    | { type: "agent_access_grant_updated"; grant_id: string; step_id: string; inbox_id: string }
    | { type: "agent_access_grant_deleted"; grant_id: string; step_id: string; inbox_id: string }>>,
  Assert<Equal<Extract<AuditSubjectType, "identity_direct_access_grant" | "company_direct_access_grant">, never>>,
];
