import type { CartConfirmationProof, CheckoutSignIn } from "./checkoutPolicy";
import type { EpochMilliseconds } from "./time";
import type {
  ContactName,
  Currency,
  DeliveryDestination,
  EmailContact,
  OptionalAddress,
  OptionalEmailContact,
  OptionalPhone,
  OptionalText,
  PlaceOfSale,
  PostalAddress,
  PostalAddressInput,
  PurchaseOrder,
  SortDirection,
  SpaceActor,
  TaxMode,
  TimeRange,
  UnitSpan,
  When,
} from "./common";
import type { DeliveryEstimate } from "./shipping";
import type { PaymentTerms } from "./company";
import type {
  CheckoutPaymentAction,
  PaymentMethodSetupStart,
  StorefrontPaymentMethodSetupStart,
} from "./payment";
import type { AcceptedPrice, BookingPriceUnit, LowestBefore } from "./price";
import type { AccessForm } from "./permission";
import type {
  StorefrontSubscriptionStart,
  SubscriptionDeliveryTerms,
  SubscriptionOccurrence,
  SubscriptionProductChoice,
  SubscriptionSelfSnapshot,
  SubscriptionSnapshot,
  SubscriptionStart,
  SubscriptionStartInput,
  SubscriptionTarget,
  SwitchAdjustment,
} from "./subscription";
import type {
  BookingAddonPrice,
  CartDiscount,
  DeliveryMoney,
  DeliveryTiming,
  LineMoney,
  OrderDiscount,
  OrderLineFulfillment,
  OrderLinePrice,
  OrderPromotion,
  ProductAllocation,
  ProductGrantDraw,
} from "./order";
import type { BookingPick, BookingPlan, ProductReference } from "./product";
import type { DocumentItem } from "./invoice";

export type { StorefrontSubscriptionStart } from "./subscription";
export type CartParty =
  | { type: "identity" }
  | { type: "company"; company_id: string; purchase_order: PurchaseOrder }
  | { type: "company_location"; company_location_id: string; purchase_order: PurchaseOrder }
  | { type: "company_location_selection"; company_id: string; purchase_order: PurchaseOrder };

export interface CartContact {
  email: OptionalEmailContact;
  name: ContactName;
  phone: OptionalPhone;
}

export type CartStatus =
  | { type: "active" }
  | { type: "abandoned" }
  | { type: "converted" }
  | { type: "superseded" }
  | { type: "merged"; target_cart_id: string }
  | { type: "expired" };

export type CartOrigin =
  | { type: "session"; session_id: string }
  | { type: "reorder"; session_id: string; order_id: string }
  | { type: "space"; actor: SpaceActor }
  | { type: "agent_call"; step_id: string; conversation_message_id: string; verified: boolean }
  | { type: "agent_chat"; step_id: string; conversation_message_id: string; verified: boolean };

export type CartBookingSession =
  | { type: "none" }
  | { type: "from_grant"; grant_id: string; grant_item_id: string };

export type SubscriptionMinimum = { type: "from_plan" } | { type: "negotiated"; amount: number };

export type CartDeliveryDestination =
  | { type: "delivery"; address: PostalAddress }
  | { type: "pickup"; location_id: string }
  | { type: "erased"; country: string };

export type CartDeliveryDestinationInput =
  | { type: "delivery"; address: PostalAddressInput }
  | { type: "pickup"; location_id: string };

export type CartShipping = { type: "unselected" } | { type: "selected"; shipping_method_id: string };

export interface CartSubscriptionDelivery {
  id: string;
  access_rule_ids: string[];
  destination: CartDeliveryDestination;
  shipping: CartShipping;
}

export interface CartSubscriptionDeliveryInput {
  id: string;
  access_rule_ids: string[];
  destination: CartDeliveryDestinationInput;
  shipping: CartShipping;
}

export type CartBookingChecks =
  | { type: "storefront" }
  | { type: "space" }
  | { type: "space_overbook" };

export type CartLineType =
  | { type: "product"; price_id: string; product_id: string; variant_id: string; quantity: number }
  | {
      type: "booking";
      price_id: string;
      booking_offering_id: string;
      location_id: string;
      requested_interval: TimeRange;
      guests: number;
      picks: BookingPick[];
      pass_session: CartBookingSession;
      checks: CartBookingChecks;
    }
  | {
      type: "subscription";
      price_id: string;
      access_offering_id: string;
      access_plan_id: string;
      access_id: string;
      target: SubscriptionTarget;
      quantity: number;
      minimum: SubscriptionMinimum;
      choices: SubscriptionProductChoice[];
      start: SubscriptionStart;
      deliveries: CartSubscriptionDelivery[];
    }
  | {
      type: "custom";
      document_item: DocumentItem;
      unit_price: number;
      quantity: number;
      tax_category_id: string;
    };

export interface CartLine {
  id: string;
  record_ids: string[];
  discounts: CartDiscount[];
  type: CartLineType;
}

export type CartLineTypeInput =
  | { type: "product"; price_id: string; variant_id: string; quantity: number }
  | {
      type: "booking";
      price_id: string;
      booking_offering_id: string;
      location_id: string;
      requested_interval: TimeRange;
      guests: number;
      picks: BookingPick[];
      pass_session: CartBookingSession;
      checks: CartBookingChecks;
    }
  | {
      type: "subscription";
      price_id: string;
      access_plan_id: string;
      target: SubscriptionTarget;
      quantity: number;
      minimum: SubscriptionMinimum;
      choices: SubscriptionProductChoice[];
      start: SubscriptionStartInput;
      deliveries: CartSubscriptionDeliveryInput[];
    }
  | {
      type: "custom";
      document_item: DocumentItem;
      unit_price: number;
      quantity: number;
      tax_category_id: string;
    };

export interface CartLineInput {
  id: string;
  record_ids: string[];
  type: CartLineTypeInput;
}

export type StorefrontCartLineTypeInput =
  | { type: "product"; price_id: string; variant_id: string; quantity: number }
  | {
      type: "booking";
      price_id: string;
      booking_offering_id: string;
      location_id: string;
      requested_interval: TimeRange;
      guests: number;
      picks: BookingPick[];
      pass_session: CartBookingSession;
    }
  | {
      type: "subscription";
      price_id: string;
      access_plan_id: string;
      target: SubscriptionTarget;
      quantity: number;
      minimum: SubscriptionMinimum;
      choices: SubscriptionProductChoice[];
      start: Exclude<SubscriptionStartInput, { type: "amend" }>;
      deliveries: CartSubscriptionDeliveryInput[];
    };

export interface StorefrontCartLineInput {
  id: string;
  record_ids: string[];
  type: StorefrontCartLineTypeInput;
}

export type CartGoods =
  | { type: "product"; cart_line_id: string }
  | { type: "subscription_benefit"; cart_line_id: string; access_rule_id: string };

export type CartDeliveryAllocation = CartGoods & { quantity: number };

export type CartDeliveryTiming =
  | { type: "asap" }
  | { type: "window"; window: TimeRange }
  | { type: "subscription"; delivery_index: number };

export interface CartDelivery {
  id: string;
  allocations: CartDeliveryAllocation[];
  destination: CartDeliveryDestination;
  shipping: CartShipping;
  timing: CartDeliveryTiming;
}

export interface CartDeliveryInput {
  id: string;
  allocations: CartDeliveryAllocation[];
  destination: CartDeliveryDestinationInput;
  shipping: CartShipping;
  timing: CartDeliveryTiming;
}

export type CartSupersession = { type: "none" } | { type: "supersedes"; cart_id: string };

export interface CartOfferBookingAddon {
  rule_id: string;
  booking_offering_id: string;
  price_id: string;
  unit_price: number;
  rebate_per_unit: number;
}

export interface CartOfferDelivery {
  cart_delivery_id: string;
  shipping_rate_id: string;
  price: number;
}

export type CartOfferLine =
  | { type: "product"; cart_line_id: string; base_unit_price: number; rebate_per_unit: number }
  | {
      type: "booking";
      cart_line_id: string;
      base_unit_price: number;
      rebate_per_unit: number;
      addons: CartOfferBookingAddon[];
    }
  | { type: "subscription"; cart_line_id: string; terms: SubscriptionSnapshot; rebate_per_unit: number }
  | { type: "custom"; cart_line_id: string };

export interface CartOfferReview {
  contact: OptionalEmailContact;
  reviewed_at: EpochMilliseconds;
  lines: CartOfferLine[];
  deliveries: CartOfferDelivery[];
  supersession: CartSupersession;
}

export type CartOffer =
  | { type: "none" }
  | { type: "reviewed"; review: CartOfferReview }
  | {
      type: "sent";
      review: CartOfferReview;
      at: EpochMilliseconds;
      expires: When;
      note: OptionalText;
    };

export interface Cart {
  id: string;
  space_id: string;
  identity_id: string;
  party: CartParty;
  sales_channel_id: string;
  market_id: string;
  place_of_sale: PlaceOfSale;
  origin: CartOrigin;
  lines: CartLine[];
  deliveries: CartDelivery[];
  contact: CartContact;
  billing_address: OptionalAddress;
  promotion_code_ids: string[];
  discounts: CartDiscount[];
  offer: CartOffer;
  status: CartStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type CreatedCart =
  | { type: "created"; cart: Cart; recovery_token: string }
  | { type: "existing"; cart: Cart };

export interface ReorderLeftOutLine {
  order_line_id: string;
  variant_id: string;
  quantity: number;
}

export interface ReorderedCart {
  cart: CreatedCart;
  left_out: ReorderLeftOutLine[];
}

export type StorefrontCartOrigin =
  | { type: "session" }
  | { type: "reorder"; order_id: string }
  | { type: "space" }
  | { type: "agent_call" }
  | { type: "agent_chat" };

export type StorefrontCartLineType =
  | Extract<CartLineType, { type: "product" }>
  | Omit<Extract<CartLineType, { type: "booking" }>, "checks">
  | (Omit<Extract<CartLineType, { type: "subscription" }>, "start"> & { start: StorefrontSubscriptionStart })
  | Extract<CartLineType, { type: "custom" }>;

export interface StorefrontCartLine {
  id: string;
  record_ids: string[];
  type: StorefrontCartLineType;
}

export type StorefrontCartOfferLine =
  | { type: "product"; cart_line_id: string; base_unit_price: number; rebate_per_unit: number }
  | {
      type: "booking";
      cart_line_id: string;
      base_unit_price: number;
      rebate_per_unit: number;
      addons: CartOfferBookingAddon[];
    }
  | { type: "subscription"; cart_line_id: string; terms: SubscriptionSelfSnapshot; rebate_per_unit: number }
  | { type: "custom"; cart_line_id: string };

export interface StorefrontCartOfferReview {
  contact: OptionalEmailContact;
  reviewed_at: EpochMilliseconds;
  lines: StorefrontCartOfferLine[];
  deliveries: CartOfferDelivery[];
  supersession: CartSupersession;
}

export type StorefrontCartOffer =
  | { type: "none" }
  | { type: "reviewed"; review: StorefrontCartOfferReview }
  | {
      type: "sent";
      review: StorefrontCartOfferReview;
      at: EpochMilliseconds;
      expires: When;
      note: OptionalText;
    };

export interface StorefrontCart {
  id: string;
  space_id: string;
  identity_id: string;
  party: CartParty;
  sales_channel_id: string;
  market_id: string;
  place_of_sale: PlaceOfSale;
  origin: StorefrontCartOrigin;
  lines: StorefrontCartLine[];
  deliveries: CartDelivery[];
  contact: CartContact;
  billing_address: OptionalAddress;
  promotion_code_ids: string[];
  offer: StorefrontCartOffer;
  status: CartStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type StorefrontCreatedCart =
  | { type: "created"; cart: StorefrontCart; recovery_token: string }
  | { type: "existing"; cart: StorefrontCart };

export interface StorefrontReorderedCart {
  cart: StorefrontCreatedCart;
  left_out: ReorderLeftOutLine[];
}

export interface CartSubscriptionDeliveries {
  cart_line_id: string;
  deliveries: CartSubscriptionDeliveryInput[];
}

export interface SubscriptionDeliveryChoice {
  id: string;
  access_rule_ids: string[];
  destination: CartDeliveryDestinationInput;
}

export interface SubscriptionDeliveryChoices {
  cart_line_id: string;
  deliveries: SubscriptionDeliveryChoice[];
}

export interface SubscriptionDeliveryRateOffer {
  shipping_method_id: string;
  shipping_method_key: string;
  shipping_rate_id: string;
  base_fee: number | null;
  window_amounts: (number | null)[];
}

export interface SubscriptionDeliveryOffer {
  id: string;
  destination: DeliveryDestination;
  shipping_profile_id: string;
  windows: TimeRange[];
  offers: SubscriptionDeliveryRateOffer[];
}

export interface SubscriptionDeliveryOffers {
  cart_line_id: string;
  occurrence: SubscriptionOccurrence;
  deliveries: SubscriptionDeliveryOffer[];
}

export interface QuoteForm {
  form: AccessForm;
  answered: boolean;
}

export type QuoteTaxWait = "no_delivery" | "no_billing_address" | "fixed_above_price";

export interface QuoteUntaxedRun {
  span: UnitSpan;
  unit_price: number;
  discounts: OrderDiscount[];
  waiting_for: QuoteTaxWait;
}

export type QuoteMoney =
  | { type: "taxed"; money: LineMoney }
  | { type: "awaiting_tax"; unit_price: number; discounts: OrderDiscount[]; waiting_for: QuoteTaxWait };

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
  line_id: string;
  product_id: string;
  product: ProductReference;
  variant_id: string;
  shipping_profile_id: string | null;
  quantity: number;
  record_ids: string[];
  forms: QuoteForm[];
  sku: OptionalText;
  price: OrderLinePrice;
  compare_at: number | null;
  lowest_before: LowestBefore;
  fulfillment: OrderLineFulfillment;
  grant_draws: ProductGrantDraw[];
  allocations: ProductAllocation[];
  awaiting_tax: QuoteUntaxedRun[];
  totals: QuoteLineTotals;
}

export type QuoteBookingAvailability =
  | { type: "available"; spots: number; plan: BookingPlan }
  | { type: "history"; plan: BookingPlan }
  | { type: "unavailable"; code: string };

export interface QuoteBookingAddon {
  rule_id: string;
  booking_offering_id: string;
  booking_service_id: string;
  price: BookingAddonPrice;
  price_unit: BookingPriceUnit;
  billed_quantity: number;
  document_item: DocumentItem;
  money: QuoteMoney;
}

export interface QuoteBookingLine {
  line_id: string;
  booking_offering_id: string;
  booking_service_id: string;
  location_id: string;
  requested_interval: TimeRange;
  guests: number;
  picks: BookingPick[];
  record_ids: string[];
  forms: QuoteForm[];
  price: AcceptedPrice;
  price_unit: BookingPriceUnit;
  billed_quantity: number;
  addons: QuoteBookingAddon[];
  document_item: DocumentItem;
  money: QuoteMoney;
  totals: QuoteLineTotals;
  availability: QuoteBookingAvailability;
  pass_session: CartBookingSession;
}

export type QuoteSubscriptionEntitlementLine =
  | {
      type: "get_product";
      access_rule_id: string;
      product_id: string;
      variant_id: string;
      quantity: number;
      sku: OptionalText;
      fulfillment: OrderLineFulfillment;
      allocations: ProductAllocation[];
      awaiting_tax: QuoteUntaxedRun[];
      totals: QuoteLineTotals;
    }
  | {
      type: "rent_product";
      access_rule_id: string;
      product_id: string;
      product: ProductReference;
      variant_id: string;
      quantity: number;
      sku: OptionalText;
      fulfillment: OrderLineFulfillment;
      money: QuoteMoney;
      totals: QuoteLineTotals;
    };

export interface QuoteRentalChangeItem {
  access_rule_id: string;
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
  line_id: string;
  access_offering_id: string;
  access_plan_id: string;
  access_id: string;
  price: AcceptedPrice;
  record_ids: string[];
  forms: QuoteForm[];
  switch: SwitchAdjustment;
  subscription: SubscriptionSnapshot;
  start: SubscriptionStart;
  occurrence: SubscriptionOccurrence;
  items: QuoteSubscriptionEntitlementLine[];
  fee: QuoteSubscriptionFee;
  totals: QuoteLineTotals;
  deliveries: SubscriptionDeliveryTerms[];
  saves_card: boolean;
  rental_change: QuoteRentalChange | null;
}

export interface QuoteCustomLine {
  line_id: string;
  document_item: DocumentItem;
  unit_price: number;
  quantity: number;
  tax_category_id: string;
  record_ids: string[];
  forms: QuoteForm[];
  money: QuoteMoney;
  totals: QuoteLineTotals;
}

export type QuoteLine =
  | ({ type: "product" } & QuoteProductLine)
  | ({ type: "booking" } & QuoteBookingLine)
  | ({ type: "subscription" } & QuoteSubscriptionLine)
  | ({ type: "custom" } & QuoteCustomLine);

export interface QuoteDeliveryItem {
  goods: CartGoods;
  units: UnitSpan[];
}

export interface QuoteDeliveryRental {
  cart_line_id: string;
  access_rule_id: string;
}

export interface QuoteShippingOffer {
  shipping_method_id: string;
  shipping_method_key: string;
  shipping_rate_id: string;
  amount: number;
  delivery_estimate: DeliveryEstimate;
}

export interface UnavailableShippingRate {
  shipping_method_id: string;
  shipping_rate_id: string;
  code: string;
}

export interface QuoteDelivery {
  delivery_id: string;
  zone_id: string;
  destination: DeliveryDestination;
  shipping_profile_id: string;
  items: QuoteDeliveryItem[];
  rental_items: QuoteDeliveryRental[];
  timing: DeliveryTiming;
  offers: QuoteShippingOffer[];
  unavailable: UnavailableShippingRate[];
  shipping: CartShipping;
  delivery_estimate: DeliveryEstimate;
  money: DeliveryMoney | null;
  totals: QuoteLineTotals | null;
}

export type QuoteBlocker =
  | { type: "units_without_delivery"; goods: CartGoods; quantity: number }
  | { type: "billing_address_required" }
  | { type: "shipping_required"; delivery_id: string }
  | { type: "line_unavailable"; line_id: string; code: string }
  | { type: "booking_unavailable"; line_id: string; code: string }
  | { type: "booking_session"; line_id: string; code: string }
  | { type: "tax_unavailable"; line_id: string; code: string }
  | { type: "delivery_unavailable"; delivery_id: string; code: string }
  | { type: "subscription_delivery_required"; line_id: string; access_rule_id: string }
  | { type: "subscription_shipping_required"; line_id: string; delivery_id: string }
  | { type: "subscription_delivery_fee_varies"; line_id: string; delivery_id: string }
  | { type: "subscription_minimum_conflict"; line_id: string }
  | { type: "purchase_limit"; line_id: string; code: "SUBSCRIPTION.PURCHASE_LIMIT_EXCEEDED" }
  | { type: "subscription_change_scheduled"; line_id: string }
  | { type: "subscription_change_refused"; line_id: string; code: string }
  | { type: "record_condition_refused"; line_id: string; code: string }
  | { type: "record_required"; line_id: string; collection_id: string }
  | { type: "record_invalid"; line_id: string; code: string }
  | { type: "payment_unavailable"; code: string }
  | { type: "purchase_order_number_required" }
  | {
      type: "shipping_rate_unavailable";
      delivery_id: string;
      shipping_method_id: string;
      shipping_rate_id: string;
      code: string;
    }
  | {
      type: "subscription_shipping_rate_unavailable";
      line_id: string;
      delivery_id: string;
      shipping_method_id: string;
      shipping_rate_id: string;
      code: string;
    }
  | { type: "place_of_sale_required" }
  | { type: "place_of_sale_not_active"; location_id: string }
  | { type: "place_of_sale_jurisdiction"; line_id: string }
  | { type: "delivery_place_of_sale_jurisdiction"; delivery_id: string }
  | { type: "document_unavailable"; line_id: string; code: string }
  | { type: "subscription_document_unavailable"; line_id: string; access_rule_id: string; code: string }
  | { type: "delivery_document_unavailable"; delivery_id: string; code: string }
  | { type: "documents_unavailable"; code: string }
  | { type: "fiscal_party_tax_id_required" }
  | { type: "insufficient_stock"; line_id: string; available_quantity: number }
  | { type: "order_too_large" }
  | { type: "company_credit_limit_exceeded"; company_id: string; limit: number; available: number };

export interface QuoteTotals {
  subtotal: number;
  delivery: number;
  discount: number;
  tax: number;
  total: number;
  due_now: number;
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
  party: CartParty;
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
  discounts: CartDiscount[];
  billing_address: OptionalAddress;
  totals: QuoteTotals;
  payment_option_ids: string[];
  suggested_payment_option_id: string | null;
  blockers: QuoteBlocker[];
  ready: boolean;
  quoted_at: EpochMilliseconds;
  presentation_digest: string;
}

export interface StorefrontQuoteSubscriptionLine {
  line_id: string;
  access_offering_id: string;
  access_plan_id: string;
  access_id: string;
  record_ids: string[];
  forms: QuoteForm[];
  switch: SwitchAdjustment;
  subscription: SubscriptionSelfSnapshot;
  start: StorefrontSubscriptionStart;
  occurrence: SubscriptionOccurrence;
  items: QuoteSubscriptionEntitlementLine[];
  fee: QuoteSubscriptionFee;
  totals: QuoteLineTotals;
  deliveries: SubscriptionDeliveryTerms[];
  saves_card: boolean;
  rental_change: QuoteRentalChange | null;
}

export type StorefrontQuoteLine =
  | ({ type: "product" } & QuoteProductLine)
  | ({ type: "booking" } & QuoteBookingLine)
  | ({ type: "subscription" } & StorefrontQuoteSubscriptionLine)
  | ({ type: "custom" } & QuoteCustomLine);

export interface StorefrontCartQuote {
  cart_id: string | null;
  space_id: string;
  identity_id: string;
  party: CartParty;
  market_id: string;
  place_of_sale: PlaceOfSale;
  sales_channel_id: string;
  currency: Currency;
  tax_mode: TaxMode;
  language: string;
  lines: StorefrontQuoteLine[];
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
  contact_name: ContactName;
  payment: CheckoutPaymentChoice;
  purchase_order: PurchaseOrder;
  cashier_name?: string | null;
  cashier_tax_id?: string | null;
  confirmation?: CartConfirmationProof | null;
}

export interface StorefrontCheckoutCartInput {
  order_token: string;
  order_id: string;
  cart_id: string;
  expected_updated_at: EpochMilliseconds;
  presentation_digest: string;
  language: string;
  market_id?: string;
  contact_email: EmailContact | null;
  contact_phone?: string | null;
  contact_name: ContactName;
  purchase_order: PurchaseOrder;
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
  contact_name: ContactName;
  payment_option_id: string;
  terms: PaymentTerms;
  reason: string;
  purchase_order: PurchaseOrder;
  cashier_name?: string | null;
  cashier_tax_id?: string | null;
  confirmation?: CartConfirmationProof | null;
}

export type CheckoutAcceptance =
  | {
      type: "placed";
      order_id: string;
      number: string;
      cart_id: string;
      payment_id: string | null;
      payment_action: CheckoutPaymentAction;
      payment_method_id: string | null;
      payment_method_setup: PaymentMethodSetupStart | null;
      sign_in: CheckoutSignIn;
    }
  | { type: "already_subscribed"; grant_id: string };

export type StorefrontCheckoutAcceptance =
  | {
      type: "placed";
      order_id: string;
      number: string;
      cart_id: string;
      payment_id: string | null;
      payment_action: CheckoutPaymentAction;
      payment_method_id: string | null;
      payment_method_setup: StorefrontPaymentMethodSetupStart | null;
      sign_in: CheckoutSignIn;
    }
  | { type: "already_subscribed"; grant_id: string };

export type CartStatusFilter = CartStatus["type"];

export type CartOriginFilter = CartOrigin["type"];

export interface CreateCartParams {
  space_id: string;
  id: string;
  identity_id: string;
  party: CartParty;
  sales_channel_id: string;
  market_id: string;
  place_of_sale?: PlaceOfSale;
  lines?: CartLineInput[];
  deliveries?: CartDeliveryInput[];
  billing_address?: PostalAddressInput | null;
  promotion_codes?: string[];
}

export interface UpdateCartParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  party?: CartParty;
  sales_channel_id?: string;
  market_id?: string;
  place_of_sale?: PlaceOfSale;
  contact?: CartContact;
  lines?: CartLineInput[];
  deliveries?: CartDeliveryInput[];
  billing_address?: PostalAddressInput | null;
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

export interface AddCartLineParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  line: CartLineInput;
}

export interface RemoveCartLineParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  cart_line_id: string;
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

export interface CartLineDiscountInput {
  cart_line_id: string;
  discounts: CartDiscount[];
}

export interface SetCartDiscountParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  discounts: CartDiscount[];
  lines: CartLineDiscountInput[];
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
  party: CartParty;
  sales_channel_id: string;
  market_id: string;
  place_of_sale: PlaceOfSale;
  lines: CartLineInput[];
  deliveries: CartDeliveryInput[];
  billing_address: PostalAddressInput | null;
  promotion_codes: string[];
}

export interface CreateCartOfferParams {
  space_id: string;
  id: string;
  contact: EmailContact;
  expected_updated_at: EpochMilliseconds;
  language: string;
  presentation_digest: string;
  supersession: CartSupersession;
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
  expires: When;
  note: OptionalText;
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

export interface StorefrontCartTarget {
  space_id: string;
  id: string;
  token?: string | null;
  market_id?: string;
}

export interface StorefrontCreateCartParams {
  space_id: string;
  sales_channel_id: string;
  market_id: string;
  language?: string;
  id: string;
  party: CartParty;
  place_of_sale: PlaceOfSale;
}

export interface StorefrontCurrentCartParams {
  party?: CartParty;
}

export interface StorefrontGetCurrentCartParams extends StorefrontCurrentCartParams {
  space_id: string;
  sales_channel_id: string;
  market_id?: string;
}

export interface StorefrontGetCartParams {
  space_id: string;
  id: string;
  token?: string | null;
}

export interface StorefrontOpenCarts {
  carts: StorefrontCart[];
}

export interface StorefrontFindOpenCartsParams {
  space_id: string;
  sales_channel_id: string;
  market_id?: string;
  language?: string;
}

export interface StorefrontGetCartOrderParams {
  space_id: string;
  id: string;
}

export interface StorefrontUpdateCartParams extends StorefrontCartTarget {
  expected_updated_at: EpochMilliseconds;
  party?: CartParty;
  market_id?: string;
  place_of_sale?: PlaceOfSale;
  contact?: CartContact;
  lines?: StorefrontCartLineInput[];
  deliveries?: CartDeliveryInput[];
  billing_address?: PostalAddressInput | null;
  promotion_codes?: string[];
}

export interface StorefrontAddCartLineParams extends StorefrontCartTarget {
  expected_updated_at: EpochMilliseconds;
  line: StorefrontCartLineInput;
}

export interface StorefrontRemoveCartLineParams extends StorefrontCartTarget {
  expected_updated_at: EpochMilliseconds;
  cart_line_id: string;
}

export interface StorefrontClearCartParams extends StorefrontCartTarget {
  expected_updated_at: EpochMilliseconds;
}

export interface StorefrontSelectCartShippingMethodParams extends StorefrontCartTarget {
  expected_updated_at: EpochMilliseconds;
  shipping_method_id: string;
}

export interface StorefrontSetCartFutureDeliveriesParams extends StorefrontCartTarget {
  expected_updated_at: EpochMilliseconds;
  subscriptions: CartSubscriptionDeliveries[];
}

export interface StorefrontQuoteCartFutureDeliveriesParams extends StorefrontCartTarget {
  language: string;
  subscriptions: SubscriptionDeliveryChoices[];
}

export type StorefrontQuoteCartParams = StorefrontCartTarget & {
  language: string;
  contact_email?: string;
  contact_phone?: string;
};

export interface StorefrontCheckoutCartParams extends StorefrontCheckoutCartInput {
  space_id: string;
  token?: string | null;
  scope?: StorefrontCurrentCartParams;
}

export interface StorefrontKeptCheckoutParams {
  space_id: string;
  market_id?: string;
  scope?: StorefrontCurrentCartParams;
}

export interface StorefrontReorderParams {
  space_id: string;
  sales_channel_id: string;
  market_id: string;
  language?: string;
  id: string;
  order_id: string;
  party: CartParty;
  place_of_sale: PlaceOfSale;
}

export type FindStorefrontCartOffersParams = (
  | { company_id: string; company_location_id?: never }
  | { company_id?: never; company_location_id: string }
) & {
  space_id: string;
  limit?: number;
  cursor?: string | null;
};

export type CartLineOfType<
  L extends CartLine | StorefrontCartLine,
  T extends CartLineType["type"],
> = L & { type: Extract<L["type"], { type: T }> };

export function cartLinesOfType<
  L extends CartLine | StorefrontCartLine,
  T extends CartLineType["type"],
>(cart: { lines: readonly L[] } | null, type: T): CartLineOfType<L, T>[] {
  return (cart?.lines ?? []).filter(
    (line): line is CartLineOfType<L, T> => line.type.type === type,
  );
}

export function cartProductLines<L extends CartLine | StorefrontCartLine>(
  cart: { lines: readonly L[] } | null,
) {
  return cartLinesOfType(cart, "product");
}

export function cartBookingLines<L extends CartLine | StorefrontCartLine>(
  cart: { lines: readonly L[] } | null,
) {
  return cartLinesOfType(cart, "booking");
}

export function cartSubscriptionLines<L extends CartLine | StorefrontCartLine>(
  cart: { lines: readonly L[] } | null,
) {
  return cartLinesOfType(cart, "subscription");
}
