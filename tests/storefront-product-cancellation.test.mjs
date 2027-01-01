import assert from "node:assert/strict";
import test from "node:test";
import { createArky, initialize } from "../dist/index.js";
import { apiUrl, fixedIdFactories, ids, storefrontIdentity, recordFetch, visitorStorage } from "./helpers/arky-fixtures.mjs";

const clientBase = `/v1/spaces/${storefrontIdentity.spaceId}`;

test("unified order cancellation exposes booking item cancellation on store and keeps product item cancellation on admin/client only", () => {
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  const client = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  assert.equal("cancelProductItem" in store.commerce.order, false);
  assert.equal(typeof client.commerce.order.cancelProductItem, "function");
  assert.equal(typeof store.commerce.order.cancelBookingItem, "function");
  assert.equal(typeof createArky({ apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" }).commerce.order.cancelProductItem, "function");
});

test("a buyer's booking cancellation sends the app-picked credit id and the order version only", async (context) => {
  const calls = recordFetch(context, () => ({ id: ids.order }));
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  await store.commerce.order.cancelBookingItem({ order_id: ids.order, order_booking_item_id: ids.line, order_credit_id: ids.credit, expected_updated_at: 7 });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${clientBase}/orders/${ids.order}/booking-lines/${ids.line}/cancel`, { order_credit_id: ids.credit, expected_updated_at: 7 }],
  ]);
  await assert.rejects(store.commerce.order.cancelBookingItem({ order_id: ids.order, order_booking_item_id: ids.line, order_credit_id: "credit", expected_updated_at: 7 }), TypeError);
  assert.equal(calls.length, 1);
});
