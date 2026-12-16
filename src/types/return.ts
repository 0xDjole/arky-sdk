import type { EpochMilliseconds } from "./time";
import type { SortDirection, UnitSpan } from "./common";
import type { Tracking } from "./fulfillment";
import type { ProductReference } from "./product";

export type ReturnReason =
  | "buyer_request"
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
  | { type: "arky" }
  | { type: "identity"; identity_id: string }
  | { type: "tenant" };

export type ReturnDestination =
  | { type: "undecided" }
  | { type: "decided"; tenant_location_id: string };

export type ReturnCancellation =
  | { type: "identity"; cancelled_at: EpochMilliseconds }
  | { type: "tenant"; cancelled_at: EpochMilliseconds };

export type ReturnStatus =
  | { type: "requested"; destination: ReturnDestination }
  | { type: "declined"; declined_at: EpochMilliseconds; reason: string }
  | { type: "open"; tenant_location_id: string }
  | { type: "closed"; closed_at: EpochMilliseconds; tenant_location_id: string }
  | { type: "cancelled"; cancellation: ReturnCancellation };

export type ClientReturnCancellation =
  | { type: "identity"; cancelled_at: EpochMilliseconds }
  | { type: "tenant"; cancelled_at: EpochMilliseconds };

export type ClientReturnStatus =
  | { type: "requested"; destination: ReturnDestination }
  | { type: "declined"; declined_at: EpochMilliseconds; reason: string }
  | { type: "open"; tenant_location_id: string }
  | { type: "closed"; closed_at: EpochMilliseconds; tenant_location_id: string }
  | { type: "cancelled"; cancellation: ClientReturnCancellation };

export interface Return {
  id: string;
  space_id: string;
  type: ReturnType;
  requester: ReturnRequester;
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

export type ClientReturnDisposition = { type: "restocked" } | { type: "not_restocked" };

export interface ClientReturnItemDecision {
  quantity: number;
  disposition: ClientReturnDisposition;
  decided_at: EpochMilliseconds;
}

export interface ClientReturnItem {
  inventory_item_id: string;
  quantity: number;
  received: number;
  missing: number;
  decisions: ClientReturnItemDecision[];
}

export interface ClientOrderReturnLine {
  id: string;
  order_product_line_item_id: string;
  unit_spans: UnitSpan[];
  reason: ReturnReason;
  note: string | null;
  items: ClientReturnItem[];
}

export interface ClientRentalReturnLine {
  id: string;
  inventory_unit_id: string;
  reason: RentalReturnReason;
  note: string | null;
  items: ClientReturnItem[];
}

export type ClientReturnType =
  | { type: "order"; order_id: string; lines: ClientOrderReturnLine[] }
  | { type: "rental"; rental_id: string; lines: ClientRentalReturnLine[] };

export type ClientReturnRequester =
  | { type: "arky" }
  | { type: "identity"; identity_id: string }
  | { type: "tenant" };

export interface ClientReturn {
  id: string;
  space_id: string;
  type: ClientReturnType;
  requester: ClientReturnRequester;
  trackings: Tracking[];
  status: ClientReturnStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface ClientReturnDetail extends ClientReturn {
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
  space_id: string;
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
  space_id: string;
  return_id: string;
}

export interface GetReturnInspectionUnitParams extends GetReturnParams {
  inventory_unit_id: string;
}

export interface CreateReturnParams {
  space_id: string;
  id: string;
  type: ReturnTypeRequest;
  destination: ReturnDestination;
}

export interface ActOnReturnParams extends GetReturnParams {
  expected_updated_at: EpochMilliseconds;
  command: ReturnCommand;
}

export interface ReduceReturnParams extends GetReturnParams {
  id: string;
  expected_updated_at: EpochMilliseconds;
  cashier_name?: string | null;
}

export interface FindReturnsParams {
  space_id: string;
  order_id?: string;
  rental_id?: string;
  destination_tenant_location_id?: string;
  status?: ReturnStatus["type"];
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface ReturnFindParams extends FindReturnsParams {
  index: string;
}

export interface GetOrderReturnOptionsParams {
  space_id: string;
  order_id: string;
}

export interface FindRentalReturnOptionsParams {
  rental_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface ClientCreateReturnParams {
  space_id: string;
  id: string;
  type: ReturnTypeRequest;
  destination: ReturnDestination;
}

export interface ClientGetReturnParams {
  space_id: string;
  id: string;
}

export interface ClientCancelReturnParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface ClientUpdateReturnTrackingsParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  trackings: Tracking[];
}

export interface ClientGetOrderReturnOptionsParams {
  space_id: string;
  order_id: string;
}

export interface ClientFindReturnsParams {
  space_id: string;
  order_id?: string;
  rental_id?: string;
  limit?: number;
  cursor?: string | null;
}
