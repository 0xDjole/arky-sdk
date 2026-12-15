import type { Duration, EpochMilliseconds } from "./time";
import type {
  Acting,
  CompanyPartyQuery,
  ContactName,
  Currency,
  OptionalAddress,
  OptionalEmailContact,
  PlaceOfSale,
  PostalAddress,
  PurchaseOrder,
  SortDirection,
  TaxMode,
  TaxRate,
  TimeRange,
  UnitSpan,
} from "./common";
import type { PaymentTerms } from "./company";
import type { InventoryTracking } from "./inventory";
import type { BackorderPolicy, BookingResourceDemand } from "./product";
import type { DeliveryEstimate } from "./shipping";
import type { AcceptedPrice, PriceRef } from "./price";
import type { SubscriptionOccurrence, SubscriptionTerms, SwitchAdjustment } from "./subscription";
import type { DocumentItem, Invoice, OutsideCreditNoteDocument, OutsideInvoiceDocument } from "./invoice";
import type { ReminderResult } from "./notification";
import type { ClientOrderReduction, OrderMoneyLeft } from "./orderReduction";
import type { ProductVariantMeasure } from "./product";
import type { Field } from "./field";
import type { PermissionAction } from "./permission";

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

export type OrderCaller = { type: "number"; number: string } | { type: "withheld" };

export type OrderSource =
  | { type: "client"; cart_id: string; session_id: string; acting: Acting; identity: OrderIdentity }
  | { type: "reorder"; cart_id: string; session_id: string; order_id: string; acting: Acting }
  | { type: "tenant"; cart_id: string; identity: OrderIdentity }
  | {
      type: "agent_call";
      cart_id: string;
      agent_id: string;
      conversation_message_id: string;
      caller: OrderCaller;
      identity: OrderIdentity;
    }
  | { type: "agent_chat"; cart_id: string; agent_id: string; conversation_message_id: string; identity: OrderIdentity }
  | { type: "renewal"; recovery: RenewalRecovery };

export interface OrderContact {
  email: OptionalEmailContact;
  name: ContactName;
  phone: string | null;
}

export interface OrderContactInput {
  email: OptionalEmailContact;
  name: ContactName;
  phone: string | null;
}

export interface OrderTaxRegistration {
  country: string;
  region: string | null;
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
      purchase_order: PurchaseOrder;
      tax: OrderBuyerTax;
    }
  | {
      type: "company_location";
      company_location_id: string;
      purchase_order: PurchaseOrder;
      tax: OrderBuyerTax;
    };

export type OnAccountApproval = { type: "buyer_terms" } | { type: "manual"; reason: string };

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
  | "tenant_cancelled"
  | "buyer_cancelled"
  | "payment_failed"
  | "expired";

export type OrderPaymentWait =
  | { type: "checkout"; expires_at: EpochMilliseconds }
  | { type: "renewal" }
  | { type: "manual" };

export type OrderLineItemStatus =
  | { type: "pending"; wait: OrderPaymentWait }
  | { type: "confirmed" }
  | { type: "cancelled"; reason: OrderCancellationReason };

export type OrderLineItemOrigin =
  | { type: "direct" }
  | { type: "subscription"; order_subscription_line_item_id: string; entitlement_id: string };

export interface OrderAccessRevocation {
  effective_at: EpochMilliseconds;
  reason: string;
}

export interface OrderInventoryRequirementSnapshot {
  inventory_item_id: string;
  inventory_item_key: string;
  quantity: number;
  weight_grams: number | null;
  tracking: InventoryTracking;
  sku: string | null;
}

export type OrderDigitalContent =
  | { type: "accepted_assets"; media_ids: string[] }
  | { type: "current_bundle" };

export type OrderProductFulfillmentSnapshot =
  | { type: "none" }
  | {
      type: "physical";
      inventory_requirements: OrderInventoryRequirementSnapshot[];
      backorder: BackorderPolicy;
    }
  | {
      type: "digital";
      content: OrderDigitalContent;
      revocation: OrderAccessRevocation | null;
    };

export type OrderLinePrice =
  | ({ type: "listed" } & PriceRef)
  | ({ type: "offer" } & PriceRef)
  | { type: "subscription_allocation" };

export interface OrderProductSnapshot {
  product_key: string;
  variant_sku: string | null;
  variant_fields: Field[];
  price: OrderLinePrice;
  fulfillment: OrderProductFulfillmentSnapshot;
  record_ids: string[];
  measure: ProductVariantMeasure;
}

export interface LineDiscount {
  promotion_id: string;
  amount: number;
}

export type TaxLineCalculation =
  | { type: "percentage"; rate: TaxRate }
  | { type: "compound_percentage"; rate: TaxRate }
  | { type: "fixed_per_unit"; unit_amount: number };

export interface TaxLine {
  base_amount: number;
  code: string | null;
  title: string;
  calculation: TaxLineCalculation;
  amount: number;
}

export type LineTaxTreatment =
  | { type: "rates"; lines: TaxLine[] }
  | { type: "not_collecting"; reason: string }
  | { type: "not_taxable"; reason: string }
  | { type: "zero_rated"; reason: string }
  | { type: "exempt"; reason: string };

export type DeliveryTaxSource =
  | { type: "own"; tax_category_id: string; tax_rule_id: string; treatment: LineTaxTreatment }
  | { type: "reverse_charge"; tax_category_id: string; tax_rule_id: string | null }
  | { type: "buyer_exempt"; tax_category_id: string; tax_rule_id: string | null };

export interface DeliveryTaxPart {
  line_item_id: string;
  span: UnitSpan;
  discounted_base_amount: number;
  tax: DeliveryTaxSource;
}

export type LineTax =
  | { type: "own"; tax_category_id: string; tax_rule_id: string; treatment: LineTaxTreatment }
  | { type: "reverse_charge"; tax_category_id: string; tax_rule_id: string | null }
  | { type: "buyer_exempt"; tax_category_id: string; tax_rule_id: string | null };

export interface LineMoney {
  unit_price: number;
  discounts: LineDiscount[];
  tax: LineTax;
}

export interface RentalMoney {
  line_price: number;
  discounts: LineDiscount[];
  tax: LineTax;
}

export interface DeliveryDiscount {
  promotion_id: string;
  amount: number;
}

export type DeliveryTax =
  | { type: "own"; tax_category_id: string; tax_rule_id: string; treatment: LineTaxTreatment }
  | { type: "reverse_charge"; tax_category_id: string; tax_rule_id: string | null }
  | { type: "buyer_exempt"; tax_category_id: string; tax_rule_id: string | null }
  | { type: "follow_goods"; parts: DeliveryTaxPart[] };

export interface DeliveryMoney {
  price: number;
  discounts: DeliveryDiscount[];
  tax: DeliveryTax;
}

export type TaxPlace =
  | { type: "delivery"; delivery_group_id: string }
  | { type: "billing" };

export interface ProductGrantDraw {
  grant_item_id: string;
  window: UsageWindow;
  amount: number;
  units: UnitSpan;
}

export interface ProductMoneyRun {
  span: UnitSpan;
  taxed_at: TaxPlace;
  money: LineMoney;
}

export interface OrderProductLineItem {
  id: string;
  origin: OrderLineItemOrigin;
  variant_id: string;
  quantity: number;
  cancelled_units: UnitSpan[];
  record_id: string | null;
  snapshot: OrderProductSnapshot;
  document_item: DocumentItem;
  status: OrderLineItemStatus;
  money_runs: ProductMoneyRun[];
  grant_draws: ProductGrantDraw[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
  product_id: string | null;
}


export interface OrderBookingSnapshot {
  service_key: string;
  resource_key: string;
  timezone: string;
  price: AcceptedPrice;
  document_item: DocumentItem;
}

export type OrderBookingLineAddOnPrice = { type: "free" } | { type: "listed"; price: PriceRef; amount: number };

export type OrderBookingLineAddOnStatus =
  | { type: "held" }
  | { type: "taken_off"; at: EpochMilliseconds };

export interface OrderBookingLineAddOn {
  resource_demand: BookingResourceDemand;
  booking_id: string;
  from: Duration;
  booking_offering_id: string;
  booking_service_id: string;
  booking_resource_id: string;
  service_key: string;
  resource_key: string;
  interval: TimeRange;
  capacity_intervals: TimeRange[];
  price: OrderBookingLineAddOnPrice;
  record_id: string | null;
  add_ons: OrderBookingLineAddOn[];
  status: OrderBookingLineAddOnStatus;
}

export type OrderBookingChangeType =
  | {
      type: "line";
      previous_interval: TimeRange;
      previous_booking_resource_id: string;
      previous_tenant_location_id: string;
    }
  | { type: "add_on"; booking_id: string; previous_interval: TimeRange; previous_booking_resource_id: string }
  | { type: "add_on_added"; booking_id: string }
  | { type: "offering_changed"; previous_booking_offering_id: string };

export interface OrderBookingChange {
  type: OrderBookingChangeType;
  at: EpochMilliseconds;
}

export type BookingResponder =
  | { type: "link" }
  | { type: "identity" }
  | { type: "agent"; agent_id: string; conversation_message_id: string }
  | { type: "tenant" };

export type BookingResponse =
  | { type: "unanswered" }
  | { type: "coming"; responder: BookingResponder; at: EpochMilliseconds }
  | { type: "change_requested"; responder: BookingResponder; at: EpochMilliseconds };

export type BookingAnswer = "coming" | "change_requested";

export interface VisitMark {
  at: EpochMilliseconds;
}

export type OptionalVisitMark = { type: "none" } | { type: "marked"; at: EpochMilliseconds };

export type OrderBookingAttendance =
  | { type: "upcoming"; response: BookingResponse }
  | { type: "waiting"; arrived: VisitMark }
  | { type: "in_progress"; arrived: VisitMark; started: VisitMark }
  | { type: "attended"; arrived: OptionalVisitMark; started: OptionalVisitMark; finished: VisitMark }
  | { type: "no_show"; marked: VisitMark };

export type VisitStep = "upcoming" | "waiting" | "in_progress" | "attended" | "no_show";

export type OrderBookingLineStatus =
  | { type: "pending"; expires_at: EpochMilliseconds }
  | { type: "confirmed"; attendance: OrderBookingAttendance }
  | { type: "cancelled"; reason: OrderCancellationReason };

export interface OrderBookingLineItem {
  resource_demand: BookingResourceDemand;
  id: string;
  booking_offering_id: string;
  booking_service_id: string;
  booking_resource_id: string;
  tenant_location_id: string;
  identity_id: string;
  interval: TimeRange;
  total_interval: TimeRange;
  capacity_intervals: TimeRange[];
  add_ons: OrderBookingLineAddOn[];
  capacity_units: number;
  record_id: string | null;
  snapshot: OrderBookingSnapshot;
  status: OrderBookingLineStatus;
  changes: OrderBookingChange[];
  money: LineMoney;
  session: OrderBookingLineSession;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type UsageWindow =
  | { type: "lifetime" }
  | { type: "calendar_month"; year: number; month: number }
  | { type: "interval"; index: number }
  | { type: "paid_period"; occurrence: number }
  | { type: "inside_paid_period"; occurrence: number; reset_index: number };

export type BookingLineSession =
  | { type: "none" }
  | {
      type: "subscription_session";
      grant_id: string;
      grant_item_id: string;
    };

export type OrderBookingLineSession =
  | { type: "none" }
  | {
      type: "subscription_session";
      grant_id: string;
      grant_item_id: string;
      window: UsageWindow;
      order_subscription_line_item_id: string | null;
    };

export interface OrderLineAccessOffering {
  id: string;
  key: string;
  fields: Field[];
}

export interface OrderLineAccess {
  id: string;
  key: string;
  fields: Field[];
}

export type OrderSubscriptionFee =
  | { type: "none" }
  | { type: "fee"; document_item: DocumentItem; money: LineMoney };

export interface OrderSubscriptionLineItem {
  id: string;
  accepted_terms: SubscriptionTerms;
  grant_id: string;
  applied_grant_id: string | null;
  applied_at: EpochMilliseconds | null;
  renewal_of_grant_id: string | null;
  switch_adjustment: SwitchAdjustment | null;
  terms_id: string;
  offering_id: string;
  access_id: string;
  price_id: string;
  occurrence: SubscriptionOccurrence;
  fee: OrderSubscriptionFee;
  revocation: OrderAccessRevocation | null;
  status: OrderLineItemStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
  access_offering: OrderLineAccessOffering;
  access: OrderLineAccess;
}

export interface OrderRentalLineItem {
  id: string;
  rental_id: string;
  order_subscription_line_item_id: string;
  snapshot: OrderProductSnapshot;
  quantity: number;
  status: OrderLineItemStatus;
  money: RentalMoney;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
  product_id: string;
}

export type OrderLineItem =
  | ({ type: "product" } & OrderProductLineItem)
  | ({ type: "booking" } & OrderBookingLineItem)
  | ({ type: "subscription" } & OrderSubscriptionLineItem)
  | ({ type: "rental" } & OrderRentalLineItem);

export type OrderLineItemType = OrderLineItem["type"];

export type OrderDeliveryDestination =
  | { type: "delivery"; address: PostalAddress }
  | { type: "pickup"; tenant_location_id: string; address: PostalAddress };

export type DeliveryPricing =
  | { type: "rate"; shipping_rate_id: string }
  | { type: "subscription_delivery_terms"; delivery_terms_id: string };

export type OrderDeliveryTiming =
  | { type: "asap" }
  | { type: "window"; from: EpochMilliseconds; to: EpochMilliseconds };

export interface OrderDeliveryRental {
  rental_id: string;
  newly_shipped_quantity: number;
}

export interface OrderDeliveryGroup {
  id: string;
  destination: OrderDeliveryDestination;
  shipping_method_id: string;
  shipping_profile_id: string;
  pricing: DeliveryPricing;
  timing: OrderDeliveryTiming;
  delivery_estimate: DeliveryEstimate;
  rentals: OrderDeliveryRental[];
  money: DeliveryMoney;
  document_item: DocumentItem;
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
  line_item_id: string;
}

export interface OrderDeliveryTotals extends MoneyTotals {
  delivery_group_id: string;
}

export interface OrderTotals {
  subtotal: number;
  delivery: number;
  discount: number;
  tax: number;
  total: number;
  line_items: OrderLineTotals[];
  delivery_groups: OrderDeliveryTotals[];
}

export type OrderDeliveryStep = "on_hold" | "scheduled" | "waiting" | "preparing" | "ready" | "sent" | "delivered" | "none";

export interface Order {
  id: string;
  fields: Field[];
  number: string;
  tenant_id: string;
  source: OrderSource;
  identity_id: string;
  contact: OrderContact;
  buyer: OrderBuyer;
  market_id: string;
  sales_channel_id: string;
  place_of_sale: PlaceOfSale;
  tax_mode: TaxMode;
  collection: OrderCollection;
  line_items: OrderLineItem[];
  delivery_groups: OrderDeliveryGroup[];
  delivery_step: OrderDeliveryStep;
  currency: Currency;
  promotions: OrderPromotion[];
  billing_address: OptionalAddress;
  language: string;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
  status: OrderStatus;
  totals: OrderTotals;
  access: PermissionAction;
}

export interface OrderDetail extends Order {
  money_left: OrderMoneyLeft;
}

export type ClientOrderSource =
  | { type: "client"; cart_id: string }
  | { type: "reorder"; cart_id: string; order_id: string }
  | { type: "tenant"; cart_id: string }
  | { type: "agent_call"; cart_id: string }
  | { type: "agent_chat"; cart_id: string }
  | { type: "renewal"; recovery: RenewalRecovery };

export type ClientOnAccountApproval = { type: "buyer_terms" } | { type: "manual" };

export type ClientOrderCollection =
  | { type: "free" }
  | { type: "payment_option"; payment_option_id: string }
  | { type: "subscription" }
  | {
      type: "on_account";
      payment_option_id: string;
      terms: PaymentTerms;
      due_at: EpochMilliseconds;
      approval: ClientOnAccountApproval;
    };

export interface ClientAccessRevocation {
  effective_at: EpochMilliseconds;
}

export type ClientOrderProductFulfillmentSnapshot =
  | { type: "none" }
  | {
      type: "physical";
      inventory_requirements: OrderInventoryRequirementSnapshot[];
      backorder: BackorderPolicy;
    }
  | {
      type: "digital";
      content: OrderDigitalContent;
      revocation: ClientAccessRevocation | null;
    };

export interface ClientOrderProductSnapshot {
  product_key: string;
  variant_sku: string | null;
  variant_fields: Field[];
  price: OrderLinePrice;
  fulfillment: ClientOrderProductFulfillmentSnapshot;
  record_ids: string[];
  measure: ProductVariantMeasure;
}

export interface ClientOrderProductLineItem {
  id: string;
  origin: OrderLineItemOrigin;
  variant_id: string;
  product_id: string | null;
  quantity: number;
  cancelled_units: UnitSpan[];
  record_id: string | null;
  snapshot: ClientOrderProductSnapshot;
  document_item: DocumentItem;
  status: OrderLineItemStatus;
  money_runs: ProductMoneyRun[];
  grant_draws: ProductGrantDraw[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type ClientBookingResponse =
  | { type: "unanswered" }
  | { type: "coming"; at: EpochMilliseconds }
  | { type: "change_requested"; at: EpochMilliseconds };

export interface ClientVisitMark {
  at: EpochMilliseconds;
}

export type ClientOptionalVisitMark = { type: "none" } | { type: "marked"; at: EpochMilliseconds };

export type ClientBookingAttendance =
  | { type: "upcoming"; response: ClientBookingResponse }
  | { type: "waiting"; arrived: ClientVisitMark }
  | { type: "in_progress"; arrived: ClientVisitMark; started: ClientVisitMark }
  | {
      type: "attended";
      arrived: ClientOptionalVisitMark;
      started: ClientOptionalVisitMark;
      finished: ClientVisitMark;
    }
  | { type: "no_show"; marked: ClientVisitMark };

export interface BookingAnswerResult {
  order_id: string;
  order_booking_item_id: string;
  starts_at: EpochMilliseconds;
  response: ClientBookingResponse;
}

export type ClientOrderBookingLineStatus =
  | { type: "pending"; expires_at: EpochMilliseconds }
  | { type: "confirmed"; attendance: ClientBookingAttendance }
  | { type: "cancelled"; reason: OrderCancellationReason };

export type ClientBookingAddOnStatus = { type: "held" } | { type: "taken_off"; at: EpochMilliseconds };

export interface ClientOrderBookingLineAddOn {
  booking_id: string;
  from: Duration;
  booking_offering_id: string;
  booking_service_id: string;
  booking_resource_id: string;
  service_key: string;
  resource_key: string;
  interval: TimeRange;
  price: OrderBookingLineAddOnPrice;
  record_id: string | null;
  add_ons: ClientOrderBookingLineAddOn[];
  status: ClientBookingAddOnStatus;
}

export interface ClientBookingChange {
  type: OrderBookingChangeType;
  at: EpochMilliseconds;
}

export interface ClientOrderBookingLineItem {
  id: string;
  booking_offering_id: string;
  booking_service_id: string;
  booking_resource_id: string;
  tenant_location_id: string;
  interval: TimeRange;
  total_interval: TimeRange;
  capacity_intervals: TimeRange[];
  add_ons: ClientOrderBookingLineAddOn[];
  capacity_units: number;
  record_id: string | null;
  snapshot: OrderBookingSnapshot;
  status: ClientOrderBookingLineStatus;
  changes: ClientBookingChange[];
  money: LineMoney;
  session: OrderBookingLineSession;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface ClientOrderSubscriptionLineItem {
  id: string;
  grant_id: string;
  applied_grant_id: string | null;
  applied_at: EpochMilliseconds | null;
  renewal_of_grant_id: string | null;
  switch_adjustment: SwitchAdjustment | null;
  terms_id: string;
  offering_id: string;
  access_id: string;
  price_id: string;
  access_offering: OrderLineAccessOffering;
  access: OrderLineAccess;
  occurrence: SubscriptionOccurrence;
  fee: OrderSubscriptionFee;
  revocation: ClientAccessRevocation | null;
  status: OrderLineItemStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface ClientOrderRentalLineItem {
  id: string;
  rental_id: string;
  product_id: string;
  order_subscription_line_item_id: string;
  snapshot: ClientOrderProductSnapshot;
  quantity: number;
  status: OrderLineItemStatus;
  money: RentalMoney;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type ClientOrderLineItem =
  | ({ type: "product" } & ClientOrderProductLineItem)
  | ({ type: "booking" } & ClientOrderBookingLineItem)
  | ({ type: "subscription" } & ClientOrderSubscriptionLineItem)
  | ({ type: "rental" } & ClientOrderRentalLineItem);

export type ClientOrderInvoiceType =
  | { type: "unissued_invoice"; reason: import("./invoice").UnissuedInvoiceReason }
  | { type: "invoice"; number: string; issued_at: EpochMilliseconds }
  | { type: "reversed_invoice"; number: string; issued_at: EpochMilliseconds }
  | { type: "credit_note"; invoice_id: string; number: string; issued_at: EpochMilliseconds }
  | { type: "reversal"; invoice_id: string; number: string; issued_at: EpochMilliseconds }
  | { type: "outside_invoice"; number: string; document: OutsideInvoiceDocument }
  | { type: "outside_credit_note"; invoice_id: string; number: string; document: OutsideCreditNoteDocument };

export interface ClientOrderInvoice {
  id: string;
  type: ClientOrderInvoiceType;
  created_at: EpochMilliseconds;
}

export type ClientOrderReceiptType =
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

export type ClientTaxCoreReceiptState =
  | { type: "requested" }
  | { type: "sending" }
  | { type: "done"; invoice_number: string; verification_url: string }
  | { type: "done_on_other_device"; invoice_number: string }
  | { type: "refused" }
  | { type: "unknown" }
  | { type: "confirmed_not_issued" };

export type ClientFbihPrinterReceiptState =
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

export type ClientCroatiaReceiptState =
  | { type: "requested" }
  | { type: "sending" }
  | { type: "done"; jir: string }
  | { type: "issued_offline" }
  | { type: "delivering" }
  | { type: "refused" };

export type ClientOrderReceiptDocument =
  | { type: "tax_core"; state: ClientTaxCoreReceiptState }
  | { type: "fbih_printer"; state: ClientFbihPrinterReceiptState }
  | { type: "croatia_cis"; number: string; state: ClientCroatiaReceiptState };

export interface ClientOrderReceipt {
  id: string;
  type: ClientOrderReceiptType;
  document: ClientOrderReceiptDocument;
  created_at: EpochMilliseconds;
}

export interface ClientOrder {
  id: string;
  fields: Field[];
  number: string;
  invoices: ClientOrderInvoice[];
  receipts: ClientOrderReceipt[];
  reductions: ClientOrderReduction[];
  tenant_id: string;
  source: ClientOrderSource;
  identity_id: string;
  contact: OrderContact;
  buyer: OrderBuyer;
  market_id: string;
  sales_channel_id: string;
  place_of_sale: PlaceOfSale;
  tax_mode: TaxMode;
  collection: ClientOrderCollection;
  line_items: ClientOrderLineItem[];
  delivery_groups: OrderDeliveryGroup[];
  currency: Currency;
  promotions: OrderPromotion[];
  billing_address: OptionalAddress;
  language: string;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
  status: OrderStatus;
  totals: OrderTotals;
}

export interface OrderBookingItem {
  tenant_id: string;
  order_id: string;
  order_number: string;
  identity_id: string;
  contact: OrderContact;
  line: OrderBookingLineItem;
}

export interface OrderBookingItemFullRow extends OrderBookingItem {
  type: "full";
  order_fields: Field[];
  source: OrderSource;
  sales_channel_id: string;
  booking_line_count: number;
  live_invoice: Invoice | null;
  access: PermissionAction;
}

export interface OrderBookingItemTakenResource {
  booking_resource_id: string;
  interval: TimeRange;
  capacity_intervals: TimeRange[];
}

export interface OrderBookingItemTakenRow {
  type: "taken";
  tenant_id: string;
  tenant_location_id: string;
  interval: TimeRange;
  total_interval: TimeRange;
  resources: OrderBookingItemTakenResource[];
}

export type OrderBookingItemRow = OrderBookingItemFullRow | OrderBookingItemTakenRow;

export interface OrderBookingLineReminder {
  message_rule_id: string;
  result: ReminderResult | null;
  sent_at: EpochMilliseconds | null;
}

export interface FindOrderBookingRemindersParams {
  tenant_id: string;
  order_id: string;
  order_booking_item_id: string;
}

export type OrderProduct =
  | { type: "found"; id: string; key: string; fields: Field[] }
  | { type: "gone"; id: string };

export interface FindOrderProductsParams {
  tenant_id: string;
  order_id: string;
  ids: string[];
}

export interface ClientFindOrderProductsParams {
  tenant_id: string;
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
  tenant_id: string;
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
  tenant_id: string;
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

export interface GetOrderParams {
  tenant_id: string;
  id: string;
}

export interface UpdateOrderParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  contact?: OrderContactInput;
  fields?: Field[];
}

export interface CorrectOrderDeliveryAddressParams {
  tenant_id: string;
  order_id: string;
  delivery_group_id: string;
  expected_updated_at: EpochMilliseconds;
  address: PostalAddress;
}

export interface FindOrderBookingItemsParams {
  tenant_id: string;
  identity_id?: string;
  tenant_location_id?: string;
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

export interface RevokeOrderAccessParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  line_item_id: string;
  effective_at: EpochMilliseconds;
  reason: string;
}

export interface CancelOrderBookingItemParams {
  tenant_id: string;
  order_id: string;
  order_booking_item_id: string;
  reduction_id: string;
  expected_updated_at: EpochMilliseconds;
  notify_user: boolean;
  cashier_name?: string | null;
  fiscal_device_id?: string;
}

export interface RescheduleOrderBookingItemParams {
  tenant_id: string;
  order_id: string;
  order_booking_item_id: string;
  expected_updated_at: EpochMilliseconds;
  starts_at: EpochMilliseconds;
  notify_user: boolean;
  allow_overbook?: boolean;
}

export interface ResizeOrderBookingItemParams {
  tenant_id: string;
  order_id: string;
  order_booking_item_id: string;
  expected_updated_at: EpochMilliseconds;
  ends_at: EpochMilliseconds;
}

export type OrderBookingAddOnOffering = { type: "any" } | { type: "offering"; booking_offering_id: string };

export type OrderBookingResourcePick = { type: "any" } | { type: "resource"; booking_resource_id: string };

export type OrderBookingItemUpdate =
  | { type: "start"; starts_at: EpochMilliseconds }
  | { type: "length"; ends_at: EpochMilliseconds }
  | { type: "branch"; tenant_location_id: string }
  | { type: "offering"; booking_offering_id: string }
  | { type: "resource"; booking_resource_id: string }
  | { type: "add_on"; booking_id: string; starts_at: EpochMilliseconds; booking_resource_id: string }
  | { type: "add_add_on"; booking_service_id: string; from: Duration; offering: OrderBookingAddOnOffering; resource: OrderBookingResourcePick };

export interface UpdateOrderBookingItemParams {
  tenant_id: string;
  order_id: string;
  order_booking_item_id: string;
  expected_updated_at: EpochMilliseconds;
  update: OrderBookingItemUpdate;
  notify_user: boolean;
  allow_overbook?: boolean;
}

export interface TakeOffOrderBookingAddOnParams {
  tenant_id: string;
  order_id: string;
  order_booking_item_id: string;
  booking_id: string;
  reduction_id: string;
  expected_updated_at: EpochMilliseconds;
  cashier_name?: string | null;
  fiscal_device_id?: string;
}

export interface CancelOrderProductItemParams {
  tenant_id: string;
  order_id: string;
  line_item_id: string;
  reduction_id: string;
  expected_updated_at: EpochMilliseconds;
  notify_user: boolean;
  units: UnitSpan[];
  cashier_name?: string | null;
  fiscal_device_id?: string;
}

export interface CancelOrderParams {
  tenant_id: string;
  order_id: string;
  expected_updated_at: EpochMilliseconds;
  notify_user: boolean;
  cashier_name?: string | null;
  fiscal_device_id?: string;
}

export interface MarkOrderBookingItemParams {
  tenant_id: string;
  order_id: string;
  order_booking_item_id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface SupplyOrderBookingItemParams extends MarkOrderBookingItemParams {
  fiscal_device_id: string | null;
  cashier_name?: string | null;
}

export type StepOrderBookingItemParams =
  | (MarkOrderBookingItemParams & { step: "upcoming" | "waiting" | "in_progress" })
  | (SupplyOrderBookingItemParams & { step: "attended" | "no_show" });

export interface AnswerOrderBookingItemParams {
  tenant_id: string;
  order_id: string;
  order_booking_item_id: string;
  expected_updated_at: EpochMilliseconds;
  answer: BookingAnswer;
}

export interface ResendOrderReceiptParams {
  tenant_id: string;
  order_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface GetOrderFinancialSummaryParams {
  tenant_id: string;
  id: string;
}

export type OrderFinancialConcern =
  | { type: "payment_hold"; payment_id: string }
  | { type: "payment_unknown"; payment_id: string }
  | { type: "refund_unknown"; payment_id: string; refund_id: string }
  | { type: "open_dispute"; payment_id: string; dispute_id: string }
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
  net_paid: number;
  outstanding: number;
  excess: number;
  concerns: OrderFinancialConcern[];
}

export interface FindOrderFinancialSummariesParams {
  tenant_id: string;
  order_ids: string[];
}

export interface OrderFinancialSummaryOfOrder {
  order_id: string;
  summary: OrderFinancialSummary;
}

export interface GetOrderPaymentParams {
  tenant_id: string;
  order_id: string;
  payment_id: string;
}

export interface FindOrderPaymentsParams {
  tenant_id: string;
  order_id: string;
}

export interface ResumeOrderPaymentParams {
  tenant_id: string;
  order_id: string;
  return_url?: string | null;
}

export type ClientFindOrdersParams = CompanyPartyQuery & {
  tenant_id: string;
} & Omit<FindOrdersBySearchParams, "tenant_id" | "ids" | "identity_id" | "company_id" | "company_location_id" | "delivery_steps">;

export interface ClientGetOrderParams {
  tenant_id: string;
  id: string;
}

export interface ClientDisputeOrderIdentityParams {
  tenant_id: string;
  order_id: string;
}

export interface ClientCancelOrderBookingItemParams {
  tenant_id: string;
  order_id: string;
  order_booking_item_id: string;
  reduction_id: string;
  expected_updated_at: EpochMilliseconds;
}

export type ClientRescheduleOrderBookingItemParams = Omit<
  RescheduleOrderBookingItemParams,
  "notify_user"
>;

export interface ClientAnswerOrderBookingItemParams {
  tenant_id: string;
  order_id: string;
  order_booking_item_id: string;
  starts_at: EpochMilliseconds;
  answer: BookingAnswer;
}

export interface AnswerBookingByLinkParams {
  tenant_id: string;
  token: string;
  answer: BookingAnswer;
}

export interface ClientOrderPaymentParams {
  tenant_id: string;
  order_id: string;
  payment_id: string;
}

export interface ClientOrderInvoiceParams {
  tenant_id: string;
  order_id: string;
  invoice_id: string;
}

export interface ClientFindOrderPaymentsParams {
  tenant_id: string;
  order_id: string;
}

export interface ClientFindOrdersPaymentsParams {
  tenant_id: string;
  order_ids: string[];
}

export interface ClientResumeOrderPaymentParams {
  tenant_id: string;
  order_id: string;
  return_url?: string | null;
}

export interface ClientRetainedOrderTokenParams {
  tenant_id: string;
  order_id: string;
}

export interface ClientDownloadOrderAssetParams {
  tenant_id: string;
  order_id: string;
  line_item_id: string;
  media_id: string;
}

export interface FindOwnBookingResourceBookingsParams {
  from: EpochMilliseconds;
  to: EpochMilliseconds;
}

export type BookingResourceScheduleRow =
  | {
      type: "booking";
      tenant_id: string;
      order_id: string;
      order_number: string;
      identity_id: string;
      contact: OrderContact;
      line: OrderBookingLineItem;
    }
  | { type: "busy"; interval: TimeRange };

export function orderLineItemsOfType<
  L extends OrderLineItem | ClientOrderLineItem,
  T extends OrderLineItemType,
>(order: { line_items: readonly L[] } | null, type: T): Extract<L, { type: T }>[] {
  return (order?.line_items ?? []).filter(
    (item): item is Extract<L, { type: T }> => item.type === type,
  );
}

export function orderProductItems<L extends OrderLineItem | ClientOrderLineItem>(
  order: { line_items: readonly L[] } | null,
) {
  return orderLineItemsOfType(order, "product");
}

export function orderBookingItems<L extends OrderLineItem | ClientOrderLineItem>(
  order: { line_items: readonly L[] } | null,
) {
  return orderLineItemsOfType(order, "booking");
}

export function orderSubscriptionItems<L extends OrderLineItem | ClientOrderLineItem>(
  order: { line_items: readonly L[] } | null,
) {
  return orderLineItemsOfType(order, "subscription");
}

export function orderRentalItems<L extends OrderLineItem | ClientOrderLineItem>(
  order: { line_items: readonly L[] } | null,
) {
  return orderLineItemsOfType(order, "rental");
}
