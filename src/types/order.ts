import type { CalendarMonth, EpochMilliseconds } from "./time";
import type {
  Acting,
  CommerceParty,
  CompanyPartyQuery,
  ContactName,
  Currency,
  DeliveryDestination,
  OptionalAddress,
  OptionalEmailContact,
  OptionalPhone,
  OptionalText,
  PlaceOfSale,
  PostalAddressInput,
  PurchaseOrder,
  SortDirection,
  TaxMode,
  TaxRate,
  TimeRange,
  UnitSpan,
  Weight,
  When,
} from "./common";
import type { PaymentTerms } from "./company";
import type { InventoryTracking } from "./inventory";
import type { BookingResourcePick } from "./product";
import type { DeliveryEstimate, ShippingFulfillment } from "./shipping";
import type { AcceptedPrice } from "./price";
import type {
  AccessRuleChoice,
  SubscriptionOccurrence,
  SwitchAdjustment,
} from "./subscription";
import type { DocumentItem, OrderInvoice, OutsideDocument, UnissuedInvoiceReason } from "./invoice";
import type { ReminderResult } from "./notification";
import type { OrderCredit, OrderMoneyLeft } from "./orderCredit";
import type { PermissionAction } from "./permission";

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
  | { type: "disputed_unconfirmed" }
  | { type: "unconfirmed" }
  | { type: "confirmed" };

export type OrderCaller = { type: "number"; number: string } | { type: "withheld" } | { type: "erased" };

export type OrderSource =
  | { type: "client"; cart_id: string; session_id?: string; acting?: Acting; identity: OrderIdentity }
  | {
      type: "reorder";
      cart_id: string;
      session_id?: string;
      order_id: string;
      identity: OrderIdentity;
      acting?: Acting;
    }
  | { type: "space"; cart_id: string; identity: OrderIdentity }
  | {
      type: "agent_call";
      cart_id: string;
      step_id: string;
      conversation_message_id?: string;
      caller?: OrderCaller;
      identity: OrderIdentity;
    }
  | { type: "agent_chat"; cart_id: string; step_id: string; conversation_message_id?: string; identity: OrderIdentity }
  | { type: "renewal"; recovery: RenewalRecovery };

export interface OrderContact {
  email: OptionalEmailContact;
  name: ContactName;
  phone: OptionalPhone;
}

export interface OrderContactInput {
  email: OptionalEmailContact;
  name: ContactName;
  phone: string | null;
}

export interface OrderTaxRegistration {
  country: string;
  region: OptionalText;
  identifier: string;
}

export type OrderBuyerTax =
  | { type: "standard"; registrations: OrderTaxRegistration[] }
  | { type: "reverse_charge"; registration: OrderTaxRegistration }
  | { type: "exempt"; reason: string; registrations: OrderTaxRegistration[] };

export type OrderBuyer =
  | { type: "identity" }
  | {
      type: "company";
      company_id: string;
      name: string;
      purchase_order: PurchaseOrder;
      tax: OrderBuyerTax;
    }
  | {
      type: "company_location";
      company_location_id: string;
      company_name: string;
      location_name: string;
      purchase_order: PurchaseOrder;
      tax: OrderBuyerTax;
    };

export type OnAccountApproval = { type: "buyer_terms" } | { type: "manual"; reason?: string };

export type OrderCollection =
  | { type: "free" }
  | { type: "payment_option"; payment_option_id: string }
  | { type: "subscription" }
  | {
      type: "on_account";
      payment_option_id: string;
      terms: PaymentTerms;
      due_at: EpochMilliseconds;
      approval: OnAccountApproval;
    };

export type OrderCancellationReason =
  | "space_cancelled"
  | "buyer_cancelled"
  | "payment_failed"
  | "expired";

export type OrderPaymentWait =
  | { type: "checkout"; expires_at: EpochMilliseconds }
  | { type: "renewal" }
  | { type: "manual" };

export type OrderLineStatus =
  | { type: "pending"; wait: OrderPaymentWait }
  | { type: "confirmed" }
  | { type: "cancelled"; reason: OrderCancellationReason };

export type OrderLineOrigin =
  | { type: "direct" }
  | { type: "subscription"; order_line_id: string; grant_item_id: string };

export type AccessRevocationStatus =
  | { type: "not_revoked" }
  | { type: "revoked"; effective_at: EpochMilliseconds; reason?: string };

export interface OrderInventoryRequirement {
  inventory_item_id: string;
  quantity: number;
  weight: Weight;
  tracking: InventoryTracking;
  sku: OptionalText;
}

export type OrderLineFulfillment =
  | { type: "none" }
  | { type: "digital_files"; media_ids: string[]; revocation: AccessRevocationStatus }
  | { type: "digital_current_files"; revocation: AccessRevocationStatus }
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
  | { type: "subscription_allocation" };

export interface OrderDiscount {
  promotion_id: string;
  amount: number;
}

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
  | { type: "exempt"; reason: string };

export type LineTax =
  | { type: "own"; tax_category_id: string; treatment: LineTaxTreatment }
  | { type: "reverse_charge"; tax_category_id: string }
  | { type: "buyer_exempt"; tax_category_id: string };

export interface LineMoney {
  unit_price: number;
  discounts: OrderDiscount[];
  tax: LineTax;
}

export interface RentalMoney {
  line_price: number;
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
  | { type: "own"; tax_category_id: string; treatment: LineTaxTreatment }
  | { type: "reverse_charge"; tax_category_id: string }
  | { type: "buyer_exempt"; tax_category_id: string }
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
  money: LineMoney;
}

export interface ProductGrantDraw {
  grant_item_id: string;
  window: UsageWindow;
  units: UnitSpan;
  amount: number;
}

export interface OrderBookingResource {
  rule_id: string;
  booking_resource_id: string;
  units: number;
  intervals: TimeRange[];
}

export type OrderBookingSession =
  | { type: "none" }
  | { type: "from_grant"; grant_id: string; grant_item_id: string; window: UsageWindow }
  | {
      type: "from_this_order";
      grant_id: string;
      grant_item_id: string;
      window: UsageWindow;
      order_line_id: string;
    };

export type BookingSupplementPrice = { type: "included" } | { type: "listed"; price_id: string; amount: number };

export type BookingSupplementStatus =
  | { type: "booked" }
  | { type: "removed"; at: EpochMilliseconds }
  | { type: "visit_cancelled"; at: EpochMilliseconds };

export type OrderBookingChangeType =
  | {
      type: "moved";
      previous_interval: TimeRange;
      previous_location_id: string;
      previous_resources: OrderBookingResource[];
    }
  | {
      type: "supplement_moved";
      order_line_id: string;
      previous_interval: TimeRange;
      previous_resources: OrderBookingResource[];
    }
  | { type: "supplement_added"; order_line_id: string }
  | { type: "offering_changed"; previous_booking_offering_id: string };

export interface OrderBookingChange {
  type: OrderBookingChangeType;
  at: EpochMilliseconds;
}

export type BookingResponder =
  | { type: "link" }
  | { type: "identity" }
  | { type: "agent"; step_id: string; conversation_message_id: string }
  | { type: "space" };

export type BookingResponse =
  | { type: "unanswered" }
  | { type: "coming"; responder?: BookingResponder; at: EpochMilliseconds }
  | { type: "change_requested"; responder?: BookingResponder; at: EpochMilliseconds };

export type BookingAnswer = "coming" | "change_requested";

export type OrderBookingAttendance =
  | { type: "upcoming"; response: BookingResponse }
  | { type: "waiting"; arrived: EpochMilliseconds }
  | { type: "in_progress"; arrived: EpochMilliseconds; started: EpochMilliseconds }
  | { type: "attended"; arrived: When; started: When; finished: EpochMilliseconds }
  | { type: "no_show"; marked: EpochMilliseconds };

export interface BookingAnswerResult {
  order_id: string;
  order_booking_item_id: string;
  starts_at: EpochMilliseconds;
  response: BookingResponse;
}

export type VisitStep = "upcoming" | "waiting" | "in_progress" | "attended" | "no_show";

export type OrderBookingStatus =
  | { type: "pending"; expires_at: EpochMilliseconds }
  | { type: "confirmed"; attendance: OrderBookingAttendance }
  | { type: "cancelled"; reason: OrderCancellationReason };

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
      product_id: string | null;
      variant_id: string;
      buyer?: CommerceParty;
      origin: OrderLineOrigin;
      quantity: number;
      cancelled_units: UnitSpan[];
      record_ids: string[];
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
      booking_offering_id: string;
      booking_service_id: string;
      location_id: string;
      identity_id?: string;
      interval: TimeRange;
      timezone: string;
      guests: number;
      resources: OrderBookingResource[];
      record_ids: string[];
      session: OrderBookingSession;
      price: AcceptedPrice;
      billed_quantity: number;
      money: LineMoney;
      document_item: DocumentItem;
      changes: OrderBookingChange[];
      status: OrderBookingStatus;
      own_change?: OwnBookingChange;
    }
  | {
      type: "booking_supplement";
      parent_order_line_id: string;
      rule_id: string;
      booking_offering_id: string;
      booking_service_id: string;
      interval: TimeRange;
      resources: OrderBookingResource[];
      session: OrderBookingSession;
      price: BookingSupplementPrice;
      billed_quantity: number;
      money: LineMoney;
      document_item: DocumentItem;
      status: BookingSupplementStatus;
    }
  | {
      type: "subscription";
      grant_id: string;
      grant_version_id: string;
      access_offering_id: string;
      access_plan_id: string;
      access_id: string;
      price_id: string;
      benefits: AccessRuleChoice[];
      is_renewal: boolean;
      occurrence: SubscriptionOccurrence;
      record_ids: string[];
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
      product_id: string | null;
      variant_id: string;
      order_line_id: string;
      sku: OptionalText;
      inventory_requirements: OrderInventoryRequirement[];
      money: RentalMoney;
      status: OrderLineStatus;
    };

export type OrderLineTypeName = OrderLineType["type"];

export interface OrderLine {
  id: string;
  space_id: string;
  space_type: OrderSpaceType;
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

export type OrderBookingSupplementLine = OrderLineOfType<OrderLine, "booking_supplement">;

export type OrderSubscriptionLine = OrderLineOfType<OrderLine, "subscription">;

export type OrderRentalLine = OrderLineOfType<OrderLine, "rental">;

export type DeliveryPricing =
  | { type: "rate"; shipping_rate_id: string }
  | { type: "subscription"; access_rule_ids: string[] };

export type DeliveryTiming = { type: "asap" } | { type: "window"; window: TimeRange };

export interface OrderDelivery {
  id: string;
  space_id: string;
  order_id: string;
  position: number;
  zone_id: string;
  destination: DeliveryDestination;
  shipping_method_id: string;
  shipping_profile_id: string;
  fulfillment: ShippingFulfillment;
  pricing: DeliveryPricing;
  timing: DeliveryTiming;
  delivery_estimate: DeliveryEstimate;
  rental_ids: string[];
  money: DeliveryMoney;
  document_item: DocumentItem;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type OrderPromotionActivation =
  | { type: "code"; promotion_code_id: string; code: string }
  | { type: "automatic" };

export type PromotionBuyerKey =
  | { type: "identity"; identity_id: string }
  | { type: "email"; email: string }
  | { type: "phone"; number: string }
  | { type: "company"; company_id: string }
  | { type: "company_location"; company_location_id: string };

export type OrderPromotionUsage =
  | { type: "applied" }
  | { type: "applied_for_buyer"; buyer: PromotionBuyerKey }
  | { type: "returned" };

export interface OrderPromotion {
  promotion_id: string;
  promotion_key: string;
  activation: OrderPromotionActivation;
  usage: OrderPromotionUsage;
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

export type OrderPrivacy =
  | { type: "active" }
  | { type: "erased"; at: EpochMilliseconds };

export interface Order {
  id: string;
  number: string;
  space_id: string;
  source: OrderSource;
  identity_id: string;
  contact: OrderContact;
  buyer: OrderBuyer;
  market_id: string;
  sales_channel_id: string;
  place_of_sale: PlaceOfSale;
  tax_mode: TaxMode;
  collection: OrderCollection;
  lines: OrderLine[];
  deliveries: OrderDelivery[];
  delivery_step?: OrderDeliveryStep;
  due_now: number;
  currency: Currency;
  promotions: OrderPromotion[];
  billing_address: OptionalAddress;
  privacy: OrderPrivacy;
  language: string;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
  status: OrderStatus;
  totals: OrderTotals;
  access?: PermissionAction;
  invoices?: OrderInvoiceSummary[];
  receipts?: OrderReceipt[];
  credits?: OrderCredit[];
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
  | { type: "outside_invoice"; number: string; document: OutsideDocument }
  | { type: "outside_credit_note"; order_invoice_id: string; number: string; document: OutsideDocument };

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
  | { type: "done_on_other_device"; invoice_number: string }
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
  | { type: "done_on_other_device"; receipt_number: string }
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

export interface OrderBookingItem {
  space_id: string;
  order_id: string;
  order_number: string;
  identity_id: string;
  contact: OrderContact;
  line: OrderBookingLine;
  supplements: OrderBookingSupplementLine[];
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

export interface ClientFindOrderProductsParams {
  space_id: string;
  order_id: string;
  ids: string[];
}

export type OrderSourceFilter = OrderSource["type"];

export type OrderItemStatusFilter = "pending" | "confirmed" | "cancelled";

export type OrderBookingStatusFilter =
  | "pending"
  | "confirmed"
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

export type ClientOrderFindParams = Omit<OrderFindParams, "delivery_steps">;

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

export interface RevokeOrderAccessParams {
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
  notify_user: boolean;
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
  notify_user: boolean;
  allow_overbook?: boolean;
}

export interface ResizeOrderBookingItemParams {
  space_id: string;
  order_id: string;
  order_booking_item_id: string;
  expected_updated_at: EpochMilliseconds;
  ends_at: EpochMilliseconds;
}

export type OrderBookingItemUpdate =
  | { type: "start"; starts_at: EpochMilliseconds }
  | { type: "length"; ends_at: EpochMilliseconds }
  | { type: "branch"; location_id: string }
  | { type: "offering"; booking_offering_id: string }
  | { type: "resource"; rule_id: string; booking_resource_id: string }
  | { type: "supplement"; order_line_id: string; starts_at: EpochMilliseconds; resources: BookingResourcePick[] }
  | { type: "add_supplement"; rule_id: string; booking_offering_id: string; resources: BookingResourcePick[] };

export interface UpdateOrderBookingItemParams {
  space_id: string;
  order_id: string;
  order_booking_item_id: string;
  expected_updated_at: EpochMilliseconds;
  update: OrderBookingItemUpdate;
  notify_user: boolean;
  allow_overbook?: boolean;
}

export interface TakeOffOrderBookingSupplementParams {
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
  notify_user: boolean;
  units: UnitSpan[];
  cashier_name?: string | null;
  cashier_tax_id?: string | null;
  fiscal_device_id?: string;
}

export interface CancelOrderParams {
  space_id: string;
  order_id: string;
  expected_updated_at: EpochMilliseconds;
  notify_user: boolean;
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

export interface ResendOrderReceiptParams {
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
  | { type: "excess_collection" };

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
  excess: number;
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

export type ClientFindOrdersParams = CompanyPartyQuery & {
  space_id: string;
} & Omit<FindOrdersBySearchParams, "space_id" | "ids" | "identity_id" | "company_id" | "company_location_id" | "delivery_steps">;

export interface ClientGetOrderParams {
  space_id: string;
  id: string;
}

export interface ClientDisputeOrderIdentityParams {
  space_id: string;
  order_id: string;
}

export interface ClientCancelOrderBookingItemParams {
  space_id: string;
  order_id: string;
  order_booking_item_id: string;
  order_credit_id: string;
  expected_updated_at: EpochMilliseconds;
}

export type ClientRescheduleOrderBookingItemParams = Omit<
  RescheduleOrderBookingItemParams,
  "notify_user" | "allow_overbook"
>;

export interface ClientAnswerOrderBookingItemParams {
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

export interface ClientOrderPaymentParams {
  space_id: string;
  order_id: string;
  payment_id: string;
}

export interface ClientOrderInvoiceParams {
  space_id: string;
  order_id: string;
  order_invoice_id: string;
}

export interface ClientFindOrderPaymentsParams {
  space_id: string;
  order_id: string;
}

export interface ClientFindOrdersPaymentsParams {
  space_id: string;
  order_ids: string[];
}

export interface ClientResumeOrderPaymentParams {
  space_id: string;
  order_id: string;
  return_url?: string | null;
}

export type ClientCheckoutOrderPaymentParams = CheckoutOrderPaymentParams;

export interface ClientRetainedOrderTokenParams {
  space_id: string;
  order_id: string;
}

export interface ClientDownloadOrderAssetParams {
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
      line: OrderBookingLine;
      supplements: OrderBookingSupplementLine[];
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

export function orderBookingSupplementLines(
  order: { lines: readonly OrderLine[] } | null,
  parentOrderLineId?: string,
): OrderBookingSupplementLine[] {
  return orderLinesOfType(order, "booking_supplement").filter(
    (line) => parentOrderLineId === undefined || line.type.parent_order_line_id === parentOrderLineId,
  );
}

export function orderSubscriptionLines<L extends OrderLine>(order: { lines: readonly L[] } | null) {
  return orderLinesOfType(order, "subscription");
}

export type OrderRefusalCode = "ORDER.ERASED";

export function orderRentalLines<L extends OrderLine>(order: { lines: readonly L[] } | null) {
  return orderLinesOfType(order, "rental");
}
