import { createAdmin } from "arky-sdk/admin";
import type {
  Actor,
  Block,
  PostalAddress,
  PackageMemberDeliveryOptions,
  ClientGetPackageMemberDeliveryOptionsParams,
  ClientGetPackageMemberSwitchDeliveryOptionsParams,
  PackageMember,
  PackageMemberAcceptedTerms,
  PackageMemberSelfAcceptedTerms,
  PackageMemberTermsOrigin,
  PackageMemberSelfTermsOrigin,
  PackageMemberChangeAccess,
  PackageMemberChanges,
  PackageMemberCurrent,
  PackageMemberCurrentSelf,
  PackageMemberSelfPricedTerms,
  Currency,
  PackageMemberProductChoices,
  PackageProductAlternative,
  PackageProductChoices,
  GetClientPackageProductChoicesParams,
  ClientGetPackageMemberProductChoicesParams,
  PackageMemberHistory,
  PackageMemberHistorySelf,
  PackageMemberHistoryType,
  PackageMemberSelfHistoryType,
  PackageMemberTerms,
  PackageMemberTermsDetail,
  PackageMemberTermsDetailSelf,
  PackageMemberPackageSelf,
  PackageMemberTermsSelf,
  PackageMemberSelf,
  FindPackageMembersParams,
  Order,
  PaginatedResponse,
} from "arky-sdk/types";

type Assert<T extends true> = T;
type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;

const tenant_id = "56c82765-4f5a-47e9-bd6d-dba7c6354919";
const admin = createAdmin({
  apiUrl: "https://api.example.test",
  apiToken: "arky_mt_ttttttttttttttttttttttttttttttttttttttttttA",
});
const members: FindPackageMembersParams = {
  tenant_id,
  identity_id: "user",
  package_id: "package",
  package_offering_id: "offering",
  status: "paused",
  limit: 20,
  cursor: "opaque",
};
void admin.commerce.packageMember.find(members);
const current: Promise<PackageMemberCurrent> =
  admin.commerce.packageMember.getCurrent({ tenant_id, id: "member" });
const orders: Promise<PaginatedResponse<Order>> =
  admin.commerce.packageMember.findOrders({
    tenant_id,
    id: "member",
    limit: 20,
  });
const history: Promise<PaginatedResponse<PackageMemberHistory>> =
  admin.commerce.packageMember.findHistory({ tenant_id, id: "member" });
const terms: Promise<PackageMemberTermsDetail> =
  admin.commerce.packageMember.getTerms({
    tenant_id,
    package_member_id: "member",
    terms_id: "terms",
  });
const termsPurchases: Promise<PaginatedResponse<Order>> =
  admin.commerce.packageMember.findTermsPurchaseOrders({
    tenant_id,
    package_member_id: "member",
    terms_id: "terms",
    limit: 2,
    cursor: "next",
  });
void [current, orders, history, terms, termsPurchases];

export type PackageMemberHistoryContracts = [
  Assert<Equal<PackageMemberCurrentSelf["terms"], PackageMemberSelfPricedTerms | null>>,
  Assert<Equal<PackageMemberSelfPricedTerms["currency"], Currency>>,
  Assert<
    Equal<
      PackageMemberCurrent["package_member"],
      PackageMember
    >
  >,
  Assert<
    Equal<
      keyof PackageMemberCurrentSelf,
      "package_member" | "member_terms" | "terms" | "head_terms_id"
    >
  >,
  Assert<
    Equal<
      keyof PackageMemberDeliveryOptions,
      | "package_member"
      | "terms_id"
      | "delivery_id"
      | "language"
      | "currency"
      | "destination"
      | "offers"
    >
  >,
  Assert<
    Equal<
      keyof ClientGetPackageMemberDeliveryOptionsParams,
      | "tenant_id"
      | "id"
      | "expected_updated_at"
      | "terms_id"
      | "delivery_id"
      | "language"
      | "quantity"
      | "choices"
      | "deliveries"
      | "billing_address"
      | "purchase_order"
    >
  >,
  Assert<
    Equal<
      keyof ClientGetPackageMemberSwitchDeliveryOptionsParams,
      | "tenant_id"
      | "id"
      | "expected_updated_at"
      | "terms_id"
      | "delivery_id"
      | "language"
      | "to_package_id"
      | "choices"
      | "price"
      | "deliveries"
    >
  >,
  Assert<
    Equal<
      PackageMemberCurrentSelf["package_member"],
      PackageMemberSelf
    >
  >,
  Assert<
    Equal<
      keyof PackageProductAlternative,
      | "variant_id"
      | "sku"
      | "product_blocks"
      | "variant_blocks"
      | "available"
    >
  >,
  Assert<Equal<PackageProductAlternative["variant_blocks"], Block[]>>,
  Assert<Equal<PackageProductAlternative["product_blocks"], Block[]>>,
  Assert<Missing<PackageProductChoices, "language">>,
  Assert<Missing<PackageMemberProductChoices, "language">>,
  Assert<
    Equal<
      PackageProductChoices["alternatives"],
      PackageProductAlternative[]
    >
  >,
  Assert<
    Equal<
      PackageMemberProductChoices["alternatives"],
      PackageProductAlternative[]
    >
  >,
  Assert<
    Equal<
      keyof ClientGetPackageMemberProductChoicesParams,
      | "tenant_id"
      | "id"
      | "expected_updated_at"
      | "package_item_id"
      | "terms_id"
    >
  >,
  Assert<
    Missing<
      GetClientPackageProductChoicesParams,
      "include_price" | "product_id"
    >
  >,
  Assert<
    Equal<
      keyof PackageMemberCurrent,
      "package_member" | "member_terms" | "terms" | "head_terms_id"
    >
  >,
  Assert<
    Equal<
      PackageMemberCurrent["terms"],
      PackageMemberAcceptedTerms | null
    >
  >,
  Assert<
    Equal<
      PackageMemberCurrent["member_terms"],
      PackageMemberTerms | null
    >
  >,
  Assert<
    Equal<
      keyof PackageMemberAcceptedTerms,
      "package" | "quantity" | "deliveries" | "billing_address" | "purchase_order"
    >
  >,
  Assert<
    Equal<
      keyof PackageMemberSelfAcceptedTerms,
      "package" | "quantity" | "deliveries" | "billing_address" | "purchase_order"
    >
  >,
  Assert<Equal<PackageMemberSelfAcceptedTerms["purchase_order"], { type: "none" } | { type: "number"; number: string }>>,
  Assert<Equal<PackageMemberSelfAcceptedTerms["billing_address"], { type: "none" } | { type: "address"; address: PostalAddress }>>,
  Assert<Equal<PackageMemberTerms["terms"], PackageMemberAcceptedTerms>>,
  Assert<Equal<keyof PackageMemberTerms, "id" | "origin" | "terms" | "schedule" | "actor" | "accepted_at">>,
  Assert<Equal<PackageMemberTermsSelf["terms"], PackageMemberSelfAcceptedTerms>>,
  Assert<Equal<PackageMemberTermsDetail["terms"], PackageMemberAcceptedTerms>>,
  Assert<Equal<PackageMemberTermsDetail["member_terms"], PackageMemberTerms>>,
  Assert<Equal<keyof PackageMemberHistory, "id" | "tenant_id" | "package_member_id" | "type" | "terms" | "created_at">>,
  Assert<Equal<PackageMemberHistory["type"], PackageMemberHistoryType>>,
  Assert<Equal<PackageMemberHistory["terms"], PackageMemberTerms>>,
  Assert<Equal<PackageMemberHistoryType["type"], "renewed" | "replaced" | "withdrawn" | "expired">>,
  Assert<Equal<Extract<PackageMemberHistoryType, { type: "expired" }>, { type: "expired"; reason: string }>>,
  Assert<Equal<Extract<PackageMemberHistoryType, { type: "replaced" }>, { type: "replaced"; next_terms_id: string }>>,
  Assert<Equal<Extract<PackageMemberHistoryType, { type: "withdrawn" }>, { type: "withdrawn"; actor: Actor; reason: string }>>,
  Assert<Equal<PackageMemberHistorySelf["terms"], PackageMemberTermsSelf>>,
  Assert<Equal<Extract<PackageMemberSelfHistoryType, { type: "withdrawn" }>, { type: "withdrawn" }>>,
  Assert<Missing<PackageMemberHistorySelf, "tenant_id">>,
  Assert<Equal<Awaited<ReturnType<ReturnType<typeof createAdmin>["commerce"]["packageMember"]["getChanges"]>>, PackageMemberChanges>>,
  Assert<Equal<keyof PackageMemberChanges, "package_member_id" | "change" | "select_payment_method">>,
  Assert<Equal<PackageMemberChanges["change"], PackageMemberChangeAccess>>,
  Assert<Equal<PackageMemberChanges["select_payment_method"], PackageMemberChangeAccess>>,
  Assert<Equal<PackageMemberChangeAccess, { type: "allowed" } | { type: "forbidden" } | { type: "change_scheduled" }>>,
  Assert<
    Equal<
      PackageMemberTermsOrigin["type"],
      "initial" | "own_terms" | "package_change" | "upgrade" | "amend" | "minimum"
    >
  >,
  Assert<
    Equal<
      Extract<PackageMemberTermsOrigin, { type: "amend" }>,
      { type: "amend"; previous_terms_id: string; reason: string }
    >
  >,
  Assert<Missing<Extract<PackageMemberTermsOrigin, { type: "minimum" }>, "change">>,
  Assert<Equal<PackageMemberSelfTermsOrigin["type"], PackageMemberTermsOrigin["type"]>>,
  Assert<
    Equal<
      Extract<PackageMemberSelfTermsOrigin, { type: "amend" }>,
      { type: "amend"; previous_terms_id: string }
    >
  >,
  Assert<Equal<Extract<PackageMemberSelfTermsOrigin, { type: "initial" }>, { type: "initial" }>>,
  Assert<Missing<Extract<PackageMemberSelfTermsOrigin, { type: "minimum" }>, "reason" | "change">>,
  Assert<
    Equal<
      keyof ReturnType<typeof createAdmin>["commerce"]["packageMember"],
      | "find"
      | "findCurrent"
      | "get"
      | "assign"
      | "getCurrent"
      | "findHistory"
      | "getTerms"
      | "findTermsPurchaseOrders"
      | "findOrders"
      | "getMinimum"
      | "getCalendar"
      | "getChanges"
      | "cancel"
      | "scheduleEnd"
      | "pause"
      | "resume"
      | "skipNext"
      | "selectPaymentMethod"
      | "reviewSwitch"
      | "switch"
      | "reviewMinimum"
      | "changeMinimum"
      | "reviewTerms"
      | "changeTerms"
      | "withdrawTerms"
      | "revoke"
      | "transferMinimum"
    >
  >,
  Assert<
    Equal<
      Extract<
        PackageMemberSelf["status"],
        { type: "paused" }
      >["cause"]["type"],
      "requested" | "renewal_unpaid"
    >
  >,
  Assert<
    Missing<
      Extract<
        Extract<PackageMemberSelf["status"], { type: "paused" }>["cause"],
        { type: "requested" }
      >,
      "actor" | "reason"
    >
  >,
  Assert<
    Equal<
      Extract<
        Extract<PackageMember["status"], { type: "paused" }>["cause"],
        { type: "requested" }
      >["actor"],
      Actor
    >
  >,
  Assert<
    Equal<
      Extract<
        PackageMember["status"],
        { type: "paused" }
      >["cause"]["type"],
      "requested" | "renewal_unpaid"
    >
  >,
  Assert<
    Missing<
      Extract<PackageMember["status"], { type: "blocked" }>,
      "block"
    >
  >,
  Assert<Missing<PackageMemberTermsSelf, "actor">>,
  Assert<
    Equal<
      PackageMemberTermsDetailSelf["member_terms"],
      PackageMemberTermsSelf
    >
  >,
  Assert<
    Equal<
      keyof PackageMemberTermsDetailSelf,
      "member_terms" | "terms" | "package"
    >
  >,
  Assert<
    Equal<
      PackageMemberTermsDetailSelf["package"],
      PackageMemberPackageSelf
    >
  >,
  Assert<
    Equal<PackageMemberPackageSelf, { id: string; key: string; blocks: Block[] }>
  >,
  Assert<Missing<PackageMemberTermsDetail, "package">>,
  Assert<
    Missing<
      ReturnType<typeof createAdmin>["commerce"],
      "subscription"
    >
  >,
];
