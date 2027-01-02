import type { EpochMilliseconds } from "./time";
import type { Barcode, OptionalText, SortDirection, Weight } from "./common";

export type InventoryTracking =
  | { type: "counted" }
  | { type: "individual" }
  | { type: "untracked" };

export type InventoryItemStatus =
  | { type: "active" }
  | { type: "archived" };

export interface InventoryItem {
  id: string;
  space_id: string;
  key: string;
  sku: OptionalText;
  barcodes: Barcode[];
  tracking: InventoryTracking;
  weight: Weight;
  status: InventoryItemStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface InventoryLevel {
  id: string;
  space_id: string;
  inventory_item_id: string;
  location_id: string;
  on_hand: number;
  reserved: number;
  unavailable: number;
  in_inspection: number;
  available: number;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface InventoryStockLevel extends InventoryLevel {
  item: { key: string; sku: OptionalText; tracking: InventoryTracking };
}

export type InventoryMovementTracking =
  | { type: "counted" }
  | { type: "individual"; inventory_unit_id: string };

export interface StockChange {
  delta: number;
  after: number;
}

export type InventoryMovementReason =
  | { type: "receiving"; reference: OptionalText }
  | { type: "adjusted"; note: string }
  | { type: "damaged"; reference: OptionalText }
  | { type: "written_off"; reason: string }
  | { type: "dispatched"; fulfillment_id: string }
  | { type: "dispatch_undone"; fulfillment_id: string }
  | { type: "used_in_visit"; order_id: string; order_line_id: string }
  | { type: "return_restock"; return_id: string }
  | { type: "return_set_aside"; return_id: string; note: string }
  | { type: "set_aside"; note: string }
  | { type: "made_available"; note: string }
  | { type: "moved_out"; to_location_id: string }
  | { type: "moved_in"; from_location_id: string };

export interface InventoryMovement {
  id: string;
  space_id: string;
  inventory_item_id: string;
  location_id: string;
  tracking: InventoryMovementTracking;
  on_hand: StockChange;
  unavailable: StockChange;
  reason: InventoryMovementReason;
  change_id: string;
  created_at: EpochMilliseconds;
}

export type ManualInventoryMovementReason =
  | { type: "receiving"; reference: OptionalText }
  | { type: "adjustment"; note: string; expected_count: number }
  | { type: "damage"; reference: OptionalText };

export interface InventoryUnitPosition {
  fulfillment_id: string;
  fulfillment_line_id: string;
  unit_index: number;
}

export type InventoryUnitStatus =
  | { type: "available"; location_id: string }
  | { type: "set_aside"; location_id: string }
  | { type: "allocated"; location_id: string; position: InventoryUnitPosition }
  | { type: "issued"; position: InventoryUnitPosition }
  | { type: "rented"; rental_id: string; position: InventoryUnitPosition }
  | { type: "order_returning"; position: InventoryUnitPosition; return_id: string }
  | { type: "rental_returning"; rental_id: string; position: InventoryUnitPosition; return_id: string }
  | { type: "inspection"; location_id: string; return_id: string; received_at: EpochMilliseconds }
  | {
      type: "written_off_at_location";
      location_id: string;
      reason: string;
    }
  | {
      type: "written_off_on_rental";
      rental_id: string;
      position: InventoryUnitPosition;
      reason: string;
      written_off_at: EpochMilliseconds;
    }
  | {
      type: "written_off_at_return";
      return_id: string;
      location_id: string;
      reason: string;
    }
  | {
      type: "used_in_visit";
      location_id: string;
      order_id: string;
      order_line_id: string;
    };

export interface InventoryUnit {
  id: string;
  space_id: string;
  inventory_item_id: string;
  asset_tag: string;
  manufacturer_serial: OptionalText;
  status: InventoryUnitStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface CreateInventoryItemParams {
  space_id: string;
  id: string;
  key: string;
  sku: OptionalText;
  barcodes: Barcode[];
  tracking: InventoryTracking;
  weight: Weight;
  status: InventoryItemStatus;
}

export interface UpdateInventoryItemParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key: string;
  sku: OptionalText;
  barcodes: Barcode[];
  tracking: InventoryTracking;
  weight: Weight;
  status: InventoryItemStatus;
}

export interface GetInventoryItemParams {
  space_id: string;
  id: string;
}

export interface GetInventoryItemByKeyParams {
  space_id: string;
  key: string;
}

export interface GetInventoryItemByBarcodeParams {
  space_id: string;
  barcode: string;
}

export interface FindInventoryItemsBySearchParams {
  space_id: string;
  ids?: never;
  query?: string;
  status?: InventoryItemStatus["type"];
  tracking?: InventoryTracking["type"];
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface FindInventoryItemsByIdsParams {
  space_id: string;
  ids: string[];
  query?: never;
  status?: never;
  tracking?: never;
  sort_field?: never;
  sort_direction?: never;
  limit?: never;
  cursor?: never;
}

export type FindInventoryItemsParams = FindInventoryItemsBySearchParams | FindInventoryItemsByIdsParams;

export interface InventoryItemFindParams extends Omit<FindInventoryItemsBySearchParams, "ids"> {
  index: string;
}

export interface DeleteInventoryItemParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface CreateInventoryLevelParams {
  space_id: string;
  id: string;
  inventory_item_id: string;
  location_id: string;
}

export interface GetInventoryLevelParams {
  space_id: string;
  id: string;
}

export interface GetInventoryLevelAtLocationParams {
  space_id: string;
  inventory_item_id: string;
  location_id: string;
}

export interface RemoveInventoryLevelParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface FindInventoryLevelsParams {
  space_id: string;
  inventory_item_ids?: string[];
  location_id?: string;
  query?: string;
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface InventoryLevelFindParams extends FindInventoryLevelsParams {
  index: string;
}

export interface ChangeSetAsideParams {
  space_id: string;
  id: string;
  change_id: string;
  quantity: number;
  note: string;
}

export interface MoveInventoryParams {
  space_id: string;
  id: string;
  change_id: string;
  to_location_id: string;
  quantity: number;
}

export interface UseInventoryLevelInVisitParams {
  space_id: string;
  id: string;
  change_id: string;
  order_id: string;
  order_line_id: string;
  quantity: number;
}

export type IncomingStock =
  | { type: "counted"; from_location_id: string; quantity: number }
  | { type: "unit"; asset_tag: string };

export interface ReceiveStockMoveParams {
  space_id: string;
  id: string;
  change_id: string;
  type: IncomingStock;
}

export interface RecordInventoryMovementParams {
  space_id: string;
  inventory_item_id: string;
  location_id: string;
  change_id: string;
  expected_level_id: string;
  delta: number;
  from_set_aside: boolean;
  reason: ManualInventoryMovementReason;
}

export interface GetInventoryMovementParams {
  space_id: string;
  id: string;
}

export interface FindInventoryMovementsParams {
  space_id: string;
  inventory_item_id?: string;
  location_id?: string;
  inventory_unit_id?: string;
  change_id?: string;
  sort_field?: "created_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface InventoryMovementFindParams extends FindInventoryMovementsParams {
  index: string;
}

export interface GetInventoryUnitParams {
  space_id: string;
  id: string;
}

export interface FindInventoryUnitsBySearchParams {
  space_id: string;
  ids?: never;
  inventory_item_id?: string;
  location_id?: string;
  rental_id?: string;
  asset_tag?: string;
  status?:
    | "available"
    | "set_aside"
    | "allocated"
    | "issued"
    | "rented"
    | "order_returning"
    | "rental_returning"
    | "inspection"
    | "written_off";
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface FindInventoryUnitsByIdsParams {
  space_id: string;
  ids: string[];
  inventory_item_id?: never;
  location_id?: never;
  rental_id?: never;
  asset_tag?: never;
  status?: never;
  sort_field?: never;
  sort_direction?: never;
  limit?: never;
  cursor?: never;
}

export type FindInventoryUnitsParams = FindInventoryUnitsBySearchParams | FindInventoryUnitsByIdsParams;

export interface InventoryUnitFindParams extends Omit<FindInventoryUnitsBySearchParams, "ids"> {
  index: string;
}

export interface ReceiveInventoryUnitParams {
  space_id: string;
  id: string;
  inventory_item_id: string;
  location_id: string;
  asset_tag: string;
  manufacturer_serial: OptionalText;
  expected_level_id: string;
}

export interface AllocateInventoryUnitParams extends GetInventoryUnitParams {
  expected_updated_at: EpochMilliseconds;
  position: InventoryUnitPosition;
}

export interface UnassignInventoryUnitParams extends GetInventoryUnitParams {
  expected_updated_at: EpochMilliseconds;
}

export interface ChangeInventoryUnitSetAsideParams extends GetInventoryUnitParams {
  expected_updated_at: EpochMilliseconds;
  change_id: string;
  note: string;
}

export interface MoveInventoryUnitParams extends GetInventoryUnitParams {
  expected_updated_at: EpochMilliseconds;
  change_id: string;
  to_location_id: string;
}

export interface WriteOffInventoryUnitParams extends GetInventoryUnitParams {
  expected_updated_at: EpochMilliseconds;
  change_id: string;
  reason: string;
}

export interface UseInventoryUnitInVisitParams extends GetInventoryUnitParams {
  expected_updated_at: EpochMilliseconds;
  change_id: string;
  order_id: string;
  order_line_id: string;
}

export interface CorrectInventoryUnitSerialParams extends GetInventoryUnitParams {
  expected_updated_at: EpochMilliseconds;
  manufacturer_serial: OptionalText;
}
