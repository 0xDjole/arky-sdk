import type { createArky } from "arky-sdk";
import { fulfillmentLineQuantity } from "arky-sdk/utils";
import type {
  ActOnFulfillmentParams,
  FindFulfillmentsByOrderParams,
  FindFulfillmentsByRentalParams,
  Fulfillment,
  FulfillmentCommand,
  FulfillmentExecutionTiming,
  FulfillmentLine,
  FulfillmentLineType,
  FulfillmentLotReference,
  FulfillmentMethod,
  FulfillmentPackLine,
  FulfillmentSplitLine,
  FulfillmentStatus,
  FulfillmentType,
  PaginatedResponse,
  RentalIssueStatus,
  OptionalText,
  SelectedUnit,
  Tracking,
  UnitSpan,
} from "arky-sdk";
import type { FulfillmentLineType as PublicLineType } from "arky-sdk/types";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type RequiredField<T, K extends keyof T> = {} extends Pick<T, K> ? false : true;
type Arky = ReturnType<typeof createArky>;
type RentalIssue = Extract<FulfillmentLineType, { type: "rental_issue" }>;
type OrderProduct = Extract<FulfillmentLineType, { type: "order_product" }>;
type ReplacementLine = Extract<FulfillmentLineType, { type: "rental_replacement" }>;
type Replacement = Extract<FulfillmentType, { type: "rental_replacement" }>;
type Split = Extract<FulfillmentCommand, { type: "split" }>;
type Pack = Extract<FulfillmentCommand, { type: "pack" }>;
type Ready = Extract<FulfillmentCommand, { type: "ready" }>;
type Fulfill = Extract<FulfillmentCommand, { type: "fulfill" }>;

export type FulfillmentSourceContract = [
  Assert<Missing<Arky["commerce"], "fulfillmentJob" | "shipment">>,
  Assert<Equal<keyof Arky["commerce"]["fulfillment"], "find" | "findByOrder" | "findByRental" | "get" | "findItems" | "getUnitSlots" | "execute" | "updateTracking" | "markDelivered" | "getPickupCash" | "recordPickupCash">>,
  Assert<Equal<Parameters<Arky["commerce"]["fulfillment"]["findByOrder"]>[0], FindFulfillmentsByOrderParams>>,
  Assert<Equal<keyof FindFulfillmentsByOrderParams, "space_id" | "order_id" | "limit" | "cursor">>,
  Assert<Equal<Awaited<ReturnType<Arky["commerce"]["fulfillment"]["findByOrder"]>>, PaginatedResponse<Fulfillment>>>,
  Assert<Equal<Parameters<Arky["commerce"]["fulfillment"]["findByRental"]>[0], FindFulfillmentsByRentalParams>>,
  Assert<Equal<keyof FindFulfillmentsByRentalParams, "space_id" | "rental_id" | "limit" | "cursor">>,
  Assert<Equal<Awaited<ReturnType<Arky["commerce"]["fulfillment"]["findByRental"]>>, PaginatedResponse<Fulfillment>>>,
  Assert<Equal<keyof Fulfillment, "id" | "space_id" | "type" | "method" | "holds" | "status" | "lines" | "order_number" | "contact" | "place_of_sale" | "created_at" | "updated_at">>,
  Assert<Equal<FulfillmentType["type"], "order_delivery" | "rental_replacement">>,
  Assert<Equal<keyof Replacement, "type" | "predecessor_inventory_unit_id" | "predecessor_fulfillment_line_id" | "predecessor_unit_index" | "overlap_authorized">>,
  Assert<Equal<FulfillmentMethod["type"], "manual_delivery" | "automatic_delivery" | "pickup" | "erased">>,
  Assert<Equal<FulfillmentStatus["type"], "open" | "packed" | "ready" | "dispatched" | "delivered" | "collected" | "cancelled">>,
  Assert<Equal<keyof FulfillmentLine, "id" | "space_id" | "fulfillment_id" | "position" | "type" | "selected_units" | "lot_reference" | "created_at" | "updated_at">>,
  Assert<Equal<FulfillmentLine["type"], FulfillmentLineType>>,
  Assert<Equal<FulfillmentLine["selected_units"], SelectedUnit[]>>,
  Assert<Equal<FulfillmentLine["lot_reference"], OptionalText>>,
  Assert<Equal<FulfillmentLineType, PublicLineType>>,
  Assert<Equal<FulfillmentLineType["type"], "order_product" | "rental_issue" | "rental_replacement">>,
  Assert<Equal<RentalIssue, { type: "rental_issue"; rental_id: string; grant_version_id: string; status: RentalIssueStatus }>>,
  Assert<Equal<RentalIssueStatus, { type: "included" } | { type: "cancelled" } | { type: "moved" }>>,
  Assert<Equal<OrderProduct, { type: "order_product"; order_line_id: string; order_unit_spans: UnitSpan[]; cancelled_units: UnitSpan[]; moved_units: UnitSpan[] }>>,
  Assert<Equal<ReplacementLine, { type: "rental_replacement"; rental_id: string; grant_version_id: string }>>,
  Assert<Equal<FulfillmentCommand["type"], "move" | "split" | "hand_back" | "hold" | "release_hold" | "pack" | "undo_packing" | "ready" | "fulfill">>,
  Assert<Equal<Split, { type: "split"; fulfillment_id: string; to_location_id: string; lines: FulfillmentSplitLine[] }>>,
  Assert<Equal<FulfillmentSplitLine, { fulfillment_line_id: string; unit_spans: UnitSpan[] }>>,
  Assert<Equal<Pack["lines"], FulfillmentPackLine[]>>,
  Assert<Equal<FulfillmentPackLine, { fulfillment_line_id: string; selected_units: SelectedUnit[]; lot_reference: OptionalText }>>,
  Assert<Equal<keyof ActOnFulfillmentParams, "space_id" | "fulfillment_id" | "expected_updated_at" | "command" | "fiscal_device_id" | "cashier_name" | "cashier_tax_id">>,
  Assert<RequiredField<ActOnFulfillmentParams, "fiscal_device_id">>,
  Assert<Equal<ActOnFulfillmentParams["command"], FulfillmentCommand>>,
  Assert<RequiredField<ActOnFulfillmentParams, "command">>,
  Assert<Missing<ActOnFulfillmentParams, "request_id" | "tracking" | "action" | "trackings" | "notify_user" | "lot_references">>,
  Assert<Equal<Awaited<ReturnType<Arky["commerce"]["fulfillment"]["execute"]>>, Fulfillment>>,
  Assert<Equal<keyof Ready, "type" | "notify_user">>,
  Assert<RequiredField<Ready, "notify_user">>,
  Assert<Equal<Ready["notify_user"], boolean>>,
  Assert<Equal<keyof Fulfill, "type" | "timing" | "notify_user" | "trackings" | "lot_references">>,
  Assert<RequiredField<Fulfill, "notify_user">>,
  Assert<RequiredField<Fulfill, "timing">>,
  Assert<Equal<Fulfill["timing"], FulfillmentExecutionTiming>>,
  Assert<Equal<RequiredField<Fulfill, "trackings">, false>>,
  Assert<Equal<RequiredField<Fulfill, "lot_references">, false>>,
  Assert<Equal<NonNullable<Fulfill["trackings"]>, Tracking[]>>,
  Assert<Equal<NonNullable<Fulfill["lot_references"]>, FulfillmentLotReference[]>>,
];

function sourceIdentity(line: FulfillmentLineType): string {
  return line.type === "order_product" ? line.order_line_id : line.rental_id;
}
function openQuantity(line: FulfillmentLine): number {
  return fulfillmentLineQuantity(line);
}
void [sourceIdentity, openQuantity];
