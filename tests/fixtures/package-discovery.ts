import { createAdmin } from "arky-sdk/admin";
import type {
  AssignPackageMemberParams,
  CommerceParty,
  DeletedResponse,
  Package,
  PackageDetail,
  PackageMember,
  PackageOffering,
  PackageStatus,
  FindPackageMembersParams,
  FindPackageOfferingsParams,
  FindPackagesParams,
  GetPackageByKeyParams,
  PackageChoicePlacement,
  PackageItemsProductChoices,
  PackageMemberCurrent,
  PackageMemberListItem,
  PackageMemberPackageSelf,
  PackageMemberSelfListItem,
  ClientPackageItemPrice,
} from "arky-sdk/types";
import type { createClient } from "arky-sdk/client";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type RequiredField<T, K extends keyof T> = {} extends Pick<T, K> ? false : true;

const tenant_id = "56c82765-4f5a-47e9-bd6d-dba7c6354919";
const admin = createAdmin({ apiUrl: "https://api.example.test", apiToken: "arky_mt_ttttttttttttttttttttttttttttttttttttttttttA" });
const packages: FindPackagesParams = { tenant_id, package_offering_id: "offering", status: { type: "active" }, query: "members", limit: 20, cursor: "opaque" };
const offerings: FindPackageOfferingsParams = { tenant_id, key: "club", sort_field: "updated_at", limit: 20 };
const members: FindPackageMembersParams = { tenant_id, package_id: "package", company_location_id: "location", status: "active", limit: 20 };
const key: GetPackageByKeyParams = { tenant_id, key: "members" };
void admin.commerce.package.find(packages);
void admin.commerce.packageOffering.find(offerings);
void admin.commerce.packageMember.find(members);
const shopPackage: Promise<PackageDetail> = admin.commerce.package.getByKey(key);
const offering: Promise<PackageOffering> = admin.commerce.packageOffering.getByKey(key);
const assigned: Promise<PackageMember> = admin.commerce.packageMember.assign({
  tenant_id,
  id: "e245588f-0542-4bb3-97c8-23de326627d1",
  package_id: "package",
  subject: { type: "company", company_id: "company" },
  target: { type: "commerce" },
  access_end: { type: "never" },
});
void [shopPackage, offering, assigned];

export type PackageDiscoveryContracts = [
  Assert<Equal<keyof FindPackagesParams, "tenant_id" | "query" | "key" | "status" | "type" | "package_offering_id" | "market_id" | "sort_field" | "sort_direction" | "created_at_from" | "created_at_to" | "limit" | "cursor">>,
  Assert<Equal<FindPackagesParams["cursor"], string | null | undefined>>,
  Assert<Equal<FindPackagesParams["status"], PackageStatus | undefined>>,
  Assert<Equal<keyof FindPackageOfferingsParams, "tenant_id" | "key" | "sort_field" | "sort_direction" | "limit" | "cursor">>,
  Assert<Equal<keyof FindPackageMembersParams, "tenant_id" | "ids" | "identity_id" | "company_id" | "company_location_id" | "package_id" | "package_offering_id" | "status" | "renewal_type" | "limit" | "cursor">>,
  Assert<Equal<{ tenant_id: string; ids: string[]; status: "active" } extends FindPackageMembersParams ? true : false, false>>,
  Assert<Equal<keyof AssignPackageMemberParams, "tenant_id" | "id" | "package_id" | "subject" | "target" | "access_end">>,
  Assert<RequiredField<AssignPackageMemberParams, "id">>,
  Assert<RequiredField<AssignPackageMemberParams, "access_end">>,
  Assert<Equal<AssignPackageMemberParams["subject"], CommerceParty>>,
  Assert<Equal<CommerceParty, { type: "identity"; identity_id: string } | { type: "company"; company_id: string } | { type: "company_location"; company_location_id: string }>>,
  Assert<Equal<Awaited<ReturnType<typeof admin.commerce.package.delete>>, Package>>,
  Assert<Equal<Awaited<ReturnType<typeof admin.commerce.packageOffering.delete>>, DeletedResponse>>,
  Assert<Equal<Awaited<ReturnType<typeof admin.commerce.packageMember.assign>>, PackageMember>>,
  Assert<Equal<Awaited<ReturnType<typeof admin.commerce.packageMember.find>>["items"][number], PackageMemberListItem>>,
  Assert<Equal<PackageMemberListItem["first_order_id"], string | null>>,
  Assert<Equal<Awaited<ReturnType<typeof admin.commerce.packageMember.findCurrent>>["items"][number], PackageMemberCurrent>>,
  Assert<Equal<Parameters<typeof admin.commerce.packageMember.findOrders>[0]["sort_direction"], "asc" | "desc" | undefined>>,
  Assert<Equal<Awaited<ReturnType<typeof admin.commerce.package.findByIds>>["items"][number], PackageDetail>>,
  Assert<Equal<Awaited<ReturnType<Shop["commerce"]["packageMember"]["find"]>>["items"][number], PackageMemberSelfListItem>>,
  Assert<Equal<PackageMemberSelfListItem["package"], PackageMemberPackageSelf>>,
  Assert<Equal<Awaited<ReturnType<Shop["commerce"]["package"]["getItemsProductChoices"]>>, PackageItemsProductChoices>>,
  Assert<Equal<ClientPackageItemPrice["content"]["placement"], PackageChoicePlacement>>,
  Assert<Equal<Extract<PackageChoicePlacement, { type: "booking" }>["resources"], { type: "category"; category_id: string } | { type: "ids"; booking_resource_ids: string[] }>>,
];

type Shop = ReturnType<typeof createClient>;
