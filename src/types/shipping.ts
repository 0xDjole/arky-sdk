import type { BusinessDays, EpochMilliseconds } from "./time";
import type { Schedule, SortDirection } from "./common";
import type { DocumentItem } from "./invoice";

export type ShippingProfileStatus = { type: "active" } | { type: "archived" };

export interface ShippingProfile {
  id: string;
  space_id: string;
  key: string;
  status: ShippingProfileStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type ShippingMethodType =
  | { type: "delivery" }
  | { type: "pickup"; location_id: string };

export type ShippingRateCondition =
  | { type: "sales_channel"; sales_channel_ids: string[] }
  | { type: "access"; access_ids: string[] }
  | { type: "access_offering"; access_offering_ids: string[] }
  | { type: "company"; company_ids: string[] }
  | { type: "company_location"; company_location_ids: string[] }
  | { type: "minimum_subtotal"; amount: number }
  | { type: "maximum_subtotal"; amount: number }
  | { type: "minimum_weight_grams"; grams: number }
  | { type: "maximum_weight_grams"; grams: number };

export type ShippingWeightTier =
  | { type: "up_to"; grams: number; amount: number }
  | { type: "above"; amount: number };

export type ShippingFreeAbove = { type: "never" } | { type: "subtotal"; amount: number };

export type ShippingRatePricing =
  | { type: "flat"; amount: number; free_above: ShippingFreeAbove }
  | { type: "weight_tiered"; tiers: ShippingWeightTier[]; free_above: ShippingFreeAbove };

export type DeliveryEstimate = { type: "none" } | { type: "business_days"; min: BusinessDays; max: BusinessDays };

export type LocationPick = { type: "in_list_order" } | { type: "most_stock" };

export type RoutingSplit = { type: "never" } | { type: "when_needed" };

export type ShippingFulfillment =
  | { type: "pickup" }
  | { type: "manual_delivery"; location_ids: string[] }
  | { type: "automatic_delivery"; location_ids: string[]; pick: LocationPick; split: RoutingSplit };

export type ShippingRateStatus = { type: "active" } | { type: "archived" };

export interface ShippingRate {
  id: string;
  space_id: string;
  shipping_method_id: string;
  key: string;
  shipping_profile_id: string;
  zone_id: string;
  conditions: ShippingRateCondition[];
  pricing: ShippingRatePricing;
  fulfillment: ShippingFulfillment;
  delivery_estimate: DeliveryEstimate;
  schedule: Schedule;
  priority: number;
  position: number;
  status: ShippingRateStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type ShippingRateInput = Omit<
  ShippingRate,
  "space_id" | "shipping_method_id" | "position" | "created_at" | "updated_at"
>;

export type ShippingTax = { type: "category"; tax_category_id: string } | { type: "follow_goods" };

export type ShippingMethodStatus = { type: "active" } | { type: "archived" };

export interface ShippingMethod {
  id: string;
  space_id: string;
  key: string;
  type: ShippingMethodType;
  tax: ShippingTax;
  document_item: DocumentItem;
  status: ShippingMethodStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
  rates: ShippingRate[];
}

export interface FindShippingProfilesParams {
  space_id: string;
  key?: string;
  status?: ShippingProfileStatus["type"];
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
  status: ShippingProfileStatus;
}

export interface UpdateShippingProfileParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key?: string;
  status?: ShippingProfileStatus;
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
  type: ShippingMethodType;
  tax: ShippingTax;
  document_item: DocumentItem;
  rates: ShippingRateInput[];
  status: ShippingMethodStatus;
}

export interface UpdateShippingMethodParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key?: string;
  tax?: ShippingTax;
  document_item?: DocumentItem;
  rates?: ShippingRateInput[];
  status?: ShippingMethodStatus;
}

export interface DeleteShippingMethodParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}
