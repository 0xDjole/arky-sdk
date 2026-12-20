import { atom, computed, map, type ReadableAtom } from "nanostores";
import type { RequestOptions } from "../types/api";
import type {
  ClientCart,
  CartBookingLineAddOn,
  CartBookingLineAddOnInput,
  CartBuyer,
  CartDeliveryDestination,
  CartDeliveryGroup,
  CartLineItemInput,
  CartProductLineItem,
  ClientCartQuote,
  ClientCheckoutAcceptance,
  SubscriptionDeliveryOffers,
  ClientQuoteLine,
  QuotePromotionCode,
  ClientCheckoutCartInput,
  ClientCartLineItem,
  ClientSubscriptionStart,
} from "../types/cart";
import type { SubscriptionStart } from "../types/subscription";
import { cartBookingItems, cartProductItems, cartSubscriptionItems } from "../types/cart";
import { CartError } from "../types/cartSelection";
import { ArkyApiError, ArkyNetworkError, errorInfo } from "../types/apiError";
import type { CompanyPartyQuery } from "../types/common";
import type { ClientCheckoutCartRequest } from "../services/visitorStoreSupport";
import type { ArkyClient } from "../index";
import { cartBuyerKey } from "../services/cartSelection";
import { copyBookingLineResource, copyBookingLineSession } from "../utils/cartInputs";
import { DurableRequestError, isDefiniteRefusal } from "../utils/durableRequest";
import { fingerprint } from "../utils/fingerprint";
import type { CartConfirmation, CartReview } from "../types/checkoutPolicy";
import type {
  ArkyAddBookingParams,
  ArkyAddSubscriptionParams,
  ArkyAddProductParams,
  ArkyCartCheckoutParams,
  ArkyCartCreateParams,
  ArkyCartIssueChallengeParams,
  ArkyCartPrecheckParams,
  ArkyCartProveCodeParams,
  ArkyCartQuoteParams,
  ArkyCartReviewParams,
  ArkyCartScope,
  ArkyCartStatus,
  ArkyQuoteFutureDeliveriesParams,
  ArkyRemoveItemParams,
  ArkySelectShippingMethodParams,
  ArkySetBillingAddressParams,
  ArkySetBuyerParams,
  ArkySetDeliveryGroupsParams,
  ArkySetFutureDeliveriesParams,
  ArkySetPlaceOfSaleParams,
  ArkySetProductQuantityParams,
  ArkySetPromotionCodesParams,
  ArkyShipToParams,
} from "./types";

export interface CartScope {
  identityId: string;
  marketId?: string;
  isCurrent(): boolean;
  assertCurrent(): void;
}

export interface CartStoreContext {
  client: ArkyClient;
  tenantId: string;
  salesChannelId: string;
  marketId(): string | undefined;
  locale: ReadableAtom<string>;
  requireLocale(): string;
  beginCartOperation(): Promise<CartScope>;
  assertMarket(): void;
  appId(label: string): string;
  appOrderToken(): string;
}

const idleStatus: ArkyCartStatus = {
  loading: false,
  syncing: false,
  fetching_quote: false,
  processing_checkout: false,
  error: null,
  quote_error: null,
};

function storeContextOnly(options?: RequestOptions): RequestOptions | undefined {
  if (options?.locale !== undefined || options?.market !== undefined) {
    throw new TypeError("A store cart quotes in the store's locale and market; change them with setContext");
  }
  return options;
}

function quoteBody(
  tenantId: string,
  id: string,
  language: string,
  params: ArkyCartQuoteParams,
): { space_id: string; id: string; language: string; contact_email?: string; contact_phone?: string } {
  if (Object.keys(params).some((key) => key !== "contact_email" && key !== "contact_phone")) {
    throw new TypeError("A store cart quote takes { contact_email, contact_phone }; request options come second");
  }
  return {
    space_id: tenantId,
    id,
    language,
    ...(params.contact_email !== undefined ? { contact_email: params.contact_email } : {}),
    ...(params.contact_phone !== undefined ? { contact_phone: params.contact_phone } : {}),
  };
}

function subscriptionStartInput(start: ClientSubscriptionStart): SubscriptionStart {
  if (start.type === "amend") throw new CartError("not_ready", "The cart holds the team's amend line, which only the team changes");
  return start;
}

function addOnInputs(addOns: readonly CartBookingLineAddOn[]): CartBookingLineAddOnInput[] {
  return addOns.filter((addOn) => addOn.selected).map((addOn) => ({
    booking_service_id: addOn.booking_service_id,
    from: addOn.from,
    booking_offering_id: addOn.booking_offering_id,
    resource: addOn.resource.type === "resource" ? { type: "resource", booking_resource_id: addOn.resource.booking_resource_id } : { type: "any" },
    record_id: addOn.record_id,
    add_ons: addOnInputs(addOn.add_ons),
  }));
}

function buyerFitsScope(buyer: CartBuyer, scope: CartBuyer | undefined): boolean {
  if (!scope || scope.type === "identity") return buyer.type === "identity";
  if (scope.type === "company_location_selection") {
    return buyer.type === "company_location" || cartBuyerKey(buyer) === cartBuyerKey(scope);
  }
  return cartBuyerKey(buyer) === cartBuyerKey(scope);
}

function cartLineInput(line: ClientCartLineItem): CartLineItemInput {
  switch (line.type) {
    case "product":
      return {
        type: "product",
        id: line.id,
        variant_id: line.variant_id,
        quantity: line.quantity,
        record_id: line.record_id,
        price: line.price,
      };
    case "booking":
      return {
        type: "booking",
        id: line.id,
        booking_offering_id: line.booking_offering_id,
        tenant_location_id: line.tenant_location_id,
        resource: copyBookingLineResource(line.resource),
        requested_interval: { from: line.requested_interval.from, to: line.requested_interval.to },
        add_ons: addOnInputs(line.add_ons),
        capacity_units: line.capacity_units,
        record_id: line.record_id,
        price: line.price,
        session: copyBookingLineSession(line.session),
      };
    case "subscription":
      return {
        type: "subscription",
        id: line.id,
        offering_id: line.offering_id,
        plan_id: line.plan_id,
        access_id: line.access_id,
        target: line.target,
        quantity: line.quantity,
        ...(line.minimum_amount != null ? { minimum_amount: line.minimum_amount } : {}),
        choices: line.choices.map(({ grant_item_id, variant_id }) => ({ grant_item_id, variant_id })),
        start: subscriptionStartInput(line.start),
        deliveries: line.deliveries,
        price: line.price,
      };
  }
}

function cartMayHaveChanged(error: unknown): boolean {
  if (error instanceof ArkyApiError) return error.statusCode === 409 || !isDefiniteRefusal(error);
  if (error instanceof ArkyNetworkError) return error.code !== "unreadable_answer" || !isDefiniteRefusal(error);
  return false;
}

export function buyerParty(buyer: CartBuyer | undefined): CompanyPartyQuery {
  if (!buyer) return {};
  switch (buyer.type) {
    case "identity":
      return {};
    case "company":
    case "company_location_selection":
      return { company_id: buyer.company_id };
    case "company_location":
      return { company_location_id: buyer.company_location_id };
  }
}

export function deliveryGroupsFor(
  cart: ClientCart,
  profileByLine: ReadonlyMap<string, string>,
  destination: CartDeliveryDestination,
  appId: () => string,
): CartDeliveryGroup[] {
  const holdsProducts = (group: CartDeliveryGroup) => group.items.some((item) => item.line_item.type === "product");
  if (cart.delivery_groups.some((group) => holdsProducts(group) && group.items.some((item) => item.line_item.type !== "product"))) {
    throw new CartError("not_ready", "A delivery mixes product lines with subscription deliveries; set it with setDeliveryGroups");
  }
  const lines = new Map<string, CartProductLineItem[]>();
  for (const line of cart.line_items) {
    if (line.type !== "product") continue;
    const profile = profileByLine.get(line.id);
    if (!profile) continue;
    lines.set(profile, [...(lines.get(profile) ?? []), line]);
  }
  const used = new Set<string>();
  const groups: CartDeliveryGroup[] = [];
  for (const profileLines of lines.values()) {
    const ids = new Set(profileLines.map((line) => line.id));
    const previous = cart.delivery_groups.find(
      (group) =>
        !used.has(group.id) &&
        group.items.some((item) => item.line_item.type === "product" && ids.has(item.line_item.line_item_id)),
    );
    if (previous) used.add(previous.id);
    const sameDestination = previous !== undefined && fingerprint(previous.destination) === fingerprint(destination);
    groups.push({
      id: previous?.id ?? appId(),
      items: profileLines.map((line) => ({ line_item: { type: "product", line_item_id: line.id }, quantity: line.quantity })),
      destination,
      shipping: sameDestination ? previous.shipping : { type: "unselected" },
      timing: previous?.timing ?? { type: "asap" },
    });
  }
  return [...groups, ...cart.delivery_groups.filter((group) => !holdsProducts(group))];
}

export function createCartStore(context: CartStoreContext, scope: ArkyCartScope) {
  const { client, tenantId, salesChannelId } = context;
  const cart = atom<ClientCart | null>(null);
  const quote = atom<ClientCartQuote | null>(null);
  const cart_status = map<ArkyCartStatus>({ ...idleStatus });
  const product_items = computed(cart, (value) => cartProductItems(value));
  const booking_items = computed(cart, (value) => cartBookingItems(value));
  const subscription_items = computed(cart, (value) => cartSubscriptionItems(value));
  const product_item_count = computed(product_items, (items) => items.reduce((total, item) => total + item.quantity, 0));
  const item_count = computed(
    [product_item_count, booking_items, subscription_items],
    (products, bookings, subscriptions) => products + bookings.length + subscriptions.reduce((total, item) => total + item.quantity, 0),
  );
  const promotion_codes = computed(quote, (value): QuotePromotionCode[] => value?.promotion_codes ?? []);

  let cartRevision = 0;
  let writing = false;
  let pendingCartId: string | null = null;

  function reset(): void {
    cartRevision += 1;
    cart.set(null);
    quote.set(null);
    cart_status.set({ ...idleStatus });
  }

  function invalidate(): void {
    pendingCartId = null;
    reset();
  }

  function applyCart(operation: CartScope, value: ClientCart, revision: number): ClientCart {
    operation.assertCurrent();
    if (value.identity_id !== operation.identityId) throw new CartError("other_cart", "The cart belongs to another user");
    if (revision === cartRevision) {
      cart.set(value);
      quote.set(null);
    }
    return value;
  }

  function requireCart(): ClientCart {
    const value = cart.get();
    if (!value) throw new CartError("no_cart", "Load or create the cart first");
    return value;
  }

  function refuseWhileWriting(): void {
    if (writing) throw new CartError("busy", "A change to this cart is still being sent");
  }

  function forgetRefusedRevision(error: unknown, revision: number): void {
    if (error instanceof DurableRequestError && revision === cartRevision) cartRevision = revision - 1;
  }

  async function runCartWrite(operation: (current: ClientCart) => Promise<ClientCart>): Promise<ClientCart> {
    const started = await context.beginCartOperation();
    refuseWhileWriting();
    const current = requireCart();
    writing = true;
    const revision = ++cartRevision;
    cart_status.setKey("syncing", true);
    cart_status.setKey("error", null);
    try {
      const value = await operation(current);
      return applyCart(started, value, revision);
    } catch (error) {
      forgetRefusedRevision(error, revision);
      if (started.isCurrent()) {
        cart_status.setKey("error", errorInfo(error));
        if (revision === cartRevision && cartMayHaveChanged(error)) {
          cart.set(null);
          quote.set(null);
        }
      }
      throw error;
    } finally {
      writing = false;
      if (started.isCurrent()) cart_status.setKey("syncing", false);
    }
  }

  function currentScope(marketId: string | undefined) {
    return {
      space_id: tenantId,
      sales_channel_id: salesChannelId,
      ...(marketId !== undefined ? { market_id: marketId } : {}),
      ...scope,
    };
  }

  async function load(): Promise<ClientCart | null> {
    context.assertMarket();
    if (!client.hasSession) return null;
    const started = await context.beginCartOperation();
    const revision = ++cartRevision;
    cart_status.setKey("loading", true);
    cart_status.setKey("error", null);
    try {
      const value = await client.commerce.cart.getCurrent(currentScope(started.marketId));
      started.assertCurrent();
      if (revision !== cartRevision) return cart.get();
      if (!value) {
        cart.set(null);
        quote.set(null);
        return null;
      }
      return applyCart(started, value, revision);
    } catch (error) {
      if (started.isCurrent()) cart_status.setKey("error", errorInfo(error));
      throw error;
    } finally {
      if (started.isCurrent()) cart_status.setKey("loading", false);
    }
  }

  async function create(params: ArkyCartCreateParams = {}): Promise<ClientCart> {
    const started = await context.beginCartOperation();
    refuseWhileWriting();
    const id = params.id ?? (pendingCartId ??= context.appId("cart"));
    writing = true;
    const revision = ++cartRevision;
    try {
      const language = context.locale.get() || undefined;
      if (started.marketId === undefined) throw new CartError("not_ready", "A cart names its market; set the store's market first");
      const created = await client.commerce.cart.create({
        space_id: tenantId,
        sales_channel_id: salesChannelId,
        market_id: started.marketId,
        ...(language !== undefined ? { language } : {}),
        id,
        buyer: scope.buyer ?? { type: "identity" },
        ...(params.place_of_sale !== undefined ? { place_of_sale: params.place_of_sale } : {}),
      });
      if (pendingCartId === id) pendingCartId = null;
      return applyCart(started, created.cart, revision);
    } catch (error) {
      forgetRefusedRevision(error, revision);
      if (pendingCartId === id && isDefiniteRefusal(error)) pendingCartId = null;
      throw error;
    } finally {
      writing = false;
    }
  }

  async function ensure(): Promise<ClientCart> {
    const current = cart.get();
    if (current) return current;
    const loaded = await load();
    return loaded ?? create();
  }

  function version(current: ClientCart) {
    const marketId = context.marketId();
    return {
      space_id: tenantId,
      id: current.id,
      expected_updated_at: current.updated_at,
      ...(marketId !== undefined ? { market_id: marketId } : {}),
    };
  }

  function addProduct(params: ArkyAddProductParams): Promise<ClientCart> {
    return runCartWrite((current) =>
      client.commerce.cart.addProduct({ ...version(current), product: { ...params, id: params.id ?? context.appId("cart line") } }),
    );
  }

  function addBooking(params: ArkyAddBookingParams): Promise<ClientCart> {
    return runCartWrite((current) =>
      client.commerce.cart.addBooking({ ...version(current), booking: { ...params, id: params.id ?? context.appId("cart line") } }),
    );
  }

  function addSubscription(params: ArkyAddSubscriptionParams): Promise<ClientCart> {
    return runCartWrite((current) =>
      client.commerce.cart.addSubscription({
        ...version(current),
        subscription: { ...params, id: params.id ?? context.appId("cart line") },
      }),
    );
  }

  function removeItem(params: ArkyRemoveItemParams): Promise<ClientCart> {
    return runCartWrite((current) =>
      client.commerce.cart.removeItem({ ...version(current), line_item_id: params.line_item_id }),
    );
  }

  function setProductQuantity(params: ArkySetProductQuantityParams): Promise<ClientCart> {
    const { line_item_id: lineItemId, quantity } = params;
    return runCartWrite((current) => {
      if (!Number.isInteger(quantity) || quantity < 1) throw new TypeError("A cart quantity is a whole number of at least 1");
      if (!current.line_items.some((line) => line.type === "product" && line.id === lineItemId)) {
        throw new CartError("not_ready", "The cart has no such product line");
      }
      const lineItems = current.line_items.map((line) => {
        const input = cartLineInput(line);
        return input.type === "product" && input.id === lineItemId ? { ...input, quantity } : input;
      });
      const holders = current.delivery_groups.flatMap((group) =>
        group.items.filter((item) => item.line_item.type === "product" && item.line_item.line_item_id === lineItemId),
      );
      const deliveryGroups =
        holders.length === 1
          ? current.delivery_groups.map((group) => ({
              ...group,
              items: group.items.map((item) =>
                item.line_item.type === "product" && item.line_item.line_item_id === lineItemId ? { ...item, quantity } : item,
              ),
            }))
          : undefined;
      return client.commerce.cart.update({
        ...version(current),
        line_items: lineItems,
        ...(deliveryGroups ? { delivery_groups: deliveryGroups } : {}),
      });
    });
  }

  function setDeliveryGroups(params: ArkySetDeliveryGroupsParams): Promise<ClientCart> {
    return runCartWrite((current) =>
      client.commerce.cart.update({ ...version(current), delivery_groups: params.delivery_groups }),
    );
  }

  function shippingProfiles(lines: ClientQuoteLine[]): Map<string, string> {
    const profileByLine = new Map<string, string>();
    for (const line of lines) {
      if (line.type !== "product" || line.snapshot.fulfillment.type !== "physical") continue;
      if (line.shipping_profile_id === null) throw new CartError("not_ready", "A shipped variant no longer ships; reload the cart");
      profileByLine.set(line.line_item_id, line.shipping_profile_id);
    }
    return profileByLine;
  }

  async function shipTo(params: ArkyShipToParams, options?: RequestOptions): Promise<ClientCart> {
    const { destination, ...quoteParams } = params;
    const started = await context.beginCartOperation();
    const current = requireCart();
    const language = context.requireLocale();
    const quoted = await client.commerce.cart.quote(
      quoteBody(tenantId, current.id, language, quoteParams),
      storeContextOnly(options),
    );
    started.assertCurrent();
    if (quoted.cart_id !== current.id) throw new CartError("answer_mismatch", "The quote answered another cart");
    const profileByLine = shippingProfiles(quoted.lines);
    const groups = deliveryGroupsFor(current, profileByLine, destination, () => context.appId("delivery group"));
    return runCartWrite((latest) => {
      if (latest.id !== current.id || latest.updated_at !== current.updated_at) {
        throw new CartError("context_changed", "The cart changed while its deliveries were prepared; ship it again");
      }
      return client.commerce.cart.update({ ...version(latest), delivery_groups: groups });
    });
  }

  function setBillingAddress(params: ArkySetBillingAddressParams): Promise<ClientCart> {
    return runCartWrite((current) =>
      client.commerce.cart.update({ ...version(current), billing_address: params.billing_address }),
    );
  }

  async function setBuyer(params: ArkySetBuyerParams): Promise<ClientCart> {
    if (!buyerFitsScope(params.buyer, scope.buyer)) {
      throw new CartError("not_ready", "This cart store keeps its own buyer's cart; take another buyer's cart from commerce.cart({ buyer })");
    }
    return runCartWrite((current) => client.commerce.cart.update({ ...version(current), buyer: params.buyer }));
  }

  function setPlaceOfSale(params: ArkySetPlaceOfSaleParams): Promise<ClientCart> {
    return runCartWrite((current) => client.commerce.cart.update({ ...version(current), place_of_sale: params.place_of_sale }));
  }

  function setPromotionCodes(params: ArkySetPromotionCodesParams): Promise<ClientCart> {
    return runCartWrite((current) =>
      client.commerce.cart.update({ ...version(current), promotion_codes: params.promotion_codes }),
    );
  }

  function selectShippingMethod(params: ArkySelectShippingMethodParams): Promise<ClientCart> {
    return runCartWrite((current) =>
      client.commerce.cart.selectShippingMethod({ ...version(current), shipping_method_id: params.shipping_method_id }),
    );
  }

  function setFutureDeliveries(params: ArkySetFutureDeliveriesParams): Promise<ClientCart> {
    return runCartWrite((current) =>
      client.commerce.cart.setFutureDeliveries({ ...version(current), subscriptions: params.subscriptions }),
    );
  }

  async function quoteFutureDeliveries(
    params: ArkyQuoteFutureDeliveriesParams,
    options?: RequestOptions,
  ): Promise<SubscriptionDeliveryOffers[]> {
    const started = await context.beginCartOperation();
    const current = requireCart();
    const language = context.requireLocale();
    const result = await client.commerce.cart.quoteFutureDeliveries(
      { space_id: tenantId, id: current.id, language, subscriptions: params.subscriptions },
      storeContextOnly(options),
    );
    started.assertCurrent();
    return result;
  }

  function clear(): Promise<ClientCart> {
    return runCartWrite((current) => client.commerce.cart.clear(version(current)));
  }

  async function fetchQuote(params: ArkyCartQuoteParams = {}, options?: RequestOptions): Promise<ClientCartQuote> {
    const started = await context.beginCartOperation();
    const current = requireCart();
    const language = context.requireLocale();
    const revision = cartRevision;
    cart_status.setKey("fetching_quote", true);
    cart_status.setKey("quote_error", null);
    try {
      const value = await client.commerce.cart.quote(
        quoteBody(tenantId, current.id, language, params),
        storeContextOnly(options),
      );
      started.assertCurrent();
      if (revision !== cartRevision || value.cart_id !== current.id || language !== context.locale.get()) {
        throw new CartError("context_changed", "The cart or the language changed while quoting; quote the current cart");
      }
      quote.set(value);
      return value;
    } catch (error) {
      started.assertCurrent();
      quote.set(null);
      cart_status.setKey("quote_error", errorInfo(error));
      throw error;
    } finally {
      if (started.isCurrent()) cart_status.setKey("fetching_quote", false);
    }
  }

  function checkoutRequest(params: ArkyCartCheckoutParams, marketId: string | undefined): ClientCheckoutCartRequest {
    const current = requireCart();
    const reviewed = quote.get();
    if (!reviewed || reviewed.cart_id !== current.id) throw new CartError("not_ready", "Quote the cart before checkout");
    if (!reviewed.ready) throw new CartError("not_ready", "The quote isn't ready: pick shipping and check bookings first");
    if ((params.order_id === undefined) !== (params.order_token === undefined)) {
      throw new TypeError("A checkout names both its order_id and order_token, or neither so the app's factories pick them");
    }
    const language = context.locale.get() || undefined;
    return {
      space_id: tenantId,
      ...(params.order_id !== undefined && params.order_token !== undefined
        ? { order_id: params.order_id, order_token: params.order_token }
        : {}),
      cart_id: current.id,
      expected_updated_at: current.updated_at,
      presentation_digest: reviewed.presentation_digest,
      ...(language !== undefined ? { language } : {}),
      ...(marketId !== undefined ? { market_id: marketId } : {}),
      contact_email: params.contact_email,
      ...(params.contact_phone !== undefined ? { contact_phone: params.contact_phone } : {}),
      ...(params.contact_name !== undefined ? { contact_name: params.contact_name } : {}),
      payment: params.payment,
      ...(params.confirmation !== undefined ? { confirmation: params.confirmation } : {}),
      scope,
    };
  }

  async function precheck(params: ArkyCartPrecheckParams, options?: RequestOptions): Promise<CartConfirmation> {
    const started = await context.beginCartOperation();
    const current = requireCart();
    const result = await client.commerce.cart.precheck(
      {
        space_id: tenantId,
        id: current.id,
        ...(started.marketId !== undefined ? { market_id: started.marketId } : {}),
        phone: params.phone,
        email: params.email,
      },
      storeContextOnly(options),
    );
    started.assertCurrent();
    return result;
  }

  async function review(params: ArkyCartReviewParams, options?: RequestOptions): Promise<CartReview> {
    const started = await context.beginCartOperation();
    const current = requireCart();
    const reviewed = quote.get();
    if (!reviewed || reviewed.cart_id !== current.id) throw new CartError("not_ready", "Quote the cart before reviewing confirmation");
    const language = context.requireLocale();
    const result = await client.commerce.cart.review(
      {
        space_id: tenantId,
        id: current.id,
        ...(started.marketId !== undefined ? { market_id: started.marketId } : {}),
        expected_updated_at: current.updated_at,
        presentation_digest: reviewed.presentation_digest,
        language,
        phone: params.phone,
        email: params.email,
      },
      storeContextOnly(options),
    );
    started.assertCurrent();
    return result;
  }

  async function issueChallenge(
    params: ArkyCartIssueChallengeParams,
    options?: RequestOptions,
  ): Promise<CartConfirmation> {
    const started = await context.beginCartOperation();
    const current = requireCart();
    const language = context.requireLocale();
    const result = await client.commerce.cart.issueChallenge(
      {
        space_id: tenantId,
        id: current.id,
        ...(started.marketId !== undefined ? { market_id: started.marketId } : {}),
        confirmation_id: params.confirmation_id,
        method: params.method,
        language,
        ...(params.continuation !== undefined ? { continuation: params.continuation } : {}),
      },
      storeContextOnly(options),
    );
    started.assertCurrent();
    return result;
  }

  async function proveCode(params: ArkyCartProveCodeParams, options?: RequestOptions): Promise<CartConfirmation> {
    const started = await context.beginCartOperation();
    const current = requireCart();
    const result = await client.commerce.cart.proveCode(
      {
        space_id: tenantId,
        id: current.id,
        ...(started.marketId !== undefined ? { market_id: started.marketId } : {}),
        confirmation_id: params.confirmation_id,
        ...(params.challenge_id !== undefined ? { challenge_id: params.challenge_id } : {}),
        code: params.code,
        continuation: params.continuation,
      },
      storeContextOnly(options),
    );
    started.assertCurrent();
    return result;
  }

  function finishCheckout(
    cartId: string,
    result: ClientCheckoutAcceptance,
    clearAfter: boolean,
    marketId: string | undefined,
  ): ClientCheckoutAcceptance {
    if (clearAfter && cart.get()?.id === cartId) {
      client.commerce.cart.forget(currentScope(marketId));
      reset();
    }
    return result;
  }

  async function runCheckout<T>(operation: (started: CartScope) => Promise<T>): Promise<T> {
    const started = await context.beginCartOperation();
    if (cart_status.get().processing_checkout) throw new CartError("busy", "A checkout is already running");
    cart_status.setKey("processing_checkout", true);
    cart_status.setKey("error", null);
    try {
      const value = await operation(started);
      started.assertCurrent();
      return value;
    } catch (error) {
      if (started.isCurrent()) cart_status.setKey("error", errorInfo(error));
      throw error;
    } finally {
      if (started.isCurrent()) cart_status.setKey("processing_checkout", false);
    }
  }

  function checkout(params: ArkyCartCheckoutParams): Promise<ClientCheckoutAcceptance> {
    return runCheckout(async (started) => {
      const request = checkoutRequest(params, started.marketId);
      const result = await client.commerce.cart.checkout(request);
      return finishCheckout(request.cart_id, result, params.clear_after_checkout !== false, started.marketId);
    });
  }

  function retainCheckout(params: ArkyCartCheckoutParams): Promise<ClientCheckoutCartInput> {
    return runCheckout((started) => {
      const request = checkoutRequest(params, started.marketId);
      return client.commerce.cart.retainCheckout({
        ...request,
        order_id: request.order_id ?? context.appId("order"),
        order_token: request.order_token ?? context.appOrderToken(),
      });
    });
  }

  async function pendingCheckout(): Promise<ClientCheckoutCartInput | null> {
    context.assertMarket();
    const marketId = context.marketId();
    return client.commerce.cart.pendingCheckout({
      space_id: tenantId,
      ...(marketId !== undefined ? { market_id: marketId } : {}),
      scope,
    });
  }

  function recoverCheckout(): Promise<ClientCheckoutAcceptance | null> {
    return runCheckout(async (started) => {
      const kept = {
        space_id: tenantId,
        ...(started.marketId !== undefined ? { market_id: started.marketId } : {}),
        scope,
      };
      const pending = await client.commerce.cart.pendingCheckout(kept);
      if (!pending) return null;
      const result = await client.commerce.cart.recoverCheckout(kept);
      return result ? finishCheckout(pending.cart_id, result, true, started.marketId) : null;
    });
  }

  const store = {
    scope,
    cart,
    product_items,
    booking_items,
    subscription_items,
    quote_result: quote,
    promotion_codes,
    status: cart_status,
    product_item_count,
    item_count,
    load,
    create,
    ensure,
    reset,
    addProduct,
    addBooking,
    addSubscription,
    removeItem,
    setProductQuantity,
    setDeliveryGroups,
    shipTo,
    setBillingAddress,
    setBuyer,
    setPlaceOfSale,
    setPromotionCodes,
    selectShippingMethod,
    setFutureDeliveries,
    quoteFutureDeliveries,
    clear,
    quote: fetchQuote,
    precheck,
    review,
    issueChallenge,
    proveCode,
    checkout,
    retainCheckout,
    pendingCheckout,
    recoverCheckout,
  };
  return { store, invalidate };
}

export type CartStore = ReturnType<typeof createCartStore>["store"];
