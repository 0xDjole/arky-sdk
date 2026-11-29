import assert from "node:assert/strict";
import test from "node:test";

import { initialize } from "../dist/storefront.js";
import {
  apiUrl,
  cartRecord,
  userRecord,
  fixedIdFactories,
  idFactories,
  ids,
  storefrontIdentity,
  recordFetch,
  sessionResult,
  SessionStorage,
  visitorSession,
  visitorStorage,
  visitorToken,
} from "./helpers/arky-fixtures.mjs";

const userBuyer = { type: "user" };
const scope = { buyer: userBuyer, package_id: ids.package };

const contactForm = {
  id: ids.form,
  key: "contact-form",
  questions: [
    { id: "q-name", key: "name", type: "text", required: true, label: { type: "shown", text: { it: "Nome" } }, min_length: null, max_length: null, pattern: null },
    { id: "q-age", key: "age", type: "number", required: false, label: { type: "hidden" }, min: null, max: null },
    { id: "q-member", key: "member", type: "boolean", required: false, label: { type: "hidden" } },
    { id: "q-location", key: "location", type: "geo_location", required: false, label: { type: "hidden" } },
    { id: "q-note", key: "note", type: "text", required: false, label: { type: "hidden" }, min_length: null, max_length: null, pattern: null },
    { id: "q-topics", key: "topics", type: "select_many", required: false, label: { type: "hidden" }, options: [{ key: "sales", label: { it: "Vendite" } }] },
  ],
  status: { type: "active" },
  questions_updated_at: 1,
};

function storedSessionOf(storage) {
  const [key] = storage.keys("arky_user_session:v6:");
  return key ? JSON.parse(storage.getItem(key)) : null;
}

function submissionOf(call) {
  assert.ok(call.body instanceof FormData);
  return JSON.parse(call.body.get("submission"));
}

test("the tenant loads its setup and confirms the selected market before it exposes currency and payment options", async (context) => {
  const setupRecord = { name: "Bottega", timezone: "Europe/Rome", languages: ["it", "en"], payment_options: [] };
  const market = { id: ids.market, key: "ita", currency: "eur", tax_mode: "exclusive", payment_option_ids: [ids.paymentOption] };
  let marketKey = "ita";
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/storefront") return setupRecord;
    if (call.path === "/v1/storefront/markets/by-key/ita") return { ...market, key: marketKey };
    throw new Error(`Unexpected setup request: ${call.method} ${call.path}`);
  }, { answerMarkets: false });
  const tenant = initialize(storefrontIdentity, { visitorIdentity: { identity_id: "6c1f4e2a-9b37-4d85-a0c6-2e7b9d1f3a58", session_id: "8f2b6d41-3c95-4e07-b1a8-7d4c0e9f2b63" }, ...fixedIdFactories, apiUrl, market: "ita", locale: "it", sessionStorage: visitorStorage() });
  assert.deepEqual(await tenant.tenant.load(), setupRecord);
  assert.deepEqual(tenant.market.get(), market);
  assert.equal(tenant.currency.get(), "eur");
  assert.equal("allowed_payment_option_ids" in tenant, false);
  assert.deepEqual(tenant.setup.get(), setupRecord);
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [
    ["GET", "/v1/storefront"],
    ["GET", "/v1/storefront/markets/by-key/ita"],
  ]);
  for (const call of calls) {
    assert.equal(call.headers.get("x-arky-market"), "ita");
    assert.equal(call.headers.get("x-arky-locale"), "it");
    assert.equal(call.headers.get("x-arky-tenant-id"), storefrontIdentity.tenantId);
    assert.equal(call.headers.get("x-arky-sales-channel-id"), storefrontIdentity.salesChannelId);
  }
  marketKey = "deu";
  const other = initialize(storefrontIdentity, { visitorIdentity: { identity_id: "6c1f4e2a-9b37-4d85-a0c6-2e7b9d1f3a58", session_id: "8f2b6d41-3c95-4e07-b1a8-7d4c0e9f2b63" }, ...fixedIdFactories, apiUrl, market: "ita", sessionStorage: visitorStorage() });
  await assert.rejects(other.tenant.load(), /didn't confirm the selected key/);
  assert.equal(other.market.get(), null);
  assert.equal(other.currency.get(), null);
  assert.equal(other.setup.get(), null);
});

test("a fresh visitor's first cart load sends nothing, and a create identifies once and selects the new cart", async (context) => {
  const storage = new SessionStorage();
  const line = { type: "product", id: ids.line, variant_id: ids.variant, quantity: 2, form_submission_id: ids.submission, price: { package_id: ids.package, package_item_id: ids.packageItem, price_id: ids.price } };
  const cart = cartRecord({ line_items: [line] });
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/storefront/user/identify") return sessionResult();
    if (call.method === "POST" && call.path === "/v1/storefront/carts") return { type: "created", cart, recovery_token: "cart-recovery-token" };
    if (call.method === "GET" && call.path === `/v1/storefront/carts/${ids.cart}`) return cart;
    throw new Error(`Unexpected cart request: ${call.method} ${call.path}`);
  });
  const firstPage = initialize(storefrontIdentity, { visitorIdentity: { identity_id: "6c1f4e2a-9b37-4d85-a0c6-2e7b9d1f3a58", session_id: "8f2b6d41-3c95-4e07-b1a8-7d4c0e9f2b63" }, ...fixedIdFactories, apiUrl, market: "ita", sessionStorage: storage });
  const firstCart = firstPage.eshop.cart(scope);
  assert.equal(await firstCart.load(), null);
  assert.equal(firstCart.status.get().error, null);
  assert.equal(firstPage.hasSession, false);
  assert.deepEqual(calls, []);
  assert.equal((await firstCart.create({ id: ids.cart })).id, ids.cart);
  assert.equal(firstPage.hasSession, true);
  const { type: _type, ...productItem } = line;
  assert.deepEqual(firstCart.product_items.get(), [productItem]);
  assert.equal(firstCart.item_count.get(), 2);

  const reloaded = initialize(storefrontIdentity, { visitorIdentity: { identity_id: "6c1f4e2a-9b37-4d85-a0c6-2e7b9d1f3a58", session_id: "8f2b6d41-3c95-4e07-b1a8-7d4c0e9f2b63" }, ...fixedIdFactories, apiUrl, market: "ita", sessionStorage: storage });
  assert.equal(reloaded.hasSession, true);
  const reloadedCart = reloaded.eshop.cart(scope);
  assert.equal((await reloadedCart.load()).id, ids.cart);
  assert.deepEqual(reloadedCart.cart.get(), cart);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", "/v1/storefront/user/identify", { identity_id: "6c1f4e2a-9b37-4d85-a0c6-2e7b9d1f3a58", session_id: "8f2b6d41-3c95-4e07-b1a8-7d4c0e9f2b63" }],
    ["POST", "/v1/storefront/carts", { id: ids.cart, buyer: userBuyer, package_id: ids.package, market_id: ids.market }],
    ["GET", `/v1/storefront/carts/${ids.cart}`, null],
  ]);
  assert.equal(calls[0].headers.get("authorization"), null);
  assert.equal(calls[1].headers.get("authorization"), `Bearer ${visitorToken}`);
  assert.equal(calls[2].headers.get("authorization"), `Bearer ${visitorToken}`);
  assert.equal(calls[2].headers.get("x-arky-cart-token"), "cart-recovery-token");
  for (const call of calls) {
    assert.equal(call.headers.get("x-arky-market"), "ita");
    assert.equal(call.headers.has("x-arky-sales-channel"), false);
  }
  const stored = storedSessionOf(storage);
  assert.equal(stored.version, 6);
  assert.equal(stored.session.token, visitorToken);
});

test("a cart operation that starts with a session still refuses when the store context changes underneath it", async (context) => {
  let releaseRead;
  const reading = new Promise((resolve) => {
    releaseRead = resolve;
  });
  recordFetch(context, async (call) => {
    if (call.method === "POST" && call.path === "/v1/storefront/carts") return { type: "created", cart: cartRecord(), recovery_token: "cart-recovery-token" };
    if (call.method === "GET" && call.path === `/v1/storefront/carts/${ids.cart}`) {
      await reading;
      return cartRecord();
    }
    throw new Error(`Unexpected cart request: ${call.method} ${call.path}`);
  });
  const tenant = initialize(storefrontIdentity, { visitorIdentity: { identity_id: "6c1f4e2a-9b37-4d85-a0c6-2e7b9d1f3a58", session_id: "8f2b6d41-3c95-4e07-b1a8-7d4c0e9f2b63" }, ...fixedIdFactories, apiUrl, market: "ita", sessionStorage: visitorStorage() });
  const cart = tenant.eshop.cart(scope);
  await cart.create({ id: ids.cart });
  const loading = cart.load();
  await new Promise((resolve) => setImmediate(resolve));
  tenant.setContext({ market: "deu" });
  releaseRead();
  await assert.rejects(loading, (error) => error.name === "CartError" && error.code === "context_changed" && /changed during the cart operation/.test(error.message));
  assert.equal(cart.cart.get(), null);
});

test("forms.submit with the loaded form reads it anonymously, identifies lazily and submits only given answers as multipart with no tenant routing", async (context) => {
  const storage = new SessionStorage();
  const tenant = initialize(storefrontIdentity, { visitorIdentity: { identity_id: "6c1f4e2a-9b37-4d85-a0c6-2e7b9d1f3a58", session_id: "8f2b6d41-3c95-4e07-b1a8-7d4c0e9f2b63" }, ...fixedIdFactories, apiUrl, locale: "it", market: "ita", sessionStorage: storage });
  const calls = recordFetch(context, (call) => {
    if (call.method === "GET" && call.path === "/v1/storefront/forms/contact-form") return contactForm;
    if (call.path === "/v1/storefront/user/identify") return sessionResult();
    if (call.path === `/v1/storefront/forms/${ids.form}/submissions`) {
      return { id: ids.submission, form_id: ids.form, language: "it", answers: submissionOf(call).answers, stage_id: "new", created_at: 2, updated_at: 2 };
    }
    throw new Error(`Unexpected form request: ${call.method} ${call.path}`);
  });
  const form = await tenant.forms.getByKey({ key: "contact-form" });
  assert.deepEqual(Object.keys(form).sort(), ["id", "key", "questions", "questions_updated_at", "status"]);
  assert.equal("state" in tenant.forms, false);
  const result = await tenant.forms.submit({
    id: ids.submission,
    form,
    language: "it",
    values: { name: "Jane", age: 32, member: false, location: { lat: 43.8563, lon: 18.4131 }, note: "   ", topics: [] },
  });
  assert.equal(result.stage_id, "new");
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [
    ["GET", "/v1/storefront/forms/contact-form"],
    ["POST", "/v1/storefront/user/identify"],
    ["POST", `/v1/storefront/forms/${ids.form}/submissions`],
  ]);
  assert.equal(calls[0].headers.get("authorization"), null);
  assert.equal(calls[2].headers.get("authorization"), `Bearer ${visitorToken}`);
  assert.equal(calls[2].headers.get("x-arky-locale"), "it");
  assert.equal(calls[2].headers.get("x-arky-market"), "ita");
  assert.equal(calls[2].headers.get("content-type"), null);
  assert.deepEqual(calls[1].body, { identity_id: ids.user, session_id: ids.session });
  assert.deepEqual(submissionOf(calls[2]), {
    id: ids.submission,
    questions_updated_at: contactForm.questions_updated_at,
    language: "it",
    answers: [
      { question_id: "q-name", key: "name", type: "text", value: "Jane" },
      { question_id: "q-age", key: "age", type: "number", value: 32 },
      { question_id: "q-member", key: "member", type: "boolean", value: false },
      { question_id: "q-location", key: "location", type: "geo_location", value: { lat: 43.8563, lon: 18.4131 } },
    ],
  });
  assert.deepEqual([...calls[2].body.keys()], ["submission"]);
  assert.equal(calls.some((call) => call.href.includes("tenant_id")), false);
  assert.equal(storedSessionOf(storage).version, 6);
});

test("forms.submit checks the values against the shown form before identifying or submitting, and a whitespace-only required answer is missing", async (context) => {
  const storage = new SessionStorage();
  const tenant = initialize(storefrontIdentity, { visitorIdentity: { identity_id: "6c1f4e2a-9b37-4d85-a0c6-2e7b9d1f3a58", session_id: "8f2b6d41-3c95-4e07-b1a8-7d4c0e9f2b63" }, ...fixedIdFactories, apiUrl, sessionStorage: storage });
  const calls = recordFetch(context, (call) => {
    if (call.method === "GET") return contactForm;
    throw new Error(`Validation must not issue ${call.method} ${call.path}`);
  });
  const form = await tenant.forms.get({ id: ids.form });
  const request = { id: ids.submission, form, language: "it" };
  await assert.rejects(async () => tenant.forms.submit({ ...request, values: { name: "Jane", unknown: "no" } }), { name: "FormAnswerError", code: "unknown_question", questionKey: "unknown" });
  await assert.rejects(async () => tenant.forms.submit({ ...request, values: {} }), { name: "FormAnswerError", code: "required", questionKey: "name" });
  await assert.rejects(async () => tenant.forms.submit({ ...request, values: { name: "   " } }), /'name': an answer is required/);
  await assert.rejects(async () => tenant.forms.submit({ ...request, values: { name: 42 } }), /'name': expected text/);
  await assert.rejects(async () => tenant.forms.submit({ ...request, values: { name: "Jane", topics: ["sales", "sales"] } }), { name: "FormAnswerError", code: "unknown_option", questionKey: "topics" });
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [["GET", `/v1/storefront/forms/${ids.form}`]]);
  assert.equal(storedSessionOf(storage), null);
  assert.equal(tenant.hasSession, false);
});

test("a raw storefront submission stays stateful and sends only the id, the loaded form's version, the language and the given answers", async (context) => {
  const storage = new SessionStorage();
  const tenant = initialize(storefrontIdentity, { visitorIdentity: { identity_id: "6c1f4e2a-9b37-4d85-a0c6-2e7b9d1f3a58", session_id: "8f2b6d41-3c95-4e07-b1a8-7d4c0e9f2b63" }, ...fixedIdFactories, apiUrl, locale: "it", sessionStorage: storage });
  const calls = recordFetch(context, (call) => call.path === "/v1/storefront/user/identify"
    ? sessionResult()
    : { id: ids.submission, form_id: ids.form, language: "it", answers: [], stage_id: "new", created_at: 2, updated_at: 2 });
  await tenant.forms.submit({
    form_id: ids.form,
    questions_updated_at: 1_700_000_000_123,
    id: ids.submission,
    language: "it",
    answers: [
      { type: "text", question_id: "q-name", key: "name", value: "Hello" },
      { type: "text", question_id: "q-note", key: "note", value: "  " },
      { type: "select_many", question_id: "q-topics", key: "topics", option_keys: [] },
      { type: "file", question_id: "q-files", key: "files", files: [] },
    ],
  });
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [
    ["POST", "/v1/storefront/user/identify"],
    ["POST", `/v1/storefront/forms/${ids.form}/submissions`],
  ]);
  assert.deepEqual(submissionOf(calls[1]), {
    id: ids.submission,
    questions_updated_at: 1_700_000_000_123,
    language: "it",
    answers: [{ type: "text", question_id: "q-name", key: "name", value: "Hello" }],
  });
  await assert.rejects(async () => tenant.forms.submit({ form_id: ids.form, questions_updated_at: 1, id: "submission-raw", language: "it", answers: [] }), TypeError);
  assert.equal(calls.length, 2);
});

test("Visitor identify sends only the application-picked IDs and does not claim a contact address", async (context) => {
  const storage = new SessionStorage();
  const tenant = initialize(storefrontIdentity, { ...idFactories, apiUrl, sessionStorage: storage });
  const calls = recordFetch(context, () => ({ user: userRecord(), session: visitorSession() }));
  const identity = { identity_id: ids.user, session_id: ids.session };
  const result = await tenant.user.identify(identity);
  assert.equal("login" in result, false);
  assert.deepEqual(result.user.contacts, []);
  assert.deepEqual(result.user.addresses, []);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [["POST", "/v1/storefront/user/identify", identity]]);
  assert.equal("captureEmail" in tenant.user, false);
  assert.equal("email" in storedSessionOf(storage).user, false);
});
