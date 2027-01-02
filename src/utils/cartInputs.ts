import type { RequestOptions, TransportOptions } from "../types/httpClient";
import type {
  CartBookingSession,
  CartLineInput,
  CartLineTypeInput,
  StorefrontCartLineInput,
  StorefrontCartLineTypeInput,
  StorefrontUpdateCartParams,
} from "../types/cart";
import type { BookingPick, BookingResourcePick } from "../types/product";
import { requireId } from "./ids";

function requireOnePickPerRule(picks: readonly { rule_id: string }[]): void {
  if (!Array.isArray(picks)) {
    throw new TypeError("A booking names its picks as a list, empty when it has none");
  }
  if (new Set(picks.map((pick) => pick.rule_id)).size !== picks.length) {
    throw new TypeError("Each rule of a booking offering takes one pick");
  }
}

function copyResourcePicks(picks: readonly BookingResourcePick[]): BookingResourcePick[] {
  requireOnePickPerRule(picks);
  return picks.map((pick) => ({
    rule_id: requireId(pick.rule_id, "booking offering rule"),
    booking_resource_id: requireId(pick.booking_resource_id, "booking resource"),
  }));
}

export function copyBookingPicks(picks: readonly BookingPick[]): BookingPick[] {
  requireOnePickPerRule(picks);
  return picks.map((pick): BookingPick => {
    const rule_id = requireId(pick.rule_id, "booking offering rule");
    switch (pick.type) {
      case "resource":
        return {
          type: "resource",
          rule_id,
          booking_resource_id: requireId(pick.booking_resource_id, "booking resource"),
        };
      case "offering":
        return {
          type: "offering",
          rule_id,
          booking_offering_id: requireId(pick.booking_offering_id, "booking offering"),
          resources: copyResourcePicks(pick.resources),
        };
      default:
        throw new TypeError("A booking pick names a resource or an offering");
    }
  });
}

export function copyBookingSession(session: CartBookingSession): CartBookingSession {
  if (session.type === "none") return { type: "none" };
  return { type: "from_grant", grant_id: session.grant_id, grant_item_id: session.grant_item_id };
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

function clientCartLineType(type: CartLineTypeInput | StorefrontCartLineTypeInput): StorefrontCartLineTypeInput {
  switch (type.type) {
    case "product":
      return {
        type: "product",
        price_id: requireId(type.price_id, "price"),
        variant_id: type.variant_id,
        quantity: type.quantity,
      };
    case "booking":
      return {
        type: "booking",
        price_id: requireId(type.price_id, "price"),
        booking_offering_id: type.booking_offering_id,
        location_id: requireId(type.location_id, "space location"),
        requested_interval: { from: type.requested_interval.from, to: type.requested_interval.to },
        guests: type.guests,
        picks: copyBookingPicks(type.picks),
        pass_session: copyBookingSession(type.pass_session),
      };
    case "subscription":
      if (type.start.type === "amend") {
        throw new TypeError("Amending a subscription from the storefront is not allowed");
      }
      return {
        type: "subscription",
        price_id: requireId(type.price_id, "price"),
        access_plan_id: requireId(type.access_plan_id, "access plan"),
        target:
          type.target.type === "space"
            ? { type: "space", space_id: requireId(type.target.space_id, "target space") }
            : { type: "self_party" },
        quantity: type.quantity,
        minimum: type.minimum,
        choices: type.choices.map(({ access_rule_id, variant_id }) => ({ access_rule_id, variant_id })),
        start: type.start,
        deliveries: type.deliveries,
      };
    default:
      throw new TypeError("A cart line must be a product, a booking or a subscription");
  }
}

export function clientCartLine(line: CartLineInput | StorefrontCartLineInput): StorefrontCartLineInput {
  return {
    id: requireId(line.id, "cart line"),
    record_ids: [...line.record_ids],
    type: clientCartLineType(line.type),
  };
}

export function clientCartUpdateBody(
  input: Omit<StorefrontUpdateCartParams, "space_id">,
): Omit<StorefrontUpdateCartParams, "space_id" | "id" | "token"> {
  return {
    expected_updated_at: input.expected_updated_at,
    ...(input.party !== undefined ? { party: input.party } : {}),
    ...(input.market_id !== undefined ? { market_id: input.market_id } : {}),
    ...(input.place_of_sale !== undefined ? { place_of_sale: input.place_of_sale } : {}),
    ...(input.contact !== undefined ? { contact: input.contact } : {}),
    ...(input.lines !== undefined ? { lines: input.lines.map(clientCartLine) } : {}),
    ...(input.deliveries !== undefined ? { deliveries: input.deliveries } : {}),
    ...(input.billing_address !== undefined ? { billing_address: input.billing_address } : {}),
    ...(input.promotion_codes !== undefined ? { promotion_codes: input.promotion_codes } : {}),
  };
}
