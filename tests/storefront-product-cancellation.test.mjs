import assert from "node:assert/strict";
import test from "node:test";
import { createAdmin } from "../dist/admin.js";
import { createClient, initialize } from "../dist/client.js";
import { apiUrl, fixedIdFactories, ids, storefrontIdentity, recordFetch, visitorStorage } from "./helpers/arky-fixtures.mjs";

const clientBase = `/v1/client/tenants/${storefrontIdentity.tenantId}`;

test("a buyer cannot cancel a product line from the client: the route is gone and only staff cancel product items", () => {
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  const client = createClient({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  assert.equal("cancelProductItem" in store.commerce.order, false);
  assert.equal("cancelProductItem" in client.commerce.order, false);
  assert.equal(typeof store.commerce.order.cancelBookingItem, "function");
  assert.equal(typeof createAdmin({ apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" }).commerce.order.cancelProductItem, "function");
});

test("a buyer's booking cancellation sends the app-picked credit id and the order version only", async (context) => {
  const calls = recordFetch(context, () => ({ id: ids.order }));
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  await store.commerce.order.cancelBookingItem({ order_id: ids.order, order_booking_item_id: ids.line, reduction_id: ids.credit, expected_updated_at: 7 });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${clientBase}/orders/${ids.order}/booking-items/${ids.line}/cancel`, { reduction_id: ids.credit, expected_updated_at: 7 }],
  ]);
  await assert.rejects(store.commerce.order.cancelBookingItem({ order_id: ids.order, order_booking_item_id: ids.line, reduction_id: "credit", expected_updated_at: 7 }), TypeError);
  assert.equal(calls.length, 1);
});
