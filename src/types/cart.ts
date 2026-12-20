import type { CheckoutSignIn } from "./checkoutPolicy";
import type { CartConfirmationProof } from "./checkoutPolicy";
import type { Duration, EpochMilliseconds } from "./time";
import type {
  ContactName,
  Currency,
  EmailContact,
  OptionalAddress,
  PlaceOfSale,
  PostalAddress,
  PurchaseOrder,
  SortDirection,
  TaxMode,
  TimeRange,
  UnitSpan,
} from "./common";
import type { Field } from "./field";
import type { DeliveryEstimate } from "./shipping";
import type { PaymentTerms } from "./company";
import type {
  CheckoutPaymentAction,
  ClientPaymentMethodSetupStart,
  PaymentMethodSetupStart,
} from "./payment";
import type { AcceptedPrice, PriceRef } from "./price";
import type {
  ClientSubscriptionStart,
  SubscriptionDeliveryTerms,
  SubscriptionOccurrence,
  SubscriptionProductChoice,
  SubscriptionSelfSnapshot,
  SubscriptionSnapshot,
  SubscriptionStart,
  StoredSubscriptionStart,
  SubscriptionTarget,
  SwitchAdjustment,
} from "./subscription";
import type {
  BookingLineSession,
  DeliveryMoney,
  LineDiscount,
  LineMoney,
  OrderBookingLineAddOnPrice,
  OrderContact,
  OrderDeliveryDestination,
  OrderDeliveryTiming,
  OrderProductSnapshot,
  OrderPromotion,
  ProductGrantDraw,
  ProductMoneyRun,
} from "./order";
import type { BookingResourceDemand, ProductReference } from "./product";
import type { DocumentItem } from "./invoice";

export type { ClientSubscriptionStart } from "./subscription";
export type CartBuyer =
  | { type: "identity" }
  | { type: "company"; company_id: string; purchase_order: PurchaseOrder }
  | { type: "company_location"; company_location_id: string; purchase_order: PurchaseOrder }
  | { type: "company_location_selection"; company_id: string; purchase_order: PurchaseOrder };

export type CartStatus =
  | { type: "active" }
  | { type: "abandoned" }
  | { type: "converted" }
  | { type: "superseded" }
  | { type: "merged"; target_cart_id: string }
  | { type: "expired" };

export type CartOrigin =
  | { type: "client"; session_id: string }
  | { type: "reorder"; session_id: string; order_id: string }
  | { type: "tenant" }
  | { type: "agent_call"; step_id: string; conversation_message_id: string }
  | { type: "agent_chat"; step_id: string; conversation_message_id: string };

export interface CartProductLineItem {
  id: string;
  product_id: string;
  variant_id: string;
  quantity: number;
  record_id: string | null;
  price: PriceRef;
}

export type CartBookingLineResource = { type: "any" } | { type: "resource"; booking_resource_id: string };

export type CartBookingLineAddOnResource = { type: "any" } | { type: "resource"; booking_resource_id: string };

export interface CartBookingLineAddOn {
  from: Duration;
  booking_service_id: string;
  selected: boolean;
  booking_offering_id: string;
  resource: CartBookingLineAddOnResource;
  record_id: string | null;
  add_ons: CartBookingLineAddOn[];
}

export interface CartBookingLineItem {
  id: string;
  booking_offering_id: string;
  tenant_location_id: string;
  resource: CartBookingLineResource;
  requested_interval: TimeRange;
  add_ons: CartBookingLineAddOn[];
  capacity_units: number;
  record_id: string | null;
  price: PriceRef;
  session: BookingLineSession;
  allow_overbook: boolean;
}

export type CartDeliveryDestination =
  | { type: "delivery"; address: PostalAddress }
  | { type: "pickup"; tenant_location_id: string };

export type CartShipping = { type: "unselected" } | { type: "selected"; shipping_rate_id: string };

export interface CartSubscriptionDelivery {
  id: string;
  grant_item_ids: string[];
  destination: CartDeliveryDestination;
  shipping: CartShipping;
}

export interface CartSubscriptionLineItem {
  id: string;
  offering_id: string;
  plan_id: string;
  access_id: string;
  target: SubscriptionTarget;
  quantity: number;
  choices: SubscriptionProductChoice[];
  minimum_amount?: number | null;
  start: StoredSubscriptionStart;
  deliveries: CartSubscriptionDelivery[];
  price: PriceRef;
}

export type CartLineItem =
  | ({ type: "product" } & CartProductLineItem)
  | ({ type: "booking" } & CartBookingLineItem)
  | ({ type: "subscription" } & CartSubscriptionLineItem);

export type CartPhysicalLineRef =
  | { type: "product"; line_item_id: string }
  | { type: "subscription_entitlement"; line_item_id: string; grant_item_id: string };

export interface CartDeliveryGroupItem {
  line_item: CartPhysicalLineRef;
  quantity: number;
}

export type CartDeliveryTiming =
  | { type: "asap" }
  | { type: "window"; from: EpochMilliseconds; to: EpochMilliseconds }
  | { type: "subscription"; delivery_index: number };

export interface CartDeliveryGroup {
  id: string;
  items: CartDeliveryGroupItem[];
  destination: CartDeliveryDestination;
  shipping: CartShipping;
  timing: CartDeliveryTiming;
}


export type CartOfferLine =
  | { type: "item"; line_item_id: string; base_unit_price: number; rebate_per_unit: number }
  | { type: "subscription"; line_item_id: string; subscription: SubscriptionSnapshot; rebate_per_unit: number };

export interface CartOfferReview {
  contact: EmailContact;
  reviewed_at: EpochMilliseconds;
  lines: CartOfferLine[];
  supersedes_cart_id: string | null;
}

export type CartOffer =
  | { type: "none" }
  | { type: "reviewed"; review: CartOfferReview }
  | {
      type: "sent";
      review: CartOfferReview;
      at: EpochMilliseconds;
      expires_at: EpochMilliseconds | null;
      note: string | null;
    };

export interface Cart {
  id: string;
  fields: Field[];
  space_id: string;
  identity_id: string;
  contact: OrderContact;
  buyer: CartBuyer;
  sales_channel_id: string;
  market_id: string;
  place_of_sale: PlaceOfSale;
  status: CartStatus;
  origin: CartOrigin;
  line_items: CartLineItem[];
  delivery_groups: CartDeliveryGroup[];
  billing_address: OptionalAddress;
  promotion_code_ids: string[];
  offer: CartOffer;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type CreatedCart =
  | { type: "created"; cart: Cart; recovery_token: string }
  | { type: "existing"; cart: Cart };

export interface ReorderLeftOutLine {
  order_line_item_id: string;
  variant_id: string;
  quantity: number;
}

export interface ReorderedCart {
  cart: CreatedCart;
  left_out: ReorderLeftOutLine[];
}

export type ClientCartOrigin =
  | { type: "client" }
  | { type: "reorder"; order_id: string }
  | { type: "tenant" }
  | { type: "agent_call" }
  | { type: "agent_chat" };

export interface ClientCartSubscriptionLineItem {
  id: string;
  offering_id: string;
  plan_id: string;
  access_id: string;
  target: SubscriptionTarget;
  quantity: number;
  choices: SubscriptionProductChoice[];
  minimum_amount?: number | null;
  start: ClientSubscriptionStart;
  deliveries: CartSubscriptionDelivery[];
  price: PriceRef;
}

export type ClientCartLineItem =
  | ({ type: "product" } & CartProductLineItem)
  | ({ type: "booking" } & CartBookingLineItem)
  | ({ type: "subscription" } & ClientCartSubscriptionLineItem);


export type ClientCartOfferLine =
  | { type: "item"; line_item_id: string; base_unit_price: number; rebate_per_unit: number }
  | { type: "subscription"; line_item_id: string; subscription: SubscriptionSelfSnapshot; rebate_per_unit: number };

export interface ClientCartOfferReview {
  contact: EmailContact;
  reviewed_at: EpochMilliseconds;
  lines: ClientCartOfferLine[];
  supersedes_cart_id: string | null;
}

export type ClientCartOffer =
  | { type: "none" }
  | { type: "reviewed"; review: ClientCartOfferReview }
  | {
      type: "sent";
      review: ClientCartOfferReview;
      at: EpochMilliseconds;
      expires_at: EpochMilliseconds | null;
      note: string | null;
    };

export interface ClientCart {
  id: string;
  fields: Field[];
  space_id: string;
  identity_id: string;
  contact: OrderContact;
  buyer: CartBuyer;
  sales_channel_id: string;
  market_id: string;
  place_of_sale: PlaceOfSale;
  status: CartStatus;
  origin: ClientCartOrigin;
  line_items: ClientCartLineItem[];
  delivery_groups: CartDeliveryGroup[];
  billing_address: OptionalAddress;
  promotion_code_ids: string[];
  offer: ClientCartOffer;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type ClientCreatedCart =
  | { type: "created"; cart: ClientCart; recovery_token: string }
  | { type: "existing"; cart: ClientCart };

export interface ClientReorderedCart {
  cart: ClientCreatedCart;
  left_out: ReorderLeftOutLine[];
}

export interface CartProductLineItemInput {
  id: string;
  variant_id: string;
  quantity: number;
  record_id?: string | null;
  price: PriceRef;
}

export interface CartBookingLineAddOnInput {
  from: Duration;
  booking_service_id: string;
  booking_offering_id?: string | null;
  resource: CartBookingLineAddOnResource;
  record_id?: string | null;
  add_ons: CartBookingLineAddOnInput[];
}

export interface CartBookingLineItemInput {
  id: string;
  booking_offering_id: string;
  tenant_location_id: string;
  resource: CartBookingLineResource;
  requested_interval: TimeRange;
  add_ons: CartBookingLineAddOnInput[];
  capacity_units: number;
  record_id?: string | null;
  price: PriceRef;
  session?: BookingLineSession;
  allow_overbook?: boolean;
}

export interface CartSubscriptionLineItemInput {
  id: string;
  offering_id: string;
  plan_id: string;
  access_id: string;
  target: SubscriptionTarget;
  quantity: number;
  choices: SubscriptionProductChoice[];
  minimum_amount?: number;
  start: SubscriptionStart;
  deliveries?: CartSubscriptionDelivery[];
  price: PriceRef;
}

export type CartLineItemInput =
  | ({ type: "product" } & CartProductLineItemInput)
  | ({ type: "booking" } & CartBookingLineItemInput)
  | ({ type: "subscription" } & CartSubscriptionLineItemInput);

export interface CartSubscriptionDeliveries {
  cart_line_item_id: string;
  deliveries: CartSubscriptionDelivery[];
}

export interface SubscriptionDeliveryChoice {
  id: string;
  grant_item_ids: string[];
  destination: CartDeliveryDestination;
}

export interface SubscriptionDeliveryChoices {
  cart_line_item_id: string;
  deliveries: SubscriptionDeliveryChoice[];
}

export interface SubscriptionDeliveryRateOffer {
  shipping_method_id: string;
  shipping_method_key: string;
  shipping_method_fields: Field[];
  shipping_rate_id: string;
  base_fee: number | null;
  window_amounts: (number | null)[];
}

export interface SubscriptionDeliveryOffer {
  id: string;
  destination: OrderDeliveryDestination;
  shipping_profile_id: string;
  windows: TimeRange[];
  offers: SubscriptionDeliveryRateOffer[];
}

export interface SubscriptionDeliveryOffers {
  cart_line_item_id: string;
  occurrence: SubscriptionOccurrence;
  deliveries: SubscriptionDeliveryOffer[];
}

export type QuoteTaxWait = "no_delivery" | "no_billing_address" | "fixed_above_price";

export interface QuoteUntaxedRun {
  span: UnitSpan;
  unit_price: number;
  discounts: LineDiscount[];
  waiting_for: QuoteTaxWait;
}

export type QuoteMoney =
  | { type: "taxed"; money: LineMoney }
  | { type: "awaiting_tax"; unit_price: number; discounts: LineDiscount[]; waiting_for: QuoteTaxWait };

export interface QuoteLineTotals {
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
}

export interface QuoteShippingChoice {
  shipping_method_id: string;
  amount: number;
}

export interface QuoteProductLine {
  line_item_id: string;
  product_id: string;
  product: ProductReference;
  variant_id: string;
  shipping_profile_id: string | null;
  quantity: number;
  record_id: string | null;
  price: PriceRef;
  compare_at: number | null;
  snapshot: OrderProductSnapshot;
  money_runs: ProductMoneyRun[];
  grant_draws: ProductGrantDraw[];
  awaiting_tax: QuoteUntaxedRun[];
  totals: QuoteLineTotals;
}

export interface QuoteBookingPlanAddOn {
  resource_demand: BookingResourceDemand;
  from: Duration;
  booking_offering_id: string;
  booking_service_id: string;
  booking_resource_id: string;
  service_key: string;
  resource_key: string;
  interval: TimeRange;
  capacity_intervals: TimeRange[];
  add_ons: QuoteBookingPlanAddOn[];
}

export interface QuoteBookingPlan {
  resource_demand: BookingResourceDemand;
  booking_resource_id: string;
  resource_key: string;
  timezone: string;
  interval: TimeRange;
  total_interval: TimeRange;
  capacity_intervals: TimeRange[];
  add_ons: QuoteBookingPlanAddOn[];
}

export type QuoteBookingAvailability =
  | { type: "available"; spots: number; plan: QuoteBookingPlan }
  | { type: "history"; plan: QuoteBookingPlan }
  | { type: "unavailable"; code: string };

export interface QuoteBookingAddOn {
  from: Duration;
  booking_service_id: string;
  booking_offering_id: string;
  resource: CartBookingLineAddOnResource;
  record_id: string | null;
  price: OrderBookingLineAddOnPrice;
  add_ons: QuoteBookingAddOn[];
}

export interface QuoteBookingLine {
  line_item_id: string;
  booking_offering_id: string;
  booking_service_id: string;
  tenant_location_id: string;
  resource: CartBookingLineResource;
  requested_interval: TimeRange;
  add_ons: QuoteBookingAddOn[];
  capacity_units: number;
  record_id: string | null;
  service_key: string;
  price: AcceptedPrice;
  document_item: DocumentItem;
  money: QuoteMoney;
  totals: QuoteLineTotals;
  availability: QuoteBookingAvailability;
  session: BookingLineSession;
}

export type QuoteSubscriptionEntitlementLine =
  | {
      type: "get_product";
      grant_item_id: string;
      product_id: string;
      variant_id: string;
      quantity: number;
      snapshot: OrderProductSnapshot;
      money_runs: ProductMoneyRun[];
      awaiting_tax: QuoteUntaxedRun[];
      totals: QuoteLineTotals;
    }
  | {
      type: "rent_product";
      grant_item_id: string;
      product_id: string;
      product: ProductReference;
      variant_id: string;
      quantity: number;
      snapshot: OrderProductSnapshot;
      money: QuoteMoney;
      totals: QuoteLineTotals;
    };

export interface QuoteRentalChangeItem {
  grant_item_id: string;
  rental_id: string | null;
  kept_quantity: number;
  shipped_quantity: number;
}

export interface QuoteRentalChangeEnding {
  rental_id: string;
  returned_quantity: number;
}

export interface QuoteRentalChange {
  items: QuoteRentalChangeItem[];
  ending: QuoteRentalChangeEnding[];
}

export type QuoteSubscriptionFee =
  | { type: "none" }
  | { type: "fee"; document_item: DocumentItem; money: QuoteMoney; totals: QuoteLineTotals };

export interface QuoteSubscriptionLine {
  line_item_id: string;
  subscription: SubscriptionSnapshot;
  start: StoredSubscriptionStart;
  occurrence: SubscriptionOccurrence;
  items: QuoteSubscriptionEntitlementLine[];
  fee: QuoteSubscriptionFee;
  totals: QuoteLineTotals;
  deliveries: SubscriptionDeliveryTerms[];
  saves_card: boolean;
  rental_change: QuoteRentalChange | null;
  switch_adjustment: SwitchAdjustment | null;
}

export type QuoteLine =
  | ({ type: "product" } & QuoteProductLine)
  | ({ type: "booking" } & QuoteBookingLine)
  | ({ type: "subscription" } & QuoteSubscriptionLine);

export interface QuoteDeliveryItem {
  line_item: CartPhysicalLineRef;
  units: UnitSpan[];
}

export interface QuoteDeliveryRental {
  cart_line_item_id: string;
  grant_item_id: string;
}

export interface QuoteShippingOffer {
  shipping_method_id: string;
  shipping_method_key: string;
  shipping_method_fields: Field[];
  shipping_rate_id: string;
  amount: number;
  free_shipping_applied: boolean;
  delivery_estimate: DeliveryEstimate;
}

export interface UnavailableShippingRate {
  shipping_method_id: string;
  shipping_rate_id: string;
  code: string;
}

export interface QuoteDelivery {
  delivery_group_id: string;
  destination: OrderDeliveryDestination;
  shipping_profile_id: string;
  items: QuoteDeliveryItem[];
  rental_items: QuoteDeliveryRental[];
  timing: OrderDeliveryTiming;
  offers: QuoteShippingOffer[];
  unavailable: UnavailableShippingRate[];
  shipping: CartShipping;
  delivery_estimate: DeliveryEstimate;
  money: DeliveryMoney | null;
  totals: QuoteLineTotals | null;
}

export type QuoteBlocker =
  | { type: "units_without_delivery"; line_item: CartPhysicalLineRef; quantity: number }
  | { type: "billing_address_required" }
  | { type: "shipping_required"; delivery_group_id: string }
  | { type: "booking_unavailable"; line_item_id: string; code: string }
  | { type: "booking_session"; line_item_id: string; code: string }
  | { type: "tax_unavailable"; line_item_id: string; code: string }
  | { type: "delivery_unavailable"; delivery_group_id: string; code: string }
  | { type: "subscription_delivery_required"; line_item_id: string; grant_item_id: string }
  | { type: "subscription_shipping_required"; line_item_id: string; delivery_id: string }
  | { type: "subscription_delivery_fee_varies"; line_item_id: string; delivery_id: string }
  | { type: "subscription_minimum_conflict"; line_item_id: string }
  | { type: "purchase_limit"; line_item_id: string; code: "SUBSCRIPTION.PURCHASE_LIMIT_EXCEEDED" }
  | { type: "subscription_change_scheduled"; line_item_id: string }
  | { type: "subscription_change_refused"; line_item_id: string; code: string }
  | { type: "record_condition_refused"; line_item_id: string; code: string }
  | { type: "record_required"; line_item_id: string; collection_id: string }
  | { type: "record_invalid"; line_item_id: string; code: string }
  | { type: "payment_unavailable"; code: string }
  | { type: "purchase_order_number_required" }
  | {
      type: "shipping_rate_unavailable";
      delivery_group_id: string;
      shipping_method_id: string;
      shipping_rate_id: string;
      code: string;
    }
  | {
      type: "subscription_shipping_rate_unavailable";
      line_item_id: string;
      delivery_id: string;
      shipping_method_id: string;
      shipping_rate_id: string;
      code: string;
    }
  | { type: "place_of_sale_required" }
  | { type: "place_of_sale_not_active"; tenant_location_id: string }
  | { type: "place_of_sale_jurisdiction"; line_item_id: string }
  | { type: "delivery_place_of_sale_jurisdiction"; delivery_group_id: string }
  | { type: "document_unavailable"; line_item_id: string; code: string }
  | { type: "subscription_document_unavailable"; line_item_id: string; grant_item_id: string; code: string }
  | { type: "delivery_document_unavailable"; delivery_group_id: string; code: string }
  | { type: "documents_unavailable"; code: string }
  | { type: "fiscal_buyer_tax_id_required" }
  | { type: "insufficient_stock"; line_item_id: string; available_quantity: number };

export interface QuoteTotals {
  subtotal: number;
  delivery: number;
  discount: number;
  tax: number;
  total: number;
}

export type QuotePromotionCodeState = "applied" | "stopped" | "not_applied";

export interface QuotePromotionCode {
  promotion_code_id: string;
  code: string;
  promotion_id: string;
  state: QuotePromotionCodeState;
}

export interface CartQuote {
  cart_id: string | null;
  space_id: string;
  identity_id: string;
  buyer: CartBuyer;
  market_id: string;
  place_of_sale: PlaceOfSale;
  sales_channel_id: string;
  currency: Currency;
  tax_mode: TaxMode;
  language: string;
  lines: QuoteLine[];
  deliveries: QuoteDelivery[];
  shipping_choices: QuoteShippingChoice[];
  promotions: OrderPromotion[];
  promotion_codes: QuotePromotionCode[];
  billing_address: OptionalAddress;
  totals: QuoteTotals;
  payment_option_ids: string[];
  suggested_payment_option_id: string | null;
  blockers: QuoteBlocker[];
  ready: boolean;
  quoted_at: EpochMilliseconds;
  presentation_digest: string;
}

export interface ClientQuoteSubscriptionLine {
  line_item_id: string;
  subscription: SubscriptionSelfSnapshot;
  start: ClientSubscriptionStart;
  occurrence: SubscriptionOccurrence;
  items: QuoteSubscriptionEntitlementLine[];
  fee: QuoteSubscriptionFee;
  totals: QuoteLineTotals;
  deliveries: SubscriptionDeliveryTerms[];
  saves_card: boolean;
  rental_change: QuoteRentalChange | null;
  switch_adjustment: SwitchAdjustment | null;
}

export type ClientQuoteLine =
  | ({ type: "product" } & QuoteProductLine)
  | ({ type: "booking" } & QuoteBookingLine)
  | ({ type: "subscription" } & ClientQuoteSubscriptionLine);

export interface ClientCartQuote {
  cart_id: string | null;
  space_id: string;
  identity_id: string;
  buyer: CartBuyer;
  market_id: string;
  place_of_sale: PlaceOfSale;
  sales_channel_id: string;
  currency: Currency;
  tax_mode: TaxMode;
  language: string;
  lines: ClientQuoteLine[];
  deliveries: QuoteDelivery[];
  shipping_choices: QuoteShippingChoice[];
  promotions: OrderPromotion[];
  promotion_codes: QuotePromotionCode[];
  billing_address: OptionalAddress;
  totals: QuoteTotals;
  payment_option_ids: string[];
  suggested_payment_option_id: string | null;
  blockers: QuoteBlocker[];
  ready: boolean;
  quoted_at: EpochMilliseconds;
  presentation_digest: string;
}

export type CheckoutSavePaymentMethod = { type: "dont_save" } | { type: "save"; terms: string };

export type CheckoutPaymentChoice =
  | { type: "free" }
  | {
      type: "payment_option";
      payment_option_id: string;
      return_url: string | null;
      save_payment_method: CheckoutSavePaymentMethod;
    }
  | { type: "on_account"; payment_option_id: string };

export interface CheckoutCartInput {
  order_token: string;
  order_id: string;
  cart_id: string;
  expected_updated_at: EpochMilliseconds;
  presentation_digest: string;
  language: string;
  contact_email: EmailContact | null;
  contact_phone?: string | null;
  contact_name?: ContactName;
  payment: CheckoutPaymentChoice;
  cashier_name?: string | null;
  confirmation?: CartConfirmationProof | null;
}

export interface ClientCheckoutCartInput {
  order_token: string;
  order_id: string;
  cart_id: string;
  expected_updated_at: EpochMilliseconds;
  presentation_digest: string;
  language?: string;
  market_id?: string;
  contact_email: EmailContact | null;
  contact_phone?: string | null;
  contact_name?: ContactName;
  payment: CheckoutPaymentChoice;
  confirmation?: CartConfirmationProof | null;
}

export interface CheckoutCartOnAccountInput {
  order_token: string;
  order_id: string;
  cart_id: string;
  expected_updated_at: EpochMilliseconds;
  presentation_digest: string;
  language: string;
  contact_email: EmailContact | null;
  contact_phone?: string | null;
  contact_name?: ContactName;
  payment_option_id: string;
  terms: PaymentTerms;
  reason: string;
  cashier_name?: string | null;
  confirmation?: CartConfirmationProof | null;
}

export type CheckoutAcceptance =
  | {
      type: "placed";
      order_id: string;
      number: string;
      cart_id?: string;
      payment_id: string | null;
      payment_action: CheckoutPaymentAction;
      payment_method_id: string | null;
      payment_method_setup: PaymentMethodSetupStart | null;
      sign_in: CheckoutSignIn;
    }
  | { type: "already_subscribed"; grant_id: string };

export type ClientCheckoutAcceptance =
  | {
      type: "placed";
      order_id: string;
      number: string;
      cart_id?: string;
      payment_id: string | null;
      payment_action: CheckoutPaymentAction;
      payment_method_id: string | null;
      payment_method_setup: ClientPaymentMethodSetupStart | null;
      sign_in: CheckoutSignIn;
    }
  | { type: "already_subscribed"; grant_id: string };

export type CartStatusFilter = CartStatus["type"];

export type CartOriginFilter = CartOrigin["type"];

export interface CreateCartParams {
  space_id: string;
  id: string;
  identity_id: string;
  buyer: CartBuyer;
  sales_channel_id: string;
  market_id: string;
  place_of_sale?: PlaceOfSale;
  fields?: Field[];
  line_items?: CartLineItemInput[];
  delivery_groups?: CartDeliveryGroup[];
  billing_address?: PostalAddress | null;
  promotion_codes?: string[];
}

export interface UpdateCartParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  buyer?: CartBuyer;
  sales_channel_id?: string;
  market_id?: string;
  place_of_sale?: PlaceOfSale;
  fields?: Field[];
  line_items?: CartLineItemInput[];
  delivery_groups?: CartDeliveryGroup[];
  billing_address?: PostalAddress | null;
  promotion_codes?: string[];
}

export interface GetCartParams {
  space_id: string;
  id: string;
}

export interface GetCartOrderParams {
  space_id: string;
  id: string;
}

export interface FindCartsParams {
  space_id: string;
  identity_id?: string;
  statuses?: CartStatusFilter[];
  origins?: CartOriginFilter[];
  has_offer?: boolean;
  has_items?: boolean;
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface CartFindParams extends FindCartsParams {
  index: string;
}

export interface AddCartProductParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  product: CartProductLineItemInput;
}

export interface AddCartBookingParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  booking: CartBookingLineItemInput;
}

export interface AddCartSubscriptionParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  subscription: CartSubscriptionLineItemInput;
}

export interface RemoveCartItemParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  line_item_id: string;
}

export interface ClearCartParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface SelectCartShippingMethodParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  shipping_method_id: string;
}

export interface SetCartFutureDeliveriesParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  subscriptions: CartSubscriptionDeliveries[];
}

export interface QuoteCartFutureDeliveriesParams {
  space_id: string;
  id: string;
  language: string;
  subscriptions: SubscriptionDeliveryChoices[];
}

export interface QuoteCartParams {
  contact_email?: string;
  contact_phone?: string;
  space_id: string;
  id: string;
  language: string;
}

export interface QuotePurchaseParams {
  contact_email?: string;
  contact_phone?: string;
  space_id: string;
  language: string;
  identity_id: string;
  buyer: CartBuyer;
  sales_channel_id: string;
  market_id: string;
  place_of_sale?: PlaceOfSale;
  line_items: CartLineItemInput[];
  delivery_groups: CartDeliveryGroup[];
  billing_address: PostalAddress | null;
  promotion_codes: string[];
}

export interface CreateCartOfferParams {
  space_id: string;
  id: string;
  contact: EmailContact;
  expected_updated_at: EpochMilliseconds;
  language: string;
  presentation_digest: string;
  supersedes_cart_id: string | null;
}

export interface QuoteCartOfferParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  language: string;
}

export interface SendCartOfferParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  expires_at: EpochMilliseconds | null;
  note: string | null;
}

export interface WithdrawCartOfferParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface CheckoutCartParams extends CheckoutCartInput {
  space_id: string;
}

export interface CheckoutCartOnAccountParams extends CheckoutCartOnAccountInput {
  space_id: string;
}

export interface ClientCartTarget {
  space_id: string;
  id: string;
  token?: string | null;
  market_id?: string;
}

export interface ClientCreateCartParams {
  space_id: string;
  sales_channel_id: string;
  market_id: string;
  language?: string;
  id: string;
  buyer: CartBuyer;
  place_of_sale?: PlaceOfSale;
}

export interface ClientCurrentCartParams {
  buyer?: CartBuyer;
}

export interface ClientGetCurrentCartParams extends ClientCurrentCartParams {
  space_id: string;
  sales_channel_id: string;
  market_id?: string;
}

export interface ClientGetCartParams {
  space_id: string;
  id: string;
  token?: string | null;
}

export interface ClientGetCartOrderParams {
  space_id: string;
  id: string;
}

export interface ClientUpdateCartParams extends ClientCartTarget {
  expected_updated_at: EpochMilliseconds;
  buyer?: CartBuyer;
  market_id?: string;
  place_of_sale?: PlaceOfSale;
  fields?: Field[];
  line_items?: CartLineItemInput[];
  delivery_groups?: CartDeliveryGroup[];
  billing_address?: PostalAddress | null;
  promotion_codes?: string[];
}

export interface ClientAddCartProductParams extends ClientCartTarget {
  expected_updated_at: EpochMilliseconds;
  product: CartProductLineItemInput;
}

export interface ClientAddCartBookingParams extends ClientCartTarget {
  expected_updated_at: EpochMilliseconds;
  booking: CartBookingLineItemInput;
}

export interface ClientAddCartSubscriptionParams extends ClientCartTarget {
  expected_updated_at: EpochMilliseconds;
  subscription: CartSubscriptionLineItemInput;
}

export interface ClientRemoveCartItemParams extends ClientCartTarget {
  expected_updated_at: EpochMilliseconds;
  line_item_id: string;
}

export interface ClientClearCartParams extends ClientCartTarget {
  expected_updated_at: EpochMilliseconds;
}

export interface ClientSelectCartShippingMethodParams extends ClientCartTarget {
  expected_updated_at: EpochMilliseconds;
  shipping_method_id: string;
}

export interface ClientSetCartFutureDeliveriesParams extends ClientCartTarget {
  expected_updated_at: EpochMilliseconds;
  subscriptions: CartSubscriptionDeliveries[];
}

export interface ClientQuoteCartFutureDeliveriesParams extends ClientCartTarget {
  language?: string;
  subscriptions: SubscriptionDeliveryChoices[];
}

export type ClientQuoteCartParams = ClientCartTarget & {
  language?: string;
  contact_email?: string;
  contact_phone?: string;
};

export interface ClientCheckoutCartParams extends ClientCheckoutCartInput {
  space_id: string;
  token?: string | null;
  scope?: ClientCurrentCartParams;
}

export interface ClientKeptCheckoutParams {
  space_id: string;
  market_id?: string;
  scope?: ClientCurrentCartParams;
}

export interface ClientReorderParams {
  space_id: string;
  sales_channel_id: string;
  market_id: string;
  language?: string;
  id: string;
  order_id: string;
  buyer: CartBuyer;
  place_of_sale?: PlaceOfSale;
}

export type FindClientCartOffersParams = (
  | { company_id: string; company_location_id?: never }
  | { company_id?: never; company_location_id: string }
) & {
  space_id: string;
  limit?: number;
  cursor?: string | null;
};

export function cartProductItems(
  cart: { line_items: readonly (CartLineItem | ClientCartLineItem)[] } | null,
): CartProductLineItem[] {
  return (cart?.line_items ?? [])
    .filter(
      (item): item is CartLineItem & { type: "product" } => item.type === "product",
    )
    .map(({ type: _type, ...item }) => item);
}

export function cartBookingItems(
  cart: { line_items: readonly (CartLineItem | ClientCartLineItem)[] } | null,
): CartBookingLineItem[] {
  return (cart?.line_items ?? [])
    .filter(
      (item): item is CartLineItem & { type: "booking" } => item.type === "booking",
    )
    .map(({ type: _type, ...item }) => item);
}

export function cartSubscriptionItems<L extends CartLineItem | ClientCartLineItem>(
  cart: { line_items: readonly L[] } | null,
): Omit<Extract<L, { type: "subscription" }>, "type">[] {
  return (cart?.line_items ?? [])
    .filter((item): item is Extract<L, { type: "subscription" }> => item.type === "subscription")
    .map(({ type: _type, ...item }) => item);
}
