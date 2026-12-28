import assert from "node:assert/strict";
import test from "node:test";
import {
  ArkyApiError,
  ChallengeUnavailableError,
  LiveSocketMultiplexer,
  PIN_MAX_DIGITS,
  PIN_MIN_DIGITS,
  canBrowseCatalog,
  challengeScriptUrl,
  challengeSiteKey,
  createArky,
  initialize,
  isChallengeRefusal,
  isOrderToken,
  isValidPin,
  mountChallenge,
  preferredCatalogPriceList,
  sendWithChallenge,
} from "../dist/index.js";
import {
  SessionStorage,
  accessToken,
  apiUrl,
  authToken,
  cartRecord,
  checkoutRequest,
  factoryOrderToken,
  fixedIdFactories,
  ids,
  installGlobal,
  marketRecord,
  placedAcceptance,
  quoteRecord,
  recordFetch,
  signedInStorage,
  storefrontIdentity,
  visitorStorage,
} from "./helpers/arky-fixtures.mjs";

const adminToken = "arky_api_ttttttttttttttttttttttttttttttttttttttttttA";

function adminClient() {
  return createArky({ apiUrl, apiToken: adminToken });
}

test("PIN helpers enforce 4 to 64 ASCII digits", () => {
  assert.equal(PIN_MIN_DIGITS, 4);
  assert.equal(PIN_MAX_DIGITS, 64);
  assert.equal(isValidPin("1234"), true);
  assert.equal(isValidPin("0".repeat(64)), true);
  assert.equal(isValidPin("123"), false);
  assert.equal(isValidPin("1".repeat(65)), false);
  assert.equal(isValidPin("12a4"), false);
  assert.equal(isValidPin(" 1234"), false);
  assert.equal(isValidPin("١٢٣٤"), false);
});

test("challenge helpers detect refusals, extract site keys, switch script URLs, and retry once with fresh tokens", async (context) => {
  assert.equal(isChallengeRefusal(new ArkyApiError({ code: "RECORD.CHALLENGE_REQUIRED", message: "Required", statusCode: 403 })), true);
  assert.equal(isChallengeRefusal(new ArkyApiError({ code: "RECORD.CHALLENGE_REFUSED", message: "Refused", statusCode: 403 })), true);
  assert.equal(isChallengeRefusal(new ArkyApiError({ code: "ANONYMOUS_SESSION.CHALLENGE_FAILED", message: "Failed", statusCode: 403 })), true);
  assert.equal(isChallengeRefusal(new ArkyApiError({ code: "GENERAL.FORBIDDEN", message: "No", statusCode: 403 })), false);
  assert.equal(isChallengeRefusal(new Error("boom")), false);

  assert.equal(challengeSiteKey(null), null);
  assert.equal(challengeSiteKey(undefined), null);
  assert.equal(challengeSiteKey({ type: "turnstile", site_key: "site-live" }), "site-live");
  assert.equal(
    challengeScriptUrl(),
    "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit",
  );
  assert.equal(
    challengeScriptUrl("https://api.arky.io"),
    "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit",
  );
  assert.equal(
    challengeScriptUrl("https://api.example.test/extra"),
    "https://api.example.test/v1/simulator/turnstile/turnstile/v0/api.js",
  );
  assert.equal(
    challengeScriptUrl("   "),
    "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit",
  );
  assert.throws(() => challengeScriptUrl("javascript:alert(1)"), TypeError);
  assert.throws(() => challengeScriptUrl("not a url"), TypeError);

  let rendered = null;
  let resets = 0;
  let removed = 0;
  const fakeTurnstile = {
    render(_container, options) {
      rendered = options;
      options.callback("tok-1");
      return "wid-1";
    },
    reset() {
      resets += 1;
      rendered.callback(`tok-${resets + 1}`);
    },
    remove() {
      removed += 1;
    },
  };
  const appended = [];
  const fakeHead = {
    append(script) {
      appended.push(script);
      globalThis.turnstile = fakeTurnstile;
      for (const listener of script.listeners.load ?? []) listener();
    },
  };
  const fakeDocument = {
    head: fakeHead,
    querySelector: () => null,
    createElement: () => {
      const listeners = {};
      return {
        src: "",
        async: false,
        listeners,
        addEventListener(event, handler) {
          (listeners[event] ??= []).push(handler);
        },
        remove() {},
      };
    },
  };
  installGlobal(context, "window", globalThis);
  installGlobal(context, "document", fakeDocument);
  context.after(() => {
    delete globalThis.turnstile;
  });

  const tokensSeen = [];
  const formChallenge = mountChallenge({}, { type: "turnstile", site_key: "site-sim" }, {
    apiUrl,
    onToken: (token) => tokensSeen.push(token),
  });
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(appended.length, 1);
  assert.equal(appended[0].src, "https://api.example.test/v1/simulator/turnstile/turnstile/v0/api.js");
  assert.deepEqual(tokensSeen, ["tok-1"]);

  let attempts = 0;
  const sentTokens = [];
  const answer = await sendWithChallenge(formChallenge, async (token) => {
    sentTokens.push(token);
    attempts += 1;
    if (attempts === 1) throw new ArkyApiError({ code: "RECORD.CHALLENGE_REFUSED", message: "Expired", statusCode: 403 });
    return { ok: true };
  });
  assert.deepEqual(answer, { ok: true });
  assert.deepEqual(sentTokens, ["tok-1", "tok-2"]);
  assert.equal(resets, 2);

  rendered["error-callback"]();
  await assert.rejects(formChallenge.take(), (error) => error instanceof ChallengeUnavailableError && error.code === "CHALLENGE_UNAVAILABLE");
  formChallenge.remove();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(removed, 1);

  formChallenge.reset();
  await assert.rejects(formChallenge.take(), (error) => error instanceof ChallengeUnavailableError && error.code === "CHALLENGE_UNAVAILABLE");
});

test("mountChallenge rejects concurrent take() without dropping the first waiter", async (context) => {
  let solveCallback = null;
  const fakeTurnstile = {
    render(_container, options) {
      solveCallback = options.callback;
      return "wid-concurrent";
    },
    reset() {},
    remove() {},
  };
  const fakeDocument = {
    head: {
      append(script) {
        globalThis.turnstile = fakeTurnstile;
        for (const listener of script.listeners.load ?? []) listener();
      },
    },
    querySelector: () => null,
    createElement: () => {
      const listeners = {};
      return {
        src: "",
        async: false,
        listeners,
        addEventListener(event, handler) {
          (listeners[event] ??= []).push(handler);
        },
        remove() {},
      };
    },
  };
  installGlobal(context, "window", globalThis);
  installGlobal(context, "document", fakeDocument);
  context.after(() => {
    delete globalThis.turnstile;
  });

  const formChallenge = mountChallenge({}, { type: "turnstile", site_key: "site-sim" }, { apiUrl });
  await new Promise((resolve) => setTimeout(resolve, 0));
  const first = formChallenge.take();
  await assert.rejects(
    formChallenge.take(),
    (error) => error instanceof ChallengeUnavailableError && error.code === "CHALLENGE_UNAVAILABLE",
  );
  solveCallback("tok-first");
  assert.equal(await first, "tok-first");
});

test("Web Crypto defaults fall back to getRandomValues and generate valid order tokens", () => {
  const prev = Object.getOwnPropertyDescriptor(globalThis, "crypto");
  const getRandomValues = globalThis.crypto.getRandomValues.bind(globalThis.crypto);
  Object.defineProperty(globalThis, "crypto", { value: { getRandomValues }, configurable: true, writable: true });
  try {
    const store = initialize(storefrontIdentity, { apiUrl, sessionStorage: new SessionStorage() });
    const orderToken = store.arky.commerce.cart;
    assert.ok(orderToken);
  } finally {
    if (prev) Object.defineProperty(globalThis, "crypto", prev);
  }
  const client = createArky({ apiUrl, sessionStorage: visitorStorage() });
  assert.equal(typeof client.commerce.cart.retainCheckout, "function");
  assert.equal(isOrderToken(factoryOrderToken), true);
});

test("httpClient.postStream handles auth, actAs, and 401 token refresh inside support.inboxConversation.streamMessage", async (context) => {
  const refreshed = `arky_access_${"n".repeat(43)}`;
  const agentReply = { id: ids.otherLine, conversation_id: ids.cart, sequence: 2, type: { type: "agent_reply", step_id: ids.picked, text: "Hello there", proposals: [] }, created_at: 1, updated_at: 1 };
  const sseBody = [
    "event: delta",
    'data: {"text":"Hello "}',
    "",
    "event: done",
    `data: ${JSON.stringify(agentReply)}`,
    "",
  ].join("\n");
  let streamAttempts = 0;
  const seen = [];
  const prevFetch = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    const parsed = new URL(String(url));
    const headers = new Headers(init.headers);
    seen.push({ method: init.method ?? "GET", path: parsed.pathname, auth: headers.get("authorization"), actAs: headers.get("x-arky-act-as"), accept: headers.get("accept") });
    if (parsed.pathname === "/v1/auth/refresh") {
      return Response.json(authToken(ids.user, ids.session, { access_token: refreshed }));
    }
    if (parsed.pathname.endsWith("/stream")) {
      streamAttempts += 1;
      if (streamAttempts === 1) {
        return Response.json({ status_code: 401, error: "GENERAL.UNAUTHENTICATED", message: "Expired", validation_errors: [] }, { status: 401 });
      }
      return new Response(sseBody, { status: 200, headers: { "content-type": "text/event-stream" } });
    }
    throw new Error(`Unexpected ${parsed.pathname}`);
  };
  context.after(() => {
    globalThis.fetch = prevFetch;
  });

  const client = createArky({ apiUrl, ...fixedIdFactories, sessionStorage: signedInStorage() });
  client.setActAs(ids.member);
  const events = [];
  const reply = await client.support.inboxConversation.streamMessage({
    space_id: ids.space,
    conversation_id: ids.cart,
    id: ids.line,
    text: "Hi",
    onEvent: (event) => events.push(event),
  });
  assert.deepEqual(reply, agentReply);
  assert.equal(events.length, 2);
  assert.equal(events[0].event, "delta");
  assert.equal(events[1].event, "done");
  assert.deepEqual(seen, [
    { method: "POST", path: `/v1/spaces/${ids.space}/inbox-conversations/${ids.cart}/messages/stream`, auth: `Bearer ${accessToken}`, actAs: ids.member, accept: "text/event-stream" },
    { method: "POST", path: "/v1/auth/refresh", auth: null, actAs: null, accept: "application/json" },
    { method: "POST", path: `/v1/spaces/${ids.space}/inbox-conversations/${ids.cart}/messages/stream`, auth: `Bearer ${refreshed}`, actAs: ids.member, accept: "text/event-stream" },
  ]);
});

test("parent-carried client keeps durable write flows without opening visitor sessions", async (context) => {
  installGlobal(context, "window", globalThis);
  installGlobal(context, "localStorage", new SessionStorage());
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith("/collection-records")) return { id: call.body.id, space_id: ids.space, collection_id: call.body.collection_id, key: call.body.key, fields: [], status: { type: "active" }, created_at: 1, updated_at: 1 };
    if (call.path.endsWith("/inbox-conversations")) return { conversation: { id: call.body.id }, messages: [] };
    if (call.path.endsWith("/actions/track")) return {};
    throw new Error(`Unexpected ${call.path}`);
  });
  const network = createArky({ apiUrl, ...fixedIdFactories, sessionStorage: signedInStorage() });
  const clinic = createArky({ apiUrl, ...fixedIdFactories, parentSession: { carrier: network.carrier } });
  const rec = await clinic.content.collectionRecord.create({ space_id: ids.space, collection_id: ids.form, key: "intake", fields: [] });
  assert.ok(rec.id);
  const conv = await clinic.support.inboxConversation.start({ space_id: ids.space, inbox_key: "chat", language: "en" });
  assert.ok(conv.conversation.id);
  await clinic.actions.track({ space_id: ids.space, key: "search", data: { q: "x" } });
  assert.equal(calls.some((call) => call.path.endsWith("/auth/anonymous")), false);
  assert.equal(calls.length, 3);
});

test("LiveSocketMultiplexer supports LiveSubscribeInput per-topic tokens and full token rotation without hitting maxTopics", async () => {
  const sockets = [];
  class FakeSocket {
    constructor(url) {
      this.url = url;
      this.readyState = 0;
      this.sent = [];
      sockets.push(this);
    }
    send(raw) {
      this.sent.push(JSON.parse(raw));
    }
    close() {
      this.readyState = 3;
    }
    open() {
      this.readyState = 1;
      this.onopen?.({});
    }
    receive(frame) {
      this.onmessage?.({ data: JSON.stringify(frame) });
    }
  }
  const mux = new LiveSocketMultiplexer({
    apiUrl,
    getAuth: () => ({ token: accessToken }),
    createWebSocket: (url) => new FakeSocket(url),
    batchWindowMs: 5,
    closeGraceMs: 20,
    maxTopics: 1,
  });
  const refused = [];
  const u1 = mux.subscribe({
    space_id: ids.space,
    topics: [{ topic: { type: "cart", id: ids.cart }, token: "tok-old" }],
    onEvent: (event) => {
      if (event.type === "refused") refused.push(event);
    },
  });
  sockets[0].open();
  sockets[0].receive({ type: "ready" });
  assert.deepEqual(sockets[0].sent[1], {
    type: "subscribe",
    topics: [{ topic: { type: "cart", id: ids.cart }, token: "tok-old" }],
  });
  sockets[0].receive({ type: "refused", topic: { type: "cart", id: ids.cart }, code: "GENERAL.FORBIDDEN" });
  assert.equal(refused.length, 1);

  const u2 = mux.subscribe({
    space_id: ids.space,
    topics: [{ topic: { type: "cart", id: ids.cart }, token: "tok-new" }],
    onEvent: () => {},
  });
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.deepEqual(sockets[0].sent.at(-1), {
    type: "subscribe",
    topics: [{ topic: { type: "cart", id: ids.cart }, token: "tok-new" }],
  });

  u2();
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.deepEqual(sockets[0].sent.at(-1), {
    type: "subscribe",
    topics: [{ topic: { type: "cart", id: ids.cart }, token: "tok-old" }],
  });
  u1();
  await new Promise((resolve) => setTimeout(resolve, 35));
});

test("initialize exposes reactive catalog_access, preferredCatalogPriceList, content.resolveFields, and bounded scope caches", async (context) => {
  const accessA = {
    space_id: ids.space,
    market_id: ids.market,
    sales_channel_id: ids.channel,
    browse: ["product"],
    price_lists: [
      { price_list_id: ids.priceList, key: "list-tier", item_type: "product", level: { type: "see_prices" } },
      { price_list_id: ids.otherPriceList, key: "member-tier", item_type: "product", level: { type: "buy", mode: { type: "instant" } } },
      { price_list_id: ids.picked, key: "see-tier", item_type: "booking_service", level: { type: "see_prices" } },
    ],
  };
  const picture = { size_bytes: 10, sha256: "a".repeat(64), width_px: 10, height_px: 10, url: "https://media.example.test/photo.webp" };
  const mediaItem = {
    id: ids.picked,
    space_id: ids.space,
    file_name: "photo.png",
    type: { type: "public_image", generation_id: ids.member, alt: { type: "text", text: { en: "A photo" } }, format: "webp", original: picture, thumbnail: picture, small: picture, medium: picture, large: picture },
    created_at: 1,
    updated_at: 1,
  };
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith("/markets/by-key/hrv")) return marketRecord("hrv");
    if (call.path.endsWith("/catalog-access")) return accessA;
    if (call.path.endsWith("/media/by-ids")) return [mediaItem];
    if (call.path === "/v1/auth/logout") return true;
    throw new Error(`Unexpected ${call.path}`);
  }, { answerMarkets: false });

  const store = initialize(storefrontIdentity, {
    apiUrl,
    ...fixedIdFactories,
    locale: "en",
    market: "hrv",
    sessionStorage: signedInStorage(),
  });
  assert.equal(store.catalog_access.get(), null);
  const [first, second] = await Promise.all([store.loadCatalogAccess(), store.loadCatalogAccess()]);
  assert.deepEqual(first, accessA);
  assert.deepEqual(second, accessA);
  assert.deepEqual(store.catalog_access.get(), accessA);
  const accessCalls = calls.filter((call) => call.path.endsWith("/catalog-access"));
  assert.equal(accessCalls.length, 1);
  assert.equal(accessCalls[0].url.searchParams.has("language"), false);
  await store.commerce.catalog.getAccess();
  assert.equal(calls.at(-1).url.searchParams.has("language"), false);
  assert.equal(preferredCatalogPriceList(first, "product")?.price_list_id, ids.otherPriceList);
  assert.equal(preferredCatalogPriceList(first, "booking_service")?.price_list_id, ids.picked);
  assert.equal(preferredCatalogPriceList(null, "product"), null);
  assert.equal(canBrowseCatalog(first, "product"), true);
  assert.equal(canBrowseCatalog(first, "booking_service"), true);
  const browsing = { browse: ["product"], price_lists: [] };
  assert.equal(preferredCatalogPriceList(browsing, "product"), null);
  assert.equal(canBrowseCatalog(browsing, "product"), true);
  assert.equal(canBrowseCatalog(browsing, "booking_service"), false);
  assert.equal(canBrowseCatalog(null, "product"), false);

  store.setActAs(ids.member);
  assert.equal(store.catalog_access.get(), null);
  await store.loadCatalogAccess();
  assert.deepEqual(store.catalog_access.get(), accessA);
  store.setContext({ market: "bih" });
  assert.equal(store.catalog_access.get(), null);
  await store.auth.logout();
  assert.equal(store.catalog_access.get(), null);

  const resolved = await store.content.resolveFields([
    { id: "f1", schema_field_id: "s1", key: "title", type: { type: "localized_text", value: { en: "Hello", bs: "Zdravo" } }, unique_reference: false },
    { id: "f2", schema_field_id: "s2", key: "photo", type: { type: "media", media_id: ids.picked }, unique_reference: false },
  ]);
  assert.equal(resolved.text("title"), "Hello");
  assert.deepEqual(resolved.media("photo"), mediaItem);
  assert.deepEqual(resolved.media_by_id[ids.picked], mediaItem);

  const firstScope = store.commerce.cart({ buyer: { type: "company", company_id: "00000000-0000-4000-8000-000000000000", purchase_order: { type: "none" } } });
  for (let i = 1; i <= 35; i += 1) {
    store.commerce.cart({
      buyer: { type: "company", company_id: `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`, purchase_order: { type: "none" } },
    });
  }
  const recreated = store.commerce.cart({ buyer: { type: "company", company_id: "00000000-0000-4000-8000-000000000000", purchase_order: { type: "none" } } });
  assert.notEqual(recreated, firstScope);
});

test("bookingCalendar.days marks days without priced offerings as unavailable", async (context) => {
  const serviceId = "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d";
  const locationId = "2a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d";
  const pricedOffering = "3a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d";
  const unpricedOffering = "4a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d";
  const resourceId = "5a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d";
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const pad = (n) => String(n).padStart(2, "0");
  const day1 = `${year}-${pad(month)}-10`;
  const day2 = `${year}-${pad(month)}-11`;
  const day1From = Date.parse(`${day1}T10:00:00Z`);
  const day2From = Date.parse(`${day2}T10:00:00Z`);
  const offering = (id, price) => ({
    id,
    space_id: ids.space,
    key: `offering-${id.slice(0, 8)}`,
    booking_service_id: serviceId,
    type: { type: "regular", slot_interval: 1_800_000 },
    booking_window: { type: "no_advance_limit", closes_before_start: 0 },
    locations: { type: "all" },
    hours: { type: "all" },
    rules: [],
    status: { type: "active" },
    created_at: 1,
    updated_at: 1,
    price,
    price_unit: price && "per_guest",
  });
  const slot = (from) => {
    const interval = { from, to: from + 1_800_000 };
    return {
      ...interval,
      spots: 2,
      interval,
      resources: [{ rule_id: ids.member, booking_resource_id: resourceId, resource_key: "room-a", units: 1, intervals: [interval] }],
      supplements: [],
      picks: [{ type: "resource", rule_id: ids.member, booking_resource_id: resourceId }],
    };
  };
  recordFetch(context, (call) => {
    if (call.path.endsWith(`/booking-services/${serviceId}`)) {
      return {
        id: serviceId,
        space_id: ids.space,
        key: "svc",
        status: { type: "active" },
        length: 1_800_000,
        tax_category_id: ids.product,
        document_item: { type: "none" },
        created_at: 1,
        updated_at: 1,
      };
    }
    if (call.path.endsWith("/catalog-items/booking-offerings")) {
      return {
        items: [
          offering(pricedOffering, { level: { type: "buy", mode: { type: "instant" } }, price_list_id: ids.priceList, price_id: ids.price, tax_mode: "inclusive", unit_price: { amount: 1000, currency: "eur" }, compare_at: null, priced_at: 1 }),
          offering(unpricedOffering, null),
        ],
      };
    }
    if (call.path.endsWith("/availability")) {
      return {
        from: Number(call.query.from),
        to: Number(call.query.to),
        cursor: null,
        booking_resources: [
          {
            booking_resource_id: resourceId,
            resource_key: "room-a",
            timezone: "UTC",
            booking_offering_id: unpricedOffering,
            location_id: locationId,
            days: [{ date: day1, slots: [slot(day1From)] }],
          },
          {
            booking_resource_id: resourceId,
            resource_key: "room-a",
            timezone: "UTC",
            booking_offering_id: pricedOffering,
            location_id: locationId,
            days: [{ date: day2, slots: [slot(day2From)] }],
          },
        ],
      };
    }
    if (call.path.endsWith("/markets/by-key/hrv")) return marketRecord("hrv");
    throw new Error(`Unexpected ${call.path}`);
  }, { answerMarkets: false });

  const store = initialize(storefrontIdentity, { apiUrl, ...fixedIdFactories, locale: "en", market: "hrv", sessionStorage: visitorStorage() });
  const calendar = store.commerce.bookingCalendar({ buyer: { type: "identity" } });
  await calendar.select({ booking_service_id: serviceId, location_id: locationId });
  calendar.setTimezone({ timezone: "UTC" });
  const days = calendar.state.get().days;
  assert.equal(days.find((d) => d.iso === day1)?.available, false);
  assert.equal(days.find((d) => d.iso === day2)?.available, true);
});

test("checkoutFlow wires multi-channel confirmation continuation, B2B on_account, and 254 UTF-8 byte email cap", async (context) => {
  installGlobal(context, "window", globalThis);
  installGlobal(context, "localStorage", new SessionStorage());
  const confirmationId = "6b2d8f14-3a97-4c5e-b1f0-9d7e2a4c6b38";
  const challengeId = "7b2d8f14-3a97-4c5e-b1f0-9d7e2a4c6b38";
  const companyBuyer = { type: "company", company_id: ids.company, purchase_order: { type: "none" } };
  const cartData = cartRecord({ buyer: companyBuyer, lines: [{ id: ids.line, price_id: ids.price, record_ids: [], type: { type: "product", product_id: ids.product, variant_id: ids.variant, quantity: 1 } }] });
  const mode = { type: "confirm_phone_and_email", identity: { type: "keep_anonymous" } };
  const startedConfirmation = {
    id: confirmationId,
    cart_id: ids.cart,
    status: { type: "reviewing", mode },
    confirmed: false,
    phone_confirmed: false,
    email_confirmed: false,
    phone: "+38761111222",
    email: "b2b@example.test",
    failed_attempts: 0,
    attempts_left: 5,
    expires_at: 1_900_000_000_000,
    challenges: [],
    continuation: null,
  };
  const continuedConfirmation = { ...startedConfirmation, phone_confirmed: true, continuation: "cont-tok-1" };
  const provedConfirmation = { ...continuedConfirmation, email_confirmed: true, confirmed: true };
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith("/setup")) {
      return { key: "shop", payment_options: [{ id: ids.paymentOption, key: "invoice", type: "manual", saved_card_terms: null }], sign_in: [] };
    }
    if (call.path.endsWith("/markets/by-key/hrv")) return marketRecord("hrv");
    if (call.method === "POST" && call.path.endsWith("/carts")) return { type: "created", cart: cartData, recovery_token: "cart-tok" };
    if (call.method === "GET" && call.path.endsWith(`/carts/${ids.cart}`)) return cartData;
    if (call.path.endsWith("/quote")) return quoteRecord({ buyer: companyBuyer });
    if (call.path.endsWith("/confirmation/precheck")) return { ...startedConfirmation, status: { type: "pending" } };
    if (call.path.endsWith("/confirmation/review")) return { ...startedConfirmation, type: "reviewing" };
    if (call.path.endsWith("/confirmation/challenges")) return continuedConfirmation;
    if (call.path.endsWith("/confirmation/code")) return provedConfirmation;
    if (call.path.endsWith("/carts/accept")) return placedAcceptance({ order_id: call.body.order_id, cart_id: ids.cart });
    throw new Error(`Unexpected ${call.method} ${call.path}`);
  }, { answerMarkets: false });

  const store = initialize(storefrontIdentity, { apiUrl, ...fixedIdFactories, locale: "en", market: "hrv", sessionStorage: signedInStorage() });
  const flow = store.commerce.checkoutFlow({ buyer: companyBuyer });
  await flow.cart.create({ id: ids.cart });
  await flow.open();
  flow.setContact({ contact_email: { email: "b2b@example.test", language: "en" }, contact_phone: "+38761111222" });
  await flow.precheck();
  await flow.reviewConfirmation();
  flow.continueConfirmation(continuedConfirmation);
  await flow.issueChallenge({ method: { type: "email_code" } });
  await flow.proveCode({ code: "123456", challenge_id: challengeId });
  flow.selectPaymentOption({ payment_option_id: ids.paymentOption, mode: "on_account" });
  await flow.place();

  const issueCall = calls.find((call) => call.path.endsWith("/confirmation/challenges"));
  assert.equal(issueCall.body.continuation, "cont-tok-1");
  const proveCall = calls.find((call) => call.path.endsWith("/confirmation/code"));
  assert.equal(proveCall.body.challenge_id, challengeId);
  const acceptCall = calls.find((call) => call.path.endsWith("/carts/accept"));
  assert.deepEqual(acceptCall.body.payment, { type: "on_account", payment_option_id: ids.paymentOption });
  assert.deepEqual(acceptCall.body.confirmation, { confirmation_id: confirmationId, challenge_id: challengeId, code: null, continuation: "cont-tok-1" });

  const longEmail = `${"ž".repeat(125)}@e.co`;
  assert.ok(new TextEncoder().encode(longEmail).length > 254);
  assert.ok(longEmail.length < 254);
  await assert.rejects(
    store.arky.commerce.cart.checkout({
      space_id: ids.space,
      ...checkoutRequest({ contact_email: { email: longEmail, language: "en" } }),
    }),
    TypeError,
  );
});

test("new 0.34.0 operator, subscription, me.cartConfirmations, provider, deletion, share, and HybridNetwork routes send exact wire contracts", async (context) => {
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith("/cart-confirmations")) return { items: [], cursor: null };
    if (call.path.endsWith("/accept")) return { type: "placed", order_id: ids.order, cart_id: ids.cart, number: "1001", payment_id: null, payment_method_id: null, payment_method_setup: null, payment_action: { type: "none" }, sign_in: { type: "none" } };
    if (call.path.endsWith("/calendar")) return { subscription: { id: ids.accessGrant }, next: null, after_skip: null };
    if (call.path.endsWith("/changes")) return { grant_id: ids.accessGrant, change: { type: "allowed" }, select_payment_method: { type: "allowed" } };
    if (call.path.includes("/delivery-options/")) return { subscription: { id: ids.accessGrant }, grant_version_id: ids.plan, delivery_id: ids.line, language: "en", currency: "eur", destination: { type: "pickup", location_id: ids.companyLocation, address: { name: null, company: null, street1: null, street2: null, city: null, state: null, postal_code: null, country: "BA", phone: null, email: null } }, offers: [] };
    if (call.path.endsWith("/dismiss")) return { success: true };
    return { id: ids.payment };
  });
  const api = adminClient();
  const meClient = createArky({ apiUrl, ...fixedIdFactories, sessionStorage: signedInStorage() });

  await api.commerce.subscription.getCalendar({ space_id: ids.space, id: ids.accessGrant });
  await api.commerce.subscription.findChanges({ space_id: ids.space, id: ids.accessGrant });
  await api.commerce.subscription.getDeliveryOptions({ space_id: ids.space, id: ids.accessGrant, delivery_id: ids.line, expected_updated_at: 1, grant_version_id: ids.plan, language: "en", quantity: 1, billing_address: null, purchase_order: { type: "none" } });

  await meClient.me.cartConfirmations.find({ language: "en" });
  await meClient.me.cartConfirmations.accept({ id: ids.cart, order_id: ids.order, order_token: factoryOrderToken, expected_updated_at: 1, presentation_digest: "d".repeat(64), language: "en", payment: { type: "free" } });
  await meClient.me.cartConfirmations.decline({ id: ids.cart });

  await api.commerce.payment.find({ space_id: ids.space, index: "payments", has_open_dispute: true, has_unknown_refund: false });
  await api.commerce.payment.cancel({ space_id: ids.space, payment_id: ids.payment, expected_updated_at: 2 });
  await api.jobs.dismiss({ space_id: ids.space, id: ids.picked, expected_updated_at: 100 });
  await api.commerce.paymentRefund.resolve({ space_id: ids.space, payment_id: ids.payment, refund_id: ids.line, expected_updated_at: 3, outcome: { type: "stripe_refund", stripe_refund_id: "re_123" } });

  await api.space.provider.replaceElevenLabsKey({ space_id: ids.space, id: ids.picked, expected_updated_at: 5, api_key: "xi_new" });
  await api.space.requestDeletion({ id: ids.space, confirmation: "shop", expected_updated_at: 6, acknowledge_open_disputes: true });

  await api.identities.startRecovery({ space_id: ids.space, id: ids.picked, identity_id: ids.user, action: { type: "reset_pin" }, channel: { type: "email", email: "recover@example.test", language: "en" } });
  await api.support.inboxConversation.createInvite({ space_id: ids.space, conversation_id: ids.cart, id: ids.line, role: "identity", target: { type: "identity", identity_id: ids.user } });
  await api.support.inboxConversation.redeemInvite({ space_id: ids.space, token: "arky_cinv_abc" });
  await api.support.inboxConversation.reply({ space_id: ids.space, conversation_id: ids.cart, id: ids.otherLine, newest_message_sequence: 1, text: "Internal", delivery: "note" });

  assert.deepEqual(
    calls.map((call) => [call.method, call.path]),
    [
      ["GET", `/v1/spaces/${ids.space}/subscriptions/${ids.accessGrant}/calendar`],
      ["GET", `/v1/spaces/${ids.space}/subscriptions/${ids.accessGrant}/changes`],
      ["POST", `/v1/spaces/${ids.space}/subscriptions/${ids.accessGrant}/delivery-options/${ids.line}`],
      ["GET", "/v1/identities/me/cart-confirmations"],
      ["POST", `/v1/identities/me/cart-confirmations/${ids.cart}/accept`],
      ["POST", `/v1/identities/me/cart-confirmations/${ids.cart}/decline`],
      ["POST", `/v1/spaces/${ids.space}/payments/query`],
      ["POST", `/v1/spaces/${ids.space}/payments/${ids.payment}/cancel`],
      ["POST", `/v1/spaces/${ids.space}/jobs/${ids.picked}/dismiss`],
      ["POST", `/v1/spaces/${ids.space}/payments/${ids.payment}/refunds/${ids.line}/resolve`],
      ["POST", `/v1/spaces/${ids.space}/space-providers/elevenlabs/${ids.picked}/replace-api-key`],
      ["POST", `/v1/spaces/${ids.space}/deletion`],
      ["POST", `/v1/spaces/${ids.space}/identities/${ids.user}/recovery`],
      ["POST", `/v1/spaces/${ids.space}/inbox-conversations/${ids.cart}/invites`],
      ["POST", `/v1/spaces/${ids.space}/inbox-conversations/invites/redeem`],
      ["POST", `/v1/spaces/${ids.space}/inbox-conversations/${ids.cart}/messages`],
    ],
  );
  assert.equal(calls[6].body.has_open_dispute, true);
  assert.equal(calls[6].body.has_unknown_refund, false);
  assert.deepEqual(calls[8].body, { expected_updated_at: 100 });
  assert.deepEqual(calls[9].body.outcome, { type: "stripe_refund", stripe_refund_id: "re_123" });
  assert.equal(calls[11].body.acknowledge_open_disputes, true);
  assert.deepEqual(calls[12].body.channel, { type: "email", email: "recover@example.test", language: "en" });
  assert.deepEqual(calls[13].body, { id: ids.line, role: "identity", target: { type: "identity", identity_id: ids.user } });
  assert.deepEqual(calls[14].body, { token: "arky_cinv_abc" });
  assert.deepEqual(calls[15].body, { id: ids.otherLine, newest_message_sequence: 1, text: "Internal", delivery: "note" });
  assert.equal("transferMinimum" in api.commerce.subscription, false);
});
