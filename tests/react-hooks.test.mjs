import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { MutationObserver, QueryClient, useQueryClient } from "@tanstack/react-query";

import { ARKY_METHOD_TYPES, ARKY_METHODS_WITHOUT_PARAMS, createArkyReact } from "../dist/react.js";
import { createAdmin } from "../dist/admin.js";
import { createClient, initialize } from "../dist/client.js";
import { apiUrl, clientIdentity, factoryOrderToken, fixedIdFactories, ids, recordFetch, signedInMe, signedInStorage, userRecord, visitorStorage } from "./helpers/arky-fixtures.mjs";

const reviewedWriteVerbs = new Set([
  "accept", "activate", "add", "allocate", "allow", "answer", "archive", "assign", "attach", "attend", "batch", "block", "call", "cancel", "change",
  "checkout", "clear", "close", "complete", "confirm", "connect", "copy", "correct", "create", "credit", "decline", "delete", "deliver", "detach", "dispute", "end", "enter",
  "ensure", "erase", "execute", "expire", "finish", "forget", "grant", "identify", "import", "invite", "issue", "join", "logout", "make", "mark", "merge",
  "move", "name", "new", "on", "open", "pause", "pay", "print", "receive", "record", "recover", "refresh", "register", "reissue", "release", "remove",
  "rename", "reopen", "reorder", "replace", "reply", "report", "request", "reschedule", "resend", "reset", "resize", "resolve", "resubscribe",
  "resume", "retain", "revoke", "save", "schedule", "select", "send", "set", "settle", "setup", "skip", "start", "step", "submit",
  "stop", "snooze", "suspend", "switch", "take", "test", "track", "transfer", "turn", "unassign", "unblock", "unschedule", "unsubscribe", "update",
  "upload", "use", "verify", "void", "wipe", "withdraw", "write",
]);

function admin() {
  return createAdmin({ apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
}

function client() {
  return createClient({ apiUrl, ...fixedIdFactories });
}

function visitorClient() {
  return createClient({ apiUrl, sessionStorage: visitorStorage(), ...fixedIdFactories });
}

function networkClient(sessionStorage) {
  return createClient({ apiUrl, sessionStorage, ...fixedIdFactories });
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

function mirroredMembers(group) {
  return Object.keys(group).filter((key) => typeof group[key] === "function" || (group[key] && typeof group[key] === "object"));
}

function methodPaths(group, path = []) {
  return mirroredMembers(group).sort().flatMap((key) =>
    typeof group[key] === "function" ? [[...path, key]] : methodPaths(group[key], [...path, key]),
  );
}

function groupPaths(group, path = []) {
  return mirroredMembers(group)
    .filter((key) => typeof group[key] === "object")
    .flatMap((key) => [[...path, key], ...groupPaths(group[key], [...path, key])]);
}

function at(tree, parts) {
  return parts.reduce((node, part) => node[part], tree);
}

test("every Admin and client method is a read or a write, by its get or find name or the explicit table", () => {
  const classified = new Set();
  for (const [label, instance] of [["admin", admin()], ["client", client()]]) {
    const { hooks } = hooksFor(instance);
    for (const parts of [[], ...groupPaths(instance)]) {
      assert.deepEqual(Object.keys(at(hooks, parts)).sort(), [...mirroredMembers(at(instance, parts)), "key"].sort(), `${label} ${parts.join(".")}`);
    }
    for (const parts of methodPaths(instance)) {
      const path = parts.join(".");
      const name = parts.at(-1);
      const declared = Object.hasOwn(ARKY_METHOD_TYPES, path) ? ARKY_METHOD_TYPES[path] : undefined;
      const type = declared ?? nameRule(name);
      assert.deepEqual(Object.keys(at(hooks, parts)).sort(), type === "read" ? ["key", "query"] : ["mutation"], `${label} ${path}`);
      if (declared === undefined && type === "write") {
        assert.ok(
          reviewedWriteVerbs.has(verbOf(name)),
          `${label} ${path}: "${verbOf(name)}" is no reviewed write verb; name the method in ARKY_METHOD_TYPES, or add the verb to reviewedWriteVerbs when it only ever writes`,
        );
      }
      classified.add(path);
    }
  }
  for (const [path, type] of Object.entries(ARKY_METHOD_TYPES)) {
    const name = path.split(".").at(-1);
    assert.ok(classified.has(path), `${path} names no Admin or client method`);
    const repeated = type === "read" ? nameRule(name) === "read" : nameRule(name) === "write" && reviewedWriteVerbs.has(verbOf(name));
    assert.equal(repeated, false, `${path} only repeats what its name says`);
  }
  for (const path of ARKY_METHODS_WITHOUT_PARAMS) {
    assert.ok(classified.has(path), `${path} in ARKY_METHODS_WITHOUT_PARAMS names no Admin or client method`);
  }
});

test("keys are arky, the group path, the method and its params, and every group's key is its prefix", () => {
  const { hooks: arky } = hooksFor(admin());
  const params = { tenant_id: ids.tenant, limit: 25 };
  assert.deepEqual(arky.identities.find.key(params), ["arky", "identities", "find", params]);
  assert.deepEqual(arky.companies.location.find.key({ tenant_id: ids.tenant, company_id: ids.company }), [
    "arky", "companies", "location", "find", { tenant_id: ids.tenant, company_id: ids.company },
  ]);
  assert.deepEqual(arky.me.getMe.key(), ["arky", "me", "getMe", undefined]);
  assert.deepEqual(arky.key(), ["arky"]);
  assert.deepEqual(arky.identities.key(), ["arky", "identities"]);
  assert.deepEqual(arky.companies.location.key(), ["arky", "companies", "location"]);

  const options = arky.identities.find.query(params, { staleTime: 5_000, enabled: false });
  assert.deepEqual(options.queryKey, arky.identities.find.key(params));
  assert.equal(options.staleTime, 5_000);
  assert.equal(options.enabled, false);
  assert.equal(typeof options.queryFn, "function");
  assert.deepEqual(arky.identities.update.mutation().mutationKey, ["arky", "identities", "update"]);

  const { hooks: shop } = hooksFor(client());
  assert.deepEqual(shop.commerce.cart.quote.key({ tenant_id: ids.tenant, id: ids.cart }), [
    "arky", "commerce", "cart", "quote", { tenant_id: ids.tenant, id: ids.cart },
  ]);
  assert.deepEqual(shop.getSetup.key({ tenant_id: ids.tenant, sales_channel_id: ids.channel }), [
    "arky", "getSetup", { tenant_id: ids.tenant, sales_channel_id: ids.channel },
  ]);
  assert.deepEqual(shop.identity.key(), ["arky", "identity"]);
});

test("the request options that change the answer join the key, and the others stay out of it", () => {
  const { hooks: shop } = hooksFor(client());
  const order = { tenant_id: ids.tenant, id: ids.order };
  const label = { "x-request-label": "order page" };
  assert.deepEqual(shop.commerce.order.get.key(order, { order_token: factoryOrderToken, headers: label }), [
    "arky", "commerce", "order", "get", order, { order_token: factoryOrderToken },
  ]);
  assert.deepEqual(shop.tenant.country.find.key(undefined, { locale: "bs", market: "bih" }), [
    "arky", "tenant", "country", "find", undefined, { locale: "bs", market: "bih" },
  ]);
  assert.deepEqual(shop.commerce.order.get.key(order, { order_token: null, headers: label }), ["arky", "commerce", "order", "get", order]);
  assert.deepEqual(shop.commerce.order.get.key(order, {}), ["arky", "commerce", "order", "get", order]);

  const options = shop.commerce.order.get.query(order, { request: { order_token: factoryOrderToken }, staleTime: 1_000 });
  assert.deepEqual(options.queryKey, ["arky", "commerce", "order", "get", order, { order_token: factoryOrderToken }]);
  assert.equal(options.staleTime, 1_000);
  assert.equal("request" in options, false);

  const { hooks: arky } = hooksFor(admin());
  assert.equal("request" in arky.identities.update.mutation({ request: { headers: label } }), false);
});

test("an initialized client's read key names the client's language and market, so changing either reads again", () => {
  const store = initialize(clientIdentity, { apiUrl, ...fixedIdFactories, locale: "bs", market: "bih" });
  const { hooks: shop } = hooksFor(store);
  const order = { id: ids.order };
  assert.deepEqual(shop.commerce.order.get.key(order), ["arky", "commerce", "order", "get", order, { locale: "bs", market: "bih" }]);
  assert.deepEqual(shop.commerce.order.get.key(order, { order_token: factoryOrderToken }), [
    "arky", "commerce", "order", "get", order, { order_token: factoryOrderToken, locale: "bs", market: "bih" },
  ]);
  store.setContext({ locale: "hr" });
  assert.deepEqual(shop.commerce.order.get.key(order), ["arky", "commerce", "order", "get", order, { locale: "hr", market: "bih" }]);
  assert.deepEqual(shop.tenant.country.find.key(undefined, { market: "hrv" }), ["arky", "tenant", "country", "find", undefined, { locale: "hr", market: "hrv" }]);
  const { hooks: arky } = hooksFor(admin());
  assert.deepEqual(arky.identities.find.key({ tenant_id: ids.tenant }), ["arky", "identities", "find", { tenant_id: ids.tenant }]);
});

test("a read runs its SDK call under its key with TanStack's abort signal, also a read without params and one Arky takes as a POST", async (context) => {
  const user = { id: ids.user, tenant_id: ids.tenant, updated_at: 1 };
  const quote = { blockers: [] };
  const member = { id: ids.member };
  const calls = recordFetch(context, (call) => (call.path.endsWith("/quote") ? quote : call.path === "/v1/identities/me" ? member : user));
  const queryClient = new QueryClient();
  const { hooks: arky } = hooksFor(admin(), queryClient);
  const params = { tenant_id: ids.tenant, id: ids.user };

  assert.deepEqual(await queryClient.fetchQuery(arky.identities.get.query(params)), user);
  assert.deepEqual(queryClient.getQueryData(arky.identities.get.key(params)), user);

  const quoteParams = { tenant_id: ids.tenant, id: ids.cart, language: "en" };
  assert.deepEqual(await queryClient.fetchQuery(arky.commerce.cart.quote.query(quoteParams)), quote);
  assert.deepEqual(await queryClient.fetchQuery(arky.me.getMe.query()), member);
  assert.deepEqual(queryClient.getQueryData(arky.me.getMe.key()), member);

  assert.deepEqual(calls.map((call) => [call.method, call.href, call.body]), [
    ["GET", `${apiUrl}/v1/tenants/${ids.tenant}/identities/${ids.user}`, null],
    ["POST", `${apiUrl}/v1/tenants/${ids.tenant}/carts/${ids.cart}/quote`, { language: "en" }],
    ["GET", `${apiUrl}/v1/identities/me`, null],
  ]);
  for (const call of calls) assert.ok(call.signal instanceof AbortSignal, call.href);
});

test("a read sends its request options with the call, also an order token and a read without params", async (context) => {
  const order = { id: ids.order };
  const countries = { items: [], cursor: null };
  const calls = recordFetch(context, (call) => (call.path === "/v1/platform/countries" ? countries : order));
  const queryClient = new QueryClient();
  const { hooks: shop } = hooksFor(visitorClient(), queryClient);
  const orderParams = { tenant_id: ids.tenant, id: ids.order };

  assert.deepEqual(await queryClient.fetchQuery(shop.commerce.order.get.query(orderParams, { request: { order_token: factoryOrderToken } })), order);
  assert.deepEqual(queryClient.getQueryData(shop.commerce.order.get.key(orderParams, { order_token: factoryOrderToken })), order);
  assert.equal(queryClient.getQueryData(shop.commerce.order.get.key(orderParams)), undefined);
  assert.deepEqual(await queryClient.fetchQuery(shop.tenant.country.find.query(undefined, { request: { locale: "bs" } })), countries);

  assert.deepEqual(calls.map((call) => [call.method, call.href]), [
    ["GET", `${apiUrl}/v1/client/tenants/${ids.tenant}/orders/${ids.order}`],
    ["GET", `${apiUrl}/v1/platform/countries`],
  ]);
  assert.equal(calls[0].headers.get("x-arky-order-token"), factoryOrderToken);
  assert.equal(calls[1].headers.has("x-arky-locale"), false);
  assert.equal(calls[1].headers.has("x-arky-order-token"), false);
  for (const call of calls) assert.ok(call.signal instanceof AbortSignal, call.href);

  const { hooks: arky } = hooksFor(admin(), queryClient);
  await queryClient.fetchQuery(arky.me.getMe.query(undefined, { request: { headers: { "x-request-label": "profile" } } }));
  assert.equal(calls[2].href, `${apiUrl}/v1/identities/me`);
  assert.equal(calls[2].headers.get("x-request-label"), "profile");
  assert.ok(calls[2].signal instanceof AbortSignal);
});

test("a write invalidates its group's prefix and the keys it names, then runs the caller's onSuccess", async (context) => {
  const updated = { id: ids.user, tenant_id: ids.tenant, updated_at: 2 };
  const calls = recordFetch(context, () => updated);
  const queryClient = new QueryClient();
  const { hooks: arky, queryClient: provided } = hooksFor(admin(), queryClient);
  assert.equal(provided, queryClient);
  const tenant_id = ids.tenant;
  const keys = {
    user: arky.identities.get.key({ tenant_id, id: ids.user }),
    users: arky.identities.find.key({ tenant_id }),
    suppressions: arky.identities.suppression.find.key({ tenant_id }),
    order: arky.commerce.order.get.key({ tenant_id, id: ids.order }),
    orders: arky.commerce.order.find.key({ tenant_id }),
    tenant: arky.tenant.get.key({ id: tenant_id }),
  };
  for (const key of Object.values(keys)) queryClient.setQueryData(key, { seeded: true });
  const invalidated = () => Object.fromEntries(Object.entries(keys).map(([name, key]) => [name, queryClient.getQueryState(key).isInvalidated]));

  const variables = { tenant_id, id: ids.user, expected_updated_at: 1, name: { first_name: "Ana", last_name: "Kovač" } };
  const ran = [];
  const save = new MutationObserver(
    queryClient,
    arky.identities.update.mutation({
      invalidates: [arky.commerce.order.key()],
      onSuccess: (data, received) => ran.push({ data, received, invalidated: invalidated() }),
    }),
  );
  assert.deepEqual(await save.mutate(variables), updated);
  assert.deepEqual(ran, [
    {
      data: updated,
      received: variables,
      invalidated: { user: true, users: true, suppressions: true, order: true, orders: true, tenant: false },
    },
  ]);
  assert.deepEqual(calls.map((call) => [call.method, call.href, call.body]), [
    ["PATCH", `${apiUrl}/v1/tenants/${tenant_id}/identities/${ids.user}`, { expected_updated_at: 1, name: { first_name: "Ana", last_name: "Kovač" } }],
  ]);
});

test("a write in a nested group invalidates only that group's prefix", async (context) => {
  const role = { id: ids.picked, key: "staff", permissions: [] };
  const calls = recordFetch(context, () => role);
  const queryClient = new QueryClient();
  const { hooks: arky } = hooksFor(admin(), queryClient);
  const tenant_id = ids.tenant;
  const tenantKey = arky.tenant.get.key({ id: tenant_id });
  const rolesKey = arky.tenant.role.find.key({ tenant_id });
  queryClient.setQueryData(tenantKey, { seeded: true });
  queryClient.setQueryData(rolesKey, { seeded: true });

  const variables = { tenant_id, id: ids.picked, key: "staff", permissions: [] };
  assert.deepEqual(await new MutationObserver(queryClient, arky.tenant.role.create.mutation()).mutate(variables), role);
  assert.equal(queryClient.getQueryState(rolesKey).isInvalidated, true);
  assert.equal(queryClient.getQueryState(tenantKey).isInvalidated, false);
  assert.deepEqual(calls.map((call) => [call.method, call.href, call.body]), [
    ["POST", `${apiUrl}/v1/tenants/${tenant_id}/roles`, { id: ids.picked, key: "staff", permissions: [] }],
  ]);
});

test("a write sends its request options with the call, also a write without params and an order token", async (context) => {
  const action = { type: "redirect", url: "https://pay.example.test" };
  const calls = recordFetch(context, (call) =>
    call.path === "/v1/identities/me" ? { id: ids.member } : call.path.endsWith("/payment-action") ? action : { id: ids.user, updated_at: 2 },
  );
  const queryClient = new QueryClient();
  const { hooks: arky } = hooksFor(admin(), queryClient);
  const { hooks: shop } = hooksFor(visitorClient(), queryClient);
  const label = { "x-request-label": "staff page" };
  const tokenKey = shop.commerce.order.get.key({ tenant_id: ids.tenant, id: ids.order }, { order_token: factoryOrderToken });
  queryClient.setQueryData(tokenKey, { seeded: true });

  const variables = { tenant_id: ids.tenant, id: ids.user, expected_updated_at: 1 };
  await new MutationObserver(queryClient, arky.identities.update.mutation({ request: { headers: label } })).mutate(variables);
  await new MutationObserver(queryClient, arky.me.delete.mutation({ request: { headers: label } })).mutate();
  const resume = new MutationObserver(queryClient, shop.commerce.order.resumePayment.mutation({ request: { order_token: factoryOrderToken } }));
  assert.deepEqual(await resume.mutate({ tenant_id: ids.tenant, order_id: ids.order }), action);

  assert.deepEqual(
    calls.map((call) => [call.method, call.href, call.body, call.headers.get("x-request-label"), call.headers.get("x-arky-order-token")]),
    [
      ["PATCH", `${apiUrl}/v1/tenants/${ids.tenant}/identities/${ids.user}`, { expected_updated_at: 1 }, "staff page", null],
      ["DELETE", `${apiUrl}/v1/identities/me`, null, "staff page", null],
      ["POST", `${apiUrl}/v1/client/tenants/${ids.tenant}/orders/${ids.order}/payment-action`, null, null, factoryOrderToken],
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

test("a person signed in at the Network tenant reads and deletes their own record with explicit tenant_id and no-param reads, and their delegate calls get hooks", async (context) => {
  const me = signedInMe(ids.member, ids.session);
  const deleting = { ...userRecord(ids.member), status: { type: "deleting" }, updated_at: 1_700_000_000_001 };
  const calls = recordFetch(context, (call) => (call.method === "DELETE" ? deleting : me));
  const queryClient = new QueryClient();
  const { hooks: portal } = hooksFor(networkClient(signedInStorage(ids.member, ids.session)), queryClient);
  assert.deepEqual(portal.identity.getMyTenants.key(), ["arky", "identity", "getMyTenants", undefined]);
  assert.deepEqual(portal.identity.getMe.key({ tenant_id: ids.network }), ["arky", "identity", "getMe", { tenant_id: ids.network }]);
  assert.deepEqual(await queryClient.fetchQuery(portal.identity.getMe.query({ tenant_id: ids.network })), me);
  assert.deepEqual(Object.keys(portal.delegates.find).sort(), ["key", "query"]);
  assert.deepEqual(Object.keys(portal.delegates.createIdentity).sort(), ["mutation"]);
  assert.deepEqual(await new MutationObserver(queryClient, portal.identity.deleteMe.mutation()).mutate(), deleting);
  assert.deepEqual(calls.map((call) => [call.method, call.path]), [
    ["GET", `/v1/client/tenants/${ids.network}/identities/me`],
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
  assert.deepEqual(hooks.commerce.order.find.key({ limit: 5 }), [
    "arky", "commerce", "order", "find", { limit: 5 }, { locale: "bs", market: "bih" },
  ]);
  const calls = recordFetch(context, () => ({ items: [], cursor: null }));
  await queryClient.fetchQuery(hooks.commerce.order.find.query({ limit: 5 }));
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.query]), [
    ["GET", `/v1/client/tenants/${ids.tenant}/orders`, { limit: "5" }],
  ]);
});
