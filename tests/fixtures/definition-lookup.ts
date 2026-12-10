import type { createAdmin } from "arky-sdk/admin";
import type {
  BookingOffering,
  BookingResource,
  BookingService,
  GetBookingOfferingParams,
  GetBookingResourceByKeyParams,
  GetBookingServiceByKeyParams,
  GetProductByKeyParams,
  GetRoleGroupByKeyParams,
  Product,
  RoleGroup,
} from "arky-sdk";
import type { GetRoleGroupByKeyParams as PublicRoleGroupKey } from "arky-sdk/types";

type Admin = ReturnType<typeof createAdmin>;
type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;

export type ExactDefinitions = [
  Assert<Equal<PublicRoleGroupKey, GetRoleGroupByKeyParams>>,
  Assert<Equal<Parameters<Admin["tenant"]["roleGroup"]["getByKey"]>[0], GetRoleGroupByKeyParams>>,
  Assert<Equal<Awaited<ReturnType<Admin["tenant"]["roleGroup"]["getByKey"]>>, RoleGroup>>,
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
