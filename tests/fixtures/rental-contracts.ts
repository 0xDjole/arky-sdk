import { createArky, epochMilliseconds, initialize } from "arky-sdk";
import type {
  ActOnRentalParams,
  UserRental,
  UserRentalStatus,
  EpochMilliseconds,
  FindUserRentalsParams,
  FindInventoryUnitsParams,
  FindRentalsByIdsParams,
  FindRentalsParams,
  FulfillmentLineType,
  FulfillmentType,
  GetRentalParams,
  InventoryUnit,
  InventoryUnitStatus,
  PostalAddressInput,
  ProductReference,
  Rental,
  RentalCommand,
  RentalDetail,
  RentalEndCause,
  RentalIssueStatus,
  RentalListItem,
  UserRentalUnit,
  RentalReplacement,
  RentalReplacementMethod,
  RentalReturnState,
  RentalStatus,
  RentalTerms,
  When,
  PaginatedResponse,
} from "arky-sdk";
import type { UserRental as PublicUserRental, Rental as PublicRental, RentalDetail as PublicDetail } from "arky-sdk/types";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type RequiredField<T, K extends keyof T> = {} extends Pick<T, K> ? false : true;
type Arky = ReturnType<typeof createArky>["commerce"];
type RentalApi = Arky["rental"];
type BuyerRentals = ReturnType<typeof initialize>["commerce"]["rental"];
type Action<T extends RentalCommand["type"]> = Extract<RentalCommand, { type: T }>;
type EndingManual = Extract<RentalStatus, { type: "ending_by_space" }>;
type EndingPlatform = Extract<RentalStatus, { type: "ending_by_platform" }>;
type Withdrawn = Extract<RentalStatus, { type: "withdrawn" }>;
type BuyerWithdrawn = Extract<UserRentalStatus, { type: "withdrawn" }>;

export type RentalContract = [
  Assert<Equal<Rental, PublicRental>>,
  Assert<Equal<RentalDetail, PublicDetail>>,
  Assert<Equal<keyof Rental, "id" | "space_id" | "grant_id" | "origin_order_id" | "grant_version_id" | "variant_id" | "status" | "created_at" | "updated_at">>,
  Assert<Equal<Extract<RentalReturnState, { type: "missing" }>, { type: "missing" }>>,
  Assert<Equal<keyof FindRentalsParams, "space_id" | "ids" | "grant_ids" | "company_id" | "company_location_id" | "status" | "sort_field" | "sort_direction" | "limit" | "cursor">>,
  Assert<Equal<FindRentalsParams["grant_ids"], string[] | undefined>>,
  Assert<Equal<{ space_id: string; ids: string[]; status: "active" } extends FindRentalsParams ? true : false, false>>,
  Assert<Equal<RentalListItem, Rental & { product: ProductReference | null; variant_sku: string | null; units: UserRentalUnit[] }>>,
  Assert<Equal<UserRental["grant_id"], string>>,
  Assert<Missing<UserRental, "grant_item_id">>,
  Assert<Equal<Extract<UserRentalStatus, { type: "active" }>, { type: "active" }>>,
  Assert<Equal<UserRental, PublicUserRental>>,
  Assert<Equal<UserRental["product"], ProductReference | null>>,
  Assert<Equal<UserRental["product_key"], string>>,
  Assert<Equal<ProductReference, { id: string; key: string }>>,
  Assert<Missing<Rental, "product">>,
  Assert<Missing<RentalTerms, "product">>,
  Assert<Missing<Rental, "product_id" | "quantity" | "inventory_item_id">>,
  Assert<Equal<RentalStatus["type"], "waiting" | "active" | "ending_by_space" | "ending_by_platform" | "closed_by_space" | "closed_by_platform" | "withdrawn">>,
  Assert<Equal<keyof Extract<RentalStatus, { type: "closed_by_space" }>, "type" | "requested_at" | "reason" | "closed_at">>,
  Assert<Equal<keyof Extract<RentalStatus, { type: "closed_by_platform" }>, "type" | "requested_at" | "cause" | "closed_at">>,
  Assert<Equal<Extract<RentalStatus, { type: "waiting" }>, { type: "waiting" }>>,
  Assert<Equal<Extract<RentalStatus, { type: "active" }>, { type: "active" }>>,
  Assert<Equal<keyof Withdrawn, "type" | "withdrawn_at">>,
  Assert<Equal<Withdrawn["withdrawn_at"], EpochMilliseconds>>,
  Assert<Equal<FindRentalsParams["status"], RentalStatus["type"] | undefined>>,
  Assert<Equal<keyof EndingManual, "type" | "requested_at" | "reason" | "return_due">>,
  Assert<Equal<EndingManual["return_due"], When>>,
  Assert<Missing<EndingManual, "actor">>,
  Assert<Equal<keyof EndingPlatform, "type" | "requested_at" | "cause" | "return_due">>,
  Assert<Equal<EndingPlatform["cause"], RentalEndCause>>,
  Assert<Equal<RentalEndCause, { type: "access_changed" } | { type: "purchase_cancelled" } | { type: "subscription_ended" }>>,
  Assert<Equal<keyof RentalTerms, "product_id" | "variant_id" | "inventory_item_id" | "product_key" | "variant_sku">>,
  Assert<Equal<keyof RentalDetail, "rental" | "terms" | "product" | "units">>,
  Assert<Equal<RentalDetail["product"], ProductReference | null>>,
  Assert<Equal<RentalDetail["units"], UserRentalUnit[]>>,
  Assert<Equal<RentalCommand["type"], "request_replacement" | "end" | "set_return_due" | "resume" | "cancel_issue">>,
  Assert<Equal<Action<"request_replacement">["replacement"], RentalReplacement>>,
  Assert<Equal<keyof Action<"request_replacement">, "type" | "fulfillment_id" | "fulfillment_line_id" | "replacement" | "location_id" | "method">>,
  Assert<Equal<Action<"cancel_issue">, { type: "cancel_issue"; fulfillment_id: string; fulfillment_line_id: string }>>,
  Assert<Equal<Action<"request_replacement">["method"], RentalReplacementMethod>>,
  Assert<Equal<RentalReplacementMethod, { type: "delivery"; destination: PostalAddressInput } | { type: "pickup" }>>,
  Assert<RequiredField<Action<"end">, "return_due">>,
  Assert<Equal<Action<"end">["return_due"], When>>,
  Assert<Equal<keyof Action<"resume">, "type">>,
  Assert<Equal<keyof RentalApi, "find" | "findByIds" | "get" | "execute">>,
  Assert<Equal<Parameters<RentalApi["findByIds"]>[0], FindRentalsByIdsParams>>,
  Assert<Equal<Awaited<ReturnType<RentalApi["findByIds"]>>, PaginatedResponse<RentalListItem>>>,
  Assert<Missing<RentalApi, "query">>,
  Assert<Equal<Parameters<RentalApi["get"]>[0], GetRentalParams>>,
  Assert<Equal<Awaited<ReturnType<RentalApi["get"]>>, RentalDetail>>,
  Assert<Equal<Parameters<RentalApi["execute"]>[0], ActOnRentalParams>>,
  Assert<Equal<keyof ActOnRentalParams, "space_id" | "id" | "expected_updated_at" | "command">>,
  Assert<Equal<ActOnRentalParams["command"], RentalCommand>>,
  Assert<Missing<ActOnRentalParams, "request_id" | "action" | "type">>,
  Assert<Equal<Awaited<ReturnType<RentalApi["execute"]>>, Rental>>,
  Assert<Equal<keyof BuyerRentals, "find" | "get">>,
  Assert<Equal<FindUserRentalsParams["grant_ids"], string[] | undefined>>,
  Assert<Equal<{ limit: number } extends FindUserRentalsParams ? true : false, false>>,
  Assert<Equal<{ space_id: string; company_location_id: string; limit: number } extends FindUserRentalsParams ? true : false, true>>,
  Assert<Equal<{ space_id: string; grant_ids: string[] } extends FindUserRentalsParams ? true : false, true>>,
  Assert<Missing<FindUserRentalsParams, "subscription_id" | "package_member_id" | "package_member_ids">>,
  Assert<Equal<Awaited<ReturnType<BuyerRentals["get"]>>, UserRental>>,
  Assert<Equal<Awaited<ReturnType<BuyerRentals["find"]>>, PaginatedResponse<UserRental>>>,
  Assert<Equal<{ index: string; grant_ids: string[]; status: "active" } extends Parameters<BuyerRentals["find"]>[0] ? true : false, true>>,
  Assert<Equal<{ index: string; company_id: string } extends Parameters<BuyerRentals["find"]>[0] ? true : false, true>>,
  Assert<Equal<{ index: string; limit: number } extends Parameters<BuyerRentals["find"]>[0] ? true : false, false>>,
  Assert<Equal<UserRentalStatus["type"], "waiting" | "active" | "ending" | "closed" | "withdrawn">>,
  Assert<Equal<Extract<UserRentalStatus, { type: "waiting" }>, { type: "waiting" }>>,
  Assert<Equal<keyof BuyerWithdrawn, "type" | "withdrawn_at">>,
  Assert<Equal<BuyerWithdrawn["withdrawn_at"], EpochMilliseconds>>,
  Assert<Missing<Extract<UserRentalStatus, { type: "ending" }>, "actor" | "reason">>,
];

export type RentalWorkContract = [
  Assert<Equal<Extract<FulfillmentLineType, { type: "rental_issue" }>, { type: "rental_issue"; rental_id: string; status: RentalIssueStatus }>>,
  Assert<Equal<FulfillmentType["type"], "automatic_delivery" | "manual_delivery" | "pickup" | "replacement_delivery" | "replacement_pickup">>,
  Assert<Equal<Extract<FulfillmentType, { type: "replacement_delivery" }>, { type: "replacement_delivery"; predecessor_fulfillment_line_id: string; overlap_authorized: boolean; destination: import("arky-sdk").FulfillmentDestination; trackings: import("arky-sdk").Tracking[] }>>,
  Assert<Equal<Extract<FulfillmentType, { type: "replacement_pickup" }>, { type: "replacement_pickup"; predecessor_fulfillment_line_id: string; overlap_authorized: boolean }>>,
  Assert<Equal<InventoryUnit["status"], InventoryUnitStatus>>,
  Assert<Equal<FindInventoryUnitsParams["rental_id"], string | undefined>>,
];

const ending: RentalCommand = { type: "end", reason: "User ended the agreement", return_due: { type: "never" } };
const replacement: RentalCommand = {
  type: "request_replacement",
  fulfillment_id: "7f3c1a85-4e29-4b60-a1d7-9c2e5b8f0a36",
  fulfillment_line_id: "2d8e4b61-9a37-4c05-8f1e-6b3d0a7c5e92",
  replacement: { predecessor_fulfillment_line_id: "delivered-line", overlap_authorized: false },
  location_id: "location",
  method: { type: "pickup" },
};
const waiting: RentalStatus = { type: "waiting" };
const memberEnded: RentalStatus = { type: "ending_by_platform", requested_at: epochMilliseconds(1_700_000_000_000), cause: { type: "subscription_ended" }, return_due: { type: "never" } };
const withdrawn: UserRentalStatus = { type: "withdrawn", withdrawn_at: epochMilliseconds(1_700_000_000_000) };
const waitingList: FindRentalsParams = { space_id: "6c1e9a47-2b58-4d93-8f0a-3e7b5d2c9f14", status: "waiting" };
void [ending, replacement, waiting, memberEnded, withdrawn, waitingList];
