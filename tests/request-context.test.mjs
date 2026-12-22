import assert from "node:assert/strict";
import test from "node:test";

import { createArky, initialize } from "../dist/index.js";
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

const clientBase = `/v1/spaces/${ids.space}`;

function client() {
  return createArky({ ...idFactories, apiUrl, sessionStorage: visitorStorage() });
}

test("a_token_client_reports_no_session_changes", async (context) => {
  const storage = new SessionStorage();
  const storageKey = `arky_identity_session:v10:${encodeURIComponent(apiUrl)}:unbound:auto`;
  storage.setItem(storageKey, JSON.stringify({
    version: 10,
    session: { type: "signed_in", token: { id: ids.session, identity_id: ids.user, access_token: "held-access", refresh_token: "held-refresh" } },
  }));
  const browser = Object.assign(new EventTarget(), { localStorage: storage });
  installGlobal(context, "window", browser);
  const calls = recordFetch(context, () => ({ id: ids.member }));
  const apiToken = `arky_api_${"a".repeat(42)}A`;
  const admin = createArky({ apiUrl, apiToken });
  const sessions = [];
  const unsubscribe = admin.onAuthStateChanged((session) => sessions.push(session));
  await Promise.resolve();
  storage.removeItem(storageKey);
  browser.dispatchEvent(Object.assign(new Event("storage"), { storageArea: storage, key: storageKey }));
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
  await api.commerce.catalog.find({ space_id: ids.space, index: "storefront", limit: 1 });
  await api.content.collectionRecord.find({ space_id: ids.space, collection_id: ids.form, index: "records", limit: 1 });
  for (const call of calls) {
    assert.equal(call.headers.get("x-arky-locale"), null);
    assert.equal(call.headers.get("x-arky-market"), null);
    assert.equal(call.headers.get("x-arky-space-id"), null);
    assert.equal(call.headers.get("x-arky-sales-channel-id"), null);
  }
  assert.equal(calls.some((call) => call.path.endsWith("/user/identify")), false);
});

test("per-call locale and market options are refused by Admin and emit no routing headers on client", async (context) => {
  const calls = recordFetch(context, () => cartRecord());
  const api = client();
  const cart = await api.commerce.cart.get({ space_id: ids.space, id: ids.cart }, { locale: "it" });
  assert.equal(cart.id, ids.cart);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].path, `${clientBase}/carts/${ids.cart}`);
  assert.equal(calls[0].headers.get("x-arky-locale"), null);
  assert.equal(calls[0].headers.get("authorization"), `Bearer ${visitorToken}`);
  const admin = createArky({ apiUrl: apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  await assert.rejects(admin.me.getMe({ locale: "it" }), /client request option/);
  assert.equal(calls.length, 1);
});

test("the initialized client preserves getLocale and getMarket and uses per-call locale on content.load", async (context) => {
  const page = {
    id: ids.form,
    space_id: ids.space,
    collection_id: ids.form,
    key: "home",
    fields: [{ id: ids.line, schema_field_id: ids.otherLine, key: "title", type: { type: "localized_text", value: { en: "Home", it: "Casa" } }, unique_reference: false }],
    status: { type: "active" },
    created_at: 1,
    updated_at: 1,
  };
  const calls = recordFetch(context, () => page);
  const store = initialize(storefrontIdentity, { ...idFactories, apiUrl, locale: "it", market: "bih", sessionStorage: visitorStorage() });
  assert.equal("withContext" in store, false);
  assert.equal("withContext" in store.arky, false);
  assert.equal(store.getLocale(), "it");
  assert.equal(store.getMarket(), "bih");
  const loaded = await store.content.load({ id: ids.form }, { locale: "en" });
  assert.equal(loaded.text("title"), "Home");
  assert.equal(calls[0].headers.get("x-arky-locale"), null);
  assert.equal(store.getLocale(), "it");
  assert.equal(store.getMarket(), "bih");
  const cart = store.commerce.cart({ buyer: { type: "identity" } });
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
  assert.deepEqual(await lost.auth.logout(), { type: "unconfirmed", session_id: ids.session });
  assert.equal(lost.session, null);
  for (const [status, error] of [[503, "GENERAL.SERVICE_UNAVAILABLE"], [401, "GENERAL.UNAUTHENTICATED"]]) {
    answer = () => Response.json({ message: "Refused", error, status_code: status, validation_errors: [] }, { status });
    const refused = client();
    assert.deepEqual(await refused.auth.logout(), { type: "unconfirmed", session_id: ids.session }, String(status));
    assert.equal(refused.session, null, String(status));
  }
  answer = () => true;
  const confirmed = client();
  assert.deepEqual(await confirmed.auth.logout(), { type: "revoked", session_id: ids.session });
  assert.deepEqual(await confirmed.auth.logout(), { type: "local_only" });
  assert.deepEqual(calls.map((call) => call.path), Array(4).fill("/v1/auth/logout"));
});
