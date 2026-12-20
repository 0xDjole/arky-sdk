import type { ContactName, EmailContact, PlaceOfSale, PostalAddress } from "../types/common";
import type { IdentityScope } from "../types/session";
import type { EpochMilliseconds } from "../types/time";
import type { ClientContext, CreateArkyConfig } from "../index";
import type { ArkyErrorInfo } from "../types/apiError";
import type {
  ClientCart,
  CartBookingLineAddOnInput,
  CartBookingLineItemInput,
  CartBuyer,
  CartDeliveryDestination,
  CartDeliveryGroup,
  CartSubscriptionDeliveries,
  CartSubscriptionLineItemInput,
  CartProductLineItemInput,
  ClientCartQuote,
  CheckoutPaymentChoice,
  SubscriptionDeliveryChoices,
  ClientCheckoutCartInput,
  ClientCurrentCartParams,
} from "../types/cart";
import type {
  CartConfirmation,
  CartConfirmationProof,
  CheckoutChallengeMethod,
} from "../types/checkoutPolicy";
import type { ClientPrice, PriceRef } from "../types/price";
import type { BookingLineSession } from "../types/order";
import type { CheckoutPaymentAction, ClientPaymentMethodSetupStart, Payment } from "../types/payment";
import type { PaymentOutcome } from "../utils/paymentOutcome";
import type { ClientBookingOffering, ClientBookingService, AvailabilityResponse } from "../types/product";
import type { Field } from "../types/field";

export type ArkyStoreConfig = Omit<CreateArkyConfig, "sessionContext"> & ClientContext & { identity_scope?: IdentityScope };

export type ArkyCartScope = ClientCurrentCartParams & { tier?: string };

export interface ArkyCartStatus {
  loading: boolean;
  syncing: boolean;
  fetching_quote: boolean;
  processing_checkout: boolean;
  error: ArkyErrorInfo | null;
  quote_error: ArkyErrorInfo | null;
}

export interface ArkyCartCreateParams {
  id?: string;
  place_of_sale?: PlaceOfSale;
}

export type ArkyAddProductParams = Omit<CartProductLineItemInput, "id"> & { id?: string };

export type ArkyAddBookingParams = Omit<CartBookingLineItemInput, "id"> & { id?: string };

export type ArkyAddSubscriptionParams = Omit<CartSubscriptionLineItemInput, "id"> & { id?: string };

export interface ArkyRemoveItemParams {
  line_item_id: string;
}

export interface ArkySetProductQuantityParams {
  line_item_id: string;
  quantity: number;
}

export interface ArkySetDeliveryGroupsParams {
  delivery_groups: CartDeliveryGroup[];
}

export interface ArkyShipToParams {
  destination: CartDeliveryDestination;
  contact_email?: string;
  contact_phone?: string;
}

export interface ArkySetBillingAddressParams {
  billing_address: PostalAddress | null;
}

export interface ArkySetBuyerParams {
  buyer: CartBuyer;
}

export interface ArkySetPlaceOfSaleParams {
  place_of_sale: PlaceOfSale;
}

export interface ArkySetPromotionCodesParams {
  promotion_codes: string[];
}

export interface ArkySelectShippingMethodParams {
  shipping_method_id: string;
}

export interface ArkySetFutureDeliveriesParams {
  subscriptions: CartSubscriptionDeliveries[];
}

export interface ArkyQuoteFutureDeliveriesParams {
  subscriptions: SubscriptionDeliveryChoices[];
}

export interface ArkyCartQuoteParams {
  contact_email?: string;
  contact_phone?: string;
}

export interface ArkyCartPrecheckParams {
  phone: string | null;
  email: string | null;
}

export interface ArkyCartReviewParams {
  phone: string | null;
  email: string | null;
}

export interface ArkyCartIssueChallengeParams {
  confirmation_id: string;
  method: CheckoutChallengeMethod;
  continuation?: string | null;
}

export interface ArkyCartProveCodeParams {
  confirmation_id: string;
  challenge_id?: string | null;
  code: string;
  continuation: string | null;
}

export interface ArkyCartCheckoutParams {
  order_token?: string;
  order_id?: string;
  contact_email: EmailContact | null;
  contact_phone?: string | null;
  contact_name?: ContactName;
  payment: CheckoutPaymentChoice;
  confirmation?: CartConfirmationProof | null;
  clear_after_checkout?: boolean;
}

export type ArkyCheckoutStep = "cart" | "details" | "shipping" | "payment" | "paying" | "placed";

export interface ArkyPlacedCheckout {
  order_id: string;
  number: string | null;
  payment_id: string | null;
  payment_action: CheckoutPaymentAction;
  payment_method_id: string | null;
  payment_method_setup: ClientPaymentMethodSetupStart | null;
}

export type ArkyCheckoutErrorCode =
  | "busy"
  | "not_ready"
  | "pending"
  | "presentation_changed"
  | "refused"
  | "interrupted"
  | "unavailable"
  | "failed";

export type ArkyCheckoutPaymentMode = "payment_option" | "on_account";

export interface ArkyCheckoutState {
  step: ArkyCheckoutStep;
  busy: boolean;
  cart: ClientCart | null;
  quote: ClientCartQuote | null;
  contact_email: EmailContact | null;
  contact_phone: string | null;
  contact_name: ContactName;
  destination: CartDeliveryDestination | null;
  billing_address: PostalAddress | null;
  payment_option_id: string | null;
  payment_mode: ArkyCheckoutPaymentMode;
  confirmation: CartConfirmation | null;
  confirmation_proof: CartConfirmationProof | null;
  pending: ClientCheckoutCartInput | null;
  placed: ArkyPlacedCheckout | null;
  payment: Payment | null;
  outcome: PaymentOutcome | null;
  error: { code: ArkyCheckoutErrorCode; message: string } | null;
}

export interface ArkySetContactParams {
  contact_email: EmailContact | null;
  contact_phone?: string | null;
  contact_name?: ContactName;
}

export interface ArkyCheckoutShipToParams {
  destination: CartDeliveryDestination;
}

export interface ArkySelectShippingParams {
  delivery_group_id: string;
  shipping_rate_id: string;
}

export interface ArkySelectPaymentOptionParams {
  payment_option_id: string;
  mode?: ArkyCheckoutPaymentMode;
}

export interface ArkyCheckoutIssueChallengeParams {
  method: CheckoutChallengeMethod;
  confirmation_id?: string;
  continuation?: string | null;
}

export interface ArkyCheckoutProveCodeParams {
  code: string;
  confirmation_id?: string;
  challenge_id?: string | null;
  continuation?: string | null;
}

export interface ArkyCheckoutPlaceParams {
  return_url?: string | ((order_id: string) => string);
  save_payment_method?: boolean;
  payment_method_terms?: string;
  on_account?: boolean;
  confirmation?: CartConfirmationProof | null;
}

export interface ArkyOpenOrderParams {
  order_id: string;
  url: string;
}

export interface ArkyCalendarDay {
  date: Date;
  iso: string;
  available: boolean;
  is_selected: boolean;
  is_in_range: boolean;
  is_today: boolean;
  blank: boolean;
}

export interface ArkyBookingSlot {
  id: string;
  booking_service_id: string;
  tenant_location_id: string;
  booking_resource_id: string;
  booking_offering_id: string;
  price_ref: PriceRef;
  price: ClientPrice | null;
  from: EpochMilliseconds;
  to: EpochMilliseconds;
  timezone: string;
  time_text: string;
  date_text: string;
  is_multi_day: boolean;
}

export interface ArkyBookingCalendarResource {
  id: string;
  key: string;
  fields: Field[];
  timezone: string;
}

export interface ArkyBookingCalendarState {
  booking_service: ClientBookingService | null;
  tenant_location_id: string | null;
  booking_choices: ClientBookingOffering[];
  booking_choices_cursor: string | null;
  booking_resources: ArkyBookingCalendarResource[];
  selected_booking_resource_id: string | null;
  availability: AvailabilityResponse | null;
  month: Date;
  days: ArkyCalendarDay[];
  selected_date: string | null;
  slots: ArkyBookingSlot[];
  selected_slot: ArkyBookingSlot | null;
  timezone: string | null;
  loading: boolean;
  loading_choices: boolean;
}

export interface ArkySelectBookingServiceParams {
  booking_service_id: string;
  tenant_location_id: string;
}

export interface ArkySelectBookingResourceParams {
  booking_resource_id: string | null;
}

export interface ArkySelectDateParams {
  date: string;
}

export interface ArkySelectSlotParams {
  slot: ArkyBookingSlot | null;
}

export interface ArkySetTimezoneParams {
  timezone: string | null;
}

export interface ArkyAddSlotToCartParams {
  slot: ArkyBookingSlot;
  id?: string;
  capacity_units?: number;
  record_id?: string | null;
  session?: BookingLineSession;
  add_ons?: CartBookingLineAddOnInput[];
}
