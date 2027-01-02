import assert from "node:assert/strict";
import test from "node:test";
import { initialize } from "../dist/index.js";
import { ExclusiveLockManager, MemoryStorage } from "./helpers/durable-request-fixtures.mjs";
import {
  apiUrl,
  cartRecord,
  fixedIdFactories,
  ids,
  installGlobal,
  placedAcceptance,
  quoteRecord,
  recordFetch,
  signedInStorage,
  storefrontIdentity,
  visitorStorage,
} from "./helpers/arky-fixtures.mjs";

const clientBase = `/v1/spaces/${ids.space}`;
const offeringId = "2a4c6e80-1b3d-4f5a-9c7e-0b2d4f6a8c0e";
const serviceId = "3b5d7f91-2c4e-4a6b-8d0f-1c3e5a7b9d1f";
const locationId = "4c6e8a02-3d5f-4b7c-9e1a-2d4f6b8c0e2a";
const resourceId = "5d7f9b13-4e6a-4c8d-af2b-3e5a7c9d1f3b";

function installBrowser(context) {
  const storage = new MemoryStorage();
  installGlobal(context, "window", globalThis);
  installGlobal(context, "localStorage", storage);
  installGlobal(context, "navigator", { locks: new ExclusiveLockManager() });
  return storage;
}

test("store.commerce.cart ensure() and create() always serialize place_of_sale", async (context) => {
  installBrowser(context);
  const calls = recordFetch(context, (call) => {
    if (call.method === "POST" && call.path === `${clientBase}/carts`) {
      return { type: "created", cart: cartRecord({ id: call.body.id }), recovery_token: "token" };
    }
    if (call.method === "GET" && call.path === `${clientBase}/carts/${ids.cart}`) {
      return cartRecord({ id: ids.cart });
    }
    throw new Error(`Unexpected ${call.method} ${call.path}`);
  });
  const store = initialize(storefrontIdentity, {
    ...fixedIdFactories,
    apiUrl,
    locale: "en",
    market: "hrv",
    sessionStorage: visitorStorage(),
  });
  const cartStore = store.commerce.cart({ party: { type: "identity" } });
  await cartStore.ensure();
  cartStore.reset();
  await cartStore.create({ id: ids.otherCart });
  const creates = calls.filter((call) => call.method === "POST" && call.path === `${clientBase}/carts`);
  assert.equal(creates.length, 2);
  assert.deepEqual(creates[0].body.place_of_sale, { type: "none" });
  assert.deepEqual(creates[1].body.place_of_sale, { type: "none" });
});

test("cart addLine and bookingCalendar addToCart explicitly serialize record_ids, picks, pass_session, allow_overbook, minimum, deliveries", async (context) => {
  installBrowser(context);
  const now = new Date();
  const from = Date.UTC(now.getFullYear(), now.getMonth(), 10, 9);
  const to = from + 3_600_000;
  let current = cartRecord({ id: ids.cart });
  const calls = recordFetch(context, (call) => {
    if (call.method === "POST" && call.path === `${clientBase}/carts`) {
      current = cartRecord({ id: call.body.id });
      return { type: "created", cart: current, recovery_token: "token" };
    }
    if (call.method === "GET" && call.path === `${clientBase}/carts/${ids.cart}`) return current;
    if (call.method === "POST" && call.path.endsWith("/lines")) {
      current = { ...current, updated_at: current.updated_at + 1, lines: [...current.lines, call.body.line] };
      return current;
    }
    if (call.path.endsWith(`/booking-services/${serviceId}`)) {
      return { id: serviceId, space_id: ids.space, key: "consult", name: "Consult", booking_offerings: [], locations: [] };
    }
    if (call.path.endsWith("/booking-offerings")) {
      return {
        items: [{
          id: offeringId,
          booking_service_id: serviceId,
          price: { price_id: ids.price, amount: 1000, currency: "eur" },
        }],
        cursor: null,
      };
    }
    if (call.path.endsWith("/booking-services/availability")) {
      const d = new Date(from);
      const iso = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
      return {
        from: call.query.from * 1,
        to: call.query.to * 1,
        cursor: null,
        booking_resources: [{
          booking_offering_id: offeringId,
          location_id: locationId,
          booking_resource_id: resourceId,
          resource_key: "room-a",
          timezone: "UTC",
          days: [{
            date: iso,
            slots: [{ from, to, interval: { from, to }, spots: 1, addons: [], picks: [] }],
          }],
        }],
      };
    }
    throw new Error(`Unexpected ${call.method} ${call.path}`);
  });
  const store = initialize(storefrontIdentity, {
    ...fixedIdFactories,
    apiUrl,
    locale: "en",
    market: "hrv",
    sessionStorage: visitorStorage(),
  });
  const cartStore = store.commerce.cart({ party: { type: "identity" } });
  await cartStore.ensure();
  await cartStore.addLine({
    record_ids: [],
    type: {
      type: "subscription",
      price_id: ids.price,
      access_plan_id: ids.plan,
      target: { type: "self_party" },
      quantity: 1,
      minimum: { type: "from_plan" },
      choices: [],
      start: { type: "on_acceptance" },
      deliveries: [],
    },
  });
  const calendar = store.commerce.bookingCalendar({ party: { type: "identity" } });
  await calendar.select({ booking_service_id: serviceId, location_id: locationId });
  calendar.setTimezone({ timezone: "UTC" });
  const day = calendar.state.get().days.find((entry) => !entry.blank && entry.available);
  calendar.selectDate({ date: day.iso });
  const [slot] = calendar.state.get().slots;
  await calendar.addToCart({ slot });

  const lineAdds = calls.filter((call) => call.method === "POST" && call.path.endsWith("/lines"));
  assert.equal(lineAdds.length, 2);
  assert.deepEqual(lineAdds[0].body.line.record_ids, []);
  assert.equal(lineAdds[0].body.line.type.price_id, ids.price);
  assert.deepEqual(lineAdds[0].body.line.type.minimum, { type: "from_plan" });
  assert.deepEqual(lineAdds[0].body.line.type.deliveries, []);
  assert.deepEqual(lineAdds[1].body.line.record_ids, []);
  assert.equal(lineAdds[1].body.line.type.price_id, ids.price);
  assert.deepEqual(lineAdds[1].body.line.type.picks, []);
  assert.deepEqual(lineAdds[1].body.line.type.pass_session, { type: "none" });
  assert.equal("allow_overbook" in lineAdds[1].body.line.type, false);
  assert.equal("checks" in lineAdds[1].body.line.type, false);
});

test("checkoutFlow.place(), freeJoin, and companies.grants.update send exact server-required wire fields", async (context) => {
  installBrowser(context);
  const subLine = {
    id: ids.line,
    record_ids: [],
    type: {
      type: "subscription",
      price_id: ids.price,
      access_offering_id: ids.accessOffering,
      access_id: ids.access,
      access_plan_id: ids.plan,
      target: { type: "self_party" },
      quantity: 1,
      minimum: { type: "from_plan" },
      choices: [],
      start: { type: "on_acceptance" },
      deliveries: [],
    },
  };
  let cart = cartRecord({ id: ids.cart, lines: [subLine] });
  const calls = recordFetch(context, (call) => {
    if (call.path === `/v1/spaces/${ids.space}/setup`) return { key: "shop", payment_options: [], sign_in: [] };
    if (call.path === `${clientBase}/carts`) {
      cart = cartRecord({ id: call.body.id, lines: call.body.id === ids.cart ? [subLine] : [] });
      return { type: "created", cart, recovery_token: "token" };
    }
    if (call.method === "GET" && call.path === `${clientBase}/carts/${call.path.split("/").at(-1)}`) return cart;
    if (call.method === "POST" && call.path.endsWith("/lines")) {
      cart = {
        ...cart,
        updated_at: cart.updated_at + 1,
        lines: [{
          ...call.body.line,
          type: { ...call.body.line.type, access_offering_id: ids.accessOffering, access_id: ids.access },
        }],
      };
      return cart;
    }
    if (call.path.endsWith("/quote")) {
      return quoteRecord({
        cart_id: cart.id,
        totals: { subtotal: 0, delivery: 0, discount: 0, tax: 0, total: 0 },
        lines: [{
          type: "subscription",
          line_id: cart.lines[0].id,
          access_offering_id: ids.accessOffering,
          access_plan_id: ids.plan,
          access_id: ids.access,
          occurrence: { type: "start" },
          record_ids: [],
          forms: [],
          benefits: [],
          saves_card: false,
        }],
      });
    }
    if (call.path === `${clientBase}/carts/accept`) {
      return placedAcceptance({ order_id: call.body.order_id, cart_id: call.body.cart_id });
    }
    if (call.path.includes(`/access-offerings/catalog/${ids.accessOffering}`)) {
      return {
        id: ids.accessOffering,
        status: { type: "active" },
        plans: [{
          id: ids.plan,
          access_id: ids.access,
          type: { type: "one_time" },
          rules: [],
          prices: [{ id: ids.price, amount: 0, market_id: ids.market, level: { type: "buy" }, price_list_id: ids.priceList }],
        }],
      };
    }
    if (call.method === "PUT" && call.path.includes("/company-grants/")) {
      return { id: ids.companyGrant, status: { type: "invited" }, ...call.body };
    }
    throw new Error(`Unexpected ${call.method} ${call.path}`);
  });

  const store = initialize(storefrontIdentity, {
    ...fixedIdFactories,
    apiUrl,
    locale: "en",
    market: "hrv",
    sessionStorage: signedInStorage(),
  });
  const checkout = store.commerce.checkoutFlow({ party: { type: "identity" } });
  await checkout.cart.create({ id: ids.cart });
  checkout.setContact({ contact_email: { email: "ana@example.test", language: "en" } });
  await checkout.refresh();
  await checkout.place();

  await store.newsletter.join({
    access_offering_id: ids.accessOffering,
    access_id: ids.access,
    language: "en",
    email: "user@example.test",
  });

  await store.companies.grants.update({
    id: ids.companyGrant,
    expected_updated_at: 1_700_000_000_000,
    access_ids: [ids.access],
    locations: { type: "all" },
  });

  const accepts = calls.filter((call) => call.path === `${clientBase}/carts/accept`);
  assert.equal(accepts.length, 2);
  for (const accept of accepts) {
    assert.deepEqual(accept.body.contact_name, { type: "none" });
    assert.deepEqual(accept.body.purchase_order, { type: "none" });
  }
  const grantUpdate = calls.find((call) => call.method === "PUT" && call.path.includes("/company-grants/"));
  assert.equal("status" in grantUpdate.body, true);
  assert.equal(grantUpdate.body.status, null);
});
