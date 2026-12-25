import assert from "node:assert/strict";
import test from "node:test";

import { createArky, initialize, latestPayment, paginate, paymentOutcome, readAllPages } from "../dist/index.js";
import { paginate as utilsPaginate } from "../dist/utils.js";
import { MemoryStorage } from "./helpers/durable-request-fixtures.mjs";
import {
  apiUrl,
  errorResponse,
  idFactories,
  ids,
  installGlobal,
  placedOrder,
  storefrontIdentity,
  recordFetch,
  visitorStorage,
} from "./helpers/arky-fixtures.mjs";

const orderToken = `arky_ot_${"T".repeat(42)}A`;
const otherOrderToken = `arky_ot_${"U".repeat(42)}A`;

function client() {
  return createArky({ ...idFactories, apiUrl, sessionStorage: visitorStorage() });
}

function page(items, cursor) {
  return { items, cursor };
}

test("paginate reads every page once and refuses cursors that don't advance", async () => {
  const cursors = [];
  const pages = { "": page([1, 2], "b"), b: page([3], "c"), c: page([4], null) };
  const read = async (cursor) => {
    cursors.push(cursor);
    return pages[cursor ?? ""];
  };
  assert.deepEqual(await readAllPages(read), [1, 2, 3, 4]);
  assert.deepEqual(cursors, [null, "b", "c"]);
  const seen = [];
  for await (const item of utilsPaginate(read)) seen.push(item);
  assert.deepEqual(seen, [1, 2, 3, 4]);

  await assert.rejects(readAllPages(async (cursor) => page([1], cursor === null ? "a" : "a")), /did not advance/);
  await assert.rejects(readAllPages(async (cursor) => page([1], cursor === null ? "a" : cursor === "a" ? "b" : "a")), /did not advance/);
  await assert.rejects(readAllPages(async () => page([1], "")), /non-empty string/);
  await assert.rejects(readAllPages(async (cursor) => page([1], `${cursor ?? ""}x`), { max_pages: 3 }), /more than 3 pages/);
  await assert.rejects(readAllPages(async () => page([1], null), { max_pages: 0 }), /max_pages/);
  await assert.rejects(readAllPages(async () => ({ cursor: null })), /items, cursor/);
  const first = [];
  for await (const item of paginate(read)) {
    first.push(item);
    if (first.length === 2) break;
  }
  assert.deepEqual(first, [1, 2]);
});

test("a short or empty page that still has a cursor is not the end: paging goes on until the cursor is null", async (context) => {
  const pages = [page([], "rows-50"), page([], "rows-100"), page([placedOrder({ id: ids.order })], "rows-150"), page([], null)];
  const calls = recordFetch(context, (call) => pages[Number(call.body.cursor?.split("-")[1] ?? 0) / 50]);
  const api = client();
  const read = (cursor) => api.commerce.order.find({ space_id: ids.space, index: "orders", updated_at_from: 1_700_000_000_000, limit: 10, ...(cursor ? { cursor } : {}) });
  const orders = await readAllPages(read);
  assert.deepEqual(orders.map((order) => order.id), [ids.order]);
  assert.deepEqual(calls.map((call) => call.body.cursor ?? null), [null, "rows-50", "rows-100", "rows-150"]);
  assert.ok(calls.every((call) => call.path === `/v1/spaces/${ids.space}/orders/query` && call.body.index === "orders" && call.body.updated_at_from === 1_700_000_000_000));
});

function payment(type, status, overrides = {}) {
  const base = {
    id: ids.payment,
    space_id: ids.space,
    order_id: ids.order,
    payment_option_id: ids.paymentOption,
    payment_option_key: "desk",
    money: { amount: 1000, currency: "eur" },
    holds: [],
    refunds: [],
    status,
    created_at: 1,
    updated_at: 1,
  };
  const types = {
    stripe_checkout: {
      type: "stripe_checkout",
      return_url: "https://shop.example.test",
      expires_at: 1,
      status: status === "paid" ? { type: "paid", stripe_payment_intent_id: "pi_1", stripe_charge_id: "ch_1", amount: 1000 } : { type: "pending" },
      disputes: [],
    },
    recorded: {
      type: "recorded",
      method: { type: "cash" },
      status: status === "voided" ? { type: "voided", at: 3 } : { type: "active" },
    },
  };
  return { ...base, type: types[type], ...overrides };
}

test("paymentOutcome maps every payment status to paid, awaiting, unconfirmed or failed", () => {
  assert.equal(paymentOutcome(payment("stripe_checkout", "paid")), "paid");
  for (const status of ["pending", "open", "requires_action", "closing"]) {
    assert.equal(paymentOutcome(payment("stripe_checkout", status)), "awaiting", status);
  }
  assert.equal(paymentOutcome(payment("stripe_checkout", "unknown")), "unconfirmed");
  for (const status of ["expired", "cancelled", "declined", "failed"]) {
    assert.equal(paymentOutcome(payment("stripe_checkout", status)), "failed", status);
  }
  assert.equal(paymentOutcome(payment("recorded", "paid")), "paid", "money the desk recorded is paid from the start");
  assert.equal(paymentOutcome(payment("recorded", "voided")), "failed");
  const older = payment("stripe_checkout", "failed", { id: ids.otherOrder, created_at: 1 });
  const newer = payment("stripe_checkout", "paid", { created_at: 5 });
  assert.equal(latestPayment([older, newer]).created_at, 5);
  assert.equal(latestPayment([]), null);
});

test("order.fromLink reads the order with the link's token, keeps the token and hands back the link without it", async (context) => {
  const storage = new MemoryStorage();
  installGlobal(context, "localStorage", storage);
  const calls = recordFetch(context, (call) => (call.path === `/v1/spaces/${ids.space}/orders/${ids.order}` ? placedOrder() : errorResponse(404, "GENERAL.NOT_FOUND", "Missing")));
  const api = client();
  const opened = await api.commerce.order.fromLink({
    space_id: ids.space,
    id: ids.order,
    url: `https://shop.example.test/order/${ids.order}?lang=en#order_token=${orderToken}&tab=items`,
  });
  assert.equal(opened.order.id, ids.order);
  assert.equal(opened.url, `https://shop.example.test/order/${ids.order}?lang=en#tab=items`);
  assert.equal(calls[0].headers.get("x-arky-order-token"), orderToken);
  assert.equal(opened.order_token, orderToken);
  assert.equal(api.commerce.order.retainedToken({ space_id: ids.space, order_id: ids.order }), orderToken);

  const again = await api.commerce.order.fromLink({ space_id: ids.space, id: ids.order, url: `https://shop.example.test/order/${ids.order}` });
  assert.equal(again.url, `https://shop.example.test/order/${ids.order}`);
  assert.equal(again.order_token, orderToken);
  assert.equal(calls[1].headers.get("x-arky-order-token"), orderToken);

  await api.commerce.order.fromLink({ space_id: ids.space, id: ids.order, url: `https://shop.example.test/order#order_token=${otherOrderToken}` });
  assert.equal(api.commerce.order.retainedToken({ space_id: ids.space, order_id: ids.order }), otherOrderToken);

  await assert.rejects(api.commerce.order.fromLink({ space_id: ids.space, id: ids.order, url: "https://shop.example.test/#order_token=nope" }), (error) => error.name === "ArkyError" && error.code === "invalid_link");
  await assert.rejects(
    api.commerce.order.fromLink({ space_id: ids.space, id: ids.order, url: `https://shop.example.test/#order_token=${orderToken}&order_token=${orderToken}` }),
    /invalid order token/,
  );
  await assert.rejects(api.commerce.order.fromLink({ space_id: ids.space, id: ids.otherOrder, url: `https://shop.example.test/#order_token=${orderToken}` }), /Missing/);
  assert.equal(api.commerce.order.retainedToken({ space_id: ids.space, order_id: ids.otherOrder }), null);
  assert.equal(calls.length, 4);
});

function media(id) {
  const image = { size_bytes: 10, sha256: "a".repeat(64), width_px: 4, height_px: 3, url: `https://cdn.example.test/${id}.jpg` };
  return {
    id,
    space_id: ids.space,
    file_name: `${id}.jpg`,
    type: { type: "public_image", generation_id: id, alt: { type: "none" }, format: "jpeg", original: image, thumbnail: image, small: image, medium: image, large: image },
    created_at: 1,
    updated_at: 1,
  };
}

function mediaId(index) {
  return `00000000-0000-4000-9000-${String(index).padStart(12, "0")}`;
}

function field(index, key, type) {
  return { id: mediaId(index), schema_field_id: mediaId(index + 5000), key, type, unique_reference: false };
}

function contentRecord(overrides) {
  return { id: ids.line, space_id: ids.space, collection_id: ids.form, key: "record", fields: [], status: { type: "active" }, created_at: 1, updated_at: 1, ...overrides };
}

test("content.load resolves field media and reads fields in the call's locale", async (context) => {
  const gallery = Array.from({ length: 150 }, (_, index) => field(index + 1000, "photo", { type: "media", media_id: mediaId(index) }));
  const website = contentRecord({
    key: "website",
    fields: [
      field(2000, "hero", { type: "media", media_id: mediaId(0) }),
      field(2001, "info", {
        type: "object",
        fields: [
          field(2002, "contact_title", { type: "localized_text", value: { en: "Contact", it: "Contatti" } }),
          field(2003, "phone", { type: "text", value: "+385 1" }),
          field(2004, "hours", { type: "number", value: 9 }),
        ],
      }),
      field(2005, "gallery", { type: "array", items: gallery }),
    ],
  });
  const calls = recordFetch(context, (call) => {
    if (call.path === `/v1/spaces/${ids.space}/collection-records/by-key/website`) return website;
    if (call.path === `/v1/spaces/${ids.space}/media/by-ids`) return call.body.ids.map((id) => media(id));
    throw new Error(`Unexpected request ${call.path}`);
  });
  const store = initialize(storefrontIdentity, { ...idFactories, apiUrl, locale: "it", sessionStorage: visitorStorage() });
  const site = await store.content.load({ collection_id: ids.form, key: "website" }, { locale: "en" });
  const mediaReads = calls.filter((call) => call.path === `/v1/spaces/${ids.space}/media/by-ids`);
  assert.deepEqual(calls[0].query, { collection_id: ids.form });
  assert.equal(mediaReads.length, 2);
  assert.deepEqual(mediaReads.map((call) => call.body.ids.length), [100, 50]);
  assert.ok(calls.every((call) => !call.headers.has("x-arky-locale")));
  assert.equal(site.record.key, "website");
  assert.equal(site.locale, "en");
  assert.equal(site.media("hero").id, mediaId(0));
  assert.equal(site.object("info").text("contact_title"), "Contact");
  assert.equal(site.object("info").text("phone"), "+385 1");
  assert.equal(site.object("info").text("missing"), null);
  assert.throws(() => site.object("info").text("hours"), /is number, not text/);
  assert.equal(site.list("gallery").length, 150);
  assert.equal(site.list("gallery")[149].media("photo").id, mediaId(149));
  assert.equal(Object.keys(site.media_by_id).length, 150);
  assert.equal(site.object("missing"), null);
  assert.deepEqual(site.list("missing"), []);
});

test("loadRecords hydrates one named index page and rejects an ambiguous or repeated cursor", async (context) => {
  const path = `/v1/spaces/${ids.space}`;
  const recordsQueryPath = `${path}/collections/${ids.form}/records/query`;
  const calls = recordFetch(context, (call) => {
    if (call.path === recordsQueryPath) {
      assert.equal(call.method, "POST");
      assert.deepEqual(call.query, {});
      return page([contentRecord({ fields: [field(3000, "cover", { type: "media", media_id: mediaId(1) })] })], "next");
    }
    if (call.path === `${path}/media/by-ids`) return call.body.ids.map((id) => media(id));
    throw new Error("Unexpected request " + call.path);
  });
  const store = initialize(storefrontIdentity, { ...idFactories, apiUrl, locale: "it", sessionStorage: visitorStorage() });
  const query = { collection_id: ids.form, index: "apartments", limit: 1, query: "studio" };
  const first = await store.content.loadRecords(query, { locale: "en" });
  assert.deepEqual(calls[0].body, { index: "apartments", limit: 1, query: "studio" });
  assert.equal(first.cursor, "next");
  assert.equal(first.items[0].locale, "en");
  assert.equal(first.items[0].media("cover").id, mediaId(1));
  const read = (input) => client().content.loadRecords({ space_id: ids.space, ...input }, { locale: "en" });
  await assert.rejects(read({ ...query, cursor: first.cursor }), { code: "answer_mismatch" });
  await assert.rejects(read({ index: query.index, limit: 1 }), TypeError);
  await assert.rejects(read({}), TypeError);
  assert.deepEqual(calls.map((c) => c.path), [recordsQueryPath, `${path}/media/by-ids`, recordsQueryPath]);
});

test("content.load and loadRecords never swallow a failed read", async (context) => {
  let failMedia = true;
  recordFetch(context, (call) => {
    if (call.path === `/v1/spaces/${ids.space}/collections/${ids.form}/records`) {
      return call.query.cursor
        ? page([contentRecord({ id: ids.otherLine, key: "two" })], null)
        : page([contentRecord({ key: "one", fields: [field(3000, "cover", { type: "media", media_id: mediaId(1) })] })], "next");
    }
    if (call.path === `/v1/spaces/${ids.space}/media/by-ids`) return failMedia ? errorResponse(503, "GENERAL.UNAVAILABLE", "Media is down") : call.body.ids.map((id) => media(id));
    if (call.path === `/v1/spaces/${ids.space}/collection-records/by-key/broken`) return errorResponse(500, "GENERAL.INTERNAL", "Boom");
    if (call.path === `/v1/spaces/${ids.space}/collection-records/by-key/absent`) return errorResponse(404, "RECORD.NOT_FOUND", "Record not found");
    throw new Error(`Unexpected request ${call.path}`);
  });
  const api = client();
  await assert.rejects(api.content.load({ space_id: ids.space, collection_id: ids.form, key: "broken" }, { locale: "en" }), /Boom/);
  await assert.rejects(api.content.loadRecords({ space_id: ids.space, collection_id: ids.form }, { locale: "en" }), /Media is down/);
  failMedia = false;
  const first = await api.content.loadRecords({ space_id: ids.space, collection_id: ids.form, limit: 1 }, { locale: "en" });
  assert.deepEqual(first.items.map((item) => item.record.key), ["one"]);
  assert.equal(first.items[0].media("cover").id, mediaId(1));
  assert.equal(first.cursor, "next");
  const second = await api.content.loadRecords({ space_id: ids.space, collection_id: ids.form, limit: 1, cursor: first.cursor }, { locale: "en" });
  assert.deepEqual(second.items.map((item) => item.record.key), ["two"]);
  assert.equal(second.cursor, null);
  await assert.rejects(api.content.load({ space_id: ids.space, collection_id: ids.form, key: "absent" }, { locale: "en" }), { code: "RECORD.NOT_FOUND", statusCode: 404 });
});

test("content.loadRecords reads one page of records and their media, never the whole collection", async (context) => {
  const calls = recordFetch(context, (call) => {
    if (call.path === `/v1/spaces/${ids.space}/collections/${ids.form}/records`) {
      const item = (index) => contentRecord({ id: `00000000-0000-4000-a000-${String(index).padStart(12, "0")}`, key: `record-${index}`, fields: [field(index + 3000, "cover", { type: "media", media_id: mediaId(index) })] });
      return { items: [item(1), item(2)], cursor: "page-2" };
    }
    if (call.path === `/v1/spaces/${ids.space}/media/by-ids`) return call.body.ids.map((id) => media(id));
    throw new Error(`Unexpected request ${call.path}`);
  });
  const page = await client().content.loadRecords({ space_id: ids.space, collection_id: ids.form, limit: 2 }, { locale: "en" });
  assert.deepEqual(page.items.map((item) => item.record.key), ["record-1", "record-2"]);
  assert.equal(page.cursor, "page-2");
  assert.deepEqual(calls.map((call) => [call.path, call.query.limit ?? null, call.query.cursor ?? null, call.body?.ids ?? null]), [
    [`/v1/spaces/${ids.space}/collections/${ids.form}/records`, "2", null, null],
    [`/v1/spaces/${ids.space}/media/by-ids`, null, null, [mediaId(1), mediaId(2)]],
  ]);
  await assert.rejects(client().content.loadRecords({ space_id: ids.space, collection_id: ids.form, cursor: "page-2" }, { locale: "en" }), (error) => error.code === "answer_mismatch");
  await client().content.loadRecords({ space_id: ids.space, collection_id: ids.form, identity_id: ids.user, identity_key: "guardian" }, { locale: "en" });
  assert.deepEqual(calls.findLast((call) => call.path.endsWith("/records")).query, { identity_id: ids.user, identity_key: "guardian" });
});

test("content.loadLinked reads the records of a whole page of items in one request and their media once", async (context) => {
  const linkFieldId = mediaId(6000);
  const nameField = (index, value) => field(index, "name", { type: "localized_text", value: { en: value, it: `${value} (it)` } });
  const cover = field(4000, "cover", { type: "media", media_id: mediaId(1) });
  const calls = recordFetch(context, (call) => {
    if (call.path === `/v1/spaces/${ids.space}/collection-records/linked`) {
      return [
        { target_id: ids.product, records: [contentRecord({ key: "green-tea", fields: [nameField(4001, "Green tea"), cover] })] },
        { target_id: ids.otherProduct, records: [contentRecord({ id: ids.otherLine, key: "black-tea", fields: [nameField(4002, "Black tea"), cover] })] },
        { target_id: ids.variant, records: [] },
      ];
    }
    if (call.path === `/v1/spaces/${ids.space}/media/by-ids`) return call.body.ids.map((id) => media(id));
    throw new Error(`Unexpected request ${call.path}`);
  });
  const store = initialize(storefrontIdentity, { ...idFactories, apiUrl, locale: "it", sessionStorage: visitorStorage() });
  const target_ids = [ids.product, ids.otherProduct, ids.variant];
  const linked = await store.content.loadLinked({ collection_id: ids.form, link_field_id: linkFieldId, target_ids });
  assert.deepEqual(Object.keys(linked), target_ids);
  assert.equal(linked[ids.product][0].text("name"), "Green tea (it)");
  assert.equal(linked[ids.otherProduct][0].text("name"), "Black tea (it)");
  assert.equal(linked[ids.product][0].media("cover").id, mediaId(1));
  assert.deepEqual(linked[ids.variant], []);
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.body]), [
    ["POST", `/v1/spaces/${ids.space}/collection-records/linked`, { collection_id: ids.form, link_field_id: linkFieldId, target_ids }],
    ["POST", `/v1/spaces/${ids.space}/media/by-ids`, { ids: [mediaId(1)] }],
  ]);
  const plain = await client().content.loadLinked({ space_id: ids.space, collection_id: ids.form, link_field_id: linkFieldId, target_ids, locale: "en" });
  assert.equal(plain[ids.product][0].text("name"), "Green tea");
  await assert.rejects(client().content.loadLinked({ space_id: ids.space, collection_id: ids.form, link_field_id: linkFieldId, target_ids }), TypeError);
  assert.equal(calls.length, 4);
});
