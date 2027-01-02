import { atom, computed, map, type ReadableAtom } from "nanostores";
import type { RequestOptions } from "../types/api";
import type {
  StorefrontCart,
  CartParty,
  CartDeliveryDestination,
  CartDeliveryDestinationInput,
  CartDelivery,
  CartDeliveryInput,
  StorefrontCartLineInput,
  StorefrontCartLineTypeInput,
  StorefrontCartQuote,
  StorefrontCheckoutAcceptance,
  SubscriptionDeliveryOffers,
  StorefrontQuoteLine,
  QuotePromotionCode,
  StorefrontCheckoutCartInput,
  StorefrontCartLine,
  StorefrontCartLineType,
  StorefrontSubscriptionStart,
} from "../types/cart";
import type { OrderLineFulfillment } from "../types/order";
import type { EpochMilliseconds } from "../types/time";
import type { SwitchMode, SwitchStay, UsageTransfer } from "../types/accessOffering";
import { cartBookingLines, cartProductLines, cartSubscriptionLines } from "../types/cart";
import { CartError } from "../types/cartSelection";
import { ArkyApiError, ArkyNetworkError, errorInfo } from "../types/apiError";
import type { CompanyPartyQuery } from "../types/common";
import type { StorefrontCheckoutCartRequest } from "../services/visitorStoreSupport";
import type { ArkyClient } from "../index";
import { cartPartyKey } from "../services/cartSelection";
import { DurableRequestError, isDefiniteRefusal } from "../utils/durableRequest";
import { toPostalAddressInput } from "../utils/address";
import { fingerprint } from "../utils/fingerprint";
import type { CartConfirmation, CartReview } from "../types/checkoutPolicy";
import type {
  ArkyAddLineParams,
  ArkyCartCheckoutParams,
  ArkyCartCreateParams,
  ArkyCartIssueCodeParams,
  ArkyCartPrecheckParams,
  ArkyCartProveCodeParams,
  ArkyCartQuoteParams,
  ArkyCartReviewParams,
  ArkyCartScope,
  ArkyCartStatus,
  ArkyLineForm,
  ArkyQuoteFutureDeliveriesParams,
  ArkyRemoveLineParams,
  ArkySelectShippingMethodParams,
  ArkySetBillingAddressParams,
  ArkySetPartyParams,
  ArkySetDeliveriesParams,
  ArkySetFutureDeliveriesParams,
  ArkySetLineRecordsParams,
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
  spaceId: string;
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
  spaceId: string,
  id: string,
  language: string,
  params: ArkyCartQuoteParams,
): { space_id: string; id: string; language: string; contact_email?: string; contact_phone?: string } {
  if (Object.keys(params).some((key) => key !== "contact_email" && key !== "contact_phone")) {
    throw new TypeError("A store cart quote takes { contact_email, contact_phone }; request options come second");
  }
  return {
    space_id: spaceId,
    id,
    language,
    ...(params.contact_email !== undefined ? { contact_email: params.contact_email } : {}),
    ...(params.contact_phone !== undefined ? { contact_phone: params.contact_phone } : {}),
  };
}

function subscriptionStartInput(
  start: StorefrontSubscriptionStart,
):
  | { type: "on_acceptance" }
  | { type: "scheduled"; starts_at: EpochMilliseconds }
  | { type: "switch"; grant_id: string; mode: SwitchMode; stay: SwitchStay; usage: UsageTransfer } {
  if (start.type === "amend") throw new CartError("not_ready", "The cart holds the team's amend line, which only the team changes");
  return start;
}

function partyFitsScope(party: CartParty, scope: CartParty | undefined): boolean {
  if (!scope || scope.type === "identity") return party.type === "identity";
  if (scope.type === "company_location_selection") {
    return party.type === "company_location" || cartPartyKey(party) === cartPartyKey(scope);
  }
  return cartPartyKey(party) === cartPartyKey(scope);
}

function cartDeliveryDestinationInput(
  destination: CartDeliveryDestination | CartDeliveryDestinationInput,
): CartDeliveryDestinationInput {
  if (destination.type === "delivery") {
    return { type: "delivery", address: toPostalAddressInput(destination.address) };
  }
  if (destination.type === "pickup") {
    return { type: "pickup", location_id: destination.location_id };
  }
  throw new CartError("not_ready", "Cannot reuse an erased delivery destination");
}

export function cartDeliveryInput(delivery: CartDelivery | CartDeliveryInput): CartDeliveryInput {
  return {
    ...delivery,
    destination: cartDeliveryDestinationInput(delivery.destination),
  };
}

function cartLineTypeInput(type: StorefrontCartLineType): StorefrontCartLineTypeInput | null {
  switch (type.type) {
    case "product":
      return { type: "product", variant_id: type.variant_id, price_id: type.price_id, quantity: type.quantity };
    case "booking":
      return {
        type: "booking",
        booking_offering_id: type.booking_offering_id,
        location_id: type.location_id,
        price_id: type.price_id,
        requested_interval: type.requested_interval,
        guests: type.guests,
        picks: type.picks,
        pass_session: type.pass_session,
      };
    case "subscription":
      if (type.start.type === "amend") return null;
      return {
        type: "subscription",
        access_plan_id: type.access_plan_id,
        target: type.target,
        price_id: type.price_id,
        quantity: type.quantity,
        minimum: type.minimum,
        choices: type.choices,
        start: subscriptionStartInput(type.start),
        deliveries: type.deliveries.map((delivery) => ({
          ...delivery,
          destination: cartDeliveryDestinationInput(delivery.destination),
        })),
      };
    case "custom":
      return null;
  }
}

function cartLineInput(line: StorefrontCartLine): StorefrontCartLineInput | null {
  const type = cartLineTypeInput(line.type);
  if (!type) return null;
  return { id: line.id, record_ids: line.record_ids, type };
}

function ships(fulfillment: OrderLineFulfillment): boolean {
  switch (fulfillment.type) {
    case "none":
    case "digital_files":
    case "digital_current_files":
      return false;
    case "physical":
    case "physical_grams":
    case "physical_millilitres":
      return true;
  }
}

function cartMayHaveChanged(error: unknown): boolean {
  if (error instanceof ArkyApiError) return error.statusCode === 409 || !isDefiniteRefusal(error);
  if (error instanceof ArkyNetworkError) return error.code !== "unreadable_answer" || !isDefiniteRefusal(error);
  return false;
}

export function cartPartyQuery(party: CartParty | undefined): CompanyPartyQuery {
  if (!party) return {};
  switch (party.type) {
    case "identity":
      return {};
    case "company":
    case "company_location_selection":
      return { company_id: party.company_id };
    case "company_location":
      return { company_location_id: party.company_location_id };
  }
}

export function deliveriesFor(
  cart: StorefrontCart,
  profileByLine: ReadonlyMap<string, string>,
  destination: CartDeliveryDestinationInput,
  appId: () => string,
): CartDeliveryInput[] {
  const holdsProducts = (delivery: CartDelivery) => delivery.allocations.some((allocation) => allocation.type === "product");
  if (
    cart.deliveries.some(
      (delivery) => holdsProducts(delivery) && delivery.allocations.some((allocation) => allocation.type !== "product"),
    )
  ) {
    throw new CartError("not_ready", "A delivery mixes product lines with subscription deliveries; set it with setDeliveries");
  }
  const quantities = new Map<string, { id: string; quantity: number }[]>();
  for (const line of cartProductLines(cart)) {
    const profile = profileByLine.get(line.id);
    if (!profile) continue;
    quantities.set(profile, [...(quantities.get(profile) ?? []), { id: line.id, quantity: line.type.quantity }]);
  }
  const used = new Set<string>();
  const deliveries: CartDeliveryInput[] = [];
  for (const lines of quantities.values()) {
    const ids = new Set(lines.map((line) => line.id));
    const previous = cart.deliveries.find(
      (delivery) =>
        !used.has(delivery.id) &&
        delivery.allocations.some((allocation) => allocation.type === "product" && ids.has(allocation.cart_line_id)),
    );
    if (previous) used.add(previous.id);
    const sameDestination =
      previous !== undefined &&
      fingerprint(cartDeliveryDestinationInput(previous.destination)) === fingerprint(destination);
    deliveries.push({
      id: previous?.id ?? appId(),
      allocations: lines.map((line) => ({ type: "product", cart_line_id: line.id, quantity: line.quantity })),
      destination,
      shipping: sameDestination ? previous.shipping : { type: "unselected" },
      timing: previous?.timing ?? { type: "asap" },
    });
  }
  return [...deliveries, ...cart.deliveries.filter((delivery) => !holdsProducts(delivery)).map(cartDeliveryInput)];
}

export function createCartStore(context: CartStoreContext, scope: ArkyCartScope) {
  const { client, spaceId, salesChannelId } = context;
  const cart = atom<StorefrontCart | null>(null);
  const quote = atom<StorefrontCartQuote | null>(null);
  const cart_status = map<ArkyCartStatus>({ ...idleStatus });
  const product_lines = computed(cart, (value) => cartProductLines(value));
  const booking_lines = computed(cart, (value) => cartBookingLines(value));
  const subscription_lines = computed(cart, (value) => cartSubscriptionLines(value));
  const product_item_count = computed(product_lines, (lines) => lines.reduce((total, line) => total + line.type.quantity, 0));
  const item_count = computed(
    [product_item_count, booking_lines, subscription_lines],
    (products, bookings, subscriptions) =>
      products + bookings.length + subscriptions.reduce((total, line) => total + line.type.quantity, 0),
  );
  const forms = computed(quote, (value): ArkyLineForm[] =>
    (value?.lines ?? []).flatMap((line) => line.forms.map((form) => ({ line_id: line.line_id, ...form }))),
  );
  const promotion_codes = computed(quote, (value): QuotePromotionCode[] => value?.promotion_codes ?? []);

  let cartRevision = 0;
  let runningWrite: Promise<void> | null = null;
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

  function applyCart(operation: CartScope, value: StorefrontCart, revision: number): StorefrontCart {
    operation.assertCurrent();
    if (value.identity_id !== operation.identityId) throw new CartError("other_cart", "The cart belongs to another user");
    if (revision === cartRevision) {
      cart.set(value);
      quote.set(null);
    }
    return value;
  }

  function requireCart(): StorefrontCart {
    const value = cart.get();
    if (!value) throw new CartError("no_cart", "Load or create the cart first");
    return value;
  }

  function refuseWhileWriting(): void {
    if (runningWrite) throw new CartError("busy", "A change to this cart is still being sent");
  }

  function startWrite(): () => void {
    let settle: () => void = () => undefined;
    runningWrite = new Promise<void>((resolve) => {
      settle = resolve;
    });
    return () => {
      runningWrite = null;
      settle();
    };
  }

  function forgetRefusedRevision(error: unknown, revision: number): void {
    if (error instanceof DurableRequestError && revision === cartRevision) cartRevision = revision - 1;
  }

  async function runCartWrite(operation: (current: StorefrontCart) => Promise<StorefrontCart>): Promise<StorefrontCart> {
    const started = await context.beginCartOperation();
    refuseWhileWriting();
    const current = requireCart();
    const finishWrite = startWrite();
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
      finishWrite();
      if (started.isCurrent()) cart_status.setKey("syncing", false);
    }
  }

  function currentScope(marketId: string | undefined) {
    return {
      space_id: spaceId,
      sales_channel_id: salesChannelId,
      ...(marketId !== undefined ? { market_id: marketId } : {}),
      ...scope,
    };
  }

  async function load(): Promise<StorefrontCart | null> {
    context.assertMarket();
    if (!client.hasSession) return null;
    const started = await context.beginCartOperation();
    while (runningWrite) await runningWrite;
    started.assertCurrent();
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

  async function create(params: ArkyCartCreateParams = {}): Promise<StorefrontCart> {
    const started = await context.beginCartOperation();
    refuseWhileWriting();
    const id = params.id ?? (pendingCartId ??= context.appId("cart"));
    const finishWrite = startWrite();
    const revision = ++cartRevision;
    try {
      const language = context.locale.get() || undefined;
      if (started.marketId === undefined) throw new CartError("not_ready", "A cart names its market; set the store's market first");
      const created = await client.commerce.cart.create({
        space_id: spaceId,
        sales_channel_id: salesChannelId,
        market_id: started.marketId,
        ...(language !== undefined ? { language } : {}),
        id,
        party: scope.party ?? { type: "identity" },
        place_of_sale: params.place_of_sale ?? { type: "none" },
      });
      if (pendingCartId === id) pendingCartId = null;
      return applyCart(started, created.cart, revision);
    } catch (error) {
      forgetRefusedRevision(error, revision);
      if (pendingCartId === id && isDefiniteRefusal(error)) pendingCartId = null;
      throw error;
    } finally {
      finishWrite();
    }
  }

  async function ensure(): Promise<StorefrontCart> {
    const current = cart.get();
    if (current) return current;
    const loaded = await load();
    return loaded ?? create();
  }

  function version(current: StorefrontCart, marketId = context.marketId()) {
    if (marketId === undefined) {
      throw new CartError("not_ready", "A cart names its market; set the store's market first");
    }
    return {
      space_id: spaceId,
      id: current.id,
      expected_updated_at: current.updated_at,
      market_id: marketId,
    };
  }

  function addLine(params: ArkyAddLineParams): Promise<StorefrontCart> {
    return runCartWrite((current) =>
      client.commerce.cart.addLine({ ...version(current), line: { ...params, id: params.id ?? context.appId("cart line") } }),
    );
  }

  function removeLine(params: ArkyRemoveLineParams): Promise<StorefrontCart> {
    return runCartWrite((current) =>
      client.commerce.cart.removeLine({ ...version(current), cart_line_id: params.cart_line_id }),
    );
  }

  function setProductQuantity(params: ArkySetProductQuantityParams): Promise<StorefrontCart> {
    const { cart_line_id, quantity } = params;
    return runCartWrite((current) => {
      if (!Number.isInteger(quantity) || quantity < 1) throw new TypeError("A cart quantity is a whole number of at least 1");
      const currentLine = cartProductLines(current).find((line) => line.id === cart_line_id);
      if (!currentLine) {
        throw new CartError("not_ready", "The cart has no such product line");
      }
      const lines = current.lines.flatMap((line) => {
        const input = cartLineInput(line);
        if (!input) return [];
        return [
          input.type.type === "product" && input.id === cart_line_id
            ? { ...input, type: { ...input.type, quantity } }
            : input,
        ];
      });
      const holders = current.deliveries.flatMap((delivery) =>
        delivery.allocations.filter((allocation) => allocation.type === "product" && allocation.cart_line_id === cart_line_id),
      );
      let deliveries: CartDeliveryInput[] | undefined;
      if (holders.length === 1) {
        deliveries = current.deliveries.map((delivery) => ({
          ...cartDeliveryInput(delivery),
          allocations: delivery.allocations.map((allocation) =>
            allocation.type === "product" && allocation.cart_line_id === cart_line_id
              ? { ...allocation, quantity }
              : allocation,
          ),
        }));
      } else if (holders.length > 1) {
        const delta = quantity - currentLine.type.quantity;
        if (delta > 0) {
          let added = false;
          deliveries = current.deliveries.map((delivery) => ({
            ...cartDeliveryInput(delivery),
            allocations: delivery.allocations.map((allocation) => {
              if (!added && allocation.type === "product" && allocation.cart_line_id === cart_line_id) {
                added = true;
                return { ...allocation, quantity: allocation.quantity + delta };
              }
              return allocation;
            }),
          }));
        } else if (delta < 0) {
          let remainingToSubtract = -delta;
          deliveries = current.deliveries.map((delivery) => {
            const mapped = delivery.allocations.map((allocation) => ({ ...allocation }));
            for (let index = mapped.length - 1; index >= 0 && remainingToSubtract > 0; index -= 1) {
              const allocation = mapped[index]!;
              if (allocation.type !== "product" || allocation.cart_line_id !== cart_line_id) continue;
              const cut = Math.min(allocation.quantity, remainingToSubtract);
              allocation.quantity -= cut;
              remainingToSubtract -= cut;
            }
            return {
              ...cartDeliveryInput(delivery),
              allocations: mapped.filter(
                (allocation) =>
                  allocation.type !== "product" || allocation.cart_line_id !== cart_line_id || allocation.quantity > 0,
              ),
            };
          });
        }
      }
      return client.commerce.cart.update({
        ...version(current),
        lines,
        ...(deliveries ? { deliveries } : {}),
      });
    });
  }

  function setLineRecords(params: ArkySetLineRecordsParams): Promise<StorefrontCart> {
    const { cart_line_id, record_ids } = params;
    return runCartWrite((current) => {
      if (!current.lines.some((line) => line.id === cart_line_id)) {
        throw new CartError("not_ready", "The cart has no such line");
      }
      return client.commerce.cart.update({
        ...version(current),
        lines: current.lines.flatMap((line) => {
          const input = cartLineInput(line);
          if (!input) return [];
          return [input.id === cart_line_id ? { ...input, record_ids } : input];
        }),
      });
    });
  }

  function setDeliveries(params: ArkySetDeliveriesParams): Promise<StorefrontCart> {
    return runCartWrite((current) =>
      client.commerce.cart.update({ ...version(current), deliveries: params.deliveries }),
    );
  }

  function shippingProfiles(lines: StorefrontQuoteLine[]): Map<string, string> {
    const profileByLine = new Map<string, string>();
    for (const line of lines) {
      if (line.type !== "product" || !ships(line.fulfillment)) continue;
      if (line.shipping_profile_id === null) throw new CartError("not_ready", "A shipped variant no longer ships; reload the cart");
      profileByLine.set(line.line_id, line.shipping_profile_id);
    }
    return profileByLine;
  }

  async function shipTo(params: ArkyShipToParams, options?: RequestOptions): Promise<StorefrontCart> {
    const { destination, ...quoteParams } = params;
    const started = await context.beginCartOperation();
    const current = requireCart();
    const language = context.requireLocale();
    const quoted = await client.commerce.cart.quote(
      quoteBody(spaceId, current.id, language, quoteParams),
      storeContextOnly(options),
    );
    started.assertCurrent();
    if (quoted.cart_id !== current.id) throw new CartError("answer_mismatch", "The quote answered another cart");
    const profileByLine = shippingProfiles(quoted.lines);
    const deliveries = deliveriesFor(current, profileByLine, destination, () => context.appId("delivery"));
    return runCartWrite((latest) => {
      if (latest.id !== current.id || latest.updated_at !== current.updated_at) {
        throw new CartError("context_changed", "The cart changed while its deliveries were prepared; ship it again");
      }
      return client.commerce.cart.update({ ...version(latest), deliveries });
    });
  }

  function setBillingAddress(params: ArkySetBillingAddressParams): Promise<StorefrontCart> {
    return runCartWrite((current) =>
      client.commerce.cart.update({ ...version(current), billing_address: params.billing_address }),
    );
  }

  async function setParty(params: ArkySetPartyParams): Promise<StorefrontCart> {
    if (!partyFitsScope(params.party, scope.party)) {
      throw new CartError("not_ready", "This cart store keeps its own party's cart; take another party's cart from commerce.cart({ party })");
    }
    return runCartWrite((current) => client.commerce.cart.update({ ...version(current), party: params.party }));
  }

  function setPlaceOfSale(params: ArkySetPlaceOfSaleParams): Promise<StorefrontCart> {
    return runCartWrite((current) => client.commerce.cart.update({ ...version(current), place_of_sale: params.place_of_sale }));
  }

  function setPromotionCodes(params: ArkySetPromotionCodesParams): Promise<StorefrontCart> {
    return runCartWrite((current) =>
      client.commerce.cart.update({ ...version(current), promotion_codes: params.promotion_codes }),
    );
  }

  function selectShippingMethod(params: ArkySelectShippingMethodParams): Promise<StorefrontCart> {
    return runCartWrite((current) =>
      client.commerce.cart.selectShippingMethod({ ...version(current), shipping_method_id: params.shipping_method_id }),
    );
  }

  function setFutureDeliveries(params: ArkySetFutureDeliveriesParams): Promise<StorefrontCart> {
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
      { space_id: spaceId, id: current.id, language, subscriptions: params.subscriptions },
      storeContextOnly(options),
    );
    started.assertCurrent();
    return result;
  }

  function clear(): Promise<StorefrontCart> {
    return runCartWrite((current) => client.commerce.cart.clear(version(current)));
  }

  async function fetchQuote(params: ArkyCartQuoteParams = {}, options?: RequestOptions): Promise<StorefrontCartQuote> {
    const started = await context.beginCartOperation();
    const current = requireCart();
    const language = context.requireLocale();
    const revision = cartRevision;
    cart_status.setKey("fetching_quote", true);
    cart_status.setKey("quote_error", null);
    try {
      const value = await client.commerce.cart.quote(
        quoteBody(spaceId, current.id, language, params),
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

  function checkoutRequest(params: ArkyCartCheckoutParams, marketId: string | undefined): StorefrontCheckoutCartRequest {
    const current = requireCart();
    const reviewed = quote.get();
    if (!reviewed || reviewed.cart_id !== current.id) throw new CartError("not_ready", "Quote the cart before checkout");
    if (!reviewed.ready) throw new CartError("not_ready", "The quote isn't ready: pick shipping and check bookings first");
    if ((params.order_id === undefined) !== (params.order_token === undefined)) {
      throw new TypeError("A checkout names both its order_id and order_token, or neither so the app's factories pick them");
    }
    const language = context.requireLocale();
    return {
      space_id: spaceId,
      ...(params.order_id !== undefined && params.order_token !== undefined
        ? { order_id: params.order_id, order_token: params.order_token }
        : {}),
      cart_id: current.id,
      expected_updated_at: current.updated_at,
      presentation_digest: reviewed.presentation_digest,
      language,
      ...(marketId !== undefined ? { market_id: marketId } : {}),
      contact_email: params.contact_email,
      ...(params.contact_phone !== undefined ? { contact_phone: params.contact_phone } : {}),
      contact_name: params.contact_name ?? { type: "none" },
      purchase_order: params.purchase_order ?? { type: "none" },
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
        space_id: spaceId,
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
        space_id: spaceId,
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

  async function issueCode(
    params: ArkyCartIssueCodeParams,
    options?: RequestOptions,
  ): Promise<CartConfirmation> {
    const started = await context.beginCartOperation();
    const current = requireCart();
    const language = context.requireLocale();
    const result = await client.commerce.cart.issueCode(
      {
        space_id: spaceId,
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
        space_id: spaceId,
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
    result: StorefrontCheckoutAcceptance,
    clearAfter: boolean,
    marketId: string | undefined,
  ): StorefrontCheckoutAcceptance {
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

  function checkout(params: ArkyCartCheckoutParams): Promise<StorefrontCheckoutAcceptance> {
    return runCheckout(async (started) => {
      const request = checkoutRequest(params, started.marketId);
      const result = await client.commerce.cart.checkout(request);
      return finishCheckout(request.cart_id, result, params.clear_after_checkout !== false, started.marketId);
    });
  }

  function retainCheckout(params: ArkyCartCheckoutParams): Promise<StorefrontCheckoutCartInput> {
    return runCheckout((started) => {
      const request = checkoutRequest(params, started.marketId);
      return client.commerce.cart.retainCheckout({
        ...request,
        order_id: request.order_id ?? context.appId("order"),
        order_token: request.order_token ?? context.appOrderToken(),
      });
    });
  }

  async function pendingCheckout(): Promise<StorefrontCheckoutCartInput | null> {
    context.assertMarket();
    const marketId = context.marketId();
    return client.commerce.cart.pendingCheckout({
      space_id: spaceId,
      ...(marketId !== undefined ? { market_id: marketId } : {}),
      scope,
    });
  }

  function recoverCheckout(): Promise<StorefrontCheckoutAcceptance | null> {
    return runCheckout(async (started) => {
      const kept = {
        space_id: spaceId,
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
    product_lines,
    booking_lines,
    subscription_lines,
    quote_result: quote,
    forms,
    promotion_codes,
    status: cart_status,
    product_item_count,
    item_count,
    load,
    create,
    ensure,
    reset,
    addLine,
    removeLine,
    setProductQuantity,
    setLineRecords,
    setDeliveries,
    shipTo,
    setBillingAddress,
    setParty,
    setPlaceOfSale,
    setPromotionCodes,
    selectShippingMethod,
    setFutureDeliveries,
    quoteFutureDeliveries,
    clear,
    quote: fetchQuote,
    precheck,
    review,
    issueCode,
    proveCode,
    checkout,
    retainCheckout,
    pendingCheckout,
    recoverCheckout,
  };
  return { store, invalidate };
}

export type CartStore = ReturnType<typeof createCartStore>["store"];
