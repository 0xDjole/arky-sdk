import type { CalendarDate, CalendarMonth, EpochMilliseconds } from "./time";
import type {
  Acting,
  CompanyPartyQuery,
  ContactName,
  Currency,
  DeliveryDestination,
  OptionalAddress,
  OptionalEmailContact,
  OptionalPhone,
  OptionalText,
  Party,
  PlaceOfSale,
  PostalAddressInput,
  PurchaseOrder,
  SortDirection,
  SpaceActor,
  TaxMode,
  TaxRate,
  TimeRange,
  UnitSpan,
  When,
} from "./common";
import type { PaymentTerms } from "./company";
import type { InventoryTracking } from "./inventory";
import type { BookingResourcePick } from "./product";
import type { DeliveryEstimate, ShippingFulfillment } from "./shipping";
import type { AcceptedPrice } from "./price";
import type {
  SubscriptionOccurrence,
  SwitchAdjustment,
} from "./subscription";
import type { DocumentItem, OrderInvoice, OutsideDocument, UnissuedInvoiceReason } from "./invoice";
import type { ReminderResult } from "./notification";
import type { OrderCreditSummary, OrderMoneyLeft } from "./orderCredit";
import type { PermissionAction } from "./permission";
import type { PaymentRefundReceiptInput, RefundReason } from "./payment";

export type OrderSpaceType = { type: "live" } | { type: "test" };

export type RenewalRecovery =
  | { type: "none" }
  | { type: "recovering"; first_failure_at: EpochMilliseconds; retries_started: number }
  | { type: "exhausted"; first_failure_at: EpochMilliseconds; retries_started: number }
  | { type: "resolved"; first_failure_at: EpochMilliseconds; retries_started: number };

export type OrderIdentity =
  | { type: "created_unconfirmed" }
  | { type: "created_confirmed" }
  | { type: "existing_unconfirmed" }
  | { type: "existing_confirmed" }
  | { type: "disputed_unconfirmed" };

export type OrderCaller = { type: "number"; number: string } | { type: "withheld" } | { type: "erased" };

export type OrderSource =
  | { type: "session"; cart_id: string; session_id?: string; acting?: Acting; identity_match: OrderIdentity }
  | {
      type: "reorder";
      cart_id: string;
      session_id?: string;
      order_id: string;
      identity_match: OrderIdentity;
      acting?: Acting;
    }
  | { type: "space"; cart_id: string; actor: SpaceActor; identity_match: OrderIdentity }
  | {
      type: "agent_call";
      cart_id: string;
      step_id: string;
      conversation_message_id?: string;
      caller?: OrderCaller;
      identity_match: OrderIdentity;
    }
  | { type: "agent_chat"; cart_id: string; step_id: string; conversation_message_id?: string; identity_match: OrderIdentity }
  | { type: "renewal" };

export type OrderContact =
  | {
      type: "contact";
      email: OptionalEmailContact;
      name: ContactName;
      phone: OptionalPhone;
    }
  | { type: "erased"; at: EpochMilliseconds };

export interface OrderContactInput {
  email: OptionalEmailContact;
  name: ContactName;
  phone: string | null;
}

export type OrderTaxRegistration =
  | { type: "tax_id"; country: string; region: OptionalText; identifier: string }
  | { type: "vat_id"; country: string; identifier: string };

export type OrderPartyTax =
  | { type: "standard"; registrations: OrderTaxRegistration[] }
  | { type: "reverse_charge"; registrations: OrderTaxRegistration[] }
  | { type: "party_exempt"; reason: string; registrations: OrderTaxRegistration[] };

export type OrderCancelSettlement =
  | { type: "no_refund" }
  | {
      type: "refund_full";
      refund_id: string;
      reason: RefundReason;
      recorded_receipt?: PaymentRefundReceiptInput | null;
    };

export type OrderParty =
  | { type: "identity" }
  | {
      type: "company";
      company_id: string;
      name: string;
      purchase_order: PurchaseOrder;
      tax: OrderPartyTax;
    }
  | {
      type: "company_location";
      company_location_id: string;
      company_name: string;
      location_name: string;
      purchase_order: PurchaseOrder;
      tax: OrderPartyTax;
    };

export type OnAccountApproval = { type: "party_terms" } | { type: "manual"; reason?: string };

export type OrderPayment =
  | { type: "free" }
  | { type: "payment_option"; payment_option_id: string }
  | { type: "deposit"; payment_option_id: string; amount: number }
  | { type: "subscription"; recovery: RenewalRecovery }
  | {
      type: "on_account";
      payment_option_id: string;
      terms: PaymentTerms;
      due_on: CalendarDate;
      approval: OnAccountApproval;
    };

export type OrderCancellationReason =
  | { type: "cancelled_by_space" }
  | { type: "cancelled_by_party" }
  | { type: "payment_failed" }
  | { type: "expired" }
  | { type: "subscription_ended" }
  | { type: "identity_merged" };

export type OrderLineStatus =
  | { type: "pending"; expires_at: EpochMilliseconds }
  | { type: "pending_renewal" }
  | { type: "pending_manual" }
  | { type: "confirmed"; at: EpochMilliseconds }
  | { type: "cancelled"; reason: OrderCancellationReason };

export function isOrderLinePending(status: OrderLineStatus): boolean {
  return status.type === "pending" || status.type === "pending_renewal" || status.type === "pending_manual";
}

export type AccessRevocationStatus =
  | { type: "not_revoked" }
  | { type: "revoked"; effective_at: EpochMilliseconds; reason?: string };

export interface OrderInventoryRequirement {
  inventory_item_id: string;
  quantity: number;
  tracking: InventoryTracking;
  sku: OptionalText;
}

export type OrderLineFulfillment =
  | { type: "none" }
  | { type: "digital_files"; media_ids: string[]; first_opened?: When; revocation: AccessRevocationStatus }
  | { type: "digital_current_files"; first_opened?: When; revocation: AccessRevocationStatus }
  | { type: "physical"; inventory_requirements: OrderInventoryRequirement[] }
  | {
      type: "physical_grams";
      inventory_requirements: OrderInventoryRequirement[];
      grams_per_unit: number;
    }
  | {
      type: "physical_millilitres";
      inventory_requirements: OrderInventoryRequirement[];
      millilitres_per_unit: number;
    };

export type OrderLinePrice =
  | { type: "listed"; price_id: string }
  | { type: "offer"; price_id: string }
  | { type: "subscription"; parent_order_line_id: string; grant_item_id: string };

export type OrderDiscount =
  | { type: "promotion"; promotion_id: string; amount: number }
  | { type: "desk"; amount: number };

export type CartDiscount =
  | { type: "fixed_amount"; amount: number; reason: string }
  | { type: "percentage"; basis_points: number; reason: string };

export type TaxLineCalculation =
  | { type: "percentage"; rate: TaxRate }
  | { type: "compound_percentage"; rate: TaxRate }
  | { type: "fixed_per_unit"; unit_amount: number };

export interface TaxLine {
  title: string;
  code: OptionalText;
  calculation: TaxLineCalculation;
  amount: number;
}

export type LineTaxTreatment =
  | { type: "rates"; lines: TaxLine[] }
  | { type: "not_collecting"; reason: string }
  | { type: "not_taxable"; reason: string }
  | { type: "zero_rated"; reason: string }
  | { type: "exempt"; reason: string }
  | { type: "reverse_charge" }
  | { type: "party_exempt" };

export interface LineTax {
  tax_category_id: string;
  country: string;
  state: OptionalText;
  treatment: LineTaxTreatment;
}

export interface LineMoney {
  unit_price: number;
  discounts: OrderDiscount[];
  tax: LineTax;
}

export interface DeliveryTaxPart {
  order_line_id: string;
  units: UnitSpan;
  discounted_base_amount: number;
  tax: LineTax;
}

export type DeliveryTax =
  | { type: "own"; tax: LineTax }
  | { type: "follow_goods"; parts: DeliveryTaxPart[] };

export interface DeliveryMoney {
  price: number;
  discounts: OrderDiscount[];
  tax: DeliveryTax;
}

export type UsageWindow =
  | { type: "lifetime" }
  | { type: "calendar_month"; month: CalendarMonth }
  | { type: "interval"; index: number }
  | { type: "paid_period"; occurrence: number }
  | { type: "inside_paid_period"; occurrence: number; reset_index: number };

export type ProductAllocationPlace =
  | { type: "delivery"; order_delivery_id: string }
  | { type: "billing" };

export interface ProductAllocation {
  units: UnitSpan;
  place: ProductAllocationPlace;
  unit_money: LineMoney;
}

export interface ProductGrantDraw {
  grant_item_id: string;
  window: UsageWindow;
  units: UnitSpan;
}

export interface OrderBookingResource {
  rule_id: string;
  booking_resource_id: string;
  units: number;
  intervals: TimeRange[];
}

export type OrderBookingSession =
  | { type: "none" }
  | { type: "from_grant"; grant_id: string; grant_item_id: string; window: UsageWindow };

export type BookingAddonPrice = { type: "included" } | { type: "listed"; price_id: string };

export type BookingAddonStatus =
  | { type: "booked" }
  | { type: "removed"; at: EpochMilliseconds }
  | { type: "visit_cancelled" };

export type OrderBookingChangeType =
  | {
      type: "moved";
      previous_interval: TimeRange;
      previous_location_id: string;
      previous_resources: OrderBookingResource[];
    }
  | {
      type: "addon_moved";
      order_line_id: string;
      previous_interval: TimeRange;
      previous_resources: OrderBookingResource[];
    }
  | { type: "addon_added"; order_line_id: string }
  | { type: "offering_changed"; previous_booking_offering_id: string };

export interface OrderBookingChange {
  type: OrderBookingChangeType;
  by?: BookingActor;
  at: EpochMilliseconds;
}

export type BookingActor =
  | { type: "link" }
  | { type: "party" }
  | { type: "agent" }
  | { type: "space" };

export type BookingResponse =
  | { type: "unanswered" }
  | { type: "coming"; responder?: BookingActor; at: EpochMilliseconds }
  | { type: "change_requested"; responder?: BookingActor; at: EpochMilliseconds };

export type BookingAnswer = "coming" | "change_requested";

export interface BookingAnswerResult {
  order_id: string;
  order_line_id: string;
  starts_at: EpochMilliseconds;
  response: BookingResponse;
}

export type VisitStep = "upcoming" | "waiting" | "in_progress" | "attended" | "no_show";

export type OrderBookingStatus =
  | { type: "pending"; expires_at: EpochMilliseconds }
  | { type: "upcoming"; response: BookingResponse }
  | { type: "waiting"; arrived: EpochMilliseconds }
  | { type: "in_progress"; arrived: EpochMilliseconds; started: EpochMilliseconds }
  | { type: "attended"; arrived: When; started: When; finished: EpochMilliseconds }
  | { type: "no_show"; marked: EpochMilliseconds }
  | { type: "cancelled"; at: EpochMilliseconds; reason: OrderCancellationReason };

export function isOrderBookingConfirmed(status: OrderBookingStatus): boolean {
  return status.type !== "pending" && status.type !== "cancelled";
}

export type RentalPlace =
  | { type: "delivery"; order_delivery_id: string }
  | { type: "kept" };

export type OwnBookingChange = { type: "not_allowed" } | { type: "allowed_until"; at: EpochMilliseconds };

export interface OrderLineAccessOffering {
  id: string;
  key: string;
}

export interface OrderLineAccess {
  id: string;
  key: string;
}

export type OrderSubscriptionFee =
  | { type: "none" }
  | { type: "fee"; document_item: DocumentItem; money: LineMoney };

export type SubscriptionApplication = { type: "waiting" } | { type: "applied"; at: EpochMilliseconds };

export type OrderLineType =
  | {
      type: "product";
      product_id: string;
      variant_id: string;
      party?: Party;
      quantity: number;
      cancelled_units: UnitSpan[];
      record_ids: string[];
      discounts?: CartDiscount[];
      sku: OptionalText;
      price: OrderLinePrice;
      fulfillment: OrderLineFulfillment;
      grant_draws: ProductGrantDraw[];
      allocations: ProductAllocation[];
      document_item: DocumentItem;
      status: OrderLineStatus;
    }
  | {
      type: "booking";
      space_type?: OrderSpaceType;
      booking_offering_id: string;
      booking_service_id: string;
      location_id: string;
      identity_id?: string;
      interval: TimeRange;
      timezone: string;
      guests: number;
      resources: OrderBookingResource[];
      record_ids: string[];
      discounts?: CartDiscount[];
      pass_session: OrderBookingSession;
      price: AcceptedPrice;
      billed_quantity: number;
      money: LineMoney;
      document_item: DocumentItem;
      changes: OrderBookingChange[];
      status: OrderBookingStatus;
      own_change?: OwnBookingChange;
    }
  | {
      type: "booking_addon";
      parent_order_line_id: string;
      rule_id: string;
      booking_offering_id: string;
      booking_service_id: string;
      interval: TimeRange;
      resources: OrderBookingResource[];
      price: BookingAddonPrice;
      billed_quantity: number;
      money: LineMoney;
      document_item: DocumentItem;
      status: BookingAddonStatus;
    }
  | {
      type: "subscription";
      grant_id: string;
      grant_version_id: string;
      access_offering_id: string;
      access_plan_id: string;
      access_id: string;
      is_renewal: boolean;
      period: SubscriptionOccurrence;
      record_ids: string[];
      discounts?: CartDiscount[];
      fee: OrderSubscriptionFee;
      application: SubscriptionApplication;
      switch: SwitchAdjustment;
      revocation: AccessRevocationStatus;
      status: OrderLineStatus;
      access_offering: OrderLineAccessOffering;
      access: OrderLineAccess;
    }
  | {
      type: "rental";
      rental_id: string;
      product_id: string;
      variant_id: string;
      parent_order_line_id: string;
      sku: OptionalText;
      inventory_item_id: string;
      place: RentalPlace;
      money: LineMoney;
      document_item: DocumentItem;
      status: OrderLineStatus;
    }
  | {
      type: "custom";
      record_ids: string[];
      discounts?: CartDiscount[];
      quantity: number;
      money: LineMoney;
      document_item: DocumentItem;
      status: OrderLineStatus;
    };

export type OrderLineTypeName = OrderLineType["type"];

export interface OrderLine {
  id: string;
  space_id: string;
  order_id: string;
  position: number;
  type: OrderLineType;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type OrderLineOfType<L extends OrderLine, T extends OrderLineTypeName> = L & {
  type: Extract<L["type"], { type: T }>;
};

export type OrderProductLine = OrderLineOfType<OrderLine, "product">;

export type OrderBookingLine = OrderLineOfType<OrderLine, "booking">;

export type OrderBookingAddonLine = OrderLineOfType<OrderLine, "booking_addon">;

export type OrderSubscriptionLine = OrderLineOfType<OrderLine, "subscription">;

export type OrderRentalLine = OrderLineOfType<OrderLine, "rental">;

export type OrderCustomLine = OrderLineOfType<OrderLine, "custom">;

export type DeliveryPricing =
  | { type: "rate"; zone_id: string; shipping_rate_id: string }
  | { type: "subscription"; access_rule_ids: string[] };

export type DeliveryTiming = { type: "asap" } | { type: "window"; window: TimeRange };

export interface OrderDelivery {
  id: string;
  space_id: string;
  order_id: string;
  position: number;
  destination: DeliveryDestination;
  shipping_method_id: string;
  shipping_profile_id: string;
  fulfillment: ShippingFulfillment;
  pricing: DeliveryPricing;
  timing: DeliveryTiming;
  delivery_estimate: DeliveryEstimate;
  money: DeliveryMoney;
  document_item: DocumentItem;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type OrderPromotionActivation =
  | { type: "code"; promotion_code_id: string; code: string }
  | { type: "automatic" };

export interface OrderPromotion {
  promotion_id: string;
  promotion_key: string;
  activation: OrderPromotionActivation;
}

export type OrderStatus = "pending" | "confirmed" | "partially_cancelled" | "cancelled";

export interface MoneyTotals {
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
}

export interface OrderLineTotals extends MoneyTotals {
  line_id: string;
}

export interface OrderDeliveryTotals extends MoneyTotals {
  delivery_id: string;
}

export interface OrderTotals {
  subtotal: number;
  delivery: number;
  discount: number;
  tax: number;
  total: number;
  lines: OrderLineTotals[];
  deliveries: OrderDeliveryTotals[];
}

export type OrderDeliveryStep = "on_hold" | "scheduled" | "open" | "packed" | "ready" | "dispatched" | "delivered" | "none";

export interface Order {
  id: string;
  number: string;
  space_id: string;
  source: OrderSource;
  identity_id: string;
  contact: OrderContact;
  party: OrderParty;
  market_id: string;
  sales_channel_id: string;
  place_of_sale: PlaceOfSale;
  tax_mode: TaxMode;
  payment: OrderPayment;
  lines: OrderLine[];
  deliveries: OrderDelivery[];
  delivery_step?: OrderDeliveryStep;
  due_now: number;
  currency: Currency;
  promotions: OrderPromotion[];
  discounts?: CartDiscount[];
  billing_address: OptionalAddress;
  language: string;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
  status: OrderStatus;
  totals: OrderTotals;
  access?: PermissionAction;
  invoices?: OrderInvoiceSummary[];
  receipts?: OrderReceipt[];
  credits?: OrderCreditSummary[];
}

export interface OrderDetail extends Order {
  money_left: OrderMoneyLeft;
}

export type OrderInvoiceSummaryType =
  | { type: "unissued"; reason: UnissuedInvoiceReason }
  | { type: "issued"; number: string; issued_at: EpochMilliseconds }
  | { type: "reversed"; number: string; issued_at: EpochMilliseconds }
  | { type: "credit_note"; order_invoice_id: string; number: string; issued_at: EpochMilliseconds }
  | { type: "reversal"; order_invoice_id: string; number: string; issued_at: EpochMilliseconds }
  | { type: "outside_invoice"; number: string; issued_on: CalendarDate; document: OutsideDocument }
  | { type: "outside_credit_note"; order_invoice_id: string; number: string; issued_on: CalendarDate; document: OutsideDocument };

export interface OrderInvoiceSummary {
  id: string;
  type: OrderInvoiceSummaryType;
  created_at: EpochMilliseconds;
}

export type OrderReceiptType =
  | "sale"
  | "advance"
  | "next_advance"
  | "advance_settle"
  | "advance_return"
  | "advance_correction"
  | "final"
  | "refund"
  | "correction"
  | "copy";

export type OrderTaxCoreReceiptState =
  | { type: "requested" }
  | { type: "sending" }
  | { type: "done"; invoice_number: string; verification_url: string }
  | { type: "confirmed_issued"; invoice_number: string }
  | { type: "refused" }
  | { type: "unknown" }
  | { type: "confirmed_not_issued" };

export type OrderFbihPrinterReceiptState =
  | { type: "requested" }
  | { type: "sending" }
  | { type: "done"; receipt_number: number }
  | { type: "written_by_hand"; hand_number: string }
  | { type: "printing_after_hand"; hand_number: string }
  | { type: "done_after_hand"; hand_number: string; receipt_number: number }
  | { type: "print_failed_after_hand"; hand_number: string }
  | { type: "confirmed_issued"; receipt_number: number }
  | { type: "refused" }
  | { type: "unknown" }
  | { type: "confirmed_not_issued" };

export type OrderCroatiaReceiptState =
  | { type: "requested" }
  | { type: "sending" }
  | { type: "done"; jir: string }
  | { type: "issued_offline" }
  | { type: "delivering" }
  | { type: "refused" };

export type OrderReceiptDocument =
  | { type: "tax_core"; state: OrderTaxCoreReceiptState }
  | { type: "fbih_printer"; state: OrderFbihPrinterReceiptState }
  | { type: "croatia_cis"; number: string; state: OrderCroatiaReceiptState };

export interface OrderReceipt {
  id: string;
  type: OrderReceiptType;
  document: OrderReceiptDocument;
  created_at: EpochMilliseconds;
}

export type OrderRecordLineType =
  | {
      type: "product";
      product_id: string;
      variant_id: string;
      party: Party;
      cancelled_units: UnitSpan[];
      record_ids: string[];
      discounts: CartDiscount[];
      sku: OptionalText;
      price: OrderLinePrice;
      fulfillment: OrderLineFulfillment;
      grant_draws: ProductGrantDraw[];
      allocations: ProductAllocation[];
      document_item: DocumentItem;
      status: OrderLineStatus;
    }
  | {
      type: "booking";
      space_type: OrderSpaceType;
      booking_offering_id: string;
      booking_service_id: string;
      location_id: string;
      identity_id: string;
      interval: TimeRange;
      timezone: string;
      guests: number;
      resources: OrderBookingResource[];
      record_ids: string[];
      discounts: CartDiscount[];
      pass_session: OrderBookingSession;
      price: AcceptedPrice;
      billed_quantity: number;
      money: LineMoney;
      document_item: DocumentItem;
      changes: OrderBookingChange[];
      status: OrderBookingStatus;
    }
  | {
      type: "booking_addon";
      parent_order_line_id: string;
      rule_id: string;
      booking_offering_id: string;
      booking_service_id: string;
      interval: TimeRange;
      resources: OrderBookingResource[];
      price: BookingAddonPrice;
      billed_quantity: number;
      money: LineMoney;
      document_item: DocumentItem;
      status: BookingAddonStatus;
    }
  | {
      type: "subscription";
      grant_id: string;
      grant_version_id: string;
      access_offering_id: string;
      access_plan_id: string;
      access_id: string;
      is_renewal: boolean;
      period: SubscriptionOccurrence;
      record_ids: string[];
      discounts: CartDiscount[];
      fee: OrderSubscriptionFee;
      application: SubscriptionApplication;
      switch: SwitchAdjustment;
      revocation: AccessRevocationStatus;
      status: OrderLineStatus;
    }
  | {
      type: "rental";
      rental_id: string;
      variant_id: string;
      parent_order_line_id: string;
      sku: OptionalText;
      inventory_item_id: string;
      place: RentalPlace;
      money: LineMoney;
      document_item: DocumentItem;
      status: OrderLineStatus;
    }
  | {
      type: "custom";
      record_ids: string[];
      discounts: CartDiscount[];
      quantity: number;
      money: LineMoney;
      document_item: DocumentItem;
      status: OrderLineStatus;
    };

export interface OrderRecordLine {
  id: string;
  space_id: string;
  order_id: string;
  position: number;
  type: OrderRecordLineType;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface OrderBookingItem {
  space_id: string;
  order_id: string;
  order_number: string;
  identity_id: string;
  contact: OrderContact;
  line: OrderRecordLine;
  addons: OrderRecordLine[];
}

export interface OrderBookingItemFullRow extends OrderBookingItem {
  type: "full";
  source: OrderSource;
  sales_channel_id: string;
  booking_line_count: number;
  live_invoice: OrderInvoice | null;
  access: PermissionAction;
}

export interface OrderBookingItemTakenResource {
  booking_resource_id: string;
  interval: TimeRange;
  intervals: TimeRange[];
}

export interface OrderBookingItemTakenRow {
  type: "taken";
  space_id: string;
  location_id: string;
  interval: TimeRange;
  resources: OrderBookingItemTakenResource[];
}

export type OrderBookingItemRow = OrderBookingItemFullRow | OrderBookingItemTakenRow;

export interface OrderBookingItemReminder {
  automation_id: string;
  automation_node_id: string;
  result: ReminderResult | null;
  sent_at: EpochMilliseconds | null;
}

export interface FindOrderBookingRemindersParams {
  space_id: string;
  order_id: string;
  order_booking_item_id: string;
}

export type OrderProduct =
  | { type: "found"; id: string; key: string }
  | { type: "gone"; id: string };

export interface FindOrderProductsParams {
  space_id: string;
  order_id: string;
  ids: string[];
}

export interface StorefrontFindOrderProductsParams {
  space_id: string;
  order_id: string;
  ids: string[];
}

export type OrderSourceFilter = OrderSource["type"];

export type OrderItemStatusFilter = "pending" | "confirmed" | "cancelled";

export type OrderBookingStatusFilter =
  | "pending"
  | "upcoming"
  | "waiting"
  | "in_progress"
  | "attended"
  | "no_show"
  | "cancelled";

export interface FindOrdersBySearchParams {
  space_id: string;
  ids?: never;
  identity_id?: string;
  company_id?: string;
  company_location_id?: string;
  statuses?: OrderStatus[];
  delivery_steps?: OrderDeliveryStep[];
  sources?: OrderSourceFilter[];
  product_statuses?: OrderItemStatusFilter[];
  booking_statuses?: OrderBookingStatusFilter[];
  product_ids?: string[];
  booking_service_ids?: string[];
  booking_resource_ids?: string[];
  from?: EpochMilliseconds;
  to?: EpochMilliseconds;
  query?: string;
  sort_field?: "number" | "created_at" | "updated_at" | "status" | "price";
  sort_direction?: SortDirection;
  created_at_from?: EpochMilliseconds;
  created_at_to?: EpochMilliseconds;
  updated_at_from?: EpochMilliseconds;
  grant_ids?: string[];
  limit?: number;
  cursor?: string | null;
}

export interface FindOrdersByIdsParams {
  space_id: string;
  ids: string[];
  identity_id?: never;
  company_id?: never;
  company_location_id?: never;
  statuses?: never;
  delivery_steps?: never;
  sources?: never;
  product_statuses?: never;
  booking_statuses?: never;
  product_ids?: never;
  booking_service_ids?: never;
  booking_resource_ids?: never;
  from?: never;
  to?: never;
  query?: never;
  sort_field?: never;
  sort_direction?: never;
  created_at_from?: never;
  created_at_to?: never;
  updated_at_from?: never;
  grant_ids?: never;
  limit?: never;
  cursor?: never;
}

export type FindOrdersParams = FindOrdersBySearchParams | FindOrdersByIdsParams;

export type OrderSearchScope = "own" | "company" | "space";

export interface OrderFindParams extends Omit<FindOrdersBySearchParams, "ids"> {
  index: string;
  scope?: OrderSearchScope;
}

export type StorefrontOrderFindParams = Omit<OrderFindParams, "delivery_steps">;

export interface GetOrderParams {
  space_id: string;
  id: string;
}

export interface UpdateOrderParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  contact: OrderContactInput;
}

export interface ExtendOrderPaymentDeadlineParams {
  space_id: string;
  order_id: string;
  expected_updated_at: EpochMilliseconds;
  expires_at: EpochMilliseconds;
}

export interface CorrectOrderDeliveryAddressParams {
  space_id: string;
  order_id: string;
  delivery_id: string;
  expected_updated_at: EpochMilliseconds;
  address: PostalAddressInput;
}

export interface FindOrderBookingItemsParams {
  space_id: string;
  identity_id?: string;
  location_id?: string;
  not_invoiced?: boolean;
  booking_service_ids?: string[];
  booking_resource_ids?: string[];
  statuses?: OrderBookingStatusFilter[];
  from?: EpochMilliseconds;
  to?: EpochMilliseconds;
  query?: string;
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface OrderBookingItemsFindParams extends FindOrderBookingItemsParams {
  index: string;
}

export interface RevokeOrderFilesParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  line_id: string;
  effective_at: EpochMilliseconds;
  reason: string;
}

export interface CancelOrderBookingItemParams {
  space_id: string;
  order_id: string;
  order_booking_item_id: string;
  order_credit_id: string;
  expected_updated_at: EpochMilliseconds;
  notify_party: boolean;
  settlement: OrderCancelSettlement;
  cashier_name?: string | null;
  cashier_tax_id?: string | null;
  fiscal_device_id?: string;
}

export interface RescheduleOrderBookingItemParams {
  space_id: string;
  order_id: string;
  order_booking_item_id: string;
  expected_updated_at: EpochMilliseconds;
  starts_at: EpochMilliseconds;
}

export interface RescheduleOrderBookingSeriesParams {
  space_id: string;
  order_id: string;
  order_booking_item_id: string;
  expected_updated_at: EpochMilliseconds;
  update: OrderBookingItemUpdate;
  notify_party: boolean;
  allow_overbook: boolean;
}

export type OrderBookingItemUpdate =
  | { type: "move"; starts_at: EpochMilliseconds; location_id: string; resources: BookingResourcePick[] }
  | { type: "start"; starts_at: EpochMilliseconds }
  | { type: "length"; ends_at: EpochMilliseconds }
  | { type: "branch"; location_id: string }
  | { type: "offering"; booking_offering_id: string }
  | { type: "resource"; rule_id: string; booking_resource_id: string }
  | { type: "addon"; order_line_id: string; starts_at: EpochMilliseconds; resources: BookingResourcePick[] }
  | { type: "add_addon"; rule_id: string; booking_offering_id: string; resources: BookingResourcePick[] };

export interface UpdateOrderBookingItemParams {
  space_id: string;
  order_id: string;
  order_booking_item_id: string;
  expected_updated_at: EpochMilliseconds;
  update: OrderBookingItemUpdate;
  notify_party: boolean;
  allow_overbook: boolean;
}

export interface TakeOffOrderBookingAddonParams {
  space_id: string;
  order_id: string;
  order_booking_item_id: string;
  line_id: string;
  order_credit_id: string;
  expected_updated_at: EpochMilliseconds;
  cashier_name?: string | null;
  cashier_tax_id?: string | null;
  fiscal_device_id?: string;
}

export interface CancelOrderProductItemParams {
  space_id: string;
  order_id: string;
  line_id: string;
  order_credit_id: string;
  expected_updated_at: EpochMilliseconds;
  notify_party: boolean;
  units: UnitSpan[];
  cashier_name?: string | null;
  cashier_tax_id?: string | null;
  fiscal_device_id?: string;
}

export interface CancelOrderParams {
  space_id: string;
  order_id: string;
  expected_updated_at: EpochMilliseconds;
  notify_party: boolean;
  end_subscriptions: boolean;
  settlement: OrderCancelSettlement;
  cashier_name?: string | null;
  cashier_tax_id?: string | null;
  fiscal_device_id?: string;
}

export interface MarkOrderBookingItemParams {
  space_id: string;
  order_id: string;
  order_booking_item_id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface SupplyOrderBookingItemParams extends MarkOrderBookingItemParams {
  fiscal_device_id: string | null;
  cashier_name?: string | null;
  cashier_tax_id?: string | null;
}

export type StepOrderBookingItemParams =
  | (MarkOrderBookingItemParams & { step: "upcoming" | "waiting" | "in_progress" })
  | (SupplyOrderBookingItemParams & { step: "attended" | "no_show" });

export interface AnswerOrderBookingItemParams {
  space_id: string;
  order_id: string;
  order_booking_item_id: string;
  expected_updated_at: EpochMilliseconds;
  answer: BookingAnswer;
}

export interface ResendOrderCopyParams {
  space_id: string;
  order_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface GetOrderFinancialSummaryParams {
  space_id: string;
  id: string;
}

export type OrderFinancialConcern =
  | { type: "payment_hold"; payment_id: string }
  | { type: "payment_unknown"; payment_id: string }
  | { type: "refund_unknown"; payment_id: string; refund_id: string }
  | { type: "open_dispute"; payment_id: string }
  | { type: "overpayment" };

export interface OrderFinancialSummary {
  currency: Currency;
  total: number;
  active_credit: number;
  due: number;
  paid: number;
  refunded: number;
  refund_pending: number;
  disputed: number;
  transferred_out: number;
  net_paid: number;
  outstanding: number;
  overpayment: number;
  concerns: OrderFinancialConcern[];
}

export interface FindOrderFinancialSummariesParams {
  space_id: string;
  order_ids: string[];
}

export interface OrderFinancialSummaryOfOrder {
  order_id: string;
  summary: OrderFinancialSummary;
}

export interface GetOrderPaymentParams {
  space_id: string;
  order_id: string;
  payment_id: string;
}

export interface FindOrderPaymentsParams {
  space_id: string;
  order_id: string;
}

export interface ResumeOrderPaymentParams {
  space_id: string;
  order_id: string;
  return_url?: string | null;
}

export interface CheckoutOrderPaymentParams {
  space_id: string;
  order_id: string;
  id?: string;
  payment_option_id: string;
  return_url?: string;
}

export type StorefrontFindOrdersParams = CompanyPartyQuery & {
  space_id: string;
} & Omit<FindOrdersBySearchParams, "space_id" | "ids" | "identity_id" | "company_id" | "company_location_id" | "delivery_steps">;

export interface StorefrontGetOrderParams {
  space_id: string;
  id: string;
}

export interface StorefrontDisputeOrderIdentityParams {
  space_id: string;
  order_id: string;
}

export interface StorefrontCancelOrderBookingItemParams {
  space_id: string;
  order_id: string;
  order_booking_item_id: string;
  order_credit_id: string;
  expected_updated_at: EpochMilliseconds;
}

export type StorefrontRescheduleOrderBookingItemParams = RescheduleOrderBookingItemParams;

export interface StorefrontAnswerOrderBookingItemParams {
  space_id: string;
  order_id: string;
  order_booking_item_id: string;
  starts_at: EpochMilliseconds;
  answer: BookingAnswer;
}

export interface AnswerBookingByLinkParams {
  space_id: string;
  token: string;
  answer: BookingAnswer;
}

export interface StorefrontOrderPaymentParams {
  space_id: string;
  order_id: string;
  payment_id: string;
}

export interface StorefrontOrderInvoiceParams {
  space_id: string;
  order_id: string;
  order_invoice_id: string;
}

export interface StorefrontFindOrderPaymentsParams {
  space_id: string;
  order_id: string;
}

export interface StorefrontFindOrdersPaymentsParams {
  space_id: string;
  order_ids: string[];
}

export interface StorefrontResumeOrderPaymentParams {
  space_id: string;
  order_id: string;
  return_url?: string | null;
}

export type StorefrontCheckoutOrderPaymentParams = CheckoutOrderPaymentParams;

export interface StorefrontRetainedOrderTokenParams {
  space_id: string;
  order_id: string;
}

export interface StorefrontDownloadOrderFileParams {
  space_id: string;
  order_id: string;
  line_id: string;
  media_id: string;
}

export interface FindOwnBookingResourceBookingsParams {
  id: string;
  from: EpochMilliseconds;
  to: EpochMilliseconds;
}

export type BookingResourceScheduleRow =
  | {
      type: "booking";
      space_id: string;
      order_id: string;
      order_number: string;
      identity_id: string;
      contact: OrderContact;
      interval: TimeRange;
      line: OrderRecordLine;
      addons: OrderRecordLine[];
    }
  | { type: "busy"; interval: TimeRange };

export function orderLinesOfType<L extends OrderLine, T extends OrderLineTypeName>(
  order: { lines: readonly L[] } | null,
  type: T,
): OrderLineOfType<L, T>[] {
  return (order?.lines ?? []).filter(
    (line): line is OrderLineOfType<L, T> => line.type.type === type,
  );
}

export function orderProductLines<L extends OrderLine>(order: { lines: readonly L[] } | null) {
  return orderLinesOfType(order, "product");
}

export function orderBookingLines<L extends OrderLine>(order: { lines: readonly L[] } | null) {
  return orderLinesOfType(order, "booking");
}

export function orderBookingAddonLines(
  order: { lines: readonly OrderLine[] } | null,
  parentOrderLineId?: string,
): OrderBookingAddonLine[] {
  return orderLinesOfType(order, "booking_addon").filter(
    (line) => parentOrderLineId === undefined || line.type.parent_order_line_id === parentOrderLineId,
  );
}

export function orderSubscriptionLines<L extends OrderLine>(order: { lines: readonly L[] } | null) {
  return orderLinesOfType(order, "subscription");
}

export function orderRentalLines<L extends OrderLine>(order: { lines: readonly L[] } | null) {
  return orderLinesOfType(order, "rental");
}
