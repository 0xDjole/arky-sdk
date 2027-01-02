import type { Duration } from "./time";
import type { WebhookKeys } from "./notification";
import type { CollectionFilter } from "./field";
import type {
  Order,
  OrderBookingAddonLine,
  OrderBookingLine,
  OrderDelivery,
  OrderLine,
  OrderProductLine,
  OrderRentalLine,
  OrderSubscriptionLine,
} from "./order";

export type WebhookOrderLineType =
  | Omit<OrderProductLine["type"], "product_id">
  | Omit<OrderBookingLine["type"], "own_change" | "space_type">
  | OrderBookingAddonLine["type"]
  | Omit<OrderSubscriptionLine["type"], "access_offering" | "access">
  | Omit<OrderRentalLine["type"], "product_id">;

export type WebhookOrderLine = Omit<OrderLine, "type"> & { type: WebhookOrderLineType };

export type WebhookOrderDetails = Omit<
  Order,
  "status" | "totals" | "lines" | "deliveries" | "due_now" | "access" | "delivery_step" | "invoices" | "receipts" | "credits"
>;

export interface WebhookOrder {
  order: WebhookOrderDetails;
  lines: WebhookOrderLine[];
  deliveries: OrderDelivery[];
}

export const WEBHOOK_UNIT_EVENT_TYPES = [
  "conversation.created",
  "conversation.updated",
  "conversation_message.created",
  "conversation_message.notice",
  "conversation_message.alert",
  "order.created",
  "order.updated",
  "order.first_confirmed",
  "order.confirmed",
  "order.payment_received",
  "order.payment_failed",
  "fiscal_receipt.done",
  "fiscal_receipt.refused",
  "fiscal_receipt.unknown",
  "fiscal_receipt.deadline",
  "fiscal_receipt.advance_open",
  "fiscal_receipt.credit_after_receipt",
  "fiscal_device.not_ready",
  "fiscal_certificate.expiring",
  "invoice.counter_held",
  "invoice.outside_number_waiting",
  "invoice.issue_blocked",
  "invoice.issued",
  "invoice.outside_number_removed",
  "invoice.discarded",
  "invoice.reversed",
  "credit_note.issued",
  "credit_note.outside_number_removed",
  "refund.created",
  "refund.succeeded",
  "refund.failed",
  "refund.needs_allocation",
  "refund.returned",
  "payment_dispute.opened",
  "payment_dispute.lost",
  "payment.hold_opened",
  "order.cancelled",
  "order_product_line.created",
  "order_product_line.updated",
  "order_product_line.confirmed",
  "order_product_line.cancelled",
  "order_booking_line.created",
  "order_booking_line.updated",
  "order_booking_line.confirmed",
  "order_booking_line.moved",
  "order_booking_line.attended",
  "order_booking_line.no_show",
  "order_booking_line.cancelled",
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
  "identity.created",
  "identity.verified",
  "identity.updated",
  "delegate_grant.changed",
  "identity.merged",
  "identity.erased",
  "message.unsubscribed",
  "subscription.activated",
  "subscription.renewal_upcoming",
  "subscription.paused",
  "subscription.blocked",
  "subscription.resumed",
  "subscription.cancellation_accepted",
  "subscription.action_required",
  "subscription.ended",
  "subscription.renewed",
  "subscription.payment_failed",
  "subscription.switched",
  "subscription.renewal_skipped",
  "subscription.renewal_waiting",
  "subscription.payment_method_changed",
  "company.created",
  "company.updated",
  "company.deleted",
  "company_location.created",
  "company_location.updated",
  "company_location.deleted",
  "company_grant.created",
  "company_grant.updated",
  "company_grant.deleted",
  "company_grant.notice",
  "return.requested",
  "return.opened",
  "return.approved",
  "return.location_chosen",
  "return.declined",
  "return.cancelled",
  "return.received",
  "return.decided",
  "return.missing",
  "return.tracking_updated",
  "return.closed",
  "rental.created",
  "rental.updated",
  "provider.login_refused",
  "record.publication_failed",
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

export type SpaceField = "key" | "domains" | "type" | "status" | "test_delivery";

export interface SpaceUpdated {
  id: string;
  key: string;
  changed: SpaceField[];
}

export interface OrderCancelled {
  order: WebhookOrder;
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

export interface PaymentDisputeOpened {
  order: WebhookOrder;
  payment: { id: string };
  dispute: {
    amount: number;
    currency: string;
    due_at: number;
  };
}

export interface OrderBookingLineReminderPayload {
  space_id: string;
  order_id: string;
  identity_id: string;
  starts_at: number;
  booking_line: WebhookOrderLine;
  addons: WebhookOrderLine[];
}

export interface SubscriptionEnded {
  subscription: {
    grant_id: string;
    access_offering: { id: string; key: string };
    access_plan: { id: string };
    access: { id: string; key: string };
  };
  target_space: { id: string; key: string };
  order: WebhookOrder;
  identity: { id: string; email?: string | null };
}

export type WebhookEvent =
  | { type: "collection.created"; collections: WebhookKeys }
  | { type: "collection.updated"; collections: CollectionFilter }
  | { type: "collection.deleted"; collections: CollectionFilter }
  | { type: "record.created"; collections: CollectionFilter; records: WebhookKeys }
  | { type: "record.updated"; collections: CollectionFilter; records: WebhookKeys }
  | { type: "record.deleted"; collections: CollectionFilter; records: WebhookKeys }
  | { type: "record.field_updated"; collection_id: string; watched_field_id: string }
  | { type: "order_booking_line.reminder"; before: Duration }
  | { type: WebhookUnitEventType };

export type WebhookEventName = WebhookEvent["type"];

export interface WebhookEventScopeField {
  field: string;
}

export interface WebhookEventMetadata {
  event: WebhookEventName;
  scopes: WebhookEventScopeField[];
}
