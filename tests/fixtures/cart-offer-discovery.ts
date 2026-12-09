import type { Cart, CartOffer, FindClientCartOffersParams, PaginatedResponse, ClientCart, ArkyClient } from "arky-sdk";
import type { FindClientCartOffersParams as PublicParams } from "arky-sdk/types";
import type { FindClientCartOffersParams as ClientParams } from "arky-sdk/client";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type RequiredField<T, K extends keyof T> = {} extends Pick<T, K> ? false : true;

export type CartOfferContracts = [
  Assert<Equal<FindClientCartOffersParams, PublicParams>>,
  Assert<Equal<FindClientCartOffersParams, ClientParams>>,
  Assert<Equal<Parameters<ArkyClient["commerce"]["cart"]["findOffers"]>[0], FindClientCartOffersParams>>,
  Assert<Equal<Awaited<ReturnType<ArkyClient["commerce"]["cart"]["findOffers"]>>, PaginatedResponse<ClientCart>>>,
  Assert<Equal<FindClientCartOffersParams, ({ company_id: string; company_location_id?: never } | { company_id?: never; company_location_id: string }) & { tenant_id: string; limit?: number; cursor?: string | null }>>,
  Assert<Equal<keyof FindClientCartOffersParams, "tenant_id" | "company_id" | "company_location_id" | "limit" | "cursor">>,
  Assert<RequiredField<Extract<FindClientCartOffersParams, { company_id: string }>, "company_id">>,
  Assert<RequiredField<Extract<FindClientCartOffersParams, { company_location_id: string }>, "company_location_id">>,
  Assert<Missing<Extract<FindClientCartOffersParams, { company_id: string }>, "identity_id" | "market_id" | "sales_channel_id" | "token">>,
  Assert<Missing<Extract<FindClientCartOffersParams, { company_location_id: string }>, "identity_id" | "market_id" | "sales_channel_id" | "token">>,
  Assert<Missing<ArkyClient["commerce"]["cart"], "prepared">>,
  Assert<Equal<Cart["offer"], CartOffer>>,
  Assert<Equal<PaginatedResponse<Cart>["cursor"], string | null>>,
];
