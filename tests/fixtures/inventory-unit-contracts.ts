import type {
  createArky,
  FulfillmentUnitSlots,
  InventoryUnit,
  ChangeInventoryUnitSetAsideParams,
  FindInventoryUnitsParams,
  InventoryUnitPosition,
  InventoryUnitStatus,
  MoveInventoryUnitParams,
  OptionalText,
  ReceiveInventoryUnitParams,
  GetFulfillmentUnitSlotsParams,
  SelectedUnit,
  WriteOffInventoryUnitParams,
} from "arky-sdk";
import type { InventoryUnit as PublicUnit } from "arky-sdk/types";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type RequiredField<T, K extends keyof T> = {} extends Pick<T, K> ? false : true;
type Api = ReturnType<typeof createArky>["commerce"]["inventoryUnit"];
type FulfillmentApi = ReturnType<typeof createArky>["commerce"]["fulfillment"];

export type UnitContract = [
  Assert<Equal<Awaited<ReturnType<FulfillmentApi["getUnitSlots"]>>, FulfillmentUnitSlots>>,
  Assert<Equal<Parameters<FulfillmentApi["getUnitSlots"]>[0], GetFulfillmentUnitSlotsParams>>,
  Assert<Equal<FulfillmentUnitSlots["slots"][number]["inventory_unit"], InventoryUnit | null>>,
  Assert<Equal<InventoryUnit, PublicUnit>>,
  Assert<Equal<keyof InventoryUnit, "id" | "space_id" | "inventory_item_id" | "asset_tag" | "manufacturer_serial" | "status" | "created_at" | "updated_at">>,
  Assert<Equal<keyof Api, "find" | "findByIds" | "receive" | "get" | "allocate" | "unassign" | "move" | "writeOff" | "useInVisit" | "correctSerial" | "setAside" | "makeAvailable">>,
  Assert<Missing<Api, "query">>,
  Assert<Equal<Awaited<ReturnType<Api["allocate"]>>, InventoryUnit>>,
  Assert<Equal<InventoryUnitStatus["type"], "available" | "set_aside" | "allocated" | "issued" | "rented" | "order_returning" | "rental_returning" | "inspection" | "written_off_at_location" | "written_off_on_rental" | "written_off_at_return">>,
  Assert<Equal<NonNullable<FindInventoryUnitsParams["status"]>, "available" | "set_aside" | "allocated" | "issued" | "rented" | "order_returning" | "rental_returning" | "inspection" | "written_off">>,
  Assert<Equal<keyof Extract<InventoryUnitStatus, { type: "inspection" }>, "type" | "location_id" | "return_id" | "received_at">>,
  Assert<Equal<keyof Extract<InventoryUnitStatus, { type: "written_off_at_location" }>, "type" | "location_id" | "reason" | "written_off_at">>,
  Assert<Equal<keyof Extract<InventoryUnitStatus, { type: "written_off_on_rental" }>, "type" | "rental_id" | "position" | "reason" | "written_off_at">>,
  Assert<Equal<keyof Extract<InventoryUnitStatus, { type: "written_off_at_return" }>, "type" | "return_id" | "location_id" | "reason" | "written_off_at">>,
  Assert<Missing<Extract<InventoryUnitStatus, { type: "written_off_on_rental" }>, "source">>,
  Assert<Equal<keyof Extract<InventoryUnitStatus, { type: "set_aside" }>, "type" | "location_id">>,
  Assert<Equal<Extract<InventoryUnitStatus, { type: "issued" }>, { type: "issued"; position: InventoryUnitPosition }>>,
  Assert<Equal<Extract<InventoryUnitStatus, { type: "rented" }>, { type: "rented"; rental_id: string; position: InventoryUnitPosition }>>,
  Assert<Equal<Extract<InventoryUnitStatus, { type: "order_returning" }>, { type: "order_returning"; position: InventoryUnitPosition; return_id: string }>>,
  Assert<Equal<Extract<InventoryUnitStatus, { type: "rental_returning" }>, { type: "rental_returning"; rental_id: string; position: InventoryUnitPosition; return_id: string }>>,
  Assert<Equal<Extract<InventoryUnitStatus, { type: "allocated" }>, { type: "allocated"; location_id: string; position: InventoryUnitPosition }>>,
  Assert<Equal<InventoryUnitPosition, { fulfillment_id: string; fulfillment_line_id: string; unit_index: number }>>,
  Assert<Equal<Parameters<Api["setAside"]>[0], ChangeInventoryUnitSetAsideParams>>,
  Assert<Equal<Parameters<Api["makeAvailable"]>[0], ChangeInventoryUnitSetAsideParams>>,
  Assert<Equal<keyof ChangeInventoryUnitSetAsideParams, "space_id" | "id" | "expected_updated_at" | "change_id" | "note">>,
  Assert<Equal<Parameters<Api["move"]>[0], MoveInventoryUnitParams>>,
  Assert<RequiredField<MoveInventoryUnitParams, "change_id">>,
  Assert<Equal<Parameters<Api["writeOff"]>[0], WriteOffInventoryUnitParams>>,
  Assert<Missing<WriteOffInventoryUnitParams, "request_id">>,
  Assert<RequiredField<WriteOffInventoryUnitParams, "change_id">>,
  Assert<Equal<keyof WriteOffInventoryUnitParams, "space_id" | "id" | "expected_updated_at" | "change_id" | "reason">>,
  Assert<RequiredField<ReceiveInventoryUnitParams, "id">>,
  Assert<Missing<ReceiveInventoryUnitParams, "expected_level_updated_at">>,
  Assert<RequiredField<ReceiveInventoryUnitParams, "expected_level_id">>,
  Assert<Equal<keyof ReceiveInventoryUnitParams, "space_id" | "id" | "inventory_item_id" | "location_id" | "asset_tag" | "manufacturer_serial" | "expected_level_id">>,
  Assert<RequiredField<ReceiveInventoryUnitParams, "manufacturer_serial">>,
  Assert<Equal<ReceiveInventoryUnitParams["manufacturer_serial"], OptionalText>>,
  Assert<Equal<SelectedUnit, { unit_index: number; inventory_unit_id: string }>>,
];
