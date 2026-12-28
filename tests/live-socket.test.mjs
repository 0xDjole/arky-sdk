import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import test from "node:test";
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient } from "@tanstack/react-query";
import {
  ArkyApiError,
  LiveSocketMultiplexer,
  buildLiveSocketUrl,
  createArky,
  initialize,
  isIndexCursorConflict,
  liveTopicKey,
} from "../dist/index.js";
import { createArkyReact, useLive } from "../dist/react.js";
import {
  accessToken,
  apiUrl,
  fixedIdFactories,
  ids,
  recordFetch,
  signedInStorage,
  storefrontIdentity,
} from "./helpers/arky-fixtures.mjs";

const flush = async (t) => {
  for (let i = 0; i < 6; i += 1) {
    await new Promise((resolve) => setImmediate(resolve));
    t?.mock.timers.tick(0);
    await Promise.resolve();
  }
};

async function waitForEvent(t, emitter, eventName, ready) {
  for (let i = 0; i < 50; i += 1) {
    if (ready()) return;
    t.mock.timers.tick(0);
    await new Promise((resolve) => setImmediate(resolve));
  }
  if (!ready()) {
    throw new Error(`Timed out waiting for ${eventName}`);
  }
}

function createFakeSocketPool() {
  const sockets = [];
  class FakeWebSocket {
    constructor(url) {
      this.url = url;
      this.readyState = 0;
      this.onopen = null;
      this.onclose = null;
      this.onerror = null;
      this.onmessage = null;
      this.sent = [];
      this.closedCalls = [];
      sockets.push(this);
    }
    send(data) {
      this.sent.push(JSON.parse(data));
    }
    close(code, reason) {
      this.closedCalls.push({ code, reason });
      this.readyState = 3;
    }
    emitOpen() {
      this.readyState = 1;
      this.onopen?.({});
    }
    emitMessage(frame) {
      this.onmessage?.({ data: JSON.stringify(frame) });
    }
    emitClose(code, reason) {
      this.readyState = 3;
      this.onclose?.(code === undefined ? {} : { code, reason });
    }
  }
  return { sockets, FakeWebSocket };
}

function createFakeDocument(initialState = "visible") {
  const listeners = new Map();
  const doc = {
    nodeType: 9,
    documentElement: null,
    visibilityState: initialState,
    createElement: null,
    createTextNode: (t) => ({ nodeType: 3, data: t, nodeValue: t }),
    createComment: (t) => ({ nodeType: 8, data: t }),
    addEventListener(type, fn) {
      let set = listeners.get(type);
      if (!set) {
        set = new Set();
        listeners.set(type, set);
      }
      set.add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
    dispatchVisibility(nextState) {
      this.visibilityState = nextState;
      for (const fn of listeners.get("visibilitychange") ?? []) {
        fn();
      }
    },
    listenerCount(type) {
      return listeners.get(type)?.size ?? 0;
    },
  };
  const makeNode = (tag) => ({
    nodeType: 1,
    tagName: tag.toUpperCase(),
    style: {},
    children: [],
    ownerDocument: doc,
    parentNode: null,
    appendChild(child) {
      child.parentNode = this;
      this.children.push(child);
      return child;
    },
    removeChild(child) {
      this.children = this.children.filter((x) => x !== child);
      return child;
    },
    insertBefore(child) {
      this.children.push(child);
      return child;
    },
    addEventListener() {},
    removeEventListener() {},
    setAttribute() {},
    removeAttribute() {},
  });
  doc.documentElement = makeNode("html");
  doc.createElement = makeNode;
  doc.defaultView = { HTMLIFrameElement: function HTMLIFrameElement() {} };
  return { doc, makeNode };
}

test("buildLiveSocketUrl, liveTopicKey and isIndexCursorConflict preserve exact wire shapes", () => {
  assert.equal(
    buildLiveSocketUrl("https://api.example.test///?ignored=1#hash", ids.space),
    `wss://api.example.test/v1/spaces/${ids.space}/live`,
  );
  assert.equal(
    buildLiveSocketUrl("http://localhost:8080/prefix/", ids.network),
    `ws://localhost:8080/prefix/v1/spaces/${ids.network}/live`,
  );
  assert.equal(liveTopicKey({ type: "product", id: "p1" }), "product:p1");
  assert.equal(liveTopicKey({ type: "booking_service", id: "s1" }), "booking_service:s1");
  assert.equal(liveTopicKey({ type: "booking_resource", id: "r1" }), "booking_resource:r1");
  assert.equal(liveTopicKey({ type: "order", id: "o1" }), "order:o1");
  assert.equal(liveTopicKey({ type: "cart", id: "c1" }), "cart:c1");
  assert.equal(liveTopicKey({ type: "conversation", id: "v1" }), "conversation:v1");
  assert.equal(liveTopicKey({ type: "record", id: "rec1" }), "record:rec1");
  assert.equal(liveTopicKey({ type: "collection", id: "col1" }), "collection:col1");
  assert.equal(liveTopicKey({ type: "index", index: "orders" }), "index:orders");
  assert.equal(liveTopicKey({ type: "indexes" }), "indexes");

  const conflict = new ArkyApiError({
    message: "Cursor expired",
    error: "INDEX.CURSOR_CONFLICT",
    statusCode: 409,
    validationErrors: [],
  });
  const notFoundError = new ArkyApiError({
    message: "Not found",
    error: "GENERAL.NOT_FOUND",
    statusCode: 404,
    validationErrors: [],
  });
  assert.equal(isIndexCursorConflict(conflict), true);
  assert.equal(isIndexCursorConflict(notFoundError), false);
  assert.equal(isIndexCursorConflict(new Error("INDEX.CURSOR_CONFLICT")), false);
});

test("LiveSocketMultiplexer shares one socket per (apiUrl, space_id), batches topics over 25 ms, refcounts and closes after grace", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const { sockets, FakeWebSocket } = createFakeSocketPool();
  let credentials = { token: accessToken, act_as: ids.member };
  const mux = new LiveSocketMultiplexer({
    apiUrl,
    getAuth: () => credentials,
    createWebSocket: (url) => new FakeWebSocket(url),
    closeGraceMs: 60,
    batchWindowMs: 25,
    debounceWindowMs: 30,
  });

  const statusesA = [];
  const eventsA = [];
  const eventsB = [];

  const unsubA = mux.subscribe(
    {
      space_id: ids.space,
      topics: [{ type: "product", id: ids.product }, { type: "index", index: "orders" }],
      onEvent: (event) => eventsA.push(event),
    },
    { onStatus: (status) => statusesA.push(status) },
  );

  assert.equal(sockets.length, 1);
  assert.equal(sockets[0].url, `wss://api.example.test/v1/spaces/${ids.space}/live`);
  assert.deepEqual(statusesA, ["connecting"]);

  const unsubB = mux.subscribe({
    space_id: ids.space,
    topics: [{ type: "product", id: ids.product }, { type: "order", id: ids.order }],
    onEvent: (event) => eventsB.push(event),
  });
  assert.equal(sockets.length, 1);

  sockets[0].emitOpen();
  assert.deepEqual(sockets[0].sent, [
    { type: "auth", token: accessToken, act_as: ids.member },
  ]);

  sockets[0].emitMessage({ type: "ready" });
  assert.deepEqual(statusesA, ["connecting", "ready"]);
  assert.equal(sockets[0].sent.length, 2);
  assert.equal(sockets[0].sent[1].type, "subscribe");
  assert.deepEqual(
    sockets[0].sent[1].topics.map(liveTopicKey).sort(),
    ["index:orders", `order:${ids.order}`, `product:${ids.product}`],
  );

  credentials = { token: accessToken, act_as: ids.otherUser };
  mux.notifyAuthChange();
  mux.notifyAuthChange();
  assert.equal(sockets[0].sent.length, 3);
  assert.deepEqual(sockets[0].sent[2], { type: "auth", token: accessToken, act_as: ids.otherUser });

  unsubA();
  t.mock.timers.tick(40);
  assert.equal(sockets[0].sent.length, 4);
  assert.deepEqual(sockets[0].sent[3], {
    type: "unsubscribe",
    topics: [{ type: "index", index: "orders" }],
  });
  assert.equal(sockets[0].closedCalls.length, 0);

  const unsubC = mux.subscribe({
    space_id: ids.space,
    topics: [{ type: "cart", id: ids.cart }, { type: "collection", id: ids.form }],
    onEvent: () => {},
  });
  const unsubD = mux.subscribe({
    space_id: ids.space,
    topics: [{ type: "record", id: ids.submission }],
    onEvent: () => {},
  });
  assert.equal(sockets[0].sent.length, 4);
  t.mock.timers.tick(40);
  assert.equal(sockets[0].sent.length, 5);
  assert.equal(sockets[0].sent[4].type, "subscribe");
  assert.equal(sockets[0].sent[4].topics.length, 3);

  unsubB();
  unsubC();
  unsubD();
  assert.equal(sockets[0].closedCalls.length, 0);
  t.mock.timers.tick(80);
  assert.equal(sockets[0].closedCalls.length, 1);
  assert.equal(statusesA.at(-1), "ready");
});

function patchGlobal(name, value) {
  const prevDesc = Object.getOwnPropertyDescriptor(globalThis, name);
  Object.defineProperty(globalThis, name, {
    value,
    configurable: true,
    writable: true,
    enumerable: true,
  });
  return () => {
    if (prevDesc) {
      Object.defineProperty(globalThis, name, prevDesc);
    } else {
      delete globalThis[name];
    }
  };
}

test("LiveSocketMultiplexer enforces 128-topic cap, isolates refused topics, debounces events and pauses while hidden", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const { doc } = createFakeDocument("hidden");
  const restoreDocument = patchGlobal("document", doc);
  const { sockets, FakeWebSocket } = createFakeSocketPool();

  try {
    const mux = new LiveSocketMultiplexer({
      apiUrl,
      getAuth: () => ({ token: accessToken }),
      createWebSocket: (url) => new FakeWebSocket(url),
      debounceWindowMs: 30,
      batchWindowMs: 10,
      closeGraceMs: 20,
      maxTopics: 3,
    });

    const refusedEvents = [];
    const validEvents = [];
    const overflowEvents = [];

    const u1 = mux.subscribe({
      space_id: ids.space,
      topics: [{ type: "product", id: "p1" }, { type: "order", id: "o1" }],
      onEvent: (event) => {
        if (event.type === "refused") refusedEvents.push(event);
        else validEvents.push(event);
      },
    });
    const u2 = mux.subscribe({
      space_id: ids.space,
      topics: [{ type: "cart", id: "c1" }, { type: "record", id: "r1" }],
      onEvent: (event) => overflowEvents.push(event),
    });

    sockets[0].emitOpen();
    sockets[0].emitMessage({ type: "ready" });
    const subscribedCount = sockets[0].sent
      .filter((frame) => frame.type === "subscribe")
      .flatMap((frame) => frame.topics).length;
    assert.equal(subscribedCount, 3);
    assert.deepEqual(overflowEvents, [
      { type: "refused", topic: { type: "record", id: "r1" }, code: "LIVE.TOPIC_LIMIT" },
    ]);

    sockets[0].emitMessage({ type: "refused", topic: { type: "order", id: "o1" }, code: "GENERAL.FORBIDDEN" });
    assert.deepEqual(refusedEvents, [
      { type: "refused", topic: { type: "order", id: "o1" }, code: "GENERAL.FORBIDDEN" },
    ]);

    sockets[0].emitMessage({ type: "event", topic: { type: "product", id: "p1" }, updated_at: 100 });
    sockets[0].emitMessage({ type: "event", topic: { type: "product", id: "p1" }, updated_at: 200 });
    t.mock.timers.tick(50);
    assert.equal(validEvents.length, 0);

    doc.dispatchVisibility("visible");
    assert.deepEqual(validEvents, [
      { type: "event", topic: { type: "product", id: "p1" }, updated_at: 200 },
    ]);

    sockets[0].emitMessage({ type: "event", topic: { type: "product", id: "p1" }, updated_at: 300 });
    sockets[0].emitMessage({ type: "event", topic: { type: "product", id: "p1" }, updated_at: 400 });
    assert.equal(validEvents.length, 1);
    t.mock.timers.tick(50);
    assert.deepEqual(validEvents, [
      { type: "event", topic: { type: "product", id: "p1" }, updated_at: 200 },
      { type: "event", topic: { type: "product", id: "p1" }, updated_at: 400 },
    ]);

    u1();
    u2();
    t.mock.timers.tick(40);
    assert.equal(doc.listenerCount("visibilitychange"), 0);
  } finally {
    restoreDocument();
  }
});

test("a confirmed subscription asks only its own subscribers to read again, once per confirmation", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const { sockets, FakeWebSocket } = createFakeSocketPool();
  const mux = new LiveSocketMultiplexer({
    apiUrl,
    getAuth: () => ({ token: accessToken }),
    createWebSocket: (url) => new FakeWebSocket(url),
    batchWindowMs: 5,
    debounceWindowMs: 10,
    closeGraceMs: 20,
  });
  const orders = [];
  const product = [];
  const unsubOrders = mux.subscribe({
    space_id: ids.space,
    topics: [{ type: "index", index: "orders" }],
    onEvent: (event) => orders.push(event),
  });
  const unsubProduct = mux.subscribe({
    space_id: ids.space,
    topics: [{ type: "product", id: ids.product }],
    onEvent: (event) => product.push(event),
  });
  sockets[0].emitOpen();
  sockets[0].emitMessage({ type: "ready" });
  t.mock.timers.tick(25);
  assert.deepEqual([orders, product], [[], []]);

  sockets[0].emitMessage({ type: "subscribed", topics: [{ type: "index", index: "orders" }] });
  t.mock.timers.tick(25);
  assert.deepEqual([orders, product], [[{ type: "resync" }], []]);

  sockets[0].emitMessage({ type: "subscribed", topics: [{ type: "product", id: ids.product }] });
  sockets[0].emitMessage({ type: "event", topic: { type: "product", id: ids.product }, updated_at: 5 });
  t.mock.timers.tick(25);
  assert.deepEqual([orders, product], [[{ type: "resync" }], [{ type: "resync" }]]);

  unsubOrders();
  unsubProduct();
  t.mock.timers.tick(40);
});

test("LiveSocketMultiplexer reconnects with backoff, replays topics and emits resync once they stand again", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const { sockets, FakeWebSocket } = createFakeSocketPool();
  const mux = new LiveSocketMultiplexer({
    apiUrl,
    getAuth: () => ({ token: accessToken }),
    createWebSocket: (url) => new FakeWebSocket(url),
    reconnectMinMs: 25,
    reconnectMaxMs: 60,
    debounceWindowMs: 15,
    closeGraceMs: 20,
    random: () => 0.5,
  });

  const events = [];
  const statuses = [];
  const unsub = mux.subscribe(
    {
      space_id: ids.space,
      topics: [{ type: "indexes" }],
      onEvent: (event) => events.push(event),
    },
    { onStatus: (status) => statuses.push(status) },
  );

  sockets[0].emitOpen();
  sockets[0].emitMessage({ type: "ready" });
  sockets[0].emitClose();
  assert.equal(statuses.at(-1), "reconnecting");

  t.mock.timers.tick(50);
  assert.equal(sockets.length, 2);
  sockets[1].emitOpen();
  sockets[1].emitMessage({ type: "ready" });
  assert.deepEqual(sockets[1].sent, [
    { type: "auth", token: accessToken },
    { type: "subscribe", topics: [{ topic: { type: "indexes" } }] },
  ]);
  t.mock.timers.tick(30);
  assert.deepEqual(events, []);

  sockets[1].emitMessage({ type: "subscribed", topics: [{ type: "indexes" }] });
  t.mock.timers.tick(30);
  assert.deepEqual(events, [{ type: "resync" }]);

  unsub();
  t.mock.timers.tick(40);
});

test("arky.live.subscribe and store.live.subscribe wire client auth and explicit react useLive hook", async (context) => {
  context.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const emitter = new EventEmitter();
  const { doc, makeNode } = createFakeDocument("visible");
  const prevISAct = globalThis.IS_REACT_ACT_ENVIRONMENT;
  globalThis.IS_REACT_ACT_ENVIRONMENT = false;
  const { sockets, FakeWebSocket } = createFakeSocketPool();
  const restoreDocument = patchGlobal("document", doc);
  const restoreWindow = patchGlobal("window", globalThis);
  const restoreWebSocket = patchGlobal("WebSocket", FakeWebSocket);

  let recordFetches = 0;
  let catalogFetches = 0;
  let customFetches = 0;
  recordFetch(context, (call) => {
    if (call.path.endsWith(`/collection-records/${ids.submission}`)) {
      recordFetches += 1;
      return {
        id: ids.submission,
        space_id: ids.network,
        collection_id: ids.form,
        key: "shared-guide",
        fields: [],
        status: { type: "active" },
        created_at: 1,
        updated_at: 1,
      };
    }
    if (call.path.endsWith("/catalog-items/query")) {
      catalogFetches += 1;
      return { items: [{ id: ids.product }], cursor: null };
    }
    if (call.path === "/v1/identities/me/memberships/query") {
      return { items: [{ id: ids.member }], cursor: null };
    }
    if (call.path.endsWith(`/products/${ids.product}`)) {
      customFetches += 1;
      return { id: ids.product, key: "item" };
    }
    return { items: [], cursor: null };
  });

  try {
    const client = createArky({
      apiUrl,
      ...fixedIdFactories,
      sessionStorage: signedInStorage(),
    });
    const store = initialize(storefrontIdentity, {
      apiUrl,
      ...fixedIdFactories,
      sessionStorage: signedInStorage(),
    });
    assert.equal(typeof client.live.subscribe, "function");
    assert.equal(typeof store.live.subscribe, "function");

    const storeDirectUnsub = store.live.subscribe([{ type: "indexes" }], () => {});
    assert.equal(sockets.length, 1);
    assert.equal(sockets[0].url, `wss://api.example.test/v1/spaces/${ids.space}/live`);
    sockets[0].emitOpen();
    assert.deepEqual(sockets[0].sent[0], { type: "auth", token: accessToken });
    client.setActAs(ids.member);
    storeDirectUnsub();

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { ArkyProvider, useArky } = createArkyReact();
    const results = {};

    function Probe() {
      const hooks = useArky();
      results.record = hooks.content.collectionRecord.get.useQuery({
        space_id: ids.space,
        id: ids.submission,
      });
      results.catalog = hooks.commerce.catalog.find.useInfiniteQuery({
        space_id: ids.space,
        index: "storefront",
      });
      results.memberships = hooks.me.findMemberships.useQuery({
        index: "my-memberships",
      });
      results.product = hooks.commerce.product.get.useQuery({
        space_id: ids.space,
        id: ids.product,
      });
      useLive(
        ids.space,
        [
          { type: "record", id: ids.submission },
          { type: "index", index: "storefront" },
          { type: "product", id: ids.product },
        ],
        [
          hooks.content.collectionRecord.get.key({ space_id: ids.space, id: ids.submission }),
          hooks.commerce.catalog.find.infiniteKey({ space_id: ids.space, index: "storefront" }),
          hooks.commerce.product.get.key({ space_id: ids.space, id: ids.product }),
        ],
      );
      return null;
    }

    const root = createRoot(makeNode("div"));
    const unsubscribeCache = queryClient.getQueryCache().subscribe(() => emitter.emit("update"));
    context.after(unsubscribeCache);
    root.render(createElement(ArkyProvider, { client, queryClient }, createElement(Probe)));
    await waitForEvent(
      context,
      emitter,
      "update",
      () => [results.record, results.memberships, results.catalog, results.product].every((query) => query?.isFetched),
    );
    await flush(context);

    assert.equal(results.record.data?.space_id, ids.network);
    assert.equal(results.memberships.data?.items?.length, 1);
    assert.equal(results.catalog.data?.pages?.length, 1);

    const spaceSockets = sockets.filter((s) => s.url === `wss://api.example.test/v1/spaces/${ids.space}/live`);
    const networkSockets = sockets.filter((s) => s.url === `wss://api.example.test/v1/spaces/${ids.network}/live`);
    assert.equal(networkSockets.length, 0);
    assert.ok(spaceSockets.length >= 1);

    const activeSocket = spaceSockets.at(-1);
    activeSocket.emitOpen();
    activeSocket.emitMessage({ type: "ready" });
    context.mock.timers.tick(50);

    const subscribed = activeSocket.sent
      .filter((frame) => frame.type === "subscribe")
      .flatMap((frame) => frame.topics)
      .map(liveTopicKey);
    assert.ok(subscribed.includes(`record:${ids.submission}`));
    assert.ok(subscribed.includes("index:storefront"));
    assert.ok(subscribed.includes(`product:${ids.product}`));

    const beforeRecord = recordFetches;
    const beforeCatalog = catalogFetches;
    const beforeProduct = customFetches;
    activeSocket.emitMessage({ type: "event", topic: { type: "record", id: ids.submission }, updated_at: 10 });
    activeSocket.emitMessage({ type: "event", topic: { type: "index", index: "storefront" }, updated_at: 11 });
    activeSocket.emitMessage({ type: "event", topic: { type: "product", id: ids.product }, updated_at: 12 });
    context.mock.timers.tick(80);
    await flush(context);

    assert.ok(recordFetches > beforeRecord);
    assert.ok(catalogFetches > beforeCatalog);
    assert.ok(customFetches > beforeProduct);

    root.unmount();
    await flush(context);
    context.mock.timers.tick(600);
  } finally {
    restoreWebSocket();
    restoreWindow();
    restoreDocument();
    globalThis.IS_REACT_ACT_ENVIRONMENT = prevISAct;
  }
});

test("LiveSocketMultiplexer refreshes auth on 4001 close, isolates separate clients, and avoids re-subscribing refused topics on reauth", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const { sockets, FakeWebSocket } = createFakeSocketPool();
  let currentToken = "expired-token";
  let refreshCalls = 0;

  const muxA = new LiveSocketMultiplexer({
    apiUrl,
    getAuth: () => ({ token: currentToken }),
    onAuthFailure: async (failedToken) => {
      refreshCalls += 1;
      assert.equal(failedToken, "expired-token");
      currentToken = "fresh-token";
      return true;
    },
    createWebSocket: (url) => new FakeWebSocket(url),
    batchWindowMs: 10,
    debounceWindowMs: 10,
    closeGraceMs: 20,
    reconnectMinMs: 500,
  });

  const muxB = new LiveSocketMultiplexer({
    apiUrl,
    getAuth: () => ({ token: "other-client-token" }),
    createWebSocket: (url) => new FakeWebSocket(url),
    batchWindowMs: 10,
    debounceWindowMs: 10,
    closeGraceMs: 20,
  });

  const unsubA = muxA.subscribe({
    space_id: ids.space,
    topics: [{ type: "indexes" }, { type: "order", id: ids.order }],
    onEvent: () => {},
  });
  const unsubB = muxB.subscribe({
    space_id: ids.space,
    topics: [{ type: "indexes" }],
    onEvent: () => {},
  });

  assert.equal(sockets.length, 2);
  sockets[0].emitOpen();
  sockets[1].emitOpen();
  assert.deepEqual(sockets[0].sent[0], { type: "auth", token: "expired-token" });
  assert.deepEqual(sockets[1].sent[0], { type: "auth", token: "other-client-token" });

  sockets[0].emitClose(4001, "unauthorized");
  await flush(t);
  assert.equal(refreshCalls, 1);
  assert.equal(sockets.length, 3);
  sockets[2].emitOpen();
  assert.deepEqual(sockets[2].sent[0], { type: "auth", token: "fresh-token" });
  sockets[2].emitMessage({ type: "ready" });
  sockets[2].emitMessage({
    type: "subscribed",
    topics: [{ type: "indexes" }, { type: "order", id: ids.order }],
  });

  currentToken = "demoted-token";
  muxA.notifyAuthChange();
  sockets[2].emitMessage({ type: "refused", topic: { type: "order", id: ids.order }, code: "forbidden" });
  const sentBeforeReady = sockets[2].sent.length;
  sockets[2].emitMessage({ type: "ready" });
  const sentAfterReady = sockets[2].sent.slice(sentBeforeReady);
  assert.equal(sentAfterReady.length, 0);

  unsubA();
  unsubB();
  t.mock.timers.tick(40);
});

test("LiveSocketMultiplexer emits resync on fast reconnects via online event, 4001 auth recovery, and notifyAuthChange", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const windowListeners = new Map();
  const fakeWindow = {
    addEventListener(type, fn) {
      let set = windowListeners.get(type);
      if (!set) {
        set = new Set();
        windowListeners.set(type, set);
      }
      set.add(fn);
    },
    removeEventListener(type, fn) {
      windowListeners.get(type)?.delete(fn);
    },
    dispatch(type) {
      for (const fn of windowListeners.get(type) ?? []) {
        fn();
      }
    },
  };
  const restoreWindow = patchGlobal("window", fakeWindow);
  const { sockets, FakeWebSocket } = createFakeSocketPool();

  try {
    let currentToken = "token-1";
    let authFailureMode = "recover";
    const mux = new LiveSocketMultiplexer({
      apiUrl,
      getAuth: () => ({ token: currentToken }),
      onAuthFailure: async () => {
        if (authFailureMode === "recover") {
          currentToken = "token-2";
          return true;
        }
        if (authFailureMode === "external") {
          currentToken = "token-3";
          return false;
        }
        return false;
      },
      createWebSocket: (url) => new FakeWebSocket(url),
      reconnectMinMs: 500,
      reconnectMaxMs: 1000,
      debounceWindowMs: 10,
      batchWindowMs: 10,
      closeGraceMs: 20,
    });

    const events = [];
    const statuses = [];
    const unsub = mux.subscribe(
      {
        space_id: ids.space,
        topics: [{ type: "indexes" }],
        onEvent: (event) => events.push(event),
      },
      { onStatus: (status) => statuses.push(status) },
    );

    sockets[0].emitOpen();
    sockets[0].emitMessage({ type: "ready" });
    t.mock.timers.tick(25);
    assert.deepEqual(events, []);

    currentToken = "token-1b";
    mux.notifyAuthChange();
    sockets[0].emitMessage({ type: "ready" });
    t.mock.timers.tick(25);
    assert.deepEqual(events, []);

    sockets[0].emitClose();
    assert.equal(statuses.at(-1), "reconnecting");
    fakeWindow.dispatch("online");
    assert.equal(sockets.length, 2);
    assert.equal(statuses.at(-1), "reconnecting");
    sockets[1].emitOpen();
    sockets[1].emitMessage({ type: "ready" });
    sockets[1].emitMessage({ type: "subscribed", topics: [{ type: "indexes" }] });
    t.mock.timers.tick(25);
    assert.deepEqual(events, [{ type: "resync" }]);

    authFailureMode = "recover";
    sockets[1].emitClose(4001, "unauthorized");
    await flush(t);
    assert.equal(sockets.length, 3);
    assert.equal(statuses.at(-1), "reconnecting");
    sockets[2].emitOpen();
    sockets[2].emitMessage({ type: "ready" });
    sockets[2].emitMessage({ type: "subscribed", topics: [{ type: "indexes" }] });
    t.mock.timers.tick(25);
    assert.deepEqual(events, [{ type: "resync" }, { type: "resync" }]);

    authFailureMode = "external";
    sockets[2].emitClose(4001, "unauthorized");
    await flush(t);
    assert.equal(sockets.length, 4);
    sockets[3].emitOpen();
    sockets[3].emitMessage({ type: "ready" });
    sockets[3].emitMessage({ type: "subscribed", topics: [{ type: "indexes" }] });
    t.mock.timers.tick(25);
    assert.deepEqual(events, [{ type: "resync" }, { type: "resync" }, { type: "resync" }]);

    authFailureMode = "fail";
    sockets[3].emitClose(4001, "unauthorized");
    await flush(t);
    assert.equal(statuses.at(-1), "closed");
    assert.equal(sockets.length, 4);

    currentToken = "token-4";
    mux.notifyAuthChange();
    assert.equal(sockets.length, 5);
    assert.equal(statuses.at(-1), "reconnecting");
    sockets[4].emitOpen();
    sockets[4].emitMessage({ type: "ready" });
    sockets[4].emitMessage({ type: "subscribed", topics: [{ type: "indexes" }] });
    t.mock.timers.tick(25);
    assert.deepEqual(events, [{ type: "resync" }, { type: "resync" }, { type: "resync" }, { type: "resync" }]);

    unsub();
    t.mock.timers.tick(40);
    assert.equal(windowListeners.get("online")?.size ?? 0, 0);
  } finally {
    restoreWindow();
  }
});

async function openLiveList(context) {
  context.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const emitter = new EventEmitter();
  const { doc, makeNode } = createFakeDocument("visible");
  const prevISAct = globalThis.IS_REACT_ACT_ENVIRONMENT;
  globalThis.IS_REACT_ACT_ENVIRONMENT = false;
  const { sockets, FakeWebSocket } = createFakeSocketPool();
  const restoreDocument = patchGlobal("document", doc);
  const restoreWindow = patchGlobal("window", globalThis);
  const restoreWebSocket = patchGlobal("WebSocket", FakeWebSocket);
  const page = { sockets, waiting: [], stored: "before", list: undefined };
  recordFetch(context, (call) => {
    if (!call.path.endsWith("/catalog-items/query")) return { items: [], cursor: null };
    const answer = { items: [{ id: ids.product, key: page.stored }], cursor: null };
    return new Promise((resolve) => {
      page.waiting.push(() => resolve(answer));
      emitter.emit("update");
    });
  });
  const client = createArky({ apiUrl, ...fixedIdFactories, sessionStorage: signedInStorage() });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const unsubscribeCache = queryClient.getQueryCache().subscribe(() => emitter.emit("update"));
  const until = async (ready) => {
    await waitForEvent(context, emitter, "update", ready);
    await flush(context);
  };
  const { ArkyProvider, useArky } = createArkyReact();
  const topic = { type: "index", index: "storefront" };
  let queryKey;
  function Probe({ live = true, furtherKeys = [] }) {
    const hooks = useArky();
    const scope = { space_id: ids.space, index: "storefront" };
    queryKey = hooks.commerce.catalog.find.key(scope);
    page.list = hooks.commerce.catalog.find.useQuery(scope);
    page.shown = { live, furtherKeys };
    emitter.emit("update");
    useLive(ids.space, [topic], [queryKey, ...furtherKeys], live);
    return null;
  }
  const root = createRoot(makeNode("div"));
  const show = async (shown) => {
    root.render(createElement(ArkyProvider, { client, queryClient }, createElement(Probe, shown)));
    await until(() => page.shown?.live === shown.live && page.shown.furtherKeys === shown.furtherKeys);
    await flush(context);
  };
  root.render(createElement(ArkyProvider, { client, queryClient }, createElement(Probe)));
  context.after(async () => {
    unsubscribeCache();
    root.unmount();
    await flush(context);
    context.mock.timers.tick(600);
    restoreWebSocket();
    restoreWindow();
    restoreDocument();
    globalThis.IS_REACT_ACT_ENVIRONMENT = prevISAct;
  });
  await until(() => page.waiting.length === 1 && sockets.length === 1);
  sockets[0].emitOpen();
  sockets[0].emitMessage({ type: "ready" });
  return {
    page,
    until,
    confirmed: () => sockets[0].emitMessage({ type: "subscribed", topics: [topic] }),
    changed: (updated_at) => sockets[0].emitMessage({ type: "event", topic, updated_at }),
    show,
    unmount: async () => {
      root.unmount();
      await flush(context);
    },
    isOld: () => queryClient.getQueryState(queryKey).isInvalidated,
  };
}

test("useLive reads a list again when its subscription is confirmed or an event lands during the first read", async (context) => {
  const { page, until, confirmed, changed } = await openLiveList(context);
  const { waiting } = page;
  page.stored = "changed while the page opened";
  confirmed();
  context.mock.timers.tick(60);
  await flush(context);
  assert.equal(waiting.length, 1);
  waiting[0]();
  await until(() => waiting.length === 2);
  assert.equal(page.list.data.items[0].key, "before");
  waiting[1]();
  await until(() => page.list.data.items[0].key === "changed while the page opened");

  page.stored = "changed later";
  changed(9);
  context.mock.timers.tick(1030);
  await until(() => waiting.length === 3);
  waiting[2]();
  await until(() => page.list.data.items[0].key === "changed later");
  context.mock.timers.tick(60);
  await flush(context);
  assert.equal(waiting.length, 3);
});

test("useLive reads changes that land shortly after one another once, and a change after a quiet while at once", async (context) => {
  const { page, until, confirmed, changed, unmount, isOld } = await openLiveList(context);
  const { waiting } = page;
  waiting[0]();
  await until(() => page.list.data?.items[0].key === "before");
  confirmed();
  context.mock.timers.tick(30);
  await until(() => waiting.length === 2);
  waiting[1]();
  await until(() => page.list.fetchStatus === "idle");
  for (const version of [10, 11, 12, 13]) {
    page.stored = `version ${version}`;
    changed(version);
    context.mock.timers.tick(80);
  }
  assert.equal(waiting.length, 2);
  context.mock.timers.tick(1000);
  await until(() => waiting.length === 3);
  waiting[2]();
  await until(() => page.list.data.items[0].key === "version 13");
  context.mock.timers.tick(1200);
  await flush(context);
  assert.equal(waiting.length, 3);

  page.stored = "after a while";
  const asked = Date.now();
  changed(20);
  context.mock.timers.tick(30);
  await until(() => waiting.length === 4);
  assert.ok(Date.now() - asked < 500);
  waiting[3]();
  await until(() => page.list.data.items[0].key === "after a while");

  changed(21);
  context.mock.timers.tick(80);
  await flush(context);
  assert.equal(waiting.length, 4);
  assert.equal(isOld(), false);
  await unmount();
  await until(isOld);
  context.mock.timers.tick(1200);
  await flush(context);
  assert.equal(waiting.length, 4);
});

test("useLive only marks a list as old once it is switched off, and reads it no more", async (context) => {
  const { page, until, confirmed, changed, show, isOld } = await openLiveList(context);
  const { waiting } = page;
  waiting[0]();
  await until(() => page.list.data?.items[0].key === "before");
  confirmed();
  context.mock.timers.tick(30);
  await until(() => waiting.length === 2);
  waiting[1]();
  await until(() => page.list.fetchStatus === "idle");
  changed(10);
  context.mock.timers.tick(80);
  await flush(context);
  assert.equal(waiting.length, 2);
  assert.equal(isOld(), false);
  await show({ live: false, furtherKeys: [] });
  assert.equal(isOld(), true);
  context.mock.timers.tick(1200);
  await flush(context);
  assert.equal(waiting.length, 2);
});

test("useLive doesn't repeat a first read that ends after it was switched off", async (context) => {
  const { page, until, confirmed, show, isOld } = await openLiveList(context);
  const { waiting } = page;
  page.stored = "changed while the page opened";
  confirmed();
  context.mock.timers.tick(60);
  await flush(context);
  assert.equal(waiting.length, 1);
  await show({ live: false, furtherKeys: [] });
  waiting[0]();
  await until(() => page.list.data?.items[0].key === "before");
  await until(isOld);
  context.mock.timers.tick(100);
  await flush(context);
  assert.equal(waiting.length, 1);
});

test("useLive reads a change that waits when the page begins to read more", async (context) => {
  const { page, until, confirmed, changed, show } = await openLiveList(context);
  const { waiting } = page;
  waiting[0]();
  await until(() => page.list.data?.items[0].key === "before");
  confirmed();
  context.mock.timers.tick(30);
  await until(() => waiting.length === 2);
  waiting[1]();
  await until(() => page.list.fetchStatus === "idle");
  page.stored = "changed just before";
  changed(10);
  context.mock.timers.tick(80);
  await flush(context);
  assert.equal(waiting.length, 2);
  await show({ live: true, furtherKeys: [["the page's second list"]] });
  assert.equal(waiting.length, 3);
  waiting[2]();
  await until(() => page.list.data.items[0].key === "changed just before");
  context.mock.timers.tick(1200);
  await flush(context);
  assert.equal(waiting.length, 3);
});
