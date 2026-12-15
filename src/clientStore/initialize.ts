import { atom, computed } from "nanostores";
import { CartError } from "../types/cartSelection";
import type { ClientMarket, ClientSetup } from "../types/client";
import type { PaginatedResponse } from "../types/common";
import type { RequestOptions } from "../types/api";
import type { ClientSession } from "../services/clientSessions";
import { isValidKey } from "../utils/keyValidation";
import { isOrderToken } from "../utils/orderToken";
import { requireId } from "../utils/ids";
import { requireTenantId } from "../utils/tenantTarget";
import { createClient, type ClientContext, type ClientTarget } from "../index";
import { bindStoreCartScope, type AnonymousAction, type EnterClientSignInPinParams, type OrderFromLinkParams, type RequestClientSignInCodeParams, type VerifyClientSignInCodeParams } from "../api/client";
import type {
  ClientCompanyIdentityAccess,
  ClientCompanyLocation,
  ClientCreateCompanyIdentityAccessParams,
  ClientCreateCompanyLocationParams,
  ClientDeleteCompanyIdentityAccessParams,
  ClientDeleteCompanyLocationParams,
  ClientFindCompanyIdentityAccessParams,
  ClientFindCompanyLocationsParams,
  ClientFindCompanyAssignableAccessParams,
  ClientGetCompanyAccessParams,
  ClientGetCompanyLocationParams,
  ClientResendCompanyInviteParams,
  ClientUpdateCompanyIdentityAccessParams,
  ClientUpdateCompanyLocationParams,
  ClientUpdateCompanyParams,
} from "../types/company";
import type {
  ClientCreateMediaParams,
  ClientRecord,
  ClientRecordFileLinkParams,
  ClientFindMediaParams,
  ClientFindRecordsParams,
  ClientGetCollectionByKeyParams,
  ClientGetCollectionParams,
  ClientGetRecordByKeyParams,
  ClientGetRecordParams,
  ClientShareRecordParams,
} from "../types/content";
import type { LoadContentParams, LoadContentRecordsParams, LoadedContent, LoadedContentFor } from "../types/contentView";
import type {
  AcceptDelegateInviteParams,
  CreateDelegateIdentityParams,
  DeleteDelegateParams,
  FindDelegateInvitesParams,
  FindDelegatesParams,
  GetIdentityDelegatesParams,
  HandoverDelegateChannelParams,
  InviteDelegateParams,
  ResendDelegateInviteParams,
  SetDelegateStatusParams,
  VerifyDelegateHandoverChannelParams,
} from "../types/delegate";
import type { RecordExperimentExposureParams, UseExperimentParams, UseExperimentsParams } from "../types/experiment";
import type { ClientGetMinimumProgressParams, FindUserOrderFulfillmentsParams } from "../types/fulfillment";
import type {
  AnswerBookingByLinkParams,
  ClientAnswerOrderBookingItemParams,
  ClientCancelOrderBookingItemParams,
  ClientDisputeOrderIdentityParams,
  ClientDownloadOrderAssetParams,
  ClientFindOrderPaymentsParams,
  ClientFindOrderProductsParams,
  ClientFindOrdersParams,
  ClientFindOrdersPaymentsParams,
  ClientGetOrderParams,
  ClientOrderInvoiceParams,
  ClientOrderPaymentParams,
  ClientRescheduleOrderBookingItemParams,
  ClientResumeOrderPaymentParams,
  ClientRetainedOrderTokenParams,
} from "../types/order";
import type {
  FindClientCatalogItemsParams,
  GetClientCatalogAccessParams,
} from "../types/price";
import type {
  FindClientAccessOfferingsParams,
  GetClientAccessOfferingByKeyParams,
  GetClientAccessOfferingParams,
} from "../types/accessOffering";
import type {
  ClientCancelSubscriptionParams,
  ClientChangeSubscriptionTermsParams,
  ClientFindSubscriptionHistoryParams,
  ClientFindSubscriptionsParams,
  ClientGetSubscriptionDeliveryOptionsParams,
  ClientGetSubscriptionParams,
  ClientGetSubscriptionTermsParams,
  ClientPauseSubscriptionParams,
  ClientReviewSwitchSubscriptionParams,
  ClientSelectSubscriptionPaymentMethodParams,
  ClientSkipNextSubscriptionRenewalParams,
  ClientSubscriptionActionParams,
  ClientSwitchSubscriptionParams,
  ClientWithdrawSubscriptionTermsParams,
  JoinFreeSubscriptionParams,
  JoinNewsletterParams,
} from "../types/subscription";
import type {
  ClientCancelPaymentMethodSetupParams,
  ClientFindPaymentMethodsParams,
  ClientGetPaymentMethodParams,
  ClientRequestPaymentMethodSetupParams,
  ClientRevokePaymentMethodParams,
} from "../types/payment";
import type {
  DownloadLibraryAssetParams,
  FindClientBookingOfferingsByIdsParams,
  FindClientBookingOfferingsParams,
  FindClientBookingResourcesByIdsParams,
  FindClientBookingResourcesParams,
  FindClientBookingServicesByIdsParams,
  FindClientProductsByIdsParams,
  FindClientProductVariantsByIdsParams,
  FindClientProductVariantsParams,
  FindLibraryAssetsParams,
  FindLibraryParams,
  GetClientAvailabilityParams,
  GetClientBookingOfferingParams,
  GetClientBookingResourceParams,
  GetClientBookingServiceByKeyParams,
  GetClientBookingServiceParams,
  GetClientProductByKeyParams,
  GetClientProductParams,
  GetClientProductVariantByIdParams,
  GetClientProductVariantParams,
  GetLibraryProductParams,
} from "../types/product";
import type { GetClientPromotionParams } from "../types/promotion";
import type { FindUserRentalsParams, GetUserRentalParams } from "../types/rental";
import type {
  ClientCancelReturnParams,
  ClientCreateReturnParams,
  ClientFindReturnsParams,
  ClientGetOrderReturnOptionsParams,
  ClientGetReturnParams,
  ClientUpdateReturnTrackingsParams,
  FindRentalReturnOptionsParams,
} from "../types/return";
import type {
  ClientAgentProposalParams,
  ClientFindConversationMessagesParams,
  ClientFindConversationsParams,
  ClientGetConversationMediaLinkParams,
  ClientGetConversationMessageParams,
  ClientGetConversationParams,
  MarkClientConversationReadParams,
  SendConversationMessageParams,
  StartConversationParams,
  StreamConversationMessageParams,
  SubmitAgentFeedbackParams,
} from "../types/support";
import type { TrackActionParams } from "../types/action";
import type { SendPageViewParams } from "../types/pageView";
import type { FindClientLocationsParams, FindClientMarketsParams, ClientGetLocationParams, ClientGetMarketByKeyParams, ClientGetMarketParams } from "../types/client";
import type { OwnChannelParams } from "../types/user";
import { cartScopeKey } from "../services/cartSelection";
import { createBookingCalendar, type BookingCalendar } from "./bookingCalendar";
import { createCartStore, type CartScope, type CartStore, type CartStoreContext } from "./cart";
import { createCheckoutFlow, type CheckoutFlow } from "./checkoutFlow";
import type { ArkyCartScope, ArkyStoreConfig } from "./types";

type WithoutTenant<T> = T extends unknown ? Omit<T, "tenant_id"> : never;

type WithoutCommerceScope<T> = T extends unknown ? Omit<T, "tenant_id" | "sales_channel_id"> : never;

function cleanContextKey(value: string | undefined, label: string): string {
  const key = value?.trim() ?? "";
  if (key && !isValidKey(key)) throw new TypeError(`The ${label} must be a valid exact key`);
  return key;
}

function initializeStoreCore(target: ClientTarget, config: ArkyStoreConfig) {
  const tenantId = requireTenantId(target?.tenantId);
  const salesChannelId = requireId(target?.salesChannelId, "sales channel");
  const client = createClient(config);
  const session = atom<ClientSession | null>(client.session);
  const setup = atom<ClientSetup | null>(null);
  const locale = atom(config.locale?.trim() ?? "");
  const market_key = atom(cleanContextKey(config.market, "market"));
  const resolvedMarket = atom<ClientMarket | null>(null);
  const market = computed([market_key, resolvedMarket], (key, value) => (key && value?.key === key ? value : null));
  const currency = computed(market, (value) => value?.currency ?? null);

  let contextRevision = 0;
  let sessionRequest: Promise<ClientSession | null> | null = null;
  let setupRequest: { key: string; read: Promise<ClientSetup> } | null = null;
  let marketRequest: { key: string; read: Promise<ClientMarket> } | null = null;

  const cartStores = new Map<string, CartStore>();
  const contextInvalidators = new Set<() => void>();
  const languageListeners = new Set<() => void>();
  const checkoutFlows = new Map<string, CheckoutFlow>();
  const bookingCalendars = new Map<string, BookingCalendar>();

  function invalidateContext(): void {
    contextRevision += 1;
    for (const invalidate of contextInvalidators) invalidate();
  }

  function sameBuyer(left: ClientSession | null, right: ClientSession | null): boolean {
    return left?.identity_id === right?.identity_id && left?.type === right?.type;
  }

  function synchronizeSession(): void {
    const current = client.session;
    const previous = session.get();
    if (!sameBuyer(current, previous)) invalidateContext();
    session.set(current);
  }

  client.onAuthStateChanged(synchronizeSession);

  function requireLocale(): string {
    const value = locale.get();
    if (!value) throw new TypeError("Set the storefront language with setContext({ locale }) first");
    return value;
  }

  function appId(label: string): string {
    return requireId(config.createId(), label);
  }

  function appOrderToken(): string {
    const token = config.createOrderToken();
    if (!isOrderToken(token)) {
      throw new TypeError("createOrderToken must answer an order token: 32 random bytes in canonical base64url after arky_ot_");
    }
    return token;
  }

  async function resolveMarket(key: string, options?: RequestOptions): Promise<ClientMarket> {
    const existing = resolvedMarket.get();
    if (existing && existing.key === key) return existing;
    const revision = contextRevision;
    const currentRead = marketRequest;
    const read =
      currentRead && currentRead.key === key
        ? currentRead.read
        : (async () => {
            const value = await client.tenant.market.getByKey({ tenant_id: tenantId, key }, options);
            if (revision !== contextRevision || key !== market_key.get()) {
              throw new CartError("context_changed", "The market changed while loading the market");
            }
            if (value.key !== key) {
              throw new CartError("answer_mismatch", "The market read didn't confirm the selected key");
            }
            resolvedMarket.set(value);
            return value;
          })().finally(() => {
            if (marketRequest?.read === read) marketRequest = null;
          });
    if (!currentRead || currentRead.key !== key) marketRequest = { key, read };
    return read;
  }

  async function loadSetup(options?: RequestOptions): Promise<ClientSetup> {
    const key = market_key.get();
    const revision = contextRevision;
    const currentRead = setupRequest;
    const read =
      currentRead && currentRead.key === key
        ? currentRead.read
        : (async () => {
            const [result, value] = await Promise.all([
              client.getSetup({ tenant_id: tenantId }, options),
              key ? resolveMarket(key, options) : Promise.resolve(null),
            ]);
            if (revision !== contextRevision || key !== market_key.get()) {
              throw new CartError("context_changed", "The market changed while the tenant setup was loading");
            }
            setup.set(result);
            if (value) resolvedMarket.set(value);
            return result;
          })().finally(() => {
            if (setupRequest?.read === read) setupRequest = null;
          });
    if (!currentRead || currentRead.key !== key) setupRequest = { key, read };
    return read;
  }

  async function ensureMarketId(): Promise<string | undefined> {
    const key = market_key.get();
    if (!key) return undefined;
    const value = await resolveMarket(key);
    return value.key === key ? value.id : undefined;
  }

  async function ensureSession(): Promise<ClientSession | null> {
    synchronizeSession();
    if (client.hasSession) return client.session;
    if (!sessionRequest) {
      sessionRequest = client.identity
        .ensureSession(tenantId, { type: "checkout" })
        .then(() => client.session)
        .finally(() => {
          sessionRequest = null;
        });
    }
    const result = await sessionRequest;
    synchronizeSession();
    return result;
  }

  function setContext(context: ClientContext): void {
    if (context.market !== undefined) {
      const nextMarket = cleanContextKey(context.market, "market");
      if (nextMarket !== market_key.get()) {
        market_key.set(nextMarket);
        resolvedMarket.set(null);
        invalidateContext();
      }
    }
    if (context.locale !== undefined) {
      const nextLocale = context.locale.trim();
      if (nextLocale !== locale.get()) {
        for (const store of cartStores.values()) store.quote_result.set(null);
        locale.set(nextLocale);
        for (const listener of languageListeners) listener();
      }
    }
  }

  async function beginCartOperation(): Promise<CartScope> {
    synchronizeSession();
    const requestedSession = client.session;
    const requestedRevision = contextRevision;
    const resolvedMarketId = await ensureMarketId();
    await ensureSession();
    const current = client.session;
    const revision = contextRevision;
    if (!current || (requestedSession && requestedRevision !== revision)) {
      throw new CartError("context_changed", "The buyer or the store context changed; reload the cart");
    }
    const isCurrent = () => revision === contextRevision && sameBuyer(client.session, current);
    return {
      identityId: current.identity_id,
      marketId: resolvedMarketId,
      isCurrent,
      assertCurrent() {
        if (!isCurrent()) throw new CartError("context_changed", "The buyer or the store context changed during the cart operation");
      },
    };
  }

  function marketContext(marketKey: string): Pick<CartStoreContext, "assertMarket" | "beginCartOperation"> {
    function assertMarket(): void {
      if (market_key.get() !== marketKey) {
        throw new CartError("context_changed", "This cart store belongs to another market; take the current market's from commerce.cart");
      }
    }
    return {
      assertMarket,
      async beginCartOperation() {
        assertMarket();
        return beginCartOperation();
      },
    };
  }

  function currentMarketId(): string | undefined {
    const key = market_key.get();
    if (!key) return undefined;
    const value = resolvedMarket.get();
    return value?.key === key ? value.id : undefined;
  }

  bindStoreCartScope(client.commerce.cart, {
    tenantId,
    salesChannelId,
    marketId: currentMarketId,
    language: () => locale.get() || undefined,
  });

  function commerceContext<T extends object, Result>(params: T): Result {
    const marketId = currentMarketId();
    const language = locale.get() || undefined;
    return {
      ...params,
      tenant_id: tenantId,
      sales_channel_id: salesChannelId,
      ...(marketId !== undefined && !("market_id" in params) ? { market_id: marketId } : {}),
      ...(language !== undefined && !("language" in params) ? { language } : {}),
    } as Result;
  }

  function cart(scope: ArkyCartScope = {}): CartStore {
    const marketKey = market_key.get();
    const key = cartScopeKey(scope, marketKey);
    const existing = cartStores.get(key);
    if (existing) return existing;
    const { store, invalidate } = createCartStore(
      {
        client,
        tenantId,
        salesChannelId,
        marketId: currentMarketId,
        locale,
        requireLocale,
        appId,
        appOrderToken,
        ...marketContext(marketKey),
      },
      { buyer: scope.buyer, ...(scope.tier !== undefined ? { tier: scope.tier } : {}) },
    );
    cartStores.set(key, store);
    contextInvalidators.add(invalidate);
    return store;
  }

  function checkoutFlow(scope: ArkyCartScope = {}): CheckoutFlow {
    const marketKey = market_key.get();
    const key = cartScopeKey(scope, marketKey);
    const existing = checkoutFlows.get(key);
    if (existing) return existing;
    const { flow, invalidate } = createCheckoutFlow(
      { client, tenantId, loadSetup, beginCartOperation: marketContext(marketKey).beginCartOperation, appId, appOrderToken },
      cart(scope),
    );
    checkoutFlows.set(key, flow);
    contextInvalidators.add(invalidate);
    return flow;
  }

  function bookingCalendar(scope: ArkyCartScope = {}): BookingCalendar {
    const key = cartScopeKey(scope, market_key.get());
    const existing = bookingCalendars.get(key);
    if (existing) return existing;
    const { calendar, invalidate, relabel } = createBookingCalendar(
      { client, tenantId, salesChannelId, marketId: currentMarketId, ensureMarketId, locale, requireLocale },
      cart(scope),
    );
    bookingCalendars.set(key, calendar);
    contextInvalidators.add(invalidate);
    languageListeners.add(relabel);
    return calendar;
  }

  return {
    client,
    session,
    setup,
    market,
    market_key,
    locale,
    currency,
    onAuthStateChanged: client.onAuthStateChanged,
    get hasSession() {
      return client.hasSession;
    },
    get isAuthenticated() {
      return client.isAuthenticated;
    },
    get actAs() {
      return client.actAs;
    },
    setActAs: client.setActAs,
    getSetup: (options?: RequestOptions) => client.getSetup({ tenant_id: tenantId }, options),
    setContext,
    getMarket: () => market_key.get(),
    getLocale: () => locale.get(),
    identity: {
      openAnonymous: (action: AnonymousAction, options?: RequestOptions) =>
        client.identity.openAnonymous({ tenant_id: tenantId, action }, options),
      ensureSession: (action: AnonymousAction = { type: "checkout" }) => client.identity.ensureSession(tenantId, action),
      requestCode: (params: Omit<RequestClientSignInCodeParams, "tenant_id">) =>
        client.identity.requestCode({ tenant_id: tenantId, ...params }),
      verify: (params: Omit<VerifyClientSignInCodeParams, "tenant_id">) =>
        client.identity.verify({ tenant_id: tenantId, ...params }),
      enterPin: (params: Omit<EnterClientSignInPinParams, "tenant_id">) =>
        client.identity.enterPin({ tenant_id: tenantId, ...params }),
      requestChannelCode: client.identity.requestChannelCode,
      verifyChannel: client.identity.verifyChannel,
      removeChannel: client.identity.removeChannel,
      get visitorToken() {
        return client.identity.visitorToken;
      },
      refresh: client.identity.refresh,
      logout: client.identity.logout,
      changePin: client.identity.changePin,
      deleteMe: client.identity.deleteMe,
      getMe: client.identity.getMe,
      updateMe: client.identity.updateMe,
      getMyTenants: client.identity.getMyTenants,
      getFile: client.identity.getFile,
      exportMe: client.identity.exportMe,
      resubscribe: (params: OwnChannelParams, options?: RequestOptions) =>
        client.identity.resubscribe({ tenant_id: tenantId, ...params }, options),
      unsubscribe: (params: OwnChannelParams, options?: RequestOptions) =>
        client.identity.unsubscribe({ tenant_id: tenantId, ...params }, options),
      push: client.identity.push,
      bookings: client.identity.bookings,
    },
    newsletter: {
      requestCode: (params: Parameters<typeof client.newsletter.requestCode>[0] extends infer P ? Omit<P, "tenant_id"> : never) =>
        client.newsletter.requestCode({ tenant_id: tenantId, ...params }),
      join: async (params: JoinNewsletterParams, options?: RequestOptions) => {
        const marketId = (await ensureMarketId()) ?? "";
        return client.newsletter.join({ tenant_id: tenantId, sales_channel_id: salesChannelId, market_id: marketId, ...params }, options);
      },
    },
    broadcast: client.broadcast,
    tenant: {
      country: client.tenant.country,
      location: {
        find: (params: Omit<FindClientLocationsParams, "tenant_id"> = {}, options?: RequestOptions) =>
          client.tenant.location.find({ tenant_id: tenantId, ...params }, options),
        get: (params: Omit<ClientGetLocationParams, "tenant_id">, options?: RequestOptions) =>
          client.tenant.location.get({ tenant_id: tenantId, ...params }, options),
      },
      market: {
        find: (params: Omit<FindClientMarketsParams, "tenant_id"> = {}, options?: RequestOptions) =>
          client.tenant.market.find({ tenant_id: tenantId, ...params }, options),
        get: (params: Omit<ClientGetMarketParams, "tenant_id">, options?: RequestOptions) =>
          client.tenant.market.get({ tenant_id: tenantId, ...params }, options),
        getByKey: (params: Omit<ClientGetMarketByKeyParams, "tenant_id">, options?: RequestOptions) =>
          client.tenant.market.getByKey({ tenant_id: tenantId, ...params }, options),
        getCurrent: () => {
          const key = market_key.get();
          if (!key) throw new CartError("not_ready", "Set the storefront market with setContext({ market }) first");
          return resolveMarket(key);
        },
      },
      load: loadSetup,
    },
    media: {
      find: (params: Omit<ClientFindMediaParams, "tenant_id">, options?: RequestOptions) =>
        client.media.find({ tenant_id: tenantId, ...params }, options),
      create: (params: Omit<ClientCreateMediaParams, "tenant_id">, options?: RequestOptions) =>
        client.media.create({ tenant_id: tenantId, ...params }, options),
    },
    content: {
      collection: {
        get: (params: WithoutTenant<ClientGetCollectionParams>, options?: RequestOptions) =>
          client.content.collection.get({ ...params, tenant_id: tenantId } as ClientGetCollectionParams, options),
        getByKey: (params: WithoutTenant<ClientGetCollectionByKeyParams>, options?: RequestOptions) =>
          client.content.collection.getByKey({ tenant_id: tenantId, ...params }, options),
      },
      record: {
        find: (params: WithoutTenant<ClientFindRecordsParams>, options?: RequestOptions) =>
          client.content.record.find({ ...params, tenant_id: tenantId } as ClientFindRecordsParams, options),
        get: (params: WithoutTenant<ClientGetRecordParams>, options?: RequestOptions) =>
          client.content.record.get({ ...params, tenant_id: tenantId } as ClientGetRecordParams, options),
        getByKey: (params: WithoutTenant<ClientGetRecordByKeyParams>, options?: RequestOptions) =>
          client.content.record.getByKey({ tenant_id: tenantId, ...params }, options),
        create: (params: WithoutTenant<import("../types/content").ClientCreateRecordParams>, options?: RequestOptions) =>
          client.content.record.create({ ...params, tenant_id: tenantId }, options),
        fileLink: (params: WithoutTenant<ClientRecordFileLinkParams>, options?: RequestOptions) =>
          client.content.record.fileLink({ tenant_id: tenantId, ...params }, options),
        share: (params: WithoutTenant<ClientShareRecordParams>, options?: RequestOptions) =>
          client.content.record.share({ tenant_id: tenantId, ...params }, options),
      },
      load: <P extends LoadContentParams>(params: P, options?: RequestOptions): Promise<LoadedContentFor<P>> =>
        client.content.load({ ...params, tenant_id: tenantId, locale: options?.locale ?? locale.get() }, options) as Promise<
          LoadedContentFor<P>
        >,
      loadRecords: (
        params: WithoutTenant<LoadContentRecordsParams>,
        options?: RequestOptions,
      ): Promise<PaginatedResponse<LoadedContent<ClientRecord>>> =>
        client.content.loadRecords({ ...params, tenant_id: tenantId, locale: options?.locale ?? locale.get() }, options),
    },
    commerce: {
      accessOffering: {
        find: (params: WithoutCommerceScope<FindClientAccessOfferingsParams> = {}, options?: RequestOptions) =>
          client.commerce.accessOffering.find(
            commerceContext<WithoutCommerceScope<FindClientAccessOfferingsParams>, FindClientAccessOfferingsParams>(params),
            options,
          ),
        get: (params: WithoutCommerceScope<GetClientAccessOfferingParams>, options?: RequestOptions) =>
          client.commerce.accessOffering.get(
            commerceContext<WithoutCommerceScope<GetClientAccessOfferingParams>, GetClientAccessOfferingParams>(params),
            options,
          ),
        getByKey: (params: WithoutCommerceScope<GetClientAccessOfferingByKeyParams>, options?: RequestOptions) =>
          client.commerce.accessOffering.getByKey(
            commerceContext<WithoutCommerceScope<GetClientAccessOfferingByKeyParams>, GetClientAccessOfferingByKeyParams>(params),
            options,
          ),
      },
      catalog: {
        getAccess: (params: WithoutCommerceScope<GetClientCatalogAccessParams> = {}, options?: RequestOptions) =>
          client.commerce.catalog.getAccess(
            commerceContext<WithoutCommerceScope<GetClientCatalogAccessParams>, GetClientCatalogAccessParams>(params),
            options,
          ),
        findItems: (params: WithoutCommerceScope<FindClientCatalogItemsParams>, options?: RequestOptions) =>
          client.commerce.catalog.findItems(
            commerceContext<WithoutCommerceScope<FindClientCatalogItemsParams>, FindClientCatalogItemsParams>(params),
            options,
          ),
      },
      product: {
        get: (params: WithoutCommerceScope<GetClientProductParams>, options?: RequestOptions) =>
          client.commerce.product.get(commerceContext<WithoutCommerceScope<GetClientProductParams>, GetClientProductParams>(params), options),
        getByKey: (params: WithoutCommerceScope<GetClientProductByKeyParams>, options?: RequestOptions) =>
          client.commerce.product.getByKey(commerceContext<WithoutCommerceScope<GetClientProductByKeyParams>, GetClientProductByKeyParams>(params), options),
        findByIds: (params: WithoutCommerceScope<FindClientProductsByIdsParams>, options?: RequestOptions) =>
          client.commerce.product.findByIds(commerceContext<WithoutCommerceScope<FindClientProductsByIdsParams>, FindClientProductsByIdsParams>(params), options),
      },
      productVariant: {
        find: (params: WithoutCommerceScope<FindClientProductVariantsParams>, options?: RequestOptions) =>
          client.commerce.productVariant.find(commerceContext<WithoutCommerceScope<FindClientProductVariantsParams>, FindClientProductVariantsParams>(params), options),
        findByIds: (params: WithoutCommerceScope<FindClientProductVariantsByIdsParams>, options?: RequestOptions) =>
          client.commerce.productVariant.findByIds(commerceContext<WithoutCommerceScope<FindClientProductVariantsByIdsParams>, FindClientProductVariantsByIdsParams>(params), options),
        getById: (params: WithoutCommerceScope<GetClientProductVariantByIdParams>, options?: RequestOptions) =>
          client.commerce.productVariant.getById(commerceContext<WithoutCommerceScope<GetClientProductVariantByIdParams>, GetClientProductVariantByIdParams>(params), options),
        get: (params: WithoutCommerceScope<GetClientProductVariantParams>, options?: RequestOptions) =>
          client.commerce.productVariant.get(commerceContext<WithoutCommerceScope<GetClientProductVariantParams>, GetClientProductVariantParams>(params), options),
      },
      bookingService: {
        findByIds: (params: WithoutCommerceScope<FindClientBookingServicesByIdsParams>, options?: RequestOptions) =>
          client.commerce.bookingService.findByIds(
            commerceContext<WithoutCommerceScope<FindClientBookingServicesByIdsParams>, FindClientBookingServicesByIdsParams>(params),
            options,
          ),
        get: (params: WithoutCommerceScope<GetClientBookingServiceParams>, options?: RequestOptions) =>
          client.commerce.bookingService.get(commerceContext<WithoutCommerceScope<GetClientBookingServiceParams>, GetClientBookingServiceParams>(params), options),
        getByKey: (
          params: WithoutCommerceScope<GetClientBookingServiceByKeyParams>,
          options?: RequestOptions,
        ) =>
          client.commerce.bookingService.getByKey(
            commerceContext<WithoutCommerceScope<GetClientBookingServiceByKeyParams>, GetClientBookingServiceByKeyParams>(params),
            options,
          ),
        getAvailability: (
          params: WithoutCommerceScope<GetClientAvailabilityParams>,
          options?: RequestOptions,
        ) =>
          client.commerce.bookingService.getAvailability(
            commerceContext<WithoutCommerceScope<GetClientAvailabilityParams>, GetClientAvailabilityParams>(params),
            options,
          ),
      },
      promotion: {
        get: (params: WithoutTenant<GetClientPromotionParams>, options?: RequestOptions) =>
          client.commerce.promotion.get({ tenant_id: tenantId, ...params }, options),
      },
      bookingOffering: {
        find: (params: WithoutCommerceScope<FindClientBookingOfferingsParams>, options?: RequestOptions) =>
          client.commerce.bookingOffering.find(commerceContext<WithoutCommerceScope<FindClientBookingOfferingsParams>, FindClientBookingOfferingsParams>(params), options),
        get: (params: WithoutCommerceScope<GetClientBookingOfferingParams>, options?: RequestOptions) =>
          client.commerce.bookingOffering.get(commerceContext<WithoutCommerceScope<GetClientBookingOfferingParams>, GetClientBookingOfferingParams>(params), options),
        findByIds: (
          params: WithoutCommerceScope<FindClientBookingOfferingsByIdsParams>,
          options?: RequestOptions,
        ) =>
          client.commerce.bookingOffering.findByIds(
            commerceContext<WithoutCommerceScope<FindClientBookingOfferingsByIdsParams>, FindClientBookingOfferingsByIdsParams>(params),
            options,
          ),
      },
      bookingResource: {
        get: (params: WithoutCommerceScope<GetClientBookingResourceParams>, options?: RequestOptions) =>
          client.commerce.bookingResource.get(commerceContext<WithoutCommerceScope<GetClientBookingResourceParams>, GetClientBookingResourceParams>(params), options),
        findByIds: (
          params: WithoutCommerceScope<FindClientBookingResourcesByIdsParams>,
          options?: RequestOptions,
        ) =>
          client.commerce.bookingResource.findByIds(
            commerceContext<WithoutCommerceScope<FindClientBookingResourcesByIdsParams>, FindClientBookingResourcesByIdsParams>(params),
            options,
          ),
        find: (params: WithoutCommerceScope<FindClientBookingResourcesParams>, options?: RequestOptions) =>
          client.commerce.bookingResource.find(commerceContext<WithoutCommerceScope<FindClientBookingResourcesParams>, FindClientBookingResourcesParams>(params), options),
      },
      order: {
        find: (params: WithoutTenant<ClientFindOrdersParams> = {}, options?: RequestOptions) =>
          client.commerce.order.find({ ...params, tenant_id: tenantId } as ClientFindOrdersParams, options),
        get: (params: Omit<ClientGetOrderParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.order.get({ tenant_id: tenantId, ...params }, options),
        fromLink: (params: Omit<OrderFromLinkParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.order.fromLink({ tenant_id: tenantId, ...params }, options),
        retainedToken: (params: Omit<ClientRetainedOrderTokenParams, "tenant_id">) =>
          client.commerce.order.retainedToken({ tenant_id: tenantId, ...params }),
        findFulfillments: (params: Omit<FindUserOrderFulfillmentsParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.order.findFulfillments({ tenant_id: tenantId, ...params }, options),
        findPayments: (params: Omit<ClientFindOrderPaymentsParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.order.findPayments({ tenant_id: tenantId, ...params }, options),
        findOrdersPayments: (params: Omit<ClientFindOrdersPaymentsParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.order.findOrdersPayments({ tenant_id: tenantId, ...params }, options),
        findProducts: (params: Omit<ClientFindOrderProductsParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.order.findProducts({ tenant_id: tenantId, ...params }, options),
        getPayment: (params: Omit<ClientOrderPaymentParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.order.getPayment({ tenant_id: tenantId, ...params }, options),
        getInvoice: (params: Omit<ClientOrderInvoiceParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.order.getInvoice({ tenant_id: tenantId, ...params }, options),
        resumePayment: (params: Omit<ClientResumeOrderPaymentParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.order.resumePayment({ tenant_id: tenantId, ...params }, options),
        downloadAsset: (params: Omit<ClientDownloadOrderAssetParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.order.downloadAsset({ tenant_id: tenantId, ...params }, options),
        cancelBookingItem: (params: Omit<ClientCancelOrderBookingItemParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.order.cancelBookingItem({ tenant_id: tenantId, ...params }, options),
        rescheduleBookingItem: (
          params: Omit<ClientRescheduleOrderBookingItemParams, "tenant_id">,
          options?: RequestOptions,
        ) => client.commerce.order.rescheduleBookingItem({ tenant_id: tenantId, ...params }, options),
        answerBookingItem: (params: Omit<ClientAnswerOrderBookingItemParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.order.answerBookingItem({ tenant_id: tenantId, ...params }, options),
        answerBookingByLink: (params: Omit<AnswerBookingByLinkParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.order.answerBookingByLink({ tenant_id: tenantId, ...params }, options),
        disputeIdentity: (params: Omit<ClientDisputeOrderIdentityParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.order.disputeIdentity({ tenant_id: tenantId, ...params }, options),
      },
      library: {
        find: (params: WithoutTenant<FindLibraryParams> = {}, options?: RequestOptions) =>
          client.commerce.library.find({ ...params, tenant_id: tenantId } as FindLibraryParams, options),
        getProduct: (params: WithoutTenant<GetLibraryProductParams>, options?: RequestOptions) =>
          client.commerce.library.getProduct({ ...params, tenant_id: tenantId } as GetLibraryProductParams, options),
        findAssets: (params: WithoutTenant<FindLibraryAssetsParams>, options?: RequestOptions) =>
          client.commerce.library.findAssets({ ...params, tenant_id: tenantId } as FindLibraryAssetsParams, options),
        download: (params: WithoutTenant<DownloadLibraryAssetParams>, options?: RequestOptions) =>
          client.commerce.library.download({ ...params, tenant_id: tenantId } as DownloadLibraryAssetParams, options),
      },
      paymentMethod: {
        find: (params: WithoutTenant<ClientFindPaymentMethodsParams> = {}, options?: RequestOptions) =>
          client.commerce.paymentMethod.find({ ...params, tenant_id: tenantId } as ClientFindPaymentMethodsParams, options),
        get: (params: Omit<ClientGetPaymentMethodParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.paymentMethod.get({ tenant_id: tenantId, ...params }, options),
        requestSetup: (params: Omit<ClientRequestPaymentMethodSetupParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.paymentMethod.requestSetup({ tenant_id: tenantId, ...params }, options),
        startSetup: (params: Omit<ClientGetPaymentMethodParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.paymentMethod.startSetup({ tenant_id: tenantId, ...params }, options),
        completeSetup: (params: Omit<ClientGetPaymentMethodParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.paymentMethod.completeSetup({ tenant_id: tenantId, ...params }, options),
        cancelSetup: (params: Omit<ClientCancelPaymentMethodSetupParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.paymentMethod.cancelSetup({ tenant_id: tenantId, ...params }, options),
        revoke: (params: Omit<ClientRevokePaymentMethodParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.paymentMethod.revoke({ tenant_id: tenantId, ...params }, options),
      },
      subscription: {
        find: (params: WithoutTenant<ClientFindSubscriptionsParams> = {}, options?: RequestOptions) =>
          client.commerce.subscription.find({ ...params, tenant_id: tenantId } as ClientFindSubscriptionsParams, options),
        get: (params: Omit<ClientGetSubscriptionParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.subscription.get({ tenant_id: tenantId, ...params }, options),
        findHistory: (params: Omit<ClientFindSubscriptionHistoryParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.subscription.findHistory({ tenant_id: tenantId, ...params }, options),
        getTerms: (params: Omit<ClientGetSubscriptionTermsParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.subscription.getTerms({ tenant_id: tenantId, ...params }, options),
        findOrders: (params: Omit<ClientFindSubscriptionHistoryParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.subscription.findOrders({ tenant_id: tenantId, ...params }, options),
        cancel: (params: Omit<ClientCancelSubscriptionParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.subscription.cancel({ tenant_id: tenantId, ...params }, options),
        pause: (params: Omit<ClientPauseSubscriptionParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.subscription.pause({ tenant_id: tenantId, ...params }, options),
        resume: (params: Omit<ClientSubscriptionActionParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.subscription.resume({ tenant_id: tenantId, ...params }, options),
        skipNext: (params: Omit<ClientSkipNextSubscriptionRenewalParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.subscription.skipNext({ tenant_id: tenantId, ...params }, options),
        selectPaymentMethod: (
          params: Omit<ClientSelectSubscriptionPaymentMethodParams, "tenant_id">,
          options?: RequestOptions,
        ) => client.commerce.subscription.selectPaymentMethod({ tenant_id: tenantId, ...params }, options),
        reviewSwitch: (params: Omit<ClientReviewSwitchSubscriptionParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.subscription.reviewSwitch({ tenant_id: tenantId, ...params }, options),
        switch: (params: Omit<ClientSwitchSubscriptionParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.subscription.switch({ tenant_id: tenantId, ...params }, options),
        reviewTerms: (params: Omit<ClientChangeSubscriptionTermsParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.subscription.reviewTerms({ tenant_id: tenantId, ...params }, options),
        changeTerms: (params: Omit<ClientChangeSubscriptionTermsParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.subscription.changeTerms({ tenant_id: tenantId, ...params }, options),
        withdrawTerms: (params: Omit<ClientWithdrawSubscriptionTermsParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.subscription.withdrawTerms({ tenant_id: tenantId, ...params }, options),
        getSwitchDeliveryOptions: (
          params: Omit<ClientGetSubscriptionDeliveryOptionsParams, "tenant_id">,
          options?: RequestOptions,
        ) => client.commerce.subscription.getSwitchDeliveryOptions({ tenant_id: tenantId, ...params }, options),
        joinFree: async (params: JoinFreeSubscriptionParams, options?: RequestOptions) => {
          const marketId = (await ensureMarketId()) ?? "";
          return client.commerce.subscription.joinFree(
            { tenant_id: tenantId, sales_channel_id: salesChannelId, market_id: marketId, ...params },
            options,
          );
        },
      },
      minimumProgress: {
        get: (params: WithoutTenant<ClientGetMinimumProgressParams>, options?: RequestOptions) =>
          client.commerce.minimumProgress.get({ ...params, tenant_id: tenantId } as ClientGetMinimumProgressParams, options),
      },
      rental: {
        find: (params: WithoutTenant<FindUserRentalsParams>, options?: RequestOptions) =>
          client.commerce.rental.find({ ...params, tenant_id: tenantId } as FindUserRentalsParams, options),
        get: (params: WithoutTenant<GetUserRentalParams>, options?: RequestOptions) =>
          client.commerce.rental.get({ tenant_id: tenantId, ...params }, options),
      },
      return: {
        create: (params: WithoutTenant<ClientCreateReturnParams>, options?: RequestOptions) =>
          client.commerce.return.create({ ...params, tenant_id: tenantId } as ClientCreateReturnParams, options),
        get: (params: Omit<ClientGetReturnParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.return.get({ tenant_id: tenantId, ...params }, options),
        cancel: (params: Omit<ClientCancelReturnParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.return.cancel({ tenant_id: tenantId, ...params }, options),
        updateTrackings: (params: Omit<ClientUpdateReturnTrackingsParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.return.updateTrackings({ tenant_id: tenantId, ...params }, options),
        find: (params: Omit<ClientFindReturnsParams, "tenant_id"> = {}, options?: RequestOptions) =>
          client.commerce.return.find({ tenant_id: tenantId, ...params }, options),
        getOrderOptions: (params: Omit<ClientGetOrderReturnOptionsParams, "tenant_id">, options?: RequestOptions) =>
          client.commerce.return.getOrderOptions({ tenant_id: tenantId, ...params }, options),
        findRentalOptions: (params: FindRentalReturnOptionsParams, options?: RequestOptions) =>
          client.commerce.return.findRentalOptions({ tenant_id: tenantId, ...params }, options),
      },
      cart,
      checkoutFlow,
      bookingCalendar,
    },
    companies: {
      getAccess: (params: WithoutTenant<ClientGetCompanyAccessParams>, options?: RequestOptions) =>
        client.companies.getAccess({ tenant_id: tenantId, ...params }, options),
      update: (params: Omit<ClientUpdateCompanyParams, "tenant_id">, options?: RequestOptions) =>
        client.companies.update({ tenant_id: tenantId, ...params }, options),
      location: {
        find: (params: Omit<ClientFindCompanyLocationsParams, "tenant_id">, options?: RequestOptions) =>
          client.companies.location.find({ tenant_id: tenantId, ...params }, options),
        get: (params: Omit<ClientGetCompanyLocationParams, "tenant_id">, options?: RequestOptions) =>
          client.companies.location.get({ tenant_id: tenantId, ...params }, options),
        create: (params: Omit<ClientCreateCompanyLocationParams, "tenant_id">, options?: RequestOptions) =>
          client.companies.location.create({ tenant_id: tenantId, ...params }, options),
        update: (params: Omit<ClientUpdateCompanyLocationParams, "tenant_id">, options?: RequestOptions) =>
          client.companies.location.update({ tenant_id: tenantId, ...params }, options),
        delete: (params: Omit<ClientDeleteCompanyLocationParams, "tenant_id">, options?: RequestOptions) =>
          client.companies.location.delete({ tenant_id: tenantId, ...params }, options),
      },
      identityAccess: {
        find: (params: Omit<ClientFindCompanyIdentityAccessParams, "tenant_id">, options?: RequestOptions) =>
          client.companies.identityAccess.find({ tenant_id: tenantId, ...params }, options),
        create: (params: Omit<ClientCreateCompanyIdentityAccessParams, "tenant_id">, options?: RequestOptions) =>
          client.companies.identityAccess.create({ tenant_id: tenantId, ...params }, options),
        update: (params: Omit<ClientUpdateCompanyIdentityAccessParams, "tenant_id">, options?: RequestOptions) =>
          client.companies.identityAccess.update({ tenant_id: tenantId, ...params }, options),
        delete: (params: Omit<ClientDeleteCompanyIdentityAccessParams, "tenant_id">, options?: RequestOptions) =>
          client.companies.identityAccess.delete({ tenant_id: tenantId, ...params }, options),
        resendInvite: (params: Omit<ClientResendCompanyInviteParams, "tenant_id">, options?: RequestOptions) =>
          client.companies.identityAccess.resendInvite({ tenant_id: tenantId, ...params }, options),
      },
      findAccess: (params: WithoutTenant<ClientFindCompanyAssignableAccessParams>, options?: RequestOptions) =>
        client.companies.findAccess({ tenant_id: tenantId, ...params }, options),
    },
    delegates: {
      createIdentity: (params: CreateDelegateIdentityParams, options?: RequestOptions) =>
        client.delegates.createIdentity({ tenant_id: tenantId, ...params }, options),
      find: (params: FindDelegatesParams = {}, options?: RequestOptions) =>
        client.delegates.find({ tenant_id: tenantId, ...params }, options),
      get: (params: GetIdentityDelegatesParams, options?: RequestOptions) =>
        client.delegates.get({ tenant_id: tenantId, ...params }, options),
      invite: (params: InviteDelegateParams, options?: RequestOptions) =>
        client.delegates.invite({ tenant_id: tenantId, ...params }, options),
      findInvites: (params: FindDelegateInvitesParams = {}, options?: RequestOptions) =>
        client.delegates.findInvites({ tenant_id: tenantId, ...params }, options),
      acceptInvite: (params: AcceptDelegateInviteParams, options?: RequestOptions) =>
        client.delegates.acceptInvite({ tenant_id: tenantId, ...params }, options),
      resendInvite: (params: ResendDelegateInviteParams, options?: RequestOptions) =>
        client.delegates.resendInvite({ tenant_id: tenantId, ...params }, options),
      setStatus: (params: SetDelegateStatusParams, options?: RequestOptions) =>
        client.delegates.setStatus({ tenant_id: tenantId, ...params }, options),
      delete: (params: DeleteDelegateParams, options?: RequestOptions) =>
        client.delegates.delete({ tenant_id: tenantId, ...params }, options),
      handoverChannel: (params: HandoverDelegateChannelParams, options?: RequestOptions) =>
        client.delegates.handoverChannel({ tenant_id: tenantId, ...params }, options),
      verifyHandoverChannel: (params: VerifyDelegateHandoverChannelParams, options?: RequestOptions) =>
        client.delegates.verifyHandoverChannel({ tenant_id: tenantId, ...params }, options),
    },
    actions: {
      track: (params: Omit<TrackActionParams, "tenant_id">, options?: RequestOptions) =>
        client.actions.track({ tenant_id: tenantId, ...params }, options),
    },
    experiments: {
      use: (params: Omit<UseExperimentParams, "tenant_id">, options?: RequestOptions) =>
        client.experiments.use({ tenant_id: tenantId, ...params }, options),
      recordExposure: (params: Omit<RecordExperimentExposureParams, "tenant_id">, options?: RequestOptions) =>
        client.experiments.recordExposure({ tenant_id: tenantId, ...params }, options),
      useMany: (params: Omit<UseExperimentsParams, "tenant_id">, options?: RequestOptions) =>
        client.experiments.useMany({ tenant_id: tenantId, ...params }, options),
    },
    pageViews: {
      send: (params: Omit<SendPageViewParams, "tenant_id" | "sales_channel_id">) =>
        client.pageViews.send({ tenant_id: tenantId, sales_channel_id: salesChannelId, ...params }),
    },
    support: {
      conversation: {
        start: (params: Omit<StartConversationParams, "tenant_id">, options?: RequestOptions) =>
          client.support.conversation.start({ tenant_id: tenantId, ...params }, options),
        find: (params: Omit<ClientFindConversationsParams, "tenant_id"> = {}, options?: RequestOptions) =>
          client.support.conversation.find({ tenant_id: tenantId, ...params }, options),
        findAll: (params: Omit<ClientFindConversationsParams, "tenant_id"> = {}, options?: RequestOptions) =>
          client.support.conversation.findAll({ tenant_id: tenantId, ...params }, options),
        get: (params: Omit<ClientGetConversationParams, "tenant_id">, options?: RequestOptions) =>
          client.support.conversation.get({ tenant_id: tenantId, ...params }, options),
        findMessages: (params: Omit<ClientFindConversationMessagesParams, "tenant_id">, options?: RequestOptions) =>
          client.support.conversation.findMessages({ tenant_id: tenantId, ...params }, options),
        getMessage: (params: Omit<ClientGetConversationMessageParams, "tenant_id">, options?: RequestOptions) =>
          client.support.conversation.getMessage({ tenant_id: tenantId, ...params }, options),
        getMessageMediaLink: (params: Omit<ClientGetConversationMediaLinkParams, "tenant_id">, options?: RequestOptions) =>
          client.support.conversation.getMessageMediaLink({ tenant_id: tenantId, ...params }, options),
        markRead: (params: Omit<MarkClientConversationReadParams, "tenant_id">, options?: RequestOptions) =>
          client.support.conversation.markRead({ tenant_id: tenantId, ...params }, options),
        confirmProposal: (params: Omit<ClientAgentProposalParams, "tenant_id">, options?: RequestOptions) =>
          client.support.conversation.confirmProposal({ tenant_id: tenantId, ...params }, options),
        declineProposal: (params: Omit<ClientAgentProposalParams, "tenant_id">, options?: RequestOptions) =>
          client.support.conversation.declineProposal({ tenant_id: tenantId, ...params }, options),
        submitFeedback: (params: Omit<SubmitAgentFeedbackParams, "tenant_id">, options?: RequestOptions) =>
          client.support.conversation.submitFeedback({ tenant_id: tenantId, ...params }, options),
        sendMessage: (params: Omit<SendConversationMessageParams, "tenant_id">, options?: RequestOptions) =>
          client.support.conversation.sendMessage({ tenant_id: tenantId, ...params }, options),
        streamMessage: (params: Omit<StreamConversationMessageParams, "tenant_id">, options?: RequestOptions) =>
          client.support.conversation.streamMessage({ tenant_id: tenantId, ...params }, options),
      },
    },
  };
}

export type ArkyStore = ReturnType<typeof initializeStoreCore>;

export function initialize(target: ClientTarget, options: ArkyStoreConfig): ArkyStore {
  return initializeStoreCore(target, options);
}

export type ArkyCartStore = CartStore;
export type ArkyCheckoutFlow = CheckoutFlow;
export type ArkyBookingCalendar = BookingCalendar;
