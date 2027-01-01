import { createCartApi } from "../api/cart";
import { createAccessOfferingApi } from "../api/accessOffering";
import { spacePath, spaceRecordPath } from "../api/paths";
import type { ApiConfig, StorefrontFlowContext } from "./clientTypes";
import {
  cartCheckoutPresentationChanged,
  cartCheckoutRequest,
  availableLocalStorage,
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
  AddCartLineParams,
  Cart,
  CartLineInput,
  CartQuote,
  CheckoutAcceptance,
  CheckoutCartParams,
  ClearCartParams,
  StorefrontAddCartLineParams,
  StorefrontCart,
  FindStorefrontCartOffersParams,
  StorefrontCartQuote,
  StorefrontCheckoutAcceptance,
  StorefrontClearCartParams,
  StorefrontCreateCartParams,
  StorefrontCreatedCart,
  StorefrontCurrentCartParams,
  StorefrontFindOpenCartsParams,
  StorefrontGetCartParams,
  StorefrontGetCurrentCartParams,
  StorefrontKeptCheckoutParams,
  StorefrontOpenCarts,
  StorefrontQuoteCartFutureDeliveriesParams,
  StorefrontQuoteCartParams,
  StorefrontRemoveCartLineParams,
  StorefrontReorderParams,
  StorefrontReorderedCart,
  StorefrontSelectCartShippingMethodParams,
  StorefrontSetCartFutureDeliveriesParams,
  StorefrontUpdateCartParams,
  CreateCartParams,
  CreatedCart,
  GetCartOrderParams,
  GetCartParams,
  QuoteCartFutureDeliveriesParams,
  QuoteCartParams,
  RemoveCartLineParams,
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
  StorefrontAcceptCartLinkParams,
  StorefrontIssueCartCodeParams,
  StorefrontPrecheckCartParams,
  StorefrontPreviewCartLinkParams,
  StorefrontProveCartCodeParams,
  StorefrontReviewCartParams,
  IssueCartCodeParams,
  ReviewCartParams,
} from "../types/checkoutPolicy";
import type {
  StorefrontJoinFreeSubscriptionParams,
  JoinFreeSubscriptionResult,
} from "../types/subscription";
import type { CodeChannel, IdentityScope } from "../types/session";
import { cartTokenOptions, clientCartLine, clientCartUpdateBody } from "../utils/cartInputs";
import type { PaginatedResponse } from "../types/common";
import { checkKeys, checkText } from "../utils/indexQuery";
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
import { requireSpaceId } from "../utils/spaceTarget";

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
  | { type: "start_conversation" }
  | { type: "run_automation" }
  | { type: "track_action" };

export interface RequestStorefrontSignInCodeParams {
  space_id: string;
  identity_scope?: IdentityScope;
  session_id?: string;
  channel: CodeChannel;
  sms_only: boolean;
}

export interface VerifyStorefrontSignInCodeParams {
  space_id: string;
  code: string;
}

export interface EnterStorefrontSignInPinParams {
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

export type StorefrontCheckoutCartRequest = Omit<CartCheckoutRequest, "order_id" | "order_token"> & {
  order_id?: string;
  order_token?: string;
  space_id: string;
  token?: string | null;
  scope?: StorefrontCurrentCartParams;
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
  flows: StorefrontFlowContext;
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

function isStaffCreateCartParams(params: CreateCartParams | StorefrontCreateCartParams): params is CreateCartParams {
  return (
    ("identity_id" in params && params.identity_id !== undefined) ||
    "lines" in params ||
    "deliveries" in params ||
    "billing_address" in params ||
    "promotion_codes" in params
  );
}

function isStaffCartLine({ type }: CartLineInput): boolean {
  return (
    (type.type === "booking" && type.allow_overbook === true) ||
    (type.type === "subscription" && type.start.type === "amend")
  );
}

function isStaffUpdateCartParams(params: UpdateCartParams | StorefrontUpdateCartParams): params is UpdateCartParams {
  return Array.isArray(params.lines) && params.lines.some(isStaffCartLine);
}

export function createOrderTokenHelpers(
  apiConfig: ApiConfig,
  visitor: Pick<VisitorSessionDeps, "storage" | "ensureVisitorSession">,
) {
  function checkoutScope(spaceId: string): string {
    return `client:${requireSpaceId(spaceId)}`;
  }

  async function orderTokenSession(spaceId: string, options?: RequestOptions): Promise<void> {
    if (options?.order_token !== undefined) return;
    await visitor.ensureVisitorSession(spaceId, { type: "checkout" });
  }

  async function fromLink(params: OrderFromLinkParams, options?: RequestOptions): Promise<OrderFromLink> {
    const spaceId = requireSpaceId(params.space_id);
    requireId(params.id, "order");
    if (availableLocalStorage() === null) {
      throw new TypeError("order.fromLink keeps the order token in localStorage; call it in the browser");
    }
    const scope = checkoutScope(spaceId);
    const link = new URL(params.url);
    const fragment = new URLSearchParams(link.hash.slice(1));
    const tokens = fragment.getAll("order_token");
    const orderUrl = spaceRecordPath(spaceId, "orders", params.id);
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
    return availableLocalStorage() === null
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

  const cartPath = (spaceId: string, id: string) => spaceRecordPath(spaceId, "carts", id);
  const orderPath = (spaceId: string, id: string) => spaceRecordPath(spaceId, "orders", id);

  function checkoutScope(spaceId: string): string {
    return `client:${requireSpaceId(spaceId)}`;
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

  function rememberCart(spaceId: string, cart: StorefrontCart, salesChannelId?: string): void {
    const cleanSpaceId = requireSpaceId(spaceId);
    if (salesChannelId) channelsByCart.set(`${cleanSpaceId}:${cart.id}`, salesChannelId);
    const cleanChannelId = salesChannelId ?? cart.sales_channel_id;
    if (cleanChannelId) rememberChannel(cleanSpaceId, cleanChannelId);
    if (cart.sales_channel_id) channelsByCart.set(`${cleanSpaceId}:${cart.id}`, cart.sales_channel_id);
    if (cart.market_id) marketsByCart.set(`${cleanSpaceId}:${cart.id}`, cart.market_id);
  }

  function selectionFor(spaceId: string, explicitMarketId?: string | null) {
    const cleanSpaceId = requireSpaceId(spaceId);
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
      canFindOpen: () => Boolean(visitor.isAuthenticated?.()),
      market: () => market,
      marketId: async () => market,
    };
    const selection = createCartSelection(
      context,
      () => keptCheckoutScopes(cleanSpaceId),
      {
        get(params, options) {
          return httpClient.get<StorefrontCart>(
            cartPath(cleanSpaceId, params.id),
            cartTokenOptions(options, params.token),
          );
        },
        findOpen(options) {
          const bound = storeCartScopes.get(cartApi);
          const salesChannelId = bound?.spaceId === cleanSpaceId ? bound.salesChannelId : channelBySpace.get(cleanSpaceId);
          if (!salesChannelId) throw new CartError("not_ready", "Finding open carts needs a sales channel");
          const language = options?.locale ?? (bound?.spaceId === cleanSpaceId ? bound.language() : undefined);
          return baseCart.findOpen(
            {
              space_id: cleanSpaceId,
              sales_channel_id: salesChannelId,
              ...(market !== null ? { market_id: market } : {}),
              ...(language !== undefined ? { language } : {}),
            },
            cartTokenOptions(options, null) as TransportOptions<StorefrontOpenCarts>,
          );
        },
        async create(params, options) {
          const bound = storeCartScopes.get(cartApi);
          const salesChannelId = bound?.spaceId === cleanSpaceId ? bound.salesChannelId : channelBySpace.get(cleanSpaceId);
          if (!salesChannelId) throw new CartError("not_ready", "A cart needs a sales channel");
          const created = await httpClient.post<StorefrontCreatedCart>(
            spacePath(cleanSpaceId, "carts"),
            {
              id: params.id,
              party: params.party,
              market_id: params.market_id,
              place_of_sale: params.place_of_sale ?? { type: "none" },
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
          const reordered = await httpClient.post<StorefrontReorderedCart>(
            spacePath(cleanSpaceId, "carts/reorder"),
            {
              id: params.id,
              order_id: params.order_id,
              party: params.party,
              market_id: params.market_id,
              place_of_sale: params.place_of_sale ?? { type: "none" },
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

  function cartPlaceQuery(spaceId: string, cartId: string, marketId?: string): { sales_channel_id?: string; market_id?: string } {
    const bound = storeCartScopes.get(cartApi);
    const channel = rememberedChannel(spaceId, cartId);
    const market = marketId ?? (bound?.spaceId === spaceId ? bound.marketId() : marketsByCart.get(`${spaceId}:${cartId}`));
    return {
      ...(channel !== undefined ? { sales_channel_id: channel } : {}),
      ...(market !== undefined ? { market_id: market } : {}),
    };
  }

  function cartScopeQuery(
    spaceId: string,
    cartId: string,
    params: { market_id?: string; language?: string },
    options?: RequestOptions,
  ) {
    const bound = storeCartScopes.get(cartApi);
    const language = params.language ?? options?.locale ?? (bound?.spaceId === spaceId ? bound.language() : undefined);
    return stripUndefinedQuery({ ...cartPlaceQuery(spaceId, cartId, params.market_id), language });
  }

  function withCartOptions<T>(
    target: { space_id: string; id: string; token?: string | null; market_id?: string },
    options?: RequestOptions,
    scopeOverride?: Record<string, unknown>,
  ): TransportOptions<T> {
    return mergeQuery(
      cartTokenOptions(options, cartToken(target)),
      scopeOverride ?? cartScopeQuery(target.space_id, target.id, { market_id: target.market_id }, options),
    ) as TransportOptions<T>;
  }

  async function mutateCart<T>(
    target: { space_id: string; id: string; token?: string | null; market_id?: string },
    call: (requestOptions: TransportOptions<T>) => Promise<T>,
    options?: RequestOptions,
    scopeOverride?: Record<string, unknown>,
  ): Promise<T> {
    await visitor.ensureVisitorSession(target.space_id, { type: "checkout" });
    const run = async () => {
      const answer = await call(withCartOptions<T>(target, options, scopeOverride));
      if (isRecord(answer) && "lines" in answer) {
        rememberCart(target.space_id, answer as unknown as StorefrontCart);
      }
      return answer;
    };
    if (visitor.isApiToken) return run();
    return withCartMutation(keptCheckoutScopes(target.space_id), { type: "cart", cart_id: target.id }, run, checkoutViewer(target.space_id));
  }

  function checkoutTransportFor(
    spaceId: string,
    placeOf: (cartId: string) => { sales_channel_id?: string; market_id?: string },
  ): CartCheckoutTransport<CartCheckoutRequest> {
    const cleanSpaceId = requireSpaceId(spaceId);
    const scope = checkoutScope(cleanSpaceId);
    return {
      async post(request, options) {
        try {
          const { language, ...body } = request;
          const accepted = await httpClient.post<StorefrontCheckoutAcceptance>(
            spacePath(cleanSpaceId, "carts/accept"),
            body,
            mergeQuery(
              cartTokenOptions(options, selectionToken(cleanSpaceId, request.cart_id)),
              { ...placeOf(request.cart_id), language },
            ),
          );
          if (availableLocalStorage() !== null) {
            retainOrderToken(scope, request.order_id, request.order_token);
          }
          return accepted;
        } catch (error) {
          throw cartCheckoutPresentationChanged(error) as Error;
        }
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
        const slot = cartScopeKey({ party: params.party }, params.market_id ?? null);
        return withCartMutation(keptCheckoutScopes(spaceId), { type: "new_cart", slot }, async () => {
          const created = await httpClient.post<StorefrontCreatedCart>(
            spacePath(spaceId, "carts"),
            {
              id: params.id,
              party: params.party,
              market_id: params.market_id,
              place_of_sale: params.place_of_sale ?? { type: "none" },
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
      addLine: (params, options) =>
        mutateCart<Cart>(
          { space_id: spaceId, ...params },
          (requestOptions) =>
            baseCart.addLine(
              {
                space_id: spaceId,
                id: params.id,
                expected_updated_at: params.expected_updated_at,
                line: clientCartLine(params.line),
              },
              requestOptions,
            ),
          options,
          { sales_channel_id: cleanChannelId, market_id: marketId },
        ),
      quote: (params, options) =>
        baseCart.quote(
          { space_id: spaceId, id: params.id },
          mergeQuery(
            cartTokenOptions(options, selectionToken(spaceId, params.id)),
            stripUndefinedQuery({
              sales_channel_id: cleanChannelId,
              market_id: marketId,
              language: params.language,
            }),
          ) as TransportOptions<CartQuote>,
        ),
      accept: (request, options) =>
        checkoutTransportFor(spaceId, () => ({
          sales_channel_id: cleanChannelId,
          market_id: marketId,
        })).post(request, options),
      getOrder: (id, orderToken, options) =>
        httpClient.get<Order>(orderPath(spaceId, id), orderTokenOptions({ ...options, order_token: orderToken })),
    };
  }

  function isStaffCartOperation(spaceId: string, cartId: string, params: object): boolean {
    if (storeCartScopes.has(cartApi) || !(visitor.isAuthenticated?.() ?? false)) return false;
    if ("token" in params || "origin" in params || "identity_id" in params) return false;
    const cleanSpaceId = requireSpaceId(spaceId);
    if (selectionToken(cleanSpaceId, cartId) !== undefined) return false;
    if (channelsByCart.has(`${cleanSpaceId}:${cartId}`) || marketsByCart.has(`${cleanSpaceId}:${cartId}`)) {
      return false;
    }
    return true;
  }

  function quoteScopeQuery(target: { space_id: string; id: string; market_id?: string; language: string }) {
    const isStore = storeCartScopes.get(cartApi)?.spaceId === target.space_id;
    const place = cartPlaceQuery(target.space_id, target.id, target.market_id);
    return { isStore, scopeQuery: isStore ? { ...place, language: target.language } : place };
  }

  function getCart(params: StorefrontGetCartParams & { token: string | null }, options?: RequestOptions): Promise<StorefrontCart>;
  function getCart(params: GetCartParams, options?: RequestOptions): Promise<Cart>;
  async function getCart(params: GetCartParams | StorefrontGetCartParams, options?: RequestOptions): Promise<Cart | StorefrontCart> {
    if (visitor.isApiToken || isStaffCartOperation(params.space_id, params.id, params)) {
      return baseCart.get(params, options);
    }
    await visitor.ensureVisitorSession(params.space_id, { type: "checkout" });
    const loaded = await baseCart.get(
      { space_id: params.space_id, id: params.id },
      cartTokenOptions(options, cartToken(params)) as TransportOptions<Cart>,
    );
    rememberCart(params.space_id, loaded);
    return loaded;
  }

  function createCart(params: CreateCartParams, options?: RequestOptions): Promise<CreatedCart>;
  function createCart(params: StorefrontCreateCartParams, options?: RequestOptions): Promise<StorefrontCreatedCart>;
  async function createCart(
    params: CreateCartParams | StorefrontCreateCartParams,
    options?: RequestOptions,
  ): Promise<CreatedCart | StorefrontCreatedCart> {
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
    params: StorefrontUpdateCartParams & ({ token: string | null } | { market_id: string }),
    options?: RequestOptions,
  ): Promise<StorefrontCart>;
  function updateCart(params: UpdateCartParams, options?: RequestOptions): Promise<Cart>;
  function updateCart(params: UpdateCartParams | StorefrontUpdateCartParams, options?: RequestOptions): Promise<Cart | StorefrontCart> {
    if (
      visitor.isApiToken ||
      isStaffUpdateCartParams(params) ||
      isStaffCartOperation(params.space_id, params.id, params)
    ) {
      return baseCart.update(params as UpdateCartParams, options);
    }
    return mutateCart<Cart>(
      params,
      (requestOptions) =>
        baseCart.update(
          { space_id: params.space_id, id: params.id, ...clientCartUpdateBody(params) } as UpdateCartParams,
          requestOptions,
        ),
      options,
    );
  }

  function addCartLine(
    params: StorefrontAddCartLineParams & ({ token: string | null } | { market_id: string }),
    options?: RequestOptions,
  ): Promise<StorefrontCart>;
  function addCartLine(params: AddCartLineParams, options?: RequestOptions): Promise<Cart>;
  async function addCartLine(
    params: AddCartLineParams | StorefrontAddCartLineParams,
    options?: RequestOptions,
  ): Promise<Cart | StorefrontCart> {
    if (
      visitor.isApiToken ||
      isStaffCartLine(params.line) ||
      (isStaffCartOperation(params.space_id, params.id, params) && !("market_id" in params))
    ) {
      return baseCart.addLine(params, options);
    }
    return mutateCart<Cart>(
      params,
      (requestOptions) =>
        baseCart.addLine(
          {
            space_id: params.space_id,
            id: params.id,
            expected_updated_at: params.expected_updated_at,
            line: clientCartLine(params.line),
          },
          requestOptions,
        ),
      options,
    );
  }

  function removeCartLine(
    params: StorefrontRemoveCartLineParams & ({ token: string | null } | { market_id: string }),
    options?: RequestOptions,
  ): Promise<StorefrontCart>;
  function removeCartLine(params: RemoveCartLineParams, options?: RequestOptions): Promise<Cart>;
  function removeCartLine(
    params: RemoveCartLineParams | StorefrontRemoveCartLineParams,
    options?: RequestOptions,
  ): Promise<Cart | StorefrontCart> {
    if (visitor.isApiToken || (isStaffCartOperation(params.space_id, params.id, params) && !("market_id" in params))) {
      return baseCart.removeLine(params, options);
    }
    return mutateCart<Cart>(params, (requestOptions) => baseCart.removeLine(params, requestOptions), options);
  }

  function clearCart(
    params: StorefrontClearCartParams & ({ token: string | null } | { market_id: string }),
    options?: RequestOptions,
  ): Promise<StorefrontCart>;
  function clearCart(params: ClearCartParams, options?: RequestOptions): Promise<Cart>;
  function clearCart(params: ClearCartParams | StorefrontClearCartParams, options?: RequestOptions): Promise<Cart | StorefrontCart> {
    if (visitor.isApiToken || (isStaffCartOperation(params.space_id, params.id, params) && !("market_id" in params))) {
      return baseCart.clear(params, options);
    }
    return mutateCart<Cart>(params, (requestOptions) => baseCart.clear(params, requestOptions), options);
  }

  function selectCartShippingMethod(
    params: StorefrontSelectCartShippingMethodParams & ({ token: string | null } | { market_id: string }),
    options?: RequestOptions,
  ): Promise<StorefrontCart>;
  function selectCartShippingMethod(params: SelectCartShippingMethodParams, options?: RequestOptions): Promise<Cart>;
  function selectCartShippingMethod(
    params: SelectCartShippingMethodParams | StorefrontSelectCartShippingMethodParams,
    options?: RequestOptions,
  ): Promise<Cart | StorefrontCart> {
    if (visitor.isApiToken || (isStaffCartOperation(params.space_id, params.id, params) && !("market_id" in params))) {
      return baseCart.selectShippingMethod(params, options);
    }
    return mutateCart<Cart>(params, (requestOptions) => baseCart.selectShippingMethod(params, requestOptions), options);
  }

  function setCartFutureDeliveries(params: SetCartFutureDeliveriesParams, options?: RequestOptions): Promise<Cart>;
  function setCartFutureDeliveries(params: StorefrontSetCartFutureDeliveriesParams, options?: RequestOptions): Promise<StorefrontCart>;
  function setCartFutureDeliveries(
    params: SetCartFutureDeliveriesParams | StorefrontSetCartFutureDeliveriesParams,
    options?: RequestOptions,
  ): Promise<Cart | StorefrontCart> {
    if (visitor.isApiToken || (isStaffCartOperation(params.space_id, params.id, params) && !("market_id" in params))) {
      return baseCart.setFutureDeliveries(params, options);
    }
    return mutateCart<Cart>(params, (requestOptions) => baseCart.setFutureDeliveries(params, requestOptions), options);
  }

  function quoteCartFutureDeliveries(
    params: QuoteCartFutureDeliveriesParams,
    options?: RequestOptions,
  ): Promise<SubscriptionDeliveryOffers[]>;
  function quoteCartFutureDeliveries(
    params: StorefrontQuoteCartFutureDeliveriesParams,
    options?: RequestOptions,
  ): Promise<SubscriptionDeliveryOffers[]>;
  async function quoteCartFutureDeliveries(
    params: QuoteCartFutureDeliveriesParams | StorefrontQuoteCartFutureDeliveriesParams,
    options?: RequestOptions,
  ): Promise<SubscriptionDeliveryOffers[]> {
    if (visitor.isApiToken || (isStaffCartOperation(params.space_id, params.id, params) && !("market_id" in params))) {
      return baseCart.quoteFutureDeliveries(params, options);
    }
    const target: StorefrontQuoteCartFutureDeliveriesParams = params;
    await visitor.ensureVisitorSession(target.space_id, { type: "checkout" });
    const { isStore, scopeQuery } = quoteScopeQuery(target);
    return baseCart.quoteFutureDeliveries(
      {
        space_id: target.space_id,
        id: target.id,
        ...(isStore ? {} : { language: target.language }),
        subscriptions: target.subscriptions,
      },
      withCartOptions<SubscriptionDeliveryOffers[]>(target, options, scopeQuery),
    );
  }

  function quoteCart(params: QuoteCartParams, options?: RequestOptions): Promise<CartQuote>;
  function quoteCart(params: StorefrontQuoteCartParams, options?: RequestOptions): Promise<StorefrontCartQuote>;
  async function quoteCart(
    params: QuoteCartParams | StorefrontQuoteCartParams,
    options?: RequestOptions,
  ): Promise<CartQuote | StorefrontCartQuote> {
    if (visitor.isApiToken || (isStaffCartOperation(params.space_id, params.id, params) && !("market_id" in params))) {
      return baseCart.quote(params, options);
    }
    const target: StorefrontQuoteCartParams = params;
    await visitor.ensureVisitorSession(target.space_id, { type: "checkout" });
    const { isStore, scopeQuery } = quoteScopeQuery(target);
    return baseCart.quote(
      {
        space_id: target.space_id,
        id: target.id,
        ...(isStore ? {} : { language: target.language }),
        contact_email: target.contact_email,
        contact_phone: target.contact_phone,
      },
      withCartOptions<CartQuote>(target, options, scopeQuery),
    );
  }

  function checkoutVisitorOrStaffCart(params: CheckoutCartParams, options?: RequestOptions): Promise<CheckoutAcceptance>;
  function checkoutVisitorOrStaffCart(
    params: StorefrontCheckoutCartRequest,
    options?: RequestOptions,
  ): Promise<StorefrontCheckoutAcceptance>;
  async function checkoutVisitorOrStaffCart(
    params: CheckoutCartParams | StorefrontCheckoutCartRequest,
    options?: RequestOptions,
  ): Promise<CheckoutAcceptance | StorefrontCheckoutAcceptance> {
    if (visitor.isApiToken || "cashier_name" in params) {
      const { space_id, token: _token, scope: _scope, ...rest } = params as StorefrontCheckoutCartRequest & CheckoutCartParams;
      try {
        return await baseCart.checkout({ space_id, ...(rest as Omit<CheckoutCartParams, "space_id">) }, options);
      } catch (error) {
        throw cartCheckoutPresentationChanged(error);
      }
    }
    const { space_id, token: _token, scope, ...rest } = params as StorefrontCheckoutCartRequest;
    requireSpaceId(space_id);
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
    const transport = checkoutTransportFor(space_id, (cartId) => cartPlaceQuery(space_id, cartId, rest.market_id));
    const scopes = keptCheckoutScopes(space_id);
    const tokenScope = checkoutScope(space_id);
    if (rest.order_id !== undefined && rest.order_token !== undefined) {
      return checkoutCart(rest as CartCheckoutRequest, transport, options);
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
  function reviewCart(params: StorefrontReviewCartParams, options?: RequestOptions): Promise<CartReview>;
  function reviewCart(params: ReviewCartParams | StorefrontReviewCartParams, options?: RequestOptions): Promise<CartReview> {
    if (visitor.isApiToken || (isStaffCartOperation(params.space_id, params.id, params) && !("market_id" in params))) {
      return baseCart.review(params, options);
    }
    const target: StorefrontReviewCartParams = params;
    return baseCart.review(
      target,
      withCartOptions<CartReview>(
        target,
        options,
        cartScopeQuery(target.space_id, target.id, { market_id: target.market_id, language: target.language }, options),
      ),
    );
  }

  function issueCartCode(params: IssueCartCodeParams, options?: RequestOptions): Promise<CartConfirmation>;
  function issueCartCode(params: StorefrontIssueCartCodeParams, options?: RequestOptions): Promise<CartConfirmation>;
  function issueCartCode(
    params: IssueCartCodeParams | StorefrontIssueCartCodeParams,
    options?: RequestOptions,
  ): Promise<CartConfirmation> {
    if (visitor.isApiToken || (isStaffCartOperation(params.space_id, params.id, params) && !("market_id" in params))) {
      return baseCart.issueCode(params, options);
    }
    const target: StorefrontIssueCartCodeParams = params;
    requireId(target.confirmation_id, "cart confirmation");
    return baseCart.issueCode(
      target,
      withCartOptions<CartConfirmation>(
        target,
        options,
        cartScopeQuery(target.space_id, target.id, { market_id: target.market_id, language: target.language }, options),
      ),
    );
  }

  const cartApi = {
    find: baseCart.find,
    async findOffers(params: FindStorefrontCartOffersParams, options?: RequestOptions): Promise<PaginatedResponse<StorefrontCart>> {
      checkKeys(params, ["space_id", "company_id", "company_location_id", "limit", "cursor"]);
      const { space_id, company_id, company_location_id, limit, cursor } = params;
      if ((company_id === undefined) === (company_location_id === undefined)) {
        throw new TypeError("Name one company or company location to list offers");
      }
      requireId(company_id ?? company_location_id, "offer buyer");
      if (limit !== undefined && (!Number.isSafeInteger(limit) || limit < 1)) {
        throw new TypeError("An offer page limit must be a positive safe integer");
      }
      if (cursor != null) checkText(cursor);
      const binding = storeCartScopes.get(cartApi);
      const store = binding?.spaceId === space_id ? binding : undefined;
      return httpClient.get<PaginatedResponse<StorefrontCart>>(spacePath(space_id, "carts/offers"), {
        ...cartTokenOptions(options, null),
        params: stripUndefinedQuery({
          company_id, company_location_id, limit, cursor,
          sales_channel_id: store?.salesChannelId,
          market_id: store?.marketId(),
          language: options?.locale ?? store?.language(),
        }),
      });
    },
    async getOrder(params: GetCartOrderParams, options?: RequestOptions): Promise<Order | null> {
      if ("token" in params && (params as { token?: unknown }).token !== undefined) {
        throw new TypeError("Reading a cart's order takes no cart token");
      }
      return baseCart.getOrder(params, cartTokenOptions(options, null));
    },
    quotePurchase: baseCart.quotePurchase,
    offer: baseCart.offer,
    setDiscount: baseCart.setDiscount,
    checkoutOnAccount: baseCart.checkoutOnAccount,

    async findOpen(params: StorefrontFindOpenCartsParams, options?: RequestOptions): Promise<StorefrontOpenCarts> {
      const cleanChannelId = requireId(params.sales_channel_id, "sales channel");
      rememberChannel(params.space_id, cleanChannelId);
      if (!visitor.isApiToken && !visitor.hasSession()) return { carts: [] };
      const open = await baseCart.findOpen(
        params,
        cartTokenOptions(options, null) as TransportOptions<StorefrontOpenCarts>,
      );
      for (const cart of open.carts) rememberCart(params.space_id, cart, cleanChannelId);
      return open;
    },

    async getCurrent(params: StorefrontGetCurrentCartParams, options?: RequestOptions): Promise<StorefrontCart | null> {
      if (visitor.isApiToken) {
        throw new TypeError("An API token has no current cart; read carts by id or with cart.find");
      }
      if (!visitor.hasSession()) return null;
      const cleanChannelId = requireId(params.sales_channel_id, "sales channel");
      rememberChannel(params.space_id, cleanChannelId);
      const found = await selectionFor(params.space_id, params.market_id).current({ party: params.party }, options);
      if (found) rememberCart(params.space_id, found, cleanChannelId);
      return found;
    },

    forget(params: { space_id: string; market_id?: string; party?: StorefrontGetCurrentCartParams["party"] }): void {
      selectionFor(params.space_id, params.market_id).forget({ party: params.party });
    },

    get: getCart,
    create: createCart,

    async reorder(params: StorefrontReorderParams, options?: RequestOptions): Promise<StorefrontReorderedCart> {
      if (visitor.isApiToken) {
        const { space_id, sales_channel_id, language, ...body } = params;
        return httpClient.post<StorefrontReorderedCart>(
          spacePath(space_id, "carts/reorder"),
          { ...body, place_of_sale: body.place_of_sale ?? { type: "none" } },
          mergeQuery(options, stripUndefinedQuery({ sales_channel_id, market_id: body.market_id, language })),
        );
      }
      const cleanChannelId = requireId(params.sales_channel_id, "sales channel");
      rememberChannel(params.space_id, cleanChannelId);
      await visitor.ensureVisitorSession(params.space_id, { type: "checkout" });
      const { space_id, sales_channel_id: _salesChannelId, ...rest } = params;
      return selectionFor(space_id, rest.market_id).reorder(rest, options);
    },

    update: updateCart,
    addLine: addCartLine,
    removeLine: removeCartLine,
    clear: clearCart,
    selectShippingMethod: selectCartShippingMethod,
    setFutureDeliveries: setCartFutureDeliveries,
    quoteFutureDeliveries: quoteCartFutureDeliveries,
    quote: quoteCart,
    checkout: checkoutVisitorOrStaffCart,

    async retainCheckout(params: StorefrontCheckoutCartRequest): Promise<CartCheckoutRequest> {
      const { space_id, token: _token, scope, ...rest } = params as StorefrontCheckoutCartRequest;
      requireSpaceId(space_id);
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

    pendingCheckout(params: StorefrontKeptCheckoutParams): Promise<CartCheckoutRequest | null> {
      const market = params.market_id ?? storeCartScopes.get(cartApi)?.marketId() ?? null;
      const slot = params.scope ? cartScopeKey(params.scope, market) : null;
      return pendingCartCheckout(keptCheckoutScopes(params.space_id), slot, checkoutViewer(params.space_id));
    },

    async recoverCheckout(
      params: StorefrontKeptCheckoutParams,
      options?: RequestOptions,
    ): Promise<StorefrontCheckoutAcceptance | null> {
      await visitor.ensureVisitorSession(params.space_id, { type: "checkout" });
      const market = params.market_id ?? storeCartScopes.get(cartApi)?.marketId() ?? null;
      const slot = params.scope ? cartScopeKey(params.scope, market) : null;
      const transport = checkoutTransportFor(params.space_id, (cartId) =>
        cartPlaceQuery(params.space_id, cartId, params.market_id),
      );
      return recoverCartCheckout(keptCheckoutScopes(params.space_id), slot, transport, options, checkoutViewer(params.space_id));
    },

    precheck(params: StorefrontPrecheckCartParams, options?: RequestOptions): Promise<CartConfirmation> {
      return baseCart.precheck(params, withCartOptions<CartConfirmation>(params, options));
    },

    review: reviewCart,
    issueCode: issueCartCode,

    proveCode(params: StorefrontProveCartCodeParams, options?: RequestOptions): Promise<CartConfirmation> {
      if (visitor.isApiToken) {
        return baseCart.proveCode(params, options);
      }
      requireId(params.confirmation_id, "cart confirmation");
      return baseCart.proveCode(params, withCartOptions<CartConfirmation>(params, options));
    },

    previewLink(params: StorefrontPreviewCartLinkParams, options?: RequestOptions): Promise<CartLinkPreview> {
      return baseCart.previewLink(params, options);
    },

    async acceptLink(params: StorefrontAcceptCartLinkParams, options?: RequestOptions): Promise<CartLinkAcceptance> {
      requireId(params.order_id, "order");
      if (!isOrderToken(params.order_token)) throw new TypeError("A canonical order token is required");
      try {
        return await baseCart.acceptLink(
          params,
          cartTokenOptions(options, null) as TransportOptions<CartLinkAcceptance>,
        );
      } catch (error) {
        throw cartCheckoutPresentationChanged(error);
      }
    },

    async joinFreeSubscription(
      params: StorefrontJoinFreeSubscriptionParams,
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
