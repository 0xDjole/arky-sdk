import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { MutationObserver, QueryClient, useQueryClient } from "@tanstack/react-query";

import { ARKY_METHOD_TYPES, ARKY_METHODS_WITHOUT_PARAMS, ARKY_NON_INFINITE_FINDS, createArkyReact } from "../dist/react.js";
import { createArky, initialize } from "../dist/index.js";
import { apiUrl, clientIdentity, factoryOrderToken, fixedIdFactories, ids, recordFetch, signedInStorage, signedInUser, userRecord, visitorStorage } from "./helpers/arky-fixtures.mjs";

const reviewedWriteVerbs = new Set([
  "accept", "activate", "add", "allocate", "allow", "answer", "archive", "assign", "attach", "attend", "batch", "block", "call", "cancel", "change",
  "checkout", "clear", "close", "complete", "confirm", "connect", "copy", "correct", "create", "reduction", "decline", "delete", "deliver", "detach", "dispute", "end", "enter",
  "ensure", "erase", "execute", "expire", "finish", "forget", "grant", "identify", "import", "invite", "issue", "join", "logout", "make", "mark", "merge",
  "move", "name", "new", "on", "open", "pause", "pay", "print", "receive", "record", "recover", "refresh", "register", "reissue", "release", "remove",
  "rename", "reopen", "reorder", "replace", "reply", "report", "request", "reschedule", "resend", "reset", "resize", "resolve", "resubscribe",
  "resume", "retain", "revoke", "save", "schedule", "select", "send", "set", "settle", "setup", "skip", "start", "step", "submit",
  "stop", "snooze", "suspend", "switch", "take", "test", "track", "transfer", "turn", "unassign", "unblock", "unschedule", "unsubscribe", "update",
  "upload", "use", "verify", "void", "wipe", "withdraw", "write",
]);

function tokenArky() {
  return createArky({ apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
}

function browserArky() {
  return createArky({ apiUrl, ...fixedIdFactories });
}

function visitorArky() {
  return createArky({ apiUrl, sessionStorage: visitorStorage(), ...fixedIdFactories });
}

function networkArky(sessionStorage) {
  return createArky({ apiUrl, sessionStorage, ...fixedIdFactories });
}

function hooksFor(client, queryClient = new QueryClient()) {
  const { ArkyProvider, useArky } = createArkyReact();
  const seen = {};
  function Probe() {
    seen.hooks = useArky();
    seen.queryClient = useQueryClient();
    return null;
  }
  renderToString(createElement(ArkyProvider, { client, queryClient }, createElement(Probe)));
  return seen;
}

function nameRule(name) {
  return name.startsWith("get") || name.startsWith("find") ? "read" : "write";
}

function verbOf(name) {
  return name.match(/^[a-z]+/)[0];
}

const nonInfiniteFinds = new Set(ARKY_NON_INFINITE_FINDS);

function mirroredMembers(group, path = []) {
  return Object.keys(group).filter(
    (key) => !(path.length === 0 && key === "live") && (typeof group[key] === "function" || (group[key] && typeof group[key] === "object")),
  );
}

function methodPaths(group, path = []) {
  return mirroredMembers(group, path).sort().flatMap((key) =>
    typeof group[key] === "function" ? [[...path, key]] : methodPaths(group[key], [...path, key]),
  );
}

function groupPaths(group, path = []) {
  return mirroredMembers(group, path)
    .filter((key) => typeof group[key] === "object")
    .flatMap((key) => [[...path, key], ...groupPaths(group[key], [...path, key])]);
}

function at(tree, parts) {
  return parts.reduce((node, part) => node[part], tree);
}

test("every createArky and store method is a read or a write, by its get, find, or explicit ARKY_METHOD_TYPES table", () => {
  const classified = new Set();
  for (const [label, instance] of [["token", tokenArky()], ["browser", browserArky()]]) {
    const { hooks } = hooksFor(instance);
    for (const parts of [[], ...groupPaths(instance)]) {
      assert.deepEqual(Object.keys(at(hooks, parts)).sort(), [...mirroredMembers(at(instance, parts), parts), "key"].sort(), `${label} ${parts.join(".")}`);
    }
    for (const parts of methodPaths(instance)) {
      const path = parts.join(".");
      const name = parts.at(-1);
      const declared = Object.hasOwn(ARKY_METHOD_TYPES, path) ? ARKY_METHOD_TYPES[path] : undefined;
      const type = declared ?? nameRule(name);
      const expectedKeys =
        type === "read"
          ? name.startsWith("find") && !nonInfiniteFinds.has(path)
            ? ["infiniteOptions", "key", "options", "useInfiniteLive", "useInfiniteQuery", "useLive", "useQuery"]
            : ["key", "options", "useLive", "useQuery"]
          : ["options", "useMutation"];
      assert.deepEqual(Object.keys(at(hooks, parts)).sort(), expectedKeys, `${label} ${path}`);
      if (declared === undefined && type === "write") {
        assert.ok(
          reviewedWriteVerbs.has(verbOf(name)),
          `${label} ${path}: "${verbOf(name)}" is no reviewed write verb; name the method in ARKY_METHOD_TYPES, or add the verb to reviewedWriteVerbs when it only ever writes`,
        );
      }
      classified.add(path);
    }
  }
  const storeExtraPaths = new Set(["getLocale", "getMarket", "getSetup", "identity.bookings.get", "identity.deleteMe", "identity.exportMe", "identity.getMe", "identity.getMyTenants", "identity.logout", "identity.push.stop", "identity.refresh", "space.load", "space.market.getCurrent"]);
  for (const [path, type] of Object.entries(ARKY_METHOD_TYPES)) {
    const name = path.split(".").at(-1);
    assert.ok(classified.has(path) || storeExtraPaths.has(path), `${path} names no Arky or store method`);
    const repeated =
      path !== "index.find" &&
      name !== "query" &&
      name !== "available" &&
      (type === "read" ? nameRule(name) === "read" : nameRule(name) === "write" && reviewedWriteVerbs.has(verbOf(name)));
    assert.equal(repeated, false, `${path} only repeats what its name says`);
  }
  for (const path of ARKY_METHODS_WITHOUT_PARAMS) {
    assert.ok(classified.has(path) || storeExtraPaths.has(path), `${path} in ARKY_METHODS_WITHOUT_PARAMS names no Arky or store method`);
  }
});

test("keys are arky, the group path, the method and its params, and every group's key is its prefix", () => {
  const { hooks: arky } = hooksFor(tokenArky());
  const params = { space_id: ids.tenant, target: "identities" };
  assert.deepEqual(arky.index.available.key(params), ["arky", "index", "available", params]);
  assert.deepEqual(arky.index.find.key({ space_id: ids.tenant }), ["arky", "index", "find", { space_id: ids.tenant }]);
  assert.deepEqual(arky.me.getMe.key(), ["arky", "me", "getMe", undefined]);
  assert.deepEqual(arky.key(), ["arky"]);
  assert.deepEqual(arky.index.key(), ["arky", "index"]);
  assert.deepEqual(arky.identities.key(), ["arky", "identities"]);

  const options = arky.index.available.options(params, { staleTime: 5_000, enabled: false });
  assert.deepEqual(options.queryKey, arky.index.available.key(params));
  assert.equal(options.staleTime, 5_000);
  assert.equal(options.enabled, false);
  assert.equal(typeof options.queryFn, "function");
  assert.deepEqual(arky.identities.update.options().mutationKey, ["arky", "identities", "update"]);

  const { hooks: shop } = hooksFor(browserArky());
  assert.deepEqual(shop.commerce.cart.quote.key({ space_id: ids.tenant, id: ids.cart }), [
    "arky", "commerce", "cart", "quote", { space_id: ids.tenant, id: ids.cart },
  ]);
  assert.deepEqual(shop.space.setup.key({ space_id: ids.tenant }), [
    "arky", "space", "setup", { space_id: ids.tenant },
  ]);
  assert.deepEqual(shop.me.key(), ["arky", "me"]);
});

test("the request options that change the answer join the key, and the others stay out of it", () => {
  const { hooks: shop } = hooksFor(browserArky());
  const order = { space_id: ids.tenant, id: ids.order };
  const label = { "x-request-label": "order page" };
  assert.deepEqual(shop.commerce.order.get.key(order, { order_token: factoryOrderToken, headers: label }), [
    "arky", "commerce", "order", "get", order, { order_token: factoryOrderToken },
  ]);
  assert.deepEqual(shop.space.country.find.key(undefined, { locale: "bs", market: "bih" }), [
    "arky", "space", "country", "find", undefined, { locale: "bs", market: "bih" },
  ]);
  assert.deepEqual(shop.commerce.order.get.key(order, { order_token: null, headers: label }), ["arky", "commerce", "order", "get", order]);
  assert.deepEqual(shop.commerce.order.get.key(order, {}), ["arky", "commerce", "order", "get", order]);

  const options = shop.commerce.order.get.options(order, { request: { order_token: factoryOrderToken }, staleTime: 1_000 });
  assert.deepEqual(options.queryKey, ["arky", "commerce", "order", "get", order, { order_token: factoryOrderToken }]);
  assert.equal(options.staleTime, 1_000);
  assert.equal("request" in options, false);

  const { hooks: arky } = hooksFor(tokenArky());
  assert.equal("request" in arky.identities.update.options({ request: { headers: label } }), false);
});

test("an initialized store's read key names its language and market, so changing either reads again", () => {
  const store = initialize(clientIdentity, { apiUrl, ...fixedIdFactories, locale: "bs", market: "bih" });
  const { hooks: shop } = hooksFor(store);
  const order = { id: ids.order };
  const { scope } = shop.commerce.order.get.key(order).at(-1);
  assert.equal(typeof scope, "string");
  assert.deepEqual(shop.commerce.order.get.key(order), ["arky", "commerce", "order", "get", order, { scope, locale: "bs", market: "bih" }]);
  assert.deepEqual(shop.commerce.order.get.key(order, { order_token: factoryOrderToken }), [
    "arky", "commerce", "order", "get", order, { scope, order_token: factoryOrderToken, locale: "bs", market: "bih" },
  ]);
  store.setContext({ locale: "hr" });
  assert.deepEqual(shop.commerce.order.get.key(order), ["arky", "commerce", "order", "get", order, { scope, locale: "hr", market: "bih" }]);
  assert.deepEqual(shop.space.country.find.key(undefined, { market: "hrv" }), ["arky", "space", "country", "find", undefined, { scope, locale: "hr", market: "hrv" }]);
  const { hooks: arky } = hooksFor(tokenArky());
  assert.deepEqual(arky.index.find.key({ space_id: ids.tenant }), ["arky", "index", "find", { space_id: ids.tenant }]);
});

test("a read runs its SDK call under its key with TanStack's abort signal, including entity find and me.findSpaces", async (context) => {
  const user = { id: ids.user, space_id: ids.tenant, updated_at: 1 };
  const quote = { blockers: [] };
  const member = { id: ids.member };
  const page = { items: [], cursor: null };
  const calls = recordFetch(context, (call) =>
    call.path.endsWith("/quote") ? quote : call.path === "/v1/identities/me" ? member : call.path.endsWith("/query") ? page : user,
  );
  const queryClient = new QueryClient();
  const { hooks: arky } = hooksFor(tokenArky(), queryClient);
  const params = { space_id: ids.tenant, id: ids.user };

  assert.deepEqual(await queryClient.fetchQuery(arky.identities.get.options(params)), user);
  assert.deepEqual(queryClient.getQueryData(arky.identities.get.key(params)), user);

  const quoteParams = { space_id: ids.tenant, id: ids.cart, language: "en" };
  assert.deepEqual(await queryClient.fetchQuery(arky.commerce.cart.quote.options(quoteParams)), quote);
  assert.deepEqual(await queryClient.fetchQuery(arky.me.getMe.options()), member);
  assert.deepEqual(queryClient.getQueryData(arky.me.getMe.key()), member);
  assert.deepEqual(await queryClient.fetchQuery(arky.me.findSpaces.options({ index: "my-spaces", limit: 10 })), page);

  assert.deepEqual(calls.map((call) => [call.method, call.href, call.body]), [
    ["GET", `${apiUrl}/v1/tenants/${ids.tenant}/identities/${ids.user}`, null],
    ["POST", `${apiUrl}/v1/tenants/${ids.tenant}/carts/${ids.cart}/quote`, { language: "en" }],
    ["GET", `${apiUrl}/v1/identities/me`, null],
    ["POST", `${apiUrl}/v1/identities/me/spaces/query`, { index: "my-spaces", limit: 10 }],
  ]);
  for (const call of calls) assert.ok(call.signal instanceof AbortSignal, call.href);
});

test("a read sends its request options with the call, also an order token and a read without params", async (context) => {
  const order = { id: ids.order };
  const countries = { items: [], cursor: null };
  const calls = recordFetch(context, (call) => (call.path === "/v1/platform/countries" ? countries : order));
  const queryClient = new QueryClient();
  const { hooks: shop } = hooksFor(visitorArky(), queryClient);
  const orderParams = { space_id: ids.tenant, id: ids.order };

  assert.deepEqual(await queryClient.fetchQuery(shop.commerce.order.get.options(orderParams, { request: { order_token: factoryOrderToken } })), order);
  assert.deepEqual(queryClient.getQueryData(shop.commerce.order.get.key(orderParams, { order_token: factoryOrderToken })), order);
  assert.equal(queryClient.getQueryData(shop.commerce.order.get.key(orderParams)), undefined);
  assert.deepEqual(await queryClient.fetchQuery(shop.space.country.find.options(undefined, { request: { locale: "bs" } })), countries);

  assert.deepEqual(calls.map((call) => [call.method, call.href]), [
    ["GET", `${apiUrl}/v1/tenants/${ids.tenant}/orders/${ids.order}`],
    ["GET", `${apiUrl}/v1/platform/countries`],
  ]);
  assert.equal(calls[0].headers.get("x-arky-order-token"), factoryOrderToken);
  assert.equal(calls[1].headers.has("x-arky-locale"), false);
  assert.equal(calls[1].headers.has("x-arky-order-token"), false);
  for (const call of calls) assert.ok(call.signal instanceof AbortSignal, call.href);

  const { hooks: arky } = hooksFor(tokenArky(), queryClient);
  await queryClient.fetchQuery(arky.me.getMe.options(undefined, { request: { headers: { "x-request-label": "profile" } } }));
  assert.equal(calls[2].href, `${apiUrl}/v1/identities/me`);
  assert.equal(calls[2].headers.get("x-request-label"), "profile");
  assert.ok(calls[2].signal instanceof AbortSignal);
});

test("a write invalidates its group's prefix and the keys it names, then runs the caller's onSuccess", async (context) => {
  const updated = { id: ids.user, space_id: ids.tenant, updated_at: 2 };
  const calls = recordFetch(context, () => updated);
  const queryClient = new QueryClient();
  const { hooks: arky, queryClient: provided } = hooksFor(tokenArky(), queryClient);
  assert.equal(provided, queryClient);
  const space_id = ids.tenant;
  const keys = {
    user: arky.identities.get.key({ space_id, id: ids.user }),
    suppression: arky.identities.suppression.get.key({ space_id, id: ids.user }),
    order: arky.commerce.order.get.key({ space_id, id: ids.order }),
    tenant: arky.space.get.key({ id: space_id }),
  };
  for (const key of Object.values(keys)) queryClient.setQueryData(key, { seeded: true });
  const invalidated = () => Object.fromEntries(Object.entries(keys).map(([name, key]) => [name, queryClient.getQueryState(key).isInvalidated]));

  const variables = { space_id, id: ids.user, expected_updated_at: 1, name: { first_name: "Ana", last_name: "Kovač" } };
  const ran = [];
  const save = new MutationObserver(
    queryClient,
    arky.identities.update.options({
      invalidates: [arky.commerce.order.key()],
      onSuccess: (data, received) => ran.push({ data, received, invalidated: invalidated() }),
    }),
  );
  assert.deepEqual(await save.mutate(variables), updated);
  assert.deepEqual(ran, [
    {
      data: updated,
      received: variables,
      invalidated: { user: true, suppression: true, order: true, tenant: false },
    },
  ]);
  assert.deepEqual(calls.map((call) => [call.method, call.href, call.body]), [
    ["PATCH", `${apiUrl}/v1/tenants/${space_id}/identities/${ids.user}`, { expected_updated_at: 1, name: { first_name: "Ana", last_name: "Kovač" } }],
  ]);
});

test("a write in a nested group invalidates only that group's prefix", async (context) => {
  const access = { id: ids.picked, key: "staff", rules: [] };
  const calls = recordFetch(context, () => access);
  const queryClient = new QueryClient();
  const { hooks: arky } = hooksFor(tokenArky(), queryClient);
  const space_id = ids.tenant;
  const spaceKey = arky.space.get.key({ id: space_id });
  const accessKey = arky.access.getByKey.key({ space_id, key: "staff" });
  queryClient.setQueryData(spaceKey, { seeded: true });
  queryClient.setQueryData(accessKey, { seeded: true });

  const variables = { space_id, id: ids.picked, key: "staff", rules: [] };
  assert.deepEqual(await new MutationObserver(queryClient, arky.access.create.options()).mutate(variables), access);
  assert.equal(queryClient.getQueryState(accessKey).isInvalidated, true);
  assert.equal(queryClient.getQueryState(spaceKey).isInvalidated, false);
  assert.deepEqual(calls.map((call) => [call.method, call.href, call.body]), [
    ["POST", `${apiUrl}/v1/tenants/${space_id}/access`, { id: ids.picked, key: "staff", rules: [] }],
  ]);
});

test("a write sends its request options with the call, also a write without params and an order token", async (context) => {
  const action = { type: "redirect", url: "https://pay.example.test" };
  const calls = recordFetch(context, (call) =>
    call.path === "/v1/identities/me" ? { id: ids.member } : call.path.endsWith("/payment-action") ? action : { id: ids.user, updated_at: 2 },
  );
  const queryClient = new QueryClient();
  const { hooks: arky } = hooksFor(tokenArky(), queryClient);
  const { hooks: shop } = hooksFor(visitorArky(), queryClient);
  const label = { "x-request-label": "staff page" };
  const tokenKey = shop.commerce.order.get.key({ space_id: ids.tenant, id: ids.order }, { order_token: factoryOrderToken });
  queryClient.setQueryData(tokenKey, { seeded: true });

  const variables = { space_id: ids.tenant, id: ids.user, expected_updated_at: 1 };
  await new MutationObserver(queryClient, arky.identities.update.options({ request: { headers: label } })).mutate(variables);
  const resume = new MutationObserver(queryClient, shop.commerce.order.resumePayment.options({ request: { order_token: factoryOrderToken } }));
  assert.deepEqual(await resume.mutate({ space_id: ids.tenant, order_id: ids.order }), action);

  assert.deepEqual(
    calls.map((call) => [call.method, call.href, call.body, call.headers.get("x-request-label"), call.headers.get("x-arky-order-token")]),
    [
      ["PATCH", `${apiUrl}/v1/tenants/${ids.tenant}/identities/${ids.user}`, { expected_updated_at: 1 }, "staff page", null],
      ["POST", `${apiUrl}/v1/tenants/${ids.tenant}/orders/${ids.order}/payment-action`, null, null, factoryOrderToken],
    ],
  );
  assert.equal(queryClient.getQueryState(tokenKey).isInvalidated, true);
});

test("useArky needs an ArkyProvider above it", () => {
  const { useArky } = createArkyReact();
  function Lonely() {
    useArky();
    return null;
  }
  assert.throws(() => renderToString(createElement(Lonely)), { name: "TypeError", message: "useArky() needs an ArkyProvider above it" });
});

test("the walk never runs a getter and mirrors only methods and groups", () => {
  let getterReads = 0;
  const fakeClient = {
    get session() {
      getterReads++;
      return { id: ids.session };
    },
    version: "1",
    things: { get: async () => "thing", create: async () => "made" },
  };
  const { hooks } = hooksFor(fakeClient);
  assert.equal(getterReads, 0);
  assert.deepEqual(Object.keys(hooks).sort(), ["key", "things"]);
  assert.deepEqual(Object.keys(hooks.things).sort(), ["create", "get", "key"]);
  assert.throws(() => hooksFor({ things: { key: async () => "key" } }), {
    name: "TypeError",
    message: "things.key can't get hooks: key() names its group",
  });
});

test("a person signed in at the Network space reads and deletes their own record with no-param reads, and their delegate calls get hooks", async (context) => {
  const me = signedInUser(ids.member);
  const deleting = { ...userRecord(ids.member), status: { type: "deleting" }, updated_at: 1_700_000_000_001 };
  const calls = recordFetch(context, (call) => (call.method === "DELETE" ? deleting : me));
  const queryClient = new QueryClient();
  const { hooks: portal } = hooksFor(networkArky(signedInStorage(ids.member, ids.session)), queryClient);
  assert.deepEqual(portal.me.getTenants.key(), ["arky", "me", "getTenants", undefined]);
  assert.deepEqual(portal.me.getMe.key(), ["arky", "me", "getMe", undefined]);
  assert.deepEqual(await queryClient.fetchQuery(portal.me.getMe.options()), me);
  assert.deepEqual(Object.keys(portal.space.delegates.find).sort(), [
    "infiniteOptions", "key", "options", "useInfiniteLive", "useInfiniteQuery", "useLive", "useQuery",
  ]);
  assert.deepEqual(Object.keys(portal.space.delegates.createIdentity).sort(), ["options", "useMutation"]);
  assert.deepEqual(await new MutationObserver(queryClient, portal.me.deleteMe.options()).mutate(), deleting);
  assert.deepEqual(calls.map((call) => [call.method, call.path]), [
    ["GET", "/v1/identities/me"],
    ["DELETE", "/v1/identities/me"],
  ]);
  assert.equal(calls[0].headers.has("x-arky-tenant-id"), false);
  assert.equal(calls[1].headers.get("authorization"), calls[0].headers.get("authorization"));
});

test("initialized stores with signed-in session state and identity keys never fail mirror() in ArkyProvider", async (context) => {
  const store = initialize(clientIdentity, {
    apiUrl,
    ...fixedIdFactories,
    locale: "bs",
    market: "bih",
    sessionStorage: signedInStorage(),
  });
  assert.ok(store.session.init?.identity);
  const queryClient = new QueryClient();
  const { hooks } = hooksFor(store, queryClient);
  assert.equal("session" in hooks, false);
  assert.equal("setup" in hooks, false);
  assert.equal("market" in hooks, false);
  assert.equal("live" in hooks, false);
  const req = { index: "my-orders", limit: 5 };
  const calls = recordFetch(context, () => ({ items: [{ id: ids.order }], cursor: "c2" }));
  await queryClient.fetchQuery(hooks.commerce.order.find.options(req));
  const pages = await queryClient.fetchInfiniteQuery(hooks.commerce.order.find.infiniteOptions(req));
  assert.equal(pages.pages.length, 1);
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body]), [
    ["POST", `/v1/tenants/${ids.tenant}/orders/query`, req],
    ["POST", `/v1/tenants/${ids.tenant}/orders/query`, req],
  ]);
});

test("infiniteOptions pages cursor-paginated find methods without colliding with useQuery cache keys", async (context) => {
  const calls = recordFetch(context, (call) =>
    call.body.cursor === "c2"
      ? { items: [{ id: "o2" }], cursor: null }
      : { items: [{ id: "o1" }], cursor: "c2" },
  );
  const queryClient = new QueryClient();
  const { hooks } = hooksFor(tokenArky(), queryClient);
  const base = { space_id: ids.tenant, index: "orders", limit: 1 };
  const single = await queryClient.fetchQuery(hooks.commerce.order.find.options(base));
  const inf = await queryClient.fetchInfiniteQuery(hooks.commerce.order.find.infiniteOptions(base));
  assert.deepEqual(single, { items: [{ id: "o1" }], cursor: "c2" });
  assert.deepEqual(inf.pages, [{ items: [{ id: "o1" }], cursor: "c2" }]);
  assert.equal(hooks.commerce.order.find.infiniteOptions(base).getNextPageParam(inf.pages[0]), "c2");
  const nextPage = await hooks.commerce.order.find.infiniteOptions(base).queryFn({ pageParam: "c2", signal: new AbortController().signal });
  assert.deepEqual(nextPage, { items: [{ id: "o2" }], cursor: null });
  assert.deepEqual(calls.map((c) => c.body), [
    { index: "orders", limit: 1 },
    { index: "orders", limit: 1 },
    { index: "orders", limit: 1, cursor: "c2" },
  ]);
});

test("queued query options cannot fetch with another session or delegation", async (context) => {
  const calls = recordFetch(context, () => ({}));
  const client = networkArky(signedInStorage());
  const { hooks, queryClient } = hooksFor(client);
  const first = hooks.me.getMe.options();
  client.setActAs(ids.otherUser);
  client.setActAs(null);
  await assert.rejects(queryClient.fetchQuery(first), { code: "session_changed" });
  assert.equal(calls.length, 0);
});

test("a delegation change evicts only that client's reads from a shared query cache", async (context) => {
  const client = networkArky(signedInStorage());
  const { hooks, queryClient } = hooksFor(client);
  const other = hooksFor(tokenArky(), queryClient).hooks;
  recordFetch(context, () => [ids.tenant]);
  const options = hooks.me.getTenants.options();
  await queryClient.fetchQuery(options);
  const unrelated = other.index.find.key({ space_id: ids.tenant });
  queryClient.setQueryData(unrelated, { items: [], cursor: null });
  assert.deepEqual(queryClient.getQueryData(options.queryKey), [ids.tenant]);
  client.setActAs(ids.member);
  assert.equal(queryClient.getQueryData(options.queryKey), undefined);
  assert.deepEqual(queryClient.getQueryData(unrelated), { items: [], cursor: null });
});

test("two stores for one tenant never share a cached page across identity scopes", async (context) => {
  const queryClient = new QueryClient();
  const hooks = (type) => hooksFor(initialize(clientIdentity, {
    apiUrl, ...fixedIdFactories, identity_scope: { type }, sessionStorage: signedInStorage(),
  }), queryClient).hooks;
  const shared = hooks("network");
  const local = hooks("tenant");
  const calls = recordFetch(context, (_, n) => [n === 1 ? "shared" : "private"]);
  const first = shared.me.getTenants.options(undefined, { staleTime: Infinity });
  const second = local.me.getTenants.options(undefined, { staleTime: Infinity });
  assert.notDeepEqual(first.queryKey, second.queryKey);
  assert.deepEqual(await queryClient.fetchQuery(first), ["shared"]);
  assert.deepEqual(await queryClient.fetchQuery(second), ["private"]);
  assert.equal(calls.length, 2);
});
