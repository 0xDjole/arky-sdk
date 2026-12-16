import type { EpochMilliseconds } from "./time";
import type { SortDirection } from "./common";

export type InventoryTracking =
  | { type: "tracked" }
  | { type: "individual" }
  | { type: "untracked" };

export type Dimensions =
  | { type: "none" }
  | { type: "millimeters"; length_mm: number; width_mm: number; height_mm: number };

export interface InventoryPhysical {
  weight_grams: number | null;
  dimensions: Dimensions;
}

export interface InventoryCustoms {
  origin_country: string | null;
  hs_code: string | null;
  material: string | null;
}

export type InventoryItemStatus =
  | { type: "active" }
  | { type: "archived" };

export interface InventoryItem {
  id: string;
  space_id: string;
  key: string;
  sku: string | null;
  barcode: string | null;
  tracking: InventoryTracking;
  physical: InventoryPhysical;
  customs: InventoryCustoms;
  status: InventoryItemStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface InventoryLevel {
  id: string;
  space_id: string;
  inventory_item_id: string;
  tenant_location_id: string;
  on_hand: number;
  reserved: number;
  unavailable: number;
  in_inspection: number;
  available: number;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface InventoryStockLevel extends InventoryLevel {
  item: { key: string; sku: string | null; tracking: InventoryTracking };
}

export type InventoryMovementTracking =
  | { type: "tracked" }
  | { type: "individual"; inventory_unit_id: string };

export type InventoryQuantity = { type: "on_hand" } | { type: "unavailable" };

export type InventoryMovementReason =
  | { type: "receiving"; reference: string | null }
  | { type: "written_off"; reason: string }
  | { type: "adjustment"; quantity: InventoryQuantity; note: string }
  | { type: "damage"; quantity: InventoryQuantity; reference: string | null }
  | { type: "dispatched" }
  | { type: "return_restock"; return_id: string }
  | { type: "set_aside"; note: string }
  | { type: "made_available"; note: string }
  | { type: "moved_out"; to_tenant_location_id: string }
  | { type: "moved_in"; from_tenant_location_id: string };

export interface InventoryMovement {
  id: string;
  space_id: string;
  inventory_item_id: string;
  tracking: InventoryMovementTracking;
  tenant_location_id: string;
  delta: number;
  after: number;
  reason: InventoryMovementReason;
  action_id: string;
  created_at: EpochMilliseconds;
}

export type ManualInventoryMovementReason =
  | { type: "receiving"; reference: string | null }
  | { type: "adjustment"; note: string; expected_count: number }
  | { type: "damage"; reference: string | null };

export interface InventoryUnitAllocation {
  fulfillment_job_id: string;
  fulfillment_job_line_id: string;
  fulfillment_unit_index: number;
}

export type InventoryUnitStatus =
  | { type: "available"; tenant_location_id: string }
  | { type: "set_aside"; tenant_location_id: string }
  | { type: "allocated"; tenant_location_id: string; allocation: InventoryUnitAllocation }
  | { type: "issued"; fulfillment_id: string }
  | { type: "rented"; rental_id: string; fulfillment_id: string }
  | { type: "returning"; rental_id: string; fulfillment_id: string; return_id: string }
  | { type: "inspection"; tenant_location_id: string; return_id: string; received_at: EpochMilliseconds }
  | {
      type: "written_off_at_warehouse";
      tenant_location_id: string;
      reason: string;
      written_off_at: EpochMilliseconds;
    }
  | {
      type: "written_off_on_rental";
      rental_id: string;
      fulfillment_id: string;
      reason: string;
      written_off_at: EpochMilliseconds;
    }
  | {
      type: "written_off_at_return";
      return_id: string;
      tenant_location_id: string;
      reason: string;
      written_off_at: EpochMilliseconds;
    };

export interface InventoryUnit {
  id: string;
  space_id: string;
  inventory_item_id: string;
  asset_tag: string;
  manufacturer_serial: string | null;
  status: InventoryUnitStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface CreateInventoryItemParams {
  space_id: string;
  id: string;
  key: string;
  sku: string | null;
  barcode: string | null;
  tracking: InventoryTracking;
  physical: InventoryPhysical;
  customs: InventoryCustoms;
  status: InventoryItemStatus;
}

export interface UpdateInventoryItemParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key: string;
  sku: string | null;
  barcode: string | null;
  tracking: InventoryTracking;
  physical: InventoryPhysical;
  customs: InventoryCustoms;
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
  tenant_location_id: string;
}

export interface GetInventoryLevelParams {
  space_id: string;
  id: string;
}

export interface RemoveInventoryLevelParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface FindInventoryLevelsParams {
  space_id: string;
  inventory_item_ids?: string[];
  tenant_location_id?: string;
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface InventoryLevelFindParams extends FindInventoryLevelsParams {
  index: string;
  query?: string;
}

export interface ChangeSetAsideParams {
  space_id: string;
  id: string;
  action_id: string;
  quantity: number;
  note: string;
}

export interface MoveInventoryParams {
  space_id: string;
  id: string;
  action_id: string;
  to_tenant_location_id: string;
  quantity: number;
}

export type IncomingStock =
  | { type: "counted"; from_tenant_location_id: string; quantity: number }
  | { type: "unit"; asset_tag: string };

export interface ReceiveStockMoveParams {
  space_id: string;
  id: string;
  action_id: string;
  type: IncomingStock;
}

export interface RecordInventoryMovementParams {
  space_id: string;
  inventory_item_id: string;
  tenant_location_id: string;
  action_id: string;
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
  tenant_location_id?: string;
  inventory_unit_id?: string;
  action_id?: string;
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
  tenant_location_id?: string;
  rental_id?: string;
  asset_tag?: string;
  status?: "available" | "set_aside" | "allocated" | "issued" | "rented" | "returning" | "inspection" | "written_off";
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface FindInventoryUnitsByIdsParams {
  space_id: string;
  ids: string[];
  inventory_item_id?: never;
  tenant_location_id?: never;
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
  tenant_location_id: string;
  asset_tag: string;
  manufacturer_serial: string | null;
  expected_level_id: string;
}

export interface AllocateInventoryUnitParams extends GetInventoryUnitParams {
  expected_updated_at: EpochMilliseconds;
  fulfillment_job_id: string;
  fulfillment_job_line_id: string;
  fulfillment_unit_index: number;
}

export interface UnassignInventoryUnitParams extends GetInventoryUnitParams {
  expected_updated_at: EpochMilliseconds;
}

export interface ChangeInventoryUnitSetAsideParams extends GetInventoryUnitParams {
  expected_updated_at: EpochMilliseconds;
  action_id: string;
  note: string;
}

export interface MoveInventoryUnitParams extends GetInventoryUnitParams {
  expected_updated_at: EpochMilliseconds;
  action_id: string;
  to_tenant_location_id: string;
}

export interface WriteOffInventoryUnitParams extends GetInventoryUnitParams {
  expected_updated_at: EpochMilliseconds;
  action_id: string;
  reason: string;
}

export interface CorrectInventoryUnitSerialParams extends GetInventoryUnitParams {
  expected_updated_at: EpochMilliseconds;
  manufacturer_serial: string | null;
}
