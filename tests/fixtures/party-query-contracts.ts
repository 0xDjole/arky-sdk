import type { createAdmin } from "arky-sdk/admin";
import type { createClient, initialize } from "arky-sdk/client";
import type { CommercePartyQuery, CompanyPartyQuery, EpochMilliseconds } from "arky-sdk";
import type { CommercePartyQuery as PublicCommercePartyQuery, CompanyPartyQuery as PublicCompanyPartyQuery } from "arky-sdk/types";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Takes<T, V> = [V] extends [T] ? true : false;
type Refuses<T, V> = [V] extends [T] ? false : true;
type Admin = ReturnType<typeof createAdmin>["commerce"];
type Shop = ReturnType<typeof createClient>["commerce"];
type Facade = ReturnType<typeof initialize>["commerce"];
type BothParties = { company_id: string; company_location_id: string };
type LocationOnly = { company_location_id: string };
type CompanyOnly = { company_id: string };

export type PartyQueryContracts = [
  Assert<Equal<CompanyPartyQuery, PublicCompanyPartyQuery>>,
  Assert<Equal<CommercePartyQuery, PublicCommercePartyQuery>>,
  Assert<Equal<keyof CompanyPartyQuery, "company_id" | "company_location_id">>,
  Assert<Equal<keyof CommercePartyQuery, "identity_id" | "company_id" | "company_location_id">>,
  Assert<Refuses<CompanyPartyQuery, BothParties>>,
  Assert<Takes<CompanyPartyQuery, {}>>,
  Assert<Takes<CompanyPartyQuery, CompanyOnly>>,
  Assert<Takes<CompanyPartyQuery, LocationOnly>>,
  Assert<Refuses<CommercePartyQuery, { identity_id: string; company_id: string }>>,
  Assert<Refuses<CommercePartyQuery, { identity_id: string; company_location_id: string }>>,
  Assert<Refuses<CommercePartyQuery, BothParties>>,
  Assert<Takes<CommercePartyQuery, { identity_id: string }>>,

  Assert<Refuses<Parameters<Shop["package"]["find"]>[0], BothParties>>,
  Assert<Refuses<Parameters<Shop["product"]["get"]>[0], { id: string; company_id: string; company_location_id: string }>>,
  Assert<Refuses<Parameters<Shop["product"]["getByKey"]>[0], { key: string; company_id: string; company_location_id: string }>>,
  Assert<Refuses<Parameters<Shop["packageItem"]["find"]>[0], { package_id: string; company_id: string; company_location_id: string }>>,
  Assert<Refuses<Parameters<Shop["packageItem"]["findPrices"]>[0], { package_item_id: string; package_id: string; company_id: string; company_location_id: string }>>,
  Assert<Refuses<Parameters<Shop["packageItem"]["getByParent"]>[0], { item: { type: "product"; product_id: string }; package_id: string; company_id: string; company_location_id: string }>>,
  Assert<Takes<Parameters<Shop["packageItem"]["find"]>[0], { tenant_id: string; sales_channel_id: string; package_id: string; company_location_id: string; include_price: true }>>,
  Assert<Refuses<Parameters<Shop["productVariant"]["get"]>[0], { product_id: string; id: string; company_id: string; company_location_id: string }>>,
  Assert<Refuses<Parameters<Shop["bookingService"]["get"]>[0], { id: string; company_id: string; company_location_id: string }>>,
  Assert<Refuses<Parameters<Shop["bookingService"]["getByKey"]>[0], { key: string; company_id: string; company_location_id: string }>>,
  Assert<Refuses<Parameters<Shop["bookingService"]["getAvailability"]>[0], { booking_service_id: string; tenant_location_id: string; from: EpochMilliseconds; to: EpochMilliseconds; company_id: string; company_location_id: string }>>,
  Assert<Refuses<Parameters<Shop["bookingOffering"]["get"]>[0], { id: string; package_id: string; company_id: string; company_location_id: string }>>,
  Assert<Refuses<Parameters<Shop["bookingResource"]["get"]>[0], { id: string; offering_id: string; package_id: string; company_id: string; company_location_id: string }>>,
  Assert<Refuses<Parameters<Shop["packageOffering"]["get"]>[0], { id: string; package_id: string; company_id: string; company_location_id: string }>>,
  Assert<Refuses<Parameters<Shop["package"]["get"]>[0], { id: string; company_id: string; company_location_id: string }>>,
  Assert<Refuses<Parameters<Shop["package"]["getByKey"]>[0], { key: string; company_id: string; company_location_id: string }>>,
  Assert<Refuses<Parameters<Facade["packageItem"]["find"]>[0], { package_id: string; company_id: string; company_location_id: string }>>,
  Assert<Refuses<Parameters<Facade["bookingService"]["getAvailability"]>[0], { booking_service_id: string; tenant_location_id: string; from: EpochMilliseconds; to: EpochMilliseconds; company_id: string; company_location_id: string }>>,
  Assert<Takes<Parameters<Shop["productVariant"]["get"]>[0], { tenant_id: string; sales_channel_id: string; product_id: string; id: string; package_id: string; company_location_id: string; include_price: true }>>,
  Assert<Takes<Parameters<Shop["bookingService"]["getAvailability"]>[0], { tenant_id: string; sales_channel_id: string; booking_service_id: string; tenant_location_id: string; package_id: string; from: EpochMilliseconds; to: EpochMilliseconds; company_location_id: string }>>,
  Assert<Refuses<Parameters<Admin["package"]["findPurchasable"]>[0], { tenant_id: string; market_id: string; sales_channel_id: string; identity_id: string; company_id: string; company_location_id: string }>>,
  Assert<Takes<Parameters<Admin["package"]["findPurchasable"]>[0], { tenant_id: string; market_id: string; sales_channel_id: string; identity_id: string; company_location_id: string }>>,
  Assert<Takes<Parameters<Admin["package"]["findPurchasable"]>[0], { tenant_id: string; market_id: string; sales_channel_id: string; identity_id: string }>>,

  Assert<Refuses<Parameters<Shop["order"]["find"]>[0], BothParties>>,
  Assert<Takes<Parameters<Shop["order"]["find"]>[0], { tenant_id: string; company_location_id: string; limit: number }>>,

  Assert<Refuses<Parameters<Shop["library"]["find"]>[0], BothParties>>,
  Assert<Refuses<Parameters<Shop["library"]["getProduct"]>[0], { product_id: string; company_id: string; company_location_id: string }>>,
  Assert<Refuses<Parameters<Shop["library"]["findAssets"]>[0], { product_id: string; company_id: string; company_location_id: string }>>,
  Assert<Refuses<Parameters<Shop["library"]["download"]>[0], { product_id: string; media_id: string; reference: string; company_id: string; company_location_id: string }>>,
  Assert<Takes<Parameters<Shop["library"]["find"]>[0], { tenant_id: string }>>,
  Assert<Takes<Parameters<Shop["library"]["find"]>[0], { tenant_id: string; company_id: string }>>,
  Assert<Takes<Parameters<Shop["library"]["getProduct"]>[0], { tenant_id: string; product_id: string; company_location_id: string }>>,
  Assert<Takes<Parameters<Shop["library"]["findAssets"]>[0], { tenant_id: string; product_id: string; company_location_id: string }>>,
  Assert<Takes<Parameters<Shop["library"]["download"]>[0], { tenant_id: string; product_id: string; media_id: string; reference: string; company_location_id: string }>>,
  Assert<Takes<Parameters<Shop["library"]["download"]>[0], { tenant_id: string; product_id: string; media_id: string; reference: string; company_id: string }>>,

  Assert<Refuses<Parameters<Admin["packageMember"]["find"]>[0], { tenant_id: string; identity_id: string; company_id: string }>>,
  Assert<Refuses<Parameters<Admin["packageMember"]["find"]>[0], { tenant_id: string; identity_id: string; company_location_id: string }>>,
  Assert<Refuses<Parameters<Admin["packageMember"]["find"]>[0], { tenant_id: string; company_id: string; company_location_id: string }>>,
  Assert<Takes<Parameters<Admin["packageMember"]["find"]>[0], { tenant_id: string; identity_id: string; package_id: string }>>,
  Assert<Takes<Parameters<Admin["packageMember"]["find"]>[0], { tenant_id: string; company_location_id: string; status: "active" }>>,
  Assert<Takes<Parameters<Admin["packageMember"]["find"]>[0], { tenant_id: string }>>,
  Assert<Refuses<Parameters<Shop["packageMember"]["find"]>[0], BothParties>>,
  Assert<Takes<Parameters<Shop["packageMember"]["find"]>[0], { tenant_id: string; company_location_id: string; status: "active" }>>,

  Assert<Refuses<Parameters<Admin["paymentMethod"]["find"]>[0], { tenant_id: string; identity_id: string; payment_option_id: string }>>,
  Assert<Refuses<Parameters<Admin["paymentMethod"]["find"]>[0], { tenant_id: string; company_location_id: string; payment_option_id: string }>>,
  Assert<Refuses<Parameters<Admin["paymentMethod"]["find"]>[0], { tenant_id: string; identity_id: string; company_id: string }>>,
  Assert<Refuses<Parameters<Admin["paymentMethod"]["find"]>[0], { tenant_id: string; company_id: string; company_location_id: string }>>,
  Assert<Takes<Parameters<Admin["paymentMethod"]["find"]>[0], { tenant_id: string; payment_option_id: string; limit: number }>>,
  Assert<Takes<Parameters<Admin["paymentMethod"]["find"]>[0], { tenant_id: string; company_location_id: string }>>,
  Assert<Takes<Parameters<Admin["paymentMethod"]["find"]>[0], { tenant_id: string }>>,
  Assert<Refuses<Parameters<Shop["paymentMethod"]["find"]>[0], { identity_id: string; company_id: string }>>,
  Assert<Refuses<Parameters<Shop["paymentMethod"]["find"]>[0], BothParties>>,
  Assert<Takes<Parameters<Shop["paymentMethod"]["find"]>[0], { tenant_id: string; company_id: string; limit: number }>>,

  Assert<Refuses<Parameters<Shop["cart"]["findOffers"]>[0], BothParties>>,
  Assert<Refuses<Parameters<Shop["cart"]["findOffers"]>[0], { limit: number }>>,
  Assert<Takes<Parameters<Shop["cart"]["findOffers"]>[0], { tenant_id: string; company_location_id: string; limit: number }>>,
  Assert<Refuses<Parameters<Shop["minimumProgress"]["get"]>[0], { identity_id: string; company_id: string }>>,
  Assert<Refuses<Parameters<Shop["minimumProgress"]["get"]>[0], BothParties>>,
  Assert<Refuses<Parameters<Admin["minimumProgress"]["get"]>[0], { tenant_id: string; company_id: string; company_location_id: string }>>,
  Assert<Takes<Parameters<Admin["minimumProgress"]["get"]>[0], { tenant_id: string; company_location_id: string }>>,
];
