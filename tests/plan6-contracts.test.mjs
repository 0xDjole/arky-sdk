import assert from "node:assert/strict";
import test from "node:test";
import {
  REFUSAL_CODES,
  createArky,
  isOrderBookingConfirmed,
  isOrderLinePending,
} from "../dist/index.js";
import { ids, recordFetch } from "./helpers/arky-fixtures.mjs";

const admin = () => createArky({ apiUrl: "https://plan6.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });

test("Plan 6 helpers classify pending order lines and confirmed bookings cleanly", () => {
  for (const status of [
    { type: "pending", expires_at: 10 },
    { type: "pending_renewal" },
    { type: "pending_manual" },
  ]) {
    assert.equal(isOrderLinePending(status), true, status.type);
  }
  for (const status of [{ type: "confirmed" }, { type: "cancelled", reason: { type: "space" } }]) {
    assert.equal(isOrderLinePending(status), false, status.type);
  }

  for (const status of [
    { type: "upcoming", response: { type: "unanswered" } },
    { type: "waiting", arrived: 1 },
    { type: "in_progress", arrived: 1, started: 2 },
    { type: "attended", arrived: { type: "at", at: 1 }, started: { type: "at", at: 2 }, finished: 3 },
    { type: "no_show", marked: 4 },
  ]) {
    assert.equal(isOrderBookingConfirmed(status), true, status.type);
  }
  for (const status of [
    { type: "pending", expires_at: 10 },
    { type: "cancelled", at: 5, reason: { type: "space" } },
  ]) {
    assert.equal(isOrderBookingConfirmed(status), false, status.type);
  }
});

test("bookingResource.releaseHolds, priceList.find key/sort, and cartConfirmations language requirement", async (context) => {
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith("/holds/release")) return { released: 2 };
    if (call.path.endsWith("/price-lists/query")) return { items: [], cursor: null };
    return { items: [], cursor: null };
  });
  const client = admin();
  assert.deepEqual(
    await client.commerce.bookingResource.releaseHolds({ space_id: ids.space, id: ids.picked, date: "2026-12-30" }),
    { released: 2 },
  );
  await client.commerce.priceList.find({
    space_id: ids.space,
    index: "price_lists",
    key: "retail",
    sort_field: "key",
    sort_direction: "asc",
  });
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body]), [
    ["POST", `/v1/spaces/${ids.space}/booking-resources/${ids.picked}/holds/release`, { date: "2026-12-30" }],
    ["POST", `/v1/spaces/${ids.space}/price-lists/query`, { index: "price_lists", key: "retail", sort_field: "key", sort_direction: "asc" }],
  ]);

  await assert.rejects(async () => client.me.cartConfirmations.find({}), TypeError);
});

test("REFUSAL_CODES covers core server families including ORDER, CART, PAYMENT, and RETURN.LOCATION_REQUIRED", () => {
  const families = Object.keys(REFUSAL_CODES);
  assert.ok(families.includes("ORDER"));
  assert.ok(families.includes("CART"));
  assert.ok(families.includes("PAYMENT"));
  assert.ok(REFUSAL_CODES.RETURN.includes("RETURN.LOCATION_REQUIRED"));
});

test("ENG-50 normalized layout elements, inventory by-ids, and unified provider connect/secret routes", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: null, updated: 0 }));
  const client = admin();
  const providerId = ids.picked;

  await client.layout.element.save({
    space_id: ids.space,
    layout_id: ids.form,
    changes: [{ action: "create", id: ids.line, key: "hero", type: { type: "room", label: { en: "Hero" }, geometry: { x: 0, y: 0, width: 100, height: 100 } } }],
  });
  await client.commerce.inventoryItem.findByIds({ space_id: ids.space, ids: [ids.product] });
  await client.commerce.inventoryUnit.findByIds({ space_id: ids.space, ids: [ids.variant] });

  await client.space.provider.connectWhatsApp({ space_id: ids.space, id: providerId, phone_number_id: "pn", access_token: "wa-tok", webhook_secret: "wa-sec" });
  await client.space.provider.connectSimulatedWhatsApp({ space_id: ids.space, id: providerId });
  await client.space.provider.connectInstagram({ space_id: ids.space, id: providerId, account_id: "ig", access_token: "ig-tok", webhook_secret: "ig-sec", expires_at: 999 });
  await client.space.provider.connectSimulatedInstagram({ space_id: ids.space, id: providerId });
  await client.space.provider.replaceInstagramKeys({ space_id: ids.space, id: providerId, expected_updated_at: 2, access_token: "ig-2", webhook_secret: "ig-sec-2" });
  await client.space.provider.connectPush({ space_id: ids.space, id: providerId, app_key: "app", credentials: { type: "expo", access_token: "expo-tok" } });
  await client.space.provider.connectSimulatedPush({ space_id: ids.space, id: providerId, app_key: "app" });
  await client.space.provider.replacePushKeys({ space_id: ids.space, id: providerId, expected_updated_at: 2, credentials: { type: "expo", access_token: "expo-2" } });
  await client.space.provider.connectTurnstile({ space_id: ids.space, id: providerId, site_key: "site", secret_key: "sec" });
  await client.space.provider.connectSimulatedTurnstile({ space_id: ids.space, id: providerId });
  await client.space.provider.replaceTurnstileKey({ space_id: ids.space, id: providerId, expected_updated_at: 2, secret_key: "sec-2" });
  await client.space.provider.connectSimulatedOpenAi({ space_id: ids.space, id: providerId });
  await client.space.provider.replaceOpenAiKey({ space_id: ids.space, id: providerId, expected_updated_at: 2, api_key: "sk-oai-2" });

  const base = `/v1/spaces/${ids.space}`;
  const sp = `${base}/space-providers`;
  assert.deepEqual(calls.map((c) => [c.method, c.path, c.query, c.body]), [
    ["PUT", `${base}/layouts/${ids.form}/elements`, {}, { changes: [{ action: "create", id: ids.line, key: "hero", type: { type: "room", label: { en: "Hero" }, geometry: { x: 0, y: 0, width: 100, height: 100 } } }] }],
    ["GET", `${base}/inventory-items/by-ids`, { ids: JSON.stringify([ids.product]) }, null],
    ["GET", `${base}/inventory-units/by-ids`, { ids: JSON.stringify([ids.variant]) }, null],
    ["POST", `${sp}/whatsapp`, {}, { type: "real", id: providerId, phone_number_id: "pn", access_token: "wa-tok", webhook_secret: "wa-sec" }],
    ["POST", `${sp}/whatsapp`, {}, { type: "simulated", id: providerId }],
    ["POST", `${sp}/instagram`, {}, { type: "real", id: providerId, account_id: "ig", access_token: "ig-tok", webhook_secret: "ig-sec", expires_at: 999 }],
    ["POST", `${sp}/instagram`, {}, { type: "simulated", id: providerId }],
    ["PUT", `${sp}/instagram/${providerId}/secret`, {}, { expected_updated_at: 2, access_token: "ig-2", webhook_secret: "ig-sec-2" }],
    ["POST", `${sp}/push`, {}, { type: "real", id: providerId, app_key: "app", credentials: { type: "expo", access_token: "expo-tok" } }],
    ["POST", `${sp}/push`, {}, { type: "simulated", id: providerId, app_key: "app" }],
    ["PUT", `${sp}/push/${providerId}/secret`, {}, { expected_updated_at: 2, credentials: { type: "expo", access_token: "expo-2" } }],
    ["POST", `${sp}/turnstile`, {}, { type: "real", id: providerId, site_key: "site", secret_key: "sec" }],
    ["POST", `${sp}/turnstile`, {}, { type: "simulated", id: providerId }],
    ["PUT", `${sp}/turnstile/${providerId}/secret`, {}, { expected_updated_at: 2, secret_key: "sec-2" }],
    ["POST", `${sp}/openai`, {}, { type: "simulated", id: providerId }],
    ["PUT", `${sp}/openai/${providerId}/secret`, {}, { expected_updated_at: 2, api_key: "sk-oai-2" }],
  ]);
});
