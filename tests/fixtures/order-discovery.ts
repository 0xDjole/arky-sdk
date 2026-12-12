import type { createAdmin } from "arky-sdk/admin";
import type { createClient } from "arky-sdk/client";
import type {
  FindOrdersParams,
  Order,
  OrderBookingStatusFilter,
  OrderDeliveryStep,
  OrderItemStatusFilter,
  OrderSourceFilter,
  OrderStatus,
  PaginatedResponse,
  ClientFindOrdersParams,
  ClientOrder,
  OrderBookingItemRow,
  OrderBookingItemFullRow,
  OrderBookingItemTakenRow,
  OrderBookingItemTakenResource,
  TimeRange,
  OrderBookingLineReminder,
  OrderProduct,
  ClientOrderPayments,
  Invoice,
  ReminderResult,
  EpochMilliseconds,
} from "arky-sdk";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type AdminOrders = ReturnType<typeof createAdmin>["commerce"]["order"];
type ClientOrders = ReturnType<typeof createClient>["commerce"]["order"];

const filters: FindOrdersParams = {
  tenant_id: "9d3e7b50-1a26-4f8c-b74e-0c5a2d9f6e13",
  query: "ORD-2026",
  statuses: ["confirmed"],
  delivery_steps: ["ready", "sent"],
  sources: ["client", "renewal"],
  product_statuses: ["cancelled"],
  booking_statuses: ["no_show"],
  sort_field: "price",
  sort_direction: "asc",
  cursor: null,
  limit: 1,
  role_grant_ids: ["d397ff50-690b-4da7-9fb9-17740e535d69"],
};
const buyerFilters: ClientFindOrdersParams = { tenant_id: filters.tenant_id, query: "ORD-2026", sort_field: "number" };

export type OrderDiscoveryContracts = [
  Assert<Equal<Parameters<AdminOrders["find"]>[0], FindOrdersParams>>,
  Assert<Equal<Awaited<ReturnType<AdminOrders["findBookingItems"]>>["items"][number], OrderBookingItemRow>>,
  Assert<Equal<OrderBookingItemRow, OrderBookingItemFullRow | OrderBookingItemTakenRow>>,
  Assert<Equal<OrderBookingItemRow["type"], "full" | "taken">>,
  Assert<Equal<Extract<OrderBookingItemRow, { type: "full" }>["live_invoice"], Invoice | null>>,
  Assert<Equal<Extract<OrderBookingItemRow, { type: "full" }>["booking_line_count"], number>>,
  Assert<Equal<keyof OrderBookingItemTakenRow, "type" | "tenant_id" | "tenant_location_id" | "interval" | "total_interval" | "resources">>,
  Assert<Equal<OrderBookingItemTakenRow["resources"], OrderBookingItemTakenResource[]>>,
  Assert<Equal<OrderBookingItemTakenResource, { booking_resource_id: string; interval: TimeRange; capacity_intervals: TimeRange[] }>>,
  Assert<Missing<OrderBookingItemTakenRow, "order_id" | "identity_id" | "contact" | "line" | "live_invoice">>,
  Assert<Equal<Awaited<ReturnType<AdminOrders["findBookingReminders"]>>, OrderBookingLineReminder[]>>,
  Assert<Equal<OrderBookingLineReminder["result"], ReminderResult | null>>,
  Assert<Equal<OrderBookingLineReminder["sent_at"], EpochMilliseconds | null>>,
  Assert<Equal<Awaited<ReturnType<AdminOrders["findProducts"]>>, OrderProduct[]>>,
  Assert<Equal<Awaited<ReturnType<ClientOrders["findProducts"]>>, OrderProduct[]>>,
  Assert<Equal<Awaited<ReturnType<ClientOrders["findOrdersPayments"]>>, ClientOrderPayments[]>>,
  Assert<Equal<Parameters<ClientOrders["findOrdersPayments"]>[0], { tenant_id: string; order_ids: string[] }>>,
  Assert<Equal<Extract<OrderProduct, { type: "gone" }>, { type: "gone"; id: string }>>,
  Assert<Equal<Awaited<ReturnType<AdminOrders["find"]>>, PaginatedResponse<Order>>>,
  Assert<Equal<Awaited<ReturnType<ClientOrders["find"]>>, PaginatedResponse<ClientOrder>>>,
  Assert<Equal<NonNullable<FindOrdersParams["sort_field"]>, "number" | "created_at" | "updated_at" | "status" | "price">>,
  Assert<Equal<NonNullable<FindOrdersParams["statuses"]>[number], OrderStatus>>,
  Assert<Equal<OrderStatus, "pending" | "confirmed" | "partially_cancelled" | "cancelled">>,
  Assert<Equal<Order["delivery_step"], OrderDeliveryStep>>,
  Assert<Equal<FindOrdersParams["delivery_steps"], OrderDeliveryStep[] | undefined>>,
  Assert<Equal<{ tenant_id: string; ids: string[]; delivery_steps: OrderDeliveryStep[] } extends FindOrdersParams ? true : false, false>>,
  Assert<Missing<ClientOrder, "delivery_step">>,
  Assert<Missing<ClientFindOrdersParams, "delivery_steps">>,
  Assert<Equal<OrderSourceFilter, "client" | "reorder" | "tenant" | "agent_call" | "agent_chat" | "renewal">>,
  Assert<Equal<OrderItemStatusFilter, "pending" | "confirmed" | "cancelled">>,
  Assert<Equal<OrderBookingStatusFilter, "pending" | "confirmed" | "waiting" | "in_progress" | "attended" | "no_show" | "cancelled">>,
  Assert<Equal<NonNullable<FindOrdersParams["query"]>, string>>,
  Assert<Equal<FindOrdersParams["role_grant_ids"], string[] | undefined>>,
  Assert<Equal<FindOrdersParams["ids"], string[] | undefined>>,
  Assert<Equal<{ tenant_id: string; ids: string[]; query: string } extends FindOrdersParams ? true : false, false>>,
  Assert<Equal<{ tenant_id: string; ids: string[]; limit: number } extends FindOrdersParams ? true : false, false>>,
  Assert<Missing<ClientFindOrdersParams, "ids">>,
  Assert<Missing<ClientFindOrdersParams, "identity_id" | "subscription_id" | "package_member_id" | "package_member_ids">>,
  Assert<Missing<ClientFindOrdersParams, "sales_channel_id">>,
  Assert<Equal<ClientFindOrdersParams["role_grant_ids"], string[] | undefined>>,
  Assert<Equal<NonNullable<Parameters<ClientOrders["find"]>[0]>, ClientFindOrdersParams>>,
];

void [filters, buyerFilters];
