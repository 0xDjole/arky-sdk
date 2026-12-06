import assert from "node:assert/strict";
import test from "node:test";
import { createStorefront, initialize, resolveStorefrontTenant } from "../dist/storefront.js";
import { apiUrl, fixedIdFactories, ids, storefrontIdentity, recordFetch, visitorStorage } from "./helpers/arky-fixtures.mjs";

const market = (key, currency = "eur") => ({ id: `id-${key}`, key, currency, tax_mode: "exclusive", payment_option_ids: [`provider-${key}`] });
const setup = () => ({
  name: "Tenant",
  timezone: "UTC",
  languages: ["en"],
  payment_options: [{ id: "provider-retail", key: "manual", type: "manual", blocks: [] }],
  user_sign_in: { type: "tenant" },
  seller: { type: "none" },
  bot_check: { type: "none" },
});

test("the setup carries no market, and the selected market is one exact read by key", async (context) => {
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/storefront") return setup();
    if (call.path === "/v1/storefront/markets/by-key/trade") return market("trade", "usd");
    throw new Error(`Unexpected request: ${call.path}`);
  }, { answerMarkets: false });
  const tenant = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, market: "trade" });
  const loaded = await tenant.tenant.load();
  assert.deepEqual(loaded, setup());
  assert.equal("markets" in loaded, false);
  assert.equal("default_market" in loaded, false);
  assert.equal(tenant.getMarket(), "trade");
  assert.deepEqual(tenant.market.get(), market("trade", "usd"));
  assert.equal(tenant.currency.get(), "usd");
  assert.deepEqual(tenant.market.get().payment_option_ids, ["provider-trade"]);
  assert.equal("allowed_payment_option_ids" in tenant, false);
  assert.deepEqual(calls.map((call) => [call.method, call.path]), [
    ["GET", "/v1/storefront"],
    ["GET", "/v1/storefront/markets/by-key/trade"],
  ]);
  await tenant.tenant.load();
  assert.deepEqual(await tenant.client.tenant.market.getCurrent(), market("trade", "usd"));
  assert.deepEqual(calls.map((call) => call.path).slice(2), [], "the client keeps one read of the selected market");
});

test("without an explicit market the setup loads without inventing one, and a malformed market key is refused up front", async (context) => {
  const calls = recordFetch(context, () => setup());
  const tenant = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl });
  assert.deepEqual(await tenant.tenant.load(), setup());
  assert.equal(tenant.market.get(), null);
  assert.equal(tenant.currency.get(), null);
  assert.equal(tenant.getMarket(), "");
  assert.deepEqual(calls.map((call) => call.path), ["/v1/storefront"]);
  for (const selected of ["Retail", "retail market", "retail\tmarket"]) {
    assert.throws(() => initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, market: selected }), /market must be a valid exact key/);
    assert.throws(() => createStorefront(storefrontIdentity, { ...fixedIdFactories, apiUrl, market: selected }), /market must be a valid exact key/);
  }
});

test("a late market read can't replace a newer market selection or its currency and payment options", async (context) => {
  let release;
  let started;
  const waiting = new Promise((resolve) => {
    release = resolve;
  });
  const requested = new Promise((resolve) => {
    started = resolve;
  });
  recordFetch(context, async (call) => {
    if (call.path === "/v1/storefront") return setup();
    if (call.path.endsWith("/old")) {
      started();
      await waiting;
      return market("old", "jpy");
    }
    if (call.path.endsWith("/new")) return market("new", "usd");
    throw new Error(`Unexpected request: ${call.path}`);
  }, { answerMarkets: false });
  const tenant = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, market: "old" });
  const rejected = assert.rejects(tenant.tenant.load(), /market changed while the tenant setup was loading/);
  await requested;
  tenant.setContext({ market: "new" });
  assert.equal(tenant.market.get(), null);
  await tenant.tenant.load();
  release();
  await rejected;
  assert.equal(tenant.market.get().key, "new");
  assert.equal(tenant.currency.get(), "usd");
  assert.deepEqual(tenant.market.get().payment_option_ids, ["provider-new"]);
});

test("a failed or mismatched market read never falls back to another market", async (context) => {
  let failure = true;
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/storefront") return setup();
    if (call.path.endsWith("/trade")) {
      return failure
        ? Response.json({ message: "unavailable", error: "GENERAL.UNAVAILABLE", status_code: 503, validation_errors: [] }, { status: 503 })
        : market("wrong");
    }
    throw new Error(`Unexpected request: ${call.path}`);
  }, { answerMarkets: false });
  const tenant = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, market: "trade" });
  await assert.rejects(tenant.tenant.load(), (error) => error.statusCode === 503);
  assert.equal(tenant.market.get(), null);
  failure = false;
  await assert.rejects(tenant.tenant.load(), /didn't confirm the selected key/);
  assert.equal(tenant.market.get(), null);
  assert.equal(tenant.currency.get(), null);
  assert.ok(calls.every((call) => call.path === "/v1/storefront" || call.path === "/v1/storefront/markets/by-key/trade"));
});

test("a market read by key encodes the key and creates no session", async (context) => {
  const calls = recordFetch(context, () => market("retail"), { answerMarkets: false });
  const client = createStorefront(storefrontIdentity, { ...fixedIdFactories, apiUrl });
  await client.tenant.market.getByKey({ key: "a/b" });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].path, "/v1/storefront/markets/by-key/a%2Fb");
  assert.equal(calls[0].method, "GET");
  assert.equal(calls[0].headers.get("authorization"), null);
  assert.equal(client.hasSession, false);
});

test("terms_changed_rereads_the_setup", async (context) => {
  let wording = "Save this card for renewals.";
  const setupWith = () => ({
    key: "tenant",
    timezone: "UTC",
    languages: ["en"],
    payment_options: [{ id: ids.paymentOption, key: "card", blocks: [], type: "stripe", saved_card_terms: { en: wording } }],
    sign_in: [],
    seller: { type: "none" },
  });
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/storefront") return setupWith();
    if (call.path === "/v1/storefront/markets/by-key/trade") return market("trade");
    if (call.path === "/v1/storefront/payment-methods/setup") {
      if (call.body.terms !== wording) {
        return Response.json({ message: "The saved-card wording changed; reload it and ask again", error: "PAYMENT_METHOD.TERMS_CHANGED", status_code: 409, validation_errors: [] }, { status: 409 });
      }
      return { id: call.body.id };
    }
    throw new Error(`Unexpected request: ${call.path}`);
  }, { answerMarkets: false });
  const tenant = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, market: "trade", sessionStorage: visitorStorage() });
  const shown = (await tenant.tenant.load()).payment_options[0].saved_card_terms.en;
  wording = "Save this card for renewals and owed charges.";
  const request = {
    id: ids.payment,
    party: { type: "identity", identity_id: ids.user },
    payment_option_id: ids.paymentOption,
    language: "en",
    terms: shown,
    accept_storage_and_off_session_use: true,
  };
  await assert.rejects(tenant.eshop.paymentMethod.requestSetup(request), (error) => error.code === "PAYMENT_METHOD.TERMS_CHANGED");
  const reloaded = await tenant.tenant.load();
  assert.equal(reloaded.payment_options[0].saved_card_terms.en, wording);
  assert.equal(tenant.setup.get().payment_options[0].saved_card_terms.en, wording);
  assert.deepEqual(await tenant.eshop.paymentMethod.requestSetup({ ...request, terms: reloaded.payment_options[0].saved_card_terms.en }), { id: ids.payment });
  assert.deepEqual(await tenant.getSetup(), reloaded);
  assert.deepEqual(calls.map((call) => call.path), [
    "/v1/storefront",
    "/v1/storefront/markets/by-key/trade",
    "/v1/storefront/payment-methods/setup",
    "/v1/storefront",
    "/v1/storefront/payment-methods/setup",
  ]);
  assert.deepEqual(tenant.market.get(), market("trade"), "the client's one market cache still answers the unchanged market");
});

test("the setup names the tenant's seller by its legal name and postal address, or none, as Arky answers it", async (context) => {
  const address = {
    name: null,
    company: "Klinika Sinapsa d.o.o.",
    street1: "Zmaja od Bosne 7",
    street2: null,
    city: "Sarajevo",
    state: null,
    postal_code: "71000",
    country: "BA",
    phone: "+38733000001",
    email: "racuni@example.test",
  };
  const sellers = [{ type: "seller", name: "Klinika Sinapsa d.o.o.", address }, { type: "none" }];
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/storefront") return { ...setup(), seller: sellers.shift() };
    throw new Error(`Unexpected request: ${call.path}`);
  }, { answerMarkets: false });
  const named = createStorefront(storefrontIdentity, { ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  assert.deepEqual((await named.getSetup()).seller, { type: "seller", name: "Klinika Sinapsa d.o.o.", address });
  assert.deepEqual((await named.getSetup()).seller, { type: "seller", name: "Klinika Sinapsa d.o.o.", address });
  const unnamed = createStorefront(storefrontIdentity, { ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  assert.deepEqual((await unnamed.getSetup()).seller, { type: "none" });
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body]), [
    ["GET", "/v1/storefront", null],
    ["GET", "/v1/storefront", null],
  ]);
});

test("a storefront served on its own domain resolves its tenant by that domain alone, with no session or tenant headers", async (context) => {
  const resolved = { tenant_id: ids.tenant, network_tenant_id: ids.network, key: "clinic", categories: [], locations: [], sales_channels: [], markets: [] };
  const calls = recordFetch(context, () => resolved);
  assert.deepEqual(await resolveStorefrontTenant({ apiUrl, domain: " clinic.example.test " }), resolved);
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.query, call.body]), [
    ["GET", "/v1/storefront/resolve", { domain: "clinic.example.test" }, null],
  ]);
  assert.equal(calls[0].headers.get("authorization"), null);
  assert.equal(calls[0].headers.get("x-arky-tenant-id"), null);
  assert.throws(() => resolveStorefrontTenant({ apiUrl, domain: "  " }), TypeError);
  assert.equal(calls.length, 1);
});
