import type { WebhookCollections, WebhookKeys } from "./notification";
import type {
  Order,
  OrderBookingLine,
  OrderBookingSupplementLine,
  OrderLine,
  OrderProductLine,
  OrderRentalLine,
  OrderSpaceType,
  OrderSubscriptionLine,
} from "./order";

export type WebhookOrderLineType =
  | Omit<OrderProductLine["type"], "product_id">
  | Omit<OrderBookingLine["type"], "own_change">
  | OrderBookingSupplementLine["type"]
  | Omit<OrderSubscriptionLine["type"], "access_offering" | "access">
  | Omit<OrderRentalLine["type"], "product_id">;

export type WebhookOrderLine = Omit<OrderLine, "type"> & { type: WebhookOrderLineType };

export type WebhookOrder = Omit<
  Order,
  "status" | "totals" | "lines" | "access" | "delivery_step" | "invoices" | "receipts" | "credits"
> & { space_type: OrderSpaceType; lines: WebhookOrderLine[] };

export const WEBHOOK_UNIT_EVENT_TYPES = [
  "conversation.created",
  "conversation.updated",
  "conversation_message.created",
  "order.created",
  "order.updated",
  "order.confirmed",
  "order.payment_received",
  "order.payment_failed",
  "fiscal_receipt.done",
  "fiscal_receipt.refused",
  "fiscal_receipt.unknown",
  "invoice.issued",
  "invoice.outside_number_removed",
  "invoice.discarded",
  "invoice.reversed",
  "credit_note.issued",
  "credit_note.outside_number_removed",
  "refund.created",
  "refund.succeeded",
  "refund.failed",
  "order.cancelled",
  "order_product_line.created",
  "order_product_line.updated",
  "order_product_line.confirmed",
  "order_product_line.cancelled",
  "order_booking_line.created",
  "order_booking_line.updated",
  "order_booking_line.confirmed",
  "order_booking_line.attended",
  "order_booking_line.no_show",
  "order_booking_line.cancelled",
  "order_booking_line.reminder",
  "fulfillment.created",
  "fulfillment.opened",
  "fulfillment.held",
  "fulfillment.released",
  "fulfillment.assigned",
  "fulfillment.moved",
  "fulfillment.ready",
  "fulfillment.dispatched",
  "fulfillment.delivered",
  "fulfillment.collected",
  "fulfillment.tracking_updated",
  "fulfillment.cancelled",
  "cart.created",
  "cart.updated",
  "cart.abandoned",
  "cart.converted",
  "product.created",
  "product.updated",
  "product.deleted",
  "product_variant.created",
  "product_variant.updated",
  "product_variant.deleted",
  "price.created",
  "price.updated",
  "price.deleted",
  "inventory_level.updated",
  "promotion.created",
  "promotion.updated",
  "promotion.deleted",
  "promotion_code.created",
  "promotion_code.updated",
  "promotion_code.deleted",
  "booking_resource.created",
  "booking_resource.updated",
  "booking_resource.deleted",
  "booking_service.created",
  "booking_service.updated",
  "booking_service.deleted",
  "booking_offering.created",
  "booking_offering.updated",
  "booking_offering.deleted",
  "media.created",
  "media.updated",
  "media.deleted",
  "space.updated",
  "access_offering.created",
  "access_offering.updated",
  "access_offering.deleted",
  "access.created",
  "access.updated",
  "access.deleted",
  "identity.verified",
  "identity.updated",
  "identity.merged",
  "identity.erased",
  "subscription.activated",
  "subscription.paused",
  "subscription.blocked",
  "subscription.resumed",
  "subscription.cancelled",
  "subscription.renewed",
  "subscription.payment_failed",
  "subscription.switched",
  "subscription.renewal_skipped",
  "subscription.payment_method_changed",
  "company.created",
  "company.updated",
  "company.deleted",
  "company_location.created",
  "company_location.updated",
  "company_location.deleted",
  "company_identity_access.created",
  "company_identity_access.updated",
  "company_identity_access.deleted",
  "return.requested",
  "return.opened",
  "return.approved",
  "return.destination_decided",
  "return.declined",
  "return.cancelled",
  "return.received",
  "return.disposed",
  "return.missing",
  "return.tracking_updated",
  "return.closed",
  "rental.created",
  "rental.updated",
] as const;

export type WebhookUnitEventType = (typeof WEBHOOK_UNIT_EVENT_TYPES)[number];

export interface OrderPaymentReceived {
  order: WebhookOrder;
  payment_id: string;
  amount: number;
}

export interface OrderPaymentFailed {
  order: WebhookOrder;
  payment_id: string;
  amount: number;
}

export type SpaceField = "key" | "domains" | "type" | "status";

export interface SpaceUpdated {
  id: string;
  key: string;
  changed: SpaceField[];
}

export interface OrderRefundCreated {
  order: WebhookOrder;
  payment_id: string;
  refund_id: string;
}

export interface OrderRefundFailed {
  order: WebhookOrder;
  payment_id: string;
  refund_id: string;
}

export interface OrderRefundSucceeded {
  order: WebhookOrder;
  payment_id: string;
  refund_id: string;
}

export type WebhookRecordFields =
  | { type: "none" }
  | { type: "all" }
  | { type: "selected"; field_ids: string[] };

export type WebhookEvent =
  | { type: "collection.created"; collections: WebhookKeys }
  | { type: "collection.updated"; collections: WebhookCollections }
  | { type: "collection.deleted"; collections: WebhookCollections }
  | { type: "record.created"; collections: WebhookCollections; records: WebhookKeys; fields: WebhookRecordFields }
  | { type: "record.updated"; collections: WebhookCollections; records: WebhookKeys; fields: WebhookRecordFields }
  | { type: "record.deleted"; collections: WebhookCollections; records: WebhookKeys; fields: WebhookRecordFields }
  | { type: WebhookUnitEventType };

export type WebhookEventName = WebhookEvent["type"];

export interface WebhookEventScopeField {
  field: string;
}

export interface WebhookEventMetadata {
  event: WebhookEventName;
  scopes: WebhookEventScopeField[];
}
