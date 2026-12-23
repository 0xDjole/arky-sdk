import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";
import { errorResponse, recordFetch } from "./helpers/arky-fixtures.mjs";

const SPACE_ID = "c9e3a5f1-7b26-4d80-9a4e-1f6b8d2c0e75";
const OTHER_SPACE_ID = "5a1f8d3c-e642-4b97-8c05-9e2b7a4d1f63";
const actionId = (index) => `3f8a2c61-${String(1000 + index)}-4e7b-9d05-2c6e8a1f4b39`;
const levelId = "8b2e6d14-3c97-4a05-b1f8-7e4c2a9d6f30";

function arkyClient() {
  return createArky({ apiUrl: "https://api.example.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
}

function commerce() {
  return arkyClient().commerce;
}

test("inventory levels keep combined parent filters, ordering and empty-page continuations", async (context) => {
  const responses = [
    { items: [], cursor: "next-projected-page" },
    { items: [{ id: "level", space_id: SPACE_ID, inventory_item_id: "component", location_id: "warehouse", created_at: 1, updated_at: 2, on_hand: 10, reserved: 12, unavailable: 2, in_inspection: 0, available: -4 }], cursor: null },
  ];
  const calls = recordFetch(context, () => responses.shift());
  const client = arkyClient();
  const query = { inventory_item_ids: ["component", "spare"], location_id: "warehouse", sort_field: "updated_at", sort_direction: "desc", limit: 25 };
  const first = await client.commerce.inventoryLevel.find({ space_id: SPACE_ID, index: "inventory_levels", ...query });
  assert.deepEqual(first, { items: [], cursor: "next-projected-page" });
  assert.equal(calls.length, 1);
  const second = await client.commerce.inventoryLevel.find({ space_id: SPACE_ID, index: "inventory_levels", ...query, cursor: first.cursor });
  assert.deepEqual(second.items[0].available, -4);
  for (const call of calls) {
    assert.equal(call.method, "POST");
    assert.equal(call.path, `/v1/spaces/${SPACE_ID}/inventory-levels/query`);
    assert.equal(call.body.index, "inventory_levels");
    assert.deepEqual(call.body.inventory_item_ids, ["component", "spare"]);
    assert.equal("inventory_item_id" in call.body, false);
    assert.equal(call.body.location_id, "warehouse");
    assert.equal(call.body.sort_field, "updated_at");
    assert.equal(call.body.sort_direction, "desc");
    assert.equal(call.body.limit, 25);
  }
  assert.equal(calls[1].body.cursor, first.cursor);
});

test("an inventory index failure stays an error rather than zero stock", async (context) => {
  recordFetch(context, () => errorResponse(503, "GENERAL.UNAVAILABLE", "Search unavailable"));
  await assert.rejects(
    arkyClient().commerce.inventoryLevel.find({ space_id: SPACE_ID, index: "inventory_levels", inventory_item_ids: ["component"] }),
    (error) => error.statusCode === 503,
  );
});

test("inventory history queries keep combined filters, empty continuations and exact quantity changes", async (context) => {
  const record = { id: "movement", space_id: SPACE_ID, inventory_item_id: "item", tracking: { type: "individual", inventory_unit_id: "unit" }, location_id: "location", delta: -1, after: 7, reason: { type: "dispatched", fulfillment_id: "fulfillment" }, action_id: actionId(1), created_at: 3 };
  const responses = [{ items: [], cursor: "movement-next" }, { items: [record], cursor: null }];
  const calls = recordFetch(context, () => responses.shift());
  const client = arkyClient();
  const query = { inventory_item_id: "item", location_id: "location", inventory_unit_id: "unit", action_id: actionId(1), limit: 10, sort_field: "created_at", sort_direction: "desc" };
  assert.deepEqual(await client.commerce.inventoryMovement.find({ space_id: SPACE_ID, index: "inventory_movements", ...query }), { items: [], cursor: "movement-next" });
  assert.equal(calls.length, 1);
  assert.deepEqual(await client.commerce.inventoryMovement.find({ space_id: SPACE_ID, index: "inventory_movements", ...query, cursor: "movement-next" }), { items: [record], cursor: null });
  for (const call of calls) {
    assert.equal(call.method, "POST");
    assert.equal(call.path, `/v1/spaces/${SPACE_ID}/inventory-movements/query`);
    assert.equal(call.body.index, "inventory_movements");
  }
  assert.deepEqual(calls[0].body, { index: "inventory_movements", ...query });
  assert.equal(calls[1].body.cursor, "movement-next");
  assert.equal("inventoryReservation" in commerce(), false);
});

test("stock reads keep unavailable and negative available quantities with the item's identity", async (context) => {
  const record = { id: "level", space_id: OTHER_SPACE_ID, inventory_item_id: "item", location_id: "location", created_at: 1, updated_at: 2, on_hand: 2, reserved: 5, unavailable: 1, in_inspection: 0, available: -4, item: { key: "stock-item", sku: { type: "none" }, tracking: { type: "tracked" } } };
  const calls = recordFetch(context, () => ({ items: [record], cursor: null }));
  const query = { space_id: OTHER_SPACE_ID, inventory_item_ids: ["item"], location_id: "location", limit: 5, cursor: "" };
  assert.deepEqual(await commerce().inventoryLevel.findStock(query), { items: [record], cursor: null });
  assert.equal(calls[0].path, `/v1/spaces/${OTHER_SPACE_ID}/inventory-levels/stock`);
  assert.deepEqual(calls[0].query, { inventory_item_ids: JSON.stringify(["item"]), location_id: "location", limit: "5", cursor: "" });
});

test("stock commands carry the app-picked action id and the exact incoming stock", async (context) => {
  const record = { id: levelId, space_id: OTHER_SPACE_ID, inventory_item_id: "item", location_id: "origin", on_hand: 10, reserved: 2, unavailable: 3, in_inspection: 0, available: 5, created_at: 1, updated_at: 2 };
  const calls = recordFetch(context, () => record);
  const api = commerce().inventoryLevel;
  const cases = [
    ["setAside", "set-aside", { quantity: 3, note: "Awaiting inspection" }],
    ["makeAvailable", "make-available", { quantity: 2, note: "Inspection passed" }],
    ["move", "move", { to_location_id: "destination", quantity: 4 }],
    ["receiveMove", "incoming", { type: { type: "counted", from_location_id: "origin", quantity: 4 } }],
    ["receiveMove", "incoming", { type: { type: "unit", asset_tag: "UNIT-42" } }],
  ];
  for (const [index, [method, path, payload]] of cases.entries()) {
    const body = { action_id: actionId(index), ...payload };
    const request = { space_id: OTHER_SPACE_ID, id: levelId, ...body };
    const before = structuredClone(request);
    assert.deepEqual(await api[method](request), record);
    assert.deepEqual(request, before);
    assert.deepEqual(calls.at(-1), { ...calls.at(-1), href: `https://api.example.test/v1/spaces/${OTHER_SPACE_ID}/inventory-levels/${levelId}/${path}`, method: "POST", body });
    assert.equal("expected_updated_at" in calls.at(-1).body, false);
    await assert.rejects(async () => api[method]({ ...request, action_id: `command-${index}` }), {
      name: "TypeError",
      message: "The action id must be a canonical UUID v4 picked by the app",
    });
  }
  assert.equal(calls.length, cases.length);
});

test("levels are created under an app-picked id and removed with their version", async (context) => {
  const calls = recordFetch(context, (call) => call.method === "DELETE" ? { deleted: true } : { id: levelId });
  const api = commerce().inventoryLevel;
  await api.create({ space_id: SPACE_ID, id: levelId, inventory_item_id: "item", location_id: "warehouse" });
  await api.get({ space_id: SPACE_ID, id: levelId });
  await api.getAtLocation({ space_id: SPACE_ID, inventory_item_id: "item", location_id: "warehouse" });
  assert.deepEqual(await api.remove({ space_id: SPACE_ID, id: levelId, expected_updated_at: 9 }), { deleted: true });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `/v1/spaces/${SPACE_ID}/inventory-levels`, {}, { id: levelId, inventory_item_id: "item", location_id: "warehouse" }],
    ["GET", `/v1/spaces/${SPACE_ID}/inventory-levels/${levelId}`, {}, null],
    ["GET", `/v1/spaces/${SPACE_ID}/inventory-levels/at-location`, { inventory_item_id: "item", location_id: "warehouse" }, null],
    ["DELETE", `/v1/spaces/${SPACE_ID}/inventory-levels/${levelId}`, { expected_updated_at: "9" }, null],
  ]);
  await assert.rejects(async () => api.create({ space_id: SPACE_ID, id: "warehouse-item", inventory_item_id: "item", location_id: "warehouse" }), TypeError);
  assert.equal(calls.length, 4);
});

test("a manual stock correction names the level and, for an adjustment, the count it corrects", async (context) => {
  const calls = recordFetch(context, () => ({ id: "movement" }));
  const body = {
    inventory_item_id: "stock-item",
    location_id: "warehouse",
    action_id: actionId(7),
    expected_level_id: levelId,
    delta: -2,
    from_set_aside: true,
    reason: { type: "damage", reference: { type: "text", text: "inspection-42" } },
  };
  const adjustment = {
    inventory_item_id: "stock-item",
    location_id: "warehouse",
    action_id: actionId(8),
    expected_level_id: levelId,
    delta: -3,
    from_set_aside: false,
    reason: { type: "adjustment", note: "Counted", expected_count: 55 },
  };
  const request = { space_id: OTHER_SPACE_ID, ...body };
  const adjustmentRequest = { space_id: OTHER_SPACE_ID, ...adjustment };
  const before = structuredClone(request);
  const adjustmentBefore = structuredClone(adjustmentRequest);
  await commerce().inventoryMovement.record(request);
  await commerce().inventoryMovement.record(adjustmentRequest);
  assert.deepEqual(request, before);
  assert.deepEqual(adjustmentRequest, adjustmentBefore);
  assert.deepEqual(calls.map(({ href, method, body: sent }) => ({ href, method, body: sent })), [
    { href: `https://api.example.test/v1/spaces/${OTHER_SPACE_ID}/inventory-movements`, method: "POST", body },
    { href: `https://api.example.test/v1/spaces/${OTHER_SPACE_ID}/inventory-movements`, method: "POST", body: adjustment },
  ]);
  assert.deepEqual(calls[1].body.reason, { type: "adjustment", note: "Counted", expected_count: 55 });
  for (const call of calls) assert.equal("expected_level_updated_at" in call.body, false);
  await assert.rejects(async () => commerce().inventoryMovement.record({ ...request, action_id: "damage-report" }), TypeError);
  assert.equal(calls.length, 2);
});

test("inventory item query sends its text and filters, and a key read is one exact record", async (context) => {
  const record = { id: "item", key: "component", sku: { type: "text", text: "COBALT" } };
  const responses = [{ items: [], cursor: "next" }, { items: [record], cursor: null }, { id: "item", key: "steel/string" }];
  const calls = recordFetch(context, () => responses.shift());
  const client = arkyClient();
  const query = { query: "cobalt", status: "archived", tracking: "untracked", sort_field: "updated_at", sort_direction: "asc", limit: 20 };
  const first = await client.commerce.inventoryItem.find({ space_id: SPACE_ID, index: "inventory_items", ...query });
  assert.deepEqual(first, { items: [], cursor: "next" });
  assert.deepEqual(await client.commerce.inventoryItem.find({ space_id: SPACE_ID, index: "inventory_items", ...query, cursor: first.cursor }), { items: [record], cursor: null });
  for (const call of [calls[0], calls[1]]) {
    assert.equal(call.method, "POST");
    assert.equal(call.path, `/v1/spaces/${SPACE_ID}/inventory-items/query`);
    assert.equal(call.body.index, "inventory_items");
  }
  assert.deepEqual(calls[0].body, { index: "inventory_items", ...query });
  assert.equal(calls[1].body.cursor, "next");
  assert.deepEqual(await client.commerce.inventoryItem.getByKey({ space_id: SPACE_ID, key: "steel/string" }), { id: "item", key: "steel/string" });
  assert.equal(calls[2].path, `/v1/spaces/${SPACE_ID}/inventory-items/by-key/steel%2Fstring`);
  assert.equal(calls[2].url.search, "");
});

test("an inventory item delete names its version, and an item that is already gone answers not found", async (context) => {
  const itemId = "6b2d9f41-3a85-4c07-9e1d-5f8a2c0b7e36";
  const calls = recordFetch(context, (_call, count) => count === 1 ? { deleted: true } : errorResponse(404, "GENERAL.NOT_FOUND", "Not found"));
  const api = commerce().inventoryItem;
  assert.deepEqual(await api.delete({ space_id: SPACE_ID, id: itemId, expected_updated_at: 7 }), { deleted: true });
  await assert.rejects(api.delete({ space_id: SPACE_ID, id: itemId, expected_updated_at: 7 }), (error) => error.statusCode === 404);
  assert.deepEqual(calls.map(({ method, path, query }) => [method, path, query]), [
    ["DELETE", `/v1/spaces/${SPACE_ID}/inventory-items/${itemId}`, { expected_updated_at: "7" }],
    ["DELETE", `/v1/spaces/${SPACE_ID}/inventory-items/${itemId}`, { expected_updated_at: "7" }],
  ]);
});

test("stock items and stock units are listed by their own filters through flat entity .find", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: null }));
  const itemId = "8c1e3a5f-7b9d-4f2a-8c4e-6a8b0d2f4a6c";
  const client = arkyClient();
  assert.deepEqual(await client.commerce.inventoryItem.find({ space_id: SPACE_ID, index: "inventory_items", status: "active", tracking: "tracked" }), { items: [], cursor: null });
  assert.deepEqual(await client.commerce.inventoryUnit.find({ space_id: SPACE_ID, index: "inventory_units", inventory_item_id: itemId, location_id: "warehouse", status: "available" }), { items: [], cursor: null });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${SPACE_ID}/inventory-items/query`, { index: "inventory_items", status: "active", tracking: "tracked" }],
    ["POST", `/v1/spaces/${SPACE_ID}/inventory-units/query`, { index: "inventory_units", inventory_item_id: itemId, location_id: "warehouse", status: "available" }],
  ]);
});
