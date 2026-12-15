import type { TaxLine } from "./order";
import type { EpochMilliseconds } from "./time";
import type { Currency, SortDirection, UnitSpan } from "./common";

export type OrderReductionSource =
  | { type: "cancellation" }
  | { type: "return"; return_id: string }
  | { type: "merchant"; reason: string }
  | { type: "booking_removed"; booking_id: string }
  | { type: "arky" };

export type ReductionTarget =
  | { type: "product"; line_item_id: string; span: UnitSpan }
  | { type: "booking"; line_item_id: string }
  | { type: "rental"; line_item_id: string }
  | { type: "subscription"; line_item_id: string }
  | { type: "delivery"; delivery_group_id: string };

export type OrderReductionAmount =
  | { type: "remaining" }
  | { type: "part"; subtotal_reduction: number };

export interface OrderReductionLeft {
  target: ReductionTarget;
  subtotal: number;
  total: number;
}

export interface OrderRefundAllocationMaximum {
  order_reduction_id: string;
  reduction_line_item_id: string;
  target: ReductionTarget;
  maximum: number;
}

export type OrderMoneyLeft =
  | {
      type: "shown";
      reduction_left: OrderReductionLeft[];
      refund_allocation_maximums: OrderRefundAllocationMaximum[];
    }
  | { type: "not_shown" };

export interface OrderReductionRequestTarget {
  target: ReductionTarget;
  amount: OrderReductionAmount;
}

export interface DiscountReversal {
  promotion_id: string;
  charged_amount: number;
  amount: number;
}

export interface TaxReversal {
  charge: TaxLine;
  amount: number;
}

export interface ReductionMoney {
  subtotal_reduction: number;
  discount_reversals: DiscountReversal[];
  tax_reversals: TaxReversal[];
}

export interface OrderReductionLine {
  id: string;
  target: ReductionTarget;
  money: ReductionMoney;
}

export type OrderReductionStatus =
  | { type: "active" }
  | { type: "voided"; voided_at: EpochMilliseconds; reason: string };

export interface OrderReduction {
  id: string;
  tenant_id: string;
  order_id: string;
  source: OrderReductionSource;
  allocations: OrderReductionLine[];
  status: OrderReductionStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
  currency: Currency;
  total: number;
}

export type ClientOrderReductionSource =
  | { type: "cancellation" }
  | { type: "return"; return_id: string }
  | { type: "merchant" }
  | { type: "booking_removed"; booking_id: string }
  | { type: "arky" };

export type ClientOrderReductionStatus =
  | { type: "active" }
  | { type: "voided"; voided_at: EpochMilliseconds };

export interface ClientOrderReduction {
  id: string;
  tenant_id: string;
  order_id: string;
  source: ClientOrderReductionSource;
  status: ClientOrderReductionStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
  currency: Currency;
  total: number;
}

export interface CreateOrderReductionParams {
  tenant_id: string;
  order_id: string;
  id: string;
  targets: OrderReductionRequestTarget[];
  reason: string;
  fiscal_device_id: string | null;
  cashier_name?: string | null;
}

export interface GetOrderReductionParams {
  tenant_id: string;
  order_id: string;
  reduction_id: string;
}

export interface VoidOrderReductionParams {
  reason: string;
  tenant_id: string;
  order_id: string;
  reduction_id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface FindOrderReductionsParams {
  tenant_id: string;
  order_id?: string;
  updated_at_from?: EpochMilliseconds;
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}
