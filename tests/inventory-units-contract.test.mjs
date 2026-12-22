import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";
import { recordFetch } from "./helpers/arky-fixtures.mjs";

const SPACE_ID = "b3f7a9c2-5e14-4d68-8a0b-2c6e9d1f4a57";
const OTHER_SPACE_ID = "46e0c2d8-9b73-4f15-a2c6-8d1b5e9f3a07";
const unitId = "5c9e2a71-8d34-4b06-9f1a-3e7c0b5d2a84";
const actionId = "7c4e1a93-2d58-4b06-9f3e-5a8c0d2b6e19";

function arkyClient() {
  return createArky({ apiUrl: "https://api.example.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
}

function units() {
  return arkyClient().commerce.inventoryUnit;
}

test("individual stock query keeps the exact tag case, combined filters and the continuation", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: "next" }));
  const client = arkyClient();
  const api = client.commerce.inventoryUnit;
  const query = { inventory_item_id: "item", location_id: "location", rental_id: "rental", asset_tag: "Camera/A42", status: "available", limit: 20, sort_field: "updated_at", sort_direction: "desc" };
  assert.deepEqual(await api.find({ space_id: SPACE_ID, index: "inventory_units", ...query }), { items: [], cursor: "next" });
  assert.equal(calls.length, 1);
  await api.find({ space_id: SPACE_ID, index: "inventory_units", ...query, cursor: "next" });
  assert.equal(calls[0].method, "POST");
  assert.equal(calls[0].path, `/v1/spaces/${SPACE_ID}/inventory-units/query`);
  assert.deepEqual(calls[0].body, { index: "inventory_units", ...query });
  assert.equal(calls[1].body.cursor, "next");
  assert.equal("delete" in api, false);
  assert.equal("update" in api, false);
});

test("a unit is received under an app-picked id with the level it was counted on, then allocated to one position and unassigned by version", async (context) => {
  const calls = recordFetch(context, () => ({ id: unitId, status: { type: "available", location_id: "location" } }));
  const api = units();
  const receipt = { space_id: SPACE_ID, id: unitId, inventory_item_id: "item", location_id: "location", asset_tag: "Camera/A42", manufacturer_serial: { type: "none" }, expected_level_id: "level" };
  const position = { fulfillment_id: "work", fulfillment_line_id: "line", unit_index: 3 };
  await api.receive(receipt);
  await api.get({ space_id: SPACE_ID, id: unitId });
  await api.allocate({ space_id: SPACE_ID, id: unitId, position, expected_updated_at: 1_700_000_000_001 });
  await api.unassign({ space_id: SPACE_ID, id: unitId, expected_updated_at: 1_700_000_000_002 });
  const { space_id: _space, ...receiptBody } = receipt;
  assert.deepEqual(calls.map(({ path, method, body }) => [path, method, body]), [
    [`/v1/spaces/${SPACE_ID}/inventory-units`, "POST", receiptBody],
    [`/v1/spaces/${SPACE_ID}/inventory-units/${unitId}`, "GET", null],
    [`/v1/spaces/${SPACE_ID}/inventory-units/${unitId}/allocate`, "POST", { position, expected_updated_at: 1_700_000_000_001 }],
    [`/v1/spaces/${SPACE_ID}/inventory-units/${unitId}/unassign`, "POST", { expected_updated_at: 1_700_000_000_002 }],
  ]);
  assert.deepEqual(calls[0].body, { id: unitId, inventory_item_id: "item", location_id: "location", asset_tag: "Camera/A42", manufacturer_serial: { type: "none" }, expected_level_id: "level" });
  await assert.rejects(async () => api.receive({ ...receipt, id: "Camera/A42" }), {
    name: "TypeError",
    message: "The inventory unit id must be a canonical UUID v4 picked by the app",
  });
  assert.equal(calls.length, 4);
});

test("a_write_off_records_the_callers_action_id: a move and a write-off each carry the app-picked action id and the loaded version", async (context) => {
  const calls = recordFetch(context, () => ({ id: "unit/id" }));
  const api = units();
  const scope = { space_id: OTHER_SPACE_ID, id: "unit/id", expected_updated_at: 1_700_000_000_000 };
  const move = { ...scope, action_id: actionId, to_location_id: "destination" };
  const writeOff = { ...scope, action_id: actionId, reason: "Damaged beyond repair" };
  const before = structuredClone({ move, writeOff });
  await api.move(move);
  await api.writeOff(writeOff);
  assert.deepEqual({ move, writeOff }, before);
  assert.deepEqual(calls.map(({ path, method, body }) => [path, method, body]), [
    [`/v1/spaces/${OTHER_SPACE_ID}/inventory-units/unit%2Fid/move`, "POST", { expected_updated_at: scope.expected_updated_at, action_id: actionId, to_location_id: "destination" }],
    [`/v1/spaces/${OTHER_SPACE_ID}/inventory-units/unit%2Fid/write-off`, "POST", { expected_updated_at: scope.expected_updated_at, action_id: actionId, reason: "Damaged beyond repair" }],
  ]);
  for (const action_id of [undefined, "move-unit", actionId.toUpperCase()]) {
    await assert.rejects(async () => api.move({ ...move, action_id }), TypeError);
    await assert.rejects(async () => api.writeOff({ ...writeOff, action_id }), TypeError);
  }
  assert.equal(calls.length, 2);
});

test("a physical unit is set aside and made available by exact action identity and unit version", async (context) => {
  const calls = recordFetch(context, () => ({ id: unitId, status: { type: "set_aside", location_id: "warehouse" } }));
  const api = units();
  const input = { space_id: SPACE_ID, id: unitId, action_id: actionId, expected_updated_at: 1_700_000_000_000, note: "Awaiting service" };
  const before = structuredClone(input);
  await api.setAside(input);
  await api.makeAvailable({ ...input, expected_updated_at: input.expected_updated_at + 1 });
  assert.deepEqual(input, before);
  assert.deepEqual(calls.map(({ path, method, body }) => [path, method, body]), [
    [`/v1/spaces/${SPACE_ID}/inventory-units/${unitId}/set-aside`, "POST", { action_id: actionId, expected_updated_at: input.expected_updated_at, note: input.note }],
    [`/v1/spaces/${SPACE_ID}/inventory-units/${unitId}/make-available`, "POST", { action_id: actionId, expected_updated_at: input.expected_updated_at + 1, note: input.note }],
  ]);
  for (const action_id of [undefined, "set-aside", actionId.toUpperCase()]) {
    await assert.rejects(async () => api.setAside({ ...input, action_id }), TypeError);
    await assert.rejects(async () => api.makeAvailable({ ...input, action_id }), TypeError);
  }
  assert.equal(calls.length, 2);
  assert.equal("execution" in api, false);
});

test("a written-off unit names where it was lost, and staff find all three losses with status written_off", async (context) => {
  const lost = { reason: "Not found at count", written_off_at: 1_700_000_000_000 };
  const statuses = [
    { type: "written_off_at_warehouse", location_id: "location", ...lost },
    { type: "written_off_on_rental", rental_id: "rental", position: { fulfillment_id: "fulfillment", fulfillment_line_id: "line", unit_index: 0 }, ...lost },
    { type: "written_off_at_return", return_id: "return", location_id: "location", ...lost },
  ];
  const calls = recordFetch(context, () => ({ items: statuses.map((status, index) => ({ id: `unit-${index}`, status })), cursor: null }));
  const page = await arkyClient().commerce.inventoryUnit.find({ space_id: SPACE_ID, index: "inventory_units", status: "written_off" });
  assert.deepEqual(page.items.map(({ status }) => status), statuses);
  for (const { status } of page.items) for (const removed of ["source", "actor"]) assert.equal(removed in status, false, removed);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [["POST", `/v1/spaces/${SPACE_ID}/inventory-units/query`, { index: "inventory_units", status: "written_off" }]]);
});

test("a mistyped manufacturer serial is corrected or cleared on the loaded unit version", async (context) => {
  const calls = recordFetch(context, (call) => ({ id: unitId, manufacturer_serial: call.body.manufacturer_serial }));
  const api = units();
  const corrected = await api.correctSerial({ space_id: SPACE_ID, id: unitId, expected_updated_at: 8, manufacturer_serial: { type: "text", text: "SN-42" } });
  const cleared = await api.correctSerial({ space_id: SPACE_ID, id: unitId, expected_updated_at: 9, manufacturer_serial: { type: "none" } });
  assert.deepEqual([corrected.manufacturer_serial, cleared.manufacturer_serial], [{ type: "text", text: "SN-42" }, { type: "none" }]);
  assert.deepEqual(calls.map(({ path, method, body }) => [path, method, body]), [
    [`/v1/spaces/${SPACE_ID}/inventory-units/${unitId}/correct-serial`, "POST", { manufacturer_serial: { type: "text", text: "SN-42" }, expected_updated_at: 8 }],
    [`/v1/spaces/${SPACE_ID}/inventory-units/${unitId}/correct-serial`, "POST", { manufacturer_serial: { type: "none" }, expected_updated_at: 9 }],
  ]);
});
