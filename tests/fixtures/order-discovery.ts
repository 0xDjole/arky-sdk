import type { createArky } from "arky-sdk";
import type {
  EpochMilliseconds,
  Invoice,
  Order,
  OrderBookingItemFullRow,
  OrderBookingItemRow,
  OrderBookingItemTakenResource,
  OrderBookingItemTakenRow,
  OrderBookingLineReminder,
  OrderBookingStatusFilter,
  OrderDeliveryStep,
  OrderItemStatusFilter,
  OrderPayments,
  OrderProduct,
  OrderQueryParams,
  OrderSourceFilter,
  OrderStatus,
  PaginatedResponse,
  ReminderResult,
  StaffOrderQueryParams,
  TimeRange,
} from "arky-sdk";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type OptionalField<T, K extends keyof T> = {} extends Pick<T, K> ? true : false;
type Arky = ReturnType<typeof createArky>;
type ArkyOrders = Arky["commerce"]["order"];

export type OrderDiscoveryContracts = [
  Assert<Missing<ArkyOrders, "query" | "queryBookingLines">>,
  Assert<Equal<OrderBookingItemRow, OrderBookingItemFullRow | OrderBookingItemTakenRow>>,
  Assert<Equal<OrderBookingItemRow["type"], "full" | "taken">>,
  Assert<Equal<Extract<OrderBookingItemRow, { type: "full" }>["live_invoice"], Invoice | null>>,
  Assert<Equal<Extract<OrderBookingItemRow, { type: "full" }>["booking_line_count"], number>>,
  Assert<Equal<keyof OrderBookingItemTakenRow, "type" | "space_id" | "tenant_location_id" | "interval" | "total_interval" | "resources">>,
  Assert<Equal<OrderBookingItemTakenRow["resources"], OrderBookingItemTakenResource[]>>,
  Assert<Equal<OrderBookingItemTakenResource, { booking_resource_id: string; interval: TimeRange; capacity_intervals: TimeRange[] }>>,
  Assert<Missing<OrderBookingItemTakenRow, "order_id" | "identity_id" | "contact" | "line" | "live_invoice">>,
  Assert<Equal<Awaited<ReturnType<ArkyOrders["findBookingReminders"]>>, OrderBookingLineReminder[]>>,
  Assert<Equal<OrderBookingLineReminder["result"], ReminderResult | null>>,
  Assert<Equal<OrderBookingLineReminder["sent_at"], EpochMilliseconds | null>>,
  Assert<Equal<Awaited<ReturnType<ArkyOrders["findProducts"]>>, OrderProduct[]>>,
  Assert<Equal<Awaited<ReturnType<ArkyOrders["findOrdersPayments"]>>, OrderPayments[]>>,
  Assert<Equal<Parameters<ArkyOrders["findOrdersPayments"]>[0], { space_id: string; order_ids: string[] }>>,
  Assert<Equal<Extract<OrderProduct, { type: "gone" }>, { type: "gone"; id: string }>>,
  Assert<Equal<Awaited<ReturnType<ArkyOrders["find"]>>, PaginatedResponse<Order>>>,
  Assert<Equal<Awaited<ReturnType<ArkyOrders["findBookingItems"]>>, PaginatedResponse<OrderBookingItemRow>>>,
  Assert<Equal<OrderStatus, "pending" | "confirmed" | "partially_cancelled" | "cancelled">>,
  Assert<Equal<Order["delivery_step"], OrderDeliveryStep | undefined>>,
  Assert<OptionalField<Order, "delivery_step">>,
  Assert<OptionalField<Order, "access">>,
  Assert<Equal<OrderSourceFilter, "client" | "reorder" | "tenant" | "agent_call" | "agent_chat" | "renewal">>,
  Assert<Equal<OrderItemStatusFilter, "pending" | "confirmed" | "cancelled">>,
  Assert<Equal<OrderBookingStatusFilter, "pending" | "confirmed" | "waiting" | "in_progress" | "attended" | "no_show" | "cancelled">>,
];
