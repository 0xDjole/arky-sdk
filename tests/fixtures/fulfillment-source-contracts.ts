import type {
  ActOnFulfillmentJobParams,
  ActOnFulfillmentParams,
  CreateFulfillmentParams,
  FulfillmentCommand,
  FulfillmentExecutionTiming,
  FulfillmentJobCommand,
  FulfillmentJobLineSource,
  FulfillmentJobType,
  FulfillmentLotReference,
  RentalIssueReplacement,
  ShippingFulfillment,
  Tracking,
} from "arky-sdk";
import type { RentalIssueReplacement as PublicReplacement } from "arky-sdk/types";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type RequiredField<T, K extends keyof T> = {} extends Pick<T, K> ? false : true;
type RentalIssue = Extract<FulfillmentJobLineSource, { type: "rental_issue" }>;
type OrderProduct = Extract<FulfillmentJobLineSource, { type: "order_product" }>;
type Replacement = Extract<FulfillmentJobType, { type: "rental_replacement" }>;
type Ready = Extract<FulfillmentCommand, { type: "ready" }>;
type Fulfill = Extract<FulfillmentCommand, { type: "fulfill" }>;
type Cancel = Extract<FulfillmentCommand, { type: "cancel" }>;

export type FulfillmentSourceContract = [
  Assert<Equal<FulfillmentJobLineSource["type"], "order_product" | "rental_issue">>,
  Assert<Equal<keyof RentalIssue, "type" | "rental_id" | "terms_id" | "quantity">>,
  Assert<Equal<RentalIssue["quantity"], number>>,
  Assert<Equal<keyof OrderProduct, "type" | "order_product_line_item_id" | "order_unit_spans">>,
  Assert<Missing<RentalIssue, "replacement" | "terms_revision_id" | "order_id" | "revision_id">>,
  Assert<Equal<Replacement["replacement"], RentalIssueReplacement>>,
  Assert<Equal<keyof RentalIssueReplacement, "predecessor_inventory_unit_id" | "predecessor_fulfillment_job_line_id" | "predecessor_fulfillment_unit_index" | "overlap_authorized">>,
  Assert<Equal<RentalIssueReplacement, PublicReplacement>>,
  Assert<Equal<FulfillmentCommand["type"], "ready" | "fulfill" | "cancel">>,
  Assert<Equal<keyof ActOnFulfillmentParams, "space_id" | "fulfillment_id" | "expected_updated_at" | "command" | "fiscal_device_id" | "cashier_name">>,
  Assert<RequiredField<ActOnFulfillmentParams, "fiscal_device_id">>,
  Assert<Equal<ActOnFulfillmentParams["command"], FulfillmentCommand>>,
  Assert<RequiredField<ActOnFulfillmentParams, "command">>,
  Assert<Missing<ActOnFulfillmentParams, "request_id" | "tracking" | "action" | "trackings" | "notify_user" | "lot_references">>,
  Assert<Equal<keyof Ready, "type" | "notify_user">>,
  Assert<RequiredField<Ready, "notify_user">>,
  Assert<Equal<Ready["notify_user"], boolean>>,
  Assert<Equal<keyof Fulfill, "type" | "timing" | "notify_user" | "trackings" | "lot_references">>,
  Assert<RequiredField<Fulfill, "notify_user">>,
  Assert<RequiredField<Fulfill, "timing">>,
  Assert<Equal<Fulfill["timing"], FulfillmentExecutionTiming>>,
  Assert<Equal<RequiredField<Fulfill, "trackings">, false>>,
  Assert<Equal<RequiredField<Fulfill, "lot_references">, false>>,
  Assert<Equal<NonNullable<Fulfill["trackings"]>, Tracking[]>>,
  Assert<Equal<NonNullable<Fulfill["lot_references"]>, FulfillmentLotReference[]>>,
  Assert<Equal<keyof Cancel, "type">>,
  Assert<RequiredField<CreateFulfillmentParams, "id">>,
  Assert<Missing<CreateFulfillmentParams, "request_id" | "fulfillment_id">>,
  Assert<Equal<FulfillmentJobCommand["type"], "move" | "split" | "hand_back" | "hold" | "release_hold">>,
  Assert<Equal<Extract<FulfillmentJobCommand, { type: "split" }>["fulfillment_job_id"], string>>,
  Assert<Equal<ActOnFulfillmentJobParams["command"], FulfillmentJobCommand>>,
  Assert<Missing<ActOnFulfillmentJobParams, "request_id" | "action">>,
  Assert<Equal<ShippingFulfillment["type"], "manual_delivery" | "automatic_delivery" | "pickup">>,
];

function sourceIdentity(source: FulfillmentJobLineSource): string {
  return source.type === "rental_issue" ? source.rental_id : source.order_product_line_item_id;
}
void sourceIdentity;
