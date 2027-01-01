import { atom, computed } from "nanostores";
import { bindRequestLifetime, requestLifetime } from "../services/requestAuthority";
import { CartError } from "../types/cartSelection";
import type { PublicLocation, PublicMarket, SpaceListing, SpaceSetup } from "../types/client";
import type { GetCountryParams, Market, Location, LocationFindParams, MarketFindParams } from "../types/market";
import type {
  AutomationUnsubscribeResponse,
  RunAutomationParams,
  RunAutomationResult,
  UnsubscribeAutomationParams,
} from "../types/automation";
import type { PaginatedResponse } from "../types/common";
import type { RequestOptions } from "../types/api";
import type { StorefrontCollectionRecordFindParams } from "../types/lookup";
import type { LiveEvent, LiveSubscribeInput, LiveSubscribeOptions } from "../types/live";
import type { StorefrontSession } from "../services/clientSessions";
import { isValidKey } from "../utils/keyValidation";
import { createOrderToken, isOrderToken } from "../utils/orderToken";
import { defaultCreateId, requireId } from "../utils/ids";
import { requireSpaceId } from "../utils/spaceTarget";
import {
  createArky,
  type ArkyClient,
  type StorefrontContext,
  type StorefrontTarget,
  type EnterStorefrontSignInPinParams,
  type OrderFromLinkParams,
  type RequestStorefrontSignInCodeParams,
  type VerifyStorefrontSignInCodeParams,
} from "../index";
import { bindStoreCartScope, type AnonymousAction } from "../services/visitorStoreSupport";
import type {
  StorefrontCompanyGrantFindParams,
  StorefrontCompanyLocation,
  Company,
  CompanyFindParams,
  CompanyGrant,
  CompanyLocation,
  CompanyLocationFindParams,
  CreateCompanyGrantParams,
  StorefrontCreateCompanyLocationParams,
  CreateCompanyParams,
  DeleteCompanyGrantParams,
  DeleteCompanyLocationParams,
  GetCompanyGrantParams,
  GetCompanyLocationParams,
  GetCompanyParams,
  ResendCompanyInviteParams,
  StorefrontUpdateCompanyGrantParams,
  StorefrontUpdateCompanyLocationParams,
  StorefrontUpdateCompanyParams,
  StorefrontFindCompanyAssignableAccessParams,
  StorefrontFindCompanyGrantsParams,
  StorefrontFindCompanyLocationsParams,
  StorefrontGetCompanyAccessParams,
} from "../types/company";
import type {
  AggregateCollectionRecordsParams,
  StorefrontCollection,
  StorefrontCreateCollectionRecordParams,
  StorefrontUpdateCollectionRecordParams,
  CollectionRecord,
  CollectionRecordStatus,
  CreateMediaParams,
  DeleteMediaParams,
  GetCollectionByKeyParams,
  GetCollectionParams,
  GetMediaParams,
  GetCollectionRecordByKeyParams,
  GetCollectionRecordParams,
  CollectionRecordFileLinkParams,
  FindLinkedCollectionRecordsParams,
  LinkedCollectionRecords,
  RecordAggregateGroup,
  ReplaceMediaContentParams,
  UpdateMediaParams,
} from "../types/content";
import type { CollectionRecordField } from "../types/field";
import type {
  LinkedContent,
  LoadContentParams,
  LoadLinkedContentParams,
  LoadSpaceContentRecordsParams,
  LoadedContent,
  ResolvedContentFields,
} from "../types/contentView";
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
  VerifyDelegateHandoverChannelParams,
} from "../types/delegate";
import type { RecordExperimentSightingParams, UseExperimentParams, UseExperimentsParams } from "../types/experiment";
import type { FindUserOrderFulfillmentsParams, GetMinimumProgressParams } from "../types/fulfillment";
import type {
  AnswerBookingByLinkParams,
  StorefrontAnswerOrderBookingItemParams,
  StorefrontCancelOrderBookingItemParams,
  StorefrontCheckoutOrderPaymentParams,
  StorefrontDisputeOrderIdentityParams,
  StorefrontDownloadOrderFileParams,
  StorefrontFindOrderPaymentsParams,
  StorefrontFindOrderProductsParams,
  StorefrontFindOrdersPaymentsParams,
  StorefrontGetOrderParams,
  StorefrontOrderFindParams,
  StorefrontOrderInvoiceParams,
  StorefrontOrderPaymentParams,
  StorefrontRescheduleOrderBookingItemParams,
  StorefrontResumeOrderPaymentParams,
  StorefrontRetainedOrderTokenParams,
  Order,
} from "../types/order";
import type { CatalogAccess, CatalogFindParams, CatalogItem, GetCatalogAccessParams } from "../types/price";
import type {
  FindStorefrontAccessOfferingsParams,
  GetStorefrontAccessOfferingByKeyParams,
  GetStorefrontAccessOfferingParams,
} from "../types/accessOffering";
import type {
  CancelSubscriptionParams,
  ChangeSubscriptionTermsParams,
  StorefrontSubscriptionFindParams,
  FindSubscriptionHistoryParams,
  GetSubscriptionCalendarParams,
  GetSubscriptionDeliveryOptionsParams,
  GetSubscriptionParams,
  GetSubscriptionSwitchDeliveryOptionsParams,
  GetSubscriptionTermsParams,
  JoinFreeSubscriptionParams,
  JoinNewsletterParams,
  PauseSubscriptionParams,
  ResumeSubscriptionParams,
  ReviewSwitchSubscriptionParams,
  SelectSubscriptionSavedCardParams,
  SkipNextSubscriptionRenewalParams,
  SubscriptionDetail,
  SwitchSubscriptionParams,
  WithdrawSubscriptionTermsParams,
} from "../types/subscription";
import type {
  StorefrontCancelSavedCardSetupParams,
  StorefrontFindSavedCardsParams,
  StorefrontGetSavedCardParams,
  StorefrontSavedCard,
  StorefrontSavedCardSetupStart,
  StorefrontRequestSavedCardSetupParams,
  StorefrontRevokeSavedCardParams,
} from "../types/payment";
import type {
  BookingResourceFindParams,
  BookingServiceFindParams,
  StorefrontBookingResource,
  StorefrontBookingResourceFindParams,
  StorefrontBookingService,
  StorefrontBookingServiceFindParams,
  DownloadDigitalLibraryFileParams,
  FindStorefrontBookingOfferingsByIdsParams,
  FindStorefrontBookingOfferingsParams,
  FindStorefrontBookingResourcesByIdsParams,
  FindStorefrontBookingServicesByIdsParams,
  FindStorefrontProductVariantsByIdsParams,
  FindStorefrontProductVariantsParams,
  FindStorefrontProductsByIdsParams,
  FindDigitalLibraryFilesParams,
  FindLibraryParams,
  GetStorefrontAvailabilityParams,
  GetStorefrontBookingOfferingParams,
  GetStorefrontBookingResourceParams,
  GetStorefrontBookingServiceByKeyParams,
  GetStorefrontBookingServiceParams,
  GetStorefrontProductByKeyParams,
  GetStorefrontProductParams,
  GetStorefrontProductVariantByIdParams,
  GetStorefrontProductVariantParams,
  GetLibraryProductParams,
  DigitalPurchase,
  DigitalPurchasesFindParams,
} from "../types/product";
import type {
  StorefrontPromotion,
  GetPromotionByKeyParams,
  GetPromotionCodeByCodeParams,
  GetPromotionParams,
} from "../types/promotion";
import type { StorefrontRentalFindParams, GetRentalParams, UserRental } from "../types/rental";
import type {
  CancelReturnParams,
  StorefrontReturn,
  StorefrontReturnDetail,
  StorefrontReturnFindParams,
  CreateReturnParams,
  FindRentalReturnOptionsParams,
  FindReturnsByOrderParams,
  FindReturnsByRentalParams,
  GetOrderReturnOptionsParams,
  GetReturnParams,
  UpdateReturnTrackingsParams,
} from "../types/return";
import type {
  StorefrontAgentProposalParams,
  StorefrontInboxConversation,
  StorefrontInboxConversationMessage,
  StorefrontFindInboxConversationMessagesParams,
  StorefrontFindInboxConversationsParams,
  StorefrontGetInboxConversationMediaLinkParams,
  StorefrontGetInboxConversationMessageParams,
  StorefrontGetInboxConversationParams,
  MarkStorefrontInboxConversationReadParams,
  RedeemInboxConversationInviteParams,
  RedeemInboxConversationInviteReply,
  SendInboxConversationMessageParams,
  StartInboxConversationParams,
  StartWebRtcCallParams,
  StreamInboxConversationMessageParams,
  WebRtcCall,
} from "../types/support";
import type { TrackActionParams } from "../types/action";
import type { SendPageViewParams } from "../types/pageView";
import type { SpaceRecordByKeyParams, SpaceRecordParams } from "../types/market";
import type { FindSpaceChildrenParams, GetSpaceChildByKeyParams } from "../types/client";
import type { SpaceChildrenFindParams } from "../types/space";
import type { OwnChannelParams } from "../types/user";
import { cartScopeKey } from "../services/cartSelection";
import { createBookingCalendar, type BookingCalendar } from "./bookingCalendar";
import { createCartStore, type CartScope, type CartStore, type CartStoreContext } from "./cart";
import { createCheckoutFlow, type CheckoutFlow, type CheckoutFlowContext } from "./checkoutFlow";
import type { ArkyCartScope, ArkyStoreConfig } from "./types";

type WithoutSpace<T> = T extends unknown ? Omit<T, "space_id"> : never;

type WithoutCommerceScope<T> = T extends unknown ? Omit<T, "space_id" | "sales_channel_id"> : never;

function clientAnswer<T>(answer: Promise<unknown>): Promise<T> {
  return answer as Promise<T>;
}

const MAX_CACHED_SCOPES = 32;

interface CachedScope<T> {
  value: T;
  invalidate: () => void;
  relabel?: () => void;
}

interface StorefrontInboxConversationSurface {
  findOwn(
    params: StorefrontFindInboxConversationsParams,
    options?: RequestOptions,
  ): Promise<PaginatedResponse<StorefrontInboxConversation>>;
}

function cleanContextKey(value: string | undefined, label: string): string {
  const key = value?.trim() ?? "";
  if (key && !isValidKey(key)) throw new TypeError(`The ${label} must be a valid exact key`);
  return key;
}

function initializeStoreCore(target: StorefrontTarget, config: ArkyStoreConfig) {
  const spaceId = requireSpaceId(target?.spaceId);
  const salesChannelId = requireId(target?.salesChannelId, "sales channel");
  const client = createArky({
    ...config,
    sessionContext: { space_id: spaceId, identity_scope: config?.identity_scope },
  });
  const session = atom<StorefrontSession | null>(client.session);
  const setup = atom<SpaceSetup | null>(null);
  const catalog_access = atom<CatalogAccess | null>(null);
  const locale = atom(config.locale?.trim() ?? "");
  const market_key = atom(cleanContextKey(config.market, "market"));
  const resolvedMarket = atom<Market | PublicMarket | null>(null);
  const market = computed([market_key, resolvedMarket], (key, value) => (key && value?.key === key ? value : null));
  const currency = computed(market, (value) => value?.currency ?? null);

  let contextRevision = 0;
  let sessionRequest: Promise<StorefrontSession | null> | null = null;
  let setupRequest: { key: string; read: Promise<SpaceSetup> } | null = null;
  let marketRequest: { key: string; read: Promise<Market | PublicMarket> } | null = null;
  let catalogAccessRequest: { key: string; read: Promise<CatalogAccess> } | null = null;

  const cartStores = new Map<string, CachedScope<CartStore>>();
  const contextInvalidators = new Set<() => void>();
  const languageListeners = new Set<() => void>();
  const checkoutFlows = new Map<string, CachedScope<CheckoutFlow>>();
  const bookingCalendars = new Map<string, CachedScope<BookingCalendar>>();

  function readCachedScope<T>(cache: Map<string, CachedScope<T>>, key: string): T | null {
    const existing = cache.get(key);
    if (!existing) return null;
    cache.delete(key);
    cache.set(key, existing);
    return existing.value;
  }

  function storeCachedScope<T>(cache: Map<string, CachedScope<T>>, key: string, entry: CachedScope<T>): T {
    if (cache.size >= MAX_CACHED_SCOPES) {
      const oldestKey = cache.keys().next().value;
      if (oldestKey !== undefined) {
        const evicted = cache.get(oldestKey);
        cache.delete(oldestKey);
        if (evicted) {
          contextInvalidators.delete(evicted.invalidate);
          if (evicted.relabel) languageListeners.delete(evicted.relabel);
        }
      }
    }
    cache.set(key, entry);
    contextInvalidators.add(entry.invalidate);
    if (entry.relabel) languageListeners.add(entry.relabel);
    return entry.value;
  }

  function invalidateContext(): void {
    contextRevision += 1;
    catalogAccessRequest = null;
    catalog_access.set(null);
    for (const invalidate of contextInvalidators) invalidate();
  }

  function sameActorSession(left: StorefrontSession | null, right: StorefrontSession | null): boolean {
    return left?.id === right?.id && left?.identity_id === right?.identity_id && left?.type === right?.type;
  }

  const lifetime = () => requestLifetime(client)!;
  function resetForAuthority(): void {
    lifetime().addEventListener("abort", resetForAuthority, { once: true });
    setupRequest = null;
    marketRequest = null;
    catalogAccessRequest = null;
    setup.set(null);
    resolvedMarket.set(null);
    catalog_access.set(null);
    invalidateContext();
  }
  lifetime().addEventListener("abort", resetForAuthority, { once: true });

  function synchronizeSession(): void {
    lifetime();
    session.set(client.session);
  }

  client.onAuthStateChanged(synchronizeSession);

  function requireLocale(): string {
    const value = locale.get();
    if (!value) throw new TypeError("Set the storefront language with setContext({ locale }) first");
    return value;
  }

  function appId(label: string): string {
    if (typeof config.createId === "function") {
      return requireId(config.createId(), label);
    }
    return defaultCreateId(label);
  }

  function appOrderToken(): string {
    if (typeof config.createOrderToken === "function") {
      const token = config.createOrderToken();
      if (!isOrderToken(token)) {
        throw new TypeError("createOrderToken must answer an order token: 32 random bytes in canonical base64url after arky_ot_");
      }
      return token;
    }
    return createOrderToken();
  }

  async function resolveMarket(key: string, options?: RequestOptions): Promise<Market | PublicMarket> {
    lifetime();
    const existing = resolvedMarket.get();
    if (existing && existing.key === key) return existing;
    const revision = contextRevision;
    const currentRead = marketRequest;
    const read =
      currentRead && currentRead.key === key
        ? currentRead.read
        : (async () => {
            const value = await client.space.market.getByKey({ space_id: spaceId, key }, options);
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

  async function loadSetup(options?: RequestOptions): Promise<SpaceSetup> {
    lifetime();
    const key = market_key.get();
    const revision = contextRevision;
    const currentRead = setupRequest;
    const read =
      currentRead && currentRead.key === key
        ? currentRead.read
        : (async () => {
            const [result, value] = await Promise.all([
              client.space.getSetup({ space_id: spaceId }, options),
              key ? resolveMarket(key, options) : Promise.resolve(null),
            ]);
            if (revision !== contextRevision || key !== market_key.get()) {
              throw new CartError("context_changed", "The market changed while the space setup was loading");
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

  async function ensureSession(): Promise<StorefrontSession | null> {
    synchronizeSession();
    if (client.hasSession) return client.session;
    if (!sessionRequest) {
      sessionRequest = client.auth
        .ensureSession(spaceId, { type: "checkout" })
        .then(() => client.session)
        .finally(() => {
          sessionRequest = null;
        });
    }
    const result = await sessionRequest;
    synchronizeSession();
    return result;
  }

  function setContext(context: StorefrontContext): void {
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
        for (const entry of cartStores.values()) entry.value.quote_result.set(null);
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
    const isCurrent = () => revision === contextRevision && sameActorSession(client.session, current);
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
    spaceId,
    salesChannelId,
    marketId: currentMarketId,
    language: () => locale.get() || undefined,
  });

  function commerceContext<T extends object, Result>(params: T): Result {
    const marketId = currentMarketId();
    const scoped = params as { market_id?: unknown };
    return {
      ...params,
      sales_channel_id: salesChannelId,
      ...(marketId !== undefined && scoped.market_id === undefined ? { market_id: marketId } : {}),
      space_id: spaceId,
    } as Result;
  }

  async function loadCatalogAccess(
    params: WithoutCommerceScope<GetCatalogAccessParams> = {},
    options?: RequestOptions,
  ): Promise<CatalogAccess> {
    lifetime();
    const key = market_key.get();
    const revision = contextRevision;
    const requestKey = JSON.stringify([
      key,
      params.market_id ?? "",
      params.company_id ?? "",
      params.company_location_id ?? "",
    ]);
    const currentRead = catalogAccessRequest;
    const read =
      currentRead && currentRead.key === requestKey
        ? currentRead.read
        : (async () => {
            if (params.market_id === undefined && key) {
              await resolveMarket(key, options);
            }
            const result = await client.commerce.catalog.getAccess(
              commerceContext<WithoutCommerceScope<GetCatalogAccessParams>, GetCatalogAccessParams>(params),
              options,
            );
            if (revision !== contextRevision || key !== market_key.get()) {
              throw new CartError("context_changed", "The storefront context changed while catalog access was loading");
            }
            catalog_access.set(result);
            return result;
          })().finally(() => {
            if (catalogAccessRequest?.read === read) catalogAccessRequest = null;
          });
    if (!currentRead || currentRead.key !== requestKey) catalogAccessRequest = { key: requestKey, read };
    return read;
  }

  function cart(scope: ArkyCartScope = {}): CartStore {
    const marketKey = market_key.get();
    const key = cartScopeKey(scope, marketKey);
    const existing = readCachedScope(cartStores, key);
    if (existing) return existing;
    const { store, invalidate } = createCartStore(
      {
        client: client as unknown as ArkyClient,
        spaceId: spaceId,
        salesChannelId,
        marketId: currentMarketId,
        locale,
        requireLocale,
        appId,
        appOrderToken,
        ...marketContext(marketKey),
      },
      { party: scope.party, ...(scope.price_list_id !== undefined ? { price_list_id: scope.price_list_id } : {}) },
    );
    return storeCachedScope(cartStores, key, { value: store, invalidate });
  }

  function checkoutFlow(scope: ArkyCartScope = {}): CheckoutFlow {
    const marketKey = market_key.get();
    const key = cartScopeKey(scope, marketKey);
    const existing = readCachedScope(checkoutFlows, key);
    if (existing) return existing;
    const { flow, invalidate } = createCheckoutFlow(
      {
        client: client as unknown as CheckoutFlowContext["client"],
        spaceId: spaceId,
        loadSetup,
        beginCartOperation: marketContext(marketKey).beginCartOperation,
        appId,
        appOrderToken,
      },
      cart(scope),
    );
    return storeCachedScope(checkoutFlows, key, { value: flow, invalidate });
  }

  function bookingCalendar(scope: ArkyCartScope = {}): BookingCalendar {
    const key = cartScopeKey(scope, market_key.get());
    const existing = readCachedScope(bookingCalendars, key);
    if (existing) return existing;
    const { calendar, invalidate, relabel } = createBookingCalendar(
      {
        client: client as unknown as ArkyClient,
        spaceId: spaceId,
        salesChannelId,
        marketId: currentMarketId,
        ensureMarketId,
        locale,
        requireLocale,
      },
      cart(scope),
    );
    return storeCachedScope(bookingCalendars, key, { value: calendar, invalidate, relabel });
  }

  return bindRequestLifetime(
    {
      arky: client,
      spaceId,
      salesChannelId,
      session,
      setup,
      catalog_access,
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
      getSetup: (options?: RequestOptions) => client.space.getSetup({ space_id: spaceId }, options),
      loadCatalogAccess,
      setContext,
      getMarket: () => market_key.get(),
      getLocale: () => locale.get(),
      live: {
        subscribe: (
          topics: readonly LiveSubscribeInput[],
          onEvent: (event: LiveEvent) => void,
          options?: LiveSubscribeOptions,
        ): (() => void) =>
          client.live.subscribe(
            { space_id: spaceId, topics, onEvent, onStatus: options?.onStatus },
            options,
          ),
      },
      auth: {
        ...client.auth,
        get visitorToken(): string | null {
          return client.auth.visitorToken;
        },
        openAnonymous: (
          action: AnonymousAction,
          options?: RequestOptions & { challenge_token?: string },
        ) => {
          if (!options) return client.auth.openAnonymous({ space_id: spaceId, action });
          const { challenge_token, ...requestOptions } = options;
          const hasRequestOptions = Object.keys(requestOptions).length > 0;
          return client.auth.openAnonymous(
            { space_id: spaceId, action, ...(challenge_token !== undefined ? { challenge_token } : {}) },
            hasRequestOptions ? requestOptions : undefined,
          );
        },
        ensureSession: (action: AnonymousAction = { type: "checkout" }) => client.auth.ensureSession(spaceId, action),
        requestCode: (params: Omit<RequestStorefrontSignInCodeParams, "space_id">) =>
          client.auth.requestCode({ space_id: spaceId, ...params }),
        verify: (params: Omit<VerifyStorefrontSignInCodeParams, "space_id">) =>
          client.auth.verify({ space_id: spaceId, ...params }),
        enterPin: (params: Omit<EnterStorefrontSignInPinParams, "space_id">) =>
          client.auth.enterPin({ space_id: spaceId, ...params }),
      },
      me: {
        ...client.me,
        resubscribe: (params: OwnChannelParams, options?: RequestOptions) =>
          client.me.resubscribe({ space_id: spaceId, ...params }, options),
        unsubscribe: (params: OwnChannelParams, options?: RequestOptions) =>
          client.me.unsubscribe({ space_id: spaceId, ...params }, options),
      },
      newsletter: {
        requestCode: (
          params: Parameters<typeof client.newsletter.requestCode>[0] extends infer P ? Omit<P, "space_id"> : never,
        ) => client.newsletter.requestCode({ space_id: spaceId, ...params }),
        join: async (params: JoinNewsletterParams, options?: RequestOptions) => {
          const marketId = (await ensureMarketId()) ?? "";
          return client.newsletter.join(
            { space_id: spaceId, sales_channel_id: salesChannelId, market_id: marketId, ...params },
            options,
          );
        },
      },
      automation: {
        run: (params: Omit<RunAutomationParams, "space_id">, options?: RequestOptions): Promise<RunAutomationResult> =>
          client.automation.run({ space_id: spaceId, ...params }, options),
        unsubscribe: (params: UnsubscribeAutomationParams, options?: RequestOptions): Promise<AutomationUnsubscribeResponse> =>
          client.automation.unsubscribe(params, options),
      },
      space: {
        country: {
          find: (options?: RequestOptions) => client.space.country.find(options),
          get: (params: GetCountryParams, options?: RequestOptions) => client.space.country.get(params, options),
        },
        getListing: (options?: RequestOptions) => client.space.getListing({ space_id: spaceId }, options),
        findStandardSpacesByIds: (params: Omit<FindSpaceChildrenParams, "space_id">, options?: RequestOptions) =>
          client.space.findStandardSpacesByIds({ space_id: spaceId, ...params }, options),
        findChildren: (params: Omit<SpaceChildrenFindParams, "space_id">, options?: RequestOptions): Promise<PaginatedResponse<SpaceListing>> =>
          client.space.findChildren({ space_id: spaceId, ...params }, options),
        getChildByKey: (params: Omit<GetSpaceChildByKeyParams, "space_id">, options?: RequestOptions) =>
          client.space.getChildByKey({ space_id: spaceId, ...params }, options),
        location: {
          find: (params: Omit<LocationFindParams, "space_id">, options?: RequestOptions): Promise<PaginatedResponse<Location>> =>
            client.space.location.find({ space_id: spaceId, ...params }, options),
          get: (params: WithoutSpace<SpaceRecordParams>, options?: RequestOptions): Promise<Location | PublicLocation> =>
            client.space.location.get({ space_id: spaceId, ...params }, options),
          getByKey: (params: WithoutSpace<SpaceRecordByKeyParams>, options?: RequestOptions): Promise<Location | PublicLocation> =>
            client.space.location.getByKey({ space_id: spaceId, ...params }, options),
        },
        market: {
          find: (params: Omit<MarketFindParams, "space_id">, options?: RequestOptions): Promise<PaginatedResponse<Market>> =>
            client.space.market.find({ space_id: spaceId, ...params }, options),
          get: (params: WithoutSpace<SpaceRecordParams>, options?: RequestOptions): Promise<Market | PublicMarket> =>
            client.space.market.get({ space_id: spaceId, ...params }, options),
          getByKey: (params: WithoutSpace<SpaceRecordByKeyParams>, options?: RequestOptions): Promise<Market | PublicMarket> =>
            client.space.market.getByKey({ space_id: spaceId, ...params }, options),
          getCurrent: () => {
            const key = market_key.get();
            if (!key) throw new CartError("not_ready", "Set the storefront market with setContext({ market }) first");
            return resolveMarket(key);
          },
        },
        load: loadSetup,
      },
      media: {
        get: (params: WithoutSpace<GetMediaParams>, options?: RequestOptions) =>
          client.media.get({ space_id: spaceId, ...params }, options),
        create: (params: WithoutSpace<CreateMediaParams>, options?: RequestOptions) =>
          client.media.create({ space_id: spaceId, ...params }, options),
        update: (params: WithoutSpace<UpdateMediaParams>, options?: RequestOptions) =>
          client.media.update({ space_id: spaceId, ...params }, options),
        replaceContent: (params: WithoutSpace<ReplaceMediaContentParams>, options?: RequestOptions) =>
          client.media.replaceContent({ space_id: spaceId, ...params }, options),
        delete: (params: WithoutSpace<DeleteMediaParams>, options?: RequestOptions) =>
          client.media.delete({ space_id: spaceId, ...params }, options),
      },
      content: {
        collection: {
          get: (params: WithoutSpace<GetCollectionParams>, options?: RequestOptions): Promise<StorefrontCollection> =>
            client.content.collection.get({ space_id: spaceId, ...params }, options),
          getByKey: (params: WithoutSpace<GetCollectionByKeyParams>, options?: RequestOptions): Promise<StorefrontCollection> =>
            client.content.collection.getByKey({ space_id: spaceId, ...params }, options),
          findRecords: (
            params: {
              id: string;
              identity_id?: string;
              identity_key?: string;
              status?: CollectionRecordStatus["type"];
              limit?: number;
              cursor?: string | null;
            },
            options?: RequestOptions,
          ) => {
            const queryParams =
              params.identity_id !== undefined
                ? {
                    space_id: spaceId,
                    id: params.id,
                    identity_id: params.identity_id,
                    identity_key: params.identity_key,
                    limit: params.limit,
                    cursor: params.cursor,
                  }
                : { space_id: spaceId, id: params.id, status: params.status, limit: params.limit, cursor: params.cursor };
            return client.content.collection.findRecords(queryParams, options);
          },
        },
        collectionRecord: {
          find: (params: StorefrontCollectionRecordFindParams, options?: RequestOptions): Promise<PaginatedResponse<CollectionRecord>> =>
            client.content.collectionRecord.find({ space_id: spaceId, ...params }, options),
          aggregate: (
            params: WithoutSpace<AggregateCollectionRecordsParams>,
            options?: RequestOptions,
          ): Promise<PaginatedResponse<RecordAggregateGroup>> =>
            client.content.collectionRecord.aggregate({ space_id: spaceId, ...params }, options),
          findLinked: (
            params: WithoutSpace<FindLinkedCollectionRecordsParams>,
            options?: RequestOptions,
          ): Promise<LinkedCollectionRecords[]> =>
            client.content.collectionRecord.findLinked({ space_id: spaceId, ...params }, options),
          get: (params: WithoutSpace<GetCollectionRecordParams>, options?: RequestOptions) =>
            client.content.collectionRecord.get({ space_id: spaceId, ...params }, options),
          getByKey: (params: WithoutSpace<GetCollectionRecordByKeyParams>, options?: RequestOptions) =>
            client.content.collectionRecord.getByKey({ space_id: spaceId, ...params }, options),
          create: (params: WithoutSpace<StorefrontCreateCollectionRecordParams>, options?: RequestOptions) =>
            client.content.collectionRecord.create({ space_id: spaceId, ...params }, options),
          update: (params: WithoutSpace<StorefrontUpdateCollectionRecordParams>, options?: RequestOptions) =>
            client.content.collectionRecord.update({ space_id: spaceId, ...params }, options),
          fileLink: (params: WithoutSpace<CollectionRecordFileLinkParams>, options?: RequestOptions) =>
            client.content.collectionRecord.fileLink({ space_id: spaceId, ...params }, options),
        },
        load: (params: LoadContentParams, options?: RequestOptions): Promise<LoadedContent> =>
          client.content.load({ ...params, space_id: spaceId, locale: options?.locale ?? locale.get() }, options),
        loadRecords: (
          params: WithoutSpace<LoadSpaceContentRecordsParams>,
          options?: RequestOptions,
        ): Promise<PaginatedResponse<LoadedContent>> =>
          client.content.loadRecords(
            { ...params, space_id: spaceId, locale: options?.locale ?? locale.get() } as LoadSpaceContentRecordsParams,
            options,
          ),
        loadLinked: (params: LoadLinkedContentParams, options?: RequestOptions): Promise<LinkedContent> =>
          client.content.loadLinked({ ...params, space_id: spaceId, locale: options?.locale ?? locale.get() }, options),
        resolveFields: (fields: CollectionRecordField[], options?: RequestOptions): Promise<ResolvedContentFields> =>
          client.content.resolveFields(
            { space_id: spaceId, fields, locale: options?.locale ?? locale.get() },
            options,
          ),
      },
      commerce: {
        accessOffering: {
          find: (params: WithoutCommerceScope<FindStorefrontAccessOfferingsParams> = {}, options?: RequestOptions) =>
            client.commerce.accessOffering.catalog.find(
              commerceContext<WithoutCommerceScope<FindStorefrontAccessOfferingsParams>, FindStorefrontAccessOfferingsParams>(params),
              options,
            ),
          get: (params: WithoutCommerceScope<GetStorefrontAccessOfferingParams>, options?: RequestOptions) =>
            client.commerce.accessOffering.catalog.get(
              commerceContext<WithoutCommerceScope<GetStorefrontAccessOfferingParams>, GetStorefrontAccessOfferingParams>(params),
              options,
            ),
          getByKey: (params: WithoutCommerceScope<GetStorefrontAccessOfferingByKeyParams>, options?: RequestOptions) =>
            client.commerce.accessOffering.catalog.getByKey(
              commerceContext<WithoutCommerceScope<GetStorefrontAccessOfferingByKeyParams>, GetStorefrontAccessOfferingByKeyParams>(params),
              options,
            ),
        },
        catalog: {
          find: (
            params: Omit<CatalogFindParams, "space_id">,
            options?: RequestOptions,
          ): Promise<PaginatedResponse<CatalogItem>> =>
            client.commerce.catalog.find({ ...params, space_id: spaceId } as CatalogFindParams, options),
          getAccess: (params: WithoutCommerceScope<GetCatalogAccessParams> = {}, options?: RequestOptions) =>
            client.commerce.catalog.getAccess(
              commerceContext<WithoutCommerceScope<GetCatalogAccessParams>, GetCatalogAccessParams>(params),
              options,
            ),
        },
        product: {
          get: (params: WithoutCommerceScope<GetStorefrontProductParams>, options?: RequestOptions) =>
            client.commerce.catalog.getProduct(
              commerceContext<WithoutCommerceScope<GetStorefrontProductParams>, GetStorefrontProductParams>(params),
              options,
            ),
          getByKey: (params: WithoutCommerceScope<GetStorefrontProductByKeyParams>, options?: RequestOptions) =>
            client.commerce.catalog.getProductByKey(
              commerceContext<WithoutCommerceScope<GetStorefrontProductByKeyParams>, GetStorefrontProductByKeyParams>(params),
              options,
            ),
          findByIds: (params: WithoutCommerceScope<FindStorefrontProductsByIdsParams>, options?: RequestOptions) =>
            client.commerce.catalog.findProductsByIds(
              commerceContext<WithoutCommerceScope<FindStorefrontProductsByIdsParams>, FindStorefrontProductsByIdsParams>(params),
              options,
            ),
        },
        productVariant: {
          find: (params: WithoutCommerceScope<FindStorefrontProductVariantsParams>, options?: RequestOptions) =>
            client.commerce.catalog.findProductVariants(
              commerceContext<WithoutCommerceScope<FindStorefrontProductVariantsParams>, FindStorefrontProductVariantsParams>(params),
              options,
            ),
          findByIds: (params: WithoutCommerceScope<FindStorefrontProductVariantsByIdsParams>, options?: RequestOptions) =>
            client.commerce.catalog.findProductVariantsByIds(
              commerceContext<WithoutCommerceScope<FindStorefrontProductVariantsByIdsParams>, FindStorefrontProductVariantsByIdsParams>(
                params,
              ),
              options,
            ),
          getById: (params: WithoutCommerceScope<GetStorefrontProductVariantByIdParams>, options?: RequestOptions) =>
            client.commerce.catalog.getProductVariantById(
              commerceContext<WithoutCommerceScope<GetStorefrontProductVariantByIdParams>, GetStorefrontProductVariantByIdParams>(params),
              options,
            ),
          get: (params: WithoutCommerceScope<GetStorefrontProductVariantParams>, options?: RequestOptions) =>
            client.commerce.catalog.getProductVariant(
              commerceContext<WithoutCommerceScope<GetStorefrontProductVariantParams>, GetStorefrontProductVariantParams>(params),
              options,
            ),
        },
        bookingService: {
          find: (params: Omit<StorefrontBookingServiceFindParams, "space_id">, options?: RequestOptions): Promise<PaginatedResponse<StorefrontBookingService>> =>
            client.commerce.bookingService.find(commerceContext<Omit<StorefrontBookingServiceFindParams, "space_id">, BookingServiceFindParams>(params), options),
          findByIds: (params: WithoutCommerceScope<FindStorefrontBookingServicesByIdsParams>, options?: RequestOptions) =>
            client.commerce.catalog.findBookingServicesByIds(
              commerceContext<WithoutCommerceScope<FindStorefrontBookingServicesByIdsParams>, FindStorefrontBookingServicesByIdsParams>(
                params,
              ),
              options,
            ),
          get: (params: WithoutCommerceScope<GetStorefrontBookingServiceParams>, options?: RequestOptions) =>
            client.commerce.catalog.getBookingService(
              commerceContext<WithoutCommerceScope<GetStorefrontBookingServiceParams>, GetStorefrontBookingServiceParams>(params),
              options,
            ),
          getByKey: (params: WithoutCommerceScope<GetStorefrontBookingServiceByKeyParams>, options?: RequestOptions) =>
            client.commerce.catalog.getBookingServiceByKey(
              commerceContext<WithoutCommerceScope<GetStorefrontBookingServiceByKeyParams>, GetStorefrontBookingServiceByKeyParams>(params),
              options,
            ),
          getAvailability: (params: WithoutCommerceScope<GetStorefrontAvailabilityParams>, options?: RequestOptions) =>
            client.commerce.catalog.getBookingServiceAvailability(
              commerceContext<WithoutCommerceScope<GetStorefrontAvailabilityParams>, GetStorefrontAvailabilityParams>(params),
              options,
            ),
        },
        promotion: {
          get: (params: WithoutSpace<GetPromotionParams>, options?: RequestOptions): Promise<StorefrontPromotion> =>
            client.commerce.promotion.get({ space_id: spaceId, ...params }, options),
          getByKey: (params: WithoutSpace<GetPromotionByKeyParams>, options?: RequestOptions): Promise<StorefrontPromotion> =>
            client.commerce.promotion.getByKey({ space_id: spaceId, ...params }, options),
          getCodeByCode: (params: WithoutSpace<GetPromotionCodeByCodeParams>, options?: RequestOptions) =>
            client.commerce.promotionCode.getByCode({ space_id: spaceId, ...params }, options),
        },
        bookingOffering: {
          find: (params: WithoutCommerceScope<FindStorefrontBookingOfferingsParams>, options?: RequestOptions) =>
            client.commerce.catalog.findBookingServiceOfferings(
              commerceContext<WithoutCommerceScope<FindStorefrontBookingOfferingsParams>, FindStorefrontBookingOfferingsParams>(params),
              options,
            ),
          get: (params: WithoutCommerceScope<GetStorefrontBookingOfferingParams>, options?: RequestOptions) =>
            client.commerce.catalog.getBookingOffering(
              commerceContext<WithoutCommerceScope<GetStorefrontBookingOfferingParams>, GetStorefrontBookingOfferingParams>(params),
              options,
            ),
          findByIds: (params: WithoutCommerceScope<FindStorefrontBookingOfferingsByIdsParams>, options?: RequestOptions) =>
            client.commerce.catalog.findBookingOfferingsByIds(
              commerceContext<WithoutCommerceScope<FindStorefrontBookingOfferingsByIdsParams>, FindStorefrontBookingOfferingsByIdsParams>(
                params,
              ),
              options,
            ),
        },
        bookingResource: {
          find: (params: Omit<StorefrontBookingResourceFindParams, "space_id">, options?: RequestOptions) =>
            clientAnswer<PaginatedResponse<StorefrontBookingResource>>(
              client.commerce.bookingResource.find(
                commerceContext<Omit<StorefrontBookingResourceFindParams, "space_id">, BookingResourceFindParams>(params),
                options,
              ),
            ),
          get: (params: WithoutCommerceScope<GetStorefrontBookingResourceParams>, options?: RequestOptions) =>
            client.commerce.catalog.getBookingResource(
              commerceContext<WithoutCommerceScope<GetStorefrontBookingResourceParams>, GetStorefrontBookingResourceParams>(params),
              options,
            ),
          findByIds: (params: WithoutCommerceScope<FindStorefrontBookingResourcesByIdsParams>, options?: RequestOptions) =>
            client.commerce.catalog.findBookingResourcesByIds(
              commerceContext<WithoutCommerceScope<FindStorefrontBookingResourcesByIdsParams>, FindStorefrontBookingResourcesByIdsParams>(
                params,
              ),
              options,
            ),
        },
        order: {
          find: (params: Omit<StorefrontOrderFindParams, "space_id">, options?: RequestOptions): Promise<PaginatedResponse<Order>> =>
            client.commerce.order.find({ space_id: spaceId, ...params }, options),
          get: (params: Omit<StorefrontGetOrderParams, "space_id">, options?: RequestOptions): Promise<Order> =>
            client.commerce.order.get({ space_id: spaceId, ...params }, options),
          fromLink: (params: Omit<OrderFromLinkParams, "space_id">, options?: RequestOptions) =>
            client.commerce.order.fromLink({ space_id: spaceId, ...params }, options),
          retainedToken: (params: Omit<StorefrontRetainedOrderTokenParams, "space_id">) =>
            client.commerce.order.retainedToken({ space_id: spaceId, ...params }),
          findFulfillments: (params: Omit<FindUserOrderFulfillmentsParams, "space_id">, options?: RequestOptions) =>
            client.commerce.order.findFulfillments({ space_id: spaceId, ...params }, options),
          findPayments: (params: Omit<StorefrontFindOrderPaymentsParams, "space_id">, options?: RequestOptions) =>
            client.commerce.order.findPayments({ space_id: spaceId, ...params }, options),
          findOrdersPayments: (params: Omit<StorefrontFindOrdersPaymentsParams, "space_id">, options?: RequestOptions) =>
            client.commerce.order.findOrdersPayments({ space_id: spaceId, ...params }, options),
          findProducts: (params: Omit<StorefrontFindOrderProductsParams, "space_id">, options?: RequestOptions) =>
            client.commerce.order.findProducts({ space_id: spaceId, ...params }, options),
          getPayment: (params: Omit<StorefrontOrderPaymentParams, "space_id">, options?: RequestOptions) =>
            client.commerce.order.getPayment({ space_id: spaceId, ...params }, options),
          getInvoice: (params: Omit<StorefrontOrderInvoiceParams, "space_id">, options?: RequestOptions) =>
            client.commerce.orderInvoice.get({ space_id: spaceId, ...params }, options),
          resumePayment: (params: Omit<StorefrontResumeOrderPaymentParams, "space_id">, options?: RequestOptions) =>
            client.commerce.order.resumePayment({ space_id: spaceId, ...params }, options),
          checkoutPayment: (params: Omit<StorefrontCheckoutOrderPaymentParams, "space_id">, options?: RequestOptions) =>
            client.commerce.order.checkoutPayment({ space_id: spaceId, ...params }, options),
          downloadFile: (params: Omit<StorefrontDownloadOrderFileParams, "space_id">, options?: RequestOptions) =>
            client.commerce.order.downloadFile({ space_id: spaceId, ...params }, options),
          cancelBookingItem: (params: Omit<StorefrontCancelOrderBookingItemParams, "space_id">, options?: RequestOptions) =>
            client.commerce.order.cancelBookingItem({ space_id: spaceId, ...params }, options),
          rescheduleBookingItem: (
            params: Omit<StorefrontRescheduleOrderBookingItemParams, "space_id">,
            options?: RequestOptions,
          ) => client.commerce.order.rescheduleBookingItem({ space_id: spaceId, ...params }, options),
          answerBookingItem: (params: Omit<StorefrontAnswerOrderBookingItemParams, "space_id">, options?: RequestOptions) =>
            client.commerce.order.answerBookingItem({ space_id: spaceId, ...params }, options),
          answerBookingByLink: (params: Omit<AnswerBookingByLinkParams, "space_id">, options?: RequestOptions) =>
            client.commerce.order.answerBookingByLink({ space_id: spaceId, ...params }, options),
          disputeIdentity: (params: Omit<StorefrontDisputeOrderIdentityParams, "space_id">, options?: RequestOptions) =>
            client.commerce.order.disputeIdentity({ space_id: spaceId, ...params }, options),
        },
        library: {
          findProducts: (params: WithoutSpace<FindLibraryParams> = {}, options?: RequestOptions) =>
            client.commerce.library.findProducts({ space_id: spaceId, ...params }, options),
          findPurchases: (params: Omit<DigitalPurchasesFindParams, "space_id">, options?: RequestOptions): Promise<PaginatedResponse<DigitalPurchase>> =>
            client.commerce.library.findPurchases({ space_id: spaceId, ...params }, options),
          getProduct: (params: WithoutSpace<GetLibraryProductParams>, options?: RequestOptions) =>
            client.commerce.library.getProduct({ space_id: spaceId, ...params }, options),
          findFiles: (params: WithoutSpace<FindDigitalLibraryFilesParams>, options?: RequestOptions) =>
            client.commerce.library.findFiles({ space_id: spaceId, ...params }, options),
          download: (params: WithoutSpace<DownloadDigitalLibraryFileParams>, options?: RequestOptions) =>
            client.commerce.library.download({ space_id: spaceId, ...params }, options),
        },
        savedCard: {
          find: (
            params: WithoutSpace<StorefrontFindSavedCardsParams> = {},
            options?: RequestOptions,
          ): Promise<PaginatedResponse<StorefrontSavedCard>> =>
            client.commerce.savedCard.find({ space_id: spaceId, ...params }, options),
          get: (params: Omit<StorefrontGetSavedCardParams, "space_id">, options?: RequestOptions): Promise<StorefrontSavedCard> =>
            client.commerce.savedCard.get({ space_id: spaceId, ...params }, options),
          requestSetup: (
            params: Omit<StorefrontRequestSavedCardSetupParams, "space_id">,
            options?: RequestOptions,
          ): Promise<StorefrontSavedCard> =>
            client.commerce.savedCard.requestSetup({ space_id: spaceId, ...params }, options),
          startSetup: (
            params: Omit<StorefrontGetSavedCardParams, "space_id">,
            options?: RequestOptions,
          ): Promise<StorefrontSavedCardSetupStart> =>
            client.commerce.savedCard.startSetup({ space_id: spaceId, ...params }, options),
          completeSetup: (
            params: Omit<StorefrontGetSavedCardParams, "space_id">,
            options?: RequestOptions,
          ): Promise<StorefrontSavedCard> =>
            client.commerce.savedCard.completeSetup({ space_id: spaceId, ...params }, options),
          cancelSetup: (
            params: Omit<StorefrontCancelSavedCardSetupParams, "space_id">,
            options?: RequestOptions,
          ): Promise<StorefrontSavedCard> =>
            client.commerce.savedCard.cancelSetup({ space_id: spaceId, ...params }, options),
          revoke: (
            params: Omit<StorefrontRevokeSavedCardParams, "space_id">,
            options?: RequestOptions,
          ): Promise<StorefrontSavedCard> =>
            client.commerce.savedCard.revoke({ space_id: spaceId, ...params }, options),
        },
        subscription: {
          find: (
            params: Omit<StorefrontSubscriptionFindParams, "space_id">,
            options?: RequestOptions,
          ): Promise<PaginatedResponse<SubscriptionDetail>> =>
            client.commerce.subscription.find({ space_id: spaceId, ...params }, options),
          get: (params: Omit<GetSubscriptionParams, "space_id">, options?: RequestOptions) =>
            client.commerce.subscription.get({ space_id: spaceId, ...params }, options),
          getCalendar: (params: Omit<GetSubscriptionCalendarParams, "space_id">, options?: RequestOptions) =>
            client.commerce.subscription.getCalendar({ space_id: spaceId, ...params }, options),
          findHistory: (params: Omit<FindSubscriptionHistoryParams, "space_id">, options?: RequestOptions) =>
            client.commerce.subscription.findHistory({ space_id: spaceId, ...params }, options),
          getTerms: (params: Omit<GetSubscriptionTermsParams, "space_id">, options?: RequestOptions) =>
            client.commerce.subscription.getTerms({ space_id: spaceId, ...params }, options),
          findOrders: (params: Omit<FindSubscriptionHistoryParams, "space_id">, options?: RequestOptions) =>
            client.commerce.subscription.findOrders({ space_id: spaceId, ...params }, options),
          cancel: (params: Omit<CancelSubscriptionParams, "space_id">, options?: RequestOptions) =>
            client.commerce.subscription.cancel({ space_id: spaceId, ...params }, options),
          pause: (params: Omit<PauseSubscriptionParams, "space_id">, options?: RequestOptions) =>
            client.commerce.subscription.pause({ space_id: spaceId, ...params }, options),
          resume: (params: Omit<ResumeSubscriptionParams, "space_id">, options?: RequestOptions) =>
            client.commerce.subscription.resume({ space_id: spaceId, ...params }, options),
          skipNext: (params: Omit<SkipNextSubscriptionRenewalParams, "space_id">, options?: RequestOptions) =>
            client.commerce.subscription.skipNext({ space_id: spaceId, ...params }, options),
          selectSavedCard: (
            params: Omit<SelectSubscriptionSavedCardParams, "space_id">,
            options?: RequestOptions,
          ) => client.commerce.subscription.selectSavedCard({ space_id: spaceId, ...params }, options),
          reviewSwitch: (params: Omit<ReviewSwitchSubscriptionParams, "space_id">, options?: RequestOptions) =>
            client.commerce.subscription.reviewSwitch({ space_id: spaceId, ...params }, options),
          switch: (params: Omit<SwitchSubscriptionParams, "space_id">, options?: RequestOptions) =>
            client.commerce.subscription.switch({ space_id: spaceId, ...params }, options),
          reviewTerms: (params: Omit<ChangeSubscriptionTermsParams, "space_id">, options?: RequestOptions) =>
            client.commerce.subscription.reviewTerms({ space_id: spaceId, ...params }, options),
          changeTerms: (params: Omit<ChangeSubscriptionTermsParams, "space_id">, options?: RequestOptions) =>
            client.commerce.subscription.changeTerms({ space_id: spaceId, ...params }, options),
          withdrawTerms: (params: Omit<WithdrawSubscriptionTermsParams, "space_id">, options?: RequestOptions) =>
            client.commerce.subscription.withdrawTerms({ space_id: spaceId, ...params }, options),
          getDeliveryOptions: (
            params: Omit<GetSubscriptionDeliveryOptionsParams, "space_id">,
            options?: RequestOptions,
          ) => client.commerce.subscription.getDeliveryOptions({ space_id: spaceId, ...params }, options),
          getSwitchDeliveryOptions: (
            params: Omit<GetSubscriptionSwitchDeliveryOptionsParams, "space_id">,
            options?: RequestOptions,
          ) => client.commerce.subscription.getSwitchDeliveryOptions({ space_id: spaceId, ...params }, options),
          joinFree: async (params: JoinFreeSubscriptionParams, options?: RequestOptions) => {
            const marketId = (await ensureMarketId()) ?? "";
            return client.commerce.cart.joinFreeSubscription(
              { space_id: spaceId, sales_channel_id: salesChannelId, market_id: marketId, ...params },
              options,
            );
          },
        },
        minimumProgress: {
          get: (params: WithoutSpace<GetMinimumProgressParams>, options?: RequestOptions) =>
            client.commerce.minimumProgress.get({ space_id: spaceId, ...params }, options),
        },
        rental: {
          find: (params: WithoutSpace<StorefrontRentalFindParams>, options?: RequestOptions) =>
            clientAnswer<PaginatedResponse<UserRental>>(client.commerce.rental.find({ space_id: spaceId, ...params }, options)),
          get: (params: WithoutSpace<GetRentalParams>, options?: RequestOptions) =>
            clientAnswer<UserRental>(client.commerce.rental.get({ space_id: spaceId, ...params }, options)),
        },
        return: {
          find: (params: WithoutSpace<StorefrontReturnFindParams>, options?: RequestOptions) =>
            clientAnswer<PaginatedResponse<StorefrontReturn>>(client.commerce.return.find({ space_id: spaceId, ...params }, options)),
          findByOrder: (params: WithoutSpace<FindReturnsByOrderParams>, options?: RequestOptions) =>
            clientAnswer<PaginatedResponse<StorefrontReturn>>(
              client.commerce.return.findByOrder({ space_id: spaceId, ...params }, options),
            ),
          findByRental: (params: WithoutSpace<FindReturnsByRentalParams>, options?: RequestOptions) =>
            clientAnswer<PaginatedResponse<StorefrontReturn>>(
              client.commerce.return.findByRental({ space_id: spaceId, ...params }, options),
            ),
          create: (params: WithoutSpace<CreateReturnParams>, options?: RequestOptions) =>
            clientAnswer<StorefrontReturn>(client.commerce.return.create({ space_id: spaceId, ...params }, options)),
          get: (params: Omit<GetReturnParams, "space_id">, options?: RequestOptions) =>
            clientAnswer<StorefrontReturnDetail>(client.commerce.return.get({ space_id: spaceId, ...params }, options)),
          cancel: (params: Omit<CancelReturnParams, "space_id">, options?: RequestOptions) =>
            client.commerce.return.cancel({ space_id: spaceId, ...params }, options),
          updateTrackings: (params: Omit<UpdateReturnTrackingsParams, "space_id">, options?: RequestOptions) =>
            client.commerce.return.updateTrackings({ space_id: spaceId, ...params }, options),
          getOrderOptions: (params: Omit<GetOrderReturnOptionsParams, "space_id">, options?: RequestOptions) =>
            client.commerce.return.getOrderOptions({ space_id: spaceId, ...params }, options),
          findRentalOptions: (params: FindRentalReturnOptionsParams, options?: RequestOptions) =>
            client.commerce.return.findRentalOptions({ space_id: spaceId, ...params }, options),
        },
        cart,
        checkoutFlow,
        bookingCalendar,
      },
      companies: {
        find: (params: Omit<CompanyFindParams, "space_id">, options?: RequestOptions): Promise<PaginatedResponse<Company>> =>
          client.companies.find({ space_id: spaceId, ...params }, options),
        get: (params: WithoutSpace<GetCompanyParams>, options?: RequestOptions) =>
          client.companies.get({ space_id: spaceId, ...params }, options),
        create: (params: WithoutSpace<CreateCompanyParams>, options?: RequestOptions) =>
          client.companies.create({ space_id: spaceId, ...params }, options),
        getAccess: (params: WithoutSpace<StorefrontGetCompanyAccessParams>, options?: RequestOptions) =>
          client.companies.getAccess({ space_id: spaceId, ...params }, options),
        findGrants: (params: WithoutSpace<StorefrontFindCompanyGrantsParams> = {}, options?: RequestOptions) =>
          client.companies.findGrants({ space_id: spaceId, ...params }, options),
        findLocations: (params: WithoutSpace<StorefrontFindCompanyLocationsParams>, options?: RequestOptions) =>
          client.companies.findLocations({ space_id: spaceId, ...params }, options),
        update: (params: WithoutSpace<StorefrontUpdateCompanyParams>, options?: RequestOptions) =>
          client.companies.updateOwn({ ...params, space_id: spaceId }, options),
        location: {
          find: (params: Omit<CompanyLocationFindParams, "space_id">, options?: RequestOptions): Promise<PaginatedResponse<CompanyLocation>> =>
            client.companies.location.find({ space_id: spaceId, ...params }, options),
          get: (params: Omit<GetCompanyLocationParams, "space_id">, options?: RequestOptions) =>
            clientAnswer<StorefrontCompanyLocation>(client.companies.location.get({ space_id: spaceId, ...params }, options)),
          create: (params: WithoutSpace<StorefrontCreateCompanyLocationParams>, options?: RequestOptions) =>
            client.companies.location.createOwn({ ...params, space_id: spaceId }, options),
          update: (params: WithoutSpace<StorefrontUpdateCompanyLocationParams>, options?: RequestOptions) =>
            client.companies.location.updateOwn({ ...params, space_id: spaceId }, options),
          delete: (params: Omit<DeleteCompanyLocationParams, "space_id">, options?: RequestOptions) =>
            client.companies.location.delete({ space_id: spaceId, ...params }, options),
        },
        grants: {
          find: (params: Omit<StorefrontCompanyGrantFindParams, "space_id">, options?: RequestOptions): Promise<PaginatedResponse<CompanyGrant>> =>
            client.companies.grants.find({ space_id: spaceId, ...params }, options),
          get: (params: Omit<GetCompanyGrantParams, "space_id">, options?: RequestOptions) =>
            client.companies.grants.get({ space_id: spaceId, ...params }, options),
          create: (params: Omit<CreateCompanyGrantParams, "space_id">, options?: RequestOptions) =>
            client.companies.grants.create({ space_id: spaceId, ...params }, options),
          update: (params: Omit<StorefrontUpdateCompanyGrantParams, "space_id">, options?: RequestOptions) =>
            client.companies.grants.update({ ...params, status: params.status ?? null, space_id: spaceId }, options),
          delete: (params: Omit<DeleteCompanyGrantParams, "space_id">, options?: RequestOptions) =>
            client.companies.grants.delete({ space_id: spaceId, ...params }, options),
          resendInvite: (params: Omit<ResendCompanyInviteParams, "space_id">, options?: RequestOptions) =>
            client.companies.grants.resendInvite({ space_id: spaceId, ...params }, options),
        },
        findAssignableAccess: (params: WithoutSpace<StorefrontFindCompanyAssignableAccessParams>, options?: RequestOptions) =>
          client.companies.findAssignableAccess({ space_id: spaceId, ...params }, options),
      },
      delegates: {
        createIdentity: (params: CreateDelegateIdentityParams, options?: RequestOptions) =>
          client.space.delegates.createIdentity({ space_id: spaceId, ...params }, options),
        find: (params: FindDelegatesParams = {}, options?: RequestOptions) =>
          client.space.delegates.find({ space_id: spaceId, ...params }, options),
        findByIdentity: (params: GetIdentityDelegatesParams, options?: RequestOptions) =>
          client.space.delegates.findByIdentity({ space_id: spaceId, ...params }, options),
        invite: (params: InviteDelegateParams, options?: RequestOptions) =>
          client.space.delegates.invite({ space_id: spaceId, ...params }, options),
        findInvites: (params: FindDelegateInvitesParams = {}, options?: RequestOptions) =>
          client.space.delegates.findInvites({ space_id: spaceId, ...params }, options),
        acceptInvite: (params: AcceptDelegateInviteParams, options?: RequestOptions) =>
          client.space.delegates.acceptInvite({ space_id: spaceId, ...params }, options),
        resendInvite: (params: ResendDelegateInviteParams, options?: RequestOptions) =>
          client.space.delegates.resendInvite({ space_id: spaceId, ...params }, options),
        delete: (params: DeleteDelegateParams, options?: RequestOptions) =>
          client.space.delegates.delete({ space_id: spaceId, ...params }, options),
        handoverChannel: (params: HandoverDelegateChannelParams, options?: RequestOptions) =>
          client.space.delegates.handoverChannel({ space_id: spaceId, ...params }, options),
        verifyHandoverChannel: (params: VerifyDelegateHandoverChannelParams, options?: RequestOptions) =>
          client.space.delegates.verifyHandoverChannel({ space_id: spaceId, ...params }, options),
      },
      actions: {
        track: (params: Omit<TrackActionParams, "space_id" | "id"> & { id?: string }, options?: RequestOptions) =>
          client.actions.track({ space_id: spaceId, ...params } as TrackActionParams, options),
      },
      experiments: {
        use: (params: Omit<UseExperimentParams, "space_id">, options?: RequestOptions) =>
          client.experiments.use({ space_id: spaceId, ...params }, options),
        recordSighting: (params: Omit<RecordExperimentSightingParams, "space_id">, options?: RequestOptions) =>
          client.experiments.recordSighting({ space_id: spaceId, ...params }, options),
        useMany: (params: Omit<UseExperimentsParams, "space_id">, options?: RequestOptions) =>
          client.experiments.useMany({ space_id: spaceId, ...params }, options),
      },
      pageViews: {
        send: (params: Omit<SendPageViewParams, "space_id" | "sales_channel_id">) =>
          client.pageViews.send({ space_id: spaceId, sales_channel_id: salesChannelId, ...params }),
      },
      support: {
        inboxConversation: {
          start: (params: Omit<StartInboxConversationParams, "space_id">, options?: RequestOptions) =>
            client.support.inboxConversation.start({ space_id: spaceId, ...params }, options),
          find: (
            params: Omit<StorefrontFindInboxConversationsParams, "space_id">,
            options?: RequestOptions,
          ): Promise<PaginatedResponse<StorefrontInboxConversation>> => {
            const conversationApi = client.support.inboxConversation as typeof client.support.inboxConversation &
              StorefrontInboxConversationSurface;
            return conversationApi.findOwn({ space_id: spaceId, ...params }, options);
          },
          get: (params: Omit<StorefrontGetInboxConversationParams, "space_id">, options?: RequestOptions): Promise<StorefrontInboxConversation> =>
            client.support.inboxConversation.get({ space_id: spaceId, ...params }, options),
          findMessages: (
            params: Omit<StorefrontFindInboxConversationMessagesParams, "space_id">,
            options?: RequestOptions,
          ): Promise<PaginatedResponse<StorefrontInboxConversationMessage>> =>
            client.support.inboxConversation.findOwnMessages({ space_id: spaceId, ...params }, options),
          getMessage: (params: Omit<StorefrontGetInboxConversationMessageParams, "space_id">, options?: RequestOptions) =>
            clientAnswer<StorefrontInboxConversationMessage>(
              client.support.inboxConversation.getMessage({ space_id: spaceId, ...params }, options),
            ),
          getMessageMediaLink: (
            params: Omit<StorefrontGetInboxConversationMediaLinkParams, "space_id">,
            options?: RequestOptions,
          ) => client.support.inboxConversation.getMessageMediaLink({ space_id: spaceId, ...params }, options),
          markRead: (
            params: Omit<MarkStorefrontInboxConversationReadParams, "space_id">,
            options?: RequestOptions,
          ): Promise<StorefrontInboxConversation> =>
            client.support.inboxConversation.markRead(
              { space_id: spaceId, id: params.conversation_id, sequence: params.sequence },
              options,
            ),
          confirmProposal: (params: Omit<StorefrontAgentProposalParams, "space_id">, options?: RequestOptions) =>
            client.support.inboxConversation.confirmProposal({ space_id: spaceId, ...params }, options),
          declineProposal: (params: Omit<StorefrontAgentProposalParams, "space_id">, options?: RequestOptions) =>
            client.support.inboxConversation.declineProposal({ space_id: spaceId, ...params }, options),
          sendMessage: (params: Omit<SendInboxConversationMessageParams, "space_id">, options?: RequestOptions) =>
            client.support.inboxConversation.sendMessage({ space_id: spaceId, ...params }, options),
          streamMessage: (params: Omit<StreamInboxConversationMessageParams, "space_id">, options?: RequestOptions) =>
            client.support.inboxConversation.streamMessage({ space_id: spaceId, ...params }, options),
          redeemInvite: (
            params: Omit<RedeemInboxConversationInviteParams, "space_id">,
            options?: RequestOptions,
          ): Promise<RedeemInboxConversationInviteReply> =>
            client.support.inboxConversation.redeemInvite({ space_id: spaceId, ...params }, options),
        },
        call: {
          startWebrtc: (params: Omit<StartWebRtcCallParams, "space_id">, options?: RequestOptions): Promise<WebRtcCall> =>
            client.support.call.startWebrtc({ space_id: spaceId, ...params }, options),
        },
      },
    },
    lifetime,
    () => true,
  );
}

export type ArkyStore = ReturnType<typeof initializeStoreCore>;

export function initialize(target: StorefrontTarget, options: ArkyStoreConfig): ArkyStore {
  return initializeStoreCore(target, options);
}

export type ArkyCartStore = CartStore;
export type ArkyCheckoutFlow = CheckoutFlow;
export type ArkyBookingCalendar = BookingCalendar;
