import type { createAdmin } from "arky-sdk/admin";
import type {
  FulfillmentUnitSlots,
  InventoryUnit,
  ChangeInventoryUnitSetAsideParams,
  FindInventoryUnitsParams,
  InventoryUnitStatus,
  MoveInventoryUnitParams,
  ReceiveInventoryUnitParams,
  GetFulfillmentUnitSlotsParams,
  SelectedUnit,
  WriteOffInventoryUnitParams,
} from "arky-sdk";
import type { InventoryUnit as PublicUnit, PaginatedResponse } from "arky-sdk/types";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type RequiredField<T, K extends keyof T> = {} extends Pick<T, K> ? false : true;
type Api = ReturnType<typeof createAdmin>["commerce"]["inventoryUnit"];
type WorkApi = ReturnType<typeof createAdmin>["commerce"]["fulfillmentJob"];

export type UnitContract = [
  Assert<Equal<Awaited<ReturnType<WorkApi["getUnitSlots"]>>, FulfillmentUnitSlots>>,
  Assert<Equal<Parameters<WorkApi["getUnitSlots"]>[0], GetFulfillmentUnitSlotsParams>>,
  Assert<Equal<FulfillmentUnitSlots["slots"][number]["inventory_unit"], InventoryUnit | null>>,
  Assert<Equal<InventoryUnit, PublicUnit>>,
  Assert<Equal<keyof InventoryUnit, "id" | "tenant_id" | "inventory_item_id" | "asset_tag" | "manufacturer_serial" | "status" | "created_at" | "updated_at">>,
  Assert<Equal<keyof Api, "receive" | "get" | "find" | "allocate" | "unassign" | "move" | "writeOff" | "correctSerial" | "setAside" | "makeAvailable">>,
  Assert<Equal<Awaited<ReturnType<Api["find"]>>, PaginatedResponse<InventoryUnit>>>,
  Assert<Equal<Awaited<ReturnType<Api["allocate"]>>, InventoryUnit>>,
  Assert<Equal<InventoryUnitStatus["type"], "available" | "set_aside" | "allocated" | "issued" | "rented" | "returning" | "inspection" | "written_off_at_warehouse" | "written_off_on_rental" | "written_off_at_return">>,
  Assert<Equal<NonNullable<FindInventoryUnitsParams["status"]>, "available" | "set_aside" | "allocated" | "issued" | "rented" | "returning" | "inspection" | "written_off">>,
  Assert<Equal<keyof Extract<InventoryUnitStatus, { type: "inspection" }>, "type" | "tenant_location_id" | "return_id" | "received_at">>,
  Assert<Equal<keyof Extract<InventoryUnitStatus, { type: "written_off_at_warehouse" }>, "type" | "tenant_location_id" | "actor" | "reason" | "written_off_at">>,
  Assert<Equal<keyof Extract<InventoryUnitStatus, { type: "written_off_on_rental" }>, "type" | "rental_id" | "fulfillment_id" | "actor" | "reason" | "written_off_at">>,
  Assert<Equal<keyof Extract<InventoryUnitStatus, { type: "written_off_at_return" }>, "type" | "return_id" | "tenant_location_id" | "actor" | "reason" | "written_off_at">>,
  Assert<Missing<Extract<InventoryUnitStatus, { type: "written_off_on_rental" }>, "source">>,
  Assert<Equal<keyof Extract<InventoryUnitStatus, { type: "set_aside" }>, "type" | "tenant_location_id">>,
  Assert<Equal<Extract<InventoryUnitStatus, { type: "issued" }>, { type: "issued"; fulfillment_id: string }>>,
  Assert<Equal<Extract<InventoryUnitStatus, { type: "rented" }>, { type: "rented"; rental_id: string; fulfillment_id: string }>>,
  Assert<Equal<Extract<InventoryUnitStatus, { type: "returning" }>, { type: "returning"; rental_id: string; fulfillment_id: string; return_id: string }>>,
  Assert<Equal<Parameters<Api["setAside"]>[0], ChangeInventoryUnitSetAsideParams>>,
  Assert<Equal<Parameters<Api["makeAvailable"]>[0], ChangeInventoryUnitSetAsideParams>>,
  Assert<Equal<keyof ChangeInventoryUnitSetAsideParams, "tenant_id" | "id" | "expected_updated_at" | "action_id" | "note">>,
  Assert<Equal<Parameters<Api["move"]>[0], MoveInventoryUnitParams>>,
  Assert<RequiredField<MoveInventoryUnitParams, "action_id">>,
  Assert<Equal<Parameters<Api["writeOff"]>[0], WriteOffInventoryUnitParams>>,
  Assert<Missing<WriteOffInventoryUnitParams, "request_id">>,
  Assert<RequiredField<WriteOffInventoryUnitParams, "action_id">>,
  Assert<Equal<keyof WriteOffInventoryUnitParams, "tenant_id" | "id" | "expected_updated_at" | "action_id" | "reason">>,
  Assert<RequiredField<ReceiveInventoryUnitParams, "id">>,
  Assert<Missing<ReceiveInventoryUnitParams, "expected_level_updated_at">>,
  Assert<RequiredField<ReceiveInventoryUnitParams, "expected_level_id">>,
  Assert<Equal<keyof ReceiveInventoryUnitParams, "tenant_id" | "id" | "inventory_item_id" | "tenant_location_id" | "asset_tag" | "manufacturer_serial" | "expected_level_id">>,
  Assert<RequiredField<ReceiveInventoryUnitParams, "manufacturer_serial">>,
  Assert<Equal<ReceiveInventoryUnitParams["manufacturer_serial"], string | null>>,
  Assert<Equal<keyof SelectedUnit, "fulfillment_unit_index" | "inventory_unit_id">>,
];
