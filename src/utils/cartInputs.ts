import type { RequestOptions, TransportOptions } from "../types/httpClient";
import type {
  CartBookingLineAddOnInput,
  CartBookingLineAddOnResource,
  CartBookingLineItemInput,
  CartBookingLineResource,
  CartLineItemInput,
  CartPackageLineItemInput,
  CartProductLineItemInput,
  ClientUpdateCartParams,
  FindClientCartOffersParams,
} from "../types/cart";
import type { BookingLineSession } from "../types/order";
import type { PackagePriceRef } from "../types/package";
import { requireId } from "./ids";

export function copyPackagePriceRef(price: PackagePriceRef): PackagePriceRef {
  if (typeof price !== "object" || price === null) {
    throw new TypeError("A cart line names its exact price: { package_id, package_item_id, price_id }");
  }
  return { package_id: price.package_id, package_item_id: price.package_item_id, price_id: price.price_id };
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
  return addOns.map((addOn) => ({
    add_on_id: requireId(addOn.add_on_id, "booking add-on"),
    resource: copyAddOnResource(addOn.resource),
    ...(addOn.form_submission_id !== undefined ? { form_submission_id: addOn.form_submission_id } : {}),
    add_ons: copyBookingAddOns(addOn.add_ons),
  }));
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
    price: copyPackagePriceRef(item.price),
    ...(item.form_submission_id !== undefined ? { form_submission_id: item.form_submission_id } : {}),
  };
}

export function copyBookingLineSession(session: BookingLineSession): BookingLineSession {
  if (session.type === "none") return { type: "none" };
  return {
    type: "package_session",
    package_member_id: session.package_member_id,
    package_item_id: session.package_item_id,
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
    price: copyPackagePriceRef(item.price),
    ...(item.form_submission_id !== undefined ? { form_submission_id: item.form_submission_id } : {}),
    ...(item.session !== undefined ? { session: copyBookingLineSession(item.session) } : {}),
  };
}

export function clientCartPackage(item: CartPackageLineItemInput): CartPackageLineItemInput {
  requireId(item.id, "cart line");
  return {
    id: item.id,
    package_id: item.package_id,
    target: item.target.type === "tenant_plan"
      ? { type: "tenant_plan", target_tenant_id: requireId(item.target.target_tenant_id, "target tenant") }
      : { type: "commerce" },
    quantity: item.quantity,
    choices: item.choices.map(({ package_item_id, variant_id }) => ({ package_item_id, variant_id })),
    start: item.start,
    price: copyPackagePriceRef(item.price),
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
      case "package":
        return { type: "package", ...clientCartPackage(item) };
      default:
        throw new TypeError("A cart line must be a product, a booking or a package");
    }
  });
}

export function clientCartUpdateBody(
  input: Omit<ClientUpdateCartParams, "tenant_id">,
): Omit<ClientUpdateCartParams, "tenant_id" | "id" | "token"> {
  return {
    expected_updated_at: input.expected_updated_at,
    ...(input.buyer !== undefined ? { buyer: input.buyer } : {}),
    ...(input.package_id !== undefined ? { package_id: input.package_id } : {}),
    ...(input.market_id !== undefined ? { market_id: input.market_id } : {}),
    ...(input.place_of_sale !== undefined ? { place_of_sale: input.place_of_sale } : {}),
    ...(input.blocks !== undefined ? { blocks: input.blocks } : {}),
    ...(input.line_items !== undefined ? { line_items: clientCartLineItems(input.line_items) } : {}),
    ...(input.delivery_groups !== undefined ? { delivery_groups: input.delivery_groups } : {}),
    ...(input.billing_address !== undefined ? { billing_address: input.billing_address } : {}),
    ...(input.promotion_codes !== undefined ? { promotion_codes: input.promotion_codes } : {}),
  };
}
