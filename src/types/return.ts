import type { EpochMilliseconds } from "./time";
import type { MemberActor, SortDirection, UnitSpan } from "./common";
import type { Tracking } from "./fulfillment";
import type { ProductReference } from "./product";

export type ReturnReason =
  | "user_request"
  | "wrong_item"
  | "damaged"
  | "defective"
  | "not_as_described"
  | "other";

export type RentalReturnReason =
  | "rental_ended"
  | "fewer_units"
  | "damaged"
  | "defective"
  | "other";

export type ReturnDisposition =
  | { type: "restocked" }
  | { type: "not_restocked"; reason: string };

export interface ReturnItemDecision {
  quantity: number;
  disposition: ReturnDisposition;
  actor: MemberActor;
  decided_at: EpochMilliseconds;
}

export interface ReturnItem {
  inventory_item_id: string;
  quantity: number;
  received: number;
  missing: number;
  decisions: ReturnItemDecision[];
}

export interface OrderReturnLine {
  id: string;
  order_product_line_item_id: string;
  unit_spans: UnitSpan[];
  reason: ReturnReason;
  note: string | null;
  items: ReturnItem[];
}

export interface RentalReturnLine {
  id: string;
  inventory_unit_id: string;
  reason: RentalReturnReason;
  note: string | null;
  items: ReturnItem[];
}

export type ReturnType =
  | { type: "order"; order_id: string; lines: OrderReturnLine[] }
  | { type: "rental"; rental_id: string; lines: RentalReturnLine[] };

export type ReturnRequester =
  | { type: "system" }
  | { type: "user"; identity_id: string }
  | { type: "member"; actor: MemberActor };

export type ReturnDestination =
  | { type: "undecided" }
  | { type: "decided"; tenant_location_id: string };

export type ReturnStatus =
  | { type: "requested"; destination: ReturnDestination }
  | { type: "declined"; declined_at: EpochMilliseconds; reason: string }
  | { type: "open"; tenant_location_id: string }
  | { type: "closed"; closed_at: EpochMilliseconds; tenant_location_id: string }
  | { type: "cancelled"; cancelled_at: EpochMilliseconds };

export interface Return {
  id: string;
  tenant_id: string;
  type: ReturnType;
  requested_by: ReturnRequester;
  trackings: Tracking[];
  status: ReturnStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface ReturnLineProduct {
  line_id: string;
  product: ProductReference | null;
}

export interface ReturnDetail extends Return {
  products: ReturnLineProduct[];
}

export interface ReturnListItem extends Return {
  order_number: string | null;
}

export type StorefrontReturnDisposition = { type: "restocked" } | { type: "not_restocked" };

export interface StorefrontReturnItemDecision {
  quantity: number;
  disposition: StorefrontReturnDisposition;
  decided_at: EpochMilliseconds;
}

export interface StorefrontReturnItem {
  inventory_item_id: string;
  quantity: number;
  received: number;
  missing: number;
  decisions: StorefrontReturnItemDecision[];
}

export interface StorefrontOrderReturnLine {
  id: string;
  order_product_line_item_id: string;
  unit_spans: UnitSpan[];
  reason: ReturnReason;
  note: string | null;
  items: StorefrontReturnItem[];
}

export interface StorefrontRentalReturnLine {
  id: string;
  inventory_unit_id: string;
  reason: RentalReturnReason;
  note: string | null;
  items: StorefrontReturnItem[];
}

export type StorefrontReturnType =
  | { type: "order"; order_id: string; lines: StorefrontOrderReturnLine[] }
  | { type: "rental"; rental_id: string; lines: StorefrontRentalReturnLine[] };

export type StorefrontReturnRequester =
  | { type: "system" }
  | { type: "user"; identity_id: string }
  | { type: "member" };

export interface StorefrontReturn {
  id: string;
  tenant_id: string;
  type: StorefrontReturnType;
  requested_by: StorefrontReturnRequester;
  trackings: Tracking[];
  status: ReturnStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface StorefrontReturnDetail extends StorefrontReturn {
  products: ReturnLineProduct[];
}

export interface ReturnItemRequest {
  inventory_item_id: string;
  quantity: number;
}

export interface OrderReturnLineRequest {
  id: string;
  order_product_line_item_id: string;
  unit_spans: UnitSpan[];
  reason: ReturnReason;
  note?: string | null;
  items: ReturnItemRequest[];
}

export interface RentalReturnLineRequest {
  id: string;
  inventory_unit_id: string;
  reason: RentalReturnReason;
  note?: string | null;
  items: ReturnItemRequest[];
}

export type ReturnTypeRequest =
  | { type: "order"; order_id: string; lines: OrderReturnLineRequest[] }
  | { type: "rental"; rental_id: string; lines: RentalReturnLineRequest[] };

export interface OrderReturnItemOption extends ReturnItemRequest {
  inventory_item_key: string;
  sku: string | null;
}

export interface OrderReturnLineOption {
  order_product_line_item_id: string;
  unit_spans: UnitSpan[];
  items: OrderReturnItemOption[];
}

export interface OrderReturnOptions {
  order_id: string;
  lines: OrderReturnLineOption[];
}

export interface RentalReturnUnitOption {
  inventory_unit_id: string;
  inventory_item_id: string;
  asset_tag: string;
}

export interface ReturnDestinationOptions {
  return_id: string;
  suggested_tenant_location_id: string | null;
  tenant_location_ids: string[];
}

export interface ReturnInspectionUnit {
  tenant_id: string;
  return_id: string;
  line_id: string;
  inventory_item_id: string;
  inventory_unit_id: string;
}

export interface MissingReturnItem {
  line_id: string;
  inventory_item_id: string;
  quantity: number;
}

export interface ReceiveReturnItem extends MissingReturnItem {
  inventory_unit_ids: string[];
}

export interface DisposeReturnItem extends ReceiveReturnItem {
  disposition: ReturnDisposition;
}

export type ReturnCommand =
  | { type: "approve"; destination: ReturnDestination; notify_user: boolean }
  | { type: "decide"; tenant_location_id: string }
  | { type: "decline"; reason: string; notify_user: boolean }
  | { type: "cancel" }
  | { type: "receive"; items: ReceiveReturnItem[] }
  | { type: "dispose"; action_id: string; items: DisposeReturnItem[] }
  | { type: "missing"; items: MissingReturnItem[] }
  | { type: "tracking"; trackings: Tracking[] };

export interface GetReturnParams {
  tenant_id: string;
  return_id: string;
}

export interface GetReturnInspectionUnitParams extends GetReturnParams {
  inventory_unit_id: string;
}

export interface CreateReturnParams {
  tenant_id: string;
  id: string;
  type: ReturnTypeRequest;
  destination: ReturnDestination;
}

export interface ActOnReturnParams extends GetReturnParams {
  expected_updated_at: EpochMilliseconds;
  command: ReturnCommand;
}

export interface CreditReturnParams extends GetReturnParams {
  id: string;
  expected_updated_at: EpochMilliseconds;
  cashier_name?: string | null;
}

export interface FindReturnsParams {
  tenant_id: string;
  order_id?: string;
  rental_id?: string;
  destination_tenant_location_id?: string;
  status?: ReturnStatus["type"];
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface GetOrderReturnOptionsParams {
  tenant_id: string;
  order_id: string;
}

export interface FindRentalReturnOptionsParams {
  rental_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface StorefrontCreateReturnParams {
  id: string;
  type: ReturnTypeRequest;
  destination: ReturnDestination;
}

export interface StorefrontGetReturnParams {
  id: string;
}

export interface StorefrontGetOrderReturnOptionsParams {
  order_id: string;
}

export interface StorefrontFindReturnsParams {
  order_id?: string;
  rental_id?: string;
  limit?: number;
  cursor?: string | null;
}
