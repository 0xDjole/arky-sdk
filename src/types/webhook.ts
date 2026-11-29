import type { EpochMilliseconds } from "./time";
import type { CollectionFilter } from "./block";
import type { SortDirection } from "./common";
import type { Order, OrderBookingLineItem, OrderPackageLineItem, OrderProductLineItem, OrderRentalUseLineItem } from "./order";

export type WebhookOrderLineItem =
  | ({ type: "product" } & Omit<OrderProductLineItem, "product_id">)
  | ({ type: "booking" } & OrderBookingLineItem)
  | ({ type: "package" } & Omit<OrderPackageLineItem, "package">)
  | ({ type: "rental_use" } & Omit<OrderRentalUseLineItem, "product_id">);

export type WebhookOrder = Omit<Order, "status" | "totals" | "line_items" | "access"> & { line_items: WebhookOrderLineItem[] };

export type KeyFilter = { type: "all" } | { type: "keys"; keys: string[] };

export interface FormFilter {
  form_ids: string[];
}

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
  "order_product_item.created",
  "order_product_item.updated",
  "order_product_item.confirmed",
  "order_product_item.cancelled",
  "order_booking_item.created",
  "order_booking_item.updated",
  "order_booking_item.confirmed",
  "order_booking_item.attended",
  "order_booking_item.no_show",
  "order_booking_item.cancelled",
  "order_booking_item.reminder",
  "fulfillment.created",
  "fulfillment.ready",
  "fulfillment.dispatched",
  "fulfillment.delivered",
  "fulfillment.collected",
  "fulfillment.tracking_updated",
  "fulfillment.cancelled",
  "fulfillment_job.created",
  "fulfillment_job.opened",
  "fulfillment_job.held",
  "fulfillment_job.released",
  "fulfillment_job.assigned",
  "fulfillment_job.moved",
  "fulfillment_job.completed",
  "fulfillment_job.cancelled",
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
  "package.created",
  "package.updated",
  "package.deleted",
  "package_item.created",
  "package_item.updated",
  "package_item.deleted",
  "package_access.created",
  "package_access.deleted",
  "package_item_price.created",
  "package_item_price.updated",
  "package_item_price.deleted",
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
  "category.created",
  "category.updated",
  "category.deleted",
  "tenant.updated",
  "package_offering.created",
  "package_offering.updated",
  "package_offering.deleted",
  "user.verified",
  "user.updated",
  "user.merged",
  "user.erased",
  "package_member.activated",
  "package_member.paused",
  "package_member.blocked",
  "package_member.resumed",
  "package_member.cancelled",
  "package_member.renewed",
  "package_member.payment_failed",
  "package_member.switched",
  "package_member.renewal_skipped",
  "package_member.payment_method_changed",
  "company.created",
  "company.updated",
  "company.deleted",
  "company_location.created",
  "company_location.updated",
  "company_location.deleted",
  "company_membership.created",
  "company_membership.updated",
  "company_membership.deleted",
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

export type TenantField =
  | "name"
  | "timezone"
  | "languages"
  | "type"
  | "status"
  | "email_sending"
  | "invoicing"
  | "default_location_id";

export interface TenantUpdated {
  id: string;
  name: string;
  timezone: string;
  languages: string[];
  changed: TenantField[];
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

export type WebhookEvent =
  | { type: "collection.created"; collections: KeyFilter }
  | { type: "collection.updated"; collections: CollectionFilter }
  | { type: "collection.deleted"; collections: CollectionFilter }
  | { type: "entry.created"; collections: CollectionFilter; entries: KeyFilter }
  | { type: "entry.updated"; collections: CollectionFilter; entries: KeyFilter }
  | { type: "entry.deleted"; collections: CollectionFilter; entries: KeyFilter }
  | { type: "form_submission.created"; forms: FormFilter }
  | { type: "form_submission.stage_changed"; forms: FormFilter }
  | { type: "form_submission.deleted"; forms: FormFilter }
  | { type: WebhookUnitEventType };

export type WebhookEventName = WebhookEvent["type"];

export type WebhookStatus = { type: "active" } | { type: "disabled" };

export interface Webhook {
  id: string;
  tenant_id: string;
  url: string;
  events: WebhookEvent[];
  headers: Record<string, string>;
  secret: string;
  status: WebhookStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface WebhookEventScopeField {
  field: string;
}

export interface WebhookEventMetadata {
  event: WebhookEventName;
  scopes: WebhookEventScopeField[];
}

export interface FindWebhooksParams {
  tenant_id: string;
  query?: string;
  status?: WebhookStatus["type"];
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface CreateWebhookParams {
  tenant_id: string;
  id: string;
  url: string;
  events: WebhookEvent[];
  headers: Record<string, string>;
  secret: string;
  status: WebhookStatus;
}

export interface UpdateWebhookParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  url?: string;
  events?: WebhookEvent[];
  headers?: Record<string, string>;
  secret?: string;
  status?: WebhookStatus;
}

export interface DeleteWebhookParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface TestWebhookParams {
  tenant_id: string;
  id: string;
  webhook_id: string;
}
