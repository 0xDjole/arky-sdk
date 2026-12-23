import type { createArky } from "arky-sdk";
import type {
  EpochMilliseconds,
  OrderInvoice,
  Order,
  OrderBookingItemFullRow,
  OrderBookingItemRow,
  OrderBookingItemTakenResource,
  OrderBookingItemTakenRow,
  OrderBookingItemUpdate,
  OrderBookingSupplementLine,
  OrderBookingItemReminder,
  OrderBookingStatusFilter,
  OrderDeliveryStep,
  OrderItemStatusFilter,
  OrderPayments,
  OrderProduct,
  OrderSourceFilter,
  OrderStatus,
  PaginatedResponse,
  ReminderResult,
  TimeRange,
  initialize,
  OrderDetail,
} from "arky-sdk";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type OptionalField<T, K extends keyof T> = {} extends Pick<T, K> ? true : false;
type Arky = ReturnType<typeof createArky>;
type ArkyOrders = Arky["commerce"]["order"];
type StoreOrders = ReturnType<typeof initialize>["commerce"]["order"];

export type OrderDiscoveryContracts = [
  Assert<Missing<ArkyOrders, "query" | "queryBookingLines">>,
  Assert<Equal<OrderBookingItemRow, OrderBookingItemFullRow | OrderBookingItemTakenRow>>,
  Assert<Equal<OrderBookingItemRow["type"], "full" | "taken">>,
  Assert<Equal<Extract<OrderBookingItemRow, { type: "full" }>["live_invoice"], OrderInvoice | null>>,
  Assert<Equal<Extract<OrderBookingItemRow, { type: "full" }>["booking_line_count"], number>>,
  Assert<Equal<keyof OrderBookingItemTakenRow, "type" | "space_id" | "location_id" | "interval" | "resources">>,
  Assert<Equal<OrderBookingItemTakenRow["resources"], OrderBookingItemTakenResource[]>>,
  Assert<Equal<OrderBookingItemTakenResource, { booking_resource_id: string; interval: TimeRange; intervals: TimeRange[] }>>,
  Assert<Missing<OrderBookingItemTakenRow, "order_id" | "identity_id" | "contact" | "line" | "live_invoice">>,
  Assert<Equal<Awaited<ReturnType<ArkyOrders["findBookingReminders"]>>, OrderBookingItemReminder[]>>,
  Assert<Equal<OrderBookingItemReminder["result"], ReminderResult | null>>,
  Assert<Equal<OrderBookingItemReminder["sent_at"], EpochMilliseconds | null>>,
  Assert<Equal<Extract<OrderBookingItemRow, { type: "full" }>["supplements"], OrderBookingSupplementLine[]>>,
  Assert<Equal<OrderBookingItemUpdate["type"], "start" | "length" | "branch" | "offering" | "resource" | "supplement" | "add_supplement">>,
  Assert<Equal<Extract<OrderBookingItemUpdate, { type: "resource" }>, { type: "resource"; rule_id: string; booking_resource_id: string }>>,
  Assert<Equal<Extract<OrderBookingItemUpdate, { type: "offering" }>, { type: "offering"; booking_offering_id: string }>>,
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
  Assert<Equal<OrderSourceFilter, "client" | "reorder" | "space" | "agent_call" | "agent_chat" | "renewal">>,
  Assert<Equal<OrderItemStatusFilter, "pending" | "confirmed" | "cancelled">>,
  Assert<Equal<OrderBookingStatusFilter, "pending" | "confirmed" | "waiting" | "in_progress" | "attended" | "no_show" | "cancelled">>,
  Assert<Equal<Awaited<ReturnType<ArkyOrders["get"]>>, OrderDetail>>,
  Assert<Equal<Awaited<ReturnType<StoreOrders["get"]>>, Order>>,
  Assert<Equal<Awaited<ReturnType<StoreOrders["find"]>>, PaginatedResponse<Order>>>,
  Assert<Missing<Parameters<StoreOrders["find"]>[0], "delivery_steps">>,
  Assert<Equal<Parameters<ArkyOrders["find"]>[0]["delivery_steps"], OrderDeliveryStep[] | undefined>>,
];
