import type {
  AuditAction,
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
  OrderBookingLineAddOn,
  OrderBookingLineAddOnPrice,
  OrderBookingLineAddOnStatus,
  OrderBookingLineItem,
  OrderBookingStatusFilter,
  QuoteBookingAvailability,
  QuoteBookingLine,
  QuoteBookingPlan,
  ResizeOrderBookingItemParams,
  ClientBookingAttendance,
  ClientOrderBookingLineItem,
  TakeOffOrderBookingAddOnParams,
  TimeRange,
  UpdateBookingOfferingParams,
  UpdateOrderBookingItemParams,
  VisitMark,
  OptionalVisitMark,
  ClientVisitMark,
  ClientOptionalVisitMark,
  VisitStep,
} from "arky-sdk";
import type { createAdmin } from "arky-sdk/admin";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type RequiredField<T, K extends keyof T> = {} extends Pick<T, K> ? false : true;
type Missing<T, K extends PropertyKey> = Extract<K, keyof T> extends never ? true : false;
type OrderApi = ReturnType<typeof createAdmin>["commerce"]["order"];

export type CalendarContracts = [
  Assert<Missing<OrderBookingLineItem, "booking_type" | "reschedules">>,
  Assert<Missing<ClientOrderBookingLineItem, "booking_type" | "reschedules">>,
  Assert<Missing<CartBookingLineItem, "booking_type">>,
  Assert<Missing<CartBookingLineItemInput, "booking_type">>,
  Assert<Missing<QuoteBookingLine, "booking_type">>,
  Assert<Equal<OrderBookingLineItem["tenant_location_id"], string>>,
  Assert<Equal<OrderBookingLineItem["total_interval"], TimeRange>>,
  Assert<Equal<OrderBookingLineItem["add_ons"], OrderBookingLineAddOn[]>>,
  Assert<Equal<OrderBookingLineItem["changes"], OrderBookingChange[]>>,
  Assert<Equal<OrderBookingLineAddOnPrice["type"], "free" | "listed">>,
  Assert<Equal<OrderBookingLineAddOnStatus["type"], "held" | "taken_off">>,
  Assert<Equal<OrderBookingChange["type"], OrderBookingChangeType>>,
  Assert<Equal<OrderBookingChangeType["type"], "line" | "add_on" | "add_on_added" | "offering_changed">>,
  Assert<RequiredField<CartBookingLineItemInput, "tenant_location_id">>,
  Assert<RequiredField<CartBookingLineItemInput, "resource">>,
  Assert<RequiredField<CartBookingLineItemInput, "add_ons">>,
  Assert<Equal<CartBookingLineItemInput["resource"], CartBookingLineResource>>,
  Assert<Equal<CartBookingLineResource, { type: "any" } | { type: "resource"; booking_resource_id: string }>>,
  Assert<Equal<CartBookingLineItemInput["add_ons"], CartBookingLineAddOnInput[]>>,
  Assert<Equal<CartBookingLineItem["add_ons"], CartBookingLineAddOn[]>>,
  Assert<Missing<CartBookingLineAddOnInput, "booking_offering_id">>,
  Assert<Equal<CartBookingLineAddOn["booking_offering_id"], string>>,
  Assert<Equal<VisitMark, { actor: VisitMark["actor"]; at: VisitMark["at"] }>>,
  Assert<Equal<OrderBookingAttendance["type"], "upcoming" | "waiting" | "in_progress" | "attended" | "no_show">>,
  Assert<Equal<Extract<OrderBookingAttendance, { type: "waiting" }>, { type: "waiting"; arrived: VisitMark }>>,
  Assert<Equal<Extract<OrderBookingAttendance, { type: "in_progress" }>, { type: "in_progress"; arrived: VisitMark; started: VisitMark }>>,
  Assert<
    Equal<
      Extract<OrderBookingAttendance, { type: "attended" }>,
      { type: "attended"; arrived: OptionalVisitMark; started: OptionalVisitMark; finished: VisitMark }
    >
  >,
  Assert<Equal<Extract<OrderBookingAttendance, { type: "no_show" }>, { type: "no_show"; marked: VisitMark }>>,
  Assert<Equal<ClientBookingAttendance["type"], "upcoming" | "waiting" | "in_progress" | "attended" | "no_show">>,
  Assert<Equal<OptionalVisitMark, { type: "none" } | { type: "marked"; actor: VisitMark["actor"]; at: VisitMark["at"] }>>,
  Assert<Equal<ClientOptionalVisitMark, { type: "none" } | { type: "marked"; at: ClientVisitMark["at"] }>>,
  Assert<Equal<Extract<ClientBookingAttendance, { type: "attended" }>, { type: "attended"; arrived: ClientOptionalVisitMark; started: ClientOptionalVisitMark; finished: ClientVisitMark }>>,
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
      Extract<AuditAction, { action: "order_booking_line_item_waiting" | "order_booking_line_item_in_progress" }>["action"],
      "order_booking_line_item_waiting" | "order_booking_line_item_in_progress"
    >
  >,
  Assert<
    Equal<
      Extract<AuditAction, { action: "order_booking_line_item_upcoming" }>,
      { action: "order_booking_line_item_upcoming"; order_id: string; order_booking_line_item_id: string }
    >
  >,
  Assert<Equal<Parameters<OrderApi["stepBookingItem"]>[0]["step"], VisitStep>>,
  Assert<Equal<Parameters<OrderApi["updateBookingItem"]>[0], UpdateOrderBookingItemParams>>,
  Assert<Equal<UpdateOrderBookingItemParams["update"], OrderBookingItemUpdate>>,
  Assert<Equal<OrderBookingItemUpdate["type"], "start" | "length" | "branch" | "offering" | "resource" | "add_on" | "add_add_on">>,
  Assert<RequiredField<UpdateOrderBookingItemParams, "notify_user">>,
  Assert<Equal<Parameters<OrderApi["takeOffBookingAddOn"]>[0], TakeOffOrderBookingAddOnParams>>,
  Assert<RequiredField<TakeOffOrderBookingAddOnParams, "credit_id">>,
  Assert<Equal<keyof Pick<OrderApi, "resizeBookingItem" | "cancelBookingSeries" | "rescheduleBookingSeries" | "stepBookingItem">, "resizeBookingItem" | "cancelBookingSeries" | "rescheduleBookingSeries" | "stepBookingItem">>,
  Assert<Missing<OrderApi, "markBookingItemWaiting" | "startBookingItem" | "attendBookingItem" | "markBookingItemNoShow">>,
  Assert<
    Equal<
      Extract<AuditAction, { action: "order_booking_line_item_reminder_requested" }>,
      { action: "order_booking_line_item_reminder_requested"; order_id: string; order_booking_line_item_id: string; message_rule_id: string }
    >
  >,
  Assert<Equal<Extract<AuditAction, { action: "tenant_role_grant_created" }>, { action: "tenant_role_grant_created"; role_grant_id: string; identity_id: string | null }>>,
  Assert<Equal<Extract<AuditAction, { action: "identity_suspended" }>, { action: "identity_suspended"; identity_id: string; reason: string }>>,
  Assert<Equal<Extract<AuditAction, { action: "api_token_created" }>, { action: "api_token_created"; identity_id: string; api_token_id: string }>>,
  Assert<Equal<Extract<AuditAction, { action: "entry_shared" }>, { action: "entry_shared"; collection_id: string; entry_id: string; target_tenant_id: string; target_entry_id: string; identity_ids: string[] }>>,
  Assert<Equal<Extract<AuditAction, { action: "company_role_grant_created" }>, { action: "company_role_grant_created"; company_id: string; role_grant_id: string; identity_id: string | null }>>,
  Assert<Equal<Extract<AuditAction, { action: "tenant_plan_charge_settled" | "tenant_subscription_created" | "digital_asset_created" }>, never>>,
  Assert<Equal<Extract<AuditAction, { action: "fiscal_receipt_delivery_requested" }>, { action: "fiscal_receipt_delivery_requested"; fiscal_receipt_id: string }>>,
  Assert<Equal<Extract<AuditAction, { action: "order_receipt_resend_requested" }>, { action: "order_receipt_resend_requested"; order_id: string }>>,
  Assert<
    Equal<
      Extract<AuditAction, { action: "invoice_reissued" }>,
      { action: "invoice_reissued"; order_id: string; invoice_id: string; reversal_id: string; replacement_invoice_id: string }
    >
  >,
  Assert<Equal<Extract<AuditAction, { action: "identity_merged" }>, { action: "identity_merged"; identity_id: string; source_identity_id: string }>>,
  Assert<Equal<Extract<AuditAction, { action: "tenant_wiped" }>, { action: "tenant_wiped" }>>,
  Assert<Equal<Extract<AuditSubjectType, "default_role_grant" | "tenant_role_grant" | "agent_role_grant" | "company_role_grant" | "api_token">, "default_role_grant" | "tenant_role_grant" | "agent_role_grant" | "company_role_grant" | "api_token">>,
  Assert<Equal<Extract<AuditSubjectType, "all_standard_tenants_identity_roles" | "tenant_identity_roles" | "company_identity_roles">, never>>,
  Assert<Equal<Extract<AuditSubjectType, "tenant_plan_charge" | "tenant_subscription" | "digital_asset">, never>>,
  Assert<Equal<Extract<AuditSubjectType, "inbox" | "agent">, "inbox" | "agent">>,
];
