import assert from "node:assert/strict";
import test from "node:test";
import {
  createAdmin,
  orderBookingItems,
  orderProductItems,
  orderPackageItems,
  orderRentalUseItems,
} from "../dist/index.js";
import { companyLocationOrder, retainedOrder as retained } from "./fixtures/retained-order.mjs";
import { createClient } from "../dist/client.js";
import { accessToken, apiUrl as storefrontApiUrl, errorResponse, factoryOrderToken, fixedIdFactories, ids, recordFetch, signedInStorage, storefrontIdentity } from "./helpers/arky-fixtures.mjs";

const baseUrl = "https://api.example.test";
const tenantId = retained.tenant_id;
const otherTenantId = "7d3b9f15-c2a6-4e80-9b4d-1a6e8c2f5d73";

function client() {
  return createAdmin({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
}

test("an order read keeps its storefront source, the placed snapshot and every line family as sent", async (context) => {
  const calls = recordFetch(context, () => retained);
  const order = await client().commerce.order.get({ tenant_id: tenantId, id: retained.id });
  assert.deepEqual(order, retained);
  assert.deepEqual(order.source, { type: "storefront", cart_id: retained.source.cart_id, session_id: "8f2b6d41-3c95-4e07-b1a8-7d4c0e9f2b63", identity: { type: "existing_confirmed" } });
  assert.deepEqual(order.line_items.map((line) => line.type), ["product", "booking", "package"]);
  assert.equal("placed_by" in order.source, false);
  assert.deepEqual(order.buyer, { type: "identity" });
  const [product] = orderProductItems(order);
  const [booking] = orderBookingItems(order);
  const [packageLine] = orderPackageItems(order);
  assert.equal(product.snapshot.product_key, "consultation-credit");
  assert.equal(product.money_runs[0].money.unit_price, 1000);
  assert.equal("type" in product, true);
  assert.equal(booking.snapshot.service_key, "consultation");
  assert.deepEqual(booking.status, { type: "confirmed", attendance: { type: "upcoming", response: { type: "unanswered" } } });
  assert.deepEqual(booking.changes, []);
  assert.deepEqual(booking.add_ons, []);
  assert.equal("reschedules" in booking, false);
  assert.equal("attendance" in booking, false);
  assert.equal(packageLine.package_member_id, ids.packageMember);
  assert.equal("type" in packageLine, true);
  assert.deepEqual(orderRentalUseItems(order), []);
  assert.deepEqual(orderProductItems(null), []);
  assert.equal(order.totals.total, 2900);
  for (const retired of ["product_items", "booking_items", "digital_items", "payment_id", "shipping_lines", "market_snapshot", "money"]) {
    assert.equal(retired in order, false, retired);
  }
  assert.deepEqual(calls.map(({ method, href }) => [method, href]), [["GET", `${baseUrl}/v1/tenants/${tenantId}/orders/${retained.id}`]]);
});

test("a company location order keeps its buyer, purchase order number, tax registrations, account placement and on-account approval", async (context) => {
  const calls = recordFetch(context, () => companyLocationOrder);
  const order = await client().commerce.order.get({ tenant_id: tenantId, id: companyLocationOrder.id });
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
    actor: { type: "session", identity_id: ids.member, session_id: "3b5d7f91-2c4e-4a68-8b0d-6f1e3a5c7d92" },
    identity: { type: "existing_unconfirmed" },
  });
  assert.deepEqual(order.collection.approval, { type: "manual", reason: "One-time Net30 for the location" });
  assert.equal("actor" in order.collection.approval, false);
  assert.equal("company_id" in order.buyer, false);
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [["GET", `/v1/tenants/${tenantId}/orders/${companyLocationOrder.id}`]]);
});

test("cancelling a whole order sends its exact version and notification choice to the named tenant", async (context) => {
  const signal = new AbortController().signal;
  const calls = recordFetch(context, () => retained);
  const api = client();
  assert.equal("setTenantId" in api, false);
  for (const removed of ["cancelPending"]) assert.equal(removed in api.commerce.order, false, removed);
  assert.deepEqual(await api.commerce.order.cancel({ tenant_id: otherTenantId, order_id: "order/a?b", expected_updated_at: 7, notify_user: false }, { signal }), retained);
  assert.deepEqual(calls.map(({ method, href, body }) => [method, href, body]), [
    ["POST", `${baseUrl}/v1/tenants/${otherTenantId}/orders/order%2Fa%3Fb/cancel`, { expected_updated_at: 7, notify_user: false }],
  ]);
  assert.equal(calls[0].signal, signal);
  await assert.rejects(async () => api.commerce.order.cancel({ tenant_id: "tenant/one", order_id: retained.id, expected_updated_at: 7, notify_user: false }), TypeError);
  assert.equal(calls.length, 1);
});

test("booking attendance, access revocation and a receipt resend each name the line, the desk device or the app-picked id", async (context) => {
  const calls = recordFetch(context, (call) => call.path.endsWith("/resend-receipt") ? { id: ids.credit } : retained);
  const api = client().commerce.order;
  const lineId = "19f4bc18-4259-46b8-b5ef-3579d1dac971";
  const deskDevice = "2d7f9b14-6c38-4a05-9e21-8b4c0f6a3d57";
  for (const removed of ["completeBookingItem", "attendBookingItem", "markBookingItemNoShow", "markBookingItemWaiting", "startBookingItem"]) assert.equal(removed in api, false, removed);
  await api.stepBookingItem({ tenant_id: tenantId, order_id: retained.id, order_booking_item_id: lineId, expected_updated_at: 3, step: "attended", fiscal_device_id: deskDevice });
  await api.stepBookingItem({ tenant_id: tenantId, order_id: retained.id, order_booking_item_id: lineId, expected_updated_at: 4, step: "no_show", fiscal_device_id: null });
  await api.revokeAccess({ tenant_id: tenantId, id: retained.id, expected_updated_at: 5, line_item_id: "3e956b8d-efc3-42e6-a5c1-9fb38ea840fa", effective_at: 1_789_000_000_000, reason: "Chargeback" });
  await api.resendReceipt({ tenant_id: tenantId, order_id: retained.id, id: ids.credit, expected_updated_at: 5 });
  const base = `/v1/tenants/${tenantId}/orders/${retained.id}`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${base}/booking-items/${lineId}/attend`, { expected_updated_at: 3, fiscal_device_id: deskDevice }],
    ["POST", `${base}/booking-items/${lineId}/no-show`, { expected_updated_at: 4, fiscal_device_id: null }],
    ["POST", `${base}/access/revoke`, { expected_updated_at: 5, line_item_id: "3e956b8d-efc3-42e6-a5c1-9fb38ea840fa", effective_at: 1_789_000_000_000, reason: "Chargeback" }],
    ["POST", `${base}/resend-receipt`, { id: ids.credit, expected_updated_at: 5 }],
  ]);
  await assert.rejects(async () => api.resendReceipt({ tenant_id: tenantId, order_id: retained.id, id: "receipt", expected_updated_at: 5 }), {
    name: "TypeError",
    message: "The receipt id must be a canonical UUID v4 picked by the app",
  });
  assert.equal(calls.length, 4);
});

test("a refused order change is propagated once, without a retry or a replacement request", async (context) => {
  for (const status of [403, 409, 422]) {
    const calls = recordFetch(context, () => errorResponse(status, "ORDER.REFUSED", "Lifecycle denied"));
    await assert.rejects(client().commerce.order.cancel({ tenant_id: tenantId, order_id: retained.id, expected_updated_at: 1, notify_user: true }), (error) => error.statusCode === status && error.code === "ORDER.REFUSED");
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
  await api.update({ tenant_id: tenantId, id: retained.id, expected_updated_at: 10, contact, blocks });
  await api.correctDeliveryAddress({ tenant_id: tenantId, order_id: retained.id, delivery_group_id: delivery, expected_updated_at: 11, address });
  await api.rescheduleBookingItem({ tenant_id: tenantId, order_id: retained.id, order_booking_item_id: booking, expected_updated_at: 12, starts_at: 1_800_000_000_000, notify_user: false });
  await api.cancelBookingItem({ tenant_id: tenantId, order_id: retained.id, order_booking_item_id: booking, credit_id: ids.credit, expected_updated_at: 13, notify_user: true });
  const base = `/v1/tenants/${tenantId}/orders/${retained.id}`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["PATCH", base, { expected_updated_at: 10, contact, blocks }],
    ["PATCH", `${base}/deliveries/${delivery}/address`, { expected_updated_at: 11, address }],
    ["POST", `${base}/booking-items/${booking}/reschedule`, { expected_updated_at: 12, starts_at: 1_800_000_000_000, notify_user: false }],
    ["POST", `${base}/booking-items/${booking}/cancel`, { credit_id: ids.credit, expected_updated_at: 13, notify_user: true }],
  ]);
});

test("order history retains the actual newly shipped rental quantity", async (context) => {
  const rental = { rental_id: "73d24da5-90db-4139-938a-186a868bbbf0", newly_shipped_quantity: 3 };
  const response = { ...retained, delivery_groups: [{
    id: "28bdfd05-6695-4a15-a6df-0d34147d48ce",
    destination: { type: "delivery", address: { country: "BA" } },
    shipping_method_id: "a190e61c-1e30-4b7f-8a3c-1ca9c67e6057",
    shipping_profile_id: "ba6c50d7-ed46-4fd1-bf80-76c7aac3de4d",
    pricing: { type: "rate", rate_id: "aa785c79-bd77-423a-b405-03c98a81d379" },
    timing: { type: "asap" },
    delivery_estimate: { type: "none" },
    rentals: [rental],
    money: retained.line_items[0].money_runs[0].money,
  }] };
  recordFetch(context, () => response);
  const order = await client().commerce.order.get({ tenant_id: tenantId, id: retained.id });
  assert.deepEqual(order.delivery_groups[0].rentals, [rental]);
  assert.equal("rental_ids" in order.delivery_groups[0], false);
});

test("a booking is answered by staff with the Order version, by the buyer with the visit's start, and by a reminder link with its token alone", async (context) => {
  const answered = { order_id: retained.id, order_booking_item_id: ids.line, starts_at: 1_800_000_000_000, response: { type: "coming", at: 2 } };
  const calls = recordFetch(context, (call) => call.path.endsWith("/booking-response") ? answered : retained);
  await client().commerce.order.answerBookingItem({ tenant_id: tenantId, order_id: retained.id, order_booking_item_id: ids.line, expected_updated_at: 14, answer: "change_requested" });
  const shop = createClient({ ...fixedIdFactories, apiUrl: storefrontApiUrl, sessionStorage: signedInStorage() });
  await shop.commerce.order.answerBookingItem({ tenant_id: tenantId, order_id: retained.id, order_booking_item_id: ids.line, starts_at: 1_800_000_000_000, answer: "coming" }, { order_token: factoryOrderToken });
  assert.deepEqual(await shop.commerce.order.answerBookingByLink({ tenant_id: tenantId, token: "v1.booking/answer+token=", answer: "coming" }), answered);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/tenants/${tenantId}/orders/${retained.id}/booking-items/${ids.line}/response`, { expected_updated_at: 14, answer: "change_requested" }],
    ["POST", `/v1/client/tenants/${tenantId}/orders/${retained.id}/booking-items/${ids.line}/response`, { starts_at: 1_800_000_000_000, answer: "coming" }],
    ["POST", `/v1/client/tenants/${tenantId}/orders/booking-response`, { token: "v1.booking/answer+token=", answer: "coming" }],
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
    await api.stepBookingItem({ tenant_id: tenantId, order_id: retained.id, order_booking_item_id: line, expected_updated_at: version, step, fiscal_device_id: deskDevice });
  }
  await api.stepBookingItem({ tenant_id: tenantId, order_id: retained.id, order_booking_item_id: line, expected_updated_at: 5, step: "attended", fiscal_device_id: deskDevice });
  await api.stepBookingItem({ tenant_id: tenantId, order_id: retained.id, order_booking_item_id: line, expected_updated_at: 6, step: "no_show", fiscal_device_id: null });
  await api.resizeBookingItem({ tenant_id: tenantId, order_id: retained.id, order_booking_item_id: line, expected_updated_at: 7, ends_at: 1_800_000_900_000 });
  await api.rescheduleBookingSeries({ tenant_id: tenantId, order_id: retained.id, order_booking_item_id: line, expected_updated_at: 8, starts_at: 1_800_000_000_000, notify_user: false });
  await api.cancelBookingSeries({ tenant_id: tenantId, order_id: retained.id, order_booking_item_id: line, credit_id: ids.credit, expected_updated_at: 9, notify_user: true });
  const base = `/v1/tenants/${tenantId}/orders/${retained.id}/booking-items/${line}`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${base}/waiting`, { expected_updated_at: 3 }],
    ["POST", `${base}/in-progress`, { expected_updated_at: 4 }],
    ["POST", `${base}/upcoming`, { expected_updated_at: 10 }],
    ["POST", `${base}/attend`, { expected_updated_at: 5, fiscal_device_id: deskDevice }],
    ["POST", `${base}/no-show`, { expected_updated_at: 6, fiscal_device_id: null }],
    ["POST", `${base}/resize`, { expected_updated_at: 7, ends_at: 1_800_000_900_000 }],
    ["POST", `${base}/series/reschedule`, { expected_updated_at: 8, starts_at: 1_800_000_000_000, notify_user: false }],
    ["POST", `${base}/series/cancel`, { credit_id: ids.credit, expected_updated_at: 9, notify_user: true }],
  ]);
  await assert.rejects(
    async () => api.cancelBookingSeries({ tenant_id: tenantId, order_id: retained.id, order_booking_item_id: line, credit_id: "credit", expected_updated_at: 9, notify_user: true }),
    TypeError,
  );
  await assert.rejects(
    async () => api.cancelBookingSeries({ tenant_id: tenantId, order_id: retained.id, order_booking_item_id: line, credit_id: ids.credit, expected_updated_at: 9 }),
    TypeError,
  );
  assert.equal(calls.length, 8);
});

test("an order read keeps each booking line's branch, add-ons, changes and the visit's marks as sent", async (context) => {
  const mark = { actor: { type: "session", identity_id: ids.member, session_id: ids.session }, at: 1_800_000_100_000 };
  const addOn = {
    add_on_id: "4a6c8e0b-2d4f-4b6a-8c0e-2a4c6e8a0b2d",
    booking_offering_id: ids.otherLine,
    booking_service_id: "5b7d9f1c-3e5a-4c7b-9d1f-3b5d7f9b1c3e",
    booking_resource_id: "6c8e0a2d-4f6b-4d8c-8e2a-4c6e8a0c2d4f",
    service_key: "room",
    resource_key: "room-two",
    interval: { from: 1_800_003_600_000, to: 1_800_005_400_000 },
    capacity_intervals: [{ from: 1_800_003_600_000, to: 1_800_005_400_000 }],
    price: { type: "free" },
    form_submission_id: null,
    add_ons: [],
    status: { type: "taken_off", actor: mark.actor, at: 1_800_000_300_000 },
  };
  const change = { type: { type: "add_on_added", add_on_id: addOn.add_on_id }, actor: mark.actor, at: 1_800_000_050_000 };
  const visit = {
    ...orderBookingItems(retained)[0],
    add_ons: [addOn],
    changes: [change],
    status: { type: "confirmed", attendance: { type: "attended", arrived: { type: "marked", ...mark }, started: { type: "none" }, finished: { ...mark, at: 1_800_000_200_000 } } },
  };
  const response = { ...retained, line_items: [...retained.line_items.filter((line) => line.type !== "booking"), visit] };
  recordFetch(context, () => response);
  const order = await client().commerce.order.get({ tenant_id: tenantId, id: retained.id });
  const [first] = orderBookingItems(order);
  assert.equal("booking_type" in first, false);
  assert.equal(first.tenant_location_id, visit.tenant_location_id);
  assert.deepEqual(first.total_interval, visit.total_interval);
  assert.deepEqual(first.add_ons, [addOn]);
  assert.deepEqual(first.changes, [change]);
  assert.deepEqual(first.status.attendance, { type: "attended", arrived: { type: "marked", ...mark }, started: { type: "none" }, finished: { ...mark, at: 1_800_000_200_000 } });
});
