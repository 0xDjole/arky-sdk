#!/usr/bin/env node
import assert from "node:assert/strict";
import test from "node:test";

import { createArky, initialize, orderBookingLines, orderBookingAddonLines } from "../dist/index.js";
import { apiUrl, cartRecord, fixedIdFactories, ids, jsonResponse, marketRecord, storefrontIdentity, visitorStorage } from "./helpers/arky-fixtures.mjs";

const spaceId = ids.space;
const otherSpaceId = ids.otherSpace;
const clientBase = `/v1/spaces/${spaceId}`;
const serviceId = "a3c5e7f9-1b2d-4f68-8a0c-2e4f6a8c0b1d";
const resourceId = "b4d6f8a0-2c3e-4a79-9b1d-3f5a7b9d1c2e";
const offeringId = "c5e7a9b1-3d4f-4b8a-8c2e-4a6b8c0e2d3f";
const taxCategoryId = "d6f8b0c2-4e5a-4c9b-9d3f-5b7c9d1f3e4a";
const locationId = "e7a9c1d3-5f6b-4dac-8e4a-6c8d0e2a4f5b";
const childServiceId = "f9b1d3e5-7a2c-4b6d-8e0f-1a3c5e7b9d2f";
const bookingId = "10000000-0000-4000-8000-000000000055";
const supplementOfferingId = "0a2c4e6b-8d1f-4a3c-9e5b-7d9f1b3c5e8a";
const roomRuleId = "1d3f5b7a-8e40-4c62-9f1b-3a5c7e9d2b84";
const childRuleId = "9f1b3d5e-6c28-4a70-b2d4-8e0a5c7f1b69";
const childRoomRuleId = "5e8a1c3f-7b24-4d96-8a0e-2c4f6b8d1e37";
const lineId = ids.line;
const creditId = ids.credit;

function bookingService(overrides = {}) {
  return {
    id: serviceId,
    space_id: spaceId,
    key: "consultation",
    status: { type: "active" },
    length: 3_600_000,
    tax_category_id: taxCategoryId,
    document_item: { type: "named", name: "Consultation", unit: "h" },
    created_at: 1,
    updated_at: 1,
    access: "write",
    ...overrides,
  };
}

function storefrontService(overrides = {}) {
  const { access: _access, ...service } = bookingService();
  return { ...service, ...overrides };
}

const vacation = { id: ids.picked, interval: { from: 1_800_000_000_000, to: 1_800_604_800_000 } };

const openHours = {
  timezone: "Europe/Sarajevo",
  weekly_availability: { monday: [{ location_id: locationId, windows: [{ from: 32_400_000, to: 61_200_000 }] }] },
  date_overrides: { "2026-08-24": [{ location_id: locationId, windows: [] }] },
};

function bookingResource(overrides = {}) {
  return {
    id: resourceId,
    space_id: spaceId,
    key: "room-one",
    type: { type: "general" },
    status: { type: "active" },
    capacity: { type: "hard", units: 3 },
    schedule: { ...openHours, time_off: [vacation], daily_limits: [{ space_id: spaceId, booking_service_id: serviceId, bookings: 8 }] },
    created_at: 1,
    updated_at: 1,
    access: "write",
    ...overrides,
  };
}

function storefrontResource(overrides = {}) {
  const { space_id: _space, access: _access, ...resource } = bookingResource();
  return { ...resource, type: "general", schedule: openHours, ...overrides };
}

const offeringRules = [
  {
    id: roomRuleId,
    required: true,
    type: {
      type: "resource",
      candidates: { type: "ids", booking_resource_ids: [resourceId] },
      demand: { type: "party" },
      times: [{ type: "fixed", from: 0, to: 3_600_000 }],
    },
  },
  { id: childRuleId, required: false, type: { type: "addon", booking_offering_ids: [supplementOfferingId], timing: { type: "offset", anchor: "main_start", offset: 0 } } },
];

const offeringHolds = { party_confirms_within: 900_000, prepared_cart_confirms_within: 86_400_000, pays_within: 1_800_000, max_per_party: 3 };

const offeringInput = {
  id: offeringId,
  key: "consultation-room-one",
  booking_service_id: serviceId,
  type: { type: "regular", holds: offeringHolds, slot_interval: 1_800_000 },
  booking_window: { type: "advance_limit", opens_before_start: 2_592_000_000, closes_before_start: 7_200_000 },
  locations: { type: "ids", location_ids: [locationId] },
  hours: { type: "all" },
  rules: offeringRules,
  status: { type: "active" },
};

function bookingOffering(overrides = {}) {
  return {
    ...offeringInput,
    space_id: spaceId,
    rules: offeringRules.map((rule, position) => ({
      ...rule,
      space_id: spaceId,
      booking_offering_id: offeringId,
      position,
      created_at: 1,
      updated_at: 1,
    })),
    updated_at: 1,
    ...overrides,
  };
}

const offeringPrice = {
  level: { type: "buy", mode: { type: "instant" } },
  price_list_id: ids.priceList,
  price_id: ids.price,
  tax_mode: "inclusive",
  unit_price: { amount: 5000, currency: "eur" },
  compare_at: null,
  priced_at: 1,
};

function storefrontOffering(overrides = {}) {
  const { ...offering } = bookingOffering();
  return { ...offering, type: { type: "regular", slot_interval: 1_800_000 }, price: offeringPrice, price_unit: "per_visit", ...overrides };
}

function offeringChoice(bookingOfferingId = offeringId, priceId = ids.price) {
  return storefrontOffering({ id: bookingOfferingId, price: { ...offeringPrice, price_id: priceId } });
}

function availableSlot(from, to, spots = 2) {
  const free = spots > 0;
  return {
    from,
    to,
    spots,
    interval: { from, to },
    resources: free ? [{ rule_id: roomRuleId, booking_resource_id: resourceId, resource_key: "room-one", units: 1, intervals: [{ from, to }] }] : [],
    supplements: [],
    picks: free ? [{ type: "resource", rule_id: roomRuleId, booking_resource_id: resourceId }] : [],
  };
}

const visit = { from: 1_800_000_000_000, to: 1_800_003_600_000 };

function bookedLine(id, position, type) {
  return { id, space_id: spaceId, space_type: { type: "live" }, order_id: ids.order, position, type, created_at: 1, updated_at: 2 };
}

function bookingLine() {
  return bookedLine(lineId, 0, {
    type: "booking",
    booking_offering_id: offeringId,
    booking_service_id: serviceId,
    location_id: locationId,
    identity_id: ids.user,
    interval: visit,
    timezone: "Europe/Sarajevo",
    guests: 1,
    resources: [{ rule_id: roomRuleId, booking_resource_id: resourceId, units: 1, intervals: [visit] }],
    record_ids: [ids.submission],
    pass_session: { type: "none" },
    price: { type: "listed", price_id: ids.price },
    billed_quantity: 1,
    money: { unit_price: 5000, discounts: [], tax: { type: "own", tax_category_id: taxCategoryId, treatment: { type: "rates", lines: [] } } },
    document_item: { type: "named", name: "Consultation", unit: "h" },
    changes: [],
    status: { type: "confirmed", attendance: { type: "upcoming", response: { type: "unanswered" } } },
  });
}

function supplementLine() {
  return bookedLine(bookingId, 1, {
    type: "booking_addon",
    parent_order_line_id: lineId,
    rule_id: childRuleId,
    booking_offering_id: supplementOfferingId,
    booking_service_id: childServiceId,
    interval: visit,
    resources: [{ rule_id: childRoomRuleId, booking_resource_id: resourceId, units: 1, intervals: [visit] }],
    pass_session: { type: "none" },
    price: { type: "listed", price_id: ids.otherPrice },
    billed_quantity: 1,
    money: { unit_price: 900, discounts: [], tax: { type: "own", tax_category_id: taxCategoryId, treatment: { type: "rates", lines: [] } } },
    document_item: { type: "named", name: "X-ray", unit: "pcs" },
    status: { type: "booked" },
  });
}

function order() {
  return {
    id: ids.order,
    number: "1001",
    space_id: spaceId,
    source: { type: "session", cart_id: ids.cart, session_id: ids.session, identity: { type: "existing_confirmed" } },
    identity_id: ids.user,
    lines: [bookingLine(), supplementLine()],
    updated_at: 2,
  };
}

function storefront(options = {}) {
  return createArky({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage(), ...options });
}

function store(options = {}) {
  return initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, locale: "en", sessionStorage: visitorStorage(), ...options });
}

test("booking resource, offering and service reads keep bounded ids/catalog endpoints alongside entity .find", async (context) => {
  const cursor = "+/a=".repeat(512);
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    const parsed = new URL(url);
    calls.push({ url: parsed, method: init.method, body: init.body });
    return jsonResponse(parsed.pathname.endsWith("/query")
      ? (calls.length === 1 ? { items: [], cursor } : { items: [bookingResource()], cursor: null })
      : { items: [], cursor: null });
  });
  const arky = createArky({ apiUrl: apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA", ...fixedIdFactories });
  const filters = {
    index: "booking-resources", query: "room", status: "active", limit: 1,
    sort_field: "key", sort_direction: "desc", created_at_from: 0, created_at_to: 10,
  };
  const first = await arky.commerce.bookingResource.find({ space_id: spaceId, ...filters });
  assert.deepEqual(first, { items: [], cursor });
  const second = await arky.commerce.bookingResource.find({ space_id: spaceId, ...filters, cursor: first.cursor });
  assert.deepEqual(second, { items: [bookingResource()], cursor: null });
  assert.equal(calls.length, 2);
  assert.equal(typeof arky.commerce.bookingResource.find, "function");
  assert.equal(typeof arky.commerce.bookingOffering.find, "function");
  assert.equal(typeof arky.commerce.catalog.findBookingServicesByIds, "function");
  assert.equal(typeof arky.commerce.catalog.findBookingOfferingsByIds, "function");
  assert.equal(typeof arky.commerce.bookingService.find, "function");
});

test("Admin booking runtime creates service, resource and offering under app-picked ids and acts on order lines", async (context) => {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    const call = { url: new URL(url), method: init.method || "GET", body: init.body ? JSON.parse(String(init.body)) : null };
    calls.push(call);
    const path = call.url.pathname;
    if (path.endsWith("/booking-services")) return jsonResponse(bookingService());
    if (path.endsWith("/booking-resources")) return jsonResponse(bookingResource());
    if (path.endsWith("/booking-offerings")) return jsonResponse(bookingOffering());
    return jsonResponse(order());
  });
  const admin = createArky({ apiUrl: apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const { space_id: _serviceSpace, access: _serviceAccess, created_at: _serviceCreated, updated_at: _serviceUpdated, ...service } = bookingService();
  const { space_id: _resourceSpace, access: _resourceAccess, created_at: _resourceCreated, updated_at: _resourceUpdated, ...resourceFields } = bookingResource();
  const resource = { ...resourceFields, schedule: { ...openHours, time_off: [vacation], daily_limits: [{ booking_service_id: serviceId, bookings: 8 }] } };
  const offering = offeringInput;
  await admin.commerce.bookingService.create({ space_id: spaceId, ...service });
  await admin.commerce.bookingResource.create({ space_id: spaceId, ...resource });
  await admin.commerce.bookingOffering.create({ space_id: spaceId, ...offering });
  const loadedOrder = await admin.commerce.order.get({ space_id: spaceId, id: ids.order });
  const line = orderBookingLines(loadedOrder)[0];
  assert.equal(line.id, lineId);
  await admin.commerce.order.cancelBookingItem({ space_id: spaceId, order_id: loadedOrder.id, order_booking_item_id: line.id, order_credit_id: creditId, expected_updated_at: 2 });
  await admin.commerce.order.stepBookingItem({ space_id: spaceId, order_id: loadedOrder.id, order_booking_item_id: line.id, expected_updated_at: 3, step: "attended", fiscal_device_id: ids.picked });
  await admin.commerce.order.stepBookingItem({ space_id: spaceId, order_id: loadedOrder.id, order_booking_item_id: line.id, expected_updated_at: 4, step: "no_show", fiscal_device_id: null });
  const resourceUpdate = { expected_updated_at: 5, capacity: { type: "overbookable", units: 2 }, schedule: { ...resource.schedule, time_off: [], daily_limits: [] } };
  await admin.commerce.bookingResource.update({ space_id: spaceId, id: resourceId, ...resourceUpdate });

  for (const removed of ["service", "provider", "booking"]) assert.equal(removed in admin.commerce, false, removed);
  for (const removed of ["getBookings", "getBookingAppointment", "completeBookingItem", "markBookingItemWaiting", "startBookingItem", "attendBookingItem", "markBookingItemNoShow"]) {
    assert.equal(removed in admin.commerce.order, false, removed);
  }
  assert.equal("getByServiceAndResource" in admin.commerce.bookingOffering, false);
  assert.equal(line.type.location_id, locationId);
  assert.deepEqual(
    orderBookingAddonLines(loadedOrder, line.id).map(({ id, type }) => [id, type.booking_service_id, type.price.type, type.status.type]),
    [[bookingId, childServiceId, "listed", "booked"]],
  );
  assert.deepEqual(orderBookingAddonLines(loadedOrder, ids.otherLine), []);
  assert.deepEqual(calls.map((call) => [call.url.pathname, call.method, call.body]), [
    [`/v1/spaces/${spaceId}/booking-services`, "POST", service],
    [`/v1/spaces/${spaceId}/booking-resources`, "POST", resource],
    [`/v1/spaces/${spaceId}/booking-offerings`, "POST", offering],
    [`/v1/spaces/${spaceId}/orders/${ids.order}`, "GET", null],
    [`/v1/spaces/${spaceId}/orders/${ids.order}/booking-lines/${lineId}/cancel`, "POST", { order_credit_id: creditId, expected_updated_at: 2 }],
    [`/v1/spaces/${spaceId}/orders/${ids.order}/booking-lines/${lineId}/step`, "POST", { step: "attended", expected_updated_at: 3, fiscal_device_id: ids.picked }],
    [`/v1/spaces/${spaceId}/orders/${ids.order}/booking-lines/${lineId}/step`, "POST", { step: "no_show", expected_updated_at: 4, fiscal_device_id: null }],
    [`/v1/spaces/${spaceId}/booking-resources/${resourceId}`, "PUT", resourceUpdate],
  ]);
  assert.deepEqual(calls[1].body.type, { type: "general" });
  assert.deepEqual(calls[1].body.schedule.weekly_availability.monday, [{ location_id: locationId, windows: [{ from: 32_400_000, to: 61_200_000 }] }]);
  assert.deepEqual(calls[1].body.schedule.time_off, [{ id: ids.picked, interval: { from: 1_800_000_000_000, to: 1_800_604_800_000 } }]);
  assert.deepEqual(calls[7].body.schedule.time_off, []);
  assert.equal("type" in calls[7].body, false);
  assert.deepEqual(calls[1].body.schedule.daily_limits, [{ booking_service_id: serviceId, bookings: 8 }]);
  assert.deepEqual(calls[7].body.schedule.daily_limits, []);
  assert.equal(calls[0].body.length, 3_600_000);
  assert.equal(calls[2].body.type.slot_interval, 1_800_000);
  for (const removed of ["segments", "buffer_before_minutes", "buffer_after_minutes", "slot_interval_minutes", "slot_interval", "booking_window"]) assert.equal(removed in calls[0].body, false, removed);
  for (const [create, record] of [
    [admin.commerce.bookingService.create, service],
    [admin.commerce.bookingResource.create, resource],
    [admin.commerce.bookingOffering.create, offering],
  ]) {
    for (const id of [undefined, "consultation", serviceId.toUpperCase()]) {
      await assert.rejects(async () => create({ space_id: spaceId, ...record, id }), TypeError);
    }
  }
  await assert.rejects(
    async () => admin.commerce.bookingOffering.create({ space_id: spaceId, ...offering, rules: [{ ...offering.rules[0], id: "room" }] }),
    { name: "TypeError", message: "The booking offering rule id must be a canonical UUID v4 picked by the app" },
  );
  assert.equal(calls.length, 8);
});

test("client booking runtime reads one offering and its resource and sends the slot with its price", async (context) => {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    const call = { url: new URL(url), method: init.method || "GET", body: init.body ? JSON.parse(String(init.body)) : null, headers: new Headers(init.headers) };
    calls.push(call);
    const path = call.url.pathname;
    if (path.endsWith(`/catalog-items/booking-offerings/${offeringId}`)) return jsonResponse(storefrontOffering());
    if (path.endsWith(`/catalog-items/booking-resources/${resourceId}`)) return jsonResponse(storefrontResource());
    if (path.endsWith("/catalog-items/booking-services/availability")) {
      return jsonResponse({
        from: 1_800_000_000_000, to: 1_800_086_400_000, cursor: null,
        booking_resources: [{ booking_offering_id: offeringId, location_id: locationId, booking_resource_id: resourceId, resource_key: "room-one", timezone: "Europe/Sarajevo", days: [] }],
      });
    }
    if (path.endsWith(`/carts/${ids.cart}/lines`)) return jsonResponse(cartRecord({ lines: [call.body.line] }));
    return jsonResponse(order());
  });
  const client = storefront();
  const selection = { guests: 2, booking_offering_id: offeringId, picks: [{ type: "resource", rule_id: roomRuleId, booking_resource_id: resourceId }] };
  const offering = await client.commerce.catalog.getBookingOffering({ space_id: spaceId, sales_channel_id: ids.channel, market_id: ids.market, id: offeringId, price_list_id: ids.priceList, company_location_id: ids.companyLocation, include_price: true });
  assert.equal(offering.price.price_id, ids.price);
  const resource = await client.commerce.catalog.getBookingResource({ space_id: spaceId, sales_channel_id: ids.channel, market_id: ids.market, id: resourceId, booking_offering_id: offeringId, price_list_id: ids.priceList });
  assert.equal(resource.id, resourceId);
  await client.commerce.catalog.getBookingServiceAvailability({
    space_id: spaceId, sales_channel_id: ids.channel, market_id: ids.market, booking_service_id: serviceId, location_id: locationId, booking_resource_id: resourceId, from: 1_800_000_000_000, to: 1_800_086_400_000, price_list_id: ids.priceList, selection,
  });
  const line = {
    id: lineId,
    price_id: ids.price,
    record_ids: [ids.submission],
    type: {
      type: "booking",
      booking_offering_id: offeringId,
      location_id: locationId,
      requested_interval: visit,
      guests: 2,
      picks: [
        { type: "resource", rule_id: roomRuleId, booking_resource_id: resourceId },
        { type: "offering", rule_id: childRuleId, booking_offering_id: supplementOfferingId, resources: [] },
      ],
    },
  };
  await client.commerce.cart.addLine({
    space_id: spaceId,
    id: ids.cart,
    expected_updated_at: 7,
    line: { ...line, space_id: otherSpaceId, type: { ...line.type, price_override: { amount: 1, currency: "eur" } } },
  });
  await assert.rejects(async () => client.commerce.cart.addLine({ space_id: spaceId, id: ids.cart, expected_updated_at: 7, line: { ...line, id: "slot-one" } }), TypeError);
  const loadedOrder = await client.commerce.order.get({ space_id: spaceId, id: ids.order });
  assert.equal(orderBookingLines(loadedOrder)[0].type.resources[0].booking_resource_id, resourceId);
  assert.equal(orderBookingLines(loadedOrder)[0].type.location_id, locationId);
  await client.commerce.order.cancelBookingItem({ space_id: spaceId, order_id: loadedOrder.id, order_booking_item_id: lineId, order_credit_id: creditId, expected_updated_at: 2 });

  assert.equal("service" in client.commerce, false);
  assert.equal("provider" in client.commerce, false);
  assert.deepEqual(calls.slice(0, 3).map((call) => [call.method, call.url.pathname, Object.fromEntries(call.url.searchParams)]), [
    ["GET", `${clientBase}/catalog-items/booking-offerings/${offeringId}`, { sales_channel_id: ids.channel, market_id: ids.market, price_list_id: ids.priceList, company_location_id: ids.companyLocation, include_price: "true" }],
    ["GET", `${clientBase}/catalog-items/booking-resources/${resourceId}`, { sales_channel_id: ids.channel, market_id: ids.market, price_list_id: ids.priceList, booking_offering_id: offeringId }],
    ["GET", `${clientBase}/catalog-items/booking-services/availability`, {
      sales_channel_id: ids.channel, market_id: ids.market, price_list_id: ids.priceList, selection: JSON.stringify(selection), booking_service_id: serviceId, location_id: locationId, booking_resource_id: resourceId, from: "1800000000000", to: "1800086400000",
    }],
  ]);
  const addition = calls.find((call) => call.url.pathname.endsWith("/lines"));
  assert.equal(addition.url.pathname, `${clientBase}/carts/${ids.cart}/lines`);
  assert.deepEqual(addition.body, {
    expected_updated_at: 7,
    line: { ...line, type: { ...line.type, pass_session: { type: "none" }, allow_overbook: false } },
  });
  const cancellation = calls.at(-1);
  assert.equal(cancellation.url.pathname, `${clientBase}/orders/${ids.order}/booking-lines/${lineId}/cancel`);
  assert.deepEqual(cancellation.body, { order_credit_id: creditId, expected_updated_at: 2 });
  for (const call of calls) {
    assert.equal(call.headers.has("x-arky-market"), false);
    assert.equal(call.headers.has("x-arky-sales-channel-id"), false);
    assert.equal(call.headers.has("x-arky-space-id"), false);
    assert.equal(call.url.searchParams.has("space_id"), false);
  }
});

test("booking cancellation resends the caller's credit id after an uncertain response and refuses an invented one", async (context) => {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ url: new URL(url), method: init.method, body: JSON.parse(String(init.body)) });
    if (calls.length % 2 === 1) return jsonResponse({ message: "Response unavailable", status_code: 503 }, 503);
    return jsonResponse(order());
  });
  const admin = createArky({ apiUrl: apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const client = createArky({ ...fixedIdFactories, apiUrl, sessionStorage: visitorStorage() });
  for (const arky of [admin, client]) {
    const request = { space_id: spaceId, order_id: "order/booking", order_booking_item_id: "item/booking", order_credit_id: creditId, expected_updated_at: 9 };
    await assert.rejects(arky.commerce.order.cancelBookingItem(request), (error) => error.statusCode === 503);
    assert.equal((await arky.commerce.order.cancelBookingItem(request)).id, ids.order);
    await assert.rejects(async () => arky.commerce.order.cancelBookingItem({ ...request, order_credit_id: "booking-cancel" }), TypeError);
    await assert.rejects(async () => arky.commerce.order.cancelBookingItem({ ...request, order_credit_id: undefined }), TypeError);
  }
  assert.equal(calls.length, 4);
  for (const call of calls) {
    assert.equal(call.method, "POST");
    assert.deepEqual(call.body, { order_credit_id: creditId, expected_updated_at: 9 });
    assert.ok(call.url.pathname.endsWith("/orders/order%2Fbooking/booking-lines/item%2Fbooking/cancel"));
  }
  assert.equal(calls[0].url.href, calls[1].url.href);
  assert.equal(calls[2].url.href, calls[3].url.href);
  assert.equal(calls[0].url.pathname, `/v1/spaces/${spaceId}/orders/order%2Fbooking/booking-lines/item%2Fbooking/cancel`);
  assert.equal(calls[2].url.pathname, `${clientBase}/orders/order%2Fbooking/booking-lines/item%2Fbooking/cancel`);
});

test("a booking service is read by its id or its key and sends no price flag", async (context) => {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ url: new URL(url), method: init.method || "GET" });
    return jsonResponse(storefrontService());
  });
  const client = storefront();
  const party = { space_id: spaceId, sales_channel_id: ids.channel, market_id: ids.market, price_list_id: ids.priceList, company_location_id: ids.companyLocation };
  const byKey = await client.commerce.catalog.getBookingServiceByKey({ ...party, key: "consultation", include_price: true });
  const byId = await client.commerce.catalog.getBookingService({ ...party, id: serviceId, include_price: true });
  assert.deepEqual(byKey, byId);
  assert.equal(byKey.key, "consultation");
  assert.equal("price" in byKey, false);
  assert.deepEqual(calls.map(({ method, url }) => [method, url.pathname, Object.fromEntries(url.searchParams)]), [
    ["GET", `${clientBase}/catalog-items/booking-services/by-key/consultation`, { sales_channel_id: ids.channel, market_id: ids.market, price_list_id: ids.priceList, company_location_id: ids.companyLocation }],
    ["GET", `${clientBase}/catalog-items/booking-services/${serviceId}`, { sales_channel_id: ids.channel, market_id: ids.market, price_list_id: ids.priceList, company_location_id: ids.companyLocation }],
  ]);
});

test("the booking calendar prices each slot from its offering and adds one cart line per appointment under the ids the app gives", async (context) => {
  const calls = [];
  const calendarDate = new Date();
  const availableLocalDate = `${calendarDate.getFullYear()}-${String(calendarDate.getMonth() + 1).padStart(2, "0")}-01`;
  let current = cartRecord();
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    const call = { url: new URL(url), method: init.method || "GET", body: init.body ? JSON.parse(String(init.body)) : null, headers: new Headers(init.headers) };
    calls.push(call);
    const path = call.url.pathname;
    if (path === `${clientBase}/markets/by-key/bih`) return jsonResponse(marketRecord("bih"));
    if (path.endsWith(`/booking-services/${serviceId}`)) return jsonResponse(storefrontService());
    if (path.endsWith("/booking-offerings")) {
      const wanted = new Set(JSON.parse(call.url.searchParams.get("ids")));
      return jsonResponse({ items: [offeringChoice()].filter((choice) => wanted.has(choice.id)), cursor: null });
    }
    if (path.endsWith(`/booking-resources/${resourceId}`)) return jsonResponse(storefrontResource());
    if (path.endsWith("/booking-services/availability")) {
      return jsonResponse({
        from: Number(call.url.searchParams.get("from")),
        to: Number(call.url.searchParams.get("to")),
        cursor: null,
        booking_resources: [{
          booking_offering_id: offeringId,
          location_id: locationId,
          booking_resource_id: resourceId,
          resource_key: "room-one",
          timezone: "Europe/Sarajevo",
          days: [{
            date: availableLocalDate,
            slots: [
              availableSlot(1_800_000_000_000, 1_800_003_600_000),
              availableSlot(1_800_003_600_000, 1_800_007_200_000, 0),
            ],
          }],
        }],
      });
    }
    if (path === `${clientBase}/carts`) {
      return jsonResponse({ type: "created", cart: current, recovery_token: "cart-recovery-token" });
    }
    if (path.endsWith(`/carts/${ids.cart}/lines`)) {
      current = { ...current, updated_at: current.updated_at + 1, lines: [...current.lines, call.body.line] };
      return jsonResponse(current);
    }
    throw new Error(`Unexpected request ${call.method} ${call.url}`);
  });

  const facade = store({ market: "bih" });
  const scope = { party: { type: "identity" } };
  await facade.commerce.cart(scope).create({ id: ids.cart });
  const calendar = facade.commerce.bookingCalendar(scope);
  const selected = await calendar.select({ booking_service_id: serviceId, location_id: locationId });
  assert.equal(selected.booking_service.id, serviceId);
  assert.equal(selected.location_id, locationId);
  assert.deepEqual(selected.booking_choices.map((choice) => choice.id), [offeringId]);
  assert.deepEqual(selected.booking_resources, [{ id: resourceId, key: "room-one", timezone: "Europe/Sarajevo" }]);
  assert.deepEqual(selected.selection, { guests: 1, booking_offering_id: null, picks: [] });
  const availableDay = calendar.state.get().days.find((day) => day.iso === availableLocalDate);
  assert.equal(availableDay?.available, true);
  calendar.selectDate({ date: availableDay.iso });
  const { slots } = calendar.state.get();
  assert.equal(slots.length, 1);
  const [slot] = slots;
  const { timezone } = slot;
  assert.equal(timezone, "Europe/Sarajevo");
  assert.equal(slot.from, 1_800_000_000_000);
  assert.equal(slot.booking_offering_id, offeringId);
  assert.equal(slot.booking_resource_id, resourceId);
  assert.equal(slot.location_id, locationId);
  assert.equal(slot.price.price_id, ids.price);
  assert.equal(slot.price.unit_price.amount, 5000);
  assert.deepEqual(slot.picks, [{ type: "resource", rule_id: roomRuleId, booking_resource_id: resourceId }]);
  assert.equal(slot.date_text, new Date(slot.from).toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric", timeZone: timezone }));
  assert.equal(slot.time_text, [slot.from, slot.to].map((value) => new Date(value).toLocaleTimeString("en", {
    hour: "2-digit", minute: "2-digit", timeZone: timezone,
  })).join(" - "));
  assert.throws(() => calendar.selectSlot({ slot: { ...slot, price: { ...slot.price, price_id: ids.otherPrice } } }), /no matching price/);
  await assert.rejects(calendar.addToCart({ id: "slot-line", slot }), TypeError);
  const result = await calendar.addToCart({ id: lineId, slot, record_ids: [ids.submission] });
  assert.equal(result.lines.length, 1);
  await calendar.nextMonth();

  const serviceRead = calls.find((call) => call.url.pathname.endsWith(`/booking-services/${serviceId}`));
  assert.deepEqual(Object.fromEntries(serviceRead.url.searchParams), { sales_channel_id: ids.channel, market_id: ids.market });
  const offeringRead = calls.find((call) => call.url.pathname.endsWith("/booking-offerings"));
  assert.deepEqual(Object.fromEntries(offeringRead.url.searchParams), {
    sales_channel_id: ids.channel,
    market_id: ids.market,
    ids: JSON.stringify([offeringId]),
    include_price: "true",
  });
  const resourceReads = calls.filter((call) => call.url.pathname.includes("/booking-resources"));
  assert.equal(resourceReads.length, 0, "the availability rows carry each resource's key, so no resource is read");
  const availabilityCalls = calls.filter((call) => call.url.pathname.endsWith("/booking-services/availability"));
  const dayMilliseconds = 24 * 60 * 60 * 1_000;
  const firstBounds = availabilityCalls[0].url.searchParams;
  assert.equal(firstBounds.get("limit"), "20");
  assert.equal(firstBounds.get("location_id"), locationId);
  assert.equal(Number(firstBounds.get("from")), Date.UTC(calendarDate.getFullYear(), calendarDate.getMonth(), 1) - dayMilliseconds);
  assert.equal(Number(firstBounds.get("to")), Date.UTC(calendarDate.getFullYear(), calendarDate.getMonth() + 1, 1) + dayMilliseconds);
  const nextBounds = availabilityCalls.at(-1).url.searchParams;
  assert.equal(Number(nextBounds.get("from")), Date.UTC(calendarDate.getFullYear(), calendarDate.getMonth() + 1, 1) - dayMilliseconds);
  assert.equal(Number(nextBounds.get("to")), Date.UTC(calendarDate.getFullYear(), calendarDate.getMonth() + 2, 1) + dayMilliseconds);

  const additions = calls.filter((call) => call.url.pathname.endsWith("/lines"));
  assert.equal(additions.length, 1);
  assert.deepEqual(additions[0].body, {
    expected_updated_at: 1_700_000_000_001,
    line: {
      id: lineId,
      price_id: ids.price,
      record_ids: [ids.submission],
      type: {
        type: "booking",
        booking_offering_id: offeringId,
        location_id: locationId,
        requested_interval: { from: slot.from, to: slot.to },
        guests: 1,
        picks: [],
        pass_session: { type: "none" },
        allow_overbook: false,
      },
    },
  });
  assert.equal(additions[0].headers.get("x-arky-cart-token"), "cart-recovery-token");
  assert.equal(facade.commerce.cart(scope).cart.get().id, ids.cart);
  for (const removed of ["select", "state", "addToCart", "list", "listOfferings"]) assert.equal(removed in facade.commerce.bookingService, false, removed);
  for (const removed of ["booking_offerings", "booking_offerings_cursor", "loading_offerings"]) assert.equal(removed in calendar.state.get(), false, removed);
  assert.equal("loadMoreOfferings" in calendar, false);
});

test("the booking calendar keeps the company location context of its cart, reads every availability page and follows price pages when asked", async (context) => {
  const choiceCalls = [];
  const resourceCalls = [];
  const availabilityCalls = [];
  let repeatAvailabilityCursor = false;
  const laterResourceId = "f8b0d2e4-6a7c-4e1d-8f5b-7d9e1f3b5c6a";
  const laterOfferingId = "a9c1e3f5-7b8d-4f2e-9a6c-8e0f2a4c6d7b";
  const laterResource = storefrontResource({ id: laterResourceId });
  context.mock.method(globalThis, "fetch", async (url) => {
    const request = new URL(String(url));
    if (request.pathname.endsWith("/markets/by-key/bih")) return jsonResponse(marketRecord("bih"));
    assert.equal(request.searchParams.has("company_id"), false);
    assert.equal(request.searchParams.get("company_location_id"), ids.companyLocation);
    assert.equal(request.searchParams.get("price_list_id"), ids.otherPriceList);
    if (request.pathname.endsWith(`/booking-services/${serviceId}`)) return jsonResponse(storefrontService());
    if (request.pathname.endsWith("/booking-offerings")) {
      choiceCalls.push(request);
      assert.equal(request.searchParams.get("include_price"), "true");
      const wanted = new Set(JSON.parse(request.searchParams.get("ids")));
      return jsonResponse({
        items: [offeringChoice(), offeringChoice(laterOfferingId, ids.otherPrice)].filter((choice) => wanted.has(choice.id)),
        cursor: null,
      });
    }
    if (request.pathname.includes("/booking-resources/")) {
      resourceCalls.push(request);
      const requested = request.pathname.split("/").at(-1);
      assert.equal(request.searchParams.get("booking_offering_id"), requested === laterResourceId ? laterOfferingId : offeringId);
      return jsonResponse(requested === laterResourceId ? laterResource : storefrontResource());
    }
    if (request.pathname.endsWith("/booking-services/availability")) {
      availabilityCalls.push(request);
      assert.equal(request.searchParams.get("limit"), "20");
      assert.equal(request.searchParams.has("include_price"), false);
      return jsonResponse({
        from: Number(request.searchParams.get("from")), to: Number(request.searchParams.get("to")),
        booking_resources: [{
          booking_offering_id: request.searchParams.has("cursor") ? laterOfferingId : offeringId,
          location_id: locationId,
          booking_resource_id: request.searchParams.has("cursor") ? laterResourceId : resourceId,
          resource_key: "room", timezone: "Europe/Sarajevo", days: [],
        }],
        cursor: request.searchParams.has("cursor") && !repeatAvailabilityCursor ? null : "availability-next",
      });
    }
    throw new Error(`Unexpected request ${url}`);
  });
  const calendar = store().commerce.bookingCalendar({
    party: { type: "company_location", company_location_id: ids.companyLocation, purchase_order: { type: "none" } },
    price_list_id: ids.otherPriceList,
  });
  await calendar.select({ booking_service_id: serviceId, location_id: locationId });
  assert.equal(choiceCalls.length, 1);
  assert.equal(availabilityCalls.length, 2, "a month read follows every availability page");
  assert.equal(availabilityCalls[1].searchParams.get("cursor"), "availability-next");
  assert.equal(availabilityCalls[1].searchParams.get("from"), availabilityCalls[0].searchParams.get("from"));
  assert.deepEqual(calendar.state.get().availability.booking_resources.map((row) => row.booking_resource_id), [resourceId, laterResourceId]);
  assert.deepEqual(calendar.state.get().booking_resources.map((row) => row.id), [resourceId, laterResourceId]);
  assert.equal(resourceCalls.length, 0, "the availability rows carry each resource, so no resource is read");
  assert.equal(calendar.state.get().availability.cursor, null);
  assert.equal(calendar.state.get().booking_choices_cursor, null);
  assert.deepEqual(calendar.state.get().booking_choices.map((row) => row.id), [offeringId, laterOfferingId]);
  const state = await calendar.loadMoreChoices();
  assert.equal(choiceCalls.length, 1, "loadMoreChoices makes no further request");
  assert.equal(state.loading_choices, false);
  repeatAvailabilityCursor = true;
  await assert.rejects(calendar.nextMonth(), (error) => error.name === "ArkyError" && error.code === "answer_mismatch" && /didn't advance/.test(error.message));
  assert.equal(availabilityCalls.length, 4);
  assert.equal(calendar.state.get().availability, null);
  assert.equal(calendar.state.get().loading, false);
  assert.equal(resourceCalls.length, 0);
  assert.equal("loadMoreAvailability" in calendar, false);
  await assert.rejects(calendar.selectResource({ booking_resource_id: ids.variant }), TypeError);
});

test("late availability cannot replace a newer booking service selection in the calendar", async (context) => {
  let announcePending;
  let releaseOld;
  const pending = new Promise((resolve) => { announcePending = resolve; });
  const newServiceId = "b0d2f4a6-8c9e-4a3f-8b7d-9f1a3c5e7d8b";
  const resourceReads = [];
  context.mock.method(globalThis, "fetch", async (url) => {
    const request = new URL(String(url));
    if (request.pathname.endsWith("/booking-services/availability")) {
      const requestedService = request.searchParams.get("booking_service_id");
      const response = {
        from: Number(request.searchParams.get("from")),
        to: Number(request.searchParams.get("to")),
        cursor: null,
        booking_resources: [{ booking_offering_id: offeringId, location_id: locationId, booking_resource_id: requestedService, resource_key: requestedService, timezone: "Europe/Sarajevo", days: [] }],
      };
      if (requestedService === serviceId) {
        announcePending();
        return new Promise((resolve) => { releaseOld = () => resolve(jsonResponse(response)); });
      }
      return jsonResponse(response);
    }
    if (request.pathname.endsWith("/booking-offerings")) return jsonResponse({ items: [], cursor: null });
    if (request.pathname.includes("/booking-resources/")) {
      resourceReads.push(request.pathname.split("/").at(-1));
      return jsonResponse(storefrontResource({ id: request.pathname.split("/").at(-1) }));
    }
    if (request.pathname.includes("/booking-services/")) return jsonResponse(storefrontService({ id: request.pathname.split("/").at(-1) }));
    throw new Error(`Unexpected request ${url}`);
  });
  const facade = store();
  const calendar = facade.commerce.bookingCalendar({ party: { type: "identity" } });
  try {
    const first = calendar.select({ booking_service_id: serviceId, location_id: locationId });
    await pending;
    await calendar.select({ booking_service_id: newServiceId, location_id: locationId });
    releaseOld();
    await first;
    const state = calendar.state.get();
    assert.equal(state.booking_service.id, newServiceId);
    assert.equal(state.availability.booking_resources[0].booking_resource_id, newServiceId);
    assert.deepEqual(state.booking_resources, [{ id: newServiceId, key: newServiceId, timezone: "Europe/Sarajevo" }]);
    assert.deepEqual(resourceReads, []);
    assert.equal(state.loading, false);
    assert.equal("state" in facade.commerce, false);
  } finally {
    releaseOld?.();
  }
});

test("a booking offering sends its rules, branches, hours and holds, and an update sends only what it names", async (context) => {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ url: new URL(url), method: init.method || "GET", body: init.body ? JSON.parse(String(init.body)) : null });
    return jsonResponse(bookingOffering());
  });
  const admin = createArky({ apiUrl: apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const offering = offeringInput;
  const created = await admin.commerce.bookingOffering.create({ space_id: spaceId, ...offering });
  assert.deepEqual(created.locations, { type: "ids", location_ids: [locationId] });
  assert.deepEqual(created.rules.map((rule) => [rule.id, rule.booking_offering_id, rule.position]), [[roomRuleId, offeringId, 0], [childRuleId, offeringId, 1]]);
  const elsewhere = { type: "elsewhere", location_id: locationId };
  const onlyHours = { type: "only", hours: { weekly_availability: { friday: [{ from: 32_400_000, to: 43_200_000 }] }, date_overrides: {} } };
  const rules = [
    {
      id: roomRuleId,
      required: true,
      type: {
        type: "resource",
        candidates: {
          type: "by_record",
          collection_id: ids.form,
          resource_field_id: ids.picked,
          classification_field_id: ids.member,
          record_id: ids.submission,
          hierarchy: { type: "none" },
        },
        demand: { type: "fixed", units: 1 },
        times: [{ type: "until_visit_end", from: 0, offset: 900_000 }],
      },
    },
    { id: childRuleId, required: false, type: { type: "addon", booking_offering_ids: [supplementOfferingId], timing: { type: "offset", anchor: "main_end", offset: 0 } } },
  ];
  await admin.commerce.bookingOffering.update({ space_id: spaceId, id: offeringId, expected_updated_at: 2, key: "at-home", locations: elsewhere, hours: onlyHours });
  await admin.commerce.bookingOffering.update({ space_id: spaceId, id: offeringId, expected_updated_at: 3, rules });
  await admin.commerce.bookingOffering.update({ space_id: spaceId, id: offeringId, expected_updated_at: 4, status: { type: "archived" } });
  await admin.commerce.bookingOffering.getByKey({ space_id: spaceId, key: "consultation-room-one" });
  assert.deepEqual(calls.map((call) => [call.url.pathname, call.method, call.body]), [
    [`/v1/spaces/${spaceId}/booking-offerings`, "POST", offering],
    [`/v1/spaces/${spaceId}/booking-offerings/${offeringId}`, "PUT", { key: "at-home", locations: elsewhere, hours: onlyHours, expected_updated_at: 2 }],
    [`/v1/spaces/${spaceId}/booking-offerings/${offeringId}`, "PUT", { rules, expected_updated_at: 3 }],
    [`/v1/spaces/${spaceId}/booking-offerings/${offeringId}`, "PUT", { status: { type: "archived" }, expected_updated_at: 4 }],
    [`/v1/spaces/${spaceId}/booking-offerings/by-key/consultation-room-one`, "GET", null],
  ]);
  assert.equal("rules" in calls[3].body, false, "an update that names no rules keeps them");
});

test("staff change a booking line through one update route and take a supplement off with a credit", async (context) => {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ url: new URL(url), method: init.method || "GET", body: init.body ? JSON.parse(String(init.body)) : null });
    return jsonResponse(order());
  });
  const admin = createArky({ apiUrl: apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const target = { space_id: spaceId, order_id: ids.order, order_booking_item_id: lineId };
  const updates = [
    { type: "start", starts_at: 1_800_000_000_000 },
    { type: "length", ends_at: 1_800_005_400_000 },
    { type: "branch", location_id: locationId },
    { type: "offering", booking_offering_id: supplementOfferingId },
    { type: "resource", rule_id: roomRuleId, booking_resource_id: resourceId },
    { type: "addon", order_line_id: bookingId, starts_at: 1_800_003_600_000, resources: [{ rule_id: childRoomRuleId, booking_resource_id: resourceId }] },
    { type: "add_addon", rule_id: childRuleId, booking_offering_id: supplementOfferingId, resources: [] },
  ];
  for (const [index, update] of updates.entries()) {
    await admin.commerce.order.updateBookingItem({ ...target, expected_updated_at: index + 1, update, notify_party: index === 0 });
  }
  await assert.rejects(async () => admin.commerce.order.updateBookingItem({ ...target, expected_updated_at: 9, update: updates[0] }), TypeError);
  await admin.commerce.order.takeOffBookingAddon({ ...target, line_id: bookingId, order_credit_id: creditId, expected_updated_at: 6, cashier_name: "Ana Kovač", cashier_tax_id: "01234567890" });
  await assert.rejects(async () => admin.commerce.order.takeOffBookingAddon({ ...target, line_id: bookingId, order_credit_id: "take-off", expected_updated_at: 6 }), TypeError);
  assert.deepEqual(calls.map((call) => [call.method, call.url.pathname, call.body]), [
    ...updates.map((update, index) => [
      "PUT",
      `/v1/spaces/${spaceId}/orders/${ids.order}/booking-lines/${lineId}`,
      { expected_updated_at: index + 1, update, notify_party: index === 0 },
    ]),
    ["POST", `/v1/spaces/${spaceId}/orders/${ids.order}/booking-lines/${lineId}/addons/${bookingId}/take-off`, { order_credit_id: creditId, expected_updated_at: 6, cashier_name: "Ana Kovač", cashier_tax_id: "01234567890" }],
  ]);
});

test("a client resource read keeps its offering visibility context and answers the public opening hours only", async (context) => {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ url: new URL(url), headers: new Headers(init.headers) });
    return jsonResponse(storefrontResource());
  });
  const client = storefront();
  const resource = await client.commerce.catalog.getBookingResource({ space_id: spaceId, sales_channel_id: ids.channel, id: resourceId, booking_offering_id: offeringId, price_list_id: ids.priceList });
  assert.equal(resource.id, resourceId);
  assert.equal(resource.type, "general");
  assert.deepEqual(resource.schedule, openHours);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url.pathname, `${clientBase}/catalog-items/booking-resources/${resourceId}`);
  assert.equal(calls[0].headers.get("x-arky-locale"), null);
  assert.deepEqual(Object.fromEntries(calls[0].url.searchParams), { sales_channel_id: ids.channel, price_list_id: ids.priceList, booking_offering_id: offeringId });
});

test("staff read booking offerings by ids, pages by service or resource, and find services and resources by their linked records", async (context) => {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({
      url: new URL(url),
      method: init.method ?? "GET",
      body: typeof init.body === "string" ? JSON.parse(init.body) : null,
    });
    return jsonResponse({ items: [], cursor: null });
  });
  const root = createArky({ apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const admin = root.commerce;
  assert.equal("findAll" in admin.bookingService, false);
  assert.equal("findAll" in admin.bookingResource, false);
  assert.equal("findAll" in admin.bookingOffering, false);
  const records = [{ type: "reference", collection_id: ids.form, link_field_id: ids.picked, field_id: ids.member, ids: [ids.submission] }];
  await admin.catalog.findBookingOfferingsByIds({ space_id: spaceId, sales_channel_id: ids.channel, ids: [offeringId, supplementOfferingId] });
  await admin.bookingOffering.findByService({ space_id: spaceId, booking_service_id: serviceId, limit: 100 });
  await admin.bookingOffering.findByResource({ space_id: spaceId, booking_resource_id: resourceId, cursor: "offerings:2" });
  await admin.bookingService.find({ space_id: spaceId, index: "booking_services", limit: 50 });
  await admin.bookingService.find({ space_id: spaceId, index: "booking_services", records });
  await admin.bookingResource.find({ space_id: spaceId, index: "booking_resources" });
  await admin.bookingResource.find({ space_id: spaceId, index: "booking_resources", records: [{ type: "linked_to", record_ids: [ids.submission], include_descendants: true }], limit: 10, cursor: "resources:1" });
  await admin.bookingOffering.find({ space_id: spaceId, index: "booking_offerings", limit: 100, cursor: "offerings:3" });
  assert.deepEqual(calls.map(({ method, url, body }) => [method, url.pathname, Object.fromEntries(url.searchParams), body]), [
    ["GET", `/v1/spaces/${spaceId}/catalog-items/booking-offerings`, { ids: JSON.stringify([offeringId, supplementOfferingId]), sales_channel_id: ids.channel }, null],
    ["GET", `/v1/spaces/${spaceId}/booking-offerings/by-service/${serviceId}`, { limit: "100" }, null],
    ["GET", `/v1/spaces/${spaceId}/booking-offerings/by-resource/${resourceId}`, { cursor: "offerings:2" }, null],
    ["POST", `/v1/spaces/${spaceId}/booking-services/query`, {}, { index: "booking_services", limit: 50 }],
    ["POST", `/v1/spaces/${spaceId}/booking-services/query`, {}, { index: "booking_services", records }],
    ["POST", `/v1/spaces/${spaceId}/booking-resources/query`, {}, { index: "booking_resources" }],
    ["POST", `/v1/spaces/${spaceId}/booking-resources/query`, {}, { index: "booking_resources", records: [{ type: "linked_to", record_ids: [ids.submission], include_descendants: true }], limit: 10, cursor: "resources:1" }],
    ["POST", `/v1/spaces/${spaceId}/booking-offerings/query`, {}, { index: "booking_offerings", limit: 100, cursor: "offerings:3" }],
  ]);
  await assert.rejects(async () => admin.bookingOffering.findByService({ space_id: spaceId, booking_service_id: "service" }), TypeError);
  assert.equal(calls.length, 8);
});

test("a client reads several booking offerings, or several resources beside one offering, in one request, and browses an offering's resources without ids", async (context) => {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ url: new URL(url), method: init.method ?? "GET" });
    return jsonResponse({ items: [], cursor: null });
  });
  const shop = createArky({ ...fixedIdFactories, apiUrl });
  assert.deepEqual(await shop.commerce.catalog.findBookingOfferingsByIds({ space_id: spaceId, sales_channel_id: ids.channel, ids: [offeringId], price_list_id: ids.priceList, include_price: true }), { items: [], cursor: null });
  await shop.commerce.catalog.findBookingResourcesByIds({ space_id: spaceId, sales_channel_id: ids.channel, ids: [resourceId], booking_offering_id: offeringId, price_list_id: ids.priceList, company_id: ids.company });
  assert.deepEqual(calls.map(({ method, url }) => [method, url.pathname, Object.fromEntries(url.searchParams)]), [
    ["GET", `${clientBase}/catalog-items/booking-offerings`, { ids: JSON.stringify([offeringId]), sales_channel_id: ids.channel, price_list_id: ids.priceList, include_price: "true" }],
    ["GET", `${clientBase}/catalog-items/booking-resources/by-ids`, { ids: JSON.stringify([resourceId]), booking_offering_id: offeringId, sales_channel_id: ids.channel, price_list_id: ids.priceList, company_id: ids.company }],
  ]);
  assert.equal("query" in shop.commerce.bookingOffering, false);
  assert.equal("query" in shop.commerce.bookingResource, false);
});
