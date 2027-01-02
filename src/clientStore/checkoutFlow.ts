import { isCheckoutContactName, isCheckoutContactPhone } from "../services/cartCheckout";
import type { RequestOptions } from "../types/api";
import type { ContactName, EmailContact } from "../types/common";
import { atom, computed } from "nanostores";
import type {
  StorefrontCart,
  CartDeliveryDestination,
  StorefrontCartQuote,
  StorefrontCheckoutAcceptance,
  CheckoutPaymentChoice,
  CheckoutSavePaymentMethod,
  QuoteBlocker,
} from "../types/cart";
import { ArkyApiError, ArkyError, ArkyNetworkError } from "../types/apiError";
import { CartPresentationChangedError } from "../types/cartCheckout";
import { CartError } from "../types/cartSelection";
import type { FindOrderPaymentsParams, GetOrderPaymentParams, ResumeOrderPaymentParams } from "../types/order";
import type { CheckoutPaymentAction, Payment } from "../types/payment";
import type { ArkyClient } from "../index";
import { DurableRequestError, isDefiniteRefusal } from "../utils/durableRequest";
import { latestPayment, paymentOutcome } from "../utils/paymentOutcome";
import { cartDeliveryInput, type CartScope, type CartStore } from "./cart";
import type { CartConfirmation, CartConfirmationProof, CartReview } from "../types/checkoutPolicy";
import type {
  ArkyCartQuoteParams,
  ArkyCheckoutErrorCode,
  ArkyCheckoutIssueCodeParams,
  ArkyCheckoutPaymentMode,
  ArkyCheckoutPlaceParams,
  ArkyCheckoutProveCodeParams,
  ArkyCheckoutShipToParams,
  ArkyCheckoutState,
  ArkyCheckoutStep,
  ArkyOpenOrderParams,
  ArkyPlacedCheckout,
  ArkySelectPaymentOptionParams,
  ArkySelectShippingParams,
  ArkySetBillingAddressParams,
  ArkySetContactParams,
  ArkySetLineRecordsParams,
  ArkySetPlaceOfSaleParams,
  ArkySetPromotionCodesParams,
} from "./types";

const checkoutErrorBrand = Symbol.for("arky.commerce.CheckoutFlowError");

export class CheckoutFlowError extends ArkyError {
  readonly name: string = "CheckoutFlowError";
  readonly [checkoutErrorBrand] = true;

  static [Symbol.hasInstance](value: unknown): boolean {
    return value instanceof Error && checkoutErrorBrand in value;
  }

  constructor(
    readonly code: ArkyCheckoutErrorCode,
    message: string,
    readonly cause?: unknown,
  ) {
    super(code, message);
  }
}

export interface CheckoutFlowStorefrontOrder {
  retainedToken: ArkyClient["commerce"]["order"]["retainedToken"];
  fromLink: ArkyClient["commerce"]["order"]["fromLink"];
  getPayment(params: GetOrderPaymentParams, options?: RequestOptions): Promise<Payment>;
  findPayments(params: FindOrderPaymentsParams, options?: RequestOptions): Promise<Payment[]>;
  resumePayment(params: ResumeOrderPaymentParams, options?: RequestOptions): Promise<CheckoutPaymentAction>;
}

export interface CheckoutFlowContext {
  client: Omit<ArkyClient, "commerce"> & {
    commerce: Omit<ArkyClient["commerce"], "order"> & {
      order: CheckoutFlowStorefrontOrder;
    };
  };
  spaceId: string;
  loadSetup(): Promise<unknown>;
  beginCartOperation(): Promise<CartScope>;
  appId(label: string): string;
  appOrderToken(): string;
}

interface CheckoutLocal {
  busy: boolean;
  contact_email: EmailContact | null;
  contact_phone: string | null;
  contact_name: ContactName;
  payment_option_id: string | null;
  payment_mode: ArkyCheckoutPaymentMode;
  confirmation: CartConfirmation | null;
  confirmation_proof: CartConfirmationProof | null;
  pending: ArkyCheckoutState["pending"];
  placed: ArkyPlacedCheckout | null;
  payment: Payment | null;
  error: ArkyCheckoutState["error"];
}

type BlockerStep = Extract<ArkyCheckoutStep, "cart" | "details" | "shipping">;

const blockerSteps: Record<QuoteBlocker["type"], BlockerStep> = {
  units_without_delivery: "details",
  billing_address_required: "details",
  shipping_required: "shipping",
  line_unavailable: "cart",
  booking_unavailable: "cart",
  booking_session: "cart",
  tax_unavailable: "cart",
  delivery_unavailable: "details",
  subscription_delivery_required: "details",
  subscription_shipping_required: "shipping",
  subscription_delivery_fee_varies: "shipping",
  subscription_minimum_conflict: "cart",
  purchase_limit: "cart",
  subscription_change_scheduled: "cart",
  subscription_change_refused: "cart",
  record_condition_refused: "cart",
  record_required: "details",
  record_invalid: "cart",
  payment_unavailable: "cart",
  purchase_order_number_required: "details",
  shipping_rate_unavailable: "shipping",
  subscription_shipping_rate_unavailable: "shipping",
  place_of_sale_required: "details",
  place_of_sale_not_active: "details",
  place_of_sale_jurisdiction: "cart",
  delivery_place_of_sale_jurisdiction: "details",
  document_unavailable: "cart",
  subscription_document_unavailable: "cart",
  delivery_document_unavailable: "details",
  documents_unavailable: "cart",
  fiscal_party_tax_id_required: "details",
  insufficient_stock: "cart",
  order_too_large: "cart",
  company_credit_limit_exceeded: "cart",
};

function blockerStep(blocker: QuoteBlocker): BlockerStep {
  return Object.prototype.hasOwnProperty.call(blockerSteps, blocker.type) ? blockerSteps[blocker.type] : "cart";
}

const placedOutcomes = ["paid", "unconfirmed"];

const initialLocal: CheckoutLocal = {
  busy: false,
  contact_email: null,
  contact_phone: null,
  contact_name: { type: "none" },
  payment_option_id: null,
  payment_mode: "payment_option",
  confirmation: null,
  confirmation_proof: null,
  pending: null,
  placed: null,
  payment: null,
  error: null,
};

function stepOf(cart: StorefrontCart | null, quote: StorefrontCartQuote | null, local: CheckoutLocal): ArkyCheckoutStep {
  if (local.placed) return finished(local) ? "placed" : "paying";
  if (local.pending) return "paying";
  if (!cart || cart.lines.length === 0) return "cart";
  const reviewed = quote !== null && quote.cart_id === cart.id ? quote : null;
  if (reviewed?.blockers.some((blocker) => blockerStep(blocker) === "cart")) return "cart";
  if (!reviewed || (local.contact_email === null && local.contact_phone === null)) return "details";
  if (reviewed.blockers.some((blocker) => blockerStep(blocker) === "details")) return "details";
  if (!reviewed.ready) return "shipping";
  return "payment";
}

function finished(local: CheckoutLocal): boolean {
  if (!local.placed) return false;
  if (local.placed.payment_id === null) return true;
  const outcome = local.payment ? paymentOutcome(local.payment) : null;
  return outcome !== null && placedOutcomes.includes(outcome);
}

function quoteSavesCard(quote: StorefrontCartQuote): boolean {
  return quote.lines.some((line) => line.type === "subscription" && line.saves_card);
}

const durableFailures: Record<DurableRequestError["code"], ArkyCheckoutErrorCode> = {
  storage: "unavailable",
  busy: "busy",
  pending: "pending",
  answer_mismatch: "interrupted",
  settled_elsewhere: "interrupted",
};

const cartFailures: Record<CartError["code"], ArkyCheckoutErrorCode> = {
  context_changed: "interrupted",
  other_cart: "failed",
  no_cart: "not_ready",
  not_ready: "not_ready",
  answer_mismatch: "interrupted",
  busy: "busy",
  storage: "unavailable",
  no_session: "not_ready",
};

function destinationOf(cart: StorefrontCart): CartDeliveryDestination | null {
  return cart.deliveries[0]?.destination ?? null;
}

export function createCheckoutFlow(context: CheckoutFlowContext, cart: CartStore) {
  const { client, spaceId } = context;
  const local = atom<CheckoutLocal>({ ...initialLocal });

  function invalidate(): void {
    local.set({ ...initialLocal });
  }

  const state = computed([cart.cart, cart.quote_result, local], (currentCart, currentQuote, current): ArkyCheckoutState => ({
    step: stepOf(currentCart, currentQuote, current),
    busy: current.busy,
    cart: currentCart,
    quote: currentQuote,
    contact_email: current.contact_email,
    contact_phone: current.contact_phone,
    contact_name: current.contact_name,
    destination: currentCart ? destinationOf(currentCart) : null,
    billing_address: currentCart?.billing_address.type === "address" ? currentCart.billing_address.address : null,
    payment_option_id: current.payment_option_id,
    payment_mode: current.payment_mode,
    confirmation: current.confirmation,
    confirmation_proof: current.confirmation_proof,
    pending: current.pending,
    placed: current.placed,
    payment: current.payment,
    outcome: current.payment ? paymentOutcome(current.payment) : null,
    error: current.error,
  }));

  function patch(values: Partial<CheckoutLocal>): void {
    local.set({ ...local.get(), ...values });
  }

  function failure(error: unknown): CheckoutFlowError {
    if (error instanceof CheckoutFlowError) return error;
    const message = error instanceof Error && error.message ? error.message : "The checkout step failed";
    if (error instanceof CartPresentationChangedError) {
      cart.quote_result.set(error.quote);
      return new CheckoutFlowError("presentation_changed", message, error);
    }
    if (error instanceof DurableRequestError) return new CheckoutFlowError(durableFailures[error.code], message, error);
    if (error instanceof CartError) return new CheckoutFlowError(cartFailures[error.code], message, error);
    if (isDefiniteRefusal(error)) return new CheckoutFlowError("refused", message, error);
    if (error instanceof ArkyApiError || error instanceof ArkyNetworkError) {
      return new CheckoutFlowError("interrupted", message, error);
    }
    return new CheckoutFlowError("failed", message, error);
  }

  async function step<T>(work: (operation: CartScope) => Promise<T>): Promise<T> {
    let operation: CartScope;
    try {
      operation = await context.beginCartOperation();
      operation.assertCurrent();
    } catch (error) {
      throw failure(error);
    }
    if (local.get().busy) throw new CheckoutFlowError("busy", "A checkout step is already running");
    patch({ busy: true, error: null });
    try {
      const result = await work(operation);
      operation.assertCurrent();
      return result;
    } catch (error) {
      if (!operation.isCurrent()) {
        throw new CheckoutFlowError("interrupted", "The buyer or the store context changed during checkout", error);
      }
      const failed = failure(error);
      patch({ error: { code: failed.code, message: failed.message } });
      throw failed;
    } finally {
      if (operation.isCurrent()) patch({ busy: false });
    }
  }

  function contact(): ArkyCartQuoteParams {
    const current = local.get();
    return {
      ...(current.contact_email !== null ? { contact_email: current.contact_email.email } : {}),
      ...(current.contact_phone !== null ? { contact_phone: current.contact_phone } : {}),
    };
  }

  function contactNames(): { contact_name: ContactName } {
    return { contact_name: local.get().contact_name };
  }

  async function quote(operation: CartScope): Promise<StorefrontCartQuote | null> {
    operation.assertCurrent();
    const current = cart.cart.get();
    if (!current || current.lines.length === 0) {
      cart.quote_result.set(null);
      return null;
    }
    const quoted = await cart.quote(contact());
    operation.assertCurrent();
    const chosen = local.get().payment_option_id;
    if (chosen !== null && !quoted.payment_option_ids.includes(chosen)) patch({ payment_option_id: null });
    if (local.get().payment_option_id === null && quoted.suggested_payment_option_id !== null) {
      patch({ payment_option_id: quoted.suggested_payment_option_id });
    }
    return quoted;
  }

  function orderToken(orderId: string) {
    return { order_token: client.commerce.order.retainedToken({ space_id: spaceId, order_id: orderId }) };
  }

  async function readPayment(operation: CartScope, placed: ArkyPlacedCheckout): Promise<Payment | null> {
    operation.assertCurrent();
    if (placed.payment_id === null) return null;
    const payment = await client.commerce.order.getPayment(
      { space_id: spaceId, order_id: placed.order_id, payment_id: placed.payment_id },
      orderToken(placed.order_id),
    );
    operation.assertCurrent();
    if (payment.id !== placed.payment_id || payment.order_id !== placed.order_id) {
      throw new CheckoutFlowError("interrupted", "The payment read answered another payment");
    }
    return payment;
  }

  async function accepted(operation: CartScope, result: StorefrontCheckoutAcceptance, orderId: string): Promise<ArkyCheckoutState> {
    operation.assertCurrent();
    if (result.type !== "placed") {
      patch({ pending: null, placed: null, payment: null });
      throw new CheckoutFlowError("refused", "The buyer already holds this sign-up; no order was placed");
    }
    if (result.order_id !== orderId) throw new CheckoutFlowError("interrupted", "The checkout answered another order");
    const placed: ArkyPlacedCheckout = {
      order_id: result.order_id,
      number: result.number,
      payment_id: result.payment_id,
      payment_action: result.payment_action,
      payment_method_id: result.payment_method_id,
      payment_method_setup: result.payment_method_setup,
    };
    patch({ pending: null, placed, payment: null, confirmation: null, confirmation_proof: null });
    if (placed.payment_id !== null && placed.payment_action.type === "none") {
      const payment = await readPayment(operation, placed);
      operation.assertCurrent();
      patch({ payment });
    }
    return state.get();
  }

  async function pendingRequest(operation: CartScope) {
    operation.assertCurrent();
    const pending = await cart.pendingCheckout();
    operation.assertCurrent();
    patch({ pending });
    return pending;
  }

  async function recoverKept(operation: CartScope): Promise<StorefrontCheckoutAcceptance | null> {
    operation.assertCurrent();
    try {
      const result = await cart.recoverCheckout();
      operation.assertCurrent();
      return result;
    } catch (error) {
      if (operation.isCurrent()) await pendingRequest(operation);
      throw error;
    }
  }

  function savedCard(current: StorefrontCartQuote, params: ArkyCheckoutPlaceParams): CheckoutSavePaymentMethod {
    const required = quoteSavesCard(current);
    if (required && params.save_payment_method === false) {
      throw new CheckoutFlowError("not_ready", "This order saves the buyer's card, as the quote's saves_card says; it can't be placed without it");
    }
    if (!required && params.save_payment_method !== true) return { type: "dont_save" };
    const terms = params.payment_method_terms?.trim();
    if (!terms) {
      throw new CheckoutFlowError("not_ready", "Saving the card needs payment_method_terms: the card wording the buyer accepted");
    }
    return { type: "save", terms: params.payment_method_terms as string };
  }

  function paymentChoice(current: StorefrontCartQuote, params: ArkyCheckoutPlaceParams): CheckoutPaymentChoice {
    const useOnAccount = params.on_account ?? local.get().payment_mode === "on_account";
    if (useOnAccount) {
      const paymentOptionId = local.get().payment_option_id;
      if (paymentOptionId === null || !current.payment_option_ids.includes(paymentOptionId)) {
        throw new CheckoutFlowError("not_ready", "Choose one of the quote's payment options first");
      }
      return { type: "on_account", payment_option_id: paymentOptionId };
    }
    const save = savedCard(current, params);
    if (current.totals.total === 0 && save.type === "dont_save") return { type: "free" };
    const paymentOptionId = local.get().payment_option_id;
    if (paymentOptionId === null || !current.payment_option_ids.includes(paymentOptionId)) {
      throw new CheckoutFlowError("not_ready", "Choose one of the quote's payment options first");
    }
    return { type: "payment_option", payment_option_id: paymentOptionId, return_url: null, save_payment_method: save };
  }

  function proofForConfirmation(confirmation: CartConfirmation, challengeId?: string | null): CartConfirmationProof | null {
    if (!confirmation.confirmed) return null;
    return {
      confirmation_id: confirmation.id,
      ...(challengeId !== undefined ? { challenge_id: challengeId } : {}),
      code: null,
      continuation: confirmation.continuation,
    };
  }

  function withReturnUrl(payment: CheckoutPaymentChoice, orderId: string, params: ArkyCheckoutPlaceParams): CheckoutPaymentChoice {
    if (payment.type !== "payment_option") return payment;
    const returnUrl = typeof params.return_url === "function" ? params.return_url(orderId) : (params.return_url ?? null);
    return { ...payment, return_url: returnUrl };
  }

  const flow = {
    state,
    cart,

    open(): Promise<ArkyCheckoutState> {
      return step(async (operation) => {
        if (finished(local.get())) patch({ placed: null, payment: null });
        await context.loadSetup();
        if (await pendingRequest(operation)) return state.get();
        const current = await cart.load();
        operation.assertCurrent();
        if (current) await quote(operation);
        return state.get();
      });
    },

    reset(): ArkyCheckoutState {
      const current = local.get();
      if (current.busy) throw new CheckoutFlowError("busy", "A checkout step is still running");
      local.set({
        ...initialLocal,
        contact_email: current.contact_email,
        contact_phone: current.contact_phone,
        contact_name: current.contact_name,
      });
      return state.get();
    },

    setContact(params: ArkySetContactParams): void {
      const email = params.contact_email === null ? null : params.contact_email.email.trim();
      const language = params.contact_email === null ? null : params.contact_email.language.trim();
      const phone = params.contact_phone === undefined || params.contact_phone === null ? null : params.contact_phone.trim();
      if (email === "") throw new CheckoutFlowError("not_ready", "The contact email is empty");
      if (language === "") throw new CheckoutFlowError("not_ready", "The contact language is empty");
      if (!isCheckoutContactPhone(phone)) throw new CheckoutFlowError("not_ready", "The contact phone is not a full international number");
      if (email === null && phone === null) throw new CheckoutFlowError("not_ready", "Add a contact email or phone");
      if (!isCheckoutContactName(params.contact_name)) throw new CheckoutFlowError("not_ready", "A contact name is none or needs both first and last name");
      patch({
        contact_email: email === null || language === null ? null : { email, language },
        contact_phone: phone,
        contact_name: params.contact_name === undefined ? { type: "none" } : { ...params.contact_name },
        confirmation: null,
        confirmation_proof: null,
        error: null,
      });
    },

    setLineRecords(params: ArkySetLineRecordsParams): Promise<ArkyCheckoutState> {
      return step(async (operation) => {
        await cart.setLineRecords(params);
        await quote(operation);
        return state.get();
      });
    },

    shipTo(params: ArkyCheckoutShipToParams): Promise<ArkyCheckoutState> {
      return step(async (operation) => {
        await cart.shipTo({ destination: params.destination, ...contact() });
        operation.assertCurrent();
        await quote(operation);
        return state.get();
      });
    },

    setPlaceOfSale(params: ArkySetPlaceOfSaleParams): Promise<ArkyCheckoutState> {
      return step(async (operation) => {
        await cart.setPlaceOfSale(params);
        await quote(operation);
        return state.get();
      });
    },

    setBillingAddress(params: ArkySetBillingAddressParams): Promise<ArkyCheckoutState> {
      return step(async (operation) => {
        await cart.setBillingAddress(params);
        await quote(operation);
        return state.get();
      });
    },

    selectShipping(params: ArkySelectShippingParams): Promise<ArkyCheckoutState> {
      return step(async (operation) => {
        const current = cart.cart.get();
        const reviewed = cart.quote_result.get();
        const delivery = reviewed?.deliveries.find((item) => item.delivery_id === params.delivery_id);
        if (
          !current ||
          !reviewed ||
          reviewed.cart_id !== current.id ||
          !delivery?.offers.some((offer) => offer.shipping_method_id === params.shipping_method_id) ||
          !current.deliveries.some((item) => item.id === params.delivery_id)
        ) {
          throw new CheckoutFlowError("not_ready", "Choose one of the quoted offers for that delivery");
        }
        await cart.setDeliveries({
          deliveries: current.deliveries.map((item) =>
            item.id === params.delivery_id
              ? cartDeliveryInput({ ...item, shipping: { type: "selected", shipping_method_id: params.shipping_method_id } })
              : cartDeliveryInput(item),
          ),
        });
        await quote(operation);
        return state.get();
      });
    },

    selectPaymentOption(params: ArkySelectPaymentOptionParams): void {
      const reviewed = cart.quote_result.get();
      if (!reviewed || !reviewed.payment_option_ids.includes(params.payment_option_id)) {
        throw new CheckoutFlowError("not_ready", "Choose one of the quote's payment options");
      }
      patch({
        payment_option_id: params.payment_option_id,
        payment_mode: params.mode ?? "payment_option",
        error: null,
      });
    },

    precheck(options?: RequestOptions): Promise<CartConfirmation> {
      return step(async (operation) => {
        const current = local.get();
        const confirmation = await cart.precheck(
          { phone: current.contact_phone, email: current.contact_email?.email ?? null },
          options,
        );
        operation.assertCurrent();
        patch({ confirmation, confirmation_proof: proofForConfirmation(confirmation) });
        return confirmation;
      });
    },

    reviewConfirmation(options?: RequestOptions): Promise<CartReview> {
      return step(async (operation) => {
        const current = local.get();
        const reviewed = await cart.review(
          { phone: current.contact_phone, email: current.contact_email?.email ?? null },
          options,
        );
        operation.assertCurrent();
        if (reviewed.type === "direct") {
          patch({ confirmation: null, confirmation_proof: null });
        } else {
          const { type: _type, ...confirmation } = reviewed;
          patch({ confirmation, confirmation_proof: proofForConfirmation(confirmation) });
        }
        return reviewed;
      });
    },

    continueConfirmation(confirmation: CartConfirmation): ArkyCheckoutState {
      patch({
        confirmation,
        confirmation_proof: proofForConfirmation(confirmation),
        error: null,
      });
      return state.get();
    },

    issueCode(params: ArkyCheckoutIssueCodeParams, options?: RequestOptions): Promise<CartConfirmation> {
      return step(async (operation) => {
        const existing = local.get().confirmation;
        const confirmationId = params.confirmation_id ?? existing?.id;
        if (!confirmationId) {
          throw new CheckoutFlowError("not_ready", "Review the cart confirmation before requesting a code");
        }
        const continuation = params.continuation !== undefined ? params.continuation : existing?.continuation ?? undefined;
        const updated = await cart.issueCode(
          {
            confirmation_id: confirmationId,
            method: params.method,
            ...(continuation !== undefined ? { continuation } : {}),
          },
          options,
        );
        operation.assertCurrent();
        patch({ confirmation: updated, confirmation_proof: proofForConfirmation(updated) });
        return updated;
      });
    },

    proveCode(params: ArkyCheckoutProveCodeParams, options?: RequestOptions): Promise<CartConfirmation> {
      return step(async (operation) => {
        const existing = local.get().confirmation;
        const confirmationId = params.confirmation_id ?? existing?.id;
        if (!confirmationId) {
          throw new CheckoutFlowError("not_ready", "Review the cart confirmation before proving a code");
        }
        const continuation = params.continuation !== undefined ? params.continuation : existing?.continuation ?? null;
        const updated = await cart.proveCode(
          {
            confirmation_id: confirmationId,
            ...(params.challenge_id !== undefined ? { challenge_id: params.challenge_id } : {}),
            code: params.code,
            continuation,
          },
          options,
        );
        operation.assertCurrent();
        patch({
          confirmation: updated,
          confirmation_proof: proofForConfirmation(updated, params.challenge_id),
        });
        return updated;
      });
    },

    setPromotionCodes(params: ArkySetPromotionCodesParams): Promise<ArkyCheckoutState> {
      return step(async (operation) => {
        await cart.setPromotionCodes(params);
        await quote(operation);
        return state.get();
      });
    },

    refresh(): Promise<ArkyCheckoutState> {
      return step(async (operation) => {
        await quote(operation);
        return state.get();
      });
    },

    place(params: ArkyCheckoutPlaceParams = {}): Promise<ArkyCheckoutState> {
      return step(async (operation) => {
        if (await pendingRequest(operation)) {
          throw new CheckoutFlowError("pending", "A checkout is still unfinished; recover it first");
        }
        const current = cart.cart.get();
        const reviewed = cart.quote_result.get();
        if (!current || !reviewed || reviewed.cart_id !== current.id || !reviewed.ready) {
          throw new CheckoutFlowError("not_ready", "The quote isn't ready to order");
        }
        const contactEmail = local.get().contact_email;
        const contactPhone = local.get().contact_phone;
        if (contactEmail === null && contactPhone === null) throw new CheckoutFlowError("not_ready", "Add a contact email or phone first");
        const chosen = paymentChoice(reviewed, params);
        const currentLocal = local.get();
        const confirmation =
          params.confirmation !== undefined
            ? params.confirmation
            : currentLocal.confirmation_proof ??
              (currentLocal.confirmation ? proofForConfirmation(currentLocal.confirmation) : null) ??
              undefined;
        const orderId = context.appId("order");
        await cart.retainCheckout({
          order_id: orderId,
          order_token: context.appOrderToken(),
          contact_email: contactEmail,
          ...(contactPhone !== null ? { contact_phone: contactPhone } : {}),
          ...contactNames(),
          purchase_order: params.purchase_order ?? { type: "none" },
          payment: withReturnUrl(chosen, orderId, params),
          ...(confirmation !== undefined ? { confirmation } : {}),
        });
        const result = await recoverKept(operation);
        if (!result) throw new CheckoutFlowError("interrupted", "The kept checkout was settled elsewhere; read the order");
        return accepted(operation, result, orderId);
      });
    },

    recover(): Promise<ArkyCheckoutState> {
      return step(async (operation) => {
        const pending = await pendingRequest(operation);
        if (!pending) return state.get();
        const result = await recoverKept(operation);
        if (!result) {
          await pendingRequest(operation);
          return state.get();
        }
        return accepted(operation, result, pending.order_id);
      });
    },

    resumePayment(): Promise<ArkyCheckoutState> {
      return step(async (operation) => {
        const placed = local.get().placed;
        if (!placed) throw new CheckoutFlowError("not_ready", "No placed order waits for its payment");
        const action = await client.commerce.order.resumePayment(
          { space_id: spaceId, order_id: placed.order_id },
          orderToken(placed.order_id),
        );
        operation.assertCurrent();
        patch({ placed: { ...placed, payment_action: action } });
        if (action.type === "none") {
          const payment = await readPayment(operation, placed);
          operation.assertCurrent();
          patch({ payment });
        }
        return state.get();
      });
    },

    refreshPayment(): Promise<ArkyCheckoutState> {
      return step(async (operation) => {
        const placed = local.get().placed;
        if (!placed) throw new CheckoutFlowError("not_ready", "No placed order waits for its payment");
        const payment = await readPayment(operation, placed);
        operation.assertCurrent();
        patch({ payment });
        return state.get();
      });
    },

    openOrder(params: ArkyOpenOrderParams): Promise<{ state: ArkyCheckoutState; url: string }> {
      return step(async (operation) => {
        const opened = await client.commerce.order.fromLink({ space_id: spaceId, id: params.order_id, url: params.url });
        operation.assertCurrent();
        const payments = await client.commerce.order.findPayments(
          { space_id: spaceId, order_id: opened.order.id },
          { order_token: opened.order_token },
        );
        operation.assertCurrent();
        if (payments.some((payment) => payment.order_id !== opened.order.id)) {
          throw new CheckoutFlowError("interrupted", "The payment list answered another order");
        }
        const payment = latestPayment(payments);
        patch({
          pending: null,
          placed: {
            order_id: opened.order.id,
            number: opened.order.number,
            payment_id: payment?.id ?? null,
            payment_action: { type: "none" },
            payment_method_id: null,
            payment_method_setup: null,
          },
          payment,
        });
        return { state: state.get(), url: opened.url };
      });
    },
  };
  return { flow, invalidate };
}

export type CheckoutFlow = ReturnType<typeof createCheckoutFlow>["flow"];
