import type { Cart, CartOffer, FindStorefrontCartOffersParams, PaginatedResponse, StorefrontCart, ArkyClient } from "arky-sdk";
import type { FindStorefrontCartOffersParams as PublicParams } from "arky-sdk/types";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type RequiredField<T, K extends keyof T> = {} extends Pick<T, K> ? false : true;
declare const cartFind: ArkyClient["commerce"]["cart"]["find"];

export type CartOfferContracts = [
  Assert<Equal<FindStorefrontCartOffersParams, PublicParams>>,
  Assert<Equal<Parameters<ArkyClient["commerce"]["cart"]["findOffers"]>[0], FindStorefrontCartOffersParams>>,
  Assert<Equal<Awaited<ReturnType<ArkyClient["commerce"]["cart"]["findOffers"]>>, PaginatedResponse<StorefrontCart>>>,
  Assert<Equal<Awaited<ReturnType<typeof cartFind>>, PaginatedResponse<Cart>>>,
  Assert<Equal<FindStorefrontCartOffersParams, ({ company_id: string; company_location_id?: never } | { company_id?: never; company_location_id: string }) & { space_id: string; limit?: number; cursor?: string | null }>>,
  Assert<Equal<keyof FindStorefrontCartOffersParams, "space_id" | "company_id" | "company_location_id" | "limit" | "cursor">>,
  Assert<RequiredField<Extract<FindStorefrontCartOffersParams, { company_id: string }>, "company_id">>,
  Assert<RequiredField<Extract<FindStorefrontCartOffersParams, { company_location_id: string }>, "company_location_id">>,
  Assert<Missing<Extract<FindStorefrontCartOffersParams, { company_id: string }>, "identity_id" | "market_id" | "sales_channel_id" | "token">>,
  Assert<Missing<Extract<FindStorefrontCartOffersParams, { company_location_id: string }>, "identity_id" | "market_id" | "sales_channel_id" | "token">>,
  Assert<Missing<ArkyClient["commerce"]["cart"], "prepared">>,
  Assert<Equal<Cart["offer"], CartOffer>>,
  Assert<Equal<PaginatedResponse<Cart>["cursor"], string | null>>,
];
