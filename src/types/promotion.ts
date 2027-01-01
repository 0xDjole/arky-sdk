import type { EpochMilliseconds } from "./time";
import type { Money, Schedule, SortDirection } from "./common";

export type PromotionTarget =
  | { type: "all_eligible_items" }
  | { type: "products"; product_ids: string[] }
  | { type: "product_variants"; variant_ids: string[] }
  | { type: "booking_services"; booking_service_ids: string[] }
  | { type: "access_offerings"; access_offering_ids: string[] }
  | { type: "accesses"; access_ids: string[] }
  | { type: "price_lists"; price_list_ids: string[] }
  | {
      type: "records";
      collection_id: string;
      link_field_id: string;
      field_id: string;
      record_ids: string[];
    };

export interface PromotionBuyRequirement {
  target: PromotionTarget;
  quantity: number;
}

export interface PromotionGetDiscount {
  target: PromotionTarget;
  quantity: number;
  basis_points: number;
}

export type PromotionEffect =
  | { type: "item_percentage"; target: PromotionTarget; basis_points: number }
  | { type: "item_fixed_per_unit"; target: PromotionTarget; amounts: Money[] }
  | { type: "item_fixed_once_per_order"; target: PromotionTarget; amounts: Money[] }
  | { type: "order_percentage"; basis_points: number }
  | { type: "order_fixed"; amounts: Money[] }
  | { type: "delivery_percentage"; basis_points: number }
  | { type: "delivery_fixed"; amounts: Money[] }
  | { type: "buy_x_get_y"; buy: PromotionBuyRequirement; get: PromotionGetDiscount };

export type PromotionEffectType = PromotionEffect;

export type PromotionCondition =
  | { type: "signed_in" }
  | { type: "identity"; identity_ids: string[] }
  | { type: "access"; access_ids: string[] }
  | { type: "access_offering"; access_offering_ids: string[] }
  | { type: "access_plan"; access_plan_ids: string[] }
  | { type: "company"; company_ids: string[] }
  | { type: "company_location"; company_location_ids: string[] }
  | { type: "market"; market_ids: string[] }
  | { type: "sales_channel"; sales_channel_ids: string[] }
  | { type: "minimum_subtotal"; amounts: Money[] }
  | { type: "item_quantity_at_least"; target: PromotionTarget; min: number }
  | { type: "item_quantity_between"; target: PromotionTarget; min: number; max: number };

export type PromotionActivation = { type: "codes" } | { type: "automatic" };

export type PromotionLimit =
  | { type: "orders"; count: number }
  | { type: "orders_per_party"; count: number };

export type PromotionCodeLimit = { type: "orders"; count: number };

export type PromotionStacking = { type: "continue" } | { type: "stop_after" };

export type PromotionStatus =
  | { type: "draft" }
  | { type: "active" }
  | { type: "archived" }
  | { type: "deleting" };

export type PromotionEditableStatus = Exclude<PromotionStatus, { type: "deleting" }>;

export interface Promotion {
  id: string;
  space_id: string;
  key: string;
  activation: PromotionActivation;
  limits: PromotionLimit[];
  effects: PromotionEffect[];
  stacking: PromotionStacking;
  priority: number;
  schedule: Schedule;
  status: PromotionStatus;
  uses: number;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface StorefrontPromotion {
  id: string;
  key: string;
}

export type PromotionWebhookPayload = Omit<Promotion, "uses">;

export type PromotionCodeStatus =
  | { type: "active" }
  | { type: "archived" };

export type PromotionCodeEditableStatus = PromotionCodeStatus;

export interface PromotionCode {
  id: string;
  space_id: string;
  promotion_id: string;
  code: string;
  limits: PromotionCodeLimit[];
  uses: number;
  status: PromotionCodeStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type PromotionCodeWebhookPayload = Omit<PromotionCode, "uses">;

export interface CreatePromotionParams {
  space_id: string;
  id: string;
  key: string;
  activation: PromotionActivation;
  limits: PromotionLimit[];
  effects: PromotionEffect[];
  stacking: PromotionStacking;
  priority: number;
  schedule: Schedule;
  status: PromotionEditableStatus;
}

export interface UpdatePromotionParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key: string;
  limits: PromotionLimit[];
  effects: PromotionEffect[];
  stacking: PromotionStacking;
  priority: number;
  schedule: Schedule;
  status: PromotionEditableStatus;
}

export interface GetPromotionParams {
  space_id: string;
  id: string;
}

export interface GetPromotionByKeyParams {
  space_id: string;
  key: string;
}

export interface FindPromotionsBySearchParams {
  space_id: string;
  ids?: never;
  query?: string;
  key?: string;
  activation?: PromotionActivation["type"];
  stacking?: PromotionStacking["type"];
  priority?: number;
  status?: PromotionStatus["type"];
  sort_field?: "created_at" | "updated_at" | "priority";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface FindPromotionsByIdsParams {
  space_id: string;
  ids: string[];
  query?: never;
  key?: never;
  activation?: never;
  stacking?: never;
  priority?: never;
  status?: never;
  sort_field?: never;
  sort_direction?: never;
  limit?: never;
  cursor?: never;
}

export type FindPromotionsParams = FindPromotionsBySearchParams | FindPromotionsByIdsParams;

export interface PromotionFindParams extends Omit<FindPromotionsBySearchParams, "ids"> {
  index: string;
}

export interface DeletePromotionParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface CreatePromotionCodeParams {
  space_id: string;
  id: string;
  promotion_id: string;
  code: string;
  limits: PromotionCodeLimit[];
  status: PromotionCodeEditableStatus;
}

export interface PromotionCodeBatchItem {
  id: string;
  code: string;
  limits: PromotionCodeLimit[];
  status: PromotionCodeEditableStatus;
}

export interface CreatePromotionCodeBatchParams {
  space_id: string;
  promotion_id: string;
  codes: PromotionCodeBatchItem[];
}

export interface UpdatePromotionCodeParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  code: string;
  limits: PromotionCodeLimit[];
  status: PromotionCodeEditableStatus;
}

export interface GetPromotionCodeParams {
  space_id: string;
  id: string;
}

export interface GetPromotionCodeByCodeParams {
  space_id: string;
  code: string;
}

export interface FindPromotionCodesBySearchParams {
  space_id: string;
  ids?: never;
  query?: string;
  promotion_id?: string;
  code?: string;
  status?: PromotionCodeStatus["type"];
  sort_field?: "created_at" | "updated_at" | "code";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface FindPromotionCodesByIdsParams {
  space_id: string;
  ids: string[];
  query?: never;
  promotion_id?: never;
  code?: never;
  status?: never;
  sort_field?: never;
  sort_direction?: never;
  limit?: never;
  cursor?: never;
}

export type FindPromotionCodesParams = FindPromotionCodesBySearchParams | FindPromotionCodesByIdsParams;

export interface PromotionCodeFindParams extends Omit<FindPromotionCodesBySearchParams, "ids"> {
  index: string;
}

export interface DeletePromotionCodeParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export type PromotionPartyKey =
  | { type: "identity"; identity_id: string }
  | { type: "email"; email: string }
  | { type: "phone"; number: string }
  | { type: "company"; company_id: string }
  | { type: "company_location"; company_location_id: string };

export type PromotionUsageType =
  | { type: "promotion" }
  | { type: "code"; promotion_code_id: string }
  | { type: "party"; party: PromotionPartyKey };

export interface PromotionUsage {
  id: string;
  space_id: string;
  promotion_id: string;
  type: PromotionUsageType;
  uses: number;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}
