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
  ClientQuoteCartFutureDeliveriesParams,
  ClientSetCartFutureDeliveriesParams,
  createAdmin,
} from "arky-sdk";
import type { CartDeliveryDestination as PublicDestination, CartSubscriptionDelivery as PublicDelivery, SubscriptionDeliveryOffers as PublicOffers } from "arky-sdk/types";
import type { CartDeliveryDestination as ClientDestination, CartSubscriptionDelivery as ClientDelivery, createClient, initialize } from "arky-sdk/client";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type AdminCart = ReturnType<typeof createAdmin>["commerce"]["cart"];
type ClientCart = ReturnType<typeof createClient>["commerce"]["cart"];
type InitializedCart = ReturnType<ReturnType<typeof initialize>["commerce"]["cart"]>;

export type DeliveryContracts = [
  Assert<Equal<CartDeliveryDestination, PublicDestination>>,
  Assert<Equal<CartDeliveryDestination, ClientDestination>>,
  Assert<Equal<CartSubscriptionDelivery, PublicDelivery>>,
  Assert<Equal<CartSubscriptionDelivery, ClientDelivery>>,
  Assert<Equal<SubscriptionDeliveryOffers, PublicOffers>>,
  Assert<Equal<Parameters<AdminCart["quoteFutureDeliveries"]>[0], QuoteCartFutureDeliveriesParams>>,
  Assert<Equal<Parameters<AdminCart["setFutureDeliveries"]>[0], SetCartFutureDeliveriesParams>>,
  Assert<Equal<Parameters<ClientCart["quoteFutureDeliveries"]>[0], ClientQuoteCartFutureDeliveriesParams>>,
  Assert<Equal<Parameters<ClientCart["setFutureDeliveries"]>[0], ClientSetCartFutureDeliveriesParams>>,
  Assert<Equal<keyof ClientQuoteCartFutureDeliveriesParams, "tenant_id" | "id" | "token" | "market_id" | "language" | "subscriptions">>,
  Assert<Equal<keyof ClientSetCartFutureDeliveriesParams, "tenant_id" | "id" | "token" | "market_id" | "expected_updated_at" | "subscriptions">>,
  Assert<Equal<SetCartFutureDeliveriesParams["subscriptions"], CartSubscriptionDeliveries[]>>,
  Assert<Missing<SetCartFutureDeliveriesParams, "plans" | "packages">>,
  Assert<Missing<QuoteCartFutureDeliveriesParams, "plans" | "packages">>,
  Assert<Equal<Parameters<InitializedCart["quoteFutureDeliveries"]>[0]["subscriptions"], SubscriptionDeliveryChoices[]>>,
  Assert<Equal<Parameters<InitializedCart["setFutureDeliveries"]>[0]["subscriptions"], CartSubscriptionDeliveries[]>>,
  Assert<Equal<Awaited<ReturnType<AdminCart["quoteFutureDeliveries"]>>, SubscriptionDeliveryOffers[]>>,
  Assert<Equal<Awaited<ReturnType<ClientCart["quoteFutureDeliveries"]>>, SubscriptionDeliveryOffers[]>>,
  Assert<Equal<QuoteCartFutureDeliveriesParams["language"], string>>,
  Assert<Equal<ClientQuoteCartFutureDeliveriesParams["language"], string | undefined>>,
  Assert<Equal<SubscriptionDeliveryChoices["deliveries"], SubscriptionDeliveryChoice[]>>,
  Assert<Equal<keyof SubscriptionDeliveryChoice, "id" | "entitlement_ids" | "destination">>,
  Assert<Equal<keyof CartSubscriptionDelivery, "id" | "entitlement_ids" | "destination" | "shipping">>,
  Assert<Equal<SubscriptionDeliveryOffers["deliveries"], SubscriptionDeliveryOffer[]>>,
  Assert<Equal<SubscriptionDeliveryOffers["occurrence"], SubscriptionOccurrence>>,
  Assert<Missing<AdminCart, "acceptFutureDeliveries">>,
];
