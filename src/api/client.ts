import { isOrderToken, orderTokenOptions, readOrderToken, replaceOrderToken, retainOrderToken } from "../utils/orderToken";
import { isRecord } from "../utils/record";
import type { ClientApiConfig, ClientFlowContext } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { TransportOptions } from "../types/httpClient";
import type { PaginatedResponse } from "../types/common";
import type {
  ClientCart,
  ClientCartQuote,
  ClientCheckoutAcceptance,
  ClientCreatedCart,
  FindClientCartOffersParams,
  PackageDeliveryOffers,
  ClientReorderedCart,
  ClientAddCartBookingParams,
  ClientAddCartPackageParams,
  ClientAddCartProductParams,
  ClientCheckoutCartParams,
  ClientClearCartParams,
  ClientCreateCartParams,
  ClientGetCurrentCartParams,
  ClientGetCartParams,
  ClientGetCartOrderParams,
  ClientKeptCheckoutParams,
  ClientQuoteCartFutureDeliveriesParams,
  ClientQuoteCartParams,
  ClientRemoveCartItemParams,
  ClientReorderParams,
  ClientSelectCartShippingMethodParams,
  ClientSetCartFutureDeliveriesParams,
  ClientUpdateCartParams,
} from "../types/cart";
import type { CartCheckoutRequest, CartCheckoutTransport } from "../types/cartCheckout";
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
} from "../types/checkoutPolicy";
import type {
  ClientLoadContentRecordsParams,
  ClientLoadContentParams,
  LoadedContent,
  LoadedContentFor,
} from "../types/contentView";
import type { ClientJoinFreePackageParams, JoinFreePackageResult } from "../types/packageJoin";
import type {
  FindClientPackageItemPricesParams,
  FindClientPackageItemsParams,
  FindClientPackagesParams,
  GetClientPackageByKeyParams,
  GetClientPackageItemByParentParams,
  GetClientPackageParams,
  PackageContext,
  PackageReadOptions,
  ClientPackageChoice,
  ClientPackageItem,
  ClientPackageItemDetails,
  ClientPackageItemPrice,
} from "../types/package";
import type {
  Category,
  ClientCollection,
  ClientCreateMediaParams,
  ClientCreateRecordParams,
  ClientFindCategoryChildrenParams,
  ClientFindMediaParams,
  ClientFindRecordsParams,
  ClientGetCategoryByKeyParams,
  ClientGetCategoryParams,
  ClientGetCollectionByKeyParams,
  ClientGetCollectionParams,
  ClientGetRecordByKeyParams,
  ClientGetRecordParams,
  ClientRecord,
  ClientRecordFileLinkParams,
  ClientShareRecordParams,
  Media,
  PrivateFileLink,
} from "../types/content";
import type {
  AddOwnChannelParams,
  ClientGetOwnIdentityFileParams,
  ClientMe,
  ClientOwnChannelParams,
  ClientRemoveOwnChannelParams,
  ClientUpdateIdentityMeParams,
  ClientVerifyOwnChannelParams,
} from "../types/user";
import type {
  AnonymousSession,
  AuthToken,
  ChallengeChannel,
  ChannelCodeSent,
  ProvedChannel,
  RegisterSessionPushParams,
  Session,
  SignInCodeSent,
  SignInStep,
} from "../types/session";
import type { TrackActionParams } from "../types/action";
import type { ExperimentUseResponse, UseExperimentParams, UseExperimentsParams, UsedExperiments } from "../types/experiment";
import type {
  UserOrderFulfillment,
  FindUserOrderFulfillmentsParams,
  MinimumProgress,
  ClientGetMinimumProgressParams,
} from "../types/fulfillment";
import type {
  AnswerBookingByLinkParams,
  BookingAnswerResult,
  ClientAnswerOrderBookingItemParams,
  ClientOrder,
  ClientCancelOrderBookingItemParams,
  ClientDisputeOrderIdentityParams,
  ClientDownloadOrderAssetParams,
  ClientFindOrderPaymentsParams,
  ClientFindOrdersParams,
  ClientFindOrderProductsParams,
  ClientFindOrdersPaymentsParams,
  OrderProduct,
  ClientGetOrderParams,
  ClientOrderInvoiceParams,
  ClientOrderPaymentParams,
  ClientRescheduleOrderBookingItemParams,
  ClientResumeOrderPaymentParams,
  ClientRetainedOrderTokenParams,
} from "../types/order";
import type {
  CheckoutPaymentAction,
  ClientPayment,
  ClientOrderPayments,
  ClientPaymentMethod,
  ClientPaymentMethodSetupStart,
  ClientCancelPaymentMethodSetupParams,
  ClientFindPaymentMethodsParams,
  ClientGetPaymentMethodParams,
  ClientRequestPaymentMethodSetupParams,
  ClientRevokePaymentMethodParams,
} from "../types/payment";
import type { GetClientPromotionParams, ClientPromotion } from "../types/promotion";
import type { Invoice } from "../types/invoice";
import type {
  AvailabilityResponse,
  DigitalDownload,
  DownloadLibraryAssetParams,
  FindLibraryAssetsParams,
  FindLibraryParams,
  FindClientBookingOfferingsByIdsParams,
  FindClientBookingResourcesByIdsParams,
  FindClientBookingResourcesParams,
  FindClientProductsByIdsParams,
  GetLibraryProductParams,
  GetClientAvailabilityParams,
  GetClientBookingOfferingParams,
  GetClientBookingResourceParams,
  GetClientBookingServiceByKeyParams,
  GetClientBookingServiceParams,
  GetClientProductByKeyParams,
  GetClientProductParams,
  GetClientProductVariantParams,
  LibraryAsset,
  LibraryItem,
  LibraryProduct,
  ClientBookingOffering,
  ClientBookingResource,
  ClientBookingService,
  ClientProduct,
  ClientProductVariant,
} from "../types/product";
import type { UserRental, FindUserRentalsParams, GetUserRentalParams } from "../types/rental";
import type {
  FindRentalReturnOptionsParams,
  OrderReturnOptions,
  RentalReturnUnitOption,
  ClientReturn,
  ClientReturnDetail,
  ClientCreateReturnParams,
  ClientFindReturnsParams,
  ClientGetOrderReturnOptionsParams,
  ClientGetReturnParams,
  ClientCancelReturnParams,
  ClientUpdateReturnTrackingsParams,
} from "../types/return";
import type {
  FindClientLocationsParams,
  FindClientMarketsParams,
  ClientGetLocationParams,
  ClientGetMarketByKeyParams,
  ClientGetMarketParams,
  ClientLocation,
  ClientMarket,
} from "../types/client";
import { cartScopeKey, createCartSelection } from "../services/cartSelection";
import {
  cartCheckoutPresentationChanged,
  checkoutCart,
  checkoutCartWithAppIds,
  pendingCartCheckout,
  recoverCartCheckout,
  retainCartCheckout,
  withCartMutation,
} from "../services/cartCheckout";
import { loadContent, loadRecords, type ContentReads } from "../services/contentLoad";
import { runDurableCreate } from "../services/durableCreate";
import { joinFreePackage, type FreeJoinDeps } from "../services/freeJoin";
import {
  cartOffersQuery,
  cartTokenOptions,
  clientCartBooking,
  clientCartPackage,
  clientCartProduct,
  clientCartUpdateBody,
} from "../utils/cartInputs";
import { ArkyApiError, ArkyError } from "../types/apiError";
import { requireId } from "../utils/ids";
import { requireTenantId } from "../utils/tenantTarget";
import { createClientCompanyApi } from "./company";
import { createClientPackageApi } from "./packageMember";
import { createClientPaymentMethodApi } from "./paymentMethod";
import {
  afterChannelRemoved,
  isAnonymousSession,
  isAuthToken,
  storedIdentityId,
  storedSessionId,
  type StoredSession,
} from "../services/clientSessions";
import { clientTenantPath, clientTenantRecordPath, segment } from "./paths";
import { createCountryApi } from "./location";

export type IdentitySessionUpdater = (
  updater: (previous: StoredSession | null) => StoredSession | null,
) => void;

export interface ClientSessionUpdaters {
  update: IdentitySessionUpdater;
  identityId(): string | null;
  actAs(): string | null;
}

export type AnonymousAction = { type: "checkout" } | { type: "start_conversation" } | { type: "create_record" };

export interface ClientLifecycle {
  ensureVisitorSession(tenantId: string, action: AnonymousAction): Promise<void>;
  hasSession(): boolean;
}

export interface RequestSignInCodeRequest {
  tenant_id: string;
  session_id: string;
  channel: ChallengeChannel;
  sms_only?: boolean;
}

export interface SignInRequest {
  tenant_id: string;
  session_id: string;
  signed_in_with: ProvedChannel;
}

export interface RequestClientSignInCodeParams {
  tenant_id: string;
  session_id?: string;
  channel: ChallengeChannel;
  sms_only?: boolean;
}

export interface VerifyClientSignInCodeParams {
  tenant_id: string;
  code: string;
}

export interface EnterClientSignInPinParams {
  tenant_id: string;
  pin: string;
}

export type ClientCheckoutCartRequest = Omit<ClientCheckoutCartParams, "order_id" | "order_token"> & {
  order_id?: string;
  order_token?: string;
};

export interface OrderFromLinkParams {
  tenant_id: string;
  id: string;
  url: string;
}

export interface OrderFromLink {
  order: ClientOrder;
  url: string;
  order_token: string | null;
}

export interface ClientSelectionStorageContext {
  storage: {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
    removeItem(key: string): void;
  } | null;
  storageRefused(): void;
  identityId(): string | null;
}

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

const mediaIdsPerRead = 100;

export interface StoreCartBinding {
  tenantId: string;
  salesChannelId: string;
  marketId?: () => string | undefined;
  language?: () => string | undefined;
}

const storeCartBindings = new WeakMap<object, StoreCartBinding>();

export function bindStoreCartScope(cartApi: object, binding: StoreCartBinding): void {
  storeCartBindings.set(cartApi, binding);
}

function stripUndefinedQuery(query: Record<string, unknown>): Record<string, unknown> | undefined {
  const entries = Object.entries(query).filter(([, value]) => value !== undefined);
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

function mergeQuery(baseOptions: RequestOptions, query: Record<string, unknown> | undefined): TransportOptions {
  if (!query) return baseOptions;
  const clean = stripUndefinedQuery(query);
  return clean ? { ...baseOptions, params: clean } : baseOptions;
}

function sessionChanged(): ArkyError {
  return Object.assign(new ArkyError("session_changed", "The session changed while this request was pending"), {
    statusCode: 401,
  });
}

function packageContextQuery(params: PackageContext) {
  return {
    sales_channel_id: requireId(params.sales_channel_id, "sales channel"),
    ...(params.market_id !== undefined ? { market_id: params.market_id } : {}),
    ...(params.language !== undefined ? { language: params.language } : {}),
    package_id: params.package_id,
    company_id: params.company_id,
    company_location_id: params.company_location_id,
  };
}

function packageQuery(params: PackageReadOptions) {
  return { ...packageContextQuery(params), include_price: params.include_price };
}

export const createClientApi = (
  apiConfig: ClientApiConfig,
  sessions: ClientSessionUpdaters,
  lifecycle: ClientLifecycle,
  cartSelectionContext: ClientSelectionStorageContext,
  flows: ClientFlowContext,
) => {
  const { httpClient, ownHttpClient } = apiConfig;
  const authBase = (tenantId: string) => `/v1/tenants/${segment(requireTenantId(tenantId))}/auth`;
  const checkoutScope = (tenantId: string) => `client:${apiConfig.apiUrl}:${requireTenantId(tenantId)}`;
  const cartPath = (tenantId: string, id: string) => clientTenantRecordPath(tenantId, "carts", id);
  const cartSelections = new Map<string, ReturnType<typeof createCartSelection>>();
  const cartScopes = new Map<string, { sales_channel_id?: string; market_id?: string }>();
  const tenantChannels = new Map<string, string>();
  const signInHistory = new Map<string, string>();

  const rememberChannel = (tenantId: string, salesChannelId: string | undefined) => {
    if (typeof salesChannelId === "string" && salesChannelId.trim()) {
      tenantChannels.set(requireTenantId(tenantId), salesChannelId.trim());
    }
  };

  const rememberCart = <T>(tenantId: string, value: T, fallbackChannelId?: string): T => {
    if (isRecord(value) && typeof value.id === "string" && value.id) {
      const cleanTenantId = requireTenantId(tenantId);
      const sales_channel_id =
        typeof value.sales_channel_id === "string" && value.sales_channel_id
          ? value.sales_channel_id
          : fallbackChannelId;
      const market_id = typeof value.market_id === "string" && value.market_id ? value.market_id : undefined;
      cartScopes.set(`${cleanTenantId}:${value.id}`, { sales_channel_id, market_id });
      rememberChannel(cleanTenantId, sales_channel_id);
    }
    return value;
  };

  const selectionFor = (tenantId: string, salesChannelId: string, marketId?: string) => {
    const cleanTenantId = requireTenantId(tenantId);
    const cleanChannelId = requireId(salesChannelId, "sales channel");
    rememberChannel(cleanTenantId, cleanChannelId);
    const marketKey = marketId?.trim() || "";
    const namespace = `${checkoutScope(cleanTenantId)}:${cleanChannelId}:${marketKey || "default"}`;
    const existing = cartSelections.get(namespace);
    if (existing) return existing;
    const selection = createCartSelection(
      {
        namespace,
        tokenNamespace: checkoutScope(cleanTenantId),
        storage: cartSelectionContext.storage,
        storageRefused: cartSelectionContext.storageRefused,
        identityId: cartSelectionContext.identityId,
        market: () => (marketKey || null),
        marketId: () => Promise.resolve(marketKey || null),
      },
      () => keptCheckoutScopes(cleanTenantId),
      {
        get: async (params, options) =>
          rememberCart(
            cleanTenantId,
            await httpClient.get<ClientCart>(cartPath(cleanTenantId, params.id), cartTokenOptions(options, params.token)),
            cleanChannelId,
          ),
        create: async (params, options) => {
          const query = {
            sales_channel_id: cleanChannelId,
            ...(params.market_id !== undefined ? { market_id: params.market_id } : {}),
            ...(params.language !== undefined ? { language: params.language } : {}),
          };
          const created = await httpClient.post<ClientCreatedCart>(
            clientTenantPath(cleanTenantId, "carts"),
            {
              id: params.id,
              buyer: params.buyer,
              package_id: params.package_id,
              ...(params.market_id !== undefined ? { market_id: params.market_id } : {}),
              ...(params.place_of_sale !== undefined ? { place_of_sale: params.place_of_sale } : {}),
            },
            mergeQuery(cartTokenOptions(options, null), query),
          );
          if (isRecord(created) && "cart" in created) {
            rememberCart(cleanTenantId, created.cart, cleanChannelId);
          }
          return created;
        },
        reorder: async (params, options) => {
          const query = {
            sales_channel_id: cleanChannelId,
            ...(params.market_id !== undefined ? { market_id: params.market_id } : {}),
            ...(params.language !== undefined ? { language: params.language } : {}),
          };
          const reordered = await httpClient.post<ClientReorderedCart>(
            clientTenantPath(cleanTenantId, "carts/reorder"),
            {
              id: params.id,
              order_id: params.order_id,
              buyer: params.buyer,
              package_id: params.package_id,
              ...(params.market_id !== undefined ? { market_id: params.market_id } : {}),
              ...(params.place_of_sale !== undefined ? { place_of_sale: params.place_of_sale } : {}),
            },
            mergeQuery(cartTokenOptions(options, null), query),
          );
          if (isRecord(reordered) && isRecord(reordered.cart) && "cart" in reordered.cart) {
            rememberCart(cleanTenantId, reordered.cart.cart, cleanChannelId);
          }
          return reordered;
        },
      },
    );
    cartSelections.set(namespace, selection);
    return selection;
  };

  const keptCheckoutScopes = (tenantId: string): readonly string[] => {
    const scope = checkoutScope(tenantId);
    const identityId = cartSelectionContext.identityId();
    if (!identityId) throw new ArkyError("no_session", "A cart change or a kept checkout needs the user session first");
    const signedInFrom = signInHistory.get(identityId) ?? null;
    const own = `${scope}:${identityId}`;
    return signedInFrom === null ? [own] : [own, `${scope}:${signedInFrom}`];
  };

  const recordSignInMerge = (fromIdentityId: string | null, toIdentityId: string) => {
    if (fromIdentityId && fromIdentityId !== toIdentityId) {
      signInHistory.set(toIdentityId, fromIdentityId);
    }
    for (const selection of cartSelections.values()) {
      selection.signedIn(fromIdentityId, toIdentityId);
    }
  };

  const selectionToken = (tenantId: string, cartId: string): string | null => {
    const prefix = `${checkoutScope(tenantId)}:`;
    for (const [namespace, selection] of cartSelections.entries()) {
      if (!namespace.startsWith(prefix)) continue;
      const found = selection.token(cartId);
      if (found) return found;
    }
    if (!cartSelectionContext.storage) return null;
    try {
      return (
        cartSelectionContext.storage.getItem(
          ["arky:cart-token:v1", checkoutScope(tenantId), encodeURIComponent(cartId)].join(":"),
        ) ?? cartSelectionContext.storage.getItem(`arky:cart-token:v1:${cartId}`)
      );
    } catch {
      cartSelectionContext.storageRefused();
      return null;
    }
  };

  const cartToken = (target: { tenant_id: string; id: string; token?: string | null }) =>
    target.token ?? selectionToken(target.tenant_id, target.id);

  const cartScopeQuery = (
    tenantId: string,
    cartId?: string,
    overrides?: { sales_channel_id?: string; market_id?: string; language?: string },
    options?: RequestOptions,
  ): Record<string, unknown> | undefined => {
    const cleanTenantId = requireTenantId(tenantId);
    const binding = storeCartBindings.get(cartApi);
    const storeBinding = binding?.tenantId === cleanTenantId ? binding : undefined;
    const cached = cartId ? cartScopes.get(`${cleanTenantId}:${cartId}`) : undefined;
    const sales_channel_id =
      overrides?.sales_channel_id ??
      cached?.sales_channel_id ??
      tenantChannels.get(cleanTenantId) ??
      storeBinding?.salesChannelId;
    const market_id = overrides?.market_id ?? cached?.market_id ?? storeBinding?.marketId?.();
    const language = overrides?.language ?? options?.locale ?? storeBinding?.language?.();
    return stripUndefinedQuery({ sales_channel_id, market_id, language });
  };

  const cartMutation = <T>(
    target: { tenant_id: string; id: string; token?: string | null; market_id?: string },
    path: string,
    body: () => object,
    options?: RequestOptions,
    queryOverrides?: { sales_channel_id?: string; market_id?: string; language?: string },
  ) =>
    withCartMutation(keptCheckoutScopes(target.tenant_id), { type: "cart", cart_id: target.id }, async () =>
      rememberCart(
        target.tenant_id,
        await httpClient.post<T>(
          `${cartPath(target.tenant_id, target.id)}/${path}`,
          body(),
          mergeQuery(
            cartTokenOptions(options, cartToken(target)),
            cartScopeQuery(target.tenant_id, target.id, { market_id: target.market_id, ...queryOverrides }, options),
          ),
        ),
        queryOverrides?.sales_channel_id,
      ),
    );

  const keptSlot = (scope: { buyer?: ClientGetCurrentCartParams["buyer"]; package_id: string } | undefined, marketId?: string) => {
    if (scope === undefined) return null;
    requireId(scope.package_id, "package");
    return cartScopeKey(scope, marketId ?? null);
  };

  const checkoutTransportFor = (
    tenantId: string,
    overrides?: { sales_channel_id?: string; market_id?: string; language?: string },
  ): CartCheckoutTransport<CartCheckoutRequest> => ({
    async post(request, options) {
      await lifecycle.ensureVisitorSession(tenantId, { type: "checkout" });
      const contactLanguage =
        isRecord(request.contact_email) && typeof request.contact_email.language === "string"
          ? request.contact_email.language
          : undefined;
      return httpClient.post<ClientCheckoutAcceptance>(
        clientTenantPath(tenantId, "carts/accept"),
        request,
        mergeQuery(
          cartTokenOptions(options, selectionToken(tenantId, request.cart_id)),
          cartScopeQuery(
            tenantId,
            request.cart_id,
            {
              ...overrides,
              language: overrides?.language ?? contactLanguage,
            },
            options,
          ),
        ),
      );
    },
    async getOrder(id, options) {
      await lifecycle.ensureVisitorSession(tenantId, { type: "checkout" });
      return httpClient.get<ClientOrder>(clientTenantRecordPath(tenantId, "orders", id), orderTokenOptions(options));
    },
  });

  const paymentMethods = createClientPaymentMethodApi(httpClient);
  const packages = createClientPackageApi(httpClient, (tenantId) => lifecycle.ensureVisitorSession(tenantId, { type: "checkout" }));
  const orderPath = (tenantId: string, id: string) => clientTenantRecordPath(tenantId, "orders", id);
  const orderTokenSession = async (tenantId: string, options?: RequestOptions): Promise<void> => {
    if (typeof options?.order_token === "string") return;
    await lifecycle.ensureVisitorSession(tenantId, { type: "checkout" });
  };

  const media = {
    async find(params: ClientFindMediaParams, options?: RequestOptions): Promise<Media[]> {
      const items: Media[] = [];
      for (let start = 0; start < params.ids.length; start += mediaIdsPerRead) {
        const ids = params.ids.slice(start, start + mediaIdsPerRead);
        const found = await httpClient.get<Media[]>(clientTenantPath(params.tenant_id, "media"), { ...options, params: { ids } });
        if (!Array.isArray(found)) throw new ArkyError("answer_mismatch", "The media read did not answer a list");
        for (const item of found) {
          if (!ids.includes(item.id)) throw new ArkyError("answer_mismatch", "The media read answered a file it was not asked for");
          items.push(item);
        }
      }
      return items;
    },

    async create(params: ClientCreateMediaParams, options?: RequestOptions): Promise<Media> {
      try {
        await lifecycle.ensureVisitorSession(params.tenant_id, { type: "create_record" });
      } catch (error) {
        if (error instanceof ArkyApiError && error.code === "ANONYMOUS_SESSION.NOT_ALLOWED") {
          await lifecycle.ensureVisitorSession(params.tenant_id, { type: "start_conversation" });
        } else {
          throw error;
        }
      }
      const formData = new FormData();
      formData.append("file", params.file);
      return httpClient.put<Media>(
        clientTenantRecordPath(params.tenant_id, "media", requireId(params.id, "media")),
        formData,
        options,
      );
    },
  };

  const collection = {
    get(params: ClientGetCollectionParams, options?: RequestOptions): Promise<ClientCollection> {
      return httpClient.get<ClientCollection>(clientTenantRecordPath(params.tenant_id, "collections", params.id), options);
    },
    getByKey(params: ClientGetCollectionByKeyParams, options?: RequestOptions): Promise<ClientCollection> {
      return httpClient.get<ClientCollection>(
        clientTenantPath(params.tenant_id, `collections/by-key/${segment(params.key)}`),
        options,
      );
    },
  };

  const record = {
    find(params: ClientFindRecordsParams, options?: RequestOptions): Promise<PaginatedResponse<ClientRecord>> {
      const { tenant_id, ...query } = params;
      return httpClient.get<PaginatedResponse<ClientRecord>>(clientTenantPath(tenant_id, "records"), { ...options, params: query });
    },
    get(params: ClientGetRecordParams, options?: RequestOptions): Promise<ClientRecord> {
      return httpClient.get<ClientRecord>(clientTenantRecordPath(params.tenant_id, "records", params.id), options);
    },
    getByKey(params: ClientGetRecordByKeyParams, options?: RequestOptions): Promise<ClientRecord> {
      return httpClient.get<ClientRecord>(
        clientTenantPath(params.tenant_id, `records/by-key/${segment(params.key)}`),
        {
          ...options,
          params: { collection_id: requireId(params.collection_id, "collection") },
        },
      );
    },
    async create(params: ClientCreateRecordParams, options?: RequestOptions): Promise<ClientRecord> {
      const send = (id: string) => {
        const { tenant_id, ...body } = params;
        return httpClient.post<ClientRecord>(clientTenantPath(tenant_id, "records"), { ...body, id }, options);
      };
      if (params.id !== undefined) {
        requireId(params.id, "record");
        await lifecycle.ensureVisitorSession(params.tenant_id, { type: "create_record" });
        return send(params.id);
      }
      await lifecycle.ensureVisitorSession(params.tenant_id, { type: "create_record" });
      return runDurableCreate({
        key: flows.pendingKey("record", `${params.tenant_id}:${params.collection_id}`),
        label: "content record",
        input: {
          tenant_id: params.tenant_id,
          collection_id: params.collection_id,
          key: params.key ?? null,
          fields: params.fields,
          status: params.status ?? null,
          language: params.language ?? null,
        },
        appId: () => flows.appId("record"),
        send,
        confirms: (created, id) => created.id === id && created.collection_id === params.collection_id,
      });
    },
    fileLink(params: ClientRecordFileLinkParams, options?: RequestOptions): Promise<PrivateFileLink> {
      return httpClient.get<PrivateFileLink>(
        `${clientTenantRecordPath(params.tenant_id, "records", params.id)}/files/${segment(requireId(params.media_id, "media"))}`,
        { ...options, params: { variant: params.variant } },
      );
    },
    share(params: ClientShareRecordParams, options?: RequestOptions): Promise<ClientRecord> {
      return httpClient.post<ClientRecord>(
        `${clientTenantRecordPath(params.tenant_id, "records", requireId(params.record_id, "record"))}/share`,
        {
          target_tenant_id: requireId(params.target_tenant_id, "target tenant"),
          target_doctor_id: requireId(params.target_doctor_id, "target doctor"),
        },
        options,
      );
    },
  };

  const contentReadsFor = (tenantId: string): ContentReads => ({
    getCollection: (params, options) =>
      "id" in params ? collection.get({ tenant_id: tenantId, id: params.id }, options) : collection.getByKey({ tenant_id: tenantId, key: params.key }, options),
    getRecord: (params, options) => record.get({ tenant_id: tenantId, id: params.id }, options),
    getRecordByKey: (params, options) => record.getByKey({ tenant_id: tenantId, ...params }, options),
    findRecords: (params, options) => record.find({ tenant_id: tenantId, ...params } as ClientFindRecordsParams, options),
    findMedia: (params, options) => media.find({ tenant_id: tenantId, ids: params.ids }, options),
  });

  const packageItems = {
    find(params: FindClientPackageItemsParams, options?: RequestOptions): Promise<PaginatedResponse<ClientPackageItem>> {
      return httpClient.get<PaginatedResponse<ClientPackageItem>>(clientTenantPath(params.tenant_id, "package-items"), {
        ...options,
        params: { ...packageQuery(params), selection: params.selection, limit: params.limit, cursor: params.cursor },
      });
    },

    getByParent(params: GetClientPackageItemByParentParams, options?: RequestOptions): Promise<ClientPackageItemDetails> {
      return httpClient.get<ClientPackageItemDetails>(clientTenantPath(params.tenant_id, "package-items/by-parent"), {
        ...options,
        params: { ...packageContextQuery(params), item: params.item },
      });
    },

    findPrices(params: FindClientPackageItemPricesParams, options?: RequestOptions): Promise<PaginatedResponse<ClientPackageItemPrice>> {
      return httpClient.get<PaginatedResponse<ClientPackageItemPrice>>(
        `${clientTenantRecordPath(params.tenant_id, "package-items", params.package_item_id)}/prices`,
        {
          ...options,
          params: { ...packageQuery(params), limit: params.limit, cursor: params.cursor },
        },
      );
    },
  };

  const freeJoinDepsFor = (tenantId: string, salesChannelId: string, marketId: string): FreeJoinDeps => {
    const cleanChannelId = requireId(salesChannelId, "sales channel");
    rememberChannel(tenantId, cleanChannelId);
    return {
      verifiedContact: flows.verifiedContact,
      confirmedEmail: flows.confirmedEmail,
      pendingKey: (flow, target) => flows.pendingKey(flow, `${tenantId}:${target}`),
      appId: flows.appId,
      appOrderToken: flows.appOrderToken,
      retainToken: (orderId, token) => retainOrderToken(checkoutScope(tenantId), orderId, token),
      marketId: () => Promise.resolve(requireId(marketId, "market")),
      getPackage: (params, options) =>
        "id" in params
          ? packages.package.get(
              { ...params, tenant_id: tenantId, sales_channel_id: cleanChannelId, market_id: marketId } as GetClientPackageParams,
              options,
            )
          : packages.package.getByKey(
              { ...params, tenant_id: tenantId, sales_channel_id: cleanChannelId, market_id: marketId } as GetClientPackageByKeyParams,
              options,
            ),
      findPrices: (params, options) =>
        packageItems.findPrices(
          { ...params, tenant_id: tenantId, sales_channel_id: cleanChannelId, market_id: marketId } as FindClientPackageItemPricesParams,
          options,
        ),
      async createCart(params, options) {
        requireId(params.id, "cart");
        const slot = cartScopeKey({ buyer: params.buyer, package_id: params.package_id }, params.market_id ?? null);
        const query = {
          sales_channel_id: cleanChannelId,
          market_id: params.market_id,
          ...(params.language !== undefined ? { language: params.language } : {}),
        };
        return withCartMutation(keptCheckoutScopes(tenantId), { type: "new_cart", slot }, async () => {
          const created = await httpClient.post<ClientCreatedCart>(
            clientTenantPath(tenantId, "carts"),
            {
              id: params.id,
              buyer: params.buyer,
              package_id: params.package_id,
              market_id: params.market_id,
              ...(params.place_of_sale !== undefined ? { place_of_sale: params.place_of_sale } : {}),
            },
            mergeQuery(cartTokenOptions(options, null), query),
          );
          if (isRecord(created) && "cart" in created) {
            rememberCart(tenantId, created.cart, cleanChannelId);
          }
          return created;
        });
      },
      addPackageLine: (params, options) =>
        cartMutation<ClientCart>(
          { tenant_id: tenantId, ...params },
          "package-items",
          () => ({ expected_updated_at: params.expected_updated_at, package: clientCartPackage(params.package) }),
          options,
          { sales_channel_id: cleanChannelId, market_id: marketId },
        ),
      quote: (params, options) =>
        httpClient.post<ClientCartQuote>(
          `${cartPath(tenantId, params.id)}/quote`,
          {},
          mergeQuery(
            cartTokenOptions(options, selectionToken(tenantId, params.id)),
            stripUndefinedQuery({
              sales_channel_id: cleanChannelId,
              market_id: marketId,
              language: params.language ?? options?.locale,
            }),
          ),
        ),
      accept: (request, options) =>
        checkoutTransportFor(tenantId, {
          sales_channel_id: cleanChannelId,
          market_id: marketId,
          language: options?.locale,
        }).post(request, options),
      getOrder: (id, orderToken, options) =>
        httpClient.get<ClientOrder>(orderPath(tenantId, id), orderTokenOptions({ ...options, order_token: orderToken })),
    };
  };

  async function orderFromLink(params: OrderFromLinkParams, options?: RequestOptions): Promise<OrderFromLink> {
    const tenantId = requireTenantId(params.tenant_id);
    requireId(params.id, "order");
    if (typeof globalThis.localStorage === "undefined") {
      throw new TypeError("order.fromLink keeps the order token in localStorage; call it in the browser");
    }
    const scope = checkoutScope(tenantId);
    const link = new URL(params.url);
    const fragment = new URLSearchParams(link.hash.slice(1));
    const tokens = fragment.getAll("order_token");
    if (tokens.length > 0) {
      const [token] = tokens;
      if (tokens.length !== 1 || !isOrderToken(token)) throw new ArkyError("invalid_link", "The order link carries an invalid order token");
      const order = await httpClient.get<ClientOrder>(orderPath(tenantId, params.id), orderTokenOptions({ ...options, order_token: token }));
      if (order.id !== params.id) throw new ArkyError("answer_mismatch", "The order link opened another order");
      replaceOrderToken(scope, params.id, token);
      fragment.delete("order_token");
      const rest = fragment.toString();
      link.hash = rest ? `#${rest}` : "";
      return { order, url: link.toString(), order_token: token };
    }
    const retained = readOrderToken(scope, params.id);
    if (!retained) await lifecycle.ensureVisitorSession(tenantId, { type: "checkout" });
    const order = await httpClient.get<ClientOrder>(
      orderPath(tenantId, params.id),
      orderTokenOptions(retained ? { ...options, order_token: retained } : options),
    );
    if (order.id !== params.id) throw new ArkyError("answer_mismatch", "The order read answered another order");
    return { order, url: link.toString(), order_token: retained };
  }

  function persistIdentityRead(result: ClientMe): ClientMe {
    const actingFor = sessions.actAs();
    if (actingFor !== null) {
      if (result.user.id !== actingFor) {
        throw new ArkyError("answer_mismatch", "The identity answer is not the identity acted for");
      }
      return result;
    }
    const state = result.session.state;
    if (!("identity_id" in state) || state.identity_id !== result.user.id) {
      throw new ArkyError("answer_mismatch", "The identity answer does not match its session");
    }
    sessions.update((previous) => {
      if (!previous || storedSessionId(previous) !== result.session.id || storedIdentityId(previous) !== result.user.id) {
        return previous;
      }
      if (result.session.status.type !== "active") return null;
      return { ...previous, identity: result.user };
    });
    return result;
  }

  function signedInToken(token: AuthToken, sessionId: string): AuthToken {
    if (!isAuthToken(token) || token.id !== sessionId) {
      throw new ArkyError("answer_mismatch", "The sign-in answer names another session");
    }
    return token;
  }

  const cartApi = {
    async create(params: ClientCreateCartParams, options?: RequestOptions): Promise<ClientCreatedCart> {
      await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
      const { tenant_id, sales_channel_id, ...rest } = params;
      return selectionFor(tenant_id, sales_channel_id, params.market_id).create(rest, options);
    },

    async getCurrent(params: ClientGetCurrentCartParams, options?: RequestOptions): Promise<ClientCart | null> {
      requireId(params?.package_id, "package");
      if (!lifecycle.hasSession()) return null;
      return selectionFor(params.tenant_id, params.sales_channel_id, params.market_id).current(
        { buyer: params.buyer, package_id: params.package_id },
        options,
      );
    },

    forget(params: ClientGetCurrentCartParams): void {
      selectionFor(params.tenant_id, params.sales_channel_id, params.market_id).forget({
        buyer: params.buyer,
        package_id: params.package_id,
      });
    },

    async get(params: ClientGetCartParams, options?: RequestOptions): Promise<ClientCart> {
      await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
      return rememberCart(
        params.tenant_id,
        await httpClient.get<ClientCart>(cartPath(params.tenant_id, params.id), cartTokenOptions(options, cartToken(params))),
      );
    },

    async getOrder(params: ClientGetCartOrderParams, options?: RequestOptions): Promise<ClientOrder | null> {
      requireId(params.id, "cart");
      if ("token" in params) throw new TypeError("A Cart-to-Order read uses current buyer authorization");
      await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
      return httpClient.get<ClientOrder | null>(
        `${cartPath(params.tenant_id, params.id)}/order`,
        cartTokenOptions(options, null),
      );
    },

    async findOffers(params: FindClientCartOffersParams, options?: RequestOptions): Promise<PaginatedResponse<ClientCart>> {
      const offerQuery = cartOffersQuery(params);
      await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
      const scope = cartScopeQuery(params.tenant_id, undefined, undefined, options);
      return httpClient.get<PaginatedResponse<ClientCart>>(clientTenantPath(params.tenant_id, "carts/offers"), {
        ...cartTokenOptions(options, null),
        params: {
          ...offerQuery,
          ...(scope?.sales_channel_id ? { sales_channel_id: scope.sales_channel_id } : {}),
          ...(scope?.market_id ? { market_id: scope.market_id } : {}),
        },
      });
    },

    async reorder(params: ClientReorderParams, options?: RequestOptions): Promise<ClientReorderedCart> {
      requireId(params.id, "cart");
      requireId(params.package_id, "package");
      await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
      const { tenant_id, sales_channel_id, ...rest } = params;
      return selectionFor(tenant_id, sales_channel_id, params.market_id).reorder(rest, options);
    },

    async update(params: ClientUpdateCartParams, options?: RequestOptions): Promise<ClientCart> {
      await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
      return withCartMutation(keptCheckoutScopes(params.tenant_id), { type: "cart", cart_id: params.id }, async () =>
        rememberCart(
          params.tenant_id,
          await httpClient.put<ClientCart>(
            cartPath(params.tenant_id, params.id),
            clientCartUpdateBody(params),
            mergeQuery(
              cartTokenOptions(options, cartToken(params)),
              cartScopeQuery(params.tenant_id, params.id, { market_id: params.market_id }, options),
            ),
          ),
        ),
      );
    },

    async addProduct(params: ClientAddCartProductParams, options?: RequestOptions): Promise<ClientCart> {
      await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
      return cartMutation<ClientCart>(
        params,
        "product-items",
        () => ({ expected_updated_at: params.expected_updated_at, product: clientCartProduct(params.product) }),
        options,
      );
    },

    async addBooking(params: ClientAddCartBookingParams, options?: RequestOptions): Promise<ClientCart> {
      await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
      return cartMutation<ClientCart>(
        params,
        "booking-items",
        () => ({ expected_updated_at: params.expected_updated_at, booking: clientCartBooking(params.booking) }),
        options,
      );
    },

    async addPackage(params: ClientAddCartPackageParams, options?: RequestOptions): Promise<ClientCart> {
      await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
      return cartMutation<ClientCart>(
        params,
        "package-items",
        () => ({
          expected_updated_at: params.expected_updated_at,
          package: clientCartPackage(params.package),
        }),
        options,
      );
    },

    async removeItem(params: ClientRemoveCartItemParams, options?: RequestOptions): Promise<ClientCart> {
      await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
      return cartMutation<ClientCart>(
        params,
        "items/remove",
        () => ({ expected_updated_at: params.expected_updated_at, line_item_id: params.line_item_id }),
        options,
      );
    },

    async clear(params: ClientClearCartParams, options?: RequestOptions): Promise<ClientCart> {
      await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
      return cartMutation<ClientCart>(params, "clear", () => ({ expected_updated_at: params.expected_updated_at }), options);
    },

    async selectShippingMethod(params: ClientSelectCartShippingMethodParams, options?: RequestOptions): Promise<ClientCart> {
      await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
      return cartMutation<ClientCart>(
        params,
        "shipping-method",
        () => ({ expected_updated_at: params.expected_updated_at, shipping_method_id: params.shipping_method_id }),
        options,
      );
    },

    async setFutureDeliveries(params: ClientSetCartFutureDeliveriesParams, options?: RequestOptions): Promise<ClientCart> {
      await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
      return withCartMutation(keptCheckoutScopes(params.tenant_id), { type: "cart", cart_id: params.id }, async () =>
        rememberCart(
          params.tenant_id,
          await httpClient.put<ClientCart>(
            `${cartPath(params.tenant_id, params.id)}/future-deliveries`,
            { expected_updated_at: params.expected_updated_at, packages: params.packages },
            mergeQuery(
              cartTokenOptions(options, cartToken(params)),
              cartScopeQuery(params.tenant_id, params.id, { market_id: params.market_id }, options),
            ),
          ),
        ),
      );
    },

    async quoteFutureDeliveries(
      params: ClientQuoteCartFutureDeliveriesParams,
      options?: RequestOptions,
    ): Promise<PackageDeliveryOffers[]> {
      await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
      return httpClient.post<PackageDeliveryOffers[]>(
        `${cartPath(params.tenant_id, params.id)}/future-delivery-quote`,
        { packages: params.packages },
        mergeQuery(
          cartTokenOptions(options, cartToken(params)),
          cartScopeQuery(params.tenant_id, params.id, { market_id: params.market_id, language: params.language }, options),
        ),
      );
    },

    async quote(params: ClientQuoteCartParams, options?: RequestOptions): Promise<ClientCartQuote> {
      await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
      return httpClient.post<ClientCartQuote>(
        `${cartPath(params.tenant_id, params.id)}/quote`,
        {
          ...(params.contact_email !== undefined ? { contact_email: params.contact_email } : {}),
          ...(params.contact_phone !== undefined ? { contact_phone: params.contact_phone } : {}),
        },
        mergeQuery(
          cartTokenOptions(options, cartToken(params)),
          cartScopeQuery(params.tenant_id, params.id, { market_id: params.market_id, language: params.language }, options),
        ),
      );
    },

    async checkout(params: ClientCheckoutCartRequest, options?: RequestOptions): Promise<ClientCheckoutAcceptance> {
      const { tenant_id, token: _token, scope, order_id, order_token, ...draft } = params;
      const transport = checkoutTransportFor(tenant_id, {
        market_id: draft.market_id,
        language: draft.language,
      });
      if (order_id !== undefined && order_token !== undefined) {
        return checkoutCart({ ...draft, order_id, order_token }, transport, options);
      }
      if (order_id !== undefined || order_token !== undefined) {
        throw new TypeError("A checkout names both its order_id and order_token, or neither so the app's factories pick them");
      }
      const slot = keptSlot(scope, draft.market_id);
      await lifecycle.ensureVisitorSession(tenant_id, { type: "checkout" });
      return checkoutCartWithAppIds(
        keptCheckoutScopes(tenant_id),
        checkoutScope(tenant_id),
        slot,
        draft,
        flows,
        transport,
        options,
      );
    },

    async retainCheckout(params: ClientCheckoutCartParams): Promise<CartCheckoutRequest> {
      const { tenant_id, token: _token, scope, ...request } = params;
      const slot = keptSlot(scope, request.market_id);
      await lifecycle.ensureVisitorSession(tenant_id, { type: "checkout" });
      return retainCartCheckout(keptCheckoutScopes(tenant_id), checkoutScope(tenant_id), slot, request);
    },

    async pendingCheckout(params: ClientKeptCheckoutParams): Promise<CartCheckoutRequest | null> {
      const slot = keptSlot(params.scope, params.market_id);
      if (!lifecycle.hasSession()) return null;
      return pendingCartCheckout(keptCheckoutScopes(params.tenant_id), slot);
    },

    async recoverCheckout(
      params: ClientKeptCheckoutParams,
      options?: RequestOptions,
    ): Promise<ClientCheckoutAcceptance | null> {
      const slot = keptSlot(params.scope, params.market_id);
      if (!lifecycle.hasSession()) return null;
      return recoverCartCheckout(
        keptCheckoutScopes(params.tenant_id),
        slot,
        checkoutTransportFor(params.tenant_id, { market_id: params.market_id }),
        options,
      );
    },

    async precheck(params: ClientPrecheckCartParams, options?: RequestOptions): Promise<CartConfirmation> {
      await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
      return httpClient.post<CartConfirmation>(
        `${cartPath(params.tenant_id, params.id)}/confirmation/precheck`,
        {
          phone: params.phone,
          email: params.email,
        },
        mergeQuery(
          cartTokenOptions(options, cartToken(params)),
          cartScopeQuery(params.tenant_id, params.id, { market_id: params.market_id }, options),
        ),
      );
    },

    async review(params: ClientReviewCartParams, options?: RequestOptions): Promise<CartReview> {
      await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
      return httpClient.post<CartReview>(
        `${cartPath(params.tenant_id, params.id)}/confirmation/review`,
        {
          expected_updated_at: params.expected_updated_at,
          presentation_digest: params.presentation_digest,
          language: params.language,
          phone: params.phone,
          email: params.email,
        },
        mergeQuery(
          cartTokenOptions(options, cartToken(params)),
          cartScopeQuery(params.tenant_id, params.id, { market_id: params.market_id, language: params.language }, options),
        ),
      );
    },

    async issueChallenge(params: ClientIssueCartChallengeParams, options?: RequestOptions): Promise<CartConfirmation> {
      requireId(params.confirmation_id, "cart confirmation");
      await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
      return httpClient.post<CartConfirmation>(
        `${cartPath(params.tenant_id, params.id)}/confirmation/challenges`,
        {
          confirmation_id: params.confirmation_id,
          method: params.method,
          language: params.language,
        },
        mergeQuery(
          cartTokenOptions(options, cartToken(params)),
          cartScopeQuery(params.tenant_id, params.id, { market_id: params.market_id, language: params.language }, options),
        ),
      );
    },

    async proveCode(params: ClientProveCartCodeParams, options?: RequestOptions): Promise<CartConfirmation> {
      requireId(params.confirmation_id, "cart confirmation");
      await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
      return httpClient.post<CartConfirmation>(
        `${cartPath(params.tenant_id, params.id)}/confirmation/code`,
        {
          confirmation_id: params.confirmation_id,
          code: params.code,
          continuation: params.continuation,
        },
        mergeQuery(
          cartTokenOptions(options, cartToken(params)),
          cartScopeQuery(params.tenant_id, params.id, { market_id: params.market_id }, options),
        ),
      );
    },

    previewLink(params: ClientPreviewCartLinkParams, options?: RequestOptions): Promise<CartLinkPreview> {
      const scope = cartScopeQuery(params.tenant_id, undefined, { language: params.language }, options);
      return apiConfig.publicHttpClient.get<CartLinkPreview>(
        clientTenantPath(params.tenant_id, `carts/links/${segment(params.token)}`),
        {
          ...options,
          params: { language: params.language, ...scope },
        },
      );
    },

    async acceptLink(params: ClientAcceptCartLinkParams, options?: RequestOptions): Promise<CartLinkAcceptance> {
      requireId(params.order_id, "order");
      if (!isOrderToken(params.order_token)) throw new TypeError("A canonical order token is required");
      await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
      const { tenant_id, token } = params;
      try {
        return await httpClient.post<CartLinkAcceptance>(
          clientTenantPath(tenant_id, `carts/links/${segment(token)}/accept`),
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
            cartScopeQuery(tenant_id, undefined, { language: params.language }, options),
          ),
        );
      } catch (error) {
        throw cartCheckoutPresentationChanged(error);
      }
    },
  };

  return {
    identity: {
      async openAnonymous(params: { tenant_id: string; action: AnonymousAction }, options?: RequestOptions): Promise<AnonymousSession> {
        const sentWith = apiConfig.authStorage.getTokens()?.access_token ?? null;
        const result = await ownHttpClient.post<AnonymousSession>(
          `${authBase(params.tenant_id)}/anonymous`,
          { action: params.action },
          options,
        );
        const current = apiConfig.authStorage.getTokens()?.access_token ?? null;
        if (current !== null && current !== sentWith) throw sessionChanged();
        if (!isAnonymousSession(result)) {
          throw new ArkyError("answer_mismatch", "The anonymous session answer is invalid");
        }
        sessions.update(() => ({ type: "anonymous", session: result, identity: null }));
        return result;
      },

      requestCode(params: RequestSignInCodeRequest, options?: RequestOptions): Promise<SignInCodeSent> {
        return ownHttpClient.post<SignInCodeSent>(
          `${authBase(params.tenant_id)}/code`,
          { session_id: requireId(params.session_id, "sign-in session"), channel: params.channel, sms_only: params.sms_only },
          options,
        );
      },

      async verify(params: SignInRequest & { code: string }, options?: RequestOptions): Promise<SignInStep> {
        const signedInFrom = sessions.identityId();
        const sessionId = requireId(params.session_id, "sign-in session");
        const result = await ownHttpClient.post<SignInStep>(
          `${authBase(params.tenant_id)}/verify`,
          { session_id: sessionId, code: params.code },
          options,
        );
        if (result.type === "pin_needed") {
          if (result.session_id !== sessionId) throw new ArkyError("answer_mismatch", "The sign-in answer names another session");
          return result;
        }
        const token = signedInToken(result.token, sessionId);
        sessions.update(() => ({ type: "signed_in", token, signed_in_with: params.signed_in_with, identity: null }));
        recordSignInMerge(signedInFrom, token.identity_id);
        return result;
      },

      async enterPin(params: SignInRequest & { pin: string }, options?: RequestOptions): Promise<AuthToken> {
        const signedInFrom = sessions.identityId();
        const sessionId = requireId(params.session_id, "sign-in session");
        const answer = await ownHttpClient.post<AuthToken>(
          `${authBase(params.tenant_id)}/pin`,
          { session_id: sessionId, pin: params.pin },
          options,
        );
        const token = signedInToken(answer, sessionId);
        sessions.update(() => ({ type: "signed_in", token, signed_in_with: params.signed_in_with, identity: null }));
        recordSignInMerge(signedInFrom, token.identity_id);
        return token;
      },

      requestChannelCode(params: AddOwnChannelParams, options?: RequestOptions): Promise<ChannelCodeSent> {
        return httpClient.post<ChannelCodeSent>("/v1/auth/channels/code", { channel: params.channel }, options);
      },

      async verifyChannel(params: ClientVerifyOwnChannelParams, options?: RequestOptions): Promise<ClientMe> {
        await httpClient.post<Session>("/v1/auth/channels/verify", { channel: params.channel, code: params.code }, options);
        return persistIdentityRead(await httpClient.get<ClientMe>(clientTenantPath(params.tenant_id, "identities/me"), options));
      },

      async removeChannel(params: ClientRemoveOwnChannelParams, options?: RequestOptions): Promise<ClientMe | null> {
        await httpClient.post<Session>("/v1/auth/channels/remove", { channel: params.channel }, options);
        let ended = false;
        sessions.update((previous) => {
          if (!previous) return previous;
          const next = afterChannelRemoved(previous, params.channel);
          ended = next === null;
          return next;
        });
        if (ended) return null;
        return persistIdentityRead(await httpClient.get<ClientMe>(clientTenantPath(params.tenant_id, "identities/me"), options));
      },

      async refresh(options?: RequestOptions): Promise<AuthToken> {
        const tokens = apiConfig.authStorage.getTokens();
        const refreshToken = tokens?.refresh_token;
        if (!refreshToken || !tokens?.id) throw new ArkyError("no_session", "Only a signed-in session has a refresh token");
        const result = await apiConfig.publicHttpClient.post<AuthToken>("/v1/auth/refresh", { refresh_token: refreshToken }, options);
        if (apiConfig.authStorage.getTokens()?.refresh_token !== refreshToken) throw sessionChanged();
        if (!isAuthToken(result) || result.id !== tokens.id) {
          throw new ArkyError("answer_mismatch", "The refresh answer names another session");
        }
        sessions.update((previous) =>
          previous && previous.type === "signed_in" && previous.token.id === result.id ? { ...previous, token: result } : previous,
        );
        return result;
      },

      push: {
        register(params: RegisterSessionPushParams, options?: RequestOptions): Promise<Session> {
          return httpClient.put<Session>(
            "/v1/auth/session/push",
            { app_key: params.app_key, target: params.target, language: params.language },
            options,
          );
        },

        stop(options?: RequestOptions): Promise<Session> {
          return httpClient.delete<Session>("/v1/auth/session/push", options);
        },
      },

      async logout(options?: RequestOptions): Promise<void> {
        try {
          await ownHttpClient.post<unknown>("/v1/auth/logout", undefined, options);
        } finally {
          sessions.update(() => null);
        }
      },

      async getMe(params: { tenant_id: string }, options?: RequestOptions): Promise<ClientMe> {
        return persistIdentityRead(
          await httpClient.get<ClientMe>(clientTenantPath(params.tenant_id, "identities/me"), options),
        );
      },

      async updateMe(params: ClientUpdateIdentityMeParams, options?: RequestOptions): Promise<ClientMe> {
        const { tenant_id, ...body } = params;
        return persistIdentityRead(
          await httpClient.patch<ClientMe>(clientTenantPath(tenant_id, "identities/me"), body, options),
        );
      },

      getMyTenants(options?: RequestOptions): Promise<string[]> {
        return httpClient.get<string[]>("/v1/identities/me/tenants", options);
      },

      getFile(params: ClientGetOwnIdentityFileParams, options?: RequestOptions): Promise<PrivateFileLink> {
        return httpClient.get<PrivateFileLink>(
          clientTenantPath(params.tenant_id, `identities/me/files/${segment(requireId(params.media_id, "media"))}`),
          { ...options, params: { variant: params.variant } },
        );
      },

      async resubscribe(params: ClientOwnChannelParams, options?: RequestOptions): Promise<ClientMe> {
        return persistIdentityRead(
          await httpClient.post<ClientMe>(
            clientTenantPath(params.tenant_id, "identities/me/contacts/resubscribe"),
            { address: params.channel },
            options,
          ),
        );
      },

      async unsubscribe(params: ClientOwnChannelParams, options?: RequestOptions): Promise<ClientMe> {
        return persistIdentityRead(
          await httpClient.post<ClientMe>(
            clientTenantPath(params.tenant_id, "identities/me/contacts/unsubscribe"),
            { address: params.channel },
            options,
          ),
        );
      },
    },

    tenant: {
      country: createCountryApi({ httpClient }),
      location: {
        find(params: FindClientLocationsParams, options?: RequestOptions): Promise<PaginatedResponse<ClientLocation>> {
          const { tenant_id, ...query } = params;
          return httpClient.get<PaginatedResponse<ClientLocation>>(clientTenantPath(tenant_id, "locations"), {
            ...options,
            params: query,
          });
        },
        get(params: ClientGetLocationParams, options?: RequestOptions): Promise<ClientLocation> {
          return httpClient.get<ClientLocation>(clientTenantRecordPath(params.tenant_id, "locations", params.id), options);
        },
      },
      market: {
        find(params: FindClientMarketsParams, options?: RequestOptions): Promise<PaginatedResponse<ClientMarket>> {
          const { tenant_id, ...query } = params;
          return httpClient.get<PaginatedResponse<ClientMarket>>(clientTenantPath(tenant_id, "markets"), {
            ...options,
            params: query,
          });
        },
        get(params: ClientGetMarketParams, options?: RequestOptions): Promise<ClientMarket> {
          return httpClient.get<ClientMarket>(clientTenantRecordPath(params.tenant_id, "markets", params.id), options);
        },
        getByKey(params: ClientGetMarketByKeyParams, options?: RequestOptions): Promise<ClientMarket> {
          return httpClient.get<ClientMarket>(
            clientTenantPath(params.tenant_id, `markets/by-key/${segment(params.key)}`),
            options,
          );
        },
      },
    },

    media,

    content: {
      collection,
      record,
      async load<P extends ClientLoadContentParams>(params: P, options?: RequestOptions): Promise<LoadedContentFor<P>> {
        const locale = flows.locale({ locale: params.locale ?? options?.locale });
        const loaded = await loadContent(contentReadsFor(params.tenant_id), params, locale, options);
        return loaded as LoadedContentFor<P>;
      },
      loadRecords(params: ClientLoadContentRecordsParams, options?: RequestOptions): Promise<PaginatedResponse<LoadedContent<ClientRecord>>> {
        const { tenant_id, locale: paramLocale, ...query } = params;
        const locale = flows.locale({ locale: paramLocale ?? options?.locale });
        return loadRecords(contentReadsFor(tenant_id), query, locale, options);
      },
    },

    category: {
      get(params: ClientGetCategoryParams, options?: RequestOptions): Promise<Category> {
        const identifier = "id" in params ? params.id : params.slug;
        if (!identifier) throw new TypeError("A category read needs its id or its slug; a key is read with getByKey");
        const language = params.language ?? options?.locale;
        return httpClient.get<Category>(clientTenantRecordPath(params.tenant_id, "categories", identifier), {
          ...options,
          params: {
            ...(params.type !== undefined ? { type: params.type } : {}),
            ...(language !== undefined ? { language } : {}),
          },
        });
      },
      getByKey(params: ClientGetCategoryByKeyParams, options?: RequestOptions): Promise<Category> {
        return httpClient.get<Category>(
          clientTenantPath(params.tenant_id, `categories/by-key/${segment(params.key)}`),
          {
            ...options,
            params: { type: params.type },
          },
        );
      },
      findChildren(params: ClientFindCategoryChildrenParams, options?: RequestOptions): Promise<PaginatedResponse<Category>> {
        const { tenant_id, id, ...query } = params;
        return httpClient.get<PaginatedResponse<Category>>(
          `${clientTenantRecordPath(tenant_id, "categories", id)}/children`,
          { ...options, params: query },
        );
      },
    },

    commerce: {
      package: {
        find(params: FindClientPackagesParams, options?: RequestOptions): Promise<ClientPackageChoice[]> {
          const { tenant_id, ...query } = params;
          const sales_channel_id = requireId(params.sales_channel_id, "sales channel");
          rememberChannel(tenant_id, sales_channel_id);
          return httpClient.get<ClientPackageChoice[]>(clientTenantPath(tenant_id, "packages"), {
            ...options,
            params: { ...query, sales_channel_id },
          });
        },
        ...packages.package,
        joinFree(params: ClientJoinFreePackageParams, options?: RequestOptions): Promise<JoinFreePackageResult> {
          return joinFreePackage(freeJoinDepsFor(params.tenant_id, params.sales_channel_id, params.market_id), params, options);
        },
      },

      packageItem: packageItems,

      product: {
        get(params: GetClientProductParams, options?: RequestOptions): Promise<ClientProduct> {
          const identifier = "id" in params ? params.id : params.slug;
          if (!identifier) throw new TypeError("A product read needs its id or its slug; a key is read with getByKey");
          return httpClient.get<ClientProduct>(clientTenantRecordPath(params.tenant_id, "products", identifier), {
            ...options,
            params: packageContextQuery(params),
          });
        },
        getByKey(params: GetClientProductByKeyParams, options?: RequestOptions): Promise<ClientProduct> {
          return httpClient.get<ClientProduct>(
            clientTenantPath(params.tenant_id, `products/by-key/${segment(params.key)}`),
            { ...options, params: packageContextQuery(params) },
          );
        },
        findByIds(params: FindClientProductsByIdsParams, options?: RequestOptions): Promise<PaginatedResponse<ClientProduct>> {
          return httpClient.get<PaginatedResponse<ClientProduct>>(clientTenantPath(params.tenant_id, "products"), {
            ...options,
            params: { ids: params.ids, ...packageContextQuery(params) },
          });
        },
      },

      productVariant: {
        get(params: GetClientProductVariantParams, options?: RequestOptions): Promise<ClientProductVariant> {
          return httpClient.get<ClientProductVariant>(
            `${clientTenantRecordPath(params.tenant_id, "products", params.product_id)}/variants/${segment(params.id)}`,
            { ...options, params: packageQuery(params) },
          );
        },
      },

      bookingService: {
        get(params: GetClientBookingServiceParams, options?: RequestOptions): Promise<ClientBookingService> {
          const identifier = "id" in params ? params.id : params.slug;
          if (!identifier) throw new TypeError("A booking service read needs its id or its slug; a key is read with getByKey");
          return httpClient.get<ClientBookingService>(clientTenantRecordPath(params.tenant_id, "booking-services", identifier), {
            ...options,
            params: packageContextQuery(params),
          });
        },
        getByKey(params: GetClientBookingServiceByKeyParams, options?: RequestOptions): Promise<ClientBookingService> {
          return httpClient.get<ClientBookingService>(
            clientTenantPath(params.tenant_id, `booking-services/by-key/${segment(params.key)}`),
            { ...options, params: packageContextQuery(params) },
          );
        },
        getAvailability(params: GetClientAvailabilityParams, options?: RequestOptions): Promise<AvailabilityResponse> {
          return httpClient.get<AvailabilityResponse>(clientTenantPath(params.tenant_id, "booking-services/availability"), {
            ...options,
            params: {
              ...packageContextQuery(params),
              booking_service_id: params.booking_service_id,
              tenant_location_id: params.tenant_location_id,
              booking_resource_id: params.booking_resource_id,
              from: params.from,
              to: params.to,
              limit: params.limit,
              cursor: params.cursor,
            },
          });
        },
      },

      promotion: {
        get(params: GetClientPromotionParams, options?: RequestOptions): Promise<ClientPromotion> {
          return httpClient.get<ClientPromotion>(clientTenantRecordPath(params.tenant_id, "promotions", params.id), options);
        },
      },

      bookingOffering: {
        get(params: GetClientBookingOfferingParams, options?: RequestOptions): Promise<ClientBookingOffering> {
          return httpClient.get<ClientBookingOffering>(
            clientTenantRecordPath(params.tenant_id, "booking-offerings", params.id),
            { ...options, params: packageQuery(params) },
          );
        },
        findByIds(
          params: FindClientBookingOfferingsByIdsParams,
          options?: RequestOptions,
        ): Promise<PaginatedResponse<ClientBookingOffering>> {
          return httpClient.get<PaginatedResponse<ClientBookingOffering>>(clientTenantPath(params.tenant_id, "booking-offerings"), {
            ...options,
            params: { ids: params.ids, ...packageQuery(params) },
          });
        },
      },

      bookingResource: {
        get(params: GetClientBookingResourceParams, options?: RequestOptions): Promise<ClientBookingResource> {
          return httpClient.get<ClientBookingResource>(
            clientTenantRecordPath(params.tenant_id, "booking-resources", params.id),
            {
              ...options,
              params: { ...packageContextQuery(params), offering_id: params.offering_id },
            },
          );
        },
        findByIds(
          params: FindClientBookingResourcesByIdsParams,
          options?: RequestOptions,
        ): Promise<PaginatedResponse<ClientBookingResource>> {
          return httpClient.get<PaginatedResponse<ClientBookingResource>>(clientTenantPath(params.tenant_id, "booking-resources"), {
            ...options,
            params: { ids: params.ids, offering_id: params.offering_id, ...packageContextQuery(params) },
          });
        },
        find(params: FindClientBookingResourcesParams, options?: RequestOptions): Promise<PaginatedResponse<ClientBookingResource>> {
          return httpClient.get<PaginatedResponse<ClientBookingResource>>(clientTenantPath(params.tenant_id, "booking-resources"), {
            ...options,
            params: {
              offering_id: params.offering_id,
              ...packageContextQuery(params),
              query: params.query,
              category_id: params.category_id,
              limit: params.limit,
              cursor: params.cursor,
            },
          });
        },
      },

      cart: cartApi,

      order: {
        async find(params: ClientFindOrdersParams, options?: RequestOptions): Promise<PaginatedResponse<ClientOrder>> {
          const { tenant_id, ...query } = params;
          await lifecycle.ensureVisitorSession(tenant_id, { type: "checkout" });
          return httpClient.get<PaginatedResponse<ClientOrder>>(clientTenantPath(tenant_id, "orders"), {
            ...options,
            params: query,
          });
        },

        async get(params: ClientGetOrderParams, options?: RequestOptions): Promise<ClientOrder> {
          await orderTokenSession(params.tenant_id, options);
          return httpClient.get<ClientOrder>(orderPath(params.tenant_id, params.id), orderTokenOptions(options));
        },

        fromLink: orderFromLink,

        retainedToken(params: ClientRetainedOrderTokenParams): string | null {
          requireId(params.order_id, "order");
          return typeof globalThis.localStorage === "undefined"
            ? null
            : readOrderToken(checkoutScope(params.tenant_id), params.order_id);
        },

        async findFulfillments(
          params: FindUserOrderFulfillmentsParams,
          options?: RequestOptions,
        ): Promise<PaginatedResponse<UserOrderFulfillment>> {
          await orderTokenSession(params.tenant_id, options);
          return httpClient.get<PaginatedResponse<UserOrderFulfillment>>(
            `${orderPath(params.tenant_id, params.order_id)}/fulfillments`,
            { ...orderTokenOptions(options), params: { limit: params.limit, cursor: params.cursor } },
          );
        },

        async findPayments(params: ClientFindOrderPaymentsParams, options?: RequestOptions): Promise<ClientPayment[]> {
          await orderTokenSession(params.tenant_id, options);
          return httpClient.get<ClientPayment[]>(
            `${orderPath(params.tenant_id, params.order_id)}/payments`,
            orderTokenOptions(options),
          );
        },

        async findOrdersPayments(
          params: ClientFindOrdersPaymentsParams,
          options?: RequestOptions,
        ): Promise<ClientOrderPayments[]> {
          await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
          return httpClient.get<ClientOrderPayments[]>(clientTenantPath(params.tenant_id, "order-payments"), {
            ...options,
            params: { order_ids: params.order_ids },
          });
        },

        async findProducts(params: ClientFindOrderProductsParams, options?: RequestOptions): Promise<OrderProduct[]> {
          await orderTokenSession(params.tenant_id, options);
          return httpClient.get<OrderProduct[]>(`${orderPath(params.tenant_id, params.order_id)}/products`, {
            ...orderTokenOptions(options),
            params: { ids: params.ids },
          });
        },

        async getPayment(params: ClientOrderPaymentParams, options?: RequestOptions): Promise<ClientPayment> {
          await orderTokenSession(params.tenant_id, options);
          return httpClient.get<ClientPayment>(
            `${orderPath(params.tenant_id, params.order_id)}/payments/${segment(params.payment_id)}`,
            orderTokenOptions(options),
          );
        },

        async getInvoice(params: ClientOrderInvoiceParams, options?: RequestOptions): Promise<Invoice> {
          await orderTokenSession(params.tenant_id, options);
          return httpClient.get<Invoice>(
            `${orderPath(params.tenant_id, params.order_id)}/invoices/${segment(params.invoice_id)}`,
            orderTokenOptions(options),
          );
        },

        async resumePayment(
          params: ClientResumeOrderPaymentParams,
          options?: RequestOptions,
        ): Promise<CheckoutPaymentAction> {
          await orderTokenSession(params.tenant_id, options);
          return httpClient.post<CheckoutPaymentAction>(
            `${orderPath(params.tenant_id, params.order_id)}/payment-action`,
            params.return_url !== undefined ? { return_url: params.return_url } : undefined,
            orderTokenOptions(options),
          );
        },

        async downloadAsset(params: ClientDownloadOrderAssetParams, options?: RequestOptions): Promise<DigitalDownload> {
          await orderTokenSession(params.tenant_id, options);
          return httpClient.get<DigitalDownload>(
            `${orderPath(params.tenant_id, params.order_id)}/digital-lines/${segment(params.line_item_id)}/assets/${segment(params.media_id)}/download`,
            orderTokenOptions(options),
          );
        },

        async cancelBookingItem(params: ClientCancelOrderBookingItemParams, options?: RequestOptions): Promise<ClientOrder> {
          requireId(params.credit_id, "credit");
          await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
          return httpClient.post<ClientOrder>(
            `${orderPath(params.tenant_id, params.order_id)}/booking-items/${segment(params.order_booking_item_id)}/cancel`,
            { credit_id: params.credit_id, expected_updated_at: params.expected_updated_at },
            orderTokenOptions(options),
          );
        },

        async rescheduleBookingItem(
          params: ClientRescheduleOrderBookingItemParams,
          options?: RequestOptions,
        ): Promise<ClientOrder> {
          await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
          return httpClient.post<ClientOrder>(
            `${orderPath(params.tenant_id, params.order_id)}/booking-items/${segment(params.order_booking_item_id)}/reschedule`,
            { expected_updated_at: params.expected_updated_at, starts_at: params.starts_at },
            orderTokenOptions(options),
          );
        },

        async answerBookingItem(params: ClientAnswerOrderBookingItemParams, options?: RequestOptions): Promise<ClientOrder> {
          await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
          return httpClient.post<ClientOrder>(
            `${orderPath(params.tenant_id, params.order_id)}/booking-items/${segment(params.order_booking_item_id)}/response`,
            { starts_at: params.starts_at, answer: params.answer },
            orderTokenOptions(options),
          );
        },

        answerBookingByLink(params: AnswerBookingByLinkParams, options?: RequestOptions): Promise<BookingAnswerResult> {
          return apiConfig.publicHttpClient.post<BookingAnswerResult>(
            clientTenantPath(params.tenant_id, "orders/booking-response"),
            { token: params.token, answer: params.answer },
            options,
          );
        },

        disputeIdentity(params: ClientDisputeOrderIdentityParams, options?: RequestOptions): Promise<void> {
          return httpClient.post<void>(
            `${orderPath(params.tenant_id, requireId(params.order_id, "order"))}/dispute-identity`,
            undefined,
            options,
          );
        },
      },

      library: {
        async find(params: FindLibraryParams, options?: RequestOptions): Promise<PaginatedResponse<LibraryItem>> {
          const { tenant_id, ...query } = params;
          await lifecycle.ensureVisitorSession(tenant_id, { type: "checkout" });
          return httpClient.get<PaginatedResponse<LibraryItem>>(
            clientTenantPath(tenant_id, "digital-products/library"),
            { ...options, params: query },
          );
        },

        async getProduct(params: GetLibraryProductParams, options?: RequestOptions): Promise<LibraryProduct> {
          await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
          const { tenant_id, product_id, ...query } = params;
          return httpClient.get<LibraryProduct>(
            clientTenantPath(tenant_id, `digital-products/library/${segment(product_id)}`),
            { ...options, params: query },
          );
        },

        async findAssets(params: FindLibraryAssetsParams, options?: RequestOptions): Promise<PaginatedResponse<LibraryAsset>> {
          await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
          const { tenant_id, product_id, ...query } = params;
          return httpClient.get<PaginatedResponse<LibraryAsset>>(
            clientTenantPath(tenant_id, `digital-products/library/${segment(product_id)}/assets`),
            { ...options, params: query },
          );
        },

        async download(params: DownloadLibraryAssetParams, options?: RequestOptions): Promise<DigitalDownload> {
          await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
          const { tenant_id, product_id, media_id, ...query } = params;
          return httpClient.get<DigitalDownload>(
            clientTenantPath(tenant_id, `digital-products/${segment(product_id)}/assets/${segment(media_id)}/download`),
            { ...options, params: query },
          );
        },
      },

      paymentMethod: {
        async find(
          params: ClientFindPaymentMethodsParams,
          options?: RequestOptions,
        ): Promise<PaginatedResponse<ClientPaymentMethod>> {
          await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
          return paymentMethods.find(params, options);
        },
        async get(params: ClientGetPaymentMethodParams, options?: RequestOptions): Promise<ClientPaymentMethod> {
          await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
          return paymentMethods.get(params, options);
        },
        async requestSetup(
          params: ClientRequestPaymentMethodSetupParams,
          options?: RequestOptions,
        ): Promise<ClientPaymentMethod> {
          await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
          return paymentMethods.requestSetup(params, options);
        },
        async startSetup(
          params: ClientGetPaymentMethodParams,
          options?: RequestOptions,
        ): Promise<ClientPaymentMethodSetupStart> {
          await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
          return paymentMethods.startSetup(params, options);
        },
        async completeSetup(
          params: ClientGetPaymentMethodParams,
          options?: RequestOptions,
        ): Promise<ClientPaymentMethod> {
          await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
          return paymentMethods.completeSetup(params, options);
        },
        async cancelSetup(
          params: ClientCancelPaymentMethodSetupParams,
          options?: RequestOptions,
        ): Promise<ClientPaymentMethod> {
          await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
          return paymentMethods.cancelSetup(params, options);
        },
        async revoke(params: ClientRevokePaymentMethodParams, options?: RequestOptions): Promise<ClientPaymentMethod> {
          await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
          return paymentMethods.revoke(params, options);
        },
      },

      packageOffering: packages.packageOffering,
      packageMember: packages.packageMember,

      minimumProgress: {
        async get(params: ClientGetMinimumProgressParams, options?: RequestOptions): Promise<MinimumProgress> {
          const { tenant_id, ...query } = params;
          await lifecycle.ensureVisitorSession(tenant_id, { type: "checkout" });
          return httpClient.get<MinimumProgress>(clientTenantPath(tenant_id, "minimum-progress"), {
            ...options,
            params: query,
          });
        },
      },

      rental: {
        async find(params: FindUserRentalsParams, options?: RequestOptions): Promise<PaginatedResponse<UserRental>> {
          const { tenant_id, ...query } = params;
          await lifecycle.ensureVisitorSession(tenant_id, { type: "checkout" });
          return httpClient.get<PaginatedResponse<UserRental>>(clientTenantPath(tenant_id, "rentals"), {
            ...options,
            params: query,
          });
        },

        async get(params: GetUserRentalParams, options?: RequestOptions): Promise<UserRental> {
          await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
          return httpClient.get<UserRental>(clientTenantRecordPath(params.tenant_id, "rentals", params.id), options);
        },
      },

      return: {
        async create(params: ClientCreateReturnParams, options?: RequestOptions): Promise<ClientReturn> {
          requireId(params.id, "return");
          if (params.type.type === "order") await orderTokenSession(params.tenant_id, options);
          else await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
          const { tenant_id, ...body } = params;
          return httpClient.post<ClientReturn>(
            clientTenantPath(tenant_id, "returns"),
            body,
            params.type.type === "order" ? orderTokenOptions(options) : options,
          );
        },

        async get(params: ClientGetReturnParams, options?: RequestOptions): Promise<ClientReturnDetail> {
          await orderTokenSession(params.tenant_id, options);
          return httpClient.get<ClientReturnDetail>(
            clientTenantRecordPath(params.tenant_id, "returns", params.id),
            orderTokenOptions(options),
          );
        },

        async cancel(params: ClientCancelReturnParams, options?: RequestOptions): Promise<ClientReturn> {
          await orderTokenSession(params.tenant_id, options);
          return httpClient.post<ClientReturn>(
            `${clientTenantRecordPath(params.tenant_id, "returns", params.id)}/cancel`,
            { expected_updated_at: params.expected_updated_at },
            orderTokenOptions(options),
          );
        },

        async updateTrackings(params: ClientUpdateReturnTrackingsParams, options?: RequestOptions): Promise<ClientReturn> {
          await orderTokenSession(params.tenant_id, options);
          return httpClient.post<ClientReturn>(
            `${clientTenantRecordPath(params.tenant_id, "returns", params.id)}/trackings`,
            { expected_updated_at: params.expected_updated_at, trackings: params.trackings },
            orderTokenOptions(options),
          );
        },

        async find(params: ClientFindReturnsParams, options?: RequestOptions): Promise<PaginatedResponse<ClientReturn>> {
          const { tenant_id, ...query } = params;
          if (query.order_id) await orderTokenSession(tenant_id, options);
          else await lifecycle.ensureVisitorSession(tenant_id, { type: "checkout" });
          return httpClient.get<PaginatedResponse<ClientReturn>>(clientTenantPath(tenant_id, "returns"), {
            ...(query.order_id ? orderTokenOptions(options) : options),
            params: query,
          });
        },

        async getOrderOptions(params: ClientGetOrderReturnOptionsParams, options?: RequestOptions): Promise<OrderReturnOptions> {
          await orderTokenSession(params.tenant_id, options);
          return httpClient.get<OrderReturnOptions>(
            clientTenantPath(params.tenant_id, `returns/orders/${segment(params.order_id)}/options`),
            orderTokenOptions(options),
          );
        },

        async findRentalOptions(
          params: FindRentalReturnOptionsParams & { tenant_id: string },
          options?: RequestOptions,
        ): Promise<PaginatedResponse<RentalReturnUnitOption>> {
          await lifecycle.ensureVisitorSession(params.tenant_id, { type: "checkout" });
          const { tenant_id, rental_id, ...query } = params;
          return httpClient.get<PaginatedResponse<RentalReturnUnitOption>>(
            clientTenantPath(tenant_id, `returns/rentals/${segment(rental_id)}/options`),
            { ...options, params: query },
          );
        },
      },
    },

    companies: createClientCompanyApi(httpClient, (tenantId) => lifecycle.ensureVisitorSession(tenantId, { type: "checkout" })),

    actions: {
      async track(params: TrackActionParams, options?: RequestOptions): Promise<void> {
        const post = (id: string) =>
          httpClient.post<void>(
            clientTenantPath(params.tenant_id, "actions/track"),
            params.data !== undefined ? { id, key: params.key, data: params.data } : { id, key: params.key },
            options,
          );
        if (!lifecycle.hasSession()) throw new ArkyError("no_session", "An action needs the visitor's session first");
        if (params.id !== undefined) {
          requireId(params.id, "action");
          await post(params.id);
          return;
        }
        await runDurableCreate({
          key: flows.pendingKey("action", `${params.tenant_id}:${params.key}`),
          label: "action",
          input: { tenant_id: params.tenant_id, key: params.key, data: params.data ?? null },
          appId: () => flows.appId("action"),
          send: (id) => post(id),
          confirms: () => true,
        });
      },
    },

    experiments: {
      async use(params: UseExperimentParams, options?: RequestOptions): Promise<ExperimentUseResponse> {
        return httpClient.post<ExperimentUseResponse>(
          clientTenantPath(params.tenant_id, `experiments/${segment(params.key)}/use`),
          undefined,
          options,
        );
      },

      async useMany(params: UseExperimentsParams, options?: RequestOptions): Promise<UsedExperiments> {
        return httpClient.post<UsedExperiments>(
          clientTenantPath(params.tenant_id, "experiments/use"),
          { keys: params.keys },
          options,
        );
      },
    },
  };
};
