import type { ContactName, EmailContact, PlaceOfSale, PostalAddress, PostalAddressInput, PurchaseOrder, TimeRange } from "../types/common";
import type { IdentityScope } from "../types/session";
import type { EpochMilliseconds } from "../types/time";
import type { StorefrontContext, CreateArkyConfig } from "../index";
import type { ArkyErrorInfo } from "../types/apiError";
import type {
  StorefrontCart,
  CartBookingSession,
  CartParty,
  CartDeliveryDestination,
  CartDeliveryDestinationInput,
  CartDeliveryInput,
  StorefrontCartLineInput,
  CartSubscriptionDeliveries,
  StorefrontCartQuote,
  CheckoutPaymentChoice,
  QuoteForm,
  SubscriptionDeliveryChoices,
  StorefrontCheckoutCartInput,
  StorefrontCurrentCartParams,
} from "../types/cart";
import type {
  CartConfirmation,
  CartConfirmationProof,
  CheckoutCodeMethod,
} from "../types/checkoutPolicy";
import type { StorefrontPrice } from "../types/price";
import type { CheckoutPaymentAction, StorefrontPaymentMethodSetupStart, Payment } from "../types/payment";
import type { PaymentOutcome } from "../utils/paymentOutcome";
import type {
  AvailabilityResponse,
  AvailabilityAddon,
  BookingPick,
  BookingSlotSelection,
  StorefrontBookingOffering,
  StorefrontBookingService,
} from "../types/product";

export type ArkyStoreConfig = Omit<CreateArkyConfig, "sessionContext"> & StorefrontContext & { identity_scope?: IdentityScope };

export type ArkyCartScope = StorefrontCurrentCartParams & { price_list_id?: string };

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

export type ArkyAddLineParams = Omit<StorefrontCartLineInput, "id"> & { id?: string };

export interface ArkyRemoveLineParams {
  cart_line_id: string;
}

export interface ArkySetProductQuantityParams {
  cart_line_id: string;
  quantity: number;
}

export interface ArkySetLineRecordsParams {
  cart_line_id: string;
  record_ids: string[];
}

export interface ArkyLineForm extends QuoteForm {
  line_id: string;
}

export interface ArkySetDeliveriesParams {
  deliveries: CartDeliveryInput[];
}

export interface ArkyShipToParams {
  destination: CartDeliveryDestinationInput;
  contact_email?: string;
  contact_phone?: string;
}

export interface ArkySetBillingAddressParams {
  billing_address: PostalAddressInput | null;
}

export interface ArkySetPartyParams {
  party: CartParty;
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

export interface ArkyCartIssueCodeParams {
  confirmation_id: string;
  method: CheckoutCodeMethod;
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
  purchase_order?: PurchaseOrder;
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
  payment_method_setup: StorefrontPaymentMethodSetupStart | null;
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
  cart: StorefrontCart | null;
  quote: StorefrontCartQuote | null;
  contact_email: EmailContact | null;
  contact_phone: string | null;
  contact_name: ContactName;
  destination: CartDeliveryDestination | null;
  billing_address: PostalAddress | null;
  payment_option_id: string | null;
  payment_mode: ArkyCheckoutPaymentMode;
  confirmation: CartConfirmation | null;
  confirmation_proof: CartConfirmationProof | null;
  pending: StorefrontCheckoutCartInput | null;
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
  destination: CartDeliveryDestinationInput;
}

export interface ArkySelectShippingParams {
  delivery_id: string;
  shipping_method_id: string;
}

export interface ArkySelectPaymentOptionParams {
  payment_option_id: string;
  mode?: ArkyCheckoutPaymentMode;
}

export interface ArkyCheckoutIssueCodeParams {
  method: CheckoutCodeMethod;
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
  purchase_order?: PurchaseOrder;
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
  location_id: string;
  booking_resource_id: string;
  booking_offering_id: string;
  price: StorefrontPrice;
  from: EpochMilliseconds;
  to: EpochMilliseconds;
  interval: TimeRange;
  spots: number;
  addons: AvailabilityAddon[];
  picks: BookingPick[];
  timezone: string;
  time_text: string;
  date_text: string;
  is_multi_day: boolean;
}

export interface ArkyBookingCalendarResource {
  id: string;
  key: string;
  timezone: string;
}

export interface ArkyBookingCalendarState {
  booking_service: StorefrontBookingService | null;
  location_id: string | null;
  selection: Required<BookingSlotSelection>;
  booking_choices: StorefrontBookingOffering[];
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
  location_id: string;
  selection?: BookingSlotSelection;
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
  record_ids?: string[];
  pass_session?: CartBookingSession;
}
