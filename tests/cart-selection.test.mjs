import assert from "node:assert/strict";
import test from "node:test";
import { CartError, createClient } from "../dist/client.js";
import {
  apiUrl,
  cartRecord,
  authToken,
  fixedIdFactories,
  ids,
  otherStorefrontIdentity,
  recordFetch,
  signedInMe,
  visitorSession,
  visitorStorage,
} from "./helpers/arky-fixtures.mjs";

const clientBase = `/v1/client/tenants/${ids.tenant}`;
const mePath = `${clientBase}/identities/me`;
const authBase = `/v1/tenants/${ids.tenant}/auth`;
const userBuyer = { type: "identity" };
const scopeBase = { tenant_id: ids.tenant, sales_channel_id: ids.channel, market_id: ids.market };
const locationA = { type: "company_location", company_location_id: ids.companyLocation, purchase_order: { type: "none" } };
const locationB = { ...locationA, company_location_id: ids.otherCompanyLocation };
const companyBuyer = { type: "company", company_id: ids.company, purchase_order: { type: "none" } };
const locationChoice = { type: "company_location_selection", company_id: ids.company, purchase_order: { type: "none" } };
const otherCompanyId = "0d1e2f3a-4b5c-4d6e-8f70-81a2b3c4d5e6";
const selectionPrefix = "arky:selected-cart:v3:";
const tokenPrefix = "arky:cart-token:v1:";

function client(storage, options = {}) {
  return createClient({ ...fixedIdFactories, apiUrl, sessionStorage: storage, ...options });
}

function created(cart, token = `recovery-${cart.id}`) {
  return { type: "created", cart, recovery_token: token };
}

function carts(initial = []) {
  const records = new Map(initial.map((cart) => [cart.id, cart]));
  return {
    records,
    respond(call) {
      if (call.method === "POST" && call.path === `${clientBase}/carts`) {
        const cart = cartRecord({ id: call.body.id, buyer: call.body.buyer, package_id: call.body.package_id });
        records.set(cart.id, cart);
        return created(cart);
      }
      if (call.method === "GET" && call.path.startsWith(`${clientBase}/carts/`)) {
        const record = records.get(decodeURIComponent(call.path.split("/").at(-1)));
        return record ?? Response.json({ message: "Cart not found", status_code: 404 }, { status: 404 });
      }
      throw new Error(`Unexpected request ${call.method} ${call.path}`);
    },
  };
}

test("creation selects the app's cart and a reload reads the same cart with its recovery token, storing no cart data", async (context) => {
  const storage = visitorStorage();
  const store = carts();
  const calls = recordFetch(context, (call) => store.respond(call));
  const result = await client(storage).commerce.cart.create({ ...scopeBase, id: ids.cart, buyer: userBuyer, package_id: ids.package });
  assert.equal(result.type, "created");
  assert.deepEqual(calls[0].query, { sales_channel_id: ids.channel, market_id: ids.market });
  assert.deepEqual(calls[0].body, { id: ids.cart, buyer: userBuyer, package_id: ids.package, market_id: ids.market });
  const [selectionKey] = storage.keys(selectionPrefix);
  assert.ok(selectionKey.endsWith(`:${ids.user}:${ids.market}:identity:${ids.package}`));
  assert.equal(selectionKey.includes("[object Object]"), false);
  assert.deepEqual(JSON.parse(storage.getItem(selectionKey)), { version: 3, id: ids.cart });
  assert.deepEqual(storage.keys(tokenPrefix).map((key) => storage.getItem(key)), [`recovery-${ids.cart}`]);
  assert.equal(storage.getItem(selectionKey).includes("recovery"), false);
  const reloaded = await client(storage).commerce.cart.getCurrent({ ...scopeBase, buyer: userBuyer, package_id: ids.package });
  assert.deepEqual(reloaded, store.records.get(ids.cart));
  assert.deepEqual(calls.map((call) => [call.method, call.path]), [
    ["POST", `${clientBase}/carts`],
    ["GET", `${clientBase}/carts/${ids.cart}`],
  ]);
  assert.equal(calls[1].headers.get("x-arky-cart-token"), `recovery-${ids.cart}`);
  assert.equal(calls[1].url.search, "");
});

test("current without a selection answers null and never creates a cart", async (context) => {
  const calls = recordFetch(context, () => { throw new Error("no request expected"); });
  assert.equal(await client(visitorStorage()).commerce.cart.getCurrent({ ...scopeBase, buyer: userBuyer, package_id: ids.package }), null);
  await assert.rejects(client(visitorStorage()).commerce.cart.getCurrent({ tenant_id: ids.tenant, sales_channel_id: ids.channel }), /package/);
  assert.equal(calls.length, 0);
});

for (const status of [403, 404]) {
  test(`a selected cart that answers ${status} ends the selection and its token, and current answers null`, async (context) => {
    const storage = visitorStorage();
    const store = carts();
    let gone = false;
    const calls = recordFetch(context, (call) => gone && call.method === "GET"
      ? Response.json({ message: "Cart unavailable", status_code: status }, { status })
      : store.respond(call));
    await client(storage).commerce.cart.create({ ...scopeBase, id: ids.cart, buyer: userBuyer, package_id: ids.package });
    gone = true;
    assert.equal(await client(storage).commerce.cart.getCurrent({ ...scopeBase, buyer: userBuyer, package_id: ids.package }), null);
    assert.deepEqual(storage.keys(selectionPrefix), []);
    assert.deepEqual(storage.keys(tokenPrefix), []);
    assert.equal(await client(storage).commerce.cart.getCurrent({ ...scopeBase, buyer: userBuyer, package_id: ids.package }), null);
    assert.equal(calls.filter((call) => call.method === "GET").length, 1);
    assert.equal(calls.filter((call) => call.method === "POST").length, 1);
  });
}

test("a selected cart that answers 503 throws and keeps the selection and its token for a retry", async (context) => {
  const storage = visitorStorage();
  const store = carts();
  let failing = false;
  const calls = recordFetch(context, (call) => failing && call.method === "GET"
    ? Response.json({ message: "Unavailable", status_code: 503 }, { status: 503 })
    : store.respond(call));
  await client(storage).commerce.cart.create({ ...scopeBase, id: ids.cart, buyer: userBuyer, package_id: ids.package });
  const kept = [...storage.values].filter(([key]) => key.startsWith("arky:"));
  failing = true;
  await assert.rejects(client(storage).commerce.cart.getCurrent({ ...scopeBase, buyer: userBuyer, package_id: ids.package }), (error) => error.statusCode === 503);
  assert.deepEqual([...storage.values].filter(([key]) => key.startsWith("arky:")), kept);
  failing = false;
  assert.equal((await client(storage).commerce.cart.getCurrent({ ...scopeBase, buyer: userBuyer, package_id: ids.package })).id, ids.cart);
  assert.equal(calls.filter((call) => call.method === "POST").length, 1);
});

test("each company location, the company, the location choice, the user buyer and each package keep their own selected cart through reload", async (context) => {
  const storage = visitorStorage();
  const store = carts();
  const calls = recordFetch(context, (call) => store.respond(call));
  const choices = [
    [ids.cart, { ...scopeBase, buyer: locationA, package_id: ids.package }],
    [ids.otherCart, { ...scopeBase, buyer: locationB, package_id: ids.package }],
    [ids.thirdCart, { ...scopeBase, buyer: userBuyer, package_id: ids.package }],
    [ids.order, { ...scopeBase, buyer: userBuyer, package_id: ids.otherPackage }],
    [ids.otherOrder, { ...scopeBase, buyer: companyBuyer, package_id: ids.package }],
    [ids.payment, { ...scopeBase, buyer: locationChoice, package_id: ids.package }],
  ];
  for (const [id, params] of choices) await client(storage).commerce.cart.create({ id, ...params });
  for (const [id, params] of choices) assert.equal((await client(storage).commerce.cart.getCurrent(params)).id, id);
  assert.deepEqual(calls.filter((call) => call.method === "POST").map((call) => call.body.buyer), choices.map(([, params]) => params.buyer));
  assert.equal(storage.keys(selectionPrefix).length, 6);
  assert.equal(storage.keys(tokenPrefix).length, 6);
});

test("the selection belongs to the market and the tenant and sales channel it was made in", async (context) => {
  const storage = visitorStorage();
  const store = carts();
  const calls = recordFetch(context, (call) => store.respond(call));
  await client(storage).commerce.cart.create({ ...scopeBase, id: ids.cart, buyer: userBuyer, package_id: ids.package });
  assert.equal(await client(storage).commerce.cart.getCurrent({ ...scopeBase, market_id: ids.otherTenant, buyer: userBuyer, package_id: ids.package }), null);
  assert.equal(await client(storage).commerce.cart.getCurrent({ tenant_id: otherStorefrontIdentity.tenantId, sales_channel_id: otherStorefrontIdentity.salesChannelId, market_id: ids.market, buyer: userBuyer, package_id: ids.package }), null);
  assert.equal(calls.length, 1);
  assert.equal((await client(storage).commerce.cart.getCurrent({ ...scopeBase, buyer: userBuyer, package_id: ids.package })).id, ids.cart);
  for (const call of calls) assert.equal(call.headers.has("x-arky-sales-channel-id"), false);
});

test("a location-choice cart stays selected after its buyer picks a location, and never follows another company", async (context) => {
  const storage = visitorStorage();
  const store = carts();
  recordFetch(context, (call) => store.respond(call));
  for (const otherBuyer of [{ ...locationChoice, company_id: otherCompanyId }, companyBuyer]) {
    await client(storage).commerce.cart.create({ ...scopeBase, id: ids.cart, buyer: locationChoice, package_id: ids.package });
    store.records.set(ids.cart, { ...store.records.get(ids.cart), buyer: locationA });
    assert.deepEqual((await client(storage).commerce.cart.getCurrent({ ...scopeBase, buyer: locationChoice, package_id: ids.package })).buyer, locationA);
    assert.equal(await client(storage).commerce.cart.getCurrent({ ...scopeBase, buyer: locationA, package_id: ids.package }), null);
    store.records.set(ids.cart, { ...store.records.get(ids.cart), buyer: otherBuyer });
    await assert.rejects(client(storage).commerce.cart.getCurrent({ ...scopeBase, buyer: locationChoice, package_id: ids.package }), CartError);
    assert.deepEqual(storage.keys(selectionPrefix), []);
    assert.equal(await client(storage).commerce.cart.getCurrent({ ...scopeBase, buyer: locationChoice, package_id: ids.package }), null);
  }
});

test("a selected cart whose buyer or package changed is refused once and its selection is released", async (context) => {
  const storage = visitorStorage();
  const store = carts();
  const calls = recordFetch(context, (call) => store.respond(call));
  for (const [changed, refusal] of [
    [{ buyer: locationB }, CartError],
    [{ buyer: { type: "company", company_id: ids.company, purchase_order: { type: "none" } } }, CartError],
    [{ package_id: ids.package }, /different package/],
  ]) {
    await client(storage).commerce.cart.create({ ...scopeBase, id: ids.cart, buyer: locationA, package_id: ids.otherPackage });
    store.records.set(ids.cart, { ...store.records.get(ids.cart), ...changed });
    await assert.rejects(client(storage).commerce.cart.getCurrent({ ...scopeBase, buyer: locationA, package_id: ids.otherPackage }), refusal);
    assert.deepEqual(storage.keys(selectionPrefix), []);
    assert.deepEqual(storage.keys(tokenPrefix), []);
    assert.equal(await client(storage).commerce.cart.getCurrent({ ...scopeBase, buyer: locationA, package_id: ids.otherPackage }), null);
  }
  assert.equal(calls.filter((call) => call.method === "POST").length, 3);
});

test("a_cart_of_another_market_is_released", async (context) => {
  const storage = visitorStorage();
  const store = carts();
  const calls = recordFetch(context, (call) => store.respond(call));
  await client(storage).commerce.cart.create({ ...scopeBase, id: ids.cart, buyer: userBuyer, package_id: ids.package });
  store.records.set(ids.cart, { ...store.records.get(ids.cart), market_id: ids.otherTenant });
  assert.equal(await client(storage).commerce.cart.getCurrent({ ...scopeBase, buyer: userBuyer, package_id: ids.package }), null);
  assert.deepEqual(storage.keys(selectionPrefix), []);
  assert.deepEqual(storage.keys(tokenPrefix), []);
  assert.equal(await client(storage).commerce.cart.getCurrent({ ...scopeBase, buyer: userBuyer, package_id: ids.package }), null);
  assert.deepEqual(calls.map((call) => [call.method, call.path]), [
    ["POST", `${clientBase}/carts`],
    ["GET", `${clientBase}/carts/${ids.cart}`],
  ]);
});

test("a created cart for another user, buyer or package, or with another id, is never selected", async (context) => {
  for (const [answer, message] of [
    [cartRecord({ identity_id: ids.otherUser }), /does not belong/],
    [cartRecord({ buyer: locationA }), /does not belong/],
    [cartRecord({ buyer: companyBuyer }), /does not belong/],
    [cartRecord({ package_id: ids.otherPackage }), /different package/],
    [cartRecord({ id: ids.otherCart }), /returned a different cart/],
  ]) {
    const storage = visitorStorage();
    recordFetch(context, () => created(answer));
    await assert.rejects(client(storage).commerce.cart.create({ ...scopeBase, id: ids.cart, buyer: userBuyer, package_id: ids.package }), message);
    assert.deepEqual(storage.keys(selectionPrefix), []);
    assert.deepEqual(storage.keys(tokenPrefix), []);
  }
});

for (const status of [
  { type: "converted" },
  { type: "superseded" },
  { type: "expired" },
]) {
  test(`a selected ${status.type} cart ends the selection instead of being replaced silently`, async (context) => {
    const storage = visitorStorage();
    const store = carts();
    const calls = recordFetch(context, (call) => store.respond(call));
    await client(storage).commerce.cart.create({ ...scopeBase, id: ids.cart, buyer: userBuyer, package_id: ids.package });
    store.records.set(ids.cart, { ...store.records.get(ids.cart), status });
    assert.equal(await client(storage).commerce.cart.getCurrent({ ...scopeBase, buyer: userBuyer, package_id: ids.package }), null);
    assert.deepEqual(storage.keys(selectionPrefix), []);
    assert.deepEqual(storage.keys(tokenPrefix), []);
    assert.equal(calls.filter((call) => call.method === "POST").length, 1);
  });
}

for (const status of [{ type: "active" }, { type: "abandoned" }]) {
  test(`a selected ${status.type} cart is reused`, async (context) => {
    const storage = visitorStorage();
    const store = carts();
    recordFetch(context, (call) => store.respond(call));
    await client(storage).commerce.cart.create({ ...scopeBase, id: ids.cart, buyer: userBuyer, package_id: ids.package });
    store.records.set(ids.cart, { ...store.records.get(ids.cart), status });
    assert.deepEqual((await client(storage).commerce.cart.getCurrent({ ...scopeBase, buyer: userBuyer, package_id: ids.package })).status, status);
    assert.equal(storage.keys(selectionPrefix).length, 1);
  });
}

test("the user's own merged cart is followed to its target of the same user, and dropped when the target is another user's", async (context) => {
  const storage = visitorStorage();
  const store = carts();
  const calls = recordFetch(context, (call) => call.path.endsWith(ids.thirdCart)
    ? Response.json({ message: "Not this user's cart", status_code: 403 }, { status: 403 })
    : store.respond(call));
  await client(storage).commerce.cart.create({ ...scopeBase, id: ids.cart, buyer: userBuyer, package_id: ids.package });
  store.records.set(ids.cart, { ...store.records.get(ids.cart), status: { type: "merged", target_cart_id: ids.otherCart } });
  store.records.set(ids.otherCart, cartRecord({ id: ids.otherCart }));
  assert.equal((await client(storage).commerce.cart.getCurrent({ ...scopeBase, buyer: userBuyer, package_id: ids.package })).id, ids.otherCart);
  assert.deepEqual(storage.keys(selectionPrefix).map((key) => JSON.parse(storage.getItem(key)).id), [ids.otherCart]);
  assert.deepEqual(storage.keys(tokenPrefix), []);
  const reads = calls.length;
  assert.equal((await client(storage).commerce.cart.getCurrent({ ...scopeBase, buyer: userBuyer, package_id: ids.package })).id, ids.otherCart);
  assert.deepEqual(calls.slice(reads).map((call) => call.path), [`${clientBase}/carts/${ids.otherCart}`]);

  store.records.set(ids.otherCart, { ...store.records.get(ids.otherCart), status: { type: "merged", target_cart_id: ids.thirdCart } });
  assert.equal(await client(storage).commerce.cart.getCurrent({ ...scopeBase, buyer: userBuyer, package_id: ids.package }), null);
  assert.deepEqual(storage.keys(selectionPrefix), []);
});

test("corrupt selected state reads as no selection without a network call", async (context) => {
  const storage = visitorStorage();
  const store = carts();
  const calls = recordFetch(context, (call) => store.respond(call));
  await client(storage).commerce.cart.create({ ...scopeBase, id: ids.cart, buyer: userBuyer, package_id: ids.package });
  const [key] = storage.keys(selectionPrefix);
  for (const value of ['{"version":1}', '{"version":3,"id":"cart-1"}', "not json"]) {
    storage.setItem(key, value);
    assert.equal(await client(storage).commerce.cart.getCurrent({ ...scopeBase, buyer: userBuyer, package_id: ids.package }), null);
  }
  assert.equal(calls.length, 1);
});

test("explicit creation selects a new empty cart without changing the previous cart", async (context) => {
  const storage = visitorStorage();
  const store = carts();
  const calls = recordFetch(context, (call) => store.respond(call));
  await client(storage).commerce.cart.create({ ...scopeBase, id: ids.cart, buyer: userBuyer, package_id: ids.package });
  const second = await client(storage).commerce.cart.create({ ...scopeBase, id: ids.otherCart, buyer: userBuyer, package_id: ids.package });
  assert.equal(second.cart.id, ids.otherCart);
  assert.equal(second.recovery_token, `recovery-${ids.otherCart}`);
  assert.equal((await client(storage).commerce.cart.getCurrent({ ...scopeBase, buyer: userBuyer, package_id: ids.package })).id, ids.otherCart);
  assert.equal(calls.filter((call) => call.method === "POST").length, 2);
  assert.ok(calls.every((call) => ["GET", "POST"].includes(call.method)));
});

test("forget drops the selection and its token without a request", async (context) => {
  const storage = visitorStorage();
  const store = carts();
  const calls = recordFetch(context, (call) => store.respond(call));
  const arky = client(storage);
  await arky.commerce.cart.create({ ...scopeBase, id: ids.cart, buyer: userBuyer, package_id: ids.package });
  arky.commerce.cart.forget({ ...scopeBase, buyer: userBuyer, package_id: ids.package });
  assert.deepEqual(storage.keys(selectionPrefix), []);
  assert.deepEqual(storage.keys(tokenPrefix), []);
  assert.equal(await arky.commerce.cart.getCurrent({ ...scopeBase, buyer: userBuyer, package_id: ids.package }), null);
  assert.equal(calls.length, 1);
});

test("caller-supplied query params and cart credentials never reach the URL and cannot replace the stored token", async (context) => {
  const storage = visitorStorage();
  const store = carts();
  const calls = recordFetch(context, (call) => store.respond(call));
  await client(storage).commerce.cart.create({ ...scopeBase, id: ids.cart, buyer: userBuyer, package_id: ids.package });
  const options = {
    params: { token: "secret-a", cart_token: "secret-b", Token: "secret-c", include: "summary" },
    headers: { "X-Arky-Cart-Token": "caller-cannot-override", "x-arky-cart-token": "caller-cannot-override" },
  };
  await client(storage).commerce.cart.getCurrent({ ...scopeBase, buyer: userBuyer, package_id: ids.package }, options);
  await client(storage).commerce.cart.get({ tenant_id: ids.tenant, id: ids.cart }, options);
  for (const call of calls.slice(1)) {
    assert.equal(call.path, `${clientBase}/carts/${ids.cart}`);
    assert.deepEqual(call.query, {});
    assert.equal(call.href.includes("secret"), false);
    assert.equal(call.headers.get("x-arky-cart-token"), `recovery-${ids.cart}`);
  }
});

test("a failed selection save throws and the retry under the same id selects the existing cart", async (context) => {
  const storage = visitorStorage();
  let first = true;
  const calls = recordFetch(context, (call) => {
    if (call.method === "POST") {
      const cart = cartRecord({ id: call.body.id });
      const answer = first ? created(cart) : { type: "existing", cart };
      first = false;
      return answer;
    }
    return cartRecord();
  });
  const write = storage.setItem.bind(storage);
  storage.setItem = (key, value) => {
    if (key.startsWith("arky:")) throw new Error("storage full");
    write(key, value);
  };
  await assert.rejects(client(storage).commerce.cart.create({ ...scopeBase, id: ids.cart, buyer: userBuyer, package_id: ids.package }), /selection could not be saved; retry with the same cart id/);
  storage.setItem = write;
  const retried = await client(storage).commerce.cart.create({ ...scopeBase, id: ids.cart, buyer: userBuyer, package_id: ids.package });
  assert.equal(retried.type, "existing");
  assert.deepEqual(calls.filter((call) => call.method === "POST").map((call) => call.body.id), [ids.cart, ids.cart]);
  assert.equal((await client(storage).commerce.cart.getCurrent({ ...scopeBase, buyer: userBuyer, package_id: ids.package })).id, ids.cart);
});

test("cart ids are the app's: creation and reorder refuse a missing or non-canonical id before any request", async (context) => {
  const calls = recordFetch(context, () => { throw new Error("no request expected"); });
  const arky = client(visitorStorage());
  for (const id of [undefined, "", "cart-1", ids.cart.toUpperCase()]) {
    await assert.rejects(async () => arky.commerce.cart.create({ ...scopeBase, id, buyer: userBuyer, package_id: ids.package }), TypeError);
    await assert.rejects(async () => arky.commerce.cart.reorder({ ...scopeBase, id, order_id: ids.order, buyer: userBuyer, package_id: ids.package }), TypeError);
  }
  for (const package_id of [undefined, "", "public", ids.package.toUpperCase()]) {
    await assert.rejects(async () => arky.commerce.cart.reorder({ ...scopeBase, id: ids.otherCart, order_id: ids.order, buyer: userBuyer, package_id }), /package id/);
  }
  assert.equal(calls.length, 0);
});

test("a visitor who signs in as an existing user lands on the cart the server merged their guest cart into", async (context) => {
  const storage = visitorStorage(ids.user, ids.session);
  const guestLine = { type: "product", id: ids.line, variant_id: ids.variant, quantity: 1, form_submission_id: null, price: { package_id: ids.package, package_item_id: ids.packageItem, price_id: ids.price } };
  const store = carts();
  const target = cartRecord({ id: ids.otherCart, identity_id: ids.otherUser, line_items: [guestLine] });
  const calls = recordFetch(context, (call) => {
    if (call.path === `${clientBase}/carts/${ids.cart}/product-items`) {
      const cart = { ...store.records.get(ids.cart), line_items: [guestLine], updated_at: 2 };
      store.records.set(ids.cart, cart);
      return cart;
    }
    if (call.path === `${authBase}/code`) return { session_id: call.body.session_id, code_expires_at: 2 };
    if (call.path === `${authBase}/verify`) {
      store.records.set(ids.cart, { ...store.records.get(ids.cart), status: { type: "merged", target_cart_id: ids.otherCart } });
      store.records.set(ids.otherCart, target);
      return { type: "signed_in", token: authToken(ids.otherUser, call.body.session_id) };
    }
    if (call.path === mePath) return signedInMe(ids.otherUser, ids.otherSession);
    if (call.path === "/v1/auth/logout") return true;
    return store.respond(call);
  });
  const arky = client(storage);
  await arky.commerce.cart.create({ ...scopeBase, id: ids.cart, buyer: userBuyer, package_id: ids.package });
  await arky.commerce.cart.addProduct({ tenant_id: ids.tenant, id: ids.cart, expected_updated_at: 1, product: { id: ids.line, variant_id: ids.variant, quantity: 1, price: { package_id: ids.package, package_item_id: ids.packageItem, price_id: ids.price } } });
  await arky.identity.requestCode({ tenant_id: ids.tenant, channel: { type: "email", email: "buyer@example.test", language: "en" } });
  await arky.identity.verify({ tenant_id: ids.tenant, code: "123456" });
  assert.equal(arky.session.identity_id, ids.otherUser);
  const signInLinks = storage.keys("arky:cart-sign-in:v1:");
  assert.equal(signInLinks.length, 1);
  assert.ok(signInLinks[0].endsWith(`:${ids.otherUser}`));
  assert.deepEqual(JSON.parse(storage.getItem(signInLinks[0])), { version: 1, from_identity_id: ids.user });

  const before = calls.length;
  const landed = await arky.commerce.cart.getCurrent({ ...scopeBase, buyer: userBuyer, package_id: ids.package });
  assert.deepEqual(landed, target);
  assert.deepEqual(calls.slice(before).map((call) => [call.method, call.path, call.headers.get("x-arky-cart-token")]), [
    ["GET", `${clientBase}/carts/${ids.cart}`, `recovery-${ids.cart}`],
    ["GET", `${clientBase}/carts/${ids.otherCart}`, null],
  ]);
  const selected = storage.keys(selectionPrefix);
  assert.equal(selected.length, 1);
  assert.ok(selected[0].includes(`:${ids.otherUser}:`));
  assert.deepEqual(JSON.parse(storage.getItem(selected[0])), { version: 3, id: ids.otherCart });
  assert.deepEqual(storage.keys(tokenPrefix), []);

  const again = calls.length;
  assert.deepEqual(await arky.commerce.cart.getCurrent({ ...scopeBase, buyer: userBuyer, package_id: ids.package }), target);
  assert.deepEqual(calls.slice(again).map((call) => call.path), [`${clientBase}/carts/${ids.otherCart}`]);

  await arky.identity.logout();
  assert.equal(arky.session, null);
  const afterLogout = calls.length;
  assert.equal(await arky.commerce.cart.getCurrent({ ...scopeBase, buyer: userBuyer, package_id: ids.package }), null);
  assert.deepEqual(calls.slice(afterLogout).map((call) => call.path), []);
});

test("an explicit new cart after sign-in is kept instead of being replaced by a later follow", async (context) => {
  const storage = visitorStorage(ids.user, ids.session);
  const store = carts();
  const calls = recordFetch(context, (call) => {
    if (call.path === `${authBase}/code`) return { session_id: call.body.session_id, code_expires_at: 2 };
    if (call.path === `${authBase}/verify`) {
      store.records.set(ids.cart, { ...store.records.get(ids.cart), status: { type: "merged", target_cart_id: ids.otherCart } });
      store.records.set(ids.otherCart, cartRecord({ id: ids.otherCart, identity_id: ids.otherUser }));
      return { type: "signed_in", token: authToken(ids.otherUser, call.body.session_id) };
    }
    if (call.path === mePath) return signedInMe(ids.otherUser, ids.otherSession);
    if (call.method === "POST" && call.path === `${clientBase}/carts`) {
      const cart = cartRecord({ id: call.body.id, identity_id: call.body.id === ids.cart ? ids.user : ids.otherUser });
      store.records.set(cart.id, cart);
      return created(cart);
    }
    return store.respond(call);
  });
  const arky = client(storage);
  await arky.commerce.cart.create({ ...scopeBase, id: ids.cart, buyer: userBuyer, package_id: ids.package });
  await arky.identity.requestCode({ tenant_id: ids.tenant, channel: { type: "email", email: "buyer@example.test", language: "en" } });
  await arky.identity.verify({ tenant_id: ids.tenant, code: "123456" });
  await arky.commerce.cart.create({ ...scopeBase, id: ids.thirdCart, buyer: userBuyer, package_id: ids.package });
  const before = calls.length;
  assert.equal((await arky.commerce.cart.getCurrent({ ...scopeBase, buyer: userBuyer, package_id: ids.package })).id, ids.thirdCart);
  assert.deepEqual(calls.slice(before).map((call) => call.path), [`${clientBase}/carts/${ids.thirdCart}`]);
  assert.deepEqual(storage.keys(selectionPrefix).map((key) => JSON.parse(storage.getItem(key)).id), [ids.thirdCart]);
});

test("a merged guest cart is never followed into a cart the signed-in user does not own", async (context) => {
  const storage = visitorStorage(ids.user, ids.session);
  const store = carts();
  recordFetch(context, (call) => {
    if (call.path === `${authBase}/code`) return { session_id: call.body.session_id, code_expires_at: 2 };
    if (call.path === `${authBase}/verify`) {
      store.records.set(ids.cart, { ...store.records.get(ids.cart), status: { type: "merged", target_cart_id: ids.otherCart } });
      store.records.set(ids.otherCart, cartRecord({ id: ids.otherCart, identity_id: ids.thirdCart }));
      return { type: "signed_in", token: authToken(ids.otherUser, call.body.session_id) };
    }
    if (call.path === mePath) return signedInMe(ids.otherUser, ids.otherSession);
    return store.respond(call);
  });
  const arky = client(storage);
  await arky.commerce.cart.create({ ...scopeBase, id: ids.cart, buyer: userBuyer, package_id: ids.package });
  await arky.identity.requestCode({ tenant_id: ids.tenant, channel: { type: "email", email: "buyer@example.test", language: "en" } });
  await arky.identity.verify({ tenant_id: ids.tenant, code: "123456" });
  assert.equal(await arky.commerce.cart.getCurrent({ ...scopeBase, buyer: userBuyer, package_id: ids.package }), null);
  assert.deepEqual(storage.keys(selectionPrefix), []);
  assert.deepEqual(storage.keys(tokenPrefix), []);
});

test("a reordered cart is built in the package the reorder names, becomes its selection and survives a reload", async (context) => {
  const storage = visitorStorage();
  const reordered = cartRecord({ id: ids.otherCart, package_id: ids.otherPackage, origin: { type: "reorder", session_id: ids.session, order_id: ids.order } });
  const leftOut = [{ order_line_item_id: ids.line, variant_id: ids.variant, quantity: 1 }];
  const calls = recordFetch(context, (call) => {
    if (call.path === `${clientBase}/carts/reorder`) return { cart: created(reordered, "reorder-token"), left_out: leftOut };
    return reordered;
  });
  const answer = await client(storage).commerce.cart.reorder({ ...scopeBase, id: ids.otherCart, order_id: ids.order, buyer: userBuyer, package_id: ids.otherPackage });
  assert.deepEqual(answer, { cart: created(reordered, "reorder-token"), left_out: leftOut });
  assert.deepEqual(calls[0].query, { sales_channel_id: ids.channel, market_id: ids.market });
  assert.deepEqual(calls[0].body, { id: ids.otherCart, order_id: ids.order, buyer: userBuyer, package_id: ids.otherPackage, market_id: ids.market });
  const [key] = storage.keys(selectionPrefix);
  assert.ok(key.endsWith(`:identity:${ids.otherPackage}`));
  const reloaded = await client(storage).commerce.cart.getCurrent({ ...scopeBase, buyer: userBuyer, package_id: ids.otherPackage });
  assert.equal(reloaded.id, ids.otherCart);
  assert.equal(calls[1].headers.get("x-arky-cart-token"), "reorder-token");
  assert.equal(await client(storage).commerce.cart.getCurrent({ ...scopeBase, buyer: userBuyer, package_id: ids.package }), null);
});

test("a reorder that answers another cart, another user's cart or a cart in another package is never selected", async (context) => {
  for (const [cart, message] of [
    [cartRecord({ id: ids.thirdCart }), /reorder returned a different cart/],
    [cartRecord({ id: ids.otherCart, identity_id: ids.otherUser }), /does not belong/],
    [cartRecord({ id: ids.otherCart, package_id: ids.otherPackage }), /different package/],
    [cartRecord({ id: ids.otherCart, market_id: ids.tenant }), /different market/],
  ]) {
    const storage = visitorStorage();
    recordFetch(context, () => ({ cart: created(cart), left_out: [] }));
    await assert.rejects(client(storage).commerce.cart.reorder({ ...scopeBase, id: ids.otherCart, order_id: ids.order, buyer: userBuyer, package_id: ids.package }), message);
    assert.deepEqual(storage.keys(selectionPrefix), []);
    assert.deepEqual(storage.keys(tokenPrefix), []);
  }
});

test("selection needs request-local storage: a server-side client cannot create or reorder, and with no session reads no selection", async (context) => {
  const calls = recordFetch(context, () => { throw new Error("no request expected"); });
  const serverSide = createClient({ ...fixedIdFactories, apiUrl });
  await assert.rejects(serverSide.commerce.cart.create({ ...scopeBase, id: ids.cart, buyer: userBuyer, package_id: ids.package }), /request-local sessionStorage/);
  await assert.rejects(serverSide.commerce.cart.reorder({ ...scopeBase, id: ids.cart, order_id: ids.order, buyer: userBuyer, package_id: ids.package }), /request-local sessionStorage/);
  assert.equal(await serverSide.commerce.cart.getCurrent({ ...scopeBase, package_id: ids.package }), null);
  assert.equal(calls.length, 0);
});
