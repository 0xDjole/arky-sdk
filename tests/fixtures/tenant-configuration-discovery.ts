import type {
  createArky,
  FindSalesChannelsParams,
  FindTaxCategoriesParams,
  FindZonesParams,
  SalesChannelStatus,
  TenantRecordByKeyParams,
  GetZoneByKeyParams,
} from "arky-sdk";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Space = ReturnType<typeof createArky>["space"];
type PageKeys = "space_id" | "key" | "sort_field" | "sort_direction" | "limit" | "cursor";

export type TenantDiscoveryContracts = [
  Assert<Equal<keyof FindZonesParams, PageKeys | "market_id">>,
  Assert<Equal<keyof FindTaxCategoriesParams, PageKeys>>,
  Assert<Equal<keyof FindSalesChannelsParams, PageKeys | "status">>,
  Assert<Equal<NonNullable<FindZonesParams["sort_field"]>, "created_at" | "updated_at">>,
  Assert<Equal<NonNullable<FindTaxCategoriesParams["sort_field"]>, "created_at" | "updated_at">>,
  Assert<Equal<NonNullable<FindSalesChannelsParams["sort_field"]>, "created_at" | "updated_at">>,
  Assert<Equal<NonNullable<FindSalesChannelsParams["status"]>, SalesChannelStatus["type"]>>,
  Assert<Equal<Parameters<Space["zone"]["getByKey"]>[0], GetZoneByKeyParams>>,
  Assert<Equal<GetZoneByKeyParams, { space_id: string; market_id: string; key: string }>>,
  Assert<Equal<Parameters<Space["taxCategory"]["getByKey"]>[0], TenantRecordByKeyParams>>,
  Assert<Equal<Parameters<Space["salesChannel"]["getByKey"]>[0], TenantRecordByKeyParams>>,
  Assert<Equal<Awaited<ReturnType<Space["salesChannel"]["delete"]>>, { deleted: true }>>,
];
