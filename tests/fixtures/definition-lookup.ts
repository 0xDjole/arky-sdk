import type {
  createArky,
  BookingOffering,
  BookingResource,
  BookingService,
  GetBookingOfferingByKeyParams,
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
  AccessOfferingDetail,
} from "arky-sdk";
import type { GetAccessOfferingByKeyParams as PublicAccessOfferingKey } from "arky-sdk/types";

type Arky = ReturnType<typeof createArky>;
type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;

export type ExactDefinitions = [
  Assert<Missing<ImportProductRow, "collection_id" | "fields" | "records" | "slugs">>,
  Assert<Equal<ImportProductRow["key"], string>>,
  Assert<Equal<ImportProductRow["prices"], ImportProductItem[] | undefined>>,
  Assert<Equal<keyof ImportProductItem, "price_list_id" | "market_id" | "prices">>,
  Assert<Equal<ImportProductItem["prices"], ImportProductPrice[]>>,
  Assert<Equal<ImportProductPrice, { variant_id: string; price: ImportProductPriceFields }>>,
  Assert<Equal<keyof ImportProductPriceFields, "id" | "amount" | "compare_at" | "changes" | "schedule" | "status">>,
  Assert<Equal<Required<ImportProductPriceFields>, ImportProductPriceFields>>,
  Assert<Equal<PublicAccessOfferingKey, GetAccessOfferingByKeyParams>>,
  Assert<Equal<Parameters<Arky["commerce"]["accessOffering"]["getByKey"]>[0], GetAccessOfferingByKeyParams>>,
  Assert<Equal<Awaited<ReturnType<Arky["commerce"]["accessOffering"]["getByKey"]>>, AccessOfferingDetail>>,
  Assert<Missing<Arky["commerce"], "fulfillmentRoutingPolicy">>,
  Assert<Equal<Parameters<Arky["commerce"]["product"]["getByKey"]>[0], GetProductByKeyParams>>,
  Assert<Equal<keyof GetProductByKeyParams, "space_id" | "key">>,
  Assert<Equal<Parameters<Arky["commerce"]["bookingService"]["getByKey"]>[0], GetBookingServiceByKeyParams>>,
  Assert<Equal<Parameters<Arky["commerce"]["bookingResource"]["getByKey"]>[0], GetBookingResourceByKeyParams>>,
  Assert<Missing<Arky["commerce"]["bookingOffering"], "getByServiceAndResource">>,
  Assert<Equal<Awaited<ReturnType<Arky["commerce"]["product"]["getByKey"]>>, Product>>,
  Assert<Equal<Awaited<ReturnType<Arky["commerce"]["bookingService"]["getByKey"]>>, BookingService>>,
  Assert<Equal<Awaited<ReturnType<Arky["commerce"]["bookingResource"]["getByKey"]>>, BookingResource>>,
  Assert<Equal<Parameters<Arky["commerce"]["bookingOffering"]["get"]>[0], GetBookingOfferingParams>>,
  Assert<Equal<keyof GetBookingOfferingParams, "space_id" | "id">>,
  Assert<Equal<Parameters<Arky["commerce"]["bookingOffering"]["getByKey"]>[0], GetBookingOfferingByKeyParams>>,
  Assert<Equal<keyof GetBookingOfferingByKeyParams, "space_id" | "key">>,
  Assert<Equal<Awaited<ReturnType<Arky["commerce"]["bookingOffering"]["getByKey"]>>, BookingOffering>>,
  Assert<Equal<Awaited<ReturnType<Arky["commerce"]["bookingOffering"]["get"]>>, BookingOffering>>,
];
