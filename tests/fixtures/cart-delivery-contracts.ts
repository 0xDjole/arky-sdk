import type {
  CartPackageDeliveries,
  CartPackageDelivery,
  CartDeliveryDestination,
  PackageDeliveryChoice,
  PackageDeliveryChoices,
  PackageDeliveryOffer,
  PackageDeliveryOffers,
  PackageOccurrence,
  QuoteCartFutureDeliveriesParams,
  SetCartFutureDeliveriesParams,
  ClientQuoteCartFutureDeliveriesParams,
  ClientSetCartFutureDeliveriesParams,
  createAdmin,
} from "arky-sdk";
import type { CartDeliveryDestination as PublicDestination, CartPackageDelivery as PublicDelivery, PackageDeliveryOffers as PublicOffers } from "arky-sdk/types";
import type { CartDeliveryDestination as ClientDestination, CartPackageDelivery as ClientDelivery, createClient, initialize } from "arky-sdk/client";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type AdminCart = ReturnType<typeof createAdmin>["commerce"]["cart"];
type ClientCart = ReturnType<typeof createClient>["commerce"]["cart"];
type InitializedCart = ReturnType<ReturnType<typeof initialize>["commerce"]["cart"]>;

export type DeliveryContracts = [
  Assert<Equal<CartDeliveryDestination, PublicDestination>>,
  Assert<Equal<CartDeliveryDestination, ClientDestination>>,
  Assert<Equal<CartPackageDelivery, PublicDelivery>>,
  Assert<Equal<CartPackageDelivery, ClientDelivery>>,
  Assert<Equal<PackageDeliveryOffers, PublicOffers>>,
  Assert<Equal<Parameters<AdminCart["quoteFutureDeliveries"]>[0], QuoteCartFutureDeliveriesParams>>,
  Assert<Equal<Parameters<AdminCart["setFutureDeliveries"]>[0], SetCartFutureDeliveriesParams>>,
  Assert<Equal<Parameters<ClientCart["quoteFutureDeliveries"]>[0], ClientQuoteCartFutureDeliveriesParams>>,
  Assert<Equal<Parameters<ClientCart["setFutureDeliveries"]>[0], ClientSetCartFutureDeliveriesParams>>,
  Assert<Equal<keyof ClientQuoteCartFutureDeliveriesParams, "tenant_id" | "id" | "token" | "market_id" | "language" | "packages">>,
  Assert<Equal<keyof ClientSetCartFutureDeliveriesParams, "tenant_id" | "id" | "token" | "market_id" | "expected_updated_at" | "packages">>,
  Assert<Equal<SetCartFutureDeliveriesParams["packages"], CartPackageDeliveries[]>>,
  Assert<Missing<SetCartFutureDeliveriesParams, "plans">>,
  Assert<Missing<QuoteCartFutureDeliveriesParams, "plans">>,
  Assert<Equal<Parameters<InitializedCart["quoteFutureDeliveries"]>[0]["packages"], PackageDeliveryChoices[]>>,
  Assert<Equal<Parameters<InitializedCart["setFutureDeliveries"]>[0]["packages"], CartPackageDeliveries[]>>,
  Assert<Equal<Awaited<ReturnType<AdminCart["quoteFutureDeliveries"]>>, PackageDeliveryOffers[]>>,
  Assert<Equal<Awaited<ReturnType<ClientCart["quoteFutureDeliveries"]>>, PackageDeliveryOffers[]>>,
  Assert<Equal<QuoteCartFutureDeliveriesParams["language"], string>>,
  Assert<Equal<ClientQuoteCartFutureDeliveriesParams["language"], string | undefined>>,
  Assert<Equal<PackageDeliveryChoices["deliveries"], PackageDeliveryChoice[]>>,
  Assert<Equal<keyof PackageDeliveryChoice, "id" | "package_item_ids" | "destination">>,
  Assert<Equal<keyof CartPackageDelivery, "id" | "package_item_ids" | "destination" | "shipping">>,
  Assert<Equal<PackageDeliveryOffers["deliveries"], PackageDeliveryOffer[]>>,
  Assert<Equal<PackageDeliveryOffers["occurrence"], PackageOccurrence>>,
  Assert<Missing<AdminCart, "acceptFutureDeliveries">>,
];
