import type { TaxLine } from "./order";
import type { EpochMilliseconds } from "./time";
import type { Currency, SortDirection, UnitSpan } from "./common";

export type OrderCreditSource =
  | { type: "cancellation" }
  | { type: "return"; return_id: string; received_version?: EpochMilliseconds }
  | { type: "space"; reason?: string }
  | { type: "booking_supplement_removed"; order_line_id: string }
  | { type: "platform" };

export type CreditTarget =
  | { type: "product"; order_line_id: string; units: UnitSpan }
  | { type: "booking"; order_line_id: string }
  | { type: "rental"; order_line_id: string }
  | { type: "subscription"; order_line_id: string }
  | { type: "delivery"; order_delivery_id: string };

export type CreditBasis = { type: "automatic" } | { type: "remaining" } | { type: "part" };

export type OrderCreditAmount =
  | { type: "remaining" }
  | { type: "part"; subtotal_reduction: number };

export interface OrderCreditLeft {
  target: CreditTarget;
  subtotal: number;
  total: number;
}

export interface OrderRefundAllocationMaximum {
  order_credit_id: string;
  order_credit_line_id: string;
  target: CreditTarget;
  maximum: number;
}

export type OrderMoneyLeft =
  | {
      type: "shown";
      credit_left: OrderCreditLeft[];
      refund_allocation_maximums: OrderRefundAllocationMaximum[];
    }
  | { type: "not_shown" };

export interface OrderCreditRequestTarget {
  target: CreditTarget;
  amount: OrderCreditAmount;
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

export interface CreditMoney {
  subtotal: number;
  discount_reversals: DiscountReversal[];
  tax_reversals: TaxReversal[];
}

export interface OrderCreditLine {
  id: string;
  space_id: string;
  order_id: string;
  order_credit_id: string;
  position: number;
  target: CreditTarget;
  money: CreditMoney;
  basis: CreditBasis;
  created_at: EpochMilliseconds;
}

export type OrderCreditStatus =
  | { type: "active"; credit_note_held: boolean }
  | { type: "voided"; reason?: string; voided_at: EpochMilliseconds };

export interface OrderCredit {
  id: string;
  space_id: string;
  order_id: string;
  source: OrderCreditSource;
  status: OrderCreditStatus;
  lines?: OrderCreditLine[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
  currency: Currency;
  total: number;
}

export interface CreateOrderCreditParams {
  space_id: string;
  order_id: string;
  id: string;
  targets: OrderCreditRequestTarget[];
  reason: string;
  fiscal_device_id: string | null;
  cashier_name?: string | null;
  cashier_tax_id?: string | null;
}

export interface GetOrderCreditParams {
  space_id: string;
  order_id: string;
  order_credit_id: string;
}

export interface VoidOrderCreditParams {
  reason: string;
  space_id: string;
  order_id: string;
  order_credit_id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface FindOrderCreditsParams {
  space_id: string;
  order_id?: string;
  updated_at_from?: EpochMilliseconds;
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}
