import assert from "node:assert/strict";
import test from "node:test";

import { initialize, SubscriptionJoinError } from "../dist/client.js";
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

function freeRoleGroup(overrides = {}) {
  const { prices, ...rest } = overrides;
  return {
    id: ids.roleGroup,
    tenant_id: ids.tenant,
    key: "newsletter",
    fields: [],
    renewal: { type: "one_time_only" },
    switches: { type: "enabled" },
    status: { type: "active" },
    updated_at: 1,
    roles: [
      {
        id: ids.role,
        role_group_position: 0,
        key: "subscriber",
        fields: [],
        permissions: [],
        prices: prices ?? [rolePrice()],
      },
    ],
    ...rest,
  };
}

function rolePrice(overrides = {}, amount = 0) {
  return {
    id: ids.price,
    tier: "default",
    market_id: ids.market,
    currency: "eur",
    amount,
    compare_at: { type: "none" },
    billing: { type: "never" },
    stay: { type: "any_time" },
    fee_tax: { type: "none" },
    position: 0,
    ...overrides,
  };
}

const clientBase = `/v1/client/tenants/${ids.tenant}`;
const groupPath = `${clientBase}/role-groups/${ids.roleGroup}`;

function client(sessionStorage, createId = idSequence(factoryId(1), factoryId(2), ids.order)) {
  return initialize(storefrontIdentity, { ...idFactories, createId, createOrderToken: () => orderToken, apiUrl, locale: "en", market: "bih", sessionStorage });
}

function joinServer(context, { loseAccept = false, roleGroup = freeRoleGroup() } = {}) {
  let cart = null;
  let lose = loseAccept;
  return recordFetch(context, (call) => {
    if (call.path === groupPath) return roleGroup;
    if (call.path === `${clientBase}/carts`) {
      cart ??= cartRecord({ id: call.body.id });
      return cart.line_items.length ? { type: "existing", cart } : { type: "created", cart, recovery_token: "token" };
    }
    if (call.path.endsWith("/subscription-items")) {
      cart = { ...cart, updated_at: cart.updated_at + 1, line_items: [{ type: "subscription", ...call.body.subscription, deliveries: [] }] };
      return cart;
    }
    if (call.path.endsWith("/quote")) return quoteRecord({ cart_id: cart.id, totals: { subtotal: 0, delivery: 0, discount: 0, tax: 0, total: 0 }, lines: [{ type: "subscription" }] });
    if (call.path === `${clientBase}/carts/accept`) {
      if (lose) {
        lose = false;
        cart = { ...cart, status: { type: "converted" } };
        throw new TypeError("Lost response");
      }
      return placedAcceptance({ order_id: call.body.order_id });
    }
    if (call.path === `${clientBase}/orders/${ids.order}`) return placedOrder({ source: { type: "client", cart_id: cart.id } });
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  });
}

test("joinFree places one zero-price order with factory ids and refuses a visitor", async (context) => {
  const storage = browser(context);
  const calls = joinServer(context);
  await assert.rejects(client(visitorStorage()).commerce.subscription.joinFree({ role_group_id: ids.roleGroup, role_id: ids.role, language: "en" }), (error) => {
    assert.ok(error instanceof SubscriptionJoinError);
    assert.equal(error.code, "sign_in_required");
    return true;
  });
  assert.equal(calls.length, 0);
  const result = await client(signedInStorage()).commerce.subscription.joinFree({ role_group_id: ids.roleGroup, role_id: ids.role, language: "en" });
  assert.deepEqual(result, { type: "joined", order_id: ids.order });
  assert.deepEqual(calls.map((call) => [call.method, call.path]), [
    ["GET", groupPath],
    ["POST", `${clientBase}/carts`],
    ["POST", `${clientBase}/carts/${factoryId(1)}/subscription-items`],
    ["POST", `${clientBase}/carts/${factoryId(1)}/quote`],
    ["POST", `${clientBase}/carts/accept`],
  ]);
  assert.deepEqual(calls[0].query, { sales_channel_id: ids.channel, market_id: ids.market });
  assert.equal(calls[2].body.subscription.id, factoryId(2));
  assert.deepEqual(calls[2].body.subscription.start, { type: "on_acceptance" });
  assert.deepEqual(calls[2].body.subscription.price, { price_id: ids.price });
  assert.equal(calls[2].body.subscription.role_group_id, ids.roleGroup);
  assert.equal(calls[2].body.subscription.role_id, ids.role);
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
  await assert.rejects(api.commerce.subscription.joinFree({ role_group_id: ids.roleGroup, role_id: ids.role, language: "en" }), /Lost response/);
  const result = await api.commerce.subscription.joinFree({ role_group_id: ids.roleGroup, role_id: ids.role, language: "en" });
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
  await assert.rejects(api.commerce.subscription.joinFree({ role_group_id: ids.roleGroup, role_id: ids.role, language: "en" }), /Lost response/);
  context.mock.restoreAll();
  const marketCalls = recordFetch(context, (call) => {
    if (call.path.startsWith(`${clientBase}/markets/by-key/`)) return { id: ids.otherTenant, key: "at", currency: "eur", tax_mode: "inclusive", payment_option_ids: [] };
    if (call.path === groupPath) return freeRoleGroup({ prices: [rolePrice({ market_id: ids.otherTenant })] });
    if (call.path === `${clientBase}/carts`) return { type: "created", cart: cartRecord({ id: call.body.id, market_id: call.body.market_id }), recovery_token: "token" };
    if (call.path.endsWith("/subscription-items")) return cartRecord({ id: factoryId(3), market_id: ids.otherTenant, line_items: [{ type: "subscription", ...call.body.subscription, deliveries: [] }] });
    if (call.path.endsWith("/quote")) return quoteRecord({ cart_id: factoryId(3), totals: { subtotal: 0, delivery: 0, discount: 0, tax: 0, total: 0 }, lines: [{ type: "subscription" }] });
    if (call.path === `${clientBase}/carts/accept`) return placedAcceptance({ order_id: call.body.order_id });
    if (call.path === `${clientBase}/orders/${ids.otherOrder}`) return placedOrder({ id: ids.otherOrder, source: { type: "client", cart_id: factoryId(3) } });
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  }, { answerMarkets: false });
  api.setContext({ market: "at" });
  assert.deepEqual(await api.commerce.subscription.joinFree({ role_group_id: ids.roleGroup, role_id: ids.role, language: "en" }), { type: "joined", order_id: ids.otherOrder });
  const create = marketCalls.find((call) => call.path === `${clientBase}/carts`);
  assert.deepEqual(create.query, { sales_channel_id: ids.channel, market_id: ids.otherTenant });
  assert.deepEqual(create.body, { id: factoryId(3), buyer: { type: "identity" }, market_id: ids.otherTenant });
  assert.equal(calls.filter((call) => call.path === `${clientBase}/carts`).at(-1).body.market_id, ids.market);
});

test("a role group that renews isn't a free sign-up and is refused before any cart", async (context) => {
  browser(context);
  let roleGroup = freeRoleGroup();
  const calls = recordFetch(context, (call) => {
    if (call.path === groupPath) return roleGroup;
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  });
  roleGroup = freeRoleGroup({ renewal: { type: "recurring", interval: { type: "months", count: 1 } } });
  await assert.rejects(client(signedInStorage()).commerce.subscription.joinFree({ role_group_id: ids.roleGroup, role_id: ids.role, language: "en" }), (error) => error instanceof SubscriptionJoinError && error.code === "not_free");
  assert.deepEqual(calls.map((call) => call.path), [groupPath]);
});

test("a free sign-up picks the role's zero-amount never price and refuses a priced or missing one", async (context) => {
  browser(context);
  const groupWithExtra = freeRoleGroup({
    prices: [
      rolePrice({ id: ids.otherPrice, billing: { type: "every", interval: { type: "months", count: 1 } } }),
      rolePrice({}, 500),
      rolePrice(),
    ],
  });
  const calls = joinServer(context, { roleGroup: groupWithExtra });
  assert.deepEqual(await client(signedInStorage()).commerce.subscription.joinFree({ role_group_id: ids.roleGroup, role_id: ids.role, language: "en" }), { type: "joined", order_id: ids.order });
  const line = calls.find((call) => call.path.endsWith("/subscription-items"));
  assert.deepEqual(line.body.subscription.price, { price_id: ids.price });
  assert.equal(line.body.subscription.role_group_id, ids.roleGroup);
  assert.equal(line.body.subscription.role_id, ids.role);
  for (const prices of [
    [rolePrice({}, 500)],
    [rolePrice({ billing: { type: "every", interval: { type: "months", count: 1 } } })],
    [],
  ]) {
    context.mock.restoreAll();
    const refusedCalls = joinServer(context, { roleGroup: freeRoleGroup({ prices }) });
    await assert.rejects(client(signedInStorage()).commerce.subscription.joinFree({ role_group_id: ids.roleGroup, role_id: ids.role, language: "en" }), (error) => error instanceof SubscriptionJoinError && error.code === "not_free");
    assert.equal(refusedCalls.some((call) => call.path === `${clientBase}/carts`), false);
  }
});

const authBase = `/v1/tenants/${ids.tenant}/auth`;
const phone = { type: "phone", number: "+38761222333", language: "bs", since: 1_700_000_000_000, last_used_at: 1_700_000_000_000 };

function signedInWith(signedIn, channels) {
  return new SessionStorage(
    JSON.stringify({
      version: 9,
      session: { type: "signed_in", token: authToken(ids.user, ids.session), signed_in_with: signedIn, identity: userRecord(ids.user, { channels }) },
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
  assert.deepEqual(calls[0].body, { session_id: ids.otherSession, channel: { type: "email", email: "reader@example.test", language: "en" } });
});

test("newsletter.requestCode skips the code for a phone sign-in's own verified email and keeps that sign-in", async (context) => {
  browser(context);
  const calls = recordFetch(context, (call) => {
    throw new Error(`Unexpected request ${call.path}`);
  });
  const api = client(signedInWith({ type: "phone", number: phone.number }, [phone, emailChannel("reader@example.test", "bs")]));
  assert.deepEqual(await api.newsletter.requestCode({ contact: { email: " Reader@Example.test ", language: "en" } }), { type: "verified" });
  assert.equal(calls.length, 0);
  assert.deepEqual(api.client.session.signed_in_with, { type: "phone", number: phone.number });
});

test("newsletter.join verifies the code, checks the address and joins in the caller's language, not the verified channel's", async (context) => {
  browser(context);
  let joined = false;
  const calls = recordFetch(context, (call) => {
    if (call.path === `${authBase}/code`) return { session_id: call.body.session_id, code_expires_at: 2 };
    if (call.path === `${authBase}/verify`) return { type: "signed_in", token: authToken(ids.user, call.body.session_id) };
    if (call.path === "/v1/identities/me") return signedInUser(ids.user, verifiedEmail);
    if (call.path === groupPath) return freeRoleGroup();
    if (call.path === `${clientBase}/carts`) return { type: "created", cart: cartRecord({ id: call.body.id }), recovery_token: "token" };
    if (call.path.endsWith("/subscription-items")) return cartRecord({ id: factoryId(1), updated_at: 2, line_items: [{ type: "subscription", ...call.body.subscription, deliveries: [] }] });
    if (call.path.endsWith("/quote")) return quoteRecord({ cart_id: factoryId(1), totals: { subtotal: 0, delivery: 0, discount: 0, tax: 0, total: 0 }, lines: [{ type: "subscription" }] });
    if (call.path === `${clientBase}/carts/accept`) {
      joined = true;
      return placedAcceptance({ order_id: call.body.order_id });
    }
    throw new Error(`Unexpected request ${call.path}`);
  });
  const api = client(visitorStorage(ids.user, ids.session));
  await assert.rejects(api.newsletter.join({ email: verifiedEmail, role_group_id: ids.roleGroup, role_id: ids.role, language: "en" }), (error) => error instanceof SubscriptionJoinError && error.code === "sign_in_required");
  await api.newsletter.requestCode({ contact: { email: verifiedEmail, language: "en" } });
  await assert.rejects(api.newsletter.join({ email: "other@example.test", code: "123456", role_group_id: ids.roleGroup, role_id: ids.role, language: "en" }), (error) => error instanceof SubscriptionJoinError && error.code === "email_mismatch");
  assert.equal(joined, false);
  assert.deepEqual(await api.newsletter.join({ email: verifiedEmail, code: "123456", role_group_id: ids.roleGroup, role_id: ids.role, language: "bs" }), { type: "joined", order_id: ids.order });
  assert.deepEqual(api.client.session.signed_in_with, { type: "email", email: verifiedEmail });
  const accept = calls.find((call) => call.path === `${clientBase}/carts/accept`);
  assert.deepEqual(accept.body.contact_email, { email: verifiedEmail, language: "bs" });
});

function signedInWithLanguage(language) {
  return signedInWith({ type: "email", email: verifiedEmail }, [emailChannel(verifiedEmail, language)]);
}

test("a free sign-up names the Order contact in the caller's language, not the language the verified channel saved", async (context) => {
  browser(context);
  const calls = joinServer(context);
  const result = await client(signedInWithLanguage("fr")).commerce.subscription.joinFree({ role_group_id: ids.roleGroup, role_id: ids.role, language: "bs" });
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
    await assert.rejects(client(storage).commerce.subscription.joinFree({ role_group_id: ids.roleGroup, role_id: ids.role, language: "en" }), (error) => {
      assert.ok(error instanceof SubscriptionJoinError);
      assert.equal(error.code, "sign_in_required");
      return true;
    });
  }
  assert.equal(calls.length, 0);
});
