import type { BusinessDays, EpochMilliseconds } from "./time";
import type { CollectionRecordField } from "./field";
import type { Schedule, SortDirection } from "./common";
import type { DocumentItem } from "./invoice";

export interface ShippingProfile {
  id: string;
  space_id: string;
  key: string;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type ShippingMethodType =
  | { type: "delivery" }
  | { type: "pickup"; location_id: string };

export type ShippingRateCondition =
  | { type: "sales_channel"; sales_channel_ids: string[] }
  | { type: "access_offering"; offering_ids: string[] }
  | { type: "access"; access_ids: string[] }
  | { type: "company"; company_ids: string[] }
  | { type: "company_location"; company_location_ids: string[] }
  | { type: "minimum_subtotal"; amount: number }
  | { type: "maximum_subtotal"; amount: number }
  | { type: "minimum_weight_grams"; grams: number }
  | { type: "maximum_weight_grams"; grams: number };

export interface ShippingWeightTier {
  up_to_grams: number | null;
  amount: number;
}

export type ShippingFreeAbove = { type: "never" } | { type: "above"; amount: number };

export type ShippingRatePricing =
  | { type: "flat"; amount: number; free_above_subtotal: ShippingFreeAbove }
  | { type: "weight_tiered"; tiers: ShippingWeightTier[]; free_above_subtotal: ShippingFreeAbove };

export type DeliveryEstimate = { type: "none" } | { type: "business_days"; min: BusinessDays; max: BusinessDays };

export type LocationPick = { type: "in_list_order" } | { type: "most_stock" };

export type RoutingSplit = { type: "never" } | { type: "when_needed" };

export type ShippingFulfillment =
  | { type: "pickup"; location_id: string }
  | { type: "manual_delivery"; location_ids: string[] }
  | { type: "automatic_delivery"; location_ids: string[]; pick: LocationPick; split: RoutingSplit };

export interface ShippingRate {
  fulfillment: ShippingFulfillment;
  id: string;
  zone_id: string;
  shipping_profile_id: string;
  conditions: ShippingRateCondition[];
  pricing: ShippingRatePricing;
  delivery_estimate: DeliveryEstimate;
  schedule: Schedule;
  priority: number;
}

export type ShippingTax = { type: "category"; tax_category_id: string } | { type: "follow_goods" };

export type ShippingMethodStatus = { type: "active" } | { type: "archived" };

export interface ShippingMethod {
  id: string;
  space_id: string;
  key: string;
  fields: CollectionRecordField[];
  type: ShippingMethodType;
  tax: ShippingTax;
  document_item: DocumentItem;
  rates: ShippingRate[];
  status: ShippingMethodStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface FindShippingProfilesParams {
  space_id: string;
  key?: string;
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface ShippingProfileFindParams extends FindShippingProfilesParams {
  index: string;
}

export interface CreateShippingProfileParams {
  space_id: string;
  id: string;
  key: string;
}

export interface UpdateShippingProfileParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key: string;
}

export interface DeleteShippingProfileParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface FindShippingMethodsParams {
  space_id: string;
  key?: string;
  status?: ShippingMethodStatus["type"];
  type?: ShippingMethodType["type"];
  location_id?: string;
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface ShippingMethodFindParams extends FindShippingMethodsParams {
  index: string;
}

export interface CreateShippingMethodParams {
  space_id: string;
  id: string;
  key: string;
  fields: CollectionRecordField[];
  type: ShippingMethodType;
  tax: ShippingTax;
  document_item: DocumentItem;
  rates: ShippingRate[];
  status: ShippingMethodStatus;
}

export interface UpdateShippingMethodParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key?: string;
  fields?: CollectionRecordField[];
  tax?: ShippingTax;
  document_item?: DocumentItem;
  rates?: ShippingRate[];
  status?: ShippingMethodStatus;
}

export interface DeleteShippingMethodParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}
