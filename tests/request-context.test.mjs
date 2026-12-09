import assert from "node:assert/strict";
import test from "node:test";

import { createAdmin } from "../dist/admin.js";
import { createClient, initialize } from "../dist/client.js";
import {
  apiUrl,
  cartRecord,
  idFactories,
  ids,
  installGlobal,
  SessionStorage,
  storefrontIdentity,
  recordFetch,
  visitorStorage,
  visitorToken,
} from "./helpers/arky-fixtures.mjs";

const clientBase = `/v1/client/tenants/${ids.tenant}`;

function client() {
  return createClient({ ...idFactories, apiUrl, sessionStorage: visitorStorage() });
}

test("a_token_client_reports_no_session_changes", async (context) => {
  const storage = new SessionStorage();
  const storageKey = `arky_admin_session:${apiUrl}`;
  storage.setItem(storageKey, JSON.stringify({ id: ids.session, access_token: "held-access", refresh_token: "held-refresh" }));
  const browser = Object.assign(new EventTarget(), { localStorage: storage });
  installGlobal(context, "window", browser);
  const calls = recordFetch(context, () => ({ id: ids.member }));
  const apiToken = `arky_api_${"a".repeat(42)}A`;
  const admin = createAdmin({ apiUrl, apiToken });
  const sessions = [];
  const unsubscribe = admin.onAuthStateChanged((session) => sessions.push(session));
  await Promise.resolve();
  storage.removeItem(storageKey);
  browser.dispatchEvent(Object.assign(new Event("storage"), { storageArea: storage, key: storageKey }));
  browser.dispatchEvent(Object.assign(new Event("arky-admin-session-changed"), { detail: storageKey }));
  await admin.me.getMe();
  assert.equal(admin.session, null);
  assert.equal(admin.isAuthenticated, true);
  assert.deepEqual(sessions, []);
  assert.equal(calls[0].headers.get("authorization"), `Bearer ${apiToken}`);
  unsubscribe();
});

test("stateless client sends zero routing headers and does not expose getLocale or getMarket", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: null }));
  const api = client();
  for (const removed of ["getLocale", "getMarket", "setLocale", "setMarket"]) {
    assert.equal(removed in api, false, removed);
  }
  await api.commerce.packageItem.find({ tenant_id: ids.tenant, sales_channel_id: ids.channel, market_id: ids.market, package_id: ids.package, limit: 1 });
  await api.content.record.find({ tenant_id: ids.tenant, collection_id: ids.form, limit: 1 });
  for (const call of calls) {
    assert.equal(call.headers.get("x-arky-locale"), null);
    assert.equal(call.headers.get("x-arky-market"), null);
    assert.equal(call.headers.get("x-arky-tenant-id"), null);
    assert.equal(call.headers.get("x-arky-sales-channel-id"), null);
  }
  assert.equal(calls.some((call) => call.path.endsWith("/user/identify")), false);
});

test("per-call locale and market options are refused by Admin and emit no routing headers on client", async (context) => {
  const calls = recordFetch(context, () => cartRecord());
  const api = client();
  const cart = await api.commerce.cart.get({ tenant_id: ids.tenant, id: ids.cart }, { locale: "it" });
  assert.equal(cart.id, ids.cart);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].path, `${clientBase}/carts/${ids.cart}`);
  assert.equal(calls[0].headers.get("x-arky-locale"), null);
  assert.equal(calls[0].headers.get("authorization"), `Bearer ${visitorToken}`);
  const admin = createAdmin({ apiUrl: apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  await assert.rejects(admin.me.getMe({ locale: "it" }), /client request option/);
  assert.equal(calls.length, 1);
});

test("the initialized client preserves getLocale and getMarket and uses per-call locale on content.load", async (context) => {
  const page = {
    id: ids.form,
    tenant_id: ids.tenant,
    collection_id: ids.form,
    key: { type: "key", key: "home" },
    fields: [{ id: ids.line, key: "title", type: { type: "localized_text", value: { en: "Home", it: "Casa" } } }],
    status: { type: "active" },
    created_at: 1,
    updated_at: 1,
  };
  const calls = recordFetch(context, () => page);
  const store = initialize(storefrontIdentity, { ...idFactories, apiUrl, locale: "it", market: "bih", sessionStorage: visitorStorage() });
  assert.equal("withContext" in store, false);
  assert.equal("withContext" in store.client, false);
  assert.equal(store.getLocale(), "it");
  assert.equal(store.getMarket(), "bih");
  const loaded = await store.content.load({ record: { id: ids.form } }, { locale: "en" });
  assert.equal(loaded.text("title"), "Home");
  assert.equal(calls[0].headers.get("x-arky-locale"), null);
  assert.equal(store.getLocale(), "it");
  assert.equal(store.getMarket(), "bih");
  const cart = store.commerce.cart({ buyer: { type: "identity" }, package_id: ids.package });
  cart.cart.set(cartRecord());
  await assert.rejects(cart.quote({}, { locale: "en" }), /store's locale and market/);
  await assert.rejects(cart.quote({ locale: "en" }), /request options come second/);
  assert.equal(calls.length, 1);
});

test("a_failed_client_logout_reports_unconfirmed", async (context) => {
  let answer = () => {
    throw new TypeError("Lost response");
  };
  const calls = recordFetch(context, () => answer());
  const lost = client();
  assert.deepEqual(await lost.identity.logout(), { type: "unconfirmed", session_id: ids.session });
  assert.equal(lost.session, null);
  for (const [status, error] of [[503, "GENERAL.SERVICE_UNAVAILABLE"], [401, "GENERAL.UNAUTHENTICATED"]]) {
    answer = () => Response.json({ message: "Refused", error, status_code: status, validation_errors: [] }, { status });
    const refused = client();
    assert.deepEqual(await refused.identity.logout(), { type: "unconfirmed", session_id: ids.session }, String(status));
    assert.equal(refused.session, null, String(status));
  }
  answer = () => true;
  const confirmed = client();
  assert.deepEqual(await confirmed.identity.logout(), { type: "revoked", session_id: ids.session });
  assert.deepEqual(await confirmed.identity.logout(), { type: "local_only" });
  assert.deepEqual(calls.map((call) => call.path), Array(4).fill("/v1/auth/logout"));
});
