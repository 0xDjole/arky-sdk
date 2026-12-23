import type { createArky, initialize } from "arky-sdk";
import type { CatalogQueryParams, CommercePartyQuery, CompanyPartyQuery, EpochMilliseconds, IndexRecordQuery } from "arky-sdk";
import type { CommercePartyQuery as PublicCommercePartyQuery, CompanyPartyQuery as PublicCompanyPartyQuery } from "arky-sdk/types";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Takes<T, V> = [V] extends [T] ? true : false;
type Refuses<T, V> = [V] extends [T] ? false : true;
type Arky = ReturnType<typeof createArky>;
type Commerce = Arky["commerce"];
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

  Assert<Takes<Parameters<Commerce["accessOffering"]["catalog"]["find"]>[0], { space_id: string; sales_channel_id: string; company_location_id: string }>>,
  Assert<Takes<Parameters<Commerce["catalog"]["getProduct"]>[0], { space_id: string; sales_channel_id: string; id: string; company_location_id: string }>>,
  Assert<Takes<Parameters<Commerce["catalog"]["getProductByKey"]>[0], { space_id: string; sales_channel_id: string; key: string; company_location_id: string }>>,
  Assert<Takes<CatalogQueryParams, { types: "product"[]; company_location_id: string; include_price: true }>>,
  Assert<Refuses<CatalogQueryParams, { sales_channel_id: string }>>,
  Assert<Refuses<CatalogQueryParams, { market_id: string }>>,
  Assert<Refuses<CatalogQueryParams, { tier: string }>>,
  Assert<Refuses<CatalogQueryParams, { language: string }>>,
  Assert<Takes<CatalogQueryParams, { types: "product"[]; records: IndexRecordQuery[]; choices: IndexRecordQuery[] }>>,
  Assert<Takes<Parameters<Commerce["catalog"]["getAccess"]>[0], { space_id: string; sales_channel_id: string; company_location_id: string }>>,
  Assert<Takes<Parameters<Commerce["catalog"]["findProductVariants"]>[0], { space_id: string; sales_channel_id: string; product_id: string; company_location_id: string; include_price: true }>>,
  Assert<Takes<Parameters<Commerce["catalog"]["findProductVariantsByIds"]>[0], { space_id: string; sales_channel_id: string; ids: string[]; company_location_id: string; include_price: true }>>,
  Assert<Takes<Parameters<Commerce["catalog"]["getProductVariantById"]>[0], { space_id: string; sales_channel_id: string; id: string; company_location_id: string; include_price: true }>>,
  Assert<Takes<Parameters<Commerce["catalog"]["getProductVariant"]>[0], { space_id: string; sales_channel_id: string; product_id: string; id: string; company_location_id: string; include_price: true }>>,
  Assert<Takes<Parameters<Commerce["catalog"]["findBookingServicesByIds"]>[0], { space_id: string; sales_channel_id: string; ids: string[]; company_location_id: string; include_price: true }>>,
  Assert<Takes<Parameters<Commerce["catalog"]["getBookingService"]>[0], { space_id: string; sales_channel_id: string; id: string; company_location_id: string }>>,
  Assert<Takes<Parameters<Commerce["catalog"]["getBookingServiceByKey"]>[0], { space_id: string; sales_channel_id: string; key: string; company_location_id: string }>>,
  Assert<Takes<Parameters<Commerce["catalog"]["getBookingServiceAvailability"]>[0], { space_id: string; sales_channel_id: string; booking_service_id: string; location_id: string; from: EpochMilliseconds; to: EpochMilliseconds; company_location_id: string }>>,
  Assert<Takes<Parameters<Commerce["catalog"]["findBookingServiceOfferings"]>[0], { space_id: string; sales_channel_id: string; booking_service_id: string; company_location_id: string; include_price: true }>>,
  Assert<Takes<Parameters<Commerce["catalog"]["getBookingOffering"]>[0], { space_id: string; sales_channel_id: string; id: string; company_location_id: string }>>,
  Assert<Takes<Parameters<Commerce["catalog"]["getBookingResource"]>[0], { space_id: string; sales_channel_id: string; id: string; booking_offering_id: string; company_location_id: string }>>,
  Assert<Takes<Parameters<Commerce["accessOffering"]["catalog"]["get"]>[0], { space_id: string; sales_channel_id: string; id: string; company_location_id: string }>>,
  Assert<Takes<Parameters<Commerce["accessOffering"]["catalog"]["getByKey"]>[0], { space_id: string; sales_channel_id: string; key: string; company_location_id: string }>>,
  Assert<Takes<Parameters<Facade["bookingService"]["getAvailability"]>[0], { booking_service_id: string; location_id: string; from: EpochMilliseconds; to: EpochMilliseconds; company_location_id: string }>>,

  Assert<Refuses<Parameters<Commerce["library"]["getProduct"]>[0], { space_id: string; product_id: string; company_id: string; company_location_id: string }>>,
  Assert<Refuses<Parameters<Commerce["library"]["findAssets"]>[0], { space_id: string; product_id: string; company_id: string; company_location_id: string }>>,
  Assert<Refuses<Parameters<Commerce["library"]["download"]>[0], { space_id: string; product_id: string; media_id: string; reference: string; company_id: string; company_location_id: string }>>,
  Assert<Takes<Parameters<Commerce["library"]["getProduct"]>[0], { space_id: string; product_id: string; company_location_id: string }>>,
  Assert<Takes<Parameters<Commerce["library"]["findAssets"]>[0], { space_id: string; product_id: string; company_location_id: string }>>,
  Assert<Takes<Parameters<Commerce["library"]["download"]>[0], { space_id: string; product_id: string; media_id: string; reference: string; company_location_id: string }>>,
  Assert<Takes<Parameters<Commerce["library"]["download"]>[0], { space_id: string; product_id: string; media_id: string; reference: string; company_id: string }>>,

  Assert<Refuses<Parameters<Commerce["paymentMethod"]["find"]>[0], { space_id: string; identity_id: string; payment_option_id: string }>>,
  Assert<Refuses<Parameters<Commerce["paymentMethod"]["find"]>[0], { space_id: string; company_location_id: string; payment_option_id: string }>>,
  Assert<Refuses<Parameters<Commerce["paymentMethod"]["find"]>[0], { space_id: string; identity_id: string; company_id: string }>>,
  Assert<Refuses<Parameters<Commerce["paymentMethod"]["find"]>[0], { space_id: string; company_id: string; company_location_id: string }>>,
  Assert<Takes<Parameters<Commerce["paymentMethod"]["find"]>[0], { space_id: string; payment_option_id: string; limit: number }>>,
  Assert<Takes<Parameters<Commerce["paymentMethod"]["find"]>[0], { space_id: string; company_location_id: string }>>,
  Assert<Takes<Parameters<Commerce["paymentMethod"]["find"]>[0], { space_id: string }>>,
  Assert<Refuses<Parameters<Facade["paymentMethod"]["find"]>[0], { identity_id: string; company_id: string }>>,
  Assert<Refuses<Parameters<Facade["paymentMethod"]["find"]>[0], BothParties>>,
  Assert<Takes<Parameters<Facade["paymentMethod"]["find"]>[0], { company_id: string; limit: number }>>,

  Assert<Refuses<Parameters<Commerce["minimumProgress"]["get"]>[0], { space_id: string; identity_id: string; company_id: string }>>,
  Assert<Refuses<Parameters<Commerce["minimumProgress"]["get"]>[0], { space_id: string; company_id: string; company_location_id: string }>>,
  Assert<Takes<Parameters<Commerce["minimumProgress"]["get"]>[0], { space_id: string; company_location_id: string }>>,
];
