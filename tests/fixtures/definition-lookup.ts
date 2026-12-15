import type { createAdmin } from "arky-sdk/admin";
import type {
  BookingOffering,
  BookingResource,
  BookingService,
  GetBookingOfferingParams,
  GetBookingResourceByKeyParams,
  GetBookingServiceByKeyParams,
  GetProductByKeyParams,
  ImportProductRow,
  ImportProductItem,
  ImportProductPrice,
  ImportProductPriceFields,
  GetAccessOfferingByKeyParams,
  Product,
  AccessOffering,
  AccessOfferingDetail,
} from "arky-sdk";
import type { GetAccessOfferingByKeyParams as PublicAccessOfferingKey } from "arky-sdk/types";

type Admin = ReturnType<typeof createAdmin>;
type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;

export type ExactDefinitions = [
  Assert<Equal<ImportProductRow["collection_id"], string | null | undefined>>,
  Assert<Equal<ImportProductRow["prices"], ImportProductItem[] | undefined>>,
  Assert<Equal<keyof ImportProductItem, "tier" | "market_id" | "prices">>,
  Assert<Equal<ImportProductItem["prices"], ImportProductPrice[]>>,
  Assert<Equal<ImportProductPrice, { variant_id: string; price: ImportProductPriceFields }>>,
  Assert<Equal<keyof ImportProductPriceFields, "id" | "amount" | "compare_at" | "changes" | "schedule" | "status">>,
  Assert<Equal<Required<ImportProductPriceFields>, ImportProductPriceFields>>,
  Assert<Equal<PublicAccessOfferingKey, GetAccessOfferingByKeyParams>>,
  Assert<Equal<Parameters<Admin["tenant"]["accessOffering"]["getByKey"]>[0], GetAccessOfferingByKeyParams>>,
  Assert<Equal<Awaited<ReturnType<Admin["tenant"]["accessOffering"]["getByKey"]>>, AccessOfferingDetail>>,
  Assert<Missing<Admin["commerce"], "fulfillmentRoutingPolicy">>,
  Assert<Equal<Parameters<Admin["commerce"]["product"]["getByKey"]>[0], GetProductByKeyParams>>,
  Assert<Equal<keyof GetProductByKeyParams, "tenant_id" | "key">>,
  Assert<Equal<Parameters<Admin["commerce"]["bookingService"]["getByKey"]>[0], GetBookingServiceByKeyParams>>,
  Assert<Equal<Parameters<Admin["commerce"]["bookingResource"]["getByKey"]>[0], GetBookingResourceByKeyParams>>,
  Assert<Missing<Admin["commerce"]["bookingOffering"], "getByServiceAndResource">>,
  Assert<Equal<Awaited<ReturnType<Admin["commerce"]["product"]["getByKey"]>>, Product>>,
  Assert<Equal<Awaited<ReturnType<Admin["commerce"]["bookingService"]["getByKey"]>>, BookingService>>,
  Assert<Equal<Awaited<ReturnType<Admin["commerce"]["bookingResource"]["getByKey"]>>, BookingResource>>,
  Assert<Equal<Parameters<Admin["commerce"]["bookingOffering"]["get"]>[0], GetBookingOfferingParams>>,
  Assert<Equal<keyof GetBookingOfferingParams, "tenant_id" | "id">>,
  Assert<Equal<Awaited<ReturnType<Admin["commerce"]["bookingOffering"]["get"]>>, BookingOffering>>,
];
