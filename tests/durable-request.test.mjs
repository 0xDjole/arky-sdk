import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { createArky } from "../dist/index.js";
import {
  ExclusiveLockManager,
  MemoryStorage,
} from "./helpers/durable-request-fixtures.mjs";
import {
  apiUrl,
  checkoutRequest,
  fixedIdFactories,
  storefrontIdentity,
  storedCheckoutRequest,
  visitorStorage,
} from "./helpers/arky-fixtures.mjs";

let importNonce = 0;

async function importDurableRequests() {
  const url = new URL("../dist/utils.js", import.meta.url);
  url.searchParams.set("durable-request-test", String(++importNonce));
  return import(url.href);
}

const originalDescriptors = new Map(
  ["localStorage", "navigator"].map((name) => [
    name,
    Object.getOwnPropertyDescriptor(globalThis, name),
  ]),
);

function installGlobal(name, value) {
  Object.defineProperty(globalThis, name, {
    configurable: true,
    writable: true,
    value,
  });
}

function restoreGlobals() {
  for (const [name, descriptor] of originalDescriptors) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor);
    else delete globalThis[name];
  }
}

afterEach(restoreGlobals);

function installBrowserState(
  storage = new MemoryStorage(),
  locks = new ExclusiveLockManager(),
) {
  installGlobal("localStorage", storage);
  installGlobal("navigator", { locks });
  return { storage, locks };
}

test("durable requests persist the immutable request and reuse it after a module remount", async () => {
  const { storage } = installBrowserState();
  const firstModule = await importDurableRequests();
  const storageKey = "arky:order-refund:space-1:order-1";
  const request = { order_id: "order-1", refund_id: "refund-1", amount: 1250 };

  const first = await firstModule.withDurableRequestLock(
    storageKey,
    "refund",
    async () =>
      firstModule.getOrCreateDurableRequest(storageKey, request, "refund"),
  );
  const envelope = JSON.parse(storage.getItem(storageKey));
  assert.deepEqual(Object.keys(envelope), ["requestJson"]);
  assert.equal(envelope.requestJson, JSON.stringify(request));

  const remountedModule = await importDurableRequests();
  const remounted = await remountedModule.withDurableRequestLock(
    storageKey,
    "refund",
    async () =>
      remountedModule.getOrCreateDurableRequest(storageKey, request, "refund"),
  );
  assert.equal(remounted.requestJson, first.requestJson);
  assert.deepEqual(remountedModule.durableRequestPayload(remounted), request);
  assert.notEqual(
    storage.getItem(storageKey),
    null,
    "a read or remount must not clear the operation",
  );
});

test("durable request storage fails closed for unavailable, corrupt, unreadable, or unverifiable state", async (t) => {
  const operations = await importDurableRequests();
  const storageKey = "arky:provider:test-storage";
  const request = { action: "charge", amount: 500 };

  await t.test("unavailable localStorage", () => {
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get() {
        throw new Error("blocked");
      },
    });
    assert.throws(
      () =>
        operations.getOrCreateDurableRequest(storageKey, request, "payment"),
      /durable request storage is unavailable/,
    );
  });

  for (const [name, raw] of [
    ["invalid JSON", "{"],
    ["invalid envelope", JSON.stringify({ unexpected: "operation-only" })],
    ["invalid saved request", JSON.stringify({ requestJson: "{" })],
  ]) {
    await t.test(name, () => {
      const storage = new MemoryStorage();
      storage.seed(storageKey, raw);
      installBrowserState(storage);
      assert.throws(
        () =>
          operations.getOrCreateDurableRequest(storageKey, request, "payment"),
        (error) =>
          error?.name === "DurableRequestError" &&
          error.code === "storage" &&
          /corrupt|invalid/.test(error.message),
      );
    });
  }

  await t.test("unreadable state", () => {
    installBrowserState(
      new MemoryStorage({ readError: new Error("read failed") }),
    );
    assert.throws(
      () =>
        operations.getOrCreateDurableRequest(storageKey, request, "payment"),
      /durable request state cannot be read/,
    );
  });

  await t.test("unwritable state", () => {
    installBrowserState(
      new MemoryStorage({ writeError: new Error("write failed") }),
    );
    assert.throws(
      () =>
        operations.getOrCreateDurableRequest(storageKey, request, "payment"),
      /durable request state cannot be saved/,
    );
  });

  await t.test("discarded write fails read-back verification", () => {
    installBrowserState(new MemoryStorage({ discardWrites: true }));
    assert.throws(
      () =>
        operations.getOrCreateDurableRequest(storageKey, request, "payment"),
      /durable request state was not saved/,
    );
  });
});

test("durable request clear verifies the exact saved state and physical removal", async (t) => {
  const operations = await importDurableRequests();
  const storageKey = "arky:provider:test-clear";
  const request = { action: "refund", refund_id: "refund-1", amount: 250 };

  await t.test("exact state is physically removed", () => {
    const storage = new MemoryStorage();
    installBrowserState(storage);
    const saved = operations.getOrCreateDurableRequest(
      storageKey,
      request,
      "refund",
    );
    operations.clearDurableRequest(saved, "refund");
    assert.equal(storage.getItem(storageKey), null);
  });

  await t.test("missing state is not accepted as a clear", () => {
    installBrowserState();
    assert.throws(
      () =>
        operations.clearDurableRequest(
          { storageKey, requestJson: JSON.stringify(request) },
          "refund",
        ),
      /durable request state changed before it could be cleared/,
    );
  });

  await t.test("changed state cannot be cleared", () => {
    const storage = new MemoryStorage();
    installBrowserState(storage);
    const saved = operations.getOrCreateDurableRequest(
      storageKey,
      request,
      "refund",
    );
    storage.seed(
      storageKey,
      JSON.stringify({
        requestJson: JSON.stringify({ ...request, amount: 251 }),
      }),
    );
    assert.throws(
      () => operations.clearDurableRequest(saved, "refund"),
      /durable request state changed before it could be cleared/,
    );
  });

  await t.test("remove failure retains the operation", () => {
    const storage = new MemoryStorage({
      removeError: new Error("remove failed"),
    });
    installBrowserState(storage);
    const saved = operations.getOrCreateDurableRequest(
      storageKey,
      request,
      "refund",
    );
    assert.throws(
      () => operations.clearDurableRequest(saved, "refund"),
      /could not be cleared/,
    );
    assert.notEqual(storage.getItem(storageKey), null);
  });

  await t.test("discarded remove fails read-back verification", () => {
    const storage = new MemoryStorage({ discardRemoves: true });
    installBrowserState(storage);
    const saved = operations.getOrCreateDurableRequest(
      storageKey,
      request,
      "refund",
    );
    assert.throws(
      () => operations.clearDurableRequest(saved, "refund"),
      /was not cleared/,
    );
    assert.notEqual(storage.getItem(storageKey), null);
  });
});

test("Web Locks contention rejects concurrently, while missing Web Locks fall back to a per-key in-process queue", async (t) => {
  const operations = await importDurableRequests();
  const storageKey = "arky:provider:test-lock";

  await t.test("unavailable Web Locks serialize same-key tasks without blocking other keys", async () => {
    installGlobal("navigator", {});
    const events = [];
    let releaseFirst;
    let markFirstEntered;
    const firstEntered = new Promise((resolve) => (markFirstEntered = resolve));
    const firstGate = new Promise((resolve) => (releaseFirst = resolve));

    const first = operations.withDurableRequestLock(storageKey, "payment", async () => {
      events.push("first:start");
      markFirstEntered();
      await firstGate;
      events.push("first:end");
      return "first-result";
    });
    await firstEntered;

    const second = operations.withDurableRequestLock(storageKey, "payment", async () => {
      events.push("second:start");
      return "second-result";
    });

    const otherKey = await operations.withDurableRequestLock(`${storageKey}:other`, "payment", async () => {
      events.push("other:run");
      return "other-result";
    });
    assert.equal(otherKey, "other-result");
    assert.deepEqual(events, ["first:start", "other:run"]);

    releaseFirst();
    assert.deepEqual(await Promise.all([first, second]), ["first-result", "second-result"]);
    assert.deepEqual(events, ["first:start", "other:run", "first:end", "second:start"]);

    await assert.rejects(
      operations.withDurableRequestLock(storageKey, "payment", async () => {
        throw new Error("boom");
      }),
      /boom/,
    );
    assert.equal(
      await operations.withDurableRequestLock(storageKey, "payment", async () => "recovered"),
      "recovered",
    );
  });

  await t.test("immediate contention", async () => {
    installGlobal("navigator", {
      locks: { request: async (_name, _options, callback) => callback(null) },
    });
    let calls = 0;
    await assert.rejects(
      operations.withDurableRequestLock(storageKey, "payment", async () => {
        calls += 1;
      }),
      (error) => {
        assert.ok(error instanceof operations.DurableRequestError);
        assert.equal(error.code, "busy");
        assert.notEqual(error.code, "storage");
        assert.match(error.message, /already running in this or another tab/);
        return true;
      },
    );
    assert.equal(calls, 0);
  });

  await t.test(
    "a second tab is rejected while the first request owns the lock",
    async () => {
      const locks = new ExclusiveLockManager();
      installGlobal("navigator", { locks });
      let releaseFirst;
      let markEntered;
      const entered = new Promise((resolve) => (markEntered = resolve));
      const gate = new Promise((resolve) => (releaseFirst = resolve));
      let firstCalls = 0;
      let secondCalls = 0;

      const first = operations.withDurableRequestLock(
        storageKey,
        "payment",
        async () => {
          firstCalls += 1;
          markEntered();
          await gate;
        },
      );
      await entered;
      await assert.rejects(
        operations.withDurableRequestLock(storageKey, "payment", async () => {
          secondCalls += 1;
        }),
        (error) => error instanceof operations.DurableRequestError && error.code === "busy",
      );
      releaseFirst();
      await first;
      assert.equal(firstCalls, 1);
      assert.equal(secondCalls, 0);
    },
  );
});

test("the exact saved request of a fulfillment split survives a changed selection and can be resumed", async () => {
  const { storage } = installBrowserState();
  const operations = await importDurableRequests();
  const storageKey = "arky:fulfillment:space-1:order-1";
  const originalRequest = {
    fulfillment_id: "6ba7b813-9dad-41d1-80b4-00c04fd430c8",
    command: {
      type: "split",
      fulfillment_id: "6ba7b810-9dad-41d1-80b4-00c04fd430c8",
      to_location_id: "6ba7b811-9dad-41d1-80b4-00c04fd430c8",
      lines: [
        {
          fulfillment_line_id: "6ba7b814-9dad-41d1-80b4-00c04fd430c8",
          unit_spans: [{ first_unit: 0, quantity: 2 }],
        },
      ],
    },
  };
  const saved = operations.getOrCreateDurableRequest(
    storageKey,
    originalRequest,
    "fulfillment split",
  );

  let changedRequestCalls = 0;
  await assert.rejects(
    operations.withDurableRequestLock(
      storageKey,
      "fulfillment split",
      async () => {
        operations.getOrCreateDurableRequest(
          storageKey,
          { ...originalRequest, command: { ...originalRequest.command, lines: [{ ...originalRequest.command.lines[0], unit_spans: [{ first_unit: 2, quantity: 2 }] }] } },
          "fulfillment split",
        );
        changedRequestCalls += 1;
      },
    ),
    (error) => error instanceof operations.DurableRequestError && error.code === "pending",
  );
  assert.equal(changedRequestCalls, 0);
  const remounted = operations.readDurableRequest(
    storageKey,
    "fulfillment split",
  );
  assert.equal(remounted.requestJson, saved.requestJson);
  assert.deepEqual(
    operations.durableRequestPayload(remounted),
    originalRequest,
  );
  assert.notEqual(
    storage.getItem(storageKey),
    null,
    "an unrelated order state must retain the request",
  );
});

test("durable requests never reuse an in-memory fallback after durable storage changes", async () => {
  const operations = await importDurableRequests();
  const storageKey = "arky:provider:no-memory-fallback";
  const request = { order_id: "order-1", refund_id: "refund-1", amount: 500 };
  const firstStorage = new MemoryStorage();
  installGlobal("localStorage", firstStorage);
  const first = operations.getOrCreateDurableRequest(
    storageKey,
    request,
    "refund",
  );
  const secondStorage = new MemoryStorage();
  installGlobal("localStorage", secondStorage);
  const second = operations.getOrCreateDurableRequest(
    storageKey,
    request,
    "refund",
  );
  assert.notStrictEqual(second, first);
  assert.equal(second.requestJson, first.requestJson);
  assert.equal(firstStorage.getItem(storageKey) !== null, true);
  assert.equal(secondStorage.getItem(storageKey) !== null, true);
});

test("a definite refusal is any 4xx except a timeout or throttle; server and network failures stay ambiguous", async () => {
  const { isDefiniteRefusal } = await importDurableRequests();
  for (const statusCode of [400, 401, 403, 404, 409, 410, 422, 499]) {
    assert.equal(isDefiniteRefusal({ statusCode }), true, String(statusCode));
  }
  for (const statusCode of [408, 429, 500, 502, 503, 200, 302]) {
    assert.equal(isDefiniteRefusal({ statusCode }), false, String(statusCode));
  }
  for (const error of [null, undefined, "409", new TypeError("network lost"), { statusCode: "409" }, { status: 409 }]) {
    assert.equal(isDefiniteRefusal(error), false, String(error));
  }
});

test("a_403_keeps_the_kept_request", async (context) => {
  const windowDescriptor = Object.getOwnPropertyDescriptor(globalThis, "window");
  installGlobal("window", globalThis);
  context.after(() => (windowDescriptor ? Object.defineProperty(globalThis, "window", windowDescriptor) : delete globalThis.window));
  const keptKey = `arky:cart-checkout:v7:${encodeURIComponent(`client:${storefrontIdentity.spaceId}`)}`;
  for (const [status, code, keeps] of [
    [403, "GENERAL.FORBIDDEN", true],
    [401, "CART.TOKEN_REFUSED", true],
    [409, "GENERAL.CONFLICT", false],
    [404, "GENERAL.NOT_FOUND", false],
    [400, "GENERAL.BAD_REQUEST", false],
  ]) {
    const { storage } = installBrowserState();
    const accepts = [];
    context.mock.method(globalThis, "fetch", async (url) => {
      accepts.push(new URL(url).pathname);
      return Response.json({ message: "Refused", error: code, status_code: status, validation_errors: [] }, { status });
    });
    const client = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
    await client.commerce.cart.retainCheckout({ space_id: storefrontIdentity.spaceId, ...checkoutRequest() });
    await assert.rejects(client.commerce.cart.recoverCheckout({ space_id: storefrontIdentity.spaceId }), (error) => error.statusCode === status && error.code === code);
    assert.deepEqual(accepts, [`/v1/spaces/${storefrontIdentity.spaceId}/carts/accept`], String(status));
    assert.equal(storage.getItem(keptKey) !== null, keeps, String(status));
    if (keeps) assert.deepEqual(await client.commerce.cart.pendingCheckout({ space_id: storefrontIdentity.spaceId }), storedCheckoutRequest(checkoutRequest()), String(status));
    context.mock.restoreAll();
  }
});

test("durableRequest helpers support an explicit pluggable Storage when localStorage is unavailable", async () => {
  delete globalThis.localStorage;
  const operations = await importDurableRequests();
  const storage = new MemoryStorage();
  const key = "arky:pluggable:item-1";
  const payload = { id: "item-1", amount: 100 };

  assert.throws(() => operations.readDurableRequest(key, "pluggable"), /storage is unavailable/);
  const saved = operations.getOrCreateDurableRequest(key, payload, "pluggable", storage);
  assert.deepEqual(operations.durableRequestKeys("arky:pluggable:", "pluggable", storage), [key]);
  assert.deepEqual(operations.readDurableRequest(key, "pluggable", storage), saved);
  operations.clearDurableRequest(saved, "pluggable", storage);
  assert.equal(operations.readDurableRequest(key, "pluggable", storage), null);
});
