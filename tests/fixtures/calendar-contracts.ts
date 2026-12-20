import type {
  AuditLogType,
  AuditSubjectType,
  BookingOffering,
  BookingResource,
  CartBookingLineAddOn,
  CartBookingLineAddOnInput,
  CartBookingLineItem,
  CartBookingLineItemInput,
  CartBookingLineResource,
  CreateBookingOfferingParams,
  OrderBookingAttendance,
  OrderBookingChange,
  OrderBookingChangeType,
  OrderBookingItemUpdate,
  BookingAddOn,
  BookingAddOnPrice,
  BookingAddOnStatus,
  OrderBookingLineItem,
  OrderBookingStatusFilter,
  QuoteBookingAvailability,
  QuoteBookingLine,
  QuoteBookingPlan,
  ResizeOrderBookingItemParams,
  TakeOffOrderBookingAddOnParams,
  TimeRange,
  UpdateBookingOfferingParams,
  UpdateOrderBookingItemParams,
  VisitMark,
  OptionalVisitMark,
  VisitStep,
  createArky,
} from "arky-sdk";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type RequiredField<T, K extends keyof T> = {} extends Pick<T, K> ? false : true;
type Missing<T, K extends PropertyKey> = Extract<K, keyof T> extends never ? true : false;
type OrderApi = ReturnType<typeof createArky>["commerce"]["order"];

export type CalendarContracts = [
  Assert<Missing<OrderBookingLineItem, "booking_type" | "reschedules">>,
  Assert<Missing<CartBookingLineItem, "booking_type">>,
  Assert<Missing<CartBookingLineItemInput, "booking_type">>,
  Assert<Missing<QuoteBookingLine, "booking_type">>,
  Assert<Equal<OrderBookingLineItem["location_id"], string>>,
  Assert<Equal<OrderBookingLineItem["add_ons"], BookingAddOn[]>>,
  Assert<Equal<OrderBookingLineItem["changes"], OrderBookingChange[]>>,
  Assert<Equal<BookingAddOnPrice["type"], "free" | "listed">>,
  Assert<Equal<BookingAddOnStatus["type"], "held" | "taken_off">>,
  Assert<Equal<OrderBookingChange["type"], OrderBookingChangeType>>,
  Assert<Equal<OrderBookingChangeType["type"], "line" | "add_on" | "add_on_added" | "offering_changed">>,
  Assert<RequiredField<CartBookingLineItemInput, "location_id">>,
  Assert<RequiredField<CartBookingLineItemInput, "resource">>,
  Assert<RequiredField<CartBookingLineItemInput, "add_ons">>,
  Assert<Equal<CartBookingLineItemInput["resource"], CartBookingLineResource>>,
  Assert<Equal<CartBookingLineResource, { type: "any" } | { type: "resource"; booking_resource_id: string }>>,
  Assert<Equal<CartBookingLineItemInput["add_ons"], CartBookingLineAddOnInput[]>>,
  Assert<Equal<CartBookingLineItem["add_ons"], CartBookingLineAddOn[]>>,
  Assert<Equal<CartBookingLineAddOnInput["booking_offering_id"], string | null | undefined>>,
  Assert<RequiredField<CartBookingLineAddOnInput, "booking_service_id">>,
  Assert<RequiredField<CartBookingLineAddOnInput, "from">>,
  Assert<RequiredField<CartBookingLineAddOn, "selected">>,
  Assert<Equal<CartBookingLineAddOn["booking_offering_id"], string>>,
  Assert<Equal<VisitMark, { at: VisitMark["at"] }>>,
  Assert<Equal<OrderBookingAttendance["type"], "upcoming" | "waiting" | "in_progress" | "attended" | "no_show">>,
  Assert<Equal<Extract<OrderBookingAttendance, { type: "waiting" }>, { type: "waiting"; arrived?: VisitMark }>>,
  Assert<Equal<Extract<OrderBookingAttendance, { type: "in_progress" }>, { type: "in_progress"; arrived?: VisitMark; started?: VisitMark }>>,
  Assert<
    Equal<
      Extract<OrderBookingAttendance, { type: "attended" }>,
      { type: "attended"; arrived?: OptionalVisitMark; started?: OptionalVisitMark; finished?: VisitMark }
    >
  >,
  Assert<Equal<Extract<OrderBookingAttendance, { type: "no_show" }>, { type: "no_show"; marked?: VisitMark }>>,
  Assert<Equal<OptionalVisitMark, { type: "none" } | { type: "marked"; at: VisitMark["at"] }>>,
  Assert<Equal<VisitStep, "upcoming" | "waiting" | "in_progress" | "attended" | "no_show">>,
  Assert<Equal<Extract<OrderBookingStatusFilter, "waiting" | "in_progress">, "waiting" | "in_progress">>,
  Assert<Equal<Extract<QuoteBookingAvailability, { type: "history" }>, { type: "history"; plan: QuoteBookingPlan }>>,
  Assert<RequiredField<ResizeOrderBookingItemParams, "ends_at">>,
  Assert<Missing<BookingOffering, "max_per_day">>,
  Assert<Missing<CreateBookingOfferingParams, "max_per_day">>,
  Assert<Missing<UpdateBookingOfferingParams, "max_per_day">>,
  Assert<RequiredField<BookingResource, "daily_limits">>,
  Assert<
    Equal<
      Extract<AuditLogType, { type: "order_booking_line_item_waiting" | "order_booking_line_item_in_progress" }>["type"],
      "order_booking_line_item_waiting" | "order_booking_line_item_in_progress"
    >
  >,
  Assert<
    Equal<
      Extract<AuditLogType, { type: "order_booking_line_item_upcoming" }>,
      { type: "order_booking_line_item_upcoming"; order_id: string; order_booking_line_item_id: string }
    >
  >,
  Assert<Equal<Parameters<OrderApi["stepBookingItem"]>[0]["step"], VisitStep>>,
  Assert<Equal<Parameters<OrderApi["updateBookingItem"]>[0], UpdateOrderBookingItemParams>>,
  Assert<Equal<UpdateOrderBookingItemParams["update"], OrderBookingItemUpdate>>,
  Assert<Equal<OrderBookingItemUpdate["type"], "start" | "length" | "branch" | "offering" | "resource" | "add_on" | "add_add_on">>,
  Assert<RequiredField<UpdateOrderBookingItemParams, "notify_user">>,
  Assert<Equal<Parameters<OrderApi["takeOffBookingAddOn"]>[0], TakeOffOrderBookingAddOnParams>>,
  Assert<RequiredField<TakeOffOrderBookingAddOnParams, "reduction_id">>,
  Assert<Equal<keyof Pick<OrderApi, "resizeBookingItem" | "cancelBookingSeries" | "rescheduleBookingSeries" | "stepBookingItem">, "resizeBookingItem" | "cancelBookingSeries" | "rescheduleBookingSeries" | "stepBookingItem">>,
  Assert<Missing<OrderApi, "markBookingItemWaiting" | "startBookingItem" | "attendBookingItem" | "markBookingItemNoShow">>,
  Assert<
    Equal<
      Extract<AuditLogType, { type: "order_booking_line_item_reminder_requested" }>,
      { type: "order_booking_line_item_reminder_requested"; order_id: string; order_booking_line_item_id: string; message_rule_id: string }
    >
  >,
  Assert<Equal<Extract<AuditLogType, { type: "tenant_access_grant_created" }>, { type: "tenant_access_grant_created"; grant_id: string; target: import("arky-sdk").AuditGrantTarget }>>,
  Assert<Equal<Extract<AuditLogType, { type: "identity_suspended" }>, { type: "identity_suspended"; identity_id: string; reason: string }>>,
  Assert<Equal<Extract<AuditLogType, { type: "api_token_created" }>, { type: "api_token_created"; identity_id: string; api_token_id: string }>>,
  Assert<Equal<Extract<AuditLogType, { type: "record_shared" }>, never>>,
  Assert<Equal<Extract<AuditLogType, { type: "company_access_grant_created" }>, { type: "company_access_grant_created"; company_id: string; grant_id: string; target: import("arky-sdk").AuditGrantTarget }>>,
  Assert<Equal<Extract<AuditLogType, { type: "tenant_plan_charge_settled" | "tenant_subscription_created" | "digital_asset_created" }>, never>>,
  Assert<Equal<Extract<AuditLogType, { type: "fiscal_receipt_delivery_requested" }>, { type: "fiscal_receipt_delivery_requested"; fiscal_receipt_id: string }>>,
  Assert<Equal<Extract<AuditLogType, { type: "order_receipt_resend_requested" }>, { type: "order_receipt_resend_requested"; order_id: string }>>,
  Assert<
    Equal<
      Extract<AuditLogType, { type: "invoice_reissued" }>,
      { type: "invoice_reissued"; order_id: string; invoice_id: string; reversal_id: string; replacement_invoice_id: string }
    >
  >,
  Assert<Equal<Extract<AuditLogType, { type: "identity_merged" }>, { type: "identity_merged"; identity_id: string; source_identity_id: string }>>,
  Assert<Equal<Extract<AuditLogType, { type: "tenant_wiped" }>, never>>,
  Assert<Equal<Extract<AuditLogType, { type: "sign_in_failed" }>, { type: "sign_in_failed"; identity_id: string }>>,
  Assert<Equal<Extract<AuditLogType, { type: "sign_in_failed_unknown_identity" }>, { type: "sign_in_failed_unknown_identity" }>>,
  Assert<Equal<Extract<import("arky-sdk").AuditActor, { type: "session" | "api_token" }>["ip"], import("arky-sdk").AuditClientIp>>,
  Assert<Equal<import("arky-sdk").AuditLog["created_at"], import("arky-sdk").EpochMilliseconds>>,
  Assert<Equal<Extract<AuditLogType, { type: "prices_copied" | "subscription_assigned" | "subscription_revoked" | `${"identity" | "company"}_direct_access_grant_${string}` }>, never>>,
  Assert<Equal<Extract<AuditLogType, { type: "company_created" }>, { type: "company_created"; company_id: string }>>,
  Assert<Equal<Extract<AuditLogType, { type: "subscription_cancellation_accepted" }>, { type: "subscription_cancellation_accepted"; grant_id: string }>>,
  Assert<Equal<Extract<AuditSubjectType, "default_access_grant" | "tenant_access_grant" | "agent_access_grant" | "company_access_grant" | "api_token">, "default_access_grant" | "tenant_access_grant" | "agent_access_grant" | "company_access_grant" | "api_token">>,
  Assert<Equal<Extract<AuditSubjectType, "all_standard_tenants_identity_access" | "tenant_identity_access" | "company_identity_access">, never>>,
  Assert<Equal<Extract<AuditSubjectType, "tenant_plan_charge" | "tenant_subscription" | "digital_asset">, never>>,
  Assert<Equal<Extract<AuditSubjectType, "inbox" | "agent">, "inbox">>,
  Assert<Equal<Extract<AuditSubjectType, "agent">, never>>,
  Assert<Equal<Extract<AuditLogType, { type: "agent_access_grant_created" | "agent_access_grant_updated" | "agent_access_grant_deleted" }>,
    | { type: "agent_access_grant_created"; grant_id: string; step_id: string; inbox_id: string }
    | { type: "agent_access_grant_updated"; grant_id: string; step_id: string; inbox_id: string }
    | { type: "agent_access_grant_deleted"; grant_id: string; step_id: string; inbox_id: string }>>,
  Assert<Equal<Extract<AuditSubjectType, "identity_direct_access_grant" | "company_direct_access_grant">, never>>,
];
