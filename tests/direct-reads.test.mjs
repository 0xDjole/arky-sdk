import assert from "node:assert/strict";
import test from "node:test";
import { createArky, initialize } from "../dist/index.js";
import {
  apiUrl,
  errorResponse,
  factoryOrderToken,
  fixedIdFactories,
  ids,
  recordFetch,
  signedInStorage,
  storefrontIdentity,
  visitorStorage,
} from "./helpers/arky-fixtures.mjs";

const spaceBase = `/v1/spaces/${ids.space}`;
const rentalId = "3b1c7e52-6d48-4f0a-9e25-7c8a1d3f5b60";
const otherRentalId = "8e4a2f17-9c35-4d6b-b1f8-0a7d5c3e9b24";
const layoutId = "1f6d8b30-4e92-4c57-a3d1-9b0e7a5c2f48";
const calendarId = "6a0c4e18-7b35-4f92-8d6e-2c9b1f5a3d70";

function admin() {
  return createArky({ apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
}

function buyer() {
  return createArky({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
}

const readsByKey = [
  ["a product's variant", (client, target) => client.commerce.productVariant.getByKey({ ...target, product_id: ids.product }), `products/${ids.product}/variants/by-key`],
  ["a fiscal device", (client, target) => client.space.fiscalDevice.getByKey(target), "fiscal-devices/by-key"],
  ["an automation", (client, target) => client.automation.getByKey(target), "automations/by-key"],
  ["a layout's element", (client, target) => client.layout.element.getByKey({ ...target, layout_id: layoutId }), `layouts/${layoutId}/elements/by-key`],
  ["an experiment", (client, target) => client.experiments.getByKey(target), "experiments/by-key"],
  ["an index", (client, target) => client.index.getByKey(target), "indexes/by-key"],
  ["a person", (client, target) => client.identities.getByKey(target), "identities/by-key"],
  ["a company", (client, target) => client.companies.getByKey(target), "companies/by-key"],
  ["a company's location", (client, target) => client.companies.location.getByKey({ ...target, company_id: ids.company }), `companies/${ids.company}/locations/by-key`],
];

for (const [name, read, path] of readsByKey) {
  test(`${name} is read by its key in one request, and a key that nobody has is refused`, async (context) => {
    const saved = { id: ids.picked, key: "front/desk 1" };
    const calls = recordFetch(context, (call) => call.path.endsWith("/gone") ? errorResponse(404, "GENERAL.NOT_FOUND", "Not found") : saved);
    assert.deepEqual(await read(admin(), { space_id: ids.space, key: "front/desk 1" }), saved);
    await assert.rejects(read(admin(), { space_id: ids.space, key: "gone" }), (error) => error.statusCode === 404 && error.code === "GENERAL.NOT_FOUND");
    assert.deepEqual(calls.map((call) => [call.method, call.path, call.query, call.body]), [
      ["GET", `${spaceBase}/${path}/front%2Fdesk%201`, {}, null],
      ["GET", `${spaceBase}/${path}/gone`, {}, null],
    ]);
    await assert.rejects(async () => read(admin(), { space_id: "front-desk", key: "front" }), TypeError);
    assert.equal(calls.length, 2);
  });
}

test("a price is read by its market, price list and what it is for", async (context) => {
  const priceListId = "8a2f4b6c-9d1e-4a7b-b3c5-0e2d4f6a8b1c";
  const targets = [
    { type: "product_variant", product_id: ids.product, variant_id: ids.variant },
    { type: "booking_offering_per_guest", booking_offering_id: ids.product },
    { type: "booking_offering_per_visit", booking_offering_id: ids.product },
    { type: "access_plan", access_offering_id: ids.accessOffering, access_plan_id: ids.plan },
  ];
  const calls = recordFetch(context, (call) => ({ id: ids.price, market_id: ids.market, price_list_id: priceListId, target: JSON.parse(call.query.target), amount: 1500 }));
  const { price } = admin().commerce;
  for (const target of targets) {
    assert.deepEqual((await price.getByTarget({ space_id: ids.space, market_id: ids.market, price_list_id: priceListId, target })).target, target);
  }
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.query, call.body]), targets.map((target) => [
    "GET", `${spaceBase}/prices/by-target`, { market_id: ids.market, price_list_id: priceListId, target: JSON.stringify(target) }, null,
  ]));
  await assert.rejects(async () => price.getByTarget({ space_id: ids.space, market_id: "hrv", price_list_id: priceListId, target: targets[0] }), TypeError);
  await assert.rejects(async () => price.getByTarget({ space_id: ids.space, market_id: ids.market, price_list_id: "retail", target: targets[0] }), TypeError);
  assert.equal(calls.length, targets.length);
});

test("the deliveries of an order or of a rental are read page by page without an index", async (context) => {
  const delivery = { id: ids.picked, status: { type: "open" }, order_number: "1001" };
  const cursor = "deliveries:+/=";
  const calls = recordFetch(context, (call) => ({ items: [delivery], cursor: call.query.cursor ? null : cursor }));
  const { fulfillment } = admin().commerce;
  const first = await fulfillment.findByOrder({ space_id: ids.space, order_id: ids.order, limit: 20 });
  assert.deepEqual(first, { items: [delivery], cursor });
  assert.deepEqual(await fulfillment.findByOrder({ space_id: ids.space, order_id: ids.order, limit: 20, cursor: first.cursor }), { items: [delivery], cursor: null });
  await fulfillment.findByRental({ space_id: ids.space, rental_id: rentalId });
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.query, call.body]), [
    ["GET", `${spaceBase}/fulfillments/by-source`, { order_id: ids.order, limit: "20" }, null],
    ["GET", `${spaceBase}/fulfillments/by-source`, { order_id: ids.order, limit: "20", cursor }, null],
    ["GET", `${spaceBase}/fulfillments/by-source`, { rental_id: rentalId }, null],
  ]);
});

test("all calendars of one person are read page by page without an index", async (context) => {
  const calendar = { id: calendarId, type: { type: "identity", identity_id: ids.user } };
  const cursor = "calendars:+/=";
  const calls = recordFetch(context, (call) => ({ items: [calendar], cursor: call.query.cursor ? null : cursor }));
  const { bookingResource } = admin().commerce;
  const person = { space_id: ids.space, identity_id: ids.user };
  const first = await bookingResource.findByIdentity({ ...person, limit: 50 });
  assert.deepEqual(first, { items: [calendar], cursor });
  assert.deepEqual(await bookingResource.findByIdentity({ ...person, limit: 50, cursor: first.cursor }), { items: [calendar], cursor: null });
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.query, call.body]), [
    ["GET", `${spaceBase}/booking-resources`, { identity_id: ids.user, limit: "50" }, null],
    ["GET", `${spaceBase}/booking-resources`, { identity_id: ids.user, limit: "50", cursor }, null],
  ]);
  await assert.rejects(async () => bookingResource.findByIdentity({ ...person, identity_id: "ana" }), TypeError);
  assert.equal(calls.length, 2);
});

test("the returns of an order or of a rental are read by the team and by the buyer without an index", async (context) => {
  const page = { items: [{ id: ids.picked, status: { type: "requested" } }], cursor: null };
  const calls = recordFetch(context, () => page);
  assert.deepEqual(await admin().commerce.return.findByOrder({ space_id: ids.space, order_id: ids.order, limit: 10 }), page);
  const returns = buyer().commerce.return;
  assert.deepEqual(await returns.findByOrder({ space_id: ids.space, order_id: ids.order }), page);
  assert.deepEqual(await returns.findByRental({ space_id: ids.space, rental_id: rentalId, cursor: "returns:+/=" }), page);
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.query, call.body, call.headers.get("x-arky-order-token")]), [
    ["GET", `${spaceBase}/returns/by-source`, { order_id: ids.order, limit: "10" }, null, null],
    ["GET", `${spaceBase}/returns/by-source`, { order_id: ids.order }, null, null],
    ["GET", `${spaceBase}/returns/by-source`, { rental_id: rentalId, cursor: "returns:+/=" }, null, null],
  ]);
});

test("the shop reads the returns of an order and of a rental in its own space, for a guest with the token of the order", async (context) => {
  const page = { items: [{ id: ids.picked, status: { type: "requested" } }], cursor: null };
  const calls = recordFetch(context, () => page);
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, locale: "en", market: "hrv", sessionStorage: visitorStorage() });
  assert.deepEqual(await store.commerce.return.findByOrder({ order_id: ids.order }, { order_token: factoryOrderToken }), page);
  assert.deepEqual(await store.commerce.return.findByRental({ rental_id: rentalId, limit: 5 }), page);
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.query, call.headers.get("x-arky-order-token")]), [
    ["GET", `${spaceBase}/returns/by-source`, { order_id: ids.order }, factoryOrderToken],
    ["GET", `${spaceBase}/returns/by-source`, { rental_id: rentalId, limit: "5" }, null],
  ]);
  await assert.rejects(async () => store.commerce.return.findByOrder({ order_id: ids.order }, { order_token: "arky_ot_short" }), TypeError);
  assert.equal(calls.length, 2);
});

test("the rentals that the lines of an order name are read together by their ids", async (context) => {
  const page = { items: [{ id: rentalId }, { id: otherRentalId }], cursor: null };
  const calls = recordFetch(context, () => page);
  assert.deepEqual(await admin().commerce.rental.findByIds({ space_id: ids.space, ids: [rentalId, otherRentalId] }), page);
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.query, call.body]), [
    ["GET", `${spaceBase}/rentals/by-ids`, { ids: JSON.stringify([rentalId, otherRentalId]) }, null],
  ]);
});

test("the receipts, deliveries and returns of one order never ask a search index", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: null }));
  const { commerce } = admin();
  const order = { space_id: ids.space, order_id: ids.order };
  await commerce.order.fiscalReceipt.findByOrder(order);
  await commerce.fulfillment.findByOrder(order);
  await commerce.return.findByOrder(order);
  assert.equal(calls.length, 3);
  for (const call of calls) {
    assert.equal(call.method, "GET", call.path);
    assert.equal(call.path.endsWith("/query"), false, call.path);
    assert.equal("index" in call.query, false, call.path);
  }
});

test("a person reads, adds and changes their own calendars and sees the visits of one of them", async (context) => {
  const calendarsPath = "/v1/identities/me/booking-resources";
  const schedule = {
    timezone: "Europe/Sarajevo",
    hours: [
      { type: "weekday", weekday: "monday", location_id: ids.companyLocation, windows: [{ from: 28_800_000, to: 57_600_000 }] },
      { type: "day_closed", day: "2026-12-24", location_id: ids.companyLocation },
    ],
    time_off: [{ interval: { from: 1_798_000_000_000, to: 1_798_086_400_000 } }],
  };
  const calendar = { id: calendarId, key: "ana", schedule: { ...schedule, daily_limits: [] }, updated_at: 5 };
  const busy = { type: "busy", interval: { from: 1_798_000_000_000, to: 1_798_003_600_000 } };
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith("/bookings")) return [busy];
    return call.method === "GET" ? { items: [calendar], cursor: null } : calendar;
  });
  const calendars = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: signedInStorage() }).me.bookingResource;
  assert.deepEqual(await calendars.find(), { items: [calendar], cursor: null });
  await calendars.find({ limit: 20, cursor: "calendars:+/=" });
  assert.deepEqual(await calendars.create({ id: calendarId, key: "ana", schedule }), calendar);
  assert.deepEqual(await calendars.update({ id: calendarId, expected_updated_at: 5, schedule }), calendar);
  assert.deepEqual(await calendars.findBookings({ id: calendarId, from: 1_798_000_000_000, to: 1_798_086_400_000 }), [busy]);
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.query, call.body]), [
    ["GET", calendarsPath, {}, null],
    ["GET", calendarsPath, { limit: "20", cursor: "calendars:+/=" }, null],
    ["POST", calendarsPath, {}, { id: calendarId, key: "ana", schedule }],
    ["PUT", `${calendarsPath}/${calendarId}`, {}, { expected_updated_at: 5, schedule }],
    ["GET", `${calendarsPath}/${calendarId}/bookings`, { from: "1798000000000", to: "1798086400000" }, null],
  ]);
  const wrongId = { name: "TypeError", message: "The booking resource id must be a canonical UUID v4 picked by the app" };
  await assert.rejects(async () => calendars.create({ id: "ana", key: "ana", schedule }), wrongId);
  await assert.rejects(async () => calendars.update({ id: "ana", expected_updated_at: 5, schedule }), wrongId);
  await assert.rejects(async () => calendars.findBookings({ id: "ana", from: 1, to: 2 }), wrongId);
  assert.equal(calls.length, 5);
});
