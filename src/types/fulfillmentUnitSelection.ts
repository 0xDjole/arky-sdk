import type { EpochMilliseconds } from "./time";
import type { UnitSpan } from "./common";
import type { InventoryUnit } from "./inventory";

export interface FulfillmentUnitSelection {
  fulfillment_line_id: string;
  unit_spans: UnitSpan[];
}

export interface GetFulfillmentUnitSlotsParams {
  space_id: string;
  fulfillment_id: string;
  expected_updated_at: EpochMilliseconds;
  lines: FulfillmentUnitSelection[];
}

export interface FulfillmentUnitSlotDetail {
  fulfillment_line_id: string;
  unit_index: number;
  inventory_item_id: string;
  inventory_item_key: string;
  inventory_unit: InventoryUnit | null;
}

export interface FulfillmentUnitSlots {
  fulfillment_id: string;
  location_id: string;
  updated_at: EpochMilliseconds;
  slots: FulfillmentUnitSlotDetail[];
}
