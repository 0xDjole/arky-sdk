import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";

const spaceId = "3b21b61d-7162-414c-a73a-888ccbc57c3e";
const otherSpace = "7f3a7a66-3403-4112-b5e5-d004a62d00b0";
const profile = { id: "d65211c1-743f-45fb-ab24-07221b1e3a7c", space_id: otherSpace, key: "trade-shipping", status: { type: "active" }, created_at: 1788862721000, updated_at: 1788862721000 };
const response = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

test("shipping profile discovery forwards exact-key filters, ordering and empty-page continuation", async () => {
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url: new URL(url), init });
    return response({ items: [], cursor: "continue-after-stale" });
  };
  try {
    const arky = createArky({ apiUrl: "https://api.example.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
    const query = { key: "a".repeat(255), sort_field: "updated_at", sort_direction: "asc", limit: 20, cursor: "previous" };
    const controller = new AbortController();
    assert.deepEqual(await arky.space.shippingProfile.find({ space_id: otherSpace, index: "shipping_profiles", ...query }, { signal: controller.signal }), { items: [], cursor: "continue-after-stale" });
    assert.equal(calls.length, 1);
    assert.equal(calls[0].init.method, "POST");
    assert.equal(calls[0].url.pathname, `/v1/spaces/${otherSpace}/shipping-profiles/query`);
    assert.deepEqual(JSON.parse(calls[0].init.body), { index: "shipping_profiles", ...query });
    assert.ok(calls[0].init.signal instanceof AbortSignal);
    assert.equal(calls[0].init.signal.aborted, false);
  } finally { globalThis.fetch = original; }
});

test("shipping profile exact-key lookup does not list or create and preserves server failures", async () => {
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => { calls.push({ url: new URL(url), init }); return response(profile); };
  try {
    const api = createArky({ apiUrl: "https://api.example.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" }).space.shippingProfile;
    assert.deepEqual(await api.getByKey({ space_id: otherSpace, key: "one/segment?only" }), profile);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url.pathname, `/v1/spaces/${otherSpace}/shipping-profiles/by-key/one%2Fsegment%3Fonly`);
    assert.equal(calls[0].url.search, "");
    assert.equal(calls[0].init.method ?? "GET", "GET");
    for (const status of [400, 403, 404, 409, 503]) {
      let count = 0;
      globalThis.fetch = async () => { count += 1; return response({ message: "Profile unavailable", error: "SHIPPING_PROFILE.UNAVAILABLE", status_code: status, validation_errors: [] }, status); };
      await assert.rejects(api.getByKey({ space_id: spaceId, key: "missing" }), (error) => error.statusCode === status);
      assert.equal(count, 1);
    }
    let unscoped = 0;
    globalThis.fetch = async () => { unscoped += 1; return response(profile); };
    await assert.rejects(async () => api.getByKey({ key: "missing" }), TypeError);
    assert.equal(unscoped, 0);
  } finally { globalThis.fetch = original; }
});
