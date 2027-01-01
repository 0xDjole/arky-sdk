import type {
  CartSubscriptionDeliveries,
  CartSubscriptionDelivery,
  CartDeliveryDestination,
  SubscriptionDeliveryChoice,
  SubscriptionDeliveryChoices,
  SubscriptionDeliveryOffer,
  SubscriptionDeliveryOffers,
  SubscriptionOccurrence,
  QuoteCartFutureDeliveriesParams,
  SetCartFutureDeliveriesParams,
  StorefrontQuoteCartFutureDeliveriesParams,
  StorefrontSetCartFutureDeliveriesParams,
  createArky,
  initialize,
} from "arky-sdk";
import type { CartDeliveryDestination as PublicDestination, CartSubscriptionDelivery as PublicDelivery, SubscriptionDeliveryOffers as PublicOffers } from "arky-sdk/types";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type CartApi = ReturnType<typeof createArky>["commerce"]["cart"];
type InitializedCart = ReturnType<ReturnType<typeof initialize>["commerce"]["cart"]>;

export type DeliveryContracts = [
  Assert<Equal<CartDeliveryDestination, PublicDestination>>,
  Assert<Equal<CartSubscriptionDelivery, PublicDelivery>>,
  Assert<Equal<SubscriptionDeliveryOffers, PublicOffers>>,
  Assert<Equal<Parameters<CartApi["quoteFutureDeliveries"]>[0], StorefrontQuoteCartFutureDeliveriesParams>>,
  Assert<Equal<Parameters<CartApi["setFutureDeliveries"]>[0], StorefrontSetCartFutureDeliveriesParams>>,
  Assert<Equal<keyof StorefrontQuoteCartFutureDeliveriesParams, "space_id" | "id" | "token" | "market_id" | "language" | "subscriptions">>,
  Assert<Equal<keyof StorefrontSetCartFutureDeliveriesParams, "space_id" | "id" | "token" | "market_id" | "expected_updated_at" | "subscriptions">>,
  Assert<Equal<SetCartFutureDeliveriesParams["subscriptions"], CartSubscriptionDeliveries[]>>,
  Assert<Missing<SetCartFutureDeliveriesParams, "plans" | "packages">>,
  Assert<Missing<QuoteCartFutureDeliveriesParams, "plans" | "packages">>,
  Assert<Equal<Parameters<InitializedCart["quoteFutureDeliveries"]>[0]["subscriptions"], SubscriptionDeliveryChoices[]>>,
  Assert<Equal<Parameters<InitializedCart["setFutureDeliveries"]>[0]["subscriptions"], CartSubscriptionDeliveries[]>>,
  Assert<Equal<Awaited<ReturnType<CartApi["quoteFutureDeliveries"]>>, SubscriptionDeliveryOffers[]>>,
  Assert<Equal<Awaited<ReturnType<InitializedCart["quoteFutureDeliveries"]>>, SubscriptionDeliveryOffers[]>>,
  Assert<Equal<QuoteCartFutureDeliveriesParams["language"], string>>,
  Assert<Equal<StorefrontQuoteCartFutureDeliveriesParams["language"], string>>,
  Assert<Equal<SubscriptionDeliveryChoices["deliveries"], SubscriptionDeliveryChoice[]>>,
  Assert<Equal<keyof SubscriptionDeliveryChoice, "id" | "access_rule_ids" | "destination">>,
  Assert<Equal<keyof CartSubscriptionDelivery, "id" | "access_rule_ids" | "destination" | "shipping">>,
  Assert<Equal<SubscriptionDeliveryOffers["deliveries"], SubscriptionDeliveryOffer[]>>,
  Assert<Equal<SubscriptionDeliveryOffers["occurrence"], SubscriptionOccurrence>>,
  Assert<Missing<CartApi, "acceptFutureDeliveries">>,
];
