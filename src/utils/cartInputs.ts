import type { RequestOptions, TransportOptions } from "../types/httpClient";
import type {
  CartBookingLineSupplementInput,
  CartBookingLineSupplementResource,
  CartBookingLineInput,
  CartBookingLineResource,
  CartLineInput,
  CartProductLineInput,
  CartSubscriptionLineInput,
  ClientUpdateCartParams,
} from "../types/cart";
import type { BookingLineSession } from "../types/order";
import type { PriceRef } from "../types/price";
import { requireId } from "./ids";

export function copyPriceRef(price: PriceRef): PriceRef {
  if (typeof price !== "object" || price === null) {
    throw new TypeError("A cart line names its exact price: { price_id }");
  }
  return { price_id: price.price_id };
}

export function copyBookingLineResource(resource: CartBookingLineResource): CartBookingLineResource {
  if (typeof resource === "object" && resource !== null) {
    if (resource.type === "any") return { type: "any" };
    if (resource.type === "resource") {
      return { type: "resource", booking_resource_id: requireId(resource.booking_resource_id, "booking resource") };
    }
  }
  throw new TypeError('A booking line takes { type: "any" } or { type: "resource", booking_resource_id }');
}

function copySupplementResource(resource: CartBookingLineSupplementResource): CartBookingLineSupplementResource {
  if (typeof resource === "object" && resource !== null) {
    if (resource.type === "any") return { type: "any" };
    if (resource.type === "resource") {
      return { type: "resource", booking_resource_id: requireId(resource.booking_resource_id, "booking resource") };
    }
  }
  throw new TypeError('A booking supplement takes { type: "any" } or { type: "resource", booking_resource_id }');
}

export function copyBookingSupplements(supplements: readonly CartBookingLineSupplementInput[]): CartBookingLineSupplementInput[] {
  if (!Array.isArray(supplements)) throw new TypeError("A booking line names its supplements as a list, empty when it has none");
  const seen = new Set<string>();
  return supplements.map((supplement) => {
    const booking_service_id = requireId(supplement.booking_service_id, "booking service");
    if (!Number.isSafeInteger(supplement.from) || supplement.from < 0 || supplement.from % 60_000 !== 0) {
      throw new TypeError("A booking service starts a whole number of minutes from its parent");
    }
    const occurrence = [booking_service_id, supplement.from].join("/");
    if (seen.has(occurrence)) throw new TypeError("Select a booked service only once at a given start");
    seen.add(occurrence);
    return {
      booking_service_id,
      from: supplement.from,
      ...(supplement.booking_offering_id != null ? { booking_offering_id: requireId(supplement.booking_offering_id, "booking offering") } : {}),
      resource: copySupplementResource(supplement.resource),
      ...(supplement.record_id !== undefined ? { record_id: supplement.record_id } : {}),
      supplements: copyBookingSupplements(supplement.supplements),
    };
  });
}

export function refusePerCallMarket(options?: RequestOptions): void {
  if (options?.market !== undefined) {
    throw new TypeError("A cart call uses the client market; pass market_id directly or change it with setContext({ market })");
  }
}

export function cartTokenOptions(options?: RequestOptions, token?: string | null): RequestOptions {
  refusePerCallMarket(options);
  const { params: _params, ...caller } = (options ?? {}) as TransportOptions;
  const headers = Object.fromEntries(
    Object.entries(caller.headers ?? {}).filter(([name]) => name.toLowerCase() !== "x-arky-cart-token"),
  );
  return {
    ...caller,
    headers: { ...headers, ...(token ? { "X-Arky-Cart-Token": token } : {}) },
  };
}

export function clientCartProduct(item: CartProductLineInput): CartProductLineInput {
  requireId(item.id, "cart line");
  return {
    id: item.id,
    variant_id: item.variant_id,
    quantity: item.quantity,
    price: copyPriceRef(item.price),
    ...(item.record_id !== undefined ? { record_id: item.record_id } : {}),
  };
}

export function copyBookingLineSession(session: BookingLineSession): BookingLineSession {
  if (session.type === "none") return { type: "none" };
  return {
    type: "subscription_session",
    grant_id: session.grant_id,
    grant_item_id: session.grant_item_id,
  };
}

export function clientCartBooking(item: CartBookingLineInput): CartBookingLineInput {
  requireId(item.id, "cart line");
  return {
    id: item.id,
    booking_offering_id: item.booking_offering_id,
    location_id: requireId(item.location_id, "space location"),
    resource: copyBookingLineResource(item.resource),
    requested_interval: { from: item.requested_interval.from, to: item.requested_interval.to },
    supplements: copyBookingSupplements(item.supplements),
    capacity_units: item.capacity_units,
    price: copyPriceRef(item.price),
    ...(item.record_id !== undefined ? { record_id: item.record_id } : {}),
    ...(item.session !== undefined ? { session: copyBookingLineSession(item.session) } : {}),
  };
}

export function clientCartSubscription(item: CartSubscriptionLineInput): CartSubscriptionLineInput {
  requireId(item.id, "cart line");
  return {
    id: item.id,
    offering_id: item.offering_id,
    plan_id: requireId(item.plan_id, "access plan"),
    access_id: item.access_id,
    target:
      item.target.type === "space"
        ? { type: "space", target_space_id: requireId(item.target.target_space_id, "target space") }
        : { type: "self_subject" },
    quantity: item.quantity,
    ...(item.minimum_amount != null ? { minimum_amount: item.minimum_amount } : {}),
    choices: item.choices.map(({ access_rule_id, variant_id }) => ({ access_rule_id, variant_id })),
    start: item.start,
    price: copyPriceRef(item.price),
    ...(item.deliveries !== undefined ? { deliveries: item.deliveries } : {}),
  };
}

export function clientCartLines(items: readonly CartLineInput[]): CartLineInput[] {
  return items.map((item) => {
    switch (item.type) {
      case "product":
        return { type: "product", ...clientCartProduct(item) };
      case "booking":
        return { type: "booking", ...clientCartBooking(item) };
      case "subscription":
        return { type: "subscription", ...clientCartSubscription(item) };
      default:
        throw new TypeError("A cart line must be a product, a booking or a subscription");
    }
  });
}

export function clientCartUpdateBody(
  input: Omit<ClientUpdateCartParams, "space_id">,
): Omit<ClientUpdateCartParams, "space_id" | "id" | "token"> {
  return {
    expected_updated_at: input.expected_updated_at,
    ...(input.buyer !== undefined ? { buyer: input.buyer } : {}),
    ...(input.market_id !== undefined ? { market_id: input.market_id } : {}),
    ...(input.place_of_sale !== undefined ? { place_of_sale: input.place_of_sale } : {}),
    ...(input.fields !== undefined ? { fields: input.fields } : {}),
    ...(input.lines !== undefined ? { lines: clientCartLines(input.lines) } : {}),
    ...(input.deliveries !== undefined ? { deliveries: input.deliveries } : {}),
    ...(input.billing_address !== undefined ? { billing_address: input.billing_address } : {}),
    ...(input.promotion_codes !== undefined ? { promotion_codes: input.promotion_codes } : {}),
  };
}
