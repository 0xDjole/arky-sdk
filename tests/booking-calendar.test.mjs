import assert from "node:assert/strict";
import test from "node:test";

import { initialize } from "../dist/index.js";
import {
  apiUrl,
  cartRecord,
  factoryId,
  ids,
  idFactories,
  idSequence,
  storefrontIdentity,
  recordFetch,
  signedInStorage,
  visitorStorage,
} from "./helpers/arky-fixtures.mjs";

const serviceId = "a3c5e7f9-1b2d-4f68-8a0c-2e4f6a8c0b1d";
const resourceId = "b4d6f8a0-2c3e-4a79-9b1d-3f5a7b9d1c2e";
const offeringId = "c5e7a9b1-3d4f-4b8a-8c2e-4a6b8c0e2d3f";
const laterResourceId = "d6f8b0c2-4e5a-4c9b-9d3f-5b7c9d1f3e4a";
const laterOfferingId = "e7a9c1d3-5f6b-4dac-8e4a-6c8d0e2a4f5b";
const otherOfferingId = "f8b0d2e4-6a7c-4ebd-9f5b-7d9e1f3b5a6c";
const locationId = "0c2e4a6b-8d1f-4c3e-9a5b-7d9f1b3c5e8b";
const roomRuleId = "1d3f5b7a-8e40-4c62-9f1b-3a5c7e9d2b84";
const massageRuleId = "9f1b3d5e-6c28-4a70-b2d4-8e0a5c7f1b69";
const massageRoomRuleId = "5e8a1c3f-7b24-4d96-8a0e-2c4f6b8d1e37";
const massageOfferingId = "2b4d6f8a-0c1e-4b3d-9f5a-7c9e1b3d5f7a";
const massageServiceId = "f9b1d3e5-7a2c-4b6d-8e0f-1a3c5e7b9d2f";
const user = { type: "identity" };
const hour = 60 * 60 * 1_000;
const dayMilliseconds = 24 * hour;

const now = new Date();
const year = now.getFullYear();
const month = now.getMonth();
const day = (value) => `${year}-${String(month + 1).padStart(2, "0")}-${String(value).padStart(2, "0")}`;

function zoned(instant, timeZone) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date(instant))
      .map((part) => [part.type, part.value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

function localInstant(timeZone, dayOfMonth, hour, minute = 0) {
  const time = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  for (let offset = -14; offset <= 14; offset++) {
    const instant = Date.UTC(year, month, dayOfMonth, hour, minute) - offset * 60 * 60 * 1_000;
    const shown = zoned(instant, timeZone);
    if (shown.date === day(dayOfMonth) && shown.time === time) return instant;
  }
  throw new Error(`${time} on ${day(dayOfMonth)} doesn't exist in ${timeZone}`);
}

function slotTimes(from, to, timeZone) {
  return [from, to].map((value) => new Date(value).toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit", timeZone })).join(" - ");
}

function bookingService() {
  return {
    id: serviceId,
    space_id: ids.space,
    key: "apartment",
    status: { type: "active" },
    length: 79_200_000,
    tax_category_id: ids.paymentOption,
    document_item: { type: "none" },
    created_at: 1,
    updated_at: 1,
  };
}

function offeringChoice(bookingOfferingId = offeringId, priceId = ids.price, bookingServiceId = serviceId) {
  return {
    id: bookingOfferingId,
    space_id: ids.space,
    key: `offering-${bookingOfferingId.slice(0, 8)}`,
    booking_service_id: bookingServiceId,
    type: { type: "regular", slot_interval: 86_400_000 },
    booking_window: { type: "no_advance_limit", closes_before_start: 0 },
    locations: { type: "all" },
    hours: { type: "all" },
    rules: [
      { id: roomRuleId, required: true, type: { type: "resource", candidates: { type: "ids", booking_resource_ids: [resourceId] }, demand: { type: "party" }, times: [] } },
      { id: massageRuleId, required: false, type: { type: "addon", booking_offering_ids: [massageOfferingId], timing: { type: "offset", anchor: "main_end", offset: 0 } } },
    ],
    status: { type: "active" },
    created_at: 1,
    updated_at: 1,
    price: {
      level: { type: "buy", mode: { type: "instant" } },
      price_list_id: ids.priceList,
      price_id: priceId,
      tax_mode: "inclusive",
      unit_price: { amount: 5000, currency: "eur" },
      compare_at: null,
      priced_at: 1,
    },
    price_unit: "per_guest",
  };
}

function availabilityEntry({ bookingOfferingId = offeringId, bookingResourceId = resourceId, timezone = "UTC", days }) {
  return {
    booking_offering_id: bookingOfferingId,
    location_id: locationId,
    booking_resource_id: bookingResourceId,
    resource_key: `resource-${bookingResourceId.slice(0, 8)}`,
    timezone,
    days,
  };
}

function openSlot(from, to, { interval = { from, to }, addons = [], bookingResourceId = resourceId } = {}) {
  return {
    from,
    to,
    spots: 1,
    interval,
    resources: [{ rule_id: roomRuleId, booking_resource_id: bookingResourceId, resource_key: `resource-${bookingResourceId.slice(0, 8)}`, units: 1, intervals: [interval] }],
    addons,
    picks: [
      { type: "resource", rule_id: roomRuleId, booking_resource_id: bookingResourceId },
      ...addons.map((extra) => ({
        type: "offering",
        rule_id: extra.rule_id,
        booking_offering_id: extra.booking_offering_id,
        resources: extra.resources.map(({ rule_id, booking_resource_id }) => ({ rule_id, booking_resource_id })),
      })),
    ],
  };
}

function massageAfter(from) {
  const interval = { from, to: from + hour };
  return {
    rule_id: massageRuleId,
    booking_offering_id: massageOfferingId,
    booking_service_id: massageServiceId,
    service_key: "massage",
    interval,
    resources: [{ rule_id: massageRoomRuleId, booking_resource_id: laterResourceId, resource_key: "masseur", units: 1, intervals: [interval] }],
    amount: 3000,
  };
}

function visitEntry() {
  const from = Date.UTC(year, month, 10, 9);
  const main = { from, to: from + hour };
  return availabilityEntry({ days: [{ date: day(10), slots: [openSlot(from, main.to + hour, { interval: main, addons: [massageAfter(main.to)] })] }] });
}

function stayEntry() {
  return availabilityEntry({
    days: [{ date: day(10), slots: [openSlot(Date.UTC(year, month, 10, 14), Date.UTC(year, month, 11, 12))] }],
  });
}

function withinRange(entry, from, to) {
  return {
    ...entry,
    days: entry.days
      .map((serverDay) => ({ ...serverDay, slots: serverDay.slots.filter((slot) => slot.from >= from && slot.from < to) }))
      .filter((serverDay) => serverDay.slots.length > 0),
  };
}

function bookingLine(bookingOfferingId, to) {
  return {
    id: factoryId(90),
    price_id: ids.price,
    record_ids: [],
    type: {
      type: "booking",
      booking_offering_id: bookingOfferingId,
      location_id: locationId,
      requested_interval: { from: to - hour, to },
      guests: 1,
      picks: [],
      session: { type: "none" },
    },
  };
}

function calendarServer(context, { pages = [[stayEntry()]], choices = [offeringChoice()], lines = [] } = {}) {
  let cart = null;
  return recordFetch(context, (call) => {
    if (call.path === `/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/catalog-items/booking-services/${serviceId}`) return bookingService();
    if (call.path === "/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/catalog-items/booking-offerings") {
      const wanted = new Set(JSON.parse(call.query.ids));
      return { items: choices.filter((choice) => wanted.has(choice.id)), cursor: null };
    }
    if (call.path === "/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/catalog-items/booking-services/availability") {
      const from = Number(call.query.from);
      const to = Number(call.query.to);
      const index = call.query.cursor ? Number(call.query.cursor.split("-").at(-1)) : 0;
      return {
        from,
        to,
        cursor: index + 1 < pages.length ? `page-${index + 1}` : null,
        booking_resources: pages[index].map((entry) => withinRange(entry, from, to)),
      };
    }
    if (call.path === "/v1/auth/logout") return true;
    if (call.path === "/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts") {
      cart = cartRecord({ id: call.body.id, lines: lines });
      return { type: "created", cart, recovery_token: "token" };
    }
    if (call.path.endsWith("/lines")) {
      cart = { ...cart, updated_at: cart.updated_at + 1, lines: [...cart.lines, call.body.line] };
      return cart;
    }
    throw new Error(`Unexpected request ${call.method} ${call.path}`);
  });
}

function calendarStore(createId = idSequence(factoryId(1), factoryId(2))) {
  return initialize(storefrontIdentity, { ...idFactories, createId, apiUrl, locale: "en", market: "bih", sessionStorage: visitorStorage() });
}

function availabilityReads(calls) {
  return calls.filter((call) => call.path === "/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/catalog-items/booking-services/availability");
}

function monthRange(monthIndex) {
  return { from: Date.UTC(year, monthIndex, 1) - dayMilliseconds, to: Date.UTC(year, monthIndex + 1, 1) + dayMilliseconds };
}

async function pickStay(calendar) {
  await calendar.select({ booking_service_id: serviceId, location_id: locationId });
  calendar.setTimezone({ timezone: "UTC" });
  calendar.selectDate({ date: day(10) });
  const [slot] = calendar.state.get().slots;
  calendar.selectSlot({ slot });
  return slot;
}

test("an overnight stay is a slot across midnight, shown as a date range", async (context) => {
  calendarServer(context);
  const calendar = calendarStore().commerce.bookingCalendar({ party: user });
  const slot = await pickStay(calendar);
  assert.equal(slot.is_multi_day, true);
  assert.equal(slot.booking_offering_id, offeringId);
  assert.equal(slot.timezone, "UTC");
  const format = (ts) => new Date(ts).toLocaleDateString("en", { month: "short", day: "numeric", timeZone: "UTC" });
  assert.equal(slot.time_text, `${format(slot.from)} - ${format(slot.to)}`);
  const state = calendar.state.get();
  assert.deepEqual(state.days.filter((cell) => cell.is_in_range).map((cell) => cell.iso), [day(10), day(11)]);
  assert.deepEqual(state.days.filter((cell) => cell.is_selected).map((cell) => cell.iso), [day(10)]);
  assert.equal(state.selected_slot.id, slot.id);
  assert.equal(calendar.month_label.get(), now.toLocaleString("en", { month: "long", year: "numeric" }));
});

test("addToCart creates the cart of the calendar's buyer and price list and takes the line id from the factory", async (context) => {
  const calls = calendarServer(context);
  const store = calendarStore();
  const scope = { party: user, price_list_id: ids.otherPriceList };
  const calendar = store.commerce.bookingCalendar(scope);
  const slot = await pickStay(calendar);
  const cart = await calendar.addToCart({ slot });
  assert.equal(cart.id, factoryId(1));
  assert.equal(store.commerce.cart(scope).cart.get().id, factoryId(1));
  assert.equal(store.commerce.cart(scope).booking_lines.get().length, 1);
  assert.equal(store.commerce.checkoutFlow(scope).cart.booking_lines.get().length, 1);
  const create = calls.find((call) => call.path === "/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts");
  assert.deepEqual(create.query, { sales_channel_id: ids.channel, market_id: ids.market, language: "en" });
  assert.deepEqual(create.body, { id: factoryId(1), party: user, market_id: ids.market, place_of_sale: { type: "none" } });
  const add = calls.find((call) => call.path.endsWith("/lines"));
  assert.deepEqual(add.body.line, {
    id: factoryId(2),
    price_id: ids.price,
    record_ids: [],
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
  });
  assert.equal(calendar.state.get().selected_slot, null);
  assert.deepEqual(calendar.state.get().slots, []);
});

test("a slot of another booking service is refused before anything is sent", async (context) => {
  const calls = calendarServer(context);
  const calendar = calendarStore().commerce.bookingCalendar({ party: user });
  const slot = await pickStay(calendar);
  const other = { ...slot, booking_service_id: ids.product };
  assert.throws(() => calendar.selectSlot({ slot: other }), TypeError);
  await assert.rejects(calendar.addToCart({ slot: other }), TypeError);
  assert.equal(calls.some((call) => call.path === "/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/carts"), false);
  calendar.selectFirstAvailableDate();
  assert.equal(calendar.state.get().selected_date, day(10));
});

test("a month read covers a day on each side and shows a slot of the 1st before UTC midnight", async (context) => {
  const from = localInstant("Europe/Sarajevo", 1, 0, 30);
  const calls = calendarServer(context, {
    pages: [[availabilityEntry({ timezone: "Europe/Sarajevo", days: [{ date: day(1), slots: [openSlot(from, from + hour)] }] })]],
  });
  const calendar = calendarStore().commerce.bookingCalendar({ party: user });
  await calendar.select({ booking_service_id: serviceId, location_id: locationId });
  const [read] = availabilityReads(calls);
  assert.ok(from < Date.UTC(year, month, 1));
  assert.equal(Number(read.query.from), monthRange(month).from);
  assert.equal(Number(read.query.to), monthRange(month).to);
  assert.equal(calendar.state.get().days.find((cell) => cell.iso === day(1)).available, true);
  calendar.selectDate({ date: day(1) });
  const [slot] = calendar.state.get().slots;
  assert.equal(slot.from, from);
  assert.equal(slot.timezone, "Europe/Sarajevo");
  assert.equal(slot.time_text, slotTimes(slot.from, slot.to, "Europe/Sarajevo"));
});

test("every offering is read, up to 20 a page, following the cursor while a page ends before the slot budget", async (context) => {
  const first = Date.UTC(year, month, 12, 9);
  const later = Date.UTC(year, month, 14, 9);
  const calls = calendarServer(context, {
    choices: [offeringChoice(), offeringChoice(laterOfferingId, ids.otherPrice)],
    pages: [
      [availabilityEntry({ days: [{ date: day(12), slots: [openSlot(first, first + hour)] }] })],
      [availabilityEntry({
        bookingOfferingId: laterOfferingId,
        bookingResourceId: laterResourceId,
        days: [{ date: day(14), slots: [openSlot(later, later + hour, { bookingResourceId: laterResourceId })] }],
      })],
    ],
  });
  const calendar = calendarStore().commerce.bookingCalendar({ party: user });
  const state = await calendar.select({ booking_service_id: serviceId, location_id: locationId });
  const reads = availabilityReads(calls);
  assert.deepEqual(reads.map((read) => read.query.limit), ["20", "20"]);
  assert.deepEqual(reads.map((read) => read.query.cursor), [undefined, "page-1"]);
  assert.equal(reads[1].query.from, reads[0].query.from);
  assert.equal(state.availability.cursor, null);
  assert.deepEqual(state.booking_resources.map((resource) => resource.id), [resourceId, laterResourceId]);
  assert.deepEqual(state.booking_resources[1], {
    id: laterResourceId,
    key: `resource-${laterResourceId.slice(0, 8)}`,
    timezone: "UTC",
  });
  assert.equal(calls.some((call) => call.path.startsWith("/v1/spaces/5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19/booking-resources")), false, "the rows carry each resource's key, so no resource is read");
  assert.deepEqual(state.days.filter((cell) => cell.available).map((cell) => cell.iso), [day(12), day(14)]);
  calendar.selectDate({ date: day(14) });
  assert.deepEqual(calendar.state.get().slots.map((slot) => slot.booking_offering_id), [laterOfferingId]);
  assert.equal("loadMoreAvailability" in calendar, false);
});

test("slots show in their resource's timezone, and a chosen zone files them by its own date", async (context) => {
  const from = localInstant("Europe/Sarajevo", 10, 2);
  const to = from + hour;
  calendarServer(context, {
    pages: [[availabilityEntry({ timezone: "Europe/Sarajevo", days: [{ date: day(10), slots: [openSlot(from, to)] }] })]],
  });
  const calendar = calendarStore().commerce.bookingCalendar({ party: user });
  const state = await calendar.select({ booking_service_id: serviceId, location_id: locationId });
  assert.equal(state.timezone, null);
  calendar.selectDate({ date: day(10) });
  const [venue] = calendar.state.get().slots;
  assert.equal(venue.timezone, "Europe/Sarajevo");
  assert.equal(venue.time_text, slotTimes(from, to, "Europe/Sarajevo"));
  assert.equal(zoned(from, "Europe/Sarajevo").time, "02:00");
  calendar.setTimezone({ timezone: "America/New_York" });
  assert.equal(zoned(from, "America/New_York").date, day(9));
  assert.deepEqual(calendar.state.get().days.filter((cell) => cell.available).map((cell) => cell.iso), [day(9)]);
  assert.deepEqual(calendar.state.get().slots, []);
  calendar.selectDate({ date: day(9) });
  const [visitor] = calendar.state.get().slots;
  assert.equal(visitor.from, from);
  assert.equal(visitor.timezone, "America/New_York");
  assert.equal(visitor.time_text, slotTimes(from, to, "America/New_York"));
  calendar.setTimezone({ timezone: null });
  assert.deepEqual(calendar.state.get().days.filter((cell) => cell.available).map((cell) => cell.iso), [day(10)]);
});

test("month changes read the shown month while the cart holds a booking of another service", async (context) => {
  const calls = calendarServer(context, {
    choices: [offeringChoice(), offeringChoice(otherOfferingId, ids.otherPrice, ids.product)],
    lines: [bookingLine(otherOfferingId, Date.UTC(year, month + 2, 3, 10))],
  });
  const store = calendarStore(idSequence(factoryId(1)));
  const scope = { party: user };
  await store.commerce.cart(scope).create();
  assert.equal(store.commerce.cart(scope).booking_lines.get().length, 1);
  const calendar = store.commerce.bookingCalendar(scope);
  await calendar.select({ booking_service_id: serviceId, location_id: locationId });
  await calendar.nextMonth();
  const reads = availabilityReads(calls).map((read) => ({ from: Number(read.query.from), to: Number(read.query.to) }));
  assert.deepEqual(reads, [monthRange(month), monthRange(month + 1)]);
});

test("a booking of the same service in the cart opens the calendar on the month it ends in", async (context) => {
  const end = Date.UTC(year, month + 3, 5, 10);
  const calls = calendarServer(context, {
    lines: [bookingLine(otherOfferingId, Date.UTC(year, month + 5, 3, 10)), bookingLine(offeringId, end)],
  });
  const store = calendarStore(idSequence(factoryId(1)));
  const scope = { party: user };
  await store.commerce.cart(scope).create();
  const calendar = store.commerce.bookingCalendar(scope);
  const state = await calendar.select({ booking_service_id: serviceId, location_id: locationId });
  const shown = new Date(end);
  assert.equal(state.month.getTime(), new Date(shown.getFullYear(), shown.getMonth(), 1).getTime());
  const [read] = availabilityReads(calls);
  assert.equal(Number(read.query.from), Date.UTC(shown.getFullYear(), shown.getMonth(), 1) - dayMilliseconds);
  assert.equal(Number(read.query.to), Date.UTC(shown.getFullYear(), shown.getMonth() + 1, 1) + dayMilliseconds);
});

test("a chosen resource books that resource, and the read names the branch", async (context) => {
  const calls = calendarServer(context);
  const store = calendarStore();
  const scope = { party: user };
  const calendar = store.commerce.bookingCalendar(scope);
  await calendar.select({ booking_service_id: serviceId, location_id: locationId });
  await calendar.selectResource({ booking_resource_id: resourceId });
  calendar.setTimezone({ timezone: "UTC" });
  calendar.selectDate({ date: day(10) });
  const [slot] = calendar.state.get().slots;
  assert.equal(slot.location_id, locationId);
  await calendar.addToCart({ slot });
  const add = calls.find((call) => call.path.endsWith("/lines"));
  assert.deepEqual(add.body.line.type.picks, [{ type: "resource", rule_id: roomRuleId, booking_resource_id: resourceId }]);
  for (const read of availabilityReads(calls)) assert.equal(read.query.location_id, locationId);
  await assert.rejects(calendar.select({ booking_service_id: serviceId, location_id: "branch" }), TypeError);
  assert.equal(calendar.state.get().location_id, locationId);
});

test("the guests, the offering and the picks of a visit go with every read and into the cart line", async (context) => {
  const calls = calendarServer(context, { pages: [[visitEntry()]] });
  const calendar = calendarStore().commerce.bookingCalendar({ party: user });
  const selection = {
    guests: 2,
    booking_offering_id: offeringId,
    picks: [{ type: "offering", rule_id: massageRuleId, booking_offering_id: massageOfferingId, resources: [{ rule_id: massageRoomRuleId, booking_resource_id: laterResourceId }] }],
  };
  const state = await calendar.select({ booking_service_id: serviceId, location_id: locationId, selection });
  assert.deepEqual(state.selection, selection);
  await calendar.nextMonth();
  await calendar.prevMonth();
  assert.deepEqual(availabilityReads(calls).map((read) => JSON.parse(read.query.selection)), [selection, selection, selection]);
  calendar.setTimezone({ timezone: "UTC" });
  calendar.selectDate({ date: day(10) });
  const [slot] = calendar.state.get().slots;
  const from = Date.UTC(year, month, 10, 9);
  assert.deepEqual({ from: slot.from, to: slot.to }, { from, to: from + 2 * hour }, "a slot covers the whole visit");
  assert.deepEqual(slot.interval, { from, to: from + hour }, "the main service has its own time");
  assert.deepEqual(slot.addons, [massageAfter(from + hour)]);
  await calendar.addToCart({ slot, record_ids: [ids.submission], pass_session: { type: "from_grant", grant_id: ids.accessGrant, grant_item_id: ids.access } });
  const add = calls.find((call) => call.path.endsWith("/lines"));
  assert.deepEqual(add.body.line, {
    id: factoryId(2),
    price_id: ids.price,
    record_ids: [ids.submission],
    type: {
      type: "booking",
      booking_offering_id: offeringId,
      location_id: locationId,
      requested_interval: { from, to: from + 2 * hour },
      guests: 2,
      picks: selection.picks,
      pass_session: { type: "from_grant", grant_id: ids.accessGrant, grant_item_id: ids.access },
      allow_overbook: false,
    },
  });
});

test("an extra service nobody chose a resource for is booked with open resources, and a new selection reads the month again", async (context) => {
  const calls = calendarServer(context, { pages: [[visitEntry()]] });
  const calendar = calendarStore().commerce.bookingCalendar({ party: user });
  await calendar.select({ booking_service_id: serviceId, location_id: locationId });
  calendar.setTimezone({ timezone: "UTC" });
  calendar.selectDate({ date: day(10) });
  const [slot] = calendar.state.get().slots;
  assert.equal(slot.picks.length, 2);
  await calendar.addToCart({ slot });
  const add = calls.find((call) => call.path.endsWith("/lines"));
  assert.deepEqual(add.body.line.type.picks, [{ type: "offering", rule_id: massageRuleId, booking_offering_id: massageOfferingId, resources: [] }]);

  calendar.selectDate({ date: day(10) });
  const state = await calendar.setSelection({ guests: 3 });
  assert.deepEqual(state.selection, { guests: 3, booking_offering_id: null, picks: [] });
  assert.equal(state.selected_date, null);
  assert.deepEqual(state.slots, []);
  assert.deepEqual(availabilityReads(calls).map((read) => JSON.parse(read.query.selection)), [
    { guests: 1, booking_offering_id: null, picks: [] },
    { guests: 3, booking_offering_id: null, picks: [] },
  ]);
  const room = { type: "resource", rule_id: roomRuleId, booking_resource_id: resourceId };
  await assert.rejects(calendar.setSelection({ guests: 0 }), /at least 1 guest/);
  await assert.rejects(calendar.setSelection({ picks: [room] }), /name its booking_offering_id too/);
  await assert.rejects(calendar.setSelection({ booking_offering_id: offeringId, picks: [room, { ...room, booking_resource_id: laterResourceId }] }), /takes one pick/);
  await assert.rejects(calendar.select({ booking_service_id: serviceId, location_id: locationId, selection: { guests: 1.5 } }), /at least 1 guest/);
  assert.equal(availabilityReads(calls).length, 2);
  assert.equal(calendar.state.get().selection.guests, 3);
});

test("signing out resets the calendar, and a language change writes its slot texts again", async (context) => {
  const calls = calendarServer(context);
  const store = initialize(storefrontIdentity, { ...idFactories, apiUrl, locale: "en", market: "bih", sessionStorage: signedInStorage() });
  const calendar = store.commerce.bookingCalendar({ party: user });
  await calendar.select({ booking_service_id: serviceId, location_id: locationId });
  calendar.setTimezone({ timezone: "UTC" });
  calendar.selectDate({ date: day(10) });
  const [english] = calendar.state.get().slots;
  assert.equal(english.date_text, new Date(english.from).toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }));
  store.setContext({ locale: "de" });
  const [german] = calendar.state.get().slots;
  assert.equal(german.date_text, new Date(german.from).toLocaleDateString("de", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }));
  assert.equal(calendar.state.get().booking_choices.length, 1);
  await store.auth.logout();
  await new Promise((resolve) => setTimeout(resolve, 0));
  const reset = calendar.state.get();
  assert.equal(reset.booking_service, null);
  assert.equal(reset.location_id, null);
  assert.deepEqual(reset.booking_choices, []);
  assert.deepEqual(reset.slots, []);
  assert.equal(reset.availability, null);
  assert.ok(calls.some((call) => call.path === "/v1/auth/logout"));
});
