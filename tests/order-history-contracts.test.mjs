import assert from "node:assert/strict";
import test from "node:test";
import {
  createArky,
  orderBookingItems,
  orderProductItems,
  orderSubscriptionItems,
  orderRentalItems,
} from "../dist/index.js";
import { companyLocationOrder, retainedOrder as retained } from "./fixtures/retained-order.mjs";
import { accessToken, apiUrl as storefrontApiUrl, errorResponse, factoryOrderToken, fixedIdFactories, ids, recordFetch, signedInStorage, storefrontIdentity } from "./helpers/arky-fixtures.mjs";

const baseUrl = "https://api.example.test";
const spaceId = retained.space_id;
const otherSpaceId = "7d3b9f15-c2a6-4e80-9b4d-1a6e8c2f5d73";

function client() {
  return createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
}

test("an order read keeps its storefront source, the placed snapshot and every line family as sent", async (context) => {
  const calls = recordFetch(context, () => retained);
  const order = await client().commerce.order.get({ space_id: spaceId, id: retained.id });
  assert.deepEqual(order, retained);
  assert.deepEqual(order.source, { type: "storefront", cart_id: retained.source.cart_id, session_id: "8f2b6d41-3c95-4e07-b1a8-7d4c0e9f2b63", identity: { type: "existing_confirmed" } });
  assert.deepEqual(order.lines.map((line) => line.type), ["product", "booking", "subscription"]);
  assert.equal("placed_by" in order.source, false);
  assert.deepEqual(order.buyer, { type: "identity" });
  const [product] = orderProductItems(order);
  const [booking] = orderBookingItems(order);
  const [subscriptionLine] = orderSubscriptionItems(order);
  assert.equal(product.snapshot.product_key, "consultation-credit");
  assert.equal(product.money_runs[0].money.unit_price, 1000);
  assert.equal("type" in product, true);
  assert.equal(booking.snapshot.service_key, "consultation");
  assert.deepEqual(booking.status, { type: "confirmed", attendance: { type: "upcoming", response: { type: "unanswered" } } });
  assert.deepEqual(booking.changes, []);
  assert.deepEqual(booking.supplements, []);
  assert.equal("reschedules" in booking, false);
  assert.equal("attendance" in booking, false);
  assert.equal(subscriptionLine.grant_id, ids.accessGrant);
  assert.equal("type" in subscriptionLine, true);
  assert.deepEqual(orderRentalItems(order), []);
  assert.deepEqual(orderProductItems(null), []);
  assert.equal(order.totals.total, 2900);
  for (const retired of ["product_items", "booking_items", "digital_items", "payment_id", "shipping_lines", "market_snapshot", "money"]) {
    assert.equal(retired in order, false, retired);
  }
  assert.deepEqual(calls.map(({ method, href }) => [method, href]), [["GET", `${baseUrl}/v1/spaces/${spaceId}/orders/${retained.id}`]]);
});

test("a company location order keeps its buyer, purchase order number, tax registrations, account placement and on-account approval", async (context) => {
  const calls = recordFetch(context, () => companyLocationOrder);
  const order = await client().commerce.order.get({ space_id: spaceId, id: companyLocationOrder.id });
  assert.deepEqual(order, companyLocationOrder);
  assert.deepEqual(order.buyer, {
    type: "company_location",
    company_location_id: ids.companyLocation,
    purchase_order: { type: "number", number: "PO-2026-7" },
    tax_registrations: [{ country: "BA", region: null, identifier: "4200000000000" }],
  });
  assert.deepEqual(order.source, {
    type: "manual",
    cart_id: companyLocationOrder.source.cart_id,
    identity: { type: "existing_unconfirmed" },
  });
  assert.deepEqual(order.collection.approval, { type: "manual", reason: "One-time Net30 for the location" });
  assert.equal("actor" in order.collection.approval, false);
  assert.equal("company_id" in order.buyer, false);
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [["GET", `/v1/spaces/${spaceId}/orders/${companyLocationOrder.id}`]]);
});

test("cancelling a whole order sends its exact version and notification choice to the named space", async (context) => {
  const signal = new AbortController().signal;
  const calls = recordFetch(context, () => retained);
  const api = client();
  assert.equal("setSpaceId" in api, false);
  for (const removed of ["cancelPending"]) assert.equal(removed in api.commerce.order, false, removed);
  assert.deepEqual(await api.commerce.order.cancel({ space_id: otherSpaceId, order_id: "order/a?b", expected_updated_at: 7, notify_user: false }, { signal }), retained);
  assert.deepEqual(calls.map(({ method, href, body }) => [method, href, body]), [
    ["POST", `${baseUrl}/v1/spaces/${otherSpaceId}/orders/order%2Fa%3Fb/cancel`, { expected_updated_at: 7, notify_user: false }],
  ]);
  assert.equal(calls[0].signal, signal);
  await assert.rejects(async () => api.commerce.order.cancel({ space_id: "space/one", order_id: retained.id, expected_updated_at: 7, notify_user: false }), TypeError);
  assert.equal(calls.length, 1);
});

test("booking attendance, access revocation and a receipt resend each name the line, the desk device or the app-picked id", async (context) => {
  const calls = recordFetch(context, (call) => call.path.endsWith("/resend-receipt") ? { id: ids.credit } : retained);
  const api = client().commerce.order;
  const lineId = "19f4bc18-4259-46b8-b5ef-3579d1dac971";
  const deskDevice = "2d7f9b14-6c38-4a05-9e21-8b4c0f6a3d57";
  for (const removed of ["completeBookingItem", "attendBookingItem", "markBookingItemNoShow", "markBookingItemWaiting", "startBookingItem"]) assert.equal(removed in api, false, removed);
  await api.stepBookingItem({ space_id: spaceId, order_id: retained.id, order_booking_item_id: lineId, expected_updated_at: 3, step: "attended", fiscal_device_id: deskDevice });
  await api.stepBookingItem({ space_id: spaceId, order_id: retained.id, order_booking_item_id: lineId, expected_updated_at: 4, step: "no_show", fiscal_device_id: null });
  await api.revokeAccess({ space_id: spaceId, id: retained.id, expected_updated_at: 5, line_id: "3e956b8d-efc3-42e6-a5c1-9fb38ea840fa", effective_at: 1_789_000_000_000, reason: "Chargeback" });
  await api.resendReceipt({ space_id: spaceId, order_id: retained.id, id: ids.credit, expected_updated_at: 5 });
  const base = `/v1/spaces/${spaceId}/orders/${retained.id}`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${base}/booking-items/${lineId}/attend`, { expected_updated_at: 3, fiscal_device_id: deskDevice }],
    ["POST", `${base}/booking-items/${lineId}/no-show`, { expected_updated_at: 4, fiscal_device_id: null }],
    ["POST", `${base}/access/revoke`, { expected_updated_at: 5, line_id: "3e956b8d-efc3-42e6-a5c1-9fb38ea840fa", effective_at: 1_789_000_000_000, reason: "Chargeback" }],
    ["POST", `${base}/resend-receipt`, { id: ids.credit, expected_updated_at: 5 }],
  ]);
  await assert.rejects(async () => api.resendReceipt({ space_id: spaceId, order_id: retained.id, id: "receipt", expected_updated_at: 5 }), {
    name: "TypeError",
    message: "The receipt id must be a canonical UUID v4 picked by the app",
  });
  assert.equal(calls.length, 4);
});

test("a refused order change is propagated once, without a retry or a replacement request", async (context) => {
  for (const status of [403, 409, 422]) {
    const calls = recordFetch(context, () => errorResponse(status, "ORDER.REFUSED", "Lifecycle denied"));
    await assert.rejects(client().commerce.order.cancel({ space_id: spaceId, order_id: retained.id, expected_updated_at: 1, notify_user: true }), (error) => error.statusCode === status && error.code === "ORDER.REFUSED");
    assert.equal(calls.length, 1);
    context.mock.restoreAll();
  }
});

test("contact, blocks, delivery address and sold booking changes carry the exact current Order version", async (context) => {
  const calls = recordFetch(context, () => retained);
  const api = client().commerce.order;
  const contact = { name: { type: "name", first_name: "New", last_name: "Contact" }, email: { type: "email", email: "updated@example.test", language: "bs" }, phone: null };
  const blocks = [{ key: "note", type: "text", value: "Accepted gift note" }];
  const delivery = ids.otherLine;
  const booking = ids.line;
  const address = { country: "BA", street1: "Changed street", city: "Sarajevo", postal_code: "71000" };
  await api.update({ space_id: spaceId, id: retained.id, expected_updated_at: 10, contact, blocks });
  await api.correctDeliveryAddress({ space_id: spaceId, order_id: retained.id, delivery_id: delivery, expected_updated_at: 11, address });
  await api.rescheduleBookingItem({ space_id: spaceId, order_id: retained.id, order_booking_item_id: booking, expected_updated_at: 12, starts_at: 1_800_000_000_000, notify_user: false });
  await api.cancelBookingItem({ space_id: spaceId, order_id: retained.id, order_booking_item_id: booking, order_credit_id: ids.credit, expected_updated_at: 13, notify_user: true });
  const base = `/v1/spaces/${spaceId}/orders/${retained.id}`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["PATCH", base, { expected_updated_at: 10, contact, blocks }],
    ["PATCH", `${base}/deliveries/${delivery}/address`, { expected_updated_at: 11, address }],
    ["POST", `${base}/booking-items/${booking}/reschedule`, { expected_updated_at: 12, starts_at: 1_800_000_000_000, notify_user: false }],
    ["POST", `${base}/booking-items/${booking}/cancel`, { order_credit_id: ids.credit, expected_updated_at: 13, notify_user: true }],
  ]);
});

test("order history retains the actual newly shipped rental quantity", async (context) => {
  const rental = { rental_id: "73d24da5-90db-4139-938a-186a868bbbf0", newly_shipped_quantity: 3 };
  const response = { ...retained, deliveries: [{
    id: "28bdfd05-6695-4a15-a6df-0d34147d48ce",
    destination: { type: "delivery", address: { country: "BA" } },
    shipping_method_id: "a190e61c-1e30-4b7f-8a3c-1ca9c67e6057",
    shipping_profile_id: "ba6c50d7-ed46-4fd1-bf80-76c7aac3de4d",
    pricing: { type: "rate", shipping_rate_id: "aa785c79-bd77-423a-b405-03c98a81d379" },
    timing: { type: "asap" },
    delivery_estimate: { type: "none" },
    rentals: [rental],
    money: retained.lines[0].money_runs[0].money,
  }] };
  recordFetch(context, () => response);
  const order = await client().commerce.order.get({ space_id: spaceId, id: retained.id });
  assert.deepEqual(order.deliveries[0].rentals, [rental]);
  assert.equal("rental_ids" in order.deliveries[0], false);
});

test("a booking is answered by staff with the Order version, by the buyer with the visit's start, and by a reminder link with its token alone", async (context) => {
  const answered = { order_id: retained.id, order_booking_item_id: ids.line, starts_at: 1_800_000_000_000, response: { type: "coming", at: 2 } };
  const calls = recordFetch(context, (call) => call.path.endsWith("/booking-response") ? answered : retained);
  await client().commerce.order.answerBookingItem({ space_id: spaceId, order_id: retained.id, order_booking_item_id: ids.line, expected_updated_at: 14, answer: "change_requested" });
  const shop = createArky({ ...fixedIdFactories, apiUrl: storefrontApiUrl, sessionStorage: signedInStorage() });
  await shop.commerce.order.answerBookingItem({ space_id: spaceId, order_id: retained.id, order_booking_item_id: ids.line, starts_at: 1_800_000_000_000, answer: "coming" }, { order_token: factoryOrderToken });
  assert.deepEqual(await shop.commerce.order.answerBookingByLink({ space_id: spaceId, token: "v1.booking/answer+token=", answer: "coming" }), answered);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${spaceId}/orders/${retained.id}/booking-items/${ids.line}/response`, { expected_updated_at: 14, answer: "change_requested" }],
    ["POST", `/v1/spaces/${spaceId}/orders/${retained.id}/booking-items/${ids.line}/response`, { starts_at: 1_800_000_000_000, answer: "coming" }],
    ["POST", `/v1/spaces/${spaceId}/orders/booking-response`, { token: "v1.booking/answer+token=", answer: "coming" }],
  ]);
  assert.equal(calls[1].headers.get("authorization"), `Bearer ${accessToken}`);
  assert.equal(calls[1].headers.get("x-arky-order-token"), factoryOrderToken);
  assert.equal(calls[2].headers.has("authorization"), false);
  assert.equal(calls[2].headers.has("x-arky-order-token"), false);
});

test("visit steps, a new length and this-one-and-after changes each name the line and the order version, and only supply steps name a desk device", async (context) => {
  const calls = recordFetch(context, () => retained);
  const api = client().commerce.order;
  const line = ids.line;
  const deskDevice = "2d7f9b14-6c38-4a05-9e21-8b4c0f6a3d57";
  for (const [step, version] of [["waiting", 3], ["in_progress", 4], ["upcoming", 10]]) {
    await api.stepBookingItem({ space_id: spaceId, order_id: retained.id, order_booking_item_id: line, expected_updated_at: version, step, fiscal_device_id: deskDevice });
  }
  await api.stepBookingItem({ space_id: spaceId, order_id: retained.id, order_booking_item_id: line, expected_updated_at: 5, step: "attended", fiscal_device_id: deskDevice });
  await api.stepBookingItem({ space_id: spaceId, order_id: retained.id, order_booking_item_id: line, expected_updated_at: 6, step: "no_show", fiscal_device_id: null });
  await api.resizeBookingItem({ space_id: spaceId, order_id: retained.id, order_booking_item_id: line, expected_updated_at: 7, ends_at: 1_800_000_900_000 });
  await api.rescheduleBookingSeries({ space_id: spaceId, order_id: retained.id, order_booking_item_id: line, expected_updated_at: 8, starts_at: 1_800_000_000_000, notify_user: false });
  await api.cancelBookingSeries({ space_id: spaceId, order_id: retained.id, order_booking_item_id: line, order_credit_id: ids.credit, expected_updated_at: 9, notify_user: true });
  const base = `/v1/spaces/${spaceId}/orders/${retained.id}/booking-items/${line}`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${base}/waiting`, { expected_updated_at: 3 }],
    ["POST", `${base}/in-progress`, { expected_updated_at: 4 }],
    ["POST", `${base}/upcoming`, { expected_updated_at: 10 }],
    ["POST", `${base}/attend`, { expected_updated_at: 5, fiscal_device_id: deskDevice }],
    ["POST", `${base}/no-show`, { expected_updated_at: 6, fiscal_device_id: null }],
    ["POST", `${base}/resize`, { expected_updated_at: 7, ends_at: 1_800_000_900_000 }],
    ["POST", `${base}/series/reschedule`, { expected_updated_at: 8, starts_at: 1_800_000_000_000, notify_user: false }],
    ["POST", `${base}/series/cancel`, { order_credit_id: ids.credit, expected_updated_at: 9, notify_user: true }],
  ]);
  await assert.rejects(
    async () => api.cancelBookingSeries({ space_id: spaceId, order_id: retained.id, order_booking_item_id: line, order_credit_id: "credit", expected_updated_at: 9, notify_user: true }),
    TypeError,
  );
  await assert.rejects(
    async () => api.cancelBookingSeries({ space_id: spaceId, order_id: retained.id, order_booking_item_id: line, order_credit_id: ids.credit, expected_updated_at: 9 }),
    TypeError,
  );
  assert.equal(calls.length, 8);
});

test("an order read keeps each booking line's branch, supplements, changes and the visit's marks as sent", async (context) => {
  const mark = { at: 1_800_000_100_000 };
  const supplement = {
    from: 0,
    line_id: "4a6c8e0b-2d4f-4b6a-8c0e-2a4c6e8a0b2d",
    booking_offering_id: ids.otherLine,
    booking_service_id: "5b7d9f1c-3e5a-4c7b-9d1f-3b5d7f9b1c3e",
    booking_resource_id: "6c8e0a2d-4f6b-4d8c-8e2a-4c6e8a0c2d4f",
    service_key: "room",
    resource_key: "room-two",
    interval: { from: 1_800_000_000_000, to: 1_800_001_800_000 },
    capacity_intervals: [{ from: 1_800_000_000_000, to: 1_800_001_800_000 }],
    price: { type: "free" },
    record_id: null,
    supplements: [],
    status: { type: "taken_off", at: 1_800_000_300_000 },
  };
  const change = { type: { type: "supplement_added", line_id: supplement.line_id }, at: 1_800_000_050_000 };
  const visit = {
    ...orderBookingItems(retained)[0],
    supplements: [supplement],
    changes: [change],
    status: { type: "confirmed", attendance: { type: "attended", arrived: { type: "marked", ...mark }, started: { type: "none" }, finished: { ...mark, at: 1_800_000_200_000 } } },
  };
  const response = { ...retained, lines: [...retained.lines.filter((line) => line.type !== "booking"), visit] };
  recordFetch(context, () => response);
  const order = await client().commerce.order.get({ space_id: spaceId, id: retained.id });
  const [first] = orderBookingItems(order);
  assert.equal("booking_type" in first, false);
  assert.equal(first.location_id, visit.location_id);
  assert.deepEqual(first.supplements, [supplement]);
  assert.deepEqual(first.changes, [change]);
  assert.deepEqual(first.status.attendance, { type: "attended", arrived: { type: "marked", ...mark }, started: { type: "none" }, finished: { ...mark, at: 1_800_000_200_000 } });
});
