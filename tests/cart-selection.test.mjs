import assert from "node:assert/strict";
import test from "node:test";
import { CartError, createArky } from "../dist/index.js";
import {
  apiUrl,
  cartRecord,
  authToken,
  fixedIdFactories,
  ids,
  otherStorefrontIdentity,
  recordFetch,
  signedInUser,
  visitorStorage,
} from "./helpers/arky-fixtures.mjs";

const clientBase = `/v1/spaces/${ids.space}`;
const mePath = "/v1/identities/me";
const authBase = `/v1/spaces/${ids.space}/auth`;
const userBuyer = { type: "identity" };
const scopeBase = { space_id: ids.space, sales_channel_id: ids.channel, market_id: ids.market };
const locationA = { type: "company_location", company_location_id: ids.companyLocation, purchase_order: { type: "none" } };
const locationB = { ...locationA, company_location_id: ids.otherCompanyLocation };
const companyBuyer = { type: "company", company_id: ids.company, purchase_order: { type: "none" } };
const locationChoice = { type: "company_location_selection", company_id: ids.company, purchase_order: { type: "none" } };
const otherCompanyId = "0d1e2f3a-4b5c-4d6e-8f70-81a2b3c4d5e6";
const selectionPrefix = "arky:selected-cart:v3:";
const tokenPrefix = "arky:cart-token:v1:";

function client(storage, options = {}) {
  return createArky({ ...fixedIdFactories, apiUrl, sessionStorage: storage, ...options });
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
        const cart = cartRecord({ id: call.body.id, party: call.body.party });
        records.set(cart.id, cart);
        return created(cart);
      }
      if (call.method === "GET" && call.path === `${clientBase}/carts/open`) {
        return { carts: [] };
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
  const result = await client(storage).commerce.cart.create({ ...scopeBase, id: ids.cart, party: userBuyer });
  assert.equal(result.type, "created");
  assert.deepEqual(calls[0].query, { sales_channel_id: ids.channel, market_id: ids.market });
  assert.deepEqual(calls[0].body, { id: ids.cart, party: userBuyer, market_id: ids.market, place_of_sale: { type: "none" } });
  const [selectionKey] = storage.keys(selectionPrefix);
  assert.ok(selectionKey.endsWith(`:${ids.user}:${ids.market}:identity`));
  assert.equal(selectionKey.includes("[object Object]"), false);
  assert.deepEqual(JSON.parse(storage.getItem(selectionKey)), { version: 3, id: ids.cart });
  assert.deepEqual(storage.keys(tokenPrefix).map((key) => storage.getItem(key)), [`recovery-${ids.cart}`]);
  assert.equal(storage.getItem(selectionKey).includes("recovery"), false);
  const reloaded = await client(storage).commerce.cart.getCurrent({ ...scopeBase, party: userBuyer });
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
  assert.equal(await client(visitorStorage()).commerce.cart.getCurrent({ ...scopeBase, party: userBuyer }), null);
  assert.equal(await client(visitorStorage()).commerce.cart.getCurrent({ space_id: ids.space, sales_channel_id: ids.channel }), null);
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
    await client(storage).commerce.cart.create({ ...scopeBase, id: ids.cart, party: userBuyer });
    gone = true;
    assert.equal(await client(storage).commerce.cart.getCurrent({ ...scopeBase, party: userBuyer }), null);
    assert.deepEqual(storage.keys(selectionPrefix), []);
    assert.deepEqual(storage.keys(tokenPrefix), []);
    assert.equal(await client(storage).commerce.cart.getCurrent({ ...scopeBase, party: userBuyer }), null);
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
  await client(storage).commerce.cart.create({ ...scopeBase, id: ids.cart, party: userBuyer });
  const kept = [...storage.values].filter(([key]) => key.startsWith("arky:"));
  failing = true;
  await assert.rejects(client(storage).commerce.cart.getCurrent({ ...scopeBase, party: userBuyer }), (error) => error.statusCode === 503);
  assert.deepEqual([...storage.values].filter(([key]) => key.startsWith("arky:")), kept);
  failing = false;
  assert.equal((await client(storage).commerce.cart.getCurrent({ ...scopeBase, party: userBuyer })).id, ids.cart);
  assert.equal(calls.filter((call) => call.method === "POST").length, 1);
});

test("each company location, the company, the location choice and the user buyer keep their own selected cart through reload", async (context) => {
  const storage = visitorStorage();
  const store = carts();
  const calls = recordFetch(context, (call) => store.respond(call));
  const choices = [
    [ids.cart, { ...scopeBase, party: locationA }],
    [ids.otherCart, { ...scopeBase, party: locationB }],
    [ids.thirdCart, { ...scopeBase, party: userBuyer }],
    [ids.otherOrder, { ...scopeBase, party: companyBuyer }],
    [ids.payment, { ...scopeBase, party: locationChoice }],
  ];
  for (const [id, params] of choices) await client(storage).commerce.cart.create({ id, ...params });
  for (const [id, params] of choices) assert.equal((await client(storage).commerce.cart.getCurrent(params)).id, id);
  assert.deepEqual(calls.filter((call) => call.method === "POST").map((call) => call.body.party), choices.map(([, params]) => params.party));
  assert.equal(storage.keys(selectionPrefix).length, 5);
  assert.equal(storage.keys(tokenPrefix).length, 5);
});

test("the selection belongs to the market and the space and sales channel it was made in", async (context) => {
  const storage = visitorStorage();
  const store = carts();
  const calls = recordFetch(context, (call) => store.respond(call));
  await client(storage).commerce.cart.create({ ...scopeBase, id: ids.cart, party: userBuyer });
  assert.equal(await client(storage).commerce.cart.getCurrent({ ...scopeBase, market_id: ids.otherSpace, party: userBuyer }), null);
  assert.equal(await client(storage).commerce.cart.getCurrent({ space_id: otherStorefrontIdentity.spaceId, sales_channel_id: otherStorefrontIdentity.salesChannelId, market_id: ids.market, party: userBuyer }), null);
  assert.equal(calls.length, 1);
  assert.equal((await client(storage).commerce.cart.getCurrent({ ...scopeBase, party: userBuyer })).id, ids.cart);
  for (const call of calls) assert.equal(call.headers.has("x-arky-sales-channel-id"), false);
});

test("a location-choice cart stays selected after its buyer picks a location, and never follows another company", async (context) => {
  const storage = visitorStorage();
  const store = carts();
  recordFetch(context, (call) => store.respond(call));
  for (const otherBuyer of [{ ...locationChoice, company_id: otherCompanyId }, companyBuyer]) {
    await client(storage).commerce.cart.create({ ...scopeBase, id: ids.cart, party: locationChoice });
    store.records.set(ids.cart, { ...store.records.get(ids.cart), party: locationA });
    assert.deepEqual((await client(storage).commerce.cart.getCurrent({ ...scopeBase, party: locationChoice })).party, locationA);
    assert.equal(await client(storage).commerce.cart.getCurrent({ ...scopeBase, party: locationA }), null);
    store.records.set(ids.cart, { ...store.records.get(ids.cart), party: otherBuyer });
    await assert.rejects(client(storage).commerce.cart.getCurrent({ ...scopeBase, party: locationChoice }), CartError);
    assert.deepEqual(storage.keys(selectionPrefix), []);
    assert.equal(await client(storage).commerce.cart.getCurrent({ ...scopeBase, party: locationChoice }), null);
  }
});

test("a selected cart whose buyer changed is refused once and its selection is released", async (context) => {
  const storage = visitorStorage();
  const store = carts();
  const calls = recordFetch(context, (call) => store.respond(call));
  for (const [changed, refusal] of [
    [{ party: locationB }, CartError],
    [{ party: { type: "company", company_id: ids.company, purchase_order: { type: "none" } } }, CartError],
  ]) {
    await client(storage).commerce.cart.create({ ...scopeBase, id: ids.cart, party: locationA });
    store.records.set(ids.cart, { ...store.records.get(ids.cart), ...changed });
    await assert.rejects(client(storage).commerce.cart.getCurrent({ ...scopeBase, party: locationA }), refusal);
    assert.deepEqual(storage.keys(selectionPrefix), []);
    assert.deepEqual(storage.keys(tokenPrefix), []);
    assert.equal(await client(storage).commerce.cart.getCurrent({ ...scopeBase, party: locationA }), null);
  }
  assert.equal(calls.filter((call) => call.method === "POST").length, 2);
});

test("a_cart_of_another_market_is_released", async (context) => {
  const storage = visitorStorage();
  const store = carts();
  const calls = recordFetch(context, (call) => store.respond(call));
  await client(storage).commerce.cart.create({ ...scopeBase, id: ids.cart, party: userBuyer });
  store.records.set(ids.cart, { ...store.records.get(ids.cart), market_id: ids.otherSpace });
  assert.equal(await client(storage).commerce.cart.getCurrent({ ...scopeBase, party: userBuyer }), null);
  assert.deepEqual(storage.keys(selectionPrefix), []);
  assert.deepEqual(storage.keys(tokenPrefix), []);
  assert.equal(await client(storage).commerce.cart.getCurrent({ ...scopeBase, party: userBuyer }), null);
  assert.deepEqual(calls.map((call) => [call.method, call.path]), [
    ["POST", `${clientBase}/carts`],
    ["GET", `${clientBase}/carts/${ids.cart}`],
  ]);
});

test("a created cart for another user or buyer, or with another id, is never selected", async (context) => {
  for (const [answer, message] of [
    [cartRecord({ identity_id: ids.otherUser }), /does not belong/],
    [cartRecord({ party: locationA }), /does not belong/],
    [cartRecord({ party: companyBuyer }), /does not belong/],
    [cartRecord({ id: ids.otherCart }), /returned a different cart/],
  ]) {
    const storage = visitorStorage();
    recordFetch(context, () => created(answer));
    await assert.rejects(client(storage).commerce.cart.create({ ...scopeBase, id: ids.cart, party: userBuyer }), message);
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
    await client(storage).commerce.cart.create({ ...scopeBase, id: ids.cart, party: userBuyer });
    store.records.set(ids.cart, { ...store.records.get(ids.cart), status });
    assert.equal(await client(storage).commerce.cart.getCurrent({ ...scopeBase, party: userBuyer }), null);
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
    await client(storage).commerce.cart.create({ ...scopeBase, id: ids.cart, party: userBuyer });
    store.records.set(ids.cart, { ...store.records.get(ids.cart), status });
    assert.deepEqual((await client(storage).commerce.cart.getCurrent({ ...scopeBase, party: userBuyer })).status, status);
    assert.equal(storage.keys(selectionPrefix).length, 1);
  });
}

test("the user's own merged cart is followed to its target of the same user, and dropped when the target is another user's", async (context) => {
  const storage = visitorStorage();
  const store = carts();
  const calls = recordFetch(context, (call) => call.path.endsWith(ids.thirdCart)
    ? Response.json({ message: "Not this user's cart", status_code: 403 }, { status: 403 })
    : store.respond(call));
  await client(storage).commerce.cart.create({ ...scopeBase, id: ids.cart, party: userBuyer });
  store.records.set(ids.cart, { ...store.records.get(ids.cart), status: { type: "merged", target_cart_id: ids.otherCart } });
  store.records.set(ids.otherCart, cartRecord({ id: ids.otherCart }));
  assert.equal((await client(storage).commerce.cart.getCurrent({ ...scopeBase, party: userBuyer })).id, ids.otherCart);
  assert.deepEqual(storage.keys(selectionPrefix).map((key) => JSON.parse(storage.getItem(key)).id), [ids.otherCart]);
  assert.deepEqual(storage.keys(tokenPrefix), []);
  const reads = calls.length;
  assert.equal((await client(storage).commerce.cart.getCurrent({ ...scopeBase, party: userBuyer })).id, ids.otherCart);
  assert.deepEqual(calls.slice(reads).map((call) => call.path), [`${clientBase}/carts/${ids.otherCart}`]);

  store.records.set(ids.otherCart, { ...store.records.get(ids.otherCart), status: { type: "merged", target_cart_id: ids.thirdCart } });
  assert.equal(await client(storage).commerce.cart.getCurrent({ ...scopeBase, party: userBuyer }), null);
  assert.deepEqual(storage.keys(selectionPrefix), []);
});

test("corrupt selected state reads as no selection without a network call", async (context) => {
  const storage = visitorStorage();
  const store = carts();
  const calls = recordFetch(context, (call) => store.respond(call));
  await client(storage).commerce.cart.create({ ...scopeBase, id: ids.cart, party: userBuyer });
  const [key] = storage.keys(selectionPrefix);
  for (const value of ['{"version":1}', '{"version":3,"id":"cart-1"}', "not json"]) {
    storage.setItem(key, value);
    assert.equal(await client(storage).commerce.cart.getCurrent({ ...scopeBase, party: userBuyer }), null);
  }
  assert.equal(calls.length, 1);
});

test("explicit creation selects a new empty cart without changing the previous cart", async (context) => {
  const storage = visitorStorage();
  const store = carts();
  const calls = recordFetch(context, (call) => store.respond(call));
  await client(storage).commerce.cart.create({ ...scopeBase, id: ids.cart, party: userBuyer });
  const second = await client(storage).commerce.cart.create({ ...scopeBase, id: ids.otherCart, party: userBuyer });
  assert.equal(second.cart.id, ids.otherCart);
  assert.equal(second.recovery_token, `recovery-${ids.otherCart}`);
  assert.equal((await client(storage).commerce.cart.getCurrent({ ...scopeBase, party: userBuyer })).id, ids.otherCart);
  assert.equal(calls.filter((call) => call.method === "POST").length, 2);
  assert.ok(calls.every((call) => ["GET", "POST"].includes(call.method)));
});

test("forget drops the selection and its token without a request", async (context) => {
  const storage = visitorStorage();
  const store = carts();
  const calls = recordFetch(context, (call) => store.respond(call));
  const arky = client(storage);
  await arky.commerce.cart.create({ ...scopeBase, id: ids.cart, party: userBuyer });
  arky.commerce.cart.forget({ ...scopeBase, party: userBuyer });
  assert.deepEqual(storage.keys(selectionPrefix), []);
  assert.deepEqual(storage.keys(tokenPrefix), []);
  assert.equal(await arky.commerce.cart.getCurrent({ ...scopeBase, party: userBuyer }), null);
  assert.equal(calls.length, 1);
});

test("caller-supplied query params and cart credentials never reach the URL and cannot replace the stored token", async (context) => {
  const storage = visitorStorage();
  const store = carts();
  const calls = recordFetch(context, (call) => store.respond(call));
  await client(storage).commerce.cart.create({ ...scopeBase, id: ids.cart, party: userBuyer });
  const options = {
    params: { token: "secret-a", cart_token: "secret-b", Token: "secret-c", include: "summary" },
    headers: { "X-Arky-Cart-Token": "caller-cannot-override", "x-arky-cart-token": "caller-cannot-override" },
  };
  await client(storage).commerce.cart.getCurrent({ ...scopeBase, party: userBuyer }, options);
  await client(storage).commerce.cart.get({ space_id: ids.space, id: ids.cart }, options);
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
  await assert.rejects(client(storage).commerce.cart.create({ ...scopeBase, id: ids.cart, party: userBuyer }), /selection could not be saved; retry with the same cart id/);
  storage.setItem = write;
  const retried = await client(storage).commerce.cart.create({ ...scopeBase, id: ids.cart, party: userBuyer });
  assert.equal(retried.type, "existing");
  assert.deepEqual(calls.filter((call) => call.method === "POST").map((call) => call.body.id), [ids.cart, ids.cart]);
  assert.equal((await client(storage).commerce.cart.getCurrent({ ...scopeBase, party: userBuyer })).id, ids.cart);
});

test("cart ids are the app's: creation and reorder refuse a missing or non-canonical id before any request", async (context) => {
  const calls = recordFetch(context, () => { throw new Error("no request expected"); });
  const arky = client(visitorStorage());
  for (const id of [undefined, "", "cart-1", ids.cart.toUpperCase()]) {
    await assert.rejects(async () => arky.commerce.cart.create({ ...scopeBase, id, party: userBuyer }), TypeError);
    await assert.rejects(async () => arky.commerce.cart.reorder({ ...scopeBase, id, order_id: ids.order, party: userBuyer }), TypeError);
  }
  assert.equal(calls.length, 0);
});

test("a visitor who signs in as an existing user lands on the cart the server merged their guest cart into", async (context) => {
  const storage = visitorStorage(ids.user, ids.session);
  const guestLine = { id: ids.line, record_ids: [], type: { type: "product", price_id: ids.price, product_id: ids.product, variant_id: ids.variant, quantity: 1 } };
  const store = carts();
  const target = cartRecord({ id: ids.otherCart, identity_id: ids.otherUser, lines: [guestLine] });
  const calls = recordFetch(context, (call) => {
    if (call.path === `${clientBase}/carts/${ids.cart}/lines`) {
      const cart = { ...store.records.get(ids.cart), lines: [guestLine], updated_at: 2 };
      store.records.set(ids.cart, cart);
      return cart;
    }
    if (call.path === `${authBase}/code`) return { session_id: call.body.session_id, code_expires_at: 2 };
    if (call.path === `${authBase}/verify`) {
      store.records.set(ids.cart, { ...store.records.get(ids.cart), status: { type: "merged", target_cart_id: ids.otherCart } });
      store.records.set(ids.otherCart, target);
      return { type: "signed_in", token: authToken(ids.otherUser, call.body.session_id) };
    }
    if (call.path === mePath) return signedInUser(ids.otherUser);
    if (call.path === "/v1/auth/logout") return true;
    return store.respond(call);
  });
  const arky = client(storage);
  await arky.commerce.cart.create({ ...scopeBase, id: ids.cart, party: userBuyer });
  await arky.commerce.cart.addLine({ space_id: ids.space, id: ids.cart, expected_updated_at: 1, line: { id: ids.line, record_ids: [], type: { type: "product", price_id: ids.price, variant_id: ids.variant, quantity: 1 } } });
  await arky.auth.requestCode({ space_id: ids.space, channel: { type: "email", email: "buyer@example.test", language: "en" }, sms_only: false });
  await arky.auth.verify({ space_id: ids.space, code: "123456" });
  assert.equal(arky.session.identity_id, ids.otherUser);
  const signInLinks = storage.keys("arky:cart-sign-in:v1:");
  assert.equal(signInLinks.length, 1);
  assert.ok(signInLinks[0].endsWith(`:${ids.otherUser}`));
  assert.deepEqual(JSON.parse(storage.getItem(signInLinks[0])), { version: 1, from_identity_id: ids.user });

  const before = calls.length;
  const landed = await arky.commerce.cart.getCurrent({ ...scopeBase, party: userBuyer });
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
  assert.deepEqual(await arky.commerce.cart.getCurrent({ ...scopeBase, party: userBuyer }), target);
  assert.deepEqual(calls.slice(again).map((call) => call.path), [`${clientBase}/carts/${ids.otherCart}`]);

  await arky.auth.logout();
  assert.equal(arky.session, null);
  const afterLogout = calls.length;
  assert.equal(await arky.commerce.cart.getCurrent({ ...scopeBase, party: userBuyer }), null);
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
    if (call.path === mePath) return signedInUser(ids.otherUser);
    if (call.method === "POST" && call.path === `${clientBase}/carts`) {
      const cart = cartRecord({ id: call.body.id, identity_id: call.body.id === ids.cart ? ids.user : ids.otherUser });
      store.records.set(cart.id, cart);
      return created(cart);
    }
    return store.respond(call);
  });
  const arky = client(storage);
  await arky.commerce.cart.create({ ...scopeBase, id: ids.cart, party: userBuyer });
  await arky.auth.requestCode({ space_id: ids.space, channel: { type: "email", email: "buyer@example.test", language: "en" }, sms_only: false });
  await arky.auth.verify({ space_id: ids.space, code: "123456" });
  await arky.commerce.cart.create({ ...scopeBase, id: ids.thirdCart, party: userBuyer });
  const before = calls.length;
  assert.equal((await arky.commerce.cart.getCurrent({ ...scopeBase, party: userBuyer })).id, ids.thirdCart);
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
    if (call.path === mePath) return signedInUser(ids.otherUser);
    return store.respond(call);
  });
  const arky = client(storage);
  await arky.commerce.cart.create({ ...scopeBase, id: ids.cart, party: userBuyer });
  await arky.auth.requestCode({ space_id: ids.space, channel: { type: "email", email: "buyer@example.test", language: "en" }, sms_only: false });
  await arky.auth.verify({ space_id: ids.space, code: "123456" });
  assert.equal(await arky.commerce.cart.getCurrent({ ...scopeBase, party: userBuyer }), null);
  assert.deepEqual(storage.keys(selectionPrefix), []);
  assert.deepEqual(storage.keys(tokenPrefix), []);
});

test("a reordered cart becomes its selection and survives a reload", async (context) => {
  const storage = visitorStorage();
  const reordered = cartRecord({ id: ids.otherCart, origin: { type: "reorder", order_id: ids.order } });
  const leftOut = [{ order_line_id: ids.line, variant_id: ids.variant, quantity: 1 }];
  const calls = recordFetch(context, (call) => {
    if (call.path === `${clientBase}/carts/reorder`) return { cart: created(reordered, "reorder-token"), left_out: leftOut };
    return reordered;
  });
  const answer = await client(storage).commerce.cart.reorder({ ...scopeBase, id: ids.otherCart, order_id: ids.order, party: userBuyer });
  assert.deepEqual(answer, { cart: created(reordered, "reorder-token"), left_out: leftOut });
  assert.deepEqual(calls[0].query, { sales_channel_id: ids.channel, market_id: ids.market });
  assert.deepEqual(calls[0].body, { id: ids.otherCart, order_id: ids.order, party: userBuyer, market_id: ids.market, place_of_sale: { type: "none" } });
  const [key] = storage.keys(selectionPrefix);
  assert.ok(key.endsWith(`:${ids.market}:identity`));
  const reloaded = await client(storage).commerce.cart.getCurrent({ ...scopeBase, party: userBuyer });
  assert.equal(reloaded.id, ids.otherCart);
  assert.equal(calls[1].headers.get("x-arky-cart-token"), "reorder-token");
  assert.equal(await client(storage).commerce.cart.getCurrent({ ...scopeBase, party: locationA }), null);
});

test("a reorder that answers another cart or another user's cart is never selected", async (context) => {
  for (const [cart, message] of [
    [cartRecord({ id: ids.thirdCart }), /reorder returned a different cart/],
    [cartRecord({ id: ids.otherCart, identity_id: ids.otherUser }), /does not belong/],
    [cartRecord({ id: ids.otherCart, market_id: ids.space }), /different market/],
  ]) {
    const storage = visitorStorage();
    recordFetch(context, () => ({ cart: created(cart), left_out: [] }));
    await assert.rejects(client(storage).commerce.cart.reorder({ ...scopeBase, id: ids.otherCart, order_id: ids.order, party: userBuyer }), message);
    assert.deepEqual(storage.keys(selectionPrefix), []);
    assert.deepEqual(storage.keys(tokenPrefix), []);
  }
});

test("selection needs request-local storage: a server-side client cannot create or reorder, and with no session reads no selection", async (context) => {
  const calls = recordFetch(context, () => { throw new Error("no request expected"); });
  const serverSide = createArky({ ...fixedIdFactories, apiUrl });
  await assert.rejects(serverSide.commerce.cart.create({ ...scopeBase, id: ids.cart, party: userBuyer }), /request-local sessionStorage/);
  await assert.rejects(serverSide.commerce.cart.reorder({ ...scopeBase, id: ids.cart, order_id: ids.order, party: userBuyer }), /request-local sessionStorage/);
  assert.equal(await serverSide.commerce.cart.getCurrent({ ...scopeBase }), null);
  assert.equal(calls.length, 0);
});

test("an API token has no current cart and is told to read carts by id or by a search, before anything is sent", async (context) => {
  const calls = recordFetch(context, () => ({}));
  const desk = createArky({ apiUrl, apiToken: `arky_api_${"t".repeat(42)}A` });
  await assert.rejects(desk.commerce.cart.getCurrent({ ...scopeBase, party: userBuyer }), {
    name: "TypeError",
    message: "An API token has no current cart; read carts by id or with cart.find",
  });
  assert.equal(calls.length, 0);
});
