import type { OrderDiscount, TaxLine } from "./order";
import type { PaymentRefundReceiptInput, RefundReason } from "./payment";
import type { EpochMilliseconds } from "./time";
import type { Currency, SortDirection, UnitSpan } from "./common";

export type OrderCreditSource =
  | { type: "cancellation" }
  | { type: "return"; return_id: string; received_version?: EpochMilliseconds }
  | { type: "space"; reason?: string }
  | { type: "booking_addon_removed" }
  | { type: "plan_switched" }
  | { type: "switch_paid_too_late" }
  | { type: "period_paid_back" };

export type CreditTarget =
  | { type: "product"; order_line_id: string; units: UnitSpan }
  | { type: "booking"; order_line_id: string }
  | { type: "rental"; order_line_id: string }
  | { type: "subscription"; order_line_id: string }
  | { type: "delivery"; order_delivery_id: string }
  | { type: "custom"; order_line_id: string };

export type CreditBasis = { type: "automatic" } | { type: "remaining" } | { type: "part" };

export type OrderCreditAmount =
  | { type: "remaining" }
  | { type: "part"; unit_reduction: number };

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

export interface TaxReversal {
  charge: TaxLine;
  amount: number;
}

export interface CreditMoney {
  subtotal: number;
  discount_reversals: OrderDiscount[];
  tax_reversals: TaxReversal[];
}

export interface OrderCreditLine {
  id: string;
  space_id: string;
  order_id: string;
  order_credit_id: string;
  position: number;
  target: CreditTarget;
  unit_money: CreditMoney;
  basis: CreditBasis;
}

export type OrderCreditStatus =
  | { type: "active" }
  | { type: "credit_note_held" }
  | { type: "voided"; reason?: string; voided_at: EpochMilliseconds };

export type OrderCreditSummarySource =
  | { type: "cancellation" }
  | { type: "return"; return_id: string }
  | { type: "space" }
  | { type: "booking_addon_removed"; order_line_id: string }
  | { type: "plan_switched" }
  | { type: "switch_paid_too_late" }
  | { type: "period_paid_back" };

export type OrderCreditSummaryStatus =
  | { type: "active" }
  | { type: "voided"; voided_at: EpochMilliseconds };

export interface OrderCreditSummary {
  id: string;
  space_id: string;
  order_id: string;
  source: OrderCreditSummarySource;
  status: OrderCreditSummaryStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
  currency: Currency;
  total: number;
}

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
  end_subscriptions?: boolean | null;
}

export interface RefundOrderParams {
  space_id: string;
  order_id: string;
  credit_id: string;
  targets: OrderCreditRequestTarget[];
  reason: string;
  fiscal_device_id: string | null;
  cashier_name?: string | null;
  cashier_tax_id?: string | null;
  end_subscriptions?: boolean | null;
  refund_id: string;
  refund_reason: RefundReason;
  notify_party: boolean;
  recorded_receipt?: PaymentRefundReceiptInput | null;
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
