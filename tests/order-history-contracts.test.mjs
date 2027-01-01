import assert from "node:assert/strict";
import test from "node:test";
import {
  createArky,
  orderBookingLines,
  orderBookingAddonLines,
  orderProductLines,
  orderSubscriptionLines,
  orderRentalLines,
} from "../dist/index.js";
import { companyLocationOrder, retainedOrder as retained } from "./fixtures/retained-order.mjs";
import { accessToken, apiUrl as storefrontApiUrl, errorResponse, factoryOrderToken, fixedIdFactories, ids, recordFetch, signedInStorage } from "./helpers/arky-fixtures.mjs";

const baseUrl = "https://api.example.test";
const spaceId = retained.space_id;
const money_left = { type: "shown", credit_left: [], refund_allocation_maximums: [] };
const otherSpaceId = "7d3b9f15-c2a6-4e80-9b4d-1a6e8c2f5d73";

function client() {
  return createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
}

test("an order read keeps its client source, every line family and what was sold as sent", async (context) => {
  const read = { ...retained, money_left };
  const calls = recordFetch(context, () => read);
  const order = await client().commerce.order.get({ space_id: spaceId, id: retained.id });
  assert.deepEqual(order, read);
  assert.deepEqual(order.source, {
    type: "session",
    cart_id: retained.source.cart_id,
    session_id: "8f2b6d41-3c95-4e07-b1a8-7d4c0e9f2b63",
    acting: { type: "self_only" },
    identity: { type: "existing_confirmed" },
  });
  assert.deepEqual(order.lines.map((line) => line.type.type), ["product", "booking", "subscription"]);
  assert.deepEqual(order.party, { type: "identity" });
  const [product] = orderProductLines(order);
  const [booking] = orderBookingLines(order);
  const [subscriptionLine] = orderSubscriptionLines(order);
  assert.deepEqual(product.type.sku, { type: "text", text: "CC-1" });
  assert.deepEqual(product.type.document_item, { type: "named", name: "Consultation credit", unit: "pcs" });
  assert.deepEqual(product.type.record_ids, ["2f4b6d80-1a3c-4e5f-8b7d-9c0e2a4f6b81"]);
  assert.equal(product.type.allocations[0].money.unit_price, 1000);
  assert.deepEqual(product.type.allocations[0].place, { type: "billing" });
  assert.deepEqual(booking.type.status, { type: "upcoming", response: { type: "unanswered" } });
  assert.deepEqual(booking.type.changes, []);
  assert.equal(booking.type.timezone, "America/New_York");
  assert.deepEqual(orderBookingAddonLines(order), []);
  assert.equal(subscriptionLine.type.grant_id, ids.accessGrant);
  assert.equal(subscriptionLine.type.grant_version_id, "1c3e5a7b-9d2f-4b4c-8e6a-0f1b3d5c7e92");
  assert.equal(subscriptionLine.type.access_plan_id, "90069008-1be0-42f5-9950-706606040321");
  assert.equal("version" in subscriptionLine.type, false, "a line names its agreement and doesn't hold it");
  assert.deepEqual(orderRentalLines(order), []);
  assert.deepEqual(orderProductLines(null), []);
  assert.equal(order.totals.total, 2900);
  for (const line of order.lines) {
    for (const retired of ["snapshot", "money_runs", "quantity", "status"]) assert.equal(retired in line, false, retired);
  }
  for (const retired of ["fields", "blocks", "records", "snapshot"]) assert.equal(retired in order, false, retired);
  assert.deepEqual(calls.map(({ method, href }) => [method, href]), [["GET", `${baseUrl}/v1/spaces/${spaceId}/orders/${retained.id}`]]);
});

test("a company location order keeps its buyer, purchase order number, tax, account placement and on-account approval", async (context) => {
  const read = { ...companyLocationOrder, money_left };
  const calls = recordFetch(context, () => read);
  const order = await client().commerce.order.get({ space_id: spaceId, id: companyLocationOrder.id });
  assert.deepEqual(order, read);
  assert.deepEqual(order.party, {
    type: "company_location",
    company_location_id: ids.companyLocation,
    company_name: "Retained Buyer Ltd",
    location_name: "Sarajevo branch",
    purchase_order: { type: "number", number: "PO-2026-7" },
    tax: { type: "standard", registrations: [{ country: "BA", region: { type: "none" }, identifier: "4200000000000" }] },
  });
  assert.deepEqual(order.source, {
    type: "space",
    cart_id: companyLocationOrder.source.cart_id,
    identity: { type: "existing_confirmed" },
  });
  assert.deepEqual(order.payment.approval, { type: "manual", reason: "One-time Net30 for the location" });
  assert.equal("company_id" in order.party, false);
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [["GET", `/v1/spaces/${spaceId}/orders/${companyLocationOrder.id}`]]);
});

test("cancelling a whole order sends its exact version and notification choice to the named space", async (context) => {
  const controller = new AbortController();
  const calls = recordFetch(context, () => retained);
  const api = client();
  assert.equal("setSpaceId" in api, false);
  for (const removed of ["cancelPending"]) assert.equal(removed in api.commerce.order, false, removed);
  const cancelBody = { expected_updated_at: 7, notify_party: false, end_subscriptions: false, settlement: { type: "no_refund" } };
  assert.deepEqual(await api.commerce.order.cancel({ space_id: otherSpaceId, order_id: "order/a?b", ...cancelBody }, { signal: controller.signal }), retained);
  assert.deepEqual(calls.map(({ method, href, body }) => [method, href, body]), [
    ["POST", `${baseUrl}/v1/spaces/${otherSpaceId}/orders/order%2Fa%3Fb/cancel`, cancelBody],
  ]);
  assert.ok(calls[0].signal instanceof AbortSignal);
  assert.equal(calls[0].signal.aborted, false);
  await assert.rejects(async () => api.commerce.order.cancel({ space_id: "space/one", order_id: retained.id, ...cancelBody }), TypeError);
  assert.equal(calls.length, 1);
});

test("booking attendance, access revocation and a receipt resend each name the line, the desk device or the app-picked id", async (context) => {
  const calls = recordFetch(context, (call) => call.path.endsWith("/resend-copy") ? { id: ids.credit } : retained);
  const api = client().commerce.order;
  const lineId = "19f4bc18-4259-46b8-b5ef-3579d1dac971";
  const deskDevice = "2d7f9b14-6c38-4a05-9e21-8b4c0f6a3d57";
  for (const removed of ["completeBookingItem", "attendBookingItem", "markBookingItemNoShow", "markBookingItemWaiting", "startBookingItem"]) assert.equal(removed in api, false, removed);
  await api.stepBookingItem({ space_id: spaceId, order_id: retained.id, order_booking_item_id: lineId, expected_updated_at: 3, step: "attended", fiscal_device_id: deskDevice });
  await api.stepBookingItem({ space_id: spaceId, order_id: retained.id, order_booking_item_id: lineId, expected_updated_at: 4, step: "no_show", fiscal_device_id: null });
  await api.revokeFiles({ space_id: spaceId, id: retained.id, expected_updated_at: 5, line_id: "3e956b8d-efc3-42e6-a5c1-9fb38ea840fa", effective_at: 1_789_000_000_000, reason: "Chargeback" });
  await api.resendCopy({ space_id: spaceId, order_id: retained.id, id: ids.credit, expected_updated_at: 5 });
  const base = `/v1/spaces/${spaceId}/orders/${retained.id}`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${base}/booking-lines/${lineId}/step`, { step: "attended", expected_updated_at: 3, fiscal_device_id: deskDevice }],
    ["POST", `${base}/booking-lines/${lineId}/step`, { step: "no_show", expected_updated_at: 4, fiscal_device_id: null }],
    ["POST", `${base}/files/revoke`, { expected_updated_at: 5, line_id: "3e956b8d-efc3-42e6-a5c1-9fb38ea840fa", effective_at: 1_789_000_000_000, reason: "Chargeback" }],
    ["POST", `${base}/resend-copy`, { id: ids.credit, expected_updated_at: 5 }],
  ]);
  await assert.rejects(async () => api.resendCopy({ space_id: spaceId, order_id: retained.id, id: "receipt", expected_updated_at: 5 }), {
    name: "TypeError",
    message: "The copy id must be a canonical UUID v4 picked by the app",
  });
  assert.equal(calls.length, 4);
});

test("a refused order change is propagated once, without a retry or a replacement request", async (context) => {
  for (const status of [403, 409, 422]) {
    const calls = recordFetch(context, () => errorResponse(status, "ORDER.REFUSED", "Lifecycle denied"));
    await assert.rejects(client().commerce.order.cancel({ space_id: spaceId, order_id: retained.id, expected_updated_at: 1, notify_party: true, end_subscriptions: false, settlement: { type: "no_refund" } }), (error) => error.statusCode === status && error.code === "ORDER.REFUSED");
    assert.equal(calls.length, 1);
    context.mock.restoreAll();
  }
});

test("contact, delivery address and sold booking changes carry the exact current Order version", async (context) => {
  const calls = recordFetch(context, () => retained);
  const api = client().commerce.order;
  const contact = { name: { type: "name", first_name: "New", last_name: "Contact" }, email: { type: "email", email: "updated@example.test", language: "bs" }, phone: null };
  const delivery = ids.otherLine;
  const booking = ids.line;
  const address = { name: "New Contact", company: null, street1: "Changed street", street2: null, city: "Sarajevo", state: null, postal_code: "71000", country: "BA", phone: null, email: null };
  await api.update({ space_id: spaceId, id: retained.id, expected_updated_at: 10, contact });
  await api.correctDeliveryAddress({ space_id: spaceId, order_id: retained.id, delivery_id: delivery, expected_updated_at: 11, address });
  await api.rescheduleBookingItem({ space_id: spaceId, order_id: retained.id, order_booking_item_id: booking, expected_updated_at: 12, starts_at: 1_800_000_000_000 });
  await api.cancelBookingItem({ space_id: spaceId, order_id: retained.id, order_booking_item_id: booking, order_credit_id: ids.credit, expected_updated_at: 13, notify_party: true, settlement: { type: "no_refund" }, cashier_name: "Ana Kovač", cashier_tax_id: "01234567890" });
  const base = `/v1/spaces/${spaceId}/orders/${retained.id}`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["PUT", base, { expected_updated_at: 10, contact }],
    ["PUT", `${base}/deliveries/${delivery}/address`, { expected_updated_at: 11, address }],
    ["POST", `${base}/booking-lines/${booking}/reschedule`, { expected_updated_at: 12, starts_at: 1_800_000_000_000 }],
    ["POST", `${base}/booking-lines/${booking}/cancel`, { order_credit_id: ids.credit, expected_updated_at: 13, notify_party: true, settlement: { type: "no_refund" }, cashier_name: "Ana Kovač", cashier_tax_id: "01234567890" }],
  ]);
});

test("a delivery names the rentals that travel in it", async (context) => {
  const rentalIds = ["73d24da5-90db-4139-938a-186a868bbbf0", "2f5b8c1e-473d-4a6f-9c15-7e0d2f4a8b31"];
  const response = { ...retained, deliveries: [{
    id: "28bdfd05-6695-4a15-a6df-0d34147d48ce",
    space_id: spaceId,
    order_id: retained.id,
    position: 0,
    zone_id: "3f5a7c9e-1b2d-4e6f-8a0c-5d7e9f1b3c4a",
    destination: { type: "delivery", address: retained.billing_address.address },
    shipping_method_id: "a190e61c-1e30-4b7f-8a3c-1ca9c67e6057",
    shipping_profile_id: "ba6c50d7-ed46-4fd1-bf80-76c7aac3de4d",
    fulfillment: { type: "manual_delivery", location_ids: ["0d4f6a8c-2e1b-4c3d-9a5e-7f9b1d3c5e7a"] },
    pricing: { type: "rate", shipping_rate_id: "aa785c79-bd77-423a-b405-03c98a81d379" },
    timing: { type: "asap" },
    delivery_estimate: { type: "none" },
    rental_ids: rentalIds,
    money: { price: 500, discounts: [], tax: retained.lines[0].type.allocations[0].money.tax },
    document_item: { type: "none" },
    created_at: retained.created_at,
    updated_at: retained.updated_at,
  }] };
  recordFetch(context, () => response);
  const order = await client().commerce.order.get({ space_id: spaceId, id: retained.id });
  assert.deepEqual(order.deliveries[0].rental_ids, rentalIds);
  assert.equal("rentals" in order.deliveries[0], false);
});

test("a booking is answered by staff with the Order version, by the buyer with the visit's start, and by a reminder link with its token alone", async (context) => {
  const answered = { order_id: retained.id, order_booking_item_id: ids.line, starts_at: 1_800_000_000_000, response: { type: "coming", at: 2 } };
  const calls = recordFetch(context, (call) => call.path.endsWith("/booking-response") ? answered : retained);
  await client().commerce.order.answerBookingItem({ space_id: spaceId, order_id: retained.id, order_booking_item_id: ids.line, expected_updated_at: 14, answer: "change_requested" });
  const shop = createArky({ ...fixedIdFactories, apiUrl: storefrontApiUrl, sessionStorage: signedInStorage() });
  await shop.commerce.order.answerBookingItem({ space_id: spaceId, order_id: retained.id, order_booking_item_id: ids.line, starts_at: 1_800_000_000_000, answer: "coming" }, { order_token: factoryOrderToken });
  assert.deepEqual(await shop.commerce.order.answerBookingByLink({ space_id: spaceId, token: "v1.booking/answer+token=", answer: "coming" }), answered);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${spaceId}/orders/${retained.id}/booking-lines/${ids.line}/response`, { expected_updated_at: 14, answer: "change_requested" }],
    ["POST", `/v1/spaces/${spaceId}/orders/${retained.id}/booking-lines/${ids.line}/response`, { starts_at: 1_800_000_000_000, answer: "coming" }],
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
  await api.stepBookingItem({ space_id: spaceId, order_id: retained.id, order_booking_item_id: line, expected_updated_at: 5, step: "attended", fiscal_device_id: deskDevice, cashier_name: "Ana Kovač", cashier_tax_id: "01234567890" });
  await api.stepBookingItem({ space_id: spaceId, order_id: retained.id, order_booking_item_id: line, expected_updated_at: 6, step: "no_show", fiscal_device_id: null });
  await api.rescheduleBookingSeries({ space_id: spaceId, order_id: retained.id, order_booking_item_id: line, expected_updated_at: 8, update: { type: "start", starts_at: 1_800_000_000_000 }, notify_party: false, allow_overbook: false });
  await api.cancelBookingSeries({ space_id: spaceId, order_id: retained.id, order_booking_item_id: line, order_credit_id: ids.credit, expected_updated_at: 9, notify_party: true, settlement: { type: "no_refund" }, cashier_name: "Ana Kovač", cashier_tax_id: "01234567890" });
  const base = `/v1/spaces/${spaceId}/orders/${retained.id}/booking-lines/${line}`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${base}/step`, { step: "waiting", expected_updated_at: 3 }],
    ["POST", `${base}/step`, { step: "in_progress", expected_updated_at: 4 }],
    ["POST", `${base}/step`, { step: "upcoming", expected_updated_at: 10 }],
    ["POST", `${base}/step`, { step: "attended", expected_updated_at: 5, fiscal_device_id: deskDevice, cashier_name: "Ana Kovač", cashier_tax_id: "01234567890" }],
    ["POST", `${base}/step`, { step: "no_show", expected_updated_at: 6, fiscal_device_id: null }],
    ["POST", `${base}/series/reschedule`, { expected_updated_at: 8, update: { type: "start", starts_at: 1_800_000_000_000 }, notify_party: false, allow_overbook: false }],
    ["POST", `${base}/series/cancel`, { order_credit_id: ids.credit, expected_updated_at: 9, notify_party: true, settlement: { type: "no_refund" }, cashier_name: "Ana Kovač", cashier_tax_id: "01234567890" }],
  ]);
  await assert.rejects(
    async () => api.cancelBookingSeries({ space_id: spaceId, order_id: retained.id, order_booking_item_id: line, order_credit_id: "credit", expected_updated_at: 9, notify_party: true, settlement: { type: "no_refund" } }),
    TypeError,
  );
  await assert.rejects(
    async () => api.cancelBookingSeries({ space_id: spaceId, order_id: retained.id, order_booking_item_id: line, order_credit_id: ids.credit, expected_updated_at: 9, settlement: { type: "no_refund" } }),
    TypeError,
  );
  assert.equal(calls.length, 7);
});

test("an order read keeps each booking line's branch, its extras as lines of their own, its changes and the visit's marks as sent", async (context) => {
  const [booked] = orderBookingLines(retained);
  const roomTimes = { from: 1_800_000_000_000, to: 1_800_001_800_000 };
  const supplement = {
    id: "4a6c8e0b-2d4f-4b6a-8c0e-2a4c6e8a0b2d",
    space_id: spaceId,
    space_type: { type: "live" },
    order_id: retained.id,
    position: 3,
    type: {
      type: "booking_addon",
      parent_order_line_id: booked.id,
      rule_id: "9f1b3d5e-6c28-4a70-b2d4-8e0a5c7f1b69",
      booking_offering_id: ids.otherLine,
      booking_service_id: "5b7d9f1c-3e5a-4c7b-9d1f-3b5d7f9b1c3e",
      interval: roomTimes,
      resources: [{ rule_id: "1d3f5b7a-8e40-4c62-9f1b-3a5c7e9d2b84", booking_resource_id: "6c8e0a2d-4f6b-4d8c-8e2a-4c6e8a0c2d4f", units: 1, intervals: [roomTimes] }],
      price: { type: "included" },
      billed_quantity: 1,
      money: { ...booked.type.money, unit_price: 0 },
      document_item: { type: "named", name: "Room", unit: "h" },
      status: { type: "removed", at: 1_800_000_300_000 },
    },
    created_at: retained.created_at,
    updated_at: 1_800_000_300_000,
  };
  const change = { type: { type: "addon_added", order_line_id: supplement.id }, at: 1_800_000_050_000 };
  const status = {
    type: "attended",
    arrived: { type: "at", at: 1_800_000_100_000 },
    started: { type: "never" },
    finished: 1_800_000_200_000,
  };
  const visit = { ...booked, type: { ...booked.type, changes: [change], status } };
  const response = { ...retained, lines: [...retained.lines.filter((line) => line.type.type !== "booking"), visit, supplement] };
  recordFetch(context, () => response);
  const order = await client().commerce.order.get({ space_id: spaceId, id: retained.id });
  const [first] = orderBookingLines(order);
  assert.equal(first.type.location_id, booked.type.location_id);
  assert.deepEqual(first.type.changes, [change]);
  assert.deepEqual(first.type.status, status);
  assert.equal("addons" in first.type, false);
  assert.deepEqual(orderBookingAddonLines(order), [supplement]);
  assert.deepEqual(orderBookingAddonLines(order, first.id), [supplement]);
  assert.deepEqual(orderBookingAddonLines(order, supplement.id), []);
});
