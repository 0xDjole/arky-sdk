import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import { createArky } from "../dist/index.js";
import {
  apiUrl,
  authToken,
  cartRecord,
  fixedIdFactories,
  ids,
  recordFetch,
  signedInUser,
  visitorSession,
  visitorStorage,
} from "./helpers/arky-fixtures.mjs";
import { ExclusiveLockManager, MemoryStorage } from "./helpers/durable-request-fixtures.mjs";

const apiToken = `arky_api_${"t".repeat(42)}A`;
const originals = new Map(["localStorage", "navigator"].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));

function browser() {
  const storage = new MemoryStorage();
  Object.defineProperty(globalThis, "localStorage", { configurable: true, writable: true, value: storage });
  Object.defineProperty(globalThis, "navigator", { configurable: true, writable: true, value: { locks: new ExclusiveLockManager() } });
  return storage;
}

afterEach(() => {
  for (const [name, descriptor] of originals) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor);
    else delete globalThis[name];
  }
});

test("#2 & #6 space transferOwnership and setTestDelivery send exact wire payloads", async (context) => {
  const calls = recordFetch(context, () => ({ id: ids.space }));
  const admin = createArky({ apiUrl, apiToken });

  await admin.space.transferOwnership({
    space_id: ids.space,
    target_identity_id: ids.member,
    expected_updated_at: 100,
  });
  await admin.space.setTestDelivery({
    space_id: ids.space,
    test_delivery: {
      type: "live_to_recipients",
      recipients: [
        { type: "email", email: "qa@example.test" },
        { type: "phone", number: "+38761123456" },
      ],
    },
    expected_updated_at: 101,
  });

  assert.deepEqual(calls.map((c) => [c.method, c.path, c.body]), [
    ["POST", `/v1/spaces/${ids.space}/ownership`, { target_identity_id: ids.member, expected_updated_at: 100 }],
    [
      "POST",
      `/v1/spaces/${ids.space}/test-delivery`,
      {
        test_delivery: {
          type: "live_to_recipients",
          recipients: [
            { type: "email", email: "qa@example.test" },
            { type: "phone", number: "+38761123456" },
          ],
        },
        expected_updated_at: 101,
      },
    ],
  ]);
  await assert.rejects(
    async () => admin.space.transferOwnership({ space_id: ids.space, target_identity_id: "bad-id", expected_updated_at: 1 }),
    TypeError,
  );
});

test("#7 content-only actions automatically open an anonymous track_action session", async (context) => {
  browser();
  const storage = new MemoryStorage();
  const token = `arky_access_${"v".repeat(43)}`;
  const calls = recordFetch(context, (call) => {
    if (call.path === `/v1/spaces/${ids.space}/auth/anonymous`) {
      return visitorSession(ids.user, ids.session, token);
    }
    return new Response(null, { status: 204 });
  });

  const client = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: storage });
  assert.equal(client.hasSession, false);
  await client.actions.track({ space_id: ids.space, key: "cta.clicked", data: { slot: "hero" } });
  assert.equal(client.hasSession, true);
  assert.deepEqual(calls.map((c) => [c.method, c.path, c.body]), [
    ["POST", `/v1/spaces/${ids.space}/auth/anonymous`, { action: { type: "track_action" } }],
    ["POST", `/v1/spaces/${ids.space}/actions/track`, { id: ids.picked, key: "cta.clicked", data: { slot: "hero" } }],
  ]);
  assert.equal(calls[1].headers.get("authorization"), `Bearer ${token}`);
});

test("#8, #15 & #18 position sorting and products export/import roundtrip", async (context) => {
  const exportedRow = {
    id: ids.product,
    key: "coffee",
    position: 2,
    status: { type: "active" },
    revision: { type: "existing", updated_at: 10 },
    variants: [],
    prices: [],
  };
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith("/products/export")) return { items: [exportedRow], cursor: "next-cur" };
    if (call.path.endsWith("/products/import")) {
      return { rows_total: 1, products_created: 0, products_updated: 1, rows_existing: 0, rows_failed: 0, rows: [] };
    }
    if (call.path.endsWith("/query")) return { items: [], cursor: null };
    return { id: ids.picked };
  });

  const admin = createArky({ apiUrl, apiToken });
  await admin.commerce.product.create({
    space_id: ids.space,
    id: ids.product,
    key: "coffee",
    position: 3,
    status: { type: "active" },
  });
  await admin.commerce.product.find({
    space_id: ids.space,
    index: "products",
    sort_field: "position",
    sort_direction: "asc",
  });
  await admin.commerce.bookingService.find({
    space_id: ids.space,
    index: "services",
    sort_field: "position",
    sort_direction: "asc",
  });
  await admin.commerce.bookingResource.find({
    space_id: ids.space,
    index: "resources",
    sort_field: "position",
    sort_direction: "asc",
  });
  const exported = await admin.commerce.product.export({ space_id: ids.space, limit: 50, cursor: "c0" });
  assert.deepEqual(exported, { items: [exportedRow], cursor: "next-cur" });
  await admin.commerce.product.import({ space_id: ids.space, rows: exported.items });

  assert.deepEqual(calls.map((c) => [c.method, c.path, c.body ?? c.query]), [
    ["POST", `/v1/spaces/${ids.space}/products`, { id: ids.product, key: "coffee", position: 3, status: { type: "active" } }],
    ["POST", `/v1/spaces/${ids.space}/products/query`, { index: "products", sort_field: "position", sort_direction: "asc" }],
    ["POST", `/v1/spaces/${ids.space}/booking-services/query`, { index: "services", sort_field: "position", sort_direction: "asc" }],
    ["POST", `/v1/spaces/${ids.space}/booking-resources/query`, { index: "resources", sort_field: "position", sort_direction: "asc" }],
    ["GET", `/v1/spaces/${ids.space}/products/export`, { limit: "50", cursor: "c0" }],
    ["POST", `/v1/spaces/${ids.space}/products/import`, { rows: [exportedRow] }],
  ]);
});

test("#11, #12, #13 & #14 inventory useInVisit, cart setDiscount, partial order refund, and fulfillment undoDispatch", async (context) => {
  const calls = recordFetch(context, () => ({ id: ids.picked }));
  const admin = createArky({ apiUrl, apiToken });

  await admin.commerce.inventoryLevel.useInVisit({
    space_id: ids.space,
    id: ids.picked,
    change_id: ids.order,
    order_id: ids.order,
    order_line_id: ids.line,
    quantity: 2,
  });
  await admin.commerce.inventoryUnit.useInVisit({
    space_id: ids.space,
    id: ids.picked,
    change_id: ids.order,
    order_id: ids.order,
    order_line_id: ids.line,
    expected_updated_at: 200,
  });
  await admin.commerce.cart.setDiscount({
    space_id: ids.space,
    id: ids.cart,
    expected_updated_at: 201,
    discount: { type: "fixed_amount", amount: 500, reason: "VIP loyalty" },
  });
  await admin.commerce.order.refund({
    space_id: ids.space,
    order_id: ids.order,
    credit_id: ids.credit,
    targets: [{ target: { type: "product", order_line_id: ids.line, units: { first_unit: 0, quantity: 1 } }, amount: { type: "remaining" } }],
    reason: "Partial invoice credit",
    fiscal_device_id: null,
    refund_id: ids.payment,
    refund_reason: { type: "customer_requested" },
    notify_party: true,
  });
  await admin.commerce.fulfillment.undoDispatch({
    space_id: ids.space,
    fulfillment_id: ids.picked,
    expected_updated_at: 202,
  });
  await admin.commerce.fulfillment.execute({
    space_id: ids.space,
    fulfillment_id: ids.picked,
    expected_updated_at: 203,
    command: { type: "undo_dispatch" },
    fiscal_device_id: null,
  });

  assert.deepEqual(calls.map((c) => [c.method, c.path]), [
    ["POST", `/v1/spaces/${ids.space}/inventory-levels/${ids.picked}/use-in-visit`],
    ["POST", `/v1/spaces/${ids.space}/inventory-units/${ids.picked}/use-in-visit`],
    ["POST", `/v1/spaces/${ids.space}/carts/${ids.cart}/discount`],
    ["POST", `/v1/spaces/${ids.space}/orders/${ids.order}/refund`],
    ["POST", `/v1/spaces/${ids.space}/fulfillments/${ids.picked}/undo-dispatch`],
    ["POST", `/v1/spaces/${ids.space}/fulfillments/${ids.picked}/command`],
  ]);
});

test("#16 device #2 signed-in getCurrent recovers the newest matching open cart via /carts/open", async (context) => {
  const storage = visitorStorage(ids.user, ids.session);
  const authBase = `/v1/spaces/${ids.space}/auth`;
  const device1Cart = cartRecord({
    id: ids.otherCart,
    identity_id: ids.otherUser,
    party: { type: "identity" },
    sales_channel_id: ids.channel,
    market_id: ids.market,
    lines: [{ id: ids.line, price_id: ids.price, record_ids: [], type: { type: "product", variant_id: ids.variant, quantity: 1 } }],
  });
  const otherCompanyCart = cartRecord({
    id: ids.thirdCart,
    identity_id: ids.otherUser,
    party: { type: "company", company_id: ids.company, purchase_order: { type: "none" } },
    sales_channel_id: ids.channel,
    market_id: ids.market,
    lines: [{ id: ids.line, price_id: ids.price, record_ids: [], type: { type: "product", variant_id: ids.variant, quantity: 2 } }],
  });

  const calls = recordFetch(context, (call) => {
    if (call.path === `${authBase}/code`) return { session_id: call.body.session_id, code_expires_at: 2 };
    if (call.path === `${authBase}/verify`) return { type: "signed_in", token: authToken(ids.otherUser, call.body.session_id) };
    if (call.path === "/v1/identities/me") return signedInUser(ids.otherUser);
    if (call.method === "GET" && call.path === `/v1/spaces/${ids.space}/carts/open`) {
      return { carts: [otherCompanyCart, device1Cart] };
    }
    if (call.method === "GET" && call.path === `/v1/spaces/${ids.space}/carts/${ids.otherCart}`) {
      return device1Cart;
    }
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  });

  const client = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: storage });
  await client.auth.requestCode({
    space_id: ids.space,
    channel: { type: "email", email: "buyer@example.test", language: "en" },
    sms_only: false,
  });
  await client.auth.verify({ space_id: ids.space, code: "123456" });

  const recovered = await client.commerce.cart.getCurrent({
    space_id: ids.space,
    sales_channel_id: ids.channel,
    market_id: ids.market,
    party: { type: "identity" },
  });
  assert.equal(recovered?.id, ids.otherCart);

  // Second call reads cached selection directly by id without repeating /carts/open
  const cached = await client.commerce.cart.getCurrent({
    space_id: ids.space,
    sales_channel_id: ids.channel,
    market_id: ids.market,
    party: { type: "identity" },
  });
  assert.equal(cached?.id, ids.otherCart);
  assert.equal(calls.filter((c) => c.path.endsWith("/carts/open")).length, 1);
  assert.equal(calls.filter((c) => c.path.endsWith(`/carts/${ids.otherCart}`)).length, 1);
});
