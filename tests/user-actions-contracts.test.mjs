import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import { COMMON_ACTION_KEYS, createArky, initialize, TYPED_ACTION_KEYS } from "../dist/index.js";
import { apiUrl, fixedIdFactories, ids, storefrontIdentity, recordFetch, visitorStorage, visitorToken } from "./helpers/arky-fixtures.mjs";
import { ExclusiveLockManager, MemoryStorage } from "./helpers/durable-request-fixtures.mjs";

const actionId = ids.picked;
const originals = new Map(["localStorage", "navigator"].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));

function install(name, value) {
  Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
}

function browser() {
  const storage = new MemoryStorage();
  install("localStorage", storage);
  install("navigator", { locks: new ExclusiveLockManager() });
  return storage;
}

afterEach(() => {
  for (const [name, descriptor] of originals) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor);
    else delete globalThis[name];
  }
});

test("Admin queries the typed action timeline and identities through the unified query endpoint", async (context) => {
  const actions = [
    {
      id: "a1d5c3e7-2b94-4f60-8e1a-7c3d9b5f2a46",
      space_id: ids.space,
      identity_id: ids.user,
      origin: { type: "client", session_id: ids.session },
      type: { type: "custom", key: "product.view", data: { path: "/products/example" } },
      created_at: 1,
    },
    {
      id: "c8e2a6f4-1d37-4b95-a0c8-3e5f7d9b1c62",
      space_id: ids.space,
      identity_id: ids.user,
      origin: { type: "platform" },
      type: { type: "order_placed", order_id: ids.order },
      created_at: 2,
    },
    {
      id: "e4b7d1a9-3c52-4f86-b0d3-8a6c2e9f5b17",
      space_id: ids.space,
      identity_id: ids.user,
      origin: { type: "platform" },
      type: { type: "subscription_switched", grant_id: ids.accessGrant, access_offering_id: ids.accessOffering, from_access_id: ids.access, to_access_id: ids.plan },
      created_at: 3,
    },
  ];
  const calls = recordFetch(context, (call) => call.body?.index === "actions"
    ? { items: actions, cursor: null }
    : { items: [], cursor: null });
  const admin = createArky({ apiUrl: apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const found = await admin.actions.find({ space_id: ids.space, index: "actions", identity_id: ids.user, limit: 20 });
  await admin.identities.find({ space_id: ids.space, index: "identities", has_user_action: true });
  assert.deepEqual(found, { items: actions, cursor: null });
  assert.deepEqual(found.items.map((action) => action.type.type), ["custom", "order_placed", "subscription_switched"]);
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body]), [
    ["POST", `/v1/spaces/${ids.space}/actions/query`, { index: "actions", identity_id: ids.user, limit: 20 }],
    ["POST", `/v1/spaces/${ids.space}/identities/query`, { index: "identities", has_user_action: true }],
  ]);
});

test("Admin lists the space's action keys and reads action analytics for up to sixteen keys", async (context) => {
  const keys = { built_in: ["order_placed"], custom: ["product.view"], cursor: "next" };
  const analytics = {
    space_id: ids.space,
    from: "2026-12-01",
    to: "2026-12-05",
    page_views: { total: 3, days: [{ day: "2026-12-01", value: 3 }], months: [] },
    actions: [{ key: "product.view", series: { total: 2, days: [{ day: "2026-12-02", value: 2 }], months: [] } }],
  };
  const calls = recordFetch(context, (call) => (call.path.endsWith("/actions/keys") ? keys : analytics));
  const admin = createArky({ apiUrl: apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  assert.deepEqual(await admin.actions.findKeys({ space_id: ids.space, limit: 50, cursor: "start" }), keys);
  assert.deepEqual(await admin.actions.getAnalytics({ space_id: ids.space, from: "2026-12-01", to: "2026-12-05", keys: ["product.view", "order_placed"] }), analytics);
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.query]), [
    ["GET", `/v1/spaces/${ids.space}/actions/keys`, { limit: "50", cursor: "start" }],
    ["GET", `/v1/spaces/${ids.space}/analytics/actions`, { from: "2026-12-01", to: "2026-12-05", keys: JSON.stringify(["product.view", "order_placed"]) }],
  ]);
});

test("the server records commerce, support and subscription actions itself, so the storefront suggests only custom keys", () => {
  assert.deepEqual([...COMMON_ACTION_KEYS], [
    "product.view",
    "booking_service.view",
    "booking_resource.view",
    "checkout.started",
    "signin",
    "signup",
    "verified.email",
    "search",
    "share",
    "wishlist.added",
  ]);
  for (const removed of ["page.view", "cart.added", "cart.removed", "order.created", "service.view", "provider.view"]) {
    assert.equal(COMMON_ACTION_KEYS.includes(removed), false, removed);
  }
  assert.deepEqual([...TYPED_ACTION_KEYS], [
    "cart_line_added",
    "cart_line_removed",
    "order_placed",
    "booking_placed",
    "record_created",
    "conversation_started",
    "conversation_waiting_for_space",
    "conversation_resolved",
    "subscription_activated",
    "subscription_ended",
    "subscription_switched",
    "identity_added",
  ]);
  for (const removed of ["package_member_added", "package_member_removed", "package_member_activated"]) {
    assert.equal(TYPED_ACTION_KEYS.includes(removed), false, removed);
  }
  for (const key of TYPED_ACTION_KEYS) assert.equal(COMMON_ACTION_KEYS.includes(key), false, key);
});

test("initialized storefront tracks an action with the visitor session and only its id, key and data, and page views are no action", async (context) => {
  browser();
  const calls = recordFetch(context, () => new Response(null, { status: 204 }));
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, locale: "en", sessionStorage: visitorStorage() });
  assert.equal(store.actions.pageView, undefined);
  await store.actions.track({ key: "product.view", data: { path: "/products/example" } });
  await store.actions.track({ key: "search" });
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body]), [
    ["POST", `/v1/spaces/${ids.space}/actions/track`, { id: actionId, key: "product.view", data: { path: "/products/example" } }],
    ["POST", `/v1/spaces/${ids.space}/actions/track`, { id: actionId, key: "search" }],
  ]);
  for (const call of calls) {
    assert.equal(call.headers.get("authorization"), `Bearer ${visitorToken}`);
    assert.equal(call.headers.get("x-arky-space-id"), null);
    assert.equal(call.headers.get("x-arky-sales-channel-id"), null);
  }
});

test("the client action tracker forwards no caller user or session field", async (context) => {
  browser();
  const calls = recordFetch(context, () => new Response(null, { status: 204 }));
  const client = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  await client.actions.track({ space_id: ids.otherSpace, key: "share", data: { channel: "email" }, identity_id: ids.otherUser });
  assert.equal(calls[0].path, `/v1/spaces/${ids.otherSpace}/actions/track`);
  assert.deepEqual(calls[0].body, { id: actionId, key: "share", data: { channel: "email" } });
});

test("a tracked action names its id and a retry sends the same id", async (context) => {
  const storage = browser();
  let picked = 0;
  const picks = ["7a1c3e5b-9d2f-4b64-8a0c-1e3f5b7d9c20", "8b2d4f6c-0e3a-4c75-9b1d-2f4a6c8e0d31"];
  let lose = true;
  const calls = recordFetch(context, () => {
    if (lose) {
      lose = false;
      throw new TypeError("network lost the answer");
    }
    return new Response(null, { status: 204 });
  });
  const store = initialize(storefrontIdentity, { createSessionId: () => "1d9e7b35-4a62-4c18-8e0f-5b3a7c2d9e14", createId: () => picks[picked++], createOrderToken: () => `arky_ot_${"F".repeat(42)}A`, apiUrl, locale: "en", sessionStorage: visitorStorage() });
  await assert.rejects(store.actions.track({ key: "share", data: { channel: "email" } }));
  assert.equal(storage.length, 1);
  await store.actions.track({ key: "share", data: { channel: "email" } });
  assert.deepEqual(calls.map((call) => call.body.id), [picks[0], picks[0]]);
  assert.equal(picked, 1);
  assert.equal(storage.length, 0);
  await store.actions.track({ id: ids.order, key: "share" });
  assert.deepEqual(calls.at(-1).body, { id: ids.order, key: "share" });
  await assert.rejects(async () => store.actions.track({ id: "not-an-id", key: "share" }), TypeError);
  assert.equal(calls.length, 3);
});
