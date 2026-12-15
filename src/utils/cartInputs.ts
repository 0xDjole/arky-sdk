import type { RequestOptions, TransportOptions } from "../types/httpClient";
import type {
  CartBookingLineAddOnInput,
  CartBookingLineAddOnResource,
  CartBookingLineItemInput,
  CartBookingLineResource,
  CartLineItemInput,
  CartProductLineItemInput,
  CartSubscriptionLineItemInput,
  ClientUpdateCartParams,
  FindClientCartOffersParams,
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

function copyAddOnResource(resource: CartBookingLineAddOnResource): CartBookingLineAddOnResource {
  if (typeof resource === "object" && resource !== null) {
    if (resource.type === "any") return { type: "any" };
    if (resource.type === "resource") {
      return { type: "resource", booking_resource_id: requireId(resource.booking_resource_id, "booking resource") };
    }
  }
  throw new TypeError('A booking add-on takes { type: "any" } or { type: "resource", booking_resource_id }');
}

export function copyBookingAddOns(addOns: readonly CartBookingLineAddOnInput[]): CartBookingLineAddOnInput[] {
  if (!Array.isArray(addOns)) throw new TypeError("A booking line names its add_ons as a list, empty when it has none");
  const seen = new Set<string>();
  return addOns.map((addOn) => {
    const booking_service_id = requireId(addOn.booking_service_id, "booking service");
    if (!Number.isSafeInteger(addOn.from) || addOn.from < 0 || addOn.from % 60_000 !== 0) {
      throw new TypeError("A booking service starts a whole number of minutes from its parent");
    }
    const occurrence = [booking_service_id, addOn.from].join("/");
    if (seen.has(occurrence)) throw new TypeError("Select a booked service only once at a given start");
    seen.add(occurrence);
    return {
      booking_service_id,
      from: addOn.from,
      ...(addOn.booking_offering_id != null ? { booking_offering_id: requireId(addOn.booking_offering_id, "booking offering") } : {}),
      resource: copyAddOnResource(addOn.resource),
      ...(addOn.record_id !== undefined ? { record_id: addOn.record_id } : {}),
      add_ons: copyBookingAddOns(addOn.add_ons),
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

export function cartOffersQuery(input: FindClientCartOffersParams): Omit<FindClientCartOffersParams, "tenant_id"> {
  const party =
    "company_id" in input && !("company_location_id" in input)
      ? { company_id: requireId(input.company_id, "company") }
      : "company_location_id" in input && !("company_id" in input)
        ? { company_location_id: requireId(input.company_location_id, "company location") }
        : null;
  if (!party) throw new TypeError("Cart offers are listed for one company or one company location");
  if (input.limit !== undefined && (!Number.isInteger(input.limit) || input.limit < 1 || input.limit > 100)) {
    throw new TypeError("The cart offer page size must be an integer from 1 to 100");
  }
  return {
    ...party,
    ...(input.limit !== undefined ? { limit: input.limit } : {}),
    ...(input.cursor !== undefined && input.cursor !== null ? { cursor: input.cursor } : {}),
  };
}

export function clientCartProduct(item: CartProductLineItemInput): CartProductLineItemInput {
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

export function clientCartBooking(item: CartBookingLineItemInput): CartBookingLineItemInput {
  requireId(item.id, "cart line");
  return {
    id: item.id,
    booking_offering_id: item.booking_offering_id,
    tenant_location_id: requireId(item.tenant_location_id, "tenant location"),
    resource: copyBookingLineResource(item.resource),
    requested_interval: { from: item.requested_interval.from, to: item.requested_interval.to },
    add_ons: copyBookingAddOns(item.add_ons),
    capacity_units: item.capacity_units,
    price: copyPriceRef(item.price),
    ...(item.record_id !== undefined ? { record_id: item.record_id } : {}),
    ...(item.session !== undefined ? { session: copyBookingLineSession(item.session) } : {}),
  };
}

export function clientCartSubscription(item: CartSubscriptionLineItemInput): CartSubscriptionLineItemInput {
  requireId(item.id, "cart line");
  return {
    id: item.id,
    offering_id: item.offering_id,
    plan_id: requireId(item.plan_id, "access plan"),
    access_id: item.access_id,
    target:
      item.target.type === "tenant"
        ? { type: "tenant", target_tenant_id: requireId(item.target.target_tenant_id, "target tenant") }
        : { type: "self_subject" },
    quantity: item.quantity,
    ...(item.minimum_amount != null ? { minimum_amount: item.minimum_amount } : {}),
    choices: item.choices.map(({ entitlement_id, variant_id }) => ({ entitlement_id, variant_id })),
    start: item.start,
    price: copyPriceRef(item.price),
    ...(item.deliveries !== undefined ? { deliveries: item.deliveries } : {}),
  };
}

export function clientCartLineItems(items: readonly CartLineItemInput[]): CartLineItemInput[] {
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
  input: Omit<ClientUpdateCartParams, "tenant_id">,
): Omit<ClientUpdateCartParams, "tenant_id" | "id" | "token"> {
  return {
    expected_updated_at: input.expected_updated_at,
    ...(input.buyer !== undefined ? { buyer: input.buyer } : {}),
    ...(input.market_id !== undefined ? { market_id: input.market_id } : {}),
    ...(input.place_of_sale !== undefined ? { place_of_sale: input.place_of_sale } : {}),
    ...(input.fields !== undefined ? { fields: input.fields } : {}),
    ...(input.line_items !== undefined ? { line_items: clientCartLineItems(input.line_items) } : {}),
    ...(input.delivery_groups !== undefined ? { delivery_groups: input.delivery_groups } : {}),
    ...(input.billing_address !== undefined ? { billing_address: input.billing_address } : {}),
    ...(input.promotion_codes !== undefined ? { promotion_codes: input.promotion_codes } : {}),
  };
}
