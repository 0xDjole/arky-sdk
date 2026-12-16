import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";
import { recordFetch } from "./helpers/arky-fixtures.mjs";

const TENANT_ID = "b3f7a9c2-5e14-4d68-8a0b-2c6e9d1f4a57";
const OTHER_TENANT_ID = "46e0c2d8-9b73-4f15-a2c6-8d1b5e9f3a07";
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
  const query = { inventory_item_id: "item", tenant_location_id: "location", rental_id: "rental", asset_tag: "Camera/A42", status: "available", limit: 20, sort_field: "updated_at", sort_direction: "desc" };
  assert.deepEqual(await api.find({ space_id: TENANT_ID, index: "inventory_units", ...query }), { items: [], cursor: "next" });
  assert.equal(calls.length, 1);
  await api.find({ space_id: TENANT_ID, index: "inventory_units", ...query, cursor: "next" });
  assert.equal(calls[0].method, "POST");
  assert.equal(calls[0].path, `/v1/tenants/${TENANT_ID}/inventory-units/query`);
  assert.deepEqual(calls[0].body, { index: "inventory_units", ...query });
  assert.equal(calls[1].body.cursor, "next");
  assert.equal("delete" in api, false);
  assert.equal("update" in api, false);
});

test("a unit is received under an app-picked id with the level it was counted on, then allocated and unassigned by version", async (context) => {
  const calls = recordFetch(context, () => ({ id: unitId, status: { type: "available", tenant_location_id: "location" } }));
  const api = units();
  const receipt = { space_id: TENANT_ID, id: unitId, inventory_item_id: "item", tenant_location_id: "location", asset_tag: "Camera/A42", manufacturer_serial: null, expected_level_id: "level" };
  await api.receive(receipt);
  await api.get({ space_id: TENANT_ID, id: unitId });
  await api.allocate({ space_id: TENANT_ID, id: unitId, fulfillment_job_id: "work", fulfillment_job_line_id: "line", fulfillment_unit_index: 3, expected_updated_at: 1_700_000_000_001 });
  await api.unassign({ space_id: TENANT_ID, id: unitId, expected_updated_at: 1_700_000_000_002 });
  const { space_id: _tenant, ...receiptBody } = receipt;
  assert.deepEqual(calls.map(({ path, method, body }) => [path, method, body]), [
    [`/v1/tenants/${TENANT_ID}/inventory-units`, "POST", receiptBody],
    [`/v1/tenants/${TENANT_ID}/inventory-units/${unitId}`, "GET", null],
    [`/v1/tenants/${TENANT_ID}/inventory-units/${unitId}/allocate`, "POST", { fulfillment_job_id: "work", fulfillment_job_line_id: "line", fulfillment_unit_index: 3, expected_updated_at: 1_700_000_000_001 }],
    [`/v1/tenants/${TENANT_ID}/inventory-units/${unitId}/unassign`, "POST", { expected_updated_at: 1_700_000_000_002 }],
  ]);
  assert.deepEqual(calls[0].body, { id: unitId, inventory_item_id: "item", tenant_location_id: "location", asset_tag: "Camera/A42", manufacturer_serial: null, expected_level_id: "level" });
  await assert.rejects(async () => api.receive({ ...receipt, id: "Camera/A42" }), {
    name: "TypeError",
    message: "The inventory unit id must be a canonical UUID v4 picked by the app",
  });
  assert.equal(calls.length, 4);
});

test("a_write_off_records_the_callers_action_id: a move and a write-off each carry the app-picked action id and the loaded version", async (context) => {
  const calls = recordFetch(context, () => ({ id: "unit/id" }));
  const api = units();
  const scope = { space_id: OTHER_TENANT_ID, id: "unit/id", expected_updated_at: 1_700_000_000_000 };
  const move = { ...scope, action_id: actionId, to_tenant_location_id: "destination" };
  const writeOff = { ...scope, action_id: actionId, reason: "Damaged beyond repair" };
  const before = structuredClone({ move, writeOff });
  await api.move(move);
  await api.writeOff(writeOff);
  assert.deepEqual({ move, writeOff }, before);
  assert.deepEqual(calls.map(({ path, method, body }) => [path, method, body]), [
    [`/v1/tenants/${OTHER_TENANT_ID}/inventory-units/unit%2Fid/move`, "POST", { expected_updated_at: scope.expected_updated_at, action_id: actionId, to_tenant_location_id: "destination" }],
    [`/v1/tenants/${OTHER_TENANT_ID}/inventory-units/unit%2Fid/write-off`, "POST", { expected_updated_at: scope.expected_updated_at, action_id: actionId, reason: "Damaged beyond repair" }],
  ]);
  for (const action_id of [undefined, "move-unit", actionId.toUpperCase()]) {
    await assert.rejects(async () => api.move({ ...move, action_id }), TypeError);
    await assert.rejects(async () => api.writeOff({ ...writeOff, action_id }), TypeError);
  }
  assert.equal(calls.length, 2);
});

test("a physical unit is set aside and made available by exact action identity and unit version", async (context) => {
  const calls = recordFetch(context, () => ({ id: unitId, status: { type: "set_aside", tenant_location_id: "warehouse" } }));
  const api = units();
  const input = { space_id: TENANT_ID, id: unitId, action_id: actionId, expected_updated_at: 1_700_000_000_000, note: "Awaiting service" };
  const before = structuredClone(input);
  await api.setAside(input);
  await api.makeAvailable({ ...input, expected_updated_at: input.expected_updated_at + 1 });
  assert.deepEqual(input, before);
  assert.deepEqual(calls.map(({ path, method, body }) => [path, method, body]), [
    [`/v1/tenants/${TENANT_ID}/inventory-units/${unitId}/set-aside`, "POST", { action_id: actionId, expected_updated_at: input.expected_updated_at, note: input.note }],
    [`/v1/tenants/${TENANT_ID}/inventory-units/${unitId}/make-available`, "POST", { action_id: actionId, expected_updated_at: input.expected_updated_at + 1, note: input.note }],
  ]);
  for (const action_id of [undefined, "set-aside", actionId.toUpperCase()]) {
    await assert.rejects(async () => api.setAside({ ...input, action_id }), TypeError);
    await assert.rejects(async () => api.makeAvailable({ ...input, action_id }), TypeError);
  }
  assert.equal(calls.length, 2);
  assert.equal("execution" in api, false);
});

test("a written-off unit names where it was lost with its ids flat, and staff find all three losses with status written_off", async (context) => {
  const actor = { type: "session", identity_id: "ca60db1c-68d1-42d5-8b55-8a1e04f2cb2f", session_id: "5e2b8d47-1c93-4a06-8f2d-7b4e0a9c3d61" };
  const lost = { actor, reason: "Not found at count", written_off_at: 1_700_000_000_000 };
  const statuses = [
    { type: "written_off_at_warehouse", tenant_location_id: "location", ...lost },
    { type: "written_off_on_rental", rental_id: "rental", fulfillment_id: "fulfillment", ...lost },
    { type: "written_off_at_return", return_id: "return", tenant_location_id: "location", ...lost },
  ];
  const calls = recordFetch(context, () => ({ items: statuses.map((status, index) => ({ id: `unit-${index}`, status })), cursor: null }));
  const page = await arkyClient().commerce.inventoryUnit.find({ space_id: TENANT_ID, index: "inventory_units", status: "written_off" });
  assert.deepEqual(page.items.map(({ status }) => status), statuses);
  for (const { status } of page.items) assert.equal("source" in status, false);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [["POST", `/v1/tenants/${TENANT_ID}/inventory-units/query`, { index: "inventory_units", status: "written_off" }]]);
});

test("a mistyped manufacturer serial is corrected or cleared on the loaded unit version", async (context) => {
  const calls = recordFetch(context, () => ({ id: unitId, manufacturer_serial: "SN-42" }));
  const api = units();
  await api.correctSerial({ space_id: TENANT_ID, id: unitId, expected_updated_at: 8, manufacturer_serial: "SN-42" });
  await api.correctSerial({ space_id: TENANT_ID, id: unitId, expected_updated_at: 9, manufacturer_serial: null });
  assert.deepEqual(calls.map(({ path, method, body }) => [path, method, body]), [
    [`/v1/tenants/${TENANT_ID}/inventory-units/${unitId}/correct-serial`, "POST", { manufacturer_serial: "SN-42", expected_updated_at: 8 }],
    [`/v1/tenants/${TENANT_ID}/inventory-units/${unitId}/correct-serial`, "POST", { manufacturer_serial: null, expected_updated_at: 9 }],
  ]);
});
