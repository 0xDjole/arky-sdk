import { createCartApi } from "../api/cart";
import { createAccessOfferingApi } from "../api/accessOffering";
import { segment, tenantPath, tenantRecordPath } from "../api/paths";
import type { ApiConfig, ClientFlowContext } from "./clientTypes";
import {
  cartCheckoutPresentationChanged,
  cartCheckoutRequest,
  checkoutCart,
  checkoutCartWithAppIds,
  pendingCartCheckout,
  recoverCartCheckout,
  retainCartCheckout,
  withCartMutation,
} from "./cartCheckout";
import { cartScopeKey, createCartSelection } from "./cartSelection";
import { joinFreeSubscription, type FreeJoinDeps } from "./freeJoin";
import type { RequestOptions } from "../types/api";
import type {
  AddCartBookingParams,
  AddCartProductParams,
  AddCartSubscriptionParams,
  Cart,
  CartLineItemInput,
  CartQuote,
  CheckoutAcceptance,
  CheckoutCartParams,
  ClearCartParams,
  ClientAddCartBookingParams,
  ClientAddCartProductParams,
  ClientAddCartSubscriptionParams,
  ClientCart,
  ClientCartQuote,
  ClientCheckoutAcceptance,
  ClientClearCartParams,
  ClientCreateCartParams,
  ClientCreatedCart,
  ClientCurrentCartParams,
  ClientGetCartParams,
  ClientGetCurrentCartParams,
  ClientKeptCheckoutParams,
  ClientQuoteCartFutureDeliveriesParams,
  ClientQuoteCartParams,
  ClientRemoveCartItemParams,
  ClientReorderParams,
  ClientReorderedCart,
  ClientSelectCartShippingMethodParams,
  ClientSetCartFutureDeliveriesParams,
  ClientUpdateCartParams,
  CreateCartParams,
  CreatedCart,
  GetCartOrderParams,
  GetCartParams,
  QuoteCartFutureDeliveriesParams,
  QuoteCartParams,
  RemoveCartItemParams,
  SelectCartShippingMethodParams,
  SetCartFutureDeliveriesParams,
  SubscriptionDeliveryOffers,
  UpdateCartParams,
} from "../types/cart";
import type { CartCheckoutRequest, CartCheckoutTransport } from "../types/cartCheckout";
import type { CartSelectionContext } from "../types/cartSelection";
import { CartError } from "../types/cartSelection";
import type { HttpClient, TransportOptions } from "../types/httpClient";
import { ArkyError } from "../types/apiError";
import type { Order } from "../types/order";
import type {
  CartConfirmation,
  CartLinkAcceptance,
  CartLinkPreview,
  CartReview,
  ClientAcceptCartLinkParams,
  ClientIssueCartChallengeParams,
  ClientPrecheckCartParams,
  ClientPreviewCartLinkParams,
  ClientProveCartCodeParams,
  ClientReviewCartParams,
  IssueCartChallengeParams,
  ReviewCartParams,
} from "../types/checkoutPolicy";
import type {
  ClientJoinFreeSubscriptionParams,
  JoinFreeSubscriptionResult,
} from "../types/subscription";
import type { ChallengeChannel, IdentityScope } from "../types/session";
import {
  cartTokenOptions,
  clientCartBooking,
  clientCartSubscription as copyClientCartSubscription,
  clientCartUpdateBody,
} from "../utils/cartInputs";
import { requireId } from "../utils/ids";
import {
  createOrderToken,
  isOrderToken,
  orderTokenOptions,
  readOrderToken,
  replaceOrderToken,
  retainOrderToken,
} from "../utils/orderToken";
import { stripUndefinedQuery } from "../utils/queryParams";
import { isRecord } from "../utils/record";
import { requireTenantId } from "../utils/tenantTarget";

export const COMMON_ACTION_KEYS = [
  "product.view",
  "booking_service.view",
  "booking_resource.view",
  "checkout.started",
  "signin",
  "signup",
  "verified.email",
  "search",
  "share",
  "wishlist.added",
] as const;

export type CommonActionKey = (typeof COMMON_ACTION_KEYS)[number];

export type AnonymousAction =
  | { type: "checkout" }
  | { type: "create_record" }
  | { type: "start_conversation" };

export interface RequestClientSignInCodeParams {
  space_id: string;
  identity_scope?: IdentityScope;
  session_id?: string;
  channel: ChallengeChannel;
  sms_only?: boolean;
}

export interface VerifyClientSignInCodeParams {
  space_id: string;
  code: string;
}

export interface EnterClientSignInPinParams {
  space_id: string;
  pin: string;
}

export interface OrderFromLinkParams {
  space_id: string;
  id: string;
  url: string;
}

export interface OrderFromLink {
  order: Order;
  order_token: string | null;
  url: string;
}

export type ClientCheckoutCartRequest = Omit<CartCheckoutRequest, "order_id" | "order_token"> & {
  order_id?: string;
  order_token?: string;
  space_id: string;
  token?: string | null;
  scope?: ClientCurrentCartParams;
};

export interface StoreCartScopeBinding {
  spaceId: string;
  salesChannelId: string;
  marketId(): string | undefined;
  language(): string | undefined;
}

export interface VisitorSessionDeps {
  isApiToken?: boolean;
  isAuthenticated?: () => boolean;
  hasSession: () => boolean;
  identityId: () => string | null;
  storage: () => {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
    removeItem(key: string): void;
  } | null;
  storageRefused: () => void;
  ensureVisitorSession: (spaceId: string, action: AnonymousAction) => Promise<void>;
  flows: ClientFlowContext;
  publicHttpClient: HttpClient;
  appOrderToken: () => string;
}

const storeCartScopes = new WeakMap<object, StoreCartScopeBinding>();

export function bindStoreCartScope(cartApi: object, binding: StoreCartScopeBinding): void {
  storeCartScopes.set(cartApi, binding);
}

function mergeQuery(options: TransportOptions | undefined, query: Record<string, unknown>): TransportOptions {
  return {
    ...options,
    params: options?.params ? { ...options.params, ...query } : query,
  };
}

function clientCartSubscription(
  input: ClientAddCartSubscriptionParams["subscription"],
): ClientAddCartSubscriptionParams["subscription"] {
  if (input.start.type === "amend") {
    throw new TypeError("The storefront cart only creates or switches subscriptions");
  }
  return copyClientCartSubscription(input) as ClientAddCartSubscriptionParams["subscription"];
}

function isStaffCreateCartParams(params: CreateCartParams | ClientCreateCartParams): params is CreateCartParams {
  return (
    ("identity_id" in params && params.identity_id !== undefined) ||
    "line_items" in params ||
    "fields" in params ||
    "delivery_groups" in params ||
    "billing_address" in params ||
    "promotion_codes" in params
  );
}

function isStaffCartLine(line: CartLineItemInput): boolean {
  return (
    ("allow_overbook" in line && line.allow_overbook !== undefined) ||
    (line.type === "subscription" && line.start.type === "amend")
  );
}

function isStaffUpdateCartParams(params: UpdateCartParams | ClientUpdateCartParams): params is UpdateCartParams {
  return Array.isArray(params.line_items) && params.line_items.some(isStaffCartLine);
}

export function createOrderTokenHelpers(
  apiConfig: ApiConfig,
  visitor: Pick<VisitorSessionDeps, "storage" | "ensureVisitorSession">,
) {
  function checkoutScope(spaceId: string): string {
    return `client:${requireTenantId(spaceId)}`;
  }

  async function orderTokenSession(spaceId: string, options?: RequestOptions): Promise<void> {
    if (options?.order_token !== undefined) return;
    await visitor.ensureVisitorSession(spaceId, { type: "checkout" });
  }

  async function fromLink(params: OrderFromLinkParams, options?: RequestOptions): Promise<OrderFromLink> {
    const spaceId = requireTenantId(params.space_id);
    requireId(params.id, "order");
    if (typeof globalThis.localStorage === "undefined") {
      throw new TypeError("order.fromLink keeps the order token in localStorage; call it in the browser");
    }
    const scope = checkoutScope(spaceId);
    const link = new URL(params.url);
    const fragment = new URLSearchParams(link.hash.slice(1));
    const tokens = fragment.getAll("order_token");
    const orderUrl = tenantRecordPath(spaceId, "orders", params.id);
    if (tokens.length > 0) {
      const [token] = tokens;
      if (tokens.length !== 1 || !isOrderToken(token)) {
        throw new ArkyError("invalid_link", "The order link carries an invalid order token");
      }
      const order = await apiConfig.httpClient.get<Order>(orderUrl, orderTokenOptions({ ...options, order_token: token }));
      replaceOrderToken(scope, order.id, token);
      fragment.delete("order_token");
      const nextHash = fragment.toString();
      link.hash = nextHash ? `#${nextHash}` : "";
      return { order, order_token: token, url: link.toString() };
    }
    const storedToken = readOrderToken(scope, params.id);
    const requestOptions =
      options?.order_token !== undefined
        ? options
        : storedToken !== null
          ? { ...options, order_token: storedToken }
          : options;
    await orderTokenSession(spaceId, requestOptions);
    const order = await apiConfig.httpClient.get<Order>(orderUrl, orderTokenOptions(requestOptions));
    return { order, order_token: readOrderToken(scope, order.id), url: link.toString() };
  }

  function retainedToken(params: { space_id: string; order_id: string }): string | null {
    requireId(params.order_id, "order");
    return typeof globalThis.localStorage === "undefined"
      ? null
      : readOrderToken(checkoutScope(params.space_id), params.order_id);
  }

  return { checkoutScope, orderTokenSession, fromLink, retainedToken };
}

export function createVisitorCartApi(apiConfig: ApiConfig, visitor: VisitorSessionDeps) {
  const { httpClient } = apiConfig;
  const baseCart = createCartApi(apiConfig);
  const accessOfferingApi = createAccessOfferingApi(apiConfig);
  const channelsByCart = new Map<string, string>();
  const marketsByCart = new Map<string, string>();
  const channelBySpace = new Map<string, string>();
  const selections = new Map<string, ReturnType<typeof createCartSelection>>();

  const cartPath = (spaceId: string, id: string) => tenantRecordPath(spaceId, "carts", id);
  const orderPath = (spaceId: string, id: string) => tenantRecordPath(spaceId, "orders", id);

  function checkoutScope(spaceId: string): string {
    return `client:${requireTenantId(spaceId)}`;
  }

  function keptCheckoutScopes(spaceId: string): string[] {
    return [checkoutScope(spaceId)];
  }

  function checkoutViewer(spaceId: string): { identityId: string | null; knownIdentityIds: string[] } {
    const identityId = visitor.identityId();
    const knownIdentityIds: string[] = [];
    if (identityId) {
      knownIdentityIds.push(identityId);
      const from = selectionFor(spaceId).signedInFrom(identityId);
      if (from && !knownIdentityIds.includes(from)) knownIdentityIds.push(from);
    }
    return { identityId, knownIdentityIds };
  }

  function rememberedChannel(spaceId: string, cartId: string, explicit?: string): string | undefined {
    const bound = storeCartScopes.get(cartApi);
    if (bound && bound.spaceId === spaceId) return explicit ?? bound.salesChannelId;
    return explicit ?? channelsByCart.get(`${spaceId}:${cartId}`) ?? channelBySpace.get(spaceId);
  }

  function rememberChannel(spaceId: string, salesChannelId: string): void {
    channelBySpace.set(spaceId, salesChannelId);
  }

  function rememberCart(spaceId: string, cart: ClientCart, salesChannelId?: string): void {
    const cleanSpaceId = requireTenantId(spaceId);
    if (salesChannelId) channelsByCart.set(`${cleanSpaceId}:${cart.id}`, salesChannelId);
    const cleanChannelId = salesChannelId ?? cart.sales_channel_id;
    if (cleanChannelId) rememberChannel(cleanSpaceId, cleanChannelId);
    if (cart.sales_channel_id) channelsByCart.set(`${cleanSpaceId}:${cart.id}`, cart.sales_channel_id);
    if (cart.market_id) marketsByCart.set(`${cleanSpaceId}:${cart.id}`, cart.market_id);
  }

  function selectionFor(spaceId: string, explicitMarketId?: string | null) {
    const cleanSpaceId = requireTenantId(spaceId);
    const market = explicitMarketId ?? storeCartScopes.get(cartApi)?.marketId() ?? null;
    const cacheKey = `${cleanSpaceId}:${market ?? ""}`;
    const existing = selections.get(cacheKey);
    if (existing) return existing;
    const context: CartSelectionContext = {
      namespace: `client:${cleanSpaceId}`,
      tokenNamespace: `client:${cleanSpaceId}`,
      get storage() {
        return visitor.storage();
      },
      storageRefused: () => visitor.storageRefused(),
      identityId: () => visitor.identityId(),
      market: () => market,
      marketId: async () => market,
    };
    const selection = createCartSelection(
      context,
      () => keptCheckoutScopes(cleanSpaceId),
      {
        get(params, options) {
          return httpClient.get<ClientCart>(
            cartPath(cleanSpaceId, params.id),
            cartTokenOptions(options, params.token),
          );
        },
        async create(params, options) {
          const bound = storeCartScopes.get(cartApi);
          const salesChannelId = bound?.spaceId === cleanSpaceId ? bound.salesChannelId : channelBySpace.get(cleanSpaceId);
          if (!salesChannelId) throw new CartError("not_ready", "A cart needs a sales channel");
          const created = await httpClient.post<ClientCreatedCart>(
            tenantPath(cleanSpaceId, "carts"),
            {
              id: params.id,
              buyer: params.buyer,
              market_id: params.market_id,
              ...(params.place_of_sale !== undefined ? { place_of_sale: params.place_of_sale } : {}),
            },
            mergeQuery(
              cartTokenOptions(options, null),
              stripUndefinedQuery({
                sales_channel_id: salesChannelId,
                market_id: params.market_id,
                language: params.language,
              }),
            ),
          );
          if (isRecord(created) && "cart" in created) {
            rememberCart(cleanSpaceId, created.cart, salesChannelId);
          }
          return created;
        },
        async reorder(params, options) {
          const bound = storeCartScopes.get(cartApi);
          const salesChannelId = bound?.spaceId === cleanSpaceId ? bound.salesChannelId : channelBySpace.get(cleanSpaceId);
          if (!salesChannelId) throw new CartError("not_ready", "A reorder needs a sales channel");
          const reordered = await httpClient.post<ClientReorderedCart>(
            tenantPath(cleanSpaceId, "carts/reorder"),
            {
              id: params.id,
              order_id: params.order_id,
              buyer: params.buyer,
              market_id: params.market_id,
              ...(params.place_of_sale !== undefined ? { place_of_sale: params.place_of_sale } : {}),
            },
            mergeQuery(
              cartTokenOptions(options, null),
              stripUndefinedQuery({
                sales_channel_id: salesChannelId,
                market_id: params.market_id,
                language: params.language,
              }),
            ),
          );
          if (isRecord(reordered) && isRecord(reordered.cart) && "cart" in reordered.cart) {
            rememberCart(cleanSpaceId, reordered.cart.cart, salesChannelId);
          }
          return reordered;
        },
      },
      () => checkoutViewer(cleanSpaceId),
    );
    selections.set(cacheKey, selection);
    return selection;
  }

  function selectionToken(spaceId: string, cartId: string): string | null | undefined {
    if (visitor.isApiToken || !visitor.storage()) return undefined;
    const token = selectionFor(spaceId).token(cartId);
    return token === null ? undefined : token;
  }

  function cartToken(params: { space_id: string; id: string; token?: string | null }): string | null | undefined {
    if (visitor.isApiToken) return params.token;
    return params.token !== undefined ? params.token : selectionToken(params.space_id, params.id);
  }

  function cartScopeQuery(
    spaceId: string,
    cartId: string,
    params: { market_id?: string; language?: string },
    options?: RequestOptions,
  ) {
    const bound = storeCartScopes.get(cartApi);
    const salesChannelId = rememberedChannel(spaceId, cartId);
    const marketId =
      params.market_id ??
      (bound?.spaceId === spaceId ? bound.marketId() : marketsByCart.get(`${spaceId}:${cartId}`));
    const language = params.language ?? options?.locale ?? (bound?.spaceId === spaceId ? bound.language() : undefined);
    return stripUndefinedQuery({
      ...(salesChannelId !== undefined ? { sales_channel_id: salesChannelId } : {}),
      ...(marketId !== undefined ? { market_id: marketId } : {}),
      ...(language !== undefined ? { language } : {}),
    });
  }

  async function cartMutation<T>(
    target: { space_id: string; id: string; token?: string | null; market_id?: string },
    verb: string | null,
    body: () => unknown,
    options?: RequestOptions,
    scopeOverride?: Record<string, unknown>,
  ): Promise<T> {
    await visitor.ensureVisitorSession(target.space_id, { type: "checkout" });
    const run = async () => {
      const url = verb ? `${cartPath(target.space_id, target.id)}/${verb}` : cartPath(target.space_id, target.id);
      const requestOptions = mergeQuery(
        cartTokenOptions(options, cartToken(target)),
        scopeOverride ?? cartScopeQuery(target.space_id, target.id, { market_id: target.market_id }, options),
      );
      const answer = verb
        ? await httpClient.post<T>(url, body(), requestOptions)
        : await httpClient.put<T>(url, body(), requestOptions);
      if (isRecord(answer) && "line_items" in answer) {
        rememberCart(target.space_id, answer as unknown as ClientCart);
      }
      return answer;
    };
    if (visitor.isApiToken) return run();
    return withCartMutation(keptCheckoutScopes(target.space_id), { type: "cart", cart_id: target.id }, run, checkoutViewer(target.space_id));
  }

  function checkoutTransportFor(
    spaceId: string,
    query: { sales_channel_id?: string; market_id?: string; language?: string },
  ): CartCheckoutTransport<CartCheckoutRequest> {
    const cleanSpaceId = requireTenantId(spaceId);
    const scope = checkoutScope(cleanSpaceId);
    return {
      async post(request, options) {
        try {
          const accepted = await httpClient.post<ClientCheckoutAcceptance>(
            tenantPath(cleanSpaceId, "carts/accept"),
            request,
            mergeQuery(cartTokenOptions(options, selectionToken(cleanSpaceId, request.cart_id)), stripUndefinedQuery(query)),
          );
          if (typeof globalThis.localStorage !== "undefined") {
            retainOrderToken(scope, request.order_id, request.order_token);
          }
          return accepted;
        } catch (error) {
          throw cartCheckoutPresentationChanged(error) as Error;
        }
      },
      getOrder(id, options) {
        return httpClient.get<Order>(orderPath(cleanSpaceId, id), orderTokenOptions(options));
      },
    };
  }

  function freeJoinDepsFor(spaceId: string, salesChannelId: string, marketId: string): FreeJoinDeps {
    const cleanChannelId = requireId(salesChannelId, "sales channel");
    rememberChannel(spaceId, cleanChannelId);
    const scope = checkoutScope(spaceId);
    return {
      verifiedContact: () => visitor.flows.verifiedContact(),
      confirmedEmail: (email) => visitor.flows.confirmedEmail(email),
      pendingKey: (flow, target) => visitor.flows.pendingKey(flow, `${spaceId}:${cleanChannelId}:${target}`),
      appId: (label) => visitor.flows.appId(label),
      appOrderToken: () => visitor.appOrderToken(),
      retainToken: (orderId, token) => retainOrderToken(scope, orderId, token),
      marketId: () => Promise.resolve(requireId(marketId, "market")),
      getAccessOffering: (params, options) =>
        accessOfferingApi.catalog.get(
          { ...params, space_id: spaceId, sales_channel_id: cleanChannelId, market_id: marketId },
          options,
        ),
      async createCart(params, options) {
        requireId(params.id, "cart");
        const slot = cartScopeKey({ buyer: params.buyer }, params.market_id ?? null);
        return withCartMutation(keptCheckoutScopes(spaceId), { type: "new_cart", slot }, async () => {
          const created = await httpClient.post<ClientCreatedCart>(
            tenantPath(spaceId, "carts"),
            {
              id: params.id,
              buyer: params.buyer,
              market_id: params.market_id,
              ...(params.place_of_sale !== undefined ? { place_of_sale: params.place_of_sale } : {}),
            },
            mergeQuery(
              cartTokenOptions(options, null),
              stripUndefinedQuery({
                sales_channel_id: cleanChannelId,
                market_id: params.market_id,
                language: params.language,
              }),
            ),
          );
          if (isRecord(created) && "cart" in created) {
            rememberCart(spaceId, created.cart, cleanChannelId);
          }
          return created;
        });
      },
      addSubscriptionLine: (params, options) =>
        cartMutation<ClientCart>(
          { space_id: spaceId, ...params },
          "subscription-items",
          () => ({
            expected_updated_at: params.expected_updated_at,
            subscription: clientCartSubscription(params.subscription),
          }),
          options,
          { sales_channel_id: cleanChannelId, market_id: marketId },
        ),
      quote: (params, options) =>
        httpClient.post<ClientCartQuote>(
          `${cartPath(spaceId, params.id)}/quote`,
          {},
          mergeQuery(
            cartTokenOptions(options, selectionToken(spaceId, params.id)),
            stripUndefinedQuery({
              sales_channel_id: cleanChannelId,
              market_id: marketId,
              language: params.language ?? options?.locale,
            }),
          ),
        ),
      accept: (request, options) =>
        checkoutTransportFor(spaceId, {
          sales_channel_id: cleanChannelId,
          market_id: marketId,
          language: request.contact_email?.language ?? options?.locale,
        }).post(request, options),
      getOrder: (id, orderToken, options) =>
        httpClient.get<Order>(orderPath(spaceId, id), orderTokenOptions({ ...options, order_token: orderToken })),
    };
  }

  function isStaffCartOperation(spaceId: string, cartId: string, params: object): boolean {
    if (storeCartScopes.has(cartApi) || !(visitor.isAuthenticated?.() ?? false)) return false;
    if ("token" in params || "origin" in params || "identity_id" in params) return false;
    const cleanSpaceId = requireTenantId(spaceId);
    if (selectionToken(cleanSpaceId, cartId) !== undefined) return false;
    if (channelsByCart.has(`${cleanSpaceId}:${cartId}`) || marketsByCart.has(`${cleanSpaceId}:${cartId}`)) {
      return false;
    }
    return true;
  }

  function getCart(params: ClientGetCartParams & { token: string | null }, options?: RequestOptions): Promise<ClientCart>;
  function getCart(params: GetCartParams, options?: RequestOptions): Promise<Cart>;
  async function getCart(params: GetCartParams | ClientGetCartParams, options?: RequestOptions): Promise<Cart | ClientCart> {
    if (visitor.isApiToken || isStaffCartOperation(params.space_id, params.id, params)) {
      return baseCart.get(params, options);
    }
    await visitor.ensureVisitorSession(params.space_id, { type: "checkout" });
    const loaded = await httpClient.get<Cart>(
      cartPath(params.space_id, params.id),
      cartTokenOptions(options, cartToken(params)),
    );
    rememberCart(params.space_id, loaded);
    return loaded;
  }

  function createCart(params: CreateCartParams, options?: RequestOptions): Promise<CreatedCart>;
  function createCart(params: ClientCreateCartParams, options?: RequestOptions): Promise<ClientCreatedCart>;
  async function createCart(
    params: CreateCartParams | ClientCreateCartParams,
    options?: RequestOptions,
  ): Promise<CreatedCart | ClientCreatedCart> {
    if (visitor.isApiToken || isStaffCreateCartParams(params)) {
      return baseCart.create(params as CreateCartParams, options);
    }
    const cleanChannelId = requireId(params.sales_channel_id, "sales channel");
    rememberChannel(params.space_id, cleanChannelId);
    await visitor.ensureVisitorSession(params.space_id, { type: "checkout" });
    const { space_id, sales_channel_id: _salesChannelId, ...rest } = params;
    return selectionFor(space_id, rest.market_id).create(rest, options);
  }

  function updateCart(
    params: ClientUpdateCartParams & ({ token: string | null } | { market_id: string }),
    options?: RequestOptions,
  ): Promise<ClientCart>;
  function updateCart(params: UpdateCartParams, options?: RequestOptions): Promise<Cart>;
  function updateCart(params: UpdateCartParams | ClientUpdateCartParams, options?: RequestOptions): Promise<Cart | ClientCart> {
    if (
      visitor.isApiToken ||
      isStaffUpdateCartParams(params) ||
      isStaffCartOperation(params.space_id, params.id, params)
    ) {
      return baseCart.update(params as UpdateCartParams, options);
    }
    const { space_id, id, token, market_id } = params;
    return cartMutation<Cart>(
      { space_id, id, token, market_id },
      null,
      () => clientCartUpdateBody(params),
      options,
    );
  }

  function addProductItem(
    params: ClientAddCartProductParams & ({ token: string | null } | { market_id: string }),
    options?: RequestOptions,
  ): Promise<ClientCart>;
  function addProductItem(params: AddCartProductParams, options?: RequestOptions): Promise<Cart>;
  async function addProductItem(
    params: AddCartProductParams | ClientAddCartProductParams,
    options?: RequestOptions,
  ): Promise<Cart | ClientCart> {
    if (visitor.isApiToken || (isStaffCartOperation(params.space_id, params.id, params) && !("market_id" in params))) {
      return baseCart.addProduct(params, options);
    }
    requireId(params.product.id, "cart line");
    return cartMutation<Cart>(
      params,
      "product-items",
      () => ({ expected_updated_at: params.expected_updated_at, product: params.product }),
      options,
    );
  }

  function addBookingItem(
    params: ClientAddCartBookingParams & ({ token: string | null } | { market_id: string }),
    options?: RequestOptions,
  ): Promise<ClientCart>;
  function addBookingItem(params: AddCartBookingParams, options?: RequestOptions): Promise<Cart>;
  async function addBookingItem(
    params: AddCartBookingParams | ClientAddCartBookingParams,
    options?: RequestOptions,
  ): Promise<Cart | ClientCart> {
    if (
      visitor.isApiToken ||
      ("allow_overbook" in params.booking && params.booking.allow_overbook !== undefined) ||
      (isStaffCartOperation(params.space_id, params.id, params) && !("market_id" in params))
    ) {
      return baseCart.addBooking(params, options);
    }
    requireId(params.booking.id, "cart line");
    return cartMutation<Cart>(
      params,
      "booking-items",
      () => ({ expected_updated_at: params.expected_updated_at, booking: clientCartBooking(params.booking) }),
      options,
    );
  }

  function addSubscriptionItem(
    params: ClientAddCartSubscriptionParams & ({ token: string | null } | { market_id: string }),
    options?: RequestOptions,
  ): Promise<ClientCart>;
  function addSubscriptionItem(params: AddCartSubscriptionParams, options?: RequestOptions): Promise<Cart>;
  async function addSubscriptionItem(
    params: AddCartSubscriptionParams | ClientAddCartSubscriptionParams,
    options?: RequestOptions,
  ): Promise<Cart | ClientCart> {
    if (
      visitor.isApiToken ||
      params.subscription.start.type === "amend" ||
      (isStaffCartOperation(params.space_id, params.id, params) && !("market_id" in params))
    ) {
      return baseCart.addSubscription(params, options);
    }
    requireId(params.subscription.id, "cart line");
    return cartMutation<Cart>(
      params,
      "subscription-items",
      () => ({ expected_updated_at: params.expected_updated_at, subscription: clientCartSubscription(params.subscription) }),
      options,
    );
  }

  function removeCartItem(
    params: ClientRemoveCartItemParams & ({ token: string | null } | { market_id: string }),
    options?: RequestOptions,
  ): Promise<ClientCart>;
  function removeCartItem(params: RemoveCartItemParams, options?: RequestOptions): Promise<Cart>;
  function removeCartItem(
    params: RemoveCartItemParams | ClientRemoveCartItemParams,
    options?: RequestOptions,
  ): Promise<Cart | ClientCart> {
    if (visitor.isApiToken || (isStaffCartOperation(params.space_id, params.id, params) && !("market_id" in params))) {
      return baseCart.removeItem(params, options);
    }
    return cartMutation<Cart>(
      params,
      "items/remove",
      () => ({ expected_updated_at: params.expected_updated_at, line_item_id: params.line_item_id }),
      options,
    );
  }

  function clearCart(
    params: ClientClearCartParams & ({ token: string | null } | { market_id: string }),
    options?: RequestOptions,
  ): Promise<ClientCart>;
  function clearCart(params: ClearCartParams, options?: RequestOptions): Promise<Cart>;
  function clearCart(params: ClearCartParams | ClientClearCartParams, options?: RequestOptions): Promise<Cart | ClientCart> {
    if (visitor.isApiToken || (isStaffCartOperation(params.space_id, params.id, params) && !("market_id" in params))) {
      return baseCart.clear(params, options);
    }
    return cartMutation<Cart>(
      params,
      "clear",
      () => ({ expected_updated_at: params.expected_updated_at }),
      options,
    );
  }

  function selectCartShippingMethod(
    params: ClientSelectCartShippingMethodParams & ({ token: string | null } | { market_id: string }),
    options?: RequestOptions,
  ): Promise<ClientCart>;
  function selectCartShippingMethod(params: SelectCartShippingMethodParams, options?: RequestOptions): Promise<Cart>;
  function selectCartShippingMethod(
    params: SelectCartShippingMethodParams | ClientSelectCartShippingMethodParams,
    options?: RequestOptions,
  ): Promise<Cart | ClientCart> {
    if (visitor.isApiToken || (isStaffCartOperation(params.space_id, params.id, params) && !("market_id" in params))) {
      return baseCart.selectShippingMethod(params, options);
    }
    return cartMutation<Cart>(
      params,
      "shipping-method",
      () => ({ expected_updated_at: params.expected_updated_at, shipping_method_id: params.shipping_method_id }),
      options,
    );
  }

  function setCartFutureDeliveries(params: SetCartFutureDeliveriesParams, options?: RequestOptions): Promise<Cart>;
  function setCartFutureDeliveries(params: ClientSetCartFutureDeliveriesParams, options?: RequestOptions): Promise<ClientCart>;
  function setCartFutureDeliveries(
    params: SetCartFutureDeliveriesParams | ClientSetCartFutureDeliveriesParams,
    options?: RequestOptions,
  ): Promise<Cart | ClientCart> {
    if (visitor.isApiToken || (isStaffCartOperation(params.space_id, params.id, params) && !("market_id" in params))) {
      return baseCart.setFutureDeliveries(params, options);
    }
    const target: ClientSetCartFutureDeliveriesParams = params;
    return visitor.ensureVisitorSession(target.space_id, { type: "checkout" }).then(() =>
      withCartMutation(keptCheckoutScopes(target.space_id), { type: "cart", cart_id: target.id }, async () => {
        const updated = await httpClient.put<Cart>(
          `${cartPath(target.space_id, target.id)}/future-deliveries`,
          { expected_updated_at: target.expected_updated_at, subscriptions: target.subscriptions },
          mergeQuery(
            cartTokenOptions(options, cartToken(target)),
            cartScopeQuery(target.space_id, target.id, { market_id: target.market_id }, options),
          ),
        );
        rememberCart(target.space_id, updated);
        return updated;
      }, checkoutViewer(target.space_id)),
    );
  }

  function quoteCartFutureDeliveries(
    params: QuoteCartFutureDeliveriesParams,
    options?: RequestOptions,
  ): Promise<SubscriptionDeliveryOffers[]>;
  function quoteCartFutureDeliveries(
    params: ClientQuoteCartFutureDeliveriesParams,
    options?: RequestOptions,
  ): Promise<SubscriptionDeliveryOffers[]>;
  async function quoteCartFutureDeliveries(
    params: QuoteCartFutureDeliveriesParams | ClientQuoteCartFutureDeliveriesParams,
    options?: RequestOptions,
  ): Promise<SubscriptionDeliveryOffers[]> {
    if (visitor.isApiToken || (isStaffCartOperation(params.space_id, params.id, params) && !("market_id" in params) && typeof params.language === "string")) {
      return baseCart.quoteFutureDeliveries(params as QuoteCartFutureDeliveriesParams, options);
    }
    const target: ClientQuoteCartFutureDeliveriesParams = params;
    await visitor.ensureVisitorSession(target.space_id, { type: "checkout" });
    const bound = storeCartScopes.get(cartApi);
    const isStore = bound?.spaceId === target.space_id;
    const scopeQuery = isStore
      ? cartScopeQuery(target.space_id, target.id, { market_id: target.market_id, language: target.language }, options)
      : stripUndefinedQuery({
          ...(target.market_id !== undefined ? { market_id: target.market_id } : {}),
          ...(marketsByCart.get(`${target.space_id}:${target.id}`) !== undefined
            ? { market_id: target.market_id ?? marketsByCart.get(`${target.space_id}:${target.id}`) }
            : {}),
        });
    return httpClient.post<SubscriptionDeliveryOffers[]>(
      `${cartPath(target.space_id, target.id)}/future-delivery-quote`,
      { language: target.language, subscriptions: target.subscriptions },
      mergeQuery(cartTokenOptions(options, cartToken(target)), scopeQuery),
    );
  }

  function quoteCart(params: QuoteCartParams, options?: RequestOptions): Promise<CartQuote>;
  function quoteCart(params: ClientQuoteCartParams, options?: RequestOptions): Promise<ClientCartQuote>;
  async function quoteCart(
    params: QuoteCartParams | ClientQuoteCartParams,
    options?: RequestOptions,
  ): Promise<CartQuote | ClientCartQuote> {
    if (visitor.isApiToken || (isStaffCartOperation(params.space_id, params.id, params) && !("market_id" in params) && typeof params.language === "string")) {
      return baseCart.quote(params as QuoteCartParams, options);
    }
    const target: ClientQuoteCartParams = params;
    await visitor.ensureVisitorSession(target.space_id, { type: "checkout" });
    const bound = storeCartScopes.get(cartApi);
    const isStore = bound?.spaceId === target.space_id;
    const scopeQuery = isStore
      ? cartScopeQuery(target.space_id, target.id, { market_id: target.market_id, language: target.language }, options)
      : stripUndefinedQuery({
          ...(target.market_id !== undefined ? { market_id: target.market_id } : {}),
          ...(marketsByCart.get(`${target.space_id}:${target.id}`) !== undefined
            ? { market_id: target.market_id ?? marketsByCart.get(`${target.space_id}:${target.id}`) }
            : {}),
        });
    return httpClient.post<CartQuote>(
      `${cartPath(target.space_id, target.id)}/quote`,
      stripUndefinedQuery({
        ...(isStore ? {} : { language: target.language }),
        contact_email: target.contact_email,
        contact_phone: target.contact_phone,
      }),
      mergeQuery(cartTokenOptions(options, cartToken(target)), scopeQuery),
    );
  }

  function checkoutVisitorOrStaffCart(params: CheckoutCartParams, options?: RequestOptions): Promise<CheckoutAcceptance>;
  function checkoutVisitorOrStaffCart(
    params: ClientCheckoutCartRequest,
    options?: RequestOptions,
  ): Promise<ClientCheckoutAcceptance>;
  async function checkoutVisitorOrStaffCart(
    params: CheckoutCartParams | ClientCheckoutCartRequest,
    options?: RequestOptions,
  ): Promise<CheckoutAcceptance | ClientCheckoutAcceptance> {
    if (visitor.isApiToken || "cashier_name" in params) {
      const { space_id, token: _token, scope: _scope, ...rest } = params as ClientCheckoutCartRequest & CheckoutCartParams;
      try {
        return await baseCart.checkout({ space_id, ...(rest as Omit<CheckoutCartParams, "space_id">) }, options);
      } catch (error) {
        throw cartCheckoutPresentationChanged(error);
      }
    }
    const { space_id, token: _token, scope, ...rest } = params as ClientCheckoutCartRequest;
    requireTenantId(space_id);
    if (
      ("order_id" in rest && rest.order_id === undefined) ||
      ("order_token" in rest && rest.order_token === undefined) ||
      (rest.order_id !== undefined) !== (rest.order_token !== undefined)
    ) {
      throw new TypeError("Resuming a cart checkout requires both its order_id and order_token");
    }
    cartCheckoutRequest(
      rest.order_id !== undefined && rest.order_token !== undefined
        ? rest
        : { ...rest, order_id: "00000000-0000-4000-8000-000000000000", order_token: createOrderToken() },
    );
    await visitor.ensureVisitorSession(space_id, { type: "checkout" });
    const transport = checkoutTransportFor(space_id, cartScopeQuery(space_id, rest.cart_id, { language: rest.language }, options));
    const scopes = keptCheckoutScopes(space_id);
    const tokenScope = checkoutScope(space_id);
    if (rest.order_id !== undefined && rest.order_token !== undefined) {
      const result = await checkoutCart(rest as CartCheckoutRequest, transport, options);
      return result;
    }
    const market = rest.market_id ?? storeCartScopes.get(cartApi)?.marketId() ?? null;
    const slot = scope ? cartScopeKey(scope, market) : null;
    return checkoutCartWithAppIds(
      scopes,
      tokenScope,
      slot,
      rest,
      { appId: (label) => visitor.flows.appId(label), appOrderToken: () => visitor.appOrderToken() },
      transport,
      options,
      checkoutViewer(space_id),
    );
  }

  function reviewCart(params: ReviewCartParams, options?: RequestOptions): Promise<CartReview>;
  function reviewCart(params: ClientReviewCartParams, options?: RequestOptions): Promise<CartReview>;
  async function reviewCart(params: ReviewCartParams | ClientReviewCartParams, options?: RequestOptions): Promise<CartReview> {
    if (visitor.isApiToken || (isStaffCartOperation(params.space_id, params.id, params) && !("market_id" in params))) {
      return baseCart.review(params, options);
    }
    const target: ClientReviewCartParams = params;
    await visitor.ensureVisitorSession(target.space_id, { type: "checkout" });
    return httpClient.post<CartReview>(
      `${cartPath(target.space_id, target.id)}/confirmation/review`,
      {
        expected_updated_at: target.expected_updated_at,
        presentation_digest: target.presentation_digest,
        language: target.language,
        phone: target.phone,
        email: target.email,
      },
      mergeQuery(
        cartTokenOptions(options, cartToken(target)),
        cartScopeQuery(target.space_id, target.id, { market_id: target.market_id, language: target.language }, options),
      ),
    );
  }

  function issueCartChallenge(params: IssueCartChallengeParams, options?: RequestOptions): Promise<CartConfirmation>;
  function issueCartChallenge(params: ClientIssueCartChallengeParams, options?: RequestOptions): Promise<CartConfirmation>;
  async function issueCartChallenge(
    params: IssueCartChallengeParams | ClientIssueCartChallengeParams,
    options?: RequestOptions,
  ): Promise<CartConfirmation> {
    if (visitor.isApiToken || (isStaffCartOperation(params.space_id, params.id, params) && !("market_id" in params))) {
      return baseCart.issueChallenge(params, options);
    }
    const target: ClientIssueCartChallengeParams = params;
    requireId(target.confirmation_id, "cart confirmation");
    await visitor.ensureVisitorSession(target.space_id, { type: "checkout" });
    return httpClient.post<CartConfirmation>(
      `${cartPath(target.space_id, target.id)}/confirmation/challenges`,
      {
        confirmation_id: target.confirmation_id,
        method: target.method,
        language: target.language,
      },
      mergeQuery(
        cartTokenOptions(options, cartToken(target)),
        cartScopeQuery(target.space_id, target.id, { market_id: target.market_id, language: target.language }, options),
      ),
    );
  }

  const cartApi = {
    find: baseCart.find,
    async getOrder(params: GetCartOrderParams, options?: RequestOptions): Promise<Order | null> {
      if ("token" in params && (params as { token?: unknown }).token !== undefined) {
        throw new TypeError("Reading a cart's order takes no cart token");
      }
      return baseCart.getOrder(params, cartTokenOptions(options, null));
    },
    quotePurchase: baseCart.quotePurchase,
    offer: baseCart.offer,
    checkoutOnAccount: baseCart.checkoutOnAccount,

    async getCurrent(params: ClientGetCurrentCartParams, options?: RequestOptions): Promise<ClientCart | null> {
      if (visitor.isApiToken) {
        const { space_id, ...query } = params;
        return httpClient.get<ClientCart | null>(tenantPath(space_id, "carts/current"), { ...options, params: query });
      }
      if (!visitor.hasSession()) return null;
      const cleanChannelId = requireId(params.sales_channel_id, "sales channel");
      rememberChannel(params.space_id, cleanChannelId);
      const found = await selectionFor(params.space_id, params.market_id).current({ buyer: params.buyer }, options);
      if (found) rememberCart(params.space_id, found, cleanChannelId);
      return found;
    },

    forget(params: { space_id: string; market_id?: string; buyer?: ClientGetCurrentCartParams["buyer"] }): void {
      selectionFor(params.space_id, params.market_id).forget({ buyer: params.buyer });
    },

    get: getCart,
    create: createCart,

    async reorder(params: ClientReorderParams, options?: RequestOptions): Promise<ClientReorderedCart> {
      if (visitor.isApiToken) {
        const { space_id, ...body } = params;
        return httpClient.post<ClientReorderedCart>(tenantPath(space_id, "carts/reorder"), body, options);
      }
      const cleanChannelId = requireId(params.sales_channel_id, "sales channel");
      rememberChannel(params.space_id, cleanChannelId);
      await visitor.ensureVisitorSession(params.space_id, { type: "checkout" });
      const { space_id, sales_channel_id: _salesChannelId, ...rest } = params;
      return selectionFor(space_id, rest.market_id).reorder(rest, options);
    },

    update: updateCart,
    addProduct: addProductItem,
    addBooking: addBookingItem,
    addSubscription: addSubscriptionItem,
    removeItem: removeCartItem,
    clear: clearCart,
    selectShippingMethod: selectCartShippingMethod,
    setFutureDeliveries: setCartFutureDeliveries,
    quoteFutureDeliveries: quoteCartFutureDeliveries,
    quote: quoteCart,
    checkout: checkoutVisitorOrStaffCart,

    async retainCheckout(params: ClientCheckoutCartRequest): Promise<CartCheckoutRequest> {
      const { space_id, token: _token, scope, ...rest } = params as ClientCheckoutCartRequest;
      requireTenantId(space_id);
      if (
        ("order_id" in rest && rest.order_id === undefined) ||
        ("order_token" in rest && rest.order_token === undefined) ||
        (rest.order_id !== undefined) !== (rest.order_token !== undefined)
      ) {
        throw new TypeError("Resuming a cart checkout requires both its order_id and order_token");
      }
      const scopes = keptCheckoutScopes(space_id);
      const market = rest.market_id ?? storeCartScopes.get(cartApi)?.marketId() ?? null;
      const slot = scope ? cartScopeKey(scope, market) : null;
      return retainCartCheckout(
        scopes,
        checkoutScope(space_id),
        slot,
        {
          ...rest,
          order_id: rest.order_id ?? visitor.flows.appId("order"),
          order_token: rest.order_token ?? visitor.appOrderToken(),
        },
        checkoutViewer(space_id),
      );
    },

    pendingCheckout(params: ClientKeptCheckoutParams): Promise<CartCheckoutRequest | null> {
      const market = params.market_id ?? storeCartScopes.get(cartApi)?.marketId() ?? null;
      const slot = params.scope ? cartScopeKey(params.scope, market) : null;
      return pendingCartCheckout(keptCheckoutScopes(params.space_id), slot, checkoutViewer(params.space_id));
    },

    async recoverCheckout(
      params: ClientKeptCheckoutParams,
      options?: RequestOptions,
    ): Promise<ClientCheckoutAcceptance | null> {
      await visitor.ensureVisitorSession(params.space_id, { type: "checkout" });
      const market = params.market_id ?? storeCartScopes.get(cartApi)?.marketId() ?? null;
      const slot = params.scope ? cartScopeKey(params.scope, market) : null;
      const transport = checkoutTransportFor(params.space_id, { market_id: params.market_id, language: options?.locale });
      return recoverCartCheckout(keptCheckoutScopes(params.space_id), slot, transport, options, checkoutViewer(params.space_id));
    },

    async precheck(params: ClientPrecheckCartParams, options?: RequestOptions): Promise<CartConfirmation> {
      await visitor.ensureVisitorSession(params.space_id, { type: "checkout" });
      return httpClient.post<CartConfirmation>(
        `${cartPath(params.space_id, params.id)}/confirmation/precheck`,
        {
          phone: params.phone,
          email: params.email,
        },
        mergeQuery(
          cartTokenOptions(options, cartToken(params)),
          cartScopeQuery(params.space_id, params.id, { market_id: params.market_id }, options),
        ),
      );
    },

    review: reviewCart,
    issueChallenge: issueCartChallenge,

    async proveCode(params: ClientProveCartCodeParams, options?: RequestOptions): Promise<CartConfirmation> {
      if (visitor.isApiToken) {
        return baseCart.proveCode(params, options);
      }
      requireId(params.confirmation_id, "cart confirmation");
      await visitor.ensureVisitorSession(params.space_id, { type: "checkout" });
      return httpClient.post<CartConfirmation>(
        `${cartPath(params.space_id, params.id)}/confirmation/code`,
        {
          confirmation_id: params.confirmation_id,
          code: params.code,
          continuation: params.continuation,
        },
        mergeQuery(
          cartTokenOptions(options, cartToken(params)),
          cartScopeQuery(params.space_id, params.id, { market_id: params.market_id }, options),
        ),
      );
    },

    previewLink(params: ClientPreviewCartLinkParams, options?: RequestOptions): Promise<CartLinkPreview> {
      return visitor.publicHttpClient.get<CartLinkPreview>(
        tenantPath(params.space_id, `carts/links/${segment(params.token)}`),
        {
          ...options,
          params: stripUndefinedQuery({
            sales_channel_id: requireId(params.sales_channel_id, "sales channel"),
            market_id: params.market_id,
            language: params.language,
          }),
        },
      );
    },

    async acceptLink(params: ClientAcceptCartLinkParams, options?: RequestOptions): Promise<CartLinkAcceptance> {
      requireId(params.order_id, "order");
      if (!isOrderToken(params.order_token)) throw new TypeError("A canonical order token is required");
      await visitor.ensureVisitorSession(params.space_id, { type: "checkout" });
      const { space_id, token } = params;
      try {
        return await httpClient.post<CartLinkAcceptance>(
          tenantPath(space_id, `carts/links/${segment(token)}/accept`),
          {
            continuation: params.continuation,
            order_id: params.order_id,
            order_token: params.order_token,
            expected_updated_at: params.expected_updated_at,
            presentation_digest: params.presentation_digest,
            language: params.language,
            payment: params.payment,
          },
          mergeQuery(
            cartTokenOptions(options, null),
            stripUndefinedQuery({
              sales_channel_id: requireId(params.sales_channel_id, "sales channel"),
              market_id: params.market_id,
              language: params.language,
            }),
          ),
        );
      } catch (error) {
        throw cartCheckoutPresentationChanged(error);
      }
    },

    async joinFreeSubscription(
      params: ClientJoinFreeSubscriptionParams,
      options?: RequestOptions,
    ): Promise<JoinFreeSubscriptionResult> {
      return joinFreeSubscription(
        freeJoinDepsFor(params.space_id, params.sales_channel_id, params.market_id),
        params,
        options,
      );
    },

    recordSignInMerge(spaceId: string, fromIdentityId: string | null, toIdentityId: string): void {
      selectionFor(spaceId).signedIn(fromIdentityId, toIdentityId);
    },
  };

  return cartApi;
}

export type VisitorCartApi = ReturnType<typeof createVisitorCartApi>;
export type { Cart };
