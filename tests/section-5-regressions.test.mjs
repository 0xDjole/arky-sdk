import assert from "node:assert/strict";
import test from "node:test";

import { ArkyNetworkError, createArky, initialize } from "../dist/index.js";
import { toE164 } from "../dist/utils.js";
import { apiUrl, fixedIdFactories, ids, recordFetch, storefrontIdentity, visitorStorage } from "./helpers/arky-fixtures.mjs";

test("toE164 normalizes international numbers with optional (0) trunk prefixes and preserves Italian leading zeros", () => {
  assert.deepEqual(toE164("BA", "+387 (0)61 234 567"), { type: "number", number: "+38761234567" });
  assert.deepEqual(toE164("BA", "00387 (0)61 234 567"), { type: "number", number: "+38761234567" });
  assert.deepEqual(toE164("BA", "061 234 567"), { type: "number", number: "+38761234567" });
  assert.deepEqual(toE164("DE", "+49 (0)30 1234567"), { type: "number", number: "+49301234567" });
  assert.deepEqual(toE164("IT", "+39 06 1234 5678"), { type: "number", number: "+390612345678" });
});

test("HTTP requests enforce timeoutMs and reject invalid timeout values before sending", async (context) => {
  const calls = [];
  context.mock.method(globalThis, "fetch", (_url, init) => {
    calls.push(init);
    return new Promise((_resolve, reject) => {
      init.signal.addEventListener("abort", () => reject(new DOMException("The operation was aborted.", "AbortError")), { once: true });
    });
  });
  const arky = createArky({ apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  for (const invalid of [0, -10, Number.NaN, Number.POSITIVE_INFINITY]) {
    await assert.rejects(
      arky.space.location.find({ space_id: ids.space, index: "locations" }, { timeoutMs: invalid }),
      TypeError,
    );
  }
  assert.equal(calls.length, 0);

  await assert.rejects(
    arky.space.location.find({ space_id: ids.space, index: "locations" }, { timeoutMs: 15 }),
    (error) => error instanceof ArkyNetworkError && error.code === "timeout",
  );
  assert.equal(calls.length, 1);
});

test("storefront bookingService.find and bookingResource.find preserve sales_channel_id", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: null }));
  const store = initialize(storefrontIdentity, {
    ...fixedIdFactories,
    apiUrl,
    sessionStorage: visitorStorage(),
  });
  await store.commerce.bookingService.find({ index: "services", query: "consult" });
  await store.commerce.bookingResource.find({ index: "resources", query: "doctor" });
  assert.deepEqual(calls.map((call) => [call.path, call.body]), [
    [`/v1/spaces/${ids.space}/booking-services/query`, { index: "services", query: "consult", sales_channel_id: storefrontIdentity.salesChannelId }],
    [`/v1/spaces/${ids.space}/booking-resources/query`, { index: "resources", query: "doctor", sales_channel_id: storefrontIdentity.salesChannelId }],
  ]);
});
