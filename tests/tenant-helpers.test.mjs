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
  const read = (cursor) => api.commerce.order.find({ space_id: ids.tenant, index: "orders", updated_at_from: 1_700_000_000_000, limit: 10, ...(cursor ? { cursor } : {}) });
  const orders = await readAllPages(read);
  assert.deepEqual(orders.map((order) => order.id), [ids.order]);
  assert.deepEqual(calls.map((call) => call.body.cursor ?? null), [null, "rows-50", "rows-100", "rows-150"]);
  assert.ok(calls.every((call) => call.path === `/v1/tenants/${ids.tenant}/orders/query` && call.body.index === "orders" && call.body.updated_at_from === 1_700_000_000_000));
});

function payment(type, status, overrides = {}) {
  const base = {
    id: ids.payment,
    space_id: ids.tenant,
    order_id: ids.order,
    invoice_id: ids.cart,
    payment_option_id: ids.paymentOption,
    payment_option_key: "desk",
    money: { amount: 1000, currency: "eur" },
    holds: [],
    status,
    created_at: 1,
    updated_at: 1,
  };
  const types = {
    stripe_checkout: { type: "stripe_checkout", return_url: "https://shop.example.test", expires_at: 1, status: { type: status }, refunds: [], disputes: [] },
    recorded: {
      type: "recorded",
      method: { type: "cash" },
      status: status === "voided" ? { type: "voided", at: 3 } : { type: "active" },
      refunds: [],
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
  const calls = recordFetch(context, (call) => (call.path === `/v1/tenants/${ids.tenant}/orders/${ids.order}` ? placedOrder() : errorResponse(404, "GENERAL.NOT_FOUND", "Missing")));
  const api = client();
  const opened = await api.commerce.order.fromLink({
    space_id: ids.tenant,
    id: ids.order,
    url: `https://shop.example.test/order/${ids.order}?lang=en#order_token=${orderToken}&tab=items`,
  });
  assert.equal(opened.order.id, ids.order);
  assert.equal(opened.url, `https://shop.example.test/order/${ids.order}?lang=en#tab=items`);
  assert.equal(calls[0].headers.get("x-arky-order-token"), orderToken);
  assert.equal(opened.order_token, orderToken);
  assert.equal(api.commerce.order.retainedToken({ space_id: ids.tenant, order_id: ids.order }), orderToken);

  const again = await api.commerce.order.fromLink({ space_id: ids.tenant, id: ids.order, url: `https://shop.example.test/order/${ids.order}` });
  assert.equal(again.url, `https://shop.example.test/order/${ids.order}`);
  assert.equal(again.order_token, orderToken);
  assert.equal(calls[1].headers.get("x-arky-order-token"), orderToken);

  await api.commerce.order.fromLink({ space_id: ids.tenant, id: ids.order, url: `https://shop.example.test/order#order_token=${otherOrderToken}` });
  assert.equal(api.commerce.order.retainedToken({ space_id: ids.tenant, order_id: ids.order }), otherOrderToken);

  await assert.rejects(api.commerce.order.fromLink({ space_id: ids.tenant, id: ids.order, url: "https://shop.example.test/#order_token=nope" }), (error) => error.name === "ArkyError" && error.code === "invalid_link");
  await assert.rejects(
    api.commerce.order.fromLink({ space_id: ids.tenant, id: ids.order, url: `https://shop.example.test/#order_token=${orderToken}&order_token=${orderToken}` }),
    /invalid order token/,
  );
  await assert.rejects(api.commerce.order.fromLink({ space_id: ids.tenant, id: ids.otherOrder, url: `https://shop.example.test/#order_token=${orderToken}` }), /Missing/);
  assert.equal(api.commerce.order.retainedToken({ space_id: ids.tenant, order_id: ids.otherOrder }), null);
  assert.equal(calls.length, 4);
});

function media(id) {
  const file = { url: `https://cdn.example.test/${id}.jpg` };
  return {
    id,
    space_id: ids.tenant,
    file_name: `${id}.jpg`,
    type: { type: "public", generation_id: id, alt: {}, content: { type: "image", original: file, thumbnail: file, small: file, medium: file, large: file } },
    status: { type: "active" },
    created_at: 1,
    updated_at: 1,
  };
}

function mediaId(index) {
  return `00000000-0000-4000-9000-${String(index).padStart(12, "0")}`;
}

test("content.load resolves field media and reads fields in the call's locale", async (context) => {
  const gallery = Array.from({ length: 150 }, (_, index) => ({ id: mediaId(index + 1000), key: "photo", type: { type: "media", media_id: mediaId(index) } }));
  const collection = {
    id: ids.form,
    space_id: ids.tenant,
    key: "website",
    schema: [],
    created_at: 1,
    updated_at: 1,
    fields: [
      { id: mediaId(2000), key: "hero", type: { type: "media", media_id: mediaId(0) } },
      {
        id: mediaId(2001),
        key: "info",
        type: {
          type: "object",
          fields: [
            { id: mediaId(2002), key: "contact_title", type: { type: "localized_text", value: { en: "Contact", it: "Contatti" } } },
            { id: mediaId(2003), key: "phone", type: { type: "text", value: "+385 1" } },
            { id: mediaId(2004), key: "hours", type: { type: "number", value: 9 } },
          ],
        },
      },
      { id: mediaId(2005), key: "gallery", type: { type: "array", items: gallery } },
    ],
  };
  const calls = recordFetch(context, (call) => {
    if (call.path === `/v1/tenants/${ids.tenant}/collections/by-key/website`) return collection;
    if (call.path.startsWith(`/v1/tenants/${ids.tenant}/media/`)) return media(call.path.split("/").pop());
    throw new Error(`Unexpected request ${call.path}`);
  });
  const store = initialize(storefrontIdentity, { ...idFactories, apiUrl, locale: "it", sessionStorage: visitorStorage() });
  const site = await store.content.load({ collection: { key: "website" } }, { locale: "en" });
  const mediaReads = calls.filter((call) => call.path.startsWith(`/v1/tenants/${ids.tenant}/media/`));
  assert.equal(mediaReads.length, 150);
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
  const path = `/v1/tenants/${ids.tenant}`;
  const recordsQueryPath = `${path}/collections/${ids.form}/records/query`;
  const calls = recordFetch(context, (call) => {
    if (call.path === recordsQueryPath) {
      assert.equal(call.method, "POST");
      assert.deepEqual(call.query, {});
      const cover = { id: ids.otherLine, key: "cover", type: { type: "media", media_id: mediaId(1) } };
      return page([{ id: ids.line, collection_id: ids.form, space_id: ids.tenant, fields: [cover] }], "next");
    }
    if (call.path.startsWith(path + "/media/")) return media(call.path.split("/").pop());
    throw new Error("Unexpected request " + call.path);
  });
  const store = initialize(storefrontIdentity, { ...idFactories, apiUrl, locale: "it", sessionStorage: visitorStorage() });
  const query = { collection_id: ids.form, index: "apartments", limit: 1, query: "studio" };
  const first = await store.content.loadRecords(query, { locale: "en" });
  assert.deepEqual(calls[0].body, { index: "apartments", limit: 1, query: "studio" });
  assert.equal(first.cursor, "next");
  assert.equal(first.items[0].locale, "en");
  assert.equal(first.items[0].media("cover").id, mediaId(1));
  const read = (input) => client().content.loadRecords({ space_id: ids.tenant, ...input }, { locale: "en" });
  await assert.rejects(read({ ...query, cursor: first.cursor }), { code: "answer_mismatch" });
  await assert.rejects(read({ index: query.index, limit: 1 }), TypeError);
  await assert.rejects(read({}), TypeError);
  assert.deepEqual(calls.map((c) => c.path), [recordsQueryPath, `${path}/media/${mediaId(1)}`, recordsQueryPath]);
});

test("content.load and loadRecords never swallow a failed read", async (context) => {
  let failMedia = true;
  recordFetch(context, (call) => {
    if (call.path === `/v1/tenants/${ids.tenant}/collections/${ids.form}/records`) {
      return call.query.cursor
        ? { items: [{ id: ids.otherLine, key: "two", fields: [], schema: [], collection_id: ids.form, space_id: ids.tenant, status: { type: "active" }, created_at: 1, updated_at: 1 }], cursor: null }
        : { items: [{ id: ids.line, key: "one", fields: [{ id: mediaId(1), key: "cover", type: { type: "media", media_id: mediaId(1) } }], schema: [], collection_id: ids.form, space_id: ids.tenant, status: { type: "active" }, created_at: 1, updated_at: 1 }], cursor: "next" };
    }
    if (call.path.startsWith(`/v1/tenants/${ids.tenant}/media/`)) return failMedia ? errorResponse(503, "GENERAL.UNAVAILABLE", "Media is down") : media(call.path.split("/").pop());
    if (call.path === `/v1/tenants/${ids.tenant}/collections/by-key/broken`) return errorResponse(500, "GENERAL.INTERNAL", "Boom");
    if (call.path === `/v1/tenants/${ids.tenant}/records/by-key/absent`) return errorResponse(404, "RECORD.NOT_FOUND", "Record not found");
    throw new Error(`Unexpected request ${call.path}`);
  });
  const api = client();
  await assert.rejects(api.content.load({ space_id: ids.tenant, collection: { key: "broken" } }, { locale: "en" }), /Boom/);
  await assert.rejects(api.content.loadRecords({ space_id: ids.tenant, collection_id: ids.form }, { locale: "en" }), /Media is down/);
  failMedia = false;
  const first = await api.content.loadRecords({ space_id: ids.tenant, collection_id: ids.form, limit: 1 }, { locale: "en" });
  assert.deepEqual(first.items.map((item) => item.record.key), ["one"]);
  assert.equal(first.items[0].media("cover").id, mediaId(1));
  assert.equal(first.cursor, "next");
  const second = await api.content.loadRecords({ space_id: ids.tenant, collection_id: ids.form, limit: 1, cursor: first.cursor }, { locale: "en" });
  assert.deepEqual(second.items.map((item) => item.record.key), ["two"]);
  assert.equal(second.cursor, null);
  await assert.rejects(api.content.load({ space_id: ids.tenant, record: { collection_id: ids.form, key: "absent" } }, { locale: "en" }), { code: "RECORD.NOT_FOUND", statusCode: 404 });
});

test("content.loadRecords reads one page of records and their media, never the whole collection", async (context) => {
  const calls = recordFetch(context, (call) => {
    if (call.path === `/v1/tenants/${ids.tenant}/collections/${ids.form}/records`) {
      const item = (index) => ({ id: `00000000-0000-4000-a000-${String(index).padStart(12, "0")}`, key: `record-${index}`, fields: [{ id: mediaId(index), key: "cover", type: { type: "media", media_id: mediaId(index) } }], schema: [], collection_id: ids.form, space_id: ids.tenant, status: { type: "active" }, created_at: 1, updated_at: 1 });
      return { items: [item(1), item(2)], cursor: "page-2" };
    }
    if (call.path.startsWith(`/v1/tenants/${ids.tenant}/media/`)) return media(call.path.split("/").pop());
    throw new Error(`Unexpected request ${call.path}`);
  });
  const page = await client().content.loadRecords({ space_id: ids.tenant, collection_id: ids.form, limit: 2 }, { locale: "en" });
  assert.deepEqual(page.items.map((item) => item.record.key), ["record-1", "record-2"]);
  assert.equal(page.cursor, "page-2");
  assert.deepEqual(calls.map((call) => [call.path, call.query.limit ?? null, call.query.cursor ?? null]), [
    [`/v1/tenants/${ids.tenant}/collections/${ids.form}/records`, "2", null],
    [`/v1/tenants/${ids.tenant}/media/${mediaId(1)}`, null, null],
    [`/v1/tenants/${ids.tenant}/media/${mediaId(2)}`, null, null],
  ]);
  await assert.rejects(client().content.loadRecords({ space_id: ids.tenant, collection_id: ids.form, cursor: "page-2" }, { locale: "en" }), (error) => error.code === "answer_mismatch");
});
