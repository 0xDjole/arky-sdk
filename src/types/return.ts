import type { EpochMilliseconds } from "./time";
import type { OptionalText, SortDirection, UnitSpan } from "./common";
import type { Tracking } from "./fulfillment";
import type { ProductReference } from "./product";

export type ReturnReason =
  | "party_request"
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
  | { type: "set_aside"; note: string }
  | { type: "not_restocked"; reason: string };

export interface ReturnDecision {
  quantity: number;
  inventory_unit_ids: string[];
  disposition: ReturnDisposition;
  decided_at: EpochMilliseconds;
}

export interface ReturnReceipt {
  quantity: number;
  received_at: EpochMilliseconds;
}

export interface ReceivedInventoryUnit {
  inventory_unit_id: string;
  received_at: EpochMilliseconds;
}

export type ReceivedPieces =
  | { type: "counted"; receipts: ReturnReceipt[] }
  | { type: "individual"; units: ReceivedInventoryUnit[] }
  | { type: "untracked"; receipts: ReturnReceipt[] };

export interface ReturnComponent {
  inventory_item_id: string;
  expected: number;
  received: ReceivedPieces;
  missing: number;
  decisions: ReturnDecision[];
}

export interface OrderReturnLine {
  id: string;
  order_line_id: string;
  unit_spans: UnitSpan[];
  reason: ReturnReason;
  note: OptionalText;
  components: ReturnComponent[];
}

export type RentalReturnUnitOutcome =
  | { type: "expected" }
  | { type: "missing"; marked_at: EpochMilliseconds }
  | { type: "received"; received_at: EpochMilliseconds }
  | { type: "restocked"; received_at: EpochMilliseconds; decided_at: EpochMilliseconds }
  | { type: "set_aside"; received_at: EpochMilliseconds; note: string; decided_at: EpochMilliseconds }
  | { type: "not_restocked"; received_at: EpochMilliseconds; reason: string; decided_at: EpochMilliseconds };

export interface RentalReturnLine {
  id: string;
  inventory_unit_id: string;
  reason: RentalReturnReason;
  note: OptionalText;
  outcome: RentalReturnUnitOutcome;
}

export type ReturnType =
  | { type: "order_return"; order_id: string; lines: OrderReturnLine[] }
  | { type: "rental_return"; rental_id: string; lines: RentalReturnLine[] };

export type ReturnActor =
  | { type: "platform" }
  | { type: "party"; identity_id: string }
  | { type: "space" };

export type ReturnDestination =
  | { type: "undecided" }
  | { type: "decided"; location_id: string };

export type ReturnStatus =
  | { type: "requested" }
  | { type: "requested_to"; location_id: string }
  | { type: "declined"; declined_at: EpochMilliseconds; reason: string }
  | { type: "open"; location_id: string }
  | { type: "closed"; location_id: string; closed_at: EpochMilliseconds }
  | { type: "cancelled_by_party"; cancelled_at: EpochMilliseconds }
  | { type: "cancelled_by_space"; cancelled_at: EpochMilliseconds }
  | { type: "cancelled_by_platform"; cancelled_at: EpochMilliseconds };

export interface Return {
  id: string;
  space_id: string;
  type: ReturnType;
  actor: ReturnActor;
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

export type StorefrontReturnDisposition = { type: "restocked" } | { type: "set_aside" } | { type: "not_restocked" };

export interface StorefrontReturnDecision {
  quantity: number;
  disposition: StorefrontReturnDisposition;
  decided_at: EpochMilliseconds;
}

export interface StorefrontReturnComponent {
  inventory_item_id: string;
  expected: number;
  received: ReturnReceipt[];
  missing: number;
  decisions: StorefrontReturnDecision[];
}

export type StorefrontOrderReturnLine = Omit<OrderReturnLine, "components"> & { components: StorefrontReturnComponent[] };

export type StorefrontRentalReturnUnitOutcome =
  | { type: "expected" }
  | { type: "missing"; marked_at: EpochMilliseconds }
  | { type: "received"; received_at: EpochMilliseconds }
  | { type: "restocked"; received_at: EpochMilliseconds; decided_at: EpochMilliseconds }
  | { type: "set_aside"; received_at: EpochMilliseconds; decided_at: EpochMilliseconds }
  | { type: "not_restocked"; received_at: EpochMilliseconds; decided_at: EpochMilliseconds };

export type StorefrontRentalReturnLine = Omit<RentalReturnLine, "outcome"> & { outcome: StorefrontRentalReturnUnitOutcome };

export type StorefrontReturnType =
  | { type: "order_return"; order_id: string; lines: StorefrontOrderReturnLine[] }
  | { type: "rental_return"; rental_id: string; lines: StorefrontRentalReturnLine[] };

export type StorefrontReturn = Omit<Return, "type"> & { type: StorefrontReturnType };

export interface StorefrontReturnDetail extends StorefrontReturn {
  products: ReturnLineProduct[];
}

export interface ReturnComponentRequest {
  inventory_item_id: string;
  quantity: number;
}

export interface OrderReturnLineRequest {
  id: string;
  order_line_id: string;
  unit_spans: UnitSpan[];
  reason: ReturnReason;
  note?: string | null;
  components: ReturnComponentRequest[];
}

export interface RentalReturnLineRequest {
  id: string;
  inventory_unit_id: string;
  reason: RentalReturnReason;
  note?: string | null;
}

export type ReturnTypeRequest =
  | { type: "order_return"; order_id: string; lines: OrderReturnLineRequest[] }
  | { type: "rental_return"; rental_id: string; lines: RentalReturnLineRequest[] };

export interface OrderReturnComponentOption extends ReturnComponentRequest {
  inventory_item_key: string;
  sku: string | null;
}

export interface OrderReturnLineOption {
  order_line_id: string;
  unit_spans: UnitSpan[];
  components: OrderReturnComponentOption[];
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
  suggested_location_id: string | null;
  location_ids: string[];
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
  | { type: "approve"; destination: ReturnDestination; notify_party: boolean }
  | { type: "choose_location"; location_id: string }
  | { type: "decline"; reason: string; notify_party: boolean }
  | { type: "cancel" }
  | { type: "receive"; items: ReceiveReturnItem[] }
  | { type: "dispose"; change_id: string; items: DisposeReturnItem[] }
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
  fiscal_device_id?: string | null;
  cashier_name?: string | null;
  cashier_tax_id?: string | null;
}

export interface FindReturnsParams {
  space_id: string;
  order_id?: string;
  rental_id?: string;
  destination_location_id?: string;
  status?: ReturnStatus["type"];
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface ReturnFindParams extends FindReturnsParams {
  index: string;
}

export interface FindReturnsByOrderParams {
  space_id: string;
  order_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface FindReturnsByRentalParams {
  space_id: string;
  rental_id: string;
  limit?: number;
  cursor?: string | null;
}

export type StorefrontReturnFindParams = Omit<ReturnFindParams, "order_id" | "rental_id"> &
  ({ order_id: string; rental_id?: undefined } | { order_id?: undefined; rental_id: string });

export interface GetOrderReturnOptionsParams {
  space_id: string;
  order_id: string;
}

export interface FindRentalReturnOptionsParams {
  rental_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface CancelReturnParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface UpdateReturnTrackingsParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  trackings: Tracking[];
}
