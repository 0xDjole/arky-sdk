import type {
  Field,
  Package,
  PackageAccessLevel,
  PackageContext,
  GetClientBookingServiceByKeyParams,
  GetClientProductByKeyParams,
  ClientBookingService,
  ClientProduct,
  FindPurchasablePackagesParams,
  FindClientPackagesParams,
  PaginatedResponse,
  ClientPackageChoice,
} from "arky-sdk";
import type { createAdmin } from "arky-sdk/admin";
import type { createClient, initialize } from "arky-sdk/client";
import type { ClientPackageChoice as PublicClientPackage } from "arky-sdk/types";

type AssertTrue<T extends true> = T;
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
type RequiredField<T, K extends keyof T> = {} extends Pick<T, K> ? false : true;
type AdminPackageApi = ReturnType<typeof createAdmin>["commerce"]["package"];
type ClientPackageApi = ReturnType<typeof createClient>["commerce"]["package"];
type FacadePackageApi = ReturnType<typeof initialize>["commerce"]["package"];
type ClientEshop = ReturnType<typeof createClient>["commerce"];
type FacadeEshop = ReturnType<typeof initialize>["commerce"];

const buyer = {
  tenant_id: "5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19",
  market_id: "9c1d5e83-4a27-4f60-b8e2-6d3a0f7c1b94",
  sales_channel_id: "e5a8c2d7-3b91-4f06-9d4e-1c7b6a0f3e28",
  identity_id: "6c1f4e2a-9b37-4d85-a0c6-2e7b9d1f3a58",
};
const user: FindPurchasablePackagesParams = buyer;
const company: FindPurchasablePackagesParams = { ...buyer, company_id: "f581728f-8a86-4598-b27b-ef5ea7636277" };
const location: FindPurchasablePackagesParams = { ...buyer, company_location_id: "8c68fc2e-57b6-44fc-8f9c-6cbd1c76dbcf" };
const anyone: FindClientPackagesParams = {
  tenant_id: buyer.tenant_id,
  sales_channel_id: buyer.sales_channel_id,
};
const storefrontLocation: FindClientPackagesParams = {
  tenant_id: buyer.tenant_id,
  sales_channel_id: buyer.sales_channel_id,
  company_location_id: location.company_location_id,
};

export const buyerPackageValues = [user, company, location, anyone, storefrontLocation];

export type BuyerPackageContracts = [
  AssertTrue<Same<Parameters<AdminPackageApi["findPurchasable"]>[0], FindPurchasablePackagesParams>>,
  AssertTrue<Same<Awaited<ReturnType<AdminPackageApi["findPurchasable"]>>, Package[]>>,
  AssertTrue<Same<Awaited<ReturnType<ClientPackageApi["find"]>>, ClientPackageChoice[]>>,
  AssertTrue<Same<Awaited<ReturnType<FacadePackageApi["find"]>>, ClientPackageChoice[]>>,
  AssertTrue<Same<keyof ClientPackageApi, "find" | "get" | "getByKey" | "getItemsProductChoices" | "getProductChoices" | "joinFree">>,
  AssertTrue<Same<keyof ClientPackageChoice, "id" | "key" | "fields" | "type" | "level">>,
  AssertTrue<Same<ClientPackageChoice["type"]["type"], "commerce" | "tenant_plan">>,
  AssertTrue<Same<ClientPackageChoice["fields"], Field[]>>,
  AssertTrue<Same<ClientPackageChoice["level"], PackageAccessLevel>>,
  AssertTrue<Same<PublicClientPackage, ClientPackageChoice>>,
  AssertTrue<RequiredField<FindPurchasablePackagesParams, "sales_channel_id">>,
  AssertTrue<RequiredField<FindPurchasablePackagesParams, "market_id">>,
  AssertTrue<RequiredField<FindPurchasablePackagesParams, "identity_id">>,
  AssertTrue<Same<keyof FindClientPackagesParams, "tenant_id" | "sales_channel_id" | "market_id" | "language" | "company_id" | "company_location_id">>,
  AssertTrue<Same<Parameters<ClientEshop["product"]["getByKey"]>[0], GetClientProductByKeyParams>>,
  AssertTrue<Same<Awaited<ReturnType<ClientEshop["product"]["getByKey"]>>, ClientProduct>>,
  AssertTrue<Same<Parameters<ClientEshop["bookingService"]["getByKey"]>[0], GetClientBookingServiceByKeyParams>>,
  AssertTrue<Same<Awaited<ReturnType<ClientEshop["bookingService"]["getByKey"]>>, ClientBookingService>>,
  AssertTrue<Same<GetClientProductByKeyParams, PackageContext & { key: string }>>,
  AssertTrue<Same<GetClientBookingServiceByKeyParams, PackageContext & { key: string }>>,
  AssertTrue<RequiredField<GetClientProductByKeyParams, "key">>,
  AssertTrue<Same<Awaited<ReturnType<FacadeEshop["product"]["getByKey"]>>, Awaited<ReturnType<ClientEshop["product"]["getByKey"]>>>>,
  AssertTrue<Same<Awaited<ReturnType<FacadeEshop["bookingService"]["getByKey"]>>, Awaited<ReturnType<ClientEshop["bookingService"]["getByKey"]>>>>,
];
