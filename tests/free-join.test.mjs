import assert from "node:assert/strict";
import test from "node:test";

import { initialize, SubscriptionJoinError } from "../dist/index.js";
import { ExclusiveLockManager, MemoryStorage } from "./helpers/durable-request-fixtures.mjs";
import {
  apiUrl,
  cartRecord,
  authToken,
  emailChannel,
  userRecord,
  factoryId,
  ids,
  idFactories,
  idSequence,
  installGlobal,
  placedAcceptance,
  placedOrder,
  storefrontIdentity,
  quoteRecord,
  recordFetch,
  signedInUser,
  SessionStorage,
  signedInStorage,
  visitorStorage,
} from "./helpers/arky-fixtures.mjs";

const orderToken = `arky_ot_${"J".repeat(42)}A`;
const verifiedEmail = "user@example.test";

function browser(context) {
  const storage = new MemoryStorage();
  installGlobal(context, "window", globalThis);
  installGlobal(context, "localStorage", storage);
  installGlobal(context, "navigator", { locks: new ExclusiveLockManager() });
  return storage;
}

function freeAccessOffering(overrides = {}) {
  const { prices, planType, ...rest } = overrides;
  return {
    id: ids.accessOffering,
    space_id: ids.space,
    key: "newsletter",
    ownership: "exclusive",
    status: { type: "active" },
    updated_at: 1,
    plans: [
      {
        id: ids.plan,
        key: "free",
        type: planType ?? { type: "one_time", stay: { type: "any_time" } },
        timezone: "Europe/Sarajevo",
        switches: [],
        access_id: ids.access,
        position: 0,
        access_key: "subscriber",
        product_choices: [],
        rules: [],
        prices: prices ?? [accessPrice()],
      },
    ],
    ...rest,
  };
}

function accessPrice(overrides = {}, amount = 0) {
  return {
    id: ids.price,
    level: { type: "buy", mode: { type: "instant" } },
    price_list_id: ids.priceList,
    market_id: ids.market,
    currency: "eur",
    amount,
    compare_at: { type: "none" },
    fee_tax: { type: "none" },
    position: 0,
    ...overrides,
  };
}

const clientBase = `/v1/spaces/${ids.space}`;
const groupPath = `${clientBase}/access-offerings/catalog/${ids.accessOffering}`;

function client(sessionStorage, createId = idSequence(factoryId(1), factoryId(2), ids.order)) {
  return initialize(storefrontIdentity, { ...idFactories, createId, createOrderToken: () => orderToken, apiUrl, locale: "en", market: "bih", sessionStorage });
}

function heldLine(line) {
  return {
    ...line,
    record_ids: line.record_ids ?? [],
    type: { ...line.type, access_offering_id: ids.accessOffering, access_id: ids.access, deliveries: [] },
  };
}

function quotedJoin(line_id, access_plan_id = ids.plan) {
  return {
    type: "subscription",
    line_id,
    access_offering_id: ids.accessOffering,
    access_plan_id,
    access_id: ids.access,
    occurrence: { type: "start" },
    record_ids: [],
    forms: [],
    benefits: [],
  };
}

function joinServer(context, { loseAccept = false, accessOffering = freeAccessOffering(), quotedPlan } = {}) {
  let cart = null;
  let lose = loseAccept;
  return recordFetch(context, (call) => {
    if (call.path === groupPath) return accessOffering;
    if (call.path === `${clientBase}/carts`) {
      cart ??= cartRecord({ id: call.body.id });
      return cart.lines.length ? { type: "existing", cart } : { type: "created", cart, recovery_token: "token" };
    }
    if (call.path.endsWith("/lines")) {
      cart = { ...cart, updated_at: cart.updated_at + 1, lines: [heldLine(call.body.line)] };
      return cart;
    }
    if (call.path.endsWith("/quote")) return quoteRecord({ cart_id: cart.id, totals: { subtotal: 0, delivery: 0, discount: 0, tax: 0, total: 0 }, lines: [quotedJoin(cart.lines[0].id, quotedPlan ?? cart.lines[0].type.access_plan_id)] });
    if (call.path === `${clientBase}/carts/accept`) {
      if (lose) {
        lose = false;
        cart = { ...cart, status: { type: "converted" } };
        throw new TypeError("Lost response");
      }
      return placedAcceptance({ order_id: call.body.order_id, cart_id: call.body.cart_id });
    }
    if (call.path === `${clientBase}/orders/${ids.order}`) return placedOrder({ source: { type: "session", cart_id: cart.id, identity: { type: "existing_confirmed" } } });
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  });
}

test("joinFree places one zero-price order with factory ids and refuses a visitor", async (context) => {
  const storage = browser(context);
  const calls = joinServer(context);
  await assert.rejects(client(visitorStorage()).commerce.subscription.joinFree({ access_offering_id: ids.accessOffering, access_id: ids.access, language: "en" }), (error) => {
    assert.ok(error instanceof SubscriptionJoinError);
    assert.equal(error.code, "sign_in_required");
    return true;
  });
  assert.equal(calls.length, 0);
  const result = await client(signedInStorage()).commerce.subscription.joinFree({ access_offering_id: ids.accessOffering, access_id: ids.access, language: "en" });
  assert.deepEqual(result, { type: "joined", order_id: ids.order });
  assert.deepEqual(calls.map((call) => [call.method, call.path]), [
    ["GET", groupPath],
    ["POST", `${clientBase}/carts`],
    ["POST", `${clientBase}/carts/${factoryId(1)}/lines`],
    ["POST", `${clientBase}/carts/${factoryId(1)}/quote`],
    ["POST", `${clientBase}/carts/accept`],
  ]);
  assert.deepEqual(calls[0].query, { sales_channel_id: ids.channel, market_id: ids.market });
  assert.deepEqual(calls[2].body.line, {
    id: factoryId(2),
    record_ids: [],
    type: {
      type: "subscription",
      price_id: ids.price,
      access_plan_id: ids.plan,
      target: { type: "self_party" },
      quantity: 1,
      minimum: { type: "from_plan" },
      choices: [],
      start: { type: "on_acceptance" },
      deliveries: [],
    },
  });
  assert.deepEqual(calls[1].query, { sales_channel_id: ids.channel, market_id: ids.market });
  assert.equal("sales_channel_id" in calls[1].body, false);
  assert.equal(calls[1].body.market_id, ids.market);
  assert.deepEqual(calls[3].query, { sales_channel_id: ids.channel, market_id: ids.market, language: "en" });
  assert.deepEqual(calls[3].body, {});
  assert.deepEqual(calls[4].query, { sales_channel_id: ids.channel, market_id: ids.market, language: "en" });
  const accept = calls[4].body;
  assert.equal(accept.order_id, ids.order);
  assert.equal(accept.order_token, orderToken);
  assert.deepEqual(accept.contact_email, { email: verifiedEmail, language: "en" });
  assert.deepEqual(accept.payment, { type: "free" });
  assert.equal([...storage.values.keys()].some((key) => key.startsWith("arky:pending-create:v1:")), false);
});

test("a lost sign-up answer is finished from the converted cart's order on the retry", async (context) => {
  browser(context);
  const calls = joinServer(context, { loseAccept: true });
  const api = client(signedInStorage());
  await assert.rejects(api.commerce.subscription.joinFree({ access_offering_id: ids.accessOffering, access_id: ids.access, language: "en" }), /Lost response/);
  const result = await api.commerce.subscription.joinFree({ access_offering_id: ids.accessOffering, access_id: ids.access, language: "en" });
  assert.deepEqual(result, { type: "joined", order_id: ids.order });
  const creates = calls.filter((call) => call.path === `${clientBase}/carts`);
  assert.deepEqual(creates.map((call) => call.body.id), [factoryId(1), factoryId(1)]);
  assert.equal(calls.at(-1).path, `${clientBase}/orders/${ids.order}`);
  assert.equal(calls.at(-1).headers.get("x-arky-order-token"), orderToken);
});

test("a sign-up kept for another market is dropped, so a retry there never replays the first market's cart", async (context) => {
  browser(context);
  const calls = joinServer(context, { loseAccept: true });
  const ids2 = [factoryId(1), factoryId(2), ids.order, factoryId(3), factoryId(4), ids.otherOrder];
  const api = client(signedInStorage(), idSequence(...ids2));
  await assert.rejects(api.commerce.subscription.joinFree({ access_offering_id: ids.accessOffering, access_id: ids.access, language: "en" }), /Lost response/);
  context.mock.restoreAll();
  const marketCalls = recordFetch(context, (call) => {
    if (call.path.startsWith(`${clientBase}/markets/by-key/`)) return { id: ids.otherSpace, key: "at", currency: "eur", tax_mode: "inclusive", payment_option_ids: [] };
    if (call.path === groupPath) return freeAccessOffering({ prices: [accessPrice({ market_id: ids.otherSpace })] });
    if (call.path === `${clientBase}/carts`) return { type: "created", cart: cartRecord({ id: call.body.id, market_id: call.body.market_id }), recovery_token: "token" };
    if (call.path.endsWith("/lines")) return cartRecord({ id: factoryId(3), market_id: ids.otherSpace, lines: [heldLine(call.body.line)] });
    if (call.path.endsWith("/quote")) return quoteRecord({ cart_id: factoryId(3), totals: { subtotal: 0, delivery: 0, discount: 0, tax: 0, total: 0 }, lines: [quotedJoin(factoryId(4))] });
    if (call.path === `${clientBase}/carts/accept`) return placedAcceptance({ order_id: call.body.order_id, cart_id: call.body.cart_id });
    if (call.path === `${clientBase}/orders/${ids.otherOrder}`) return placedOrder({ id: ids.otherOrder, source: { type: "session", cart_id: factoryId(3), identity: { type: "existing_confirmed" } } });
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  }, { answerMarkets: false });
  api.setContext({ market: "at" });
  assert.deepEqual(await api.commerce.subscription.joinFree({ access_offering_id: ids.accessOffering, access_id: ids.access, language: "en" }), { type: "joined", order_id: ids.otherOrder });
  const create = marketCalls.find((call) => call.path === `${clientBase}/carts`);
  assert.deepEqual(create.query, { sales_channel_id: ids.channel, market_id: ids.otherSpace });
  assert.deepEqual(create.body, { id: factoryId(3), party: { type: "identity" }, market_id: ids.otherSpace, place_of_sale: { type: "none" } });
  assert.equal(calls.filter((call) => call.path === `${clientBase}/carts`).at(-1).body.market_id, ids.market);
});

test("buying another price list cannot authorize a read-only price on the same plan", async (context) => {
  browser(context);
  const accessOffering = freeAccessOffering({ prices: [
    accessPrice({ price_list_id: ids.priceList, level: { type: "see_prices" } }),
    accessPrice({ id: ids.otherPrice, price_list_id: ids.otherPriceList }),
  ] });
  const calls = joinServer(context, { accessOffering });
  const api = client(signedInStorage());
  const request = { access_offering_id: ids.accessOffering, access_id: ids.access, access_plan_id: ids.plan, language: "en" };
  await assert.rejects(api.commerce.subscription.joinFree({ ...request, price_list_id: ids.priceList }), (error) => error instanceof SubscriptionJoinError && error.code === "not_free");
  assert.equal(calls.some((call) => call.path.endsWith("/carts")), false);
  await api.commerce.subscription.joinFree({ ...request, price_list_id: ids.otherPriceList });
  assert.equal(calls.find((call) => call.path.endsWith("/lines")).body.line.type.price_id, ids.otherPrice);
});

test("a negotiated purchase minimum requires an agreed amount and retains it on retry", async (context) => {
  browser(context);
  const accessOffering = freeAccessOffering();
  accessOffering.plans[0].rules.push({
    id: "1d3f5b7a-8e40-4c62-9f1b-3a5c7e9d2b84",
    type: {
      type: "purchase_minimum",
      amount: { type: "negotiated", min: 1000, max: 3000 },
      unit: { type: "millilitre" },
      counts: { type: "variants", variant_ids: [ids.variant] },
      scope: { type: "per_location" },
    },
  });
  const calls = joinServer(context, { accessOffering, loseAccept: true });
  const api = client(signedInStorage()).commerce.subscription;
  const input = { access_offering_id: ids.accessOffering, access_id: ids.access, language: "en" };
  for (const minimum_amount of [undefined, 999, 3001, 1000.5]) {
    await assert.rejects(api.joinFree({ ...input, minimum_amount }), /agreed purchase minimum/);
  }
  assert.ok(calls.every((call) => call.path === groupPath));
  const agreed = { ...input, minimum_amount: 2000 };
  await assert.rejects(api.joinFree(agreed), /Lost response/);
  assert.equal((await api.joinFree(agreed)).type, "joined");
  assert.deepEqual(calls.filter((call) => call.path.endsWith("/lines")).map((call) => call.body.line.type.minimum), [{ type: "negotiated", amount: 2000 }]);
});

const recurringPlanType = {
  type: "recurring",
  billing: { cadence: { interval: "month", interval_count: 1 }, length: { type: "forever" } },
  access: { type: "follows_billing" },
};

test("a recurring plan isn't a free sign-up and is refused before any cart", async (context) => {
  browser(context);
  let accessOffering = freeAccessOffering();
  const calls = recordFetch(context, (call) => {
    if (call.path === groupPath) return accessOffering;
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  });
  accessOffering = freeAccessOffering({ planType: recurringPlanType });
  await assert.rejects(client(signedInStorage()).commerce.subscription.joinFree({ access_offering_id: ids.accessOffering, access_id: ids.access, language: "en" }), (error) => error instanceof SubscriptionJoinError && error.code === "not_free");
  assert.deepEqual(calls.map((call) => call.path), [groupPath]);
});

test("a free sign-up picks the access's zero-amount one-time price and refuses a priced, recurring, or missing one", async (context) => {
  browser(context);
  const baseOffering = freeAccessOffering({ prices: [accessPrice({}, 500), accessPrice()] });
  const groupWithExtra = {
    ...baseOffering,
    plans: [
      { ...baseOffering.plans[0], access_plan_id: ids.otherOrder, type: recurringPlanType, prices: [accessPrice({ id: ids.otherPrice })] },
      baseOffering.plans[0],
    ],
  };
  const calls = joinServer(context, { accessOffering: groupWithExtra });
  assert.deepEqual(await client(signedInStorage()).commerce.subscription.joinFree({ access_offering_id: ids.accessOffering, access_id: ids.access, language: "en" }), { type: "joined", order_id: ids.order });
  const line = calls.find((call) => call.path.endsWith("/lines"));
  assert.equal(line.body.line.type.price_id, ids.price);
  assert.equal(line.body.line.type.access_plan_id, ids.plan);
  for (const derived of ["access_offering_id", "access_id"]) assert.equal(derived in line.body.line.type, false, derived);
  for (const planOverrides of [
    { prices: [accessPrice({}, 500)] },
    { prices: [accessPrice({ level: { type: "see_prices" } })] },
    { prices: [accessPrice({ level: { type: "browse" } })] },
    { planType: recurringPlanType },
    { prices: [] },
  ]) {
    context.mock.restoreAll();
    const refusedCalls = joinServer(context, { accessOffering: freeAccessOffering(planOverrides) });
    await assert.rejects(client(signedInStorage()).commerce.subscription.joinFree({ access_offering_id: ids.accessOffering, access_id: ids.access, language: "en" }), (error) => error instanceof SubscriptionJoinError && error.code === "not_free");
    assert.equal(refusedCalls.some((call) => call.path === `${clientBase}/carts`), false);
  }
});

const authBase = `/v1/spaces/${ids.space}/auth`;
const phone = { type: "phone", number: "+38761222333", language: "bs", since: 1_700_000_000_000, last_used_at: 1_700_000_000_000, alerts: false };

function signedInWith(signedIn, channels) {
  const identity = userRecord(ids.user);
  identity.type.channels = channels;
  return new SessionStorage(
    JSON.stringify({
      version: 10,
      session: { type: "signed_in", token: authToken(ids.user, ids.session), signed_in_with: signedIn, identity },
    }),
  );
}

test("newsletter.requestCode skips a code for the signed-in address and never calls logout when requesting for another email", async (context) => {
  browser(context);
  const calls = recordFetch(context, (call) => {
    if (call.path === `${authBase}/code`) return { session_id: call.body.session_id, code_expires_at: 2 };
    throw new Error(`Unexpected request ${call.path}`);
  });
  const api = initialize(storefrontIdentity, {
    ...idFactories,
    createId: idSequence(factoryId(4)),
    apiUrl,
    locale: "en",
    sessionStorage: signedInStorage(),
  });
  assert.deepEqual(await api.newsletter.requestCode({ contact: { email: " User@Example.test ", language: "en" } }), { type: "verified" });
  assert.equal(calls.length, 0);
  assert.deepEqual(await api.newsletter.requestCode({ contact: { email: "reader@example.test", language: "en" } }), { type: "code_sent" });
  assert.deepEqual(calls.map((call) => call.path), [`${authBase}/code`]);
  assert.deepEqual(calls[0].body, { session_id: ids.otherSession, channel: { type: "email", email: "reader@example.test", language: "en" }, sms_only: false });
  assert.equal(Object.hasOwn(calls[0].body, "sms_only"), true);
  assert.equal(calls[0].body.sms_only, false);
});

test("newsletter.requestCode skips the code for a phone sign-in's own verified email and keeps that sign-in", async (context) => {
  browser(context);
  const calls = recordFetch(context, (call) => {
    throw new Error(`Unexpected request ${call.path}`);
  });
  const api = client(signedInWith({ type: "phone", number: phone.number }, [phone, emailChannel("reader@example.test", "bs")]));
  assert.deepEqual(await api.newsletter.requestCode({ contact: { email: " Reader@Example.test ", language: "en" } }), { type: "verified" });
  assert.equal(calls.length, 0);
  assert.deepEqual(api.session.get().signed_in_with, { type: "phone", number: phone.number });
});

test("newsletter.join verifies the code, checks the address and joins in the caller's language, not the verified channel's", async (context) => {
  browser(context);
  let joined = false;
  const calls = recordFetch(context, (call) => {
    if (call.path === `${authBase}/code`) return { session_id: call.body.session_id, code_expires_at: 2 };
    if (call.path === `${authBase}/verify`) return { type: "signed_in", token: authToken(ids.user, call.body.session_id) };
    if (call.path === "/v1/identities/me") return signedInUser(ids.user, verifiedEmail);
    if (call.path === groupPath) return freeAccessOffering();
    if (call.path === `${clientBase}/carts`) return { type: "created", cart: cartRecord({ id: call.body.id }), recovery_token: "token" };
    if (call.path.endsWith("/lines")) return cartRecord({ id: factoryId(1), updated_at: 2, lines: [heldLine(call.body.line)] });
    if (call.path.endsWith("/quote")) return quoteRecord({ cart_id: factoryId(1), totals: { subtotal: 0, delivery: 0, discount: 0, tax: 0, total: 0 }, lines: [quotedJoin(factoryId(2))] });
    if (call.path === `${clientBase}/carts/accept`) {
      joined = true;
      return placedAcceptance({ order_id: call.body.order_id, cart_id: call.body.cart_id });
    }
    throw new Error(`Unexpected request ${call.path}`);
  });
  const api = client(visitorStorage(ids.user, ids.session));
  await assert.rejects(api.newsletter.join({ email: verifiedEmail, access_offering_id: ids.accessOffering, access_id: ids.access, language: "en" }), (error) => error instanceof SubscriptionJoinError && error.code === "sign_in_required");
  await api.newsletter.requestCode({ contact: { email: verifiedEmail, language: "en" } });
  await assert.rejects(api.newsletter.join({ email: "other@example.test", code: "123456", access_offering_id: ids.accessOffering, access_id: ids.access, language: "en" }), (error) => error instanceof SubscriptionJoinError && error.code === "email_mismatch");
  assert.equal(joined, false);
  assert.deepEqual(await api.newsletter.join({ email: verifiedEmail, code: "123456", access_offering_id: ids.accessOffering, access_id: ids.access, language: "bs" }), { type: "joined", order_id: ids.order });
  assert.deepEqual(api.session.get().signed_in_with, { type: "email", email: verifiedEmail });
  const accept = calls.find((call) => call.path === `${clientBase}/carts/accept`);
  assert.deepEqual(accept.body.contact_email, { email: verifiedEmail, language: "bs" });
});

function signedInWithLanguage(language) {
  return signedInWith({ type: "email", email: verifiedEmail }, [emailChannel(verifiedEmail, language)]);
}

test("a free sign-up names the Order contact in the caller's language, not the language the verified channel saved", async (context) => {
  browser(context);
  const calls = joinServer(context);
  const result = await client(signedInWithLanguage("fr")).commerce.subscription.joinFree({ access_offering_id: ids.accessOffering, access_id: ids.access, language: "bs" });
  assert.deepEqual(result, { type: "joined", order_id: ids.order });
  const accept = calls.find((call) => call.path === `${clientBase}/carts/accept`);
  assert.deepEqual(accept.body.contact_email, { email: verifiedEmail, language: "bs" });
});

test("a free join needs a sign-in by a verified email, so a phone sign-in or an unverified email joins nothing", async (context) => {
  browser(context);
  const calls = joinServer(context);
  const byPhone = signedInWith({ type: "phone", number: phone.number }, [phone]);
  const unverified = signedInWith({ type: "email", email: verifiedEmail }, [{ type: "unverified_email", email: verifiedEmail, language: "en" }]);
  for (const storage of [byPhone, unverified]) {
    await assert.rejects(client(storage).commerce.subscription.joinFree({ access_offering_id: ids.accessOffering, access_id: ids.access, language: "en" }), (error) => {
      assert.ok(error instanceof SubscriptionJoinError);
      assert.equal(error.code, "sign_in_required");
      return true;
    });
  }
  assert.equal(calls.length, 0);
});

test("joining one of two free plans for the same access requires the exact choice", async (context) => {
  browser(context);
  const group = freeAccessOffering();
  group.plans.push({ ...group.plans[0], id: ids.otherOrder, prices: [accessPrice({ id: ids.otherPrice })] });
  const calls = joinServer(context, { accessOffering: group });
  const api = client(signedInStorage());
  const params = { access_offering_id: ids.accessOffering, access_id: ids.access, language: "en" };
  await assert.rejects(api.commerce.subscription.joinFree(params), (error) => error instanceof SubscriptionJoinError && error.code === "not_free");
  assert.equal(calls.some((call) => call.path.endsWith("/carts")), false);
  await api.commerce.subscription.joinFree({ ...params, access_plan_id: ids.otherOrder });
  const chosen = calls.find((call) => call.path.endsWith("/lines")).body.line;
  assert.equal(chosen.type.access_plan_id, ids.otherOrder);
  assert.equal(chosen.type.price_id, ids.otherPrice);
});

test("retrying a lost free sign-up still reads the accepted order after the offering changes", async (context) => {
  browser(context);
  const accessOffering = freeAccessOffering();
  const calls = joinServer(context, { loseAccept: true, accessOffering });
  const api = client(signedInStorage());
  const request = { access_offering_id: ids.accessOffering, access_id: ids.access, language: "en" };
  await assert.rejects(api.commerce.subscription.joinFree(request), /Lost response/);
  accessOffering.plans[0].id = ids.otherOrder;
  accessOffering.plans[0].prices = [accessPrice({ id: ids.otherPrice })];
  assert.deepEqual(await api.commerce.subscription.joinFree(request), { type: "joined", order_id: ids.order });
  assert.equal(calls.filter((call) => call.path.endsWith("/lines")).length, 1);
  assert.equal(calls.filter((call) => call.path.endsWith("/carts/accept")).length, 1);
});

test("a free quote for a different plan granting the same access is never accepted", async (context) => {
  browser(context);
  const calls = joinServer(context, { quotedPlan: ids.otherOrder });
  const api = client(signedInStorage());
  const request = { access_offering_id: ids.accessOffering, access_id: ids.access, access_plan_id: ids.plan, language: "en" };
  await assert.rejects(api.commerce.subscription.joinFree(request), (error) => error instanceof SubscriptionJoinError && error.code === "not_free");
  assert.equal(calls.some((call) => call.path.endsWith("/carts/accept")), false);
});
