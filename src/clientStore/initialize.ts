import { atom, computed } from "nanostores";
import { bindRequestLifetime, requestLifetime } from "../services/requestAuthority";
import { CartError } from "../types/cartSelection";
import { isIndexCursorConflict } from "../types/apiError";
import type { SpaceListing, SpaceSetup } from "../types/client";
import type { GetCountryParams, Market, TenantLocation, TenantLocationFindParams, MarketFindParams } from "../types/market";
import type { PaginatedResponse } from "../types/common";
import type { RequestOptions } from "../types/api";
import type { ClientRecordFindParams } from "../types/lookup";
import type { LiveEvent, LiveSubscribeOptions, LiveTopic } from "../types/live";
import type { ClientSession } from "../services/clientSessions";
import { isValidKey } from "../utils/keyValidation";
import { isOrderToken } from "../utils/orderToken";
import { requireId } from "../utils/ids";
import { requireTenantId } from "../utils/tenantTarget";
import {
  createArky,
  type ArkyClient,
  type ClientContext,
  type ClientTarget,
  type EnterClientSignInPinParams,
  type OrderFromLinkParams,
  type RequestClientSignInCodeParams,
  type VerifyClientSignInCodeParams,
} from "../index";
import { bindStoreCartScope, type AnonymousAction } from "../services/visitorStoreSupport";
import type {
  Company,
  CompanyFindParams,
  CompanyIdentityAccess,
  CompanyIdentityAccessFindParams,
  CompanyLocation,
  CompanyLocationFindParams,
  CreateCompanyIdentityAccessParams,
  CreateCompanyLocationParams,
  CreateCompanyParams,
  DeleteCompanyIdentityAccessParams,
  DeleteCompanyLocationParams,
  GetCompanyIdentityAccessParams,
  GetCompanyLocationParams,
  GetCompanyParams,
  ResendCompanyInviteParams,
  UpdateCompanyIdentityAccessParams,
  UpdateCompanyLocationParams,
  UpdateCompanyParams,
  ClientFindCompanyAssignableAccessParams,
  ClientGetCompanyAccessParams,
} from "../types/company";
import type {
  ContentRecord,
  CreateMediaParams,
  CreateRecordParams,
  DeleteMediaParams,
  GetCollectionByKeyParams,
  GetCollectionParams,
  GetMediaParams,
  GetRecordByKeyParams,
  GetRecordParams,
  RecordFileLinkParams,
  ReplaceMediaContentParams,
  ShareRecordParams,
  UpdateMediaParams,
} from "../types/content";
import type {
  LoadContentParams,
  LoadSpaceContentRecordsParams,
  LoadedContent,
  LoadedContentFor,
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
  SetDelegateStatusParams,
  VerifyDelegateHandoverChannelParams,
} from "../types/delegate";
import type { RecordExperimentExposureParams, UseExperimentParams, UseExperimentsParams } from "../types/experiment";
import type { FindUserOrderFulfillmentsParams, GetMinimumProgressParams } from "../types/fulfillment";
import type {
  AnswerBookingByLinkParams,
  CancelOrderProductItemParams,
  ClientAnswerOrderBookingItemParams,
  ClientCancelOrderBookingItemParams,
  ClientDisputeOrderIdentityParams,
  ClientDownloadOrderAssetParams,
  ClientFindOrderPaymentsParams,
  ClientFindOrderProductsParams,
  ClientFindOrdersPaymentsParams,
  ClientGetOrderParams,
  ClientOrderInvoiceParams,
  ClientOrderPaymentParams,
  ClientRescheduleOrderBookingItemParams,
  ClientResumeOrderPaymentParams,
  ClientRetainedOrderTokenParams,
  Order,
  OrderFindParams,
} from "../types/order";
import type { CatalogFindParams, CatalogItem, GetCatalogAccessParams } from "../types/price";
import type {
  FindClientAccessOfferingsParams,
  GetClientAccessOfferingByKeyParams,
  GetClientAccessOfferingParams,
} from "../types/accessOffering";
import type {
  CancelSubscriptionParams,
  ChangeSubscriptionTermsParams,
  ClientFindSubscriptionsParams,
  ClientGetSubscriptionDeliveryOptionsParams,
  ClientGetSubscriptionTermsParams,
  FindSubscriptionHistoryParams,
  GetSubscriptionParams,
  JoinFreeSubscriptionParams,
  JoinNewsletterParams,
  PauseSubscriptionParams,
  ReviewSwitchSubscriptionParams,
  SelectSubscriptionPaymentMethodParams,
  SkipNextSubscriptionRenewalParams,
  Subscription,
  SubscriptionActionParams,
  SwitchSubscriptionParams,
  WithdrawSubscriptionTermsParams,
} from "../types/subscription";
import type {
  ClientCancelPaymentMethodSetupParams,
  ClientFindPaymentMethodsParams,
  ClientGetPaymentMethodParams,
  ClientRequestPaymentMethodSetupParams,
  ClientRevokePaymentMethodParams,
} from "../types/payment";
import type {
  BookingResource,
  BookingResourceFindParams,
  BookingService,
  BookingServiceFindParams,
  DownloadLibraryAssetParams,
  FindClientBookingOfferingsByIdsParams,
  FindClientBookingOfferingsParams,
  FindClientBookingResourcesByIdsParams,
  FindClientBookingServicesByIdsParams,
  FindClientProductVariantsByIdsParams,
  FindClientProductVariantsParams,
  FindClientProductsByIdsParams,
  FindLibraryAssetsParams,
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
  LibraryGrant,
  LibraryGrantsFindParams,
} from "../types/product";
import type { GetPromotionByKeyParams, GetPromotionCodeByCodeParams, GetPromotionParams } from "../types/promotion";
import type { GetRentalParams, Rental, RentalFindParams } from "../types/rental";
import type {
  ClientCancelReturnParams,
  ClientUpdateReturnTrackingsParams,
  CreateReturnParams,
  FindRentalReturnOptionsParams,
  GetOrderReturnOptionsParams,
  GetReturnParams,
  Return,
  ReturnFindParams,
} from "../types/return";
import type {
  ClientAgentProposalParams,
  ClientConversation,
  ClientConversationMessage,
  ClientFindConversationMessagesParams,
  ClientFindConversationsParams,
  ClientGetConversationMediaLinkParams,
  ClientGetConversationMessageParams,
  ClientGetConversationParams,
  MarkClientConversationReadParams,
  SendConversationMessageParams,
  StartConversationParams,
  StartWebRtcCallParams,
  StreamConversationMessageParams,
  WebRtcCall,
} from "../types/support";
import type { TrackActionParams } from "../types/action";
import type { SendPageViewParams } from "../types/pageView";
import type { TenantRecordByKeyParams, TenantRecordParams } from "../types/market";
import type { FindSpaceChildrenParams, GetSpaceChildByKeyParams } from "../types/client";
import type { SpaceChildrenFindParams } from "../types/tenant";
import type { OwnChannelParams } from "../types/user";
import { cartScopeKey } from "../services/cartSelection";
import { createBookingCalendar, type BookingCalendar } from "./bookingCalendar";
import { createCartStore, type CartScope, type CartStore, type CartStoreContext } from "./cart";
import { createCheckoutFlow, type CheckoutFlow, type CheckoutFlowContext } from "./checkoutFlow";
import type { ArkyCartScope, ArkyStoreConfig } from "./types";

type WithoutSpace<T> = T extends unknown ? Omit<T, "space_id"> : never;

type WithoutCommerceScope<T> = T extends unknown ? Omit<T, "space_id" | "sales_channel_id"> : never;

function cleanContextKey(value: string | undefined, label: string): string {
  const key = value?.trim() ?? "";
  if (key && !isValidKey(key)) throw new TypeError(`The ${label} must be a valid exact key`);
  return key;
}

function withNullCursor<TParams extends object>(params: TParams): TParams {
  return { ...params, cursor: null };
}

async function withCursorReset<TParams extends { cursor?: string | null }, TItem>(
  params: TParams,
  run: (nextParams: TParams) => Promise<PaginatedResponse<TItem>>,
): Promise<PaginatedResponse<TItem>> {
  try {
    return await run(params);
  } catch (error) {
    if (params.cursor !== undefined && params.cursor !== null && isIndexCursorConflict(error)) {
      return run(withNullCursor(params));
    }
    throw error;
  }
}

function initializeStoreCore(target: ClientTarget, config: ArkyStoreConfig) {
  const spaceId = requireTenantId(target?.spaceId);
  const salesChannelId = requireId(target?.salesChannelId, "sales channel");
  const client = createArky({
    ...config,
    sessionContext: { space_id: spaceId, identity_scope: config?.identity_scope },
  });
  const session = atom<ClientSession | null>(client.session);
  const setup = atom<SpaceSetup | null>(null);
  const locale = atom(config.locale?.trim() ?? "");
  const market_key = atom(cleanContextKey(config.market, "market"));
  const resolvedMarket = atom<Market | null>(null);
  const market = computed([market_key, resolvedMarket], (key, value) => (key && value?.key === key ? value : null));
  const currency = computed(market, (value) => value?.currency ?? null);

  let contextRevision = 0;
  let sessionRequest: Promise<ClientSession | null> | null = null;
  let setupRequest: { key: string; read: Promise<SpaceSetup> } | null = null;
  let marketRequest: { key: string; read: Promise<Market> } | null = null;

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
    return left?.id === right?.id && left?.identity_id === right?.identity_id && left?.type === right?.type;
  }

  const lifetime = () => requestLifetime(client)!;
  function resetForAuthority(): void {
    lifetime().addEventListener("abort", resetForAuthority, { once: true });
    setupRequest = null;
    marketRequest = null;
    setup.set(null);
    resolvedMarket.set(null);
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
    if (typeof config.createId !== "function") {
      throw new TypeError(`Generating an ${label} id requires createId in initialize options`);
    }
    return requireId(config.createId(), label);
  }

  function appOrderToken(): string {
    if (typeof config.createOrderToken !== "function") {
      throw new TypeError("Generating an order token requires createOrderToken in initialize options");
    }
    const token = config.createOrderToken();
    if (!isOrderToken(token)) {
      throw new TypeError("createOrderToken must answer an order token: 32 random bytes in canonical base64url after arky_ot_");
    }
    return token;
  }

  async function resolveMarket(key: string, options?: RequestOptions): Promise<Market> {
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
              client.space.setup({ space_id: spaceId }, options),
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

  async function ensureSession(): Promise<ClientSession | null> {
    synchronizeSession();
    if (client.hasSession) return client.session;
    if (!sessionRequest) {
      sessionRequest = client
        .ensureVisitorSession(spaceId, { type: "checkout" })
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
    spaceId,
    salesChannelId,
    marketId: currentMarketId,
    language: () => locale.get() || undefined,
  });

  function commerceScope(): { market_id?: string; language?: string } {
    const marketId = currentMarketId();
    const language = locale.get() || undefined;
    return {
      ...(marketId !== undefined ? { market_id: marketId } : {}),
      ...(language !== undefined ? { language } : {}),
    };
  }

  function withCommerceScope<T extends object>(params: T) {
    const defaults = commerceScope();
    return {
      ...params,
      sales_channel_id: salesChannelId,
      ...(defaults.market_id !== undefined && Reflect.get(params, "market_id") === undefined
        ? { market_id: defaults.market_id }
        : {}),
      ...(defaults.language !== undefined && Reflect.get(params, "language") === undefined
        ? { language: defaults.language }
        : {}),
    };
  }

  function commerceContext<T extends object, Result>(params: T): Result {
    return {
      ...withCommerceScope(params),
      space_id: spaceId,
    } as Result;
  }

  function cart(scope: ArkyCartScope = {}): CartStore {
    const marketKey = market_key.get();
    const key = cartScopeKey(scope, marketKey);
    const existing = cartStores.get(key);
    if (existing) return existing;
    const { store, invalidate } = createCartStore(
      {
        client: client as unknown as ArkyClient,
        tenantId: spaceId,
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
      {
        client: client as unknown as CheckoutFlowContext["client"],
        tenantId: spaceId,
        loadSetup,
        beginCartOperation: marketContext(marketKey).beginCartOperation,
        appId,
        appOrderToken,
      },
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
      {
        client: client as unknown as ArkyClient,
        tenantId: spaceId,
        salesChannelId,
        marketId: currentMarketId,
        ensureMarketId,
        locale,
        requireLocale,
      },
      cart(scope),
    );
    bookingCalendars.set(key, calendar);
    contextInvalidators.add(invalidate);
    languageListeners.add(relabel);
    return calendar;
  }

  const identityConvenience = {
    openAnonymous: (action: AnonymousAction, options?: RequestOptions) =>
      client.auth.openAnonymous({ space_id: spaceId, action }, options),
    ensureSession: (action: AnonymousAction = { type: "checkout" }) => client.auth.ensureSession(spaceId, action),
    requestCode: (params: Omit<RequestClientSignInCodeParams, "space_id">) =>
      client.auth.requestCode({ space_id: spaceId, ...params }),
    verify: (params: Omit<VerifyClientSignInCodeParams, "space_id">) =>
      client.auth.verify({ space_id: spaceId, ...params }),
    enterPin: (params: Omit<EnterClientSignInPinParams, "space_id">) =>
      client.auth.enterPin({ space_id: spaceId, ...params }),
    requestChannelCode: client.auth.channel.requestCode,
    verifyChannel: client.auth.channel.verify,
    removeChannel: client.auth.channel.remove,
    get visitorToken() {
      return client.auth.visitorToken;
    },
    refresh: () => client.auth.refresh(),
    logout: client.auth.logout,
    changePin: client.auth.changePin,
    deleteMe: client.me.deleteMe,
    getMe: client.me.getMe,
    updateMe: client.me.updateMe,
    getMyTenants: client.me.getTenants,
    getFile: client.me.getFile,
    exportMe: client.me.exportMe,
    resubscribe: (params: OwnChannelParams, options?: RequestOptions) =>
      client.me.resubscribe({ space_id: spaceId, ...params }, options),
    unsubscribe: (params: OwnChannelParams, options?: RequestOptions) =>
      client.me.unsubscribe({ space_id: spaceId, ...params }, options),
    push: client.auth.push,
    bookings: client.me.bookingResource,
  };

  return bindRequestLifetime(
    {
      arky: client,
      spaceId,
      salesChannelId,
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
      getSetup: (options?: RequestOptions) => client.space.setup({ space_id: spaceId }, options),
      setContext,
      getMarket: () => market_key.get(),
      getLocale: () => locale.get(),
      live: {
        subscribe: (
          topics: readonly LiveTopic[],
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
        openAnonymous: identityConvenience.openAnonymous,
        ensureSession: identityConvenience.ensureSession,
        requestCode: identityConvenience.requestCode,
        verify: identityConvenience.verify,
        enterPin: identityConvenience.enterPin,
      },
      me: {
        ...client.me,
        resubscribe: identityConvenience.resubscribe,
        unsubscribe: identityConvenience.unsubscribe,
      },
      identity: identityConvenience,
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
      broadcast: client.broadcast,
      space: {
        country: {
          find: (options?: RequestOptions) => client.space.country.find(options),
          get: (params: GetCountryParams, options?: RequestOptions) => client.space.country.get(params, options),
        },
        listing: (options?: RequestOptions) => client.space.listing({ space_id: spaceId }, options),
        children: (params: Omit<FindSpaceChildrenParams, "space_id">, options?: RequestOptions) =>
          client.space.children({ space_id: spaceId, ...params }, options),
        findChildren: (params: Omit<SpaceChildrenFindParams, "space_id">, options?: RequestOptions): Promise<PaginatedResponse<SpaceListing>> =>
          withCursorReset(params, (next) => client.space.findChildren({ space_id: spaceId, ...next }, options)),
        getChildByKey: (params: Omit<GetSpaceChildByKeyParams, "space_id">, options?: RequestOptions) =>
          client.space.getChildByKey({ space_id: spaceId, ...params }, options),
        location: {
          find: (params: Omit<TenantLocationFindParams, "space_id">, options?: RequestOptions): Promise<PaginatedResponse<TenantLocation>> =>
            withCursorReset(params, (next) => client.space.location.find({ space_id: spaceId, ...next }, options)),
          get: (params: WithoutSpace<TenantRecordParams>, options?: RequestOptions) =>
            client.space.location.get({ space_id: spaceId, ...params }, options),
          getByKey: (params: WithoutSpace<TenantRecordByKeyParams>, options?: RequestOptions) =>
            client.space.location.getByKey({ space_id: spaceId, ...params }, options),
        },
        market: {
          find: (params: Omit<MarketFindParams, "space_id">, options?: RequestOptions): Promise<PaginatedResponse<Market>> =>
            withCursorReset(params, (next) => client.space.market.find({ space_id: spaceId, ...next }, options)),
          get: (params: WithoutSpace<TenantRecordParams>, options?: RequestOptions) =>
            client.space.market.get({ space_id: spaceId, ...params }, options),
          getByKey: (params: WithoutSpace<TenantRecordByKeyParams>, options?: RequestOptions) =>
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
          get: (params: WithoutSpace<GetCollectionParams>, options?: RequestOptions) =>
            client.content.collection.get({ space_id: spaceId, ...params }, options),
          getByKey: (params: WithoutSpace<GetCollectionByKeyParams>, options?: RequestOptions) =>
            client.content.collection.getByKey({ space_id: spaceId, ...params }, options),
          findRecords: (
            params: { id: string; identity_id?: string; status?: "active" | "draft" | "archived"; limit?: number; cursor?: string | null },
            options?: RequestOptions,
          ) => {
            const queryParams =
              params.identity_id !== undefined
                ? { space_id: spaceId, id: params.id, identity_id: params.identity_id, limit: params.limit, cursor: params.cursor }
                : { space_id: spaceId, id: params.id, status: params.status, limit: params.limit, cursor: params.cursor };
            return client.content.collection.findRecords(queryParams, options);
          },
        },
        record: {
          find: (params: ClientRecordFindParams, options?: RequestOptions): Promise<PaginatedResponse<ContentRecord>> =>
            withCursorReset(params, (next) => client.content.record.find({ space_id: spaceId, ...next }, options)),
          get: (params: WithoutSpace<GetRecordParams>, options?: RequestOptions) =>
            client.content.record.get({ space_id: spaceId, ...params }, options),
          getByKey: (params: WithoutSpace<GetRecordByKeyParams>, options?: RequestOptions) =>
            client.content.record.getByKey({ space_id: spaceId, ...params }, options),
          create: (params: WithoutSpace<CreateRecordParams>, options?: RequestOptions) =>
            client.content.record.create({ space_id: spaceId, ...params }, options),
          fileLink: (params: WithoutSpace<RecordFileLinkParams>, options?: RequestOptions) =>
            client.content.record.fileLink({ space_id: spaceId, ...params }, options),
          share: (params: WithoutSpace<ShareRecordParams>, options?: RequestOptions) =>
            client.content.record.share({ space_id: spaceId, ...params }, options),
        },
        load: <P extends LoadContentParams>(params: P, options?: RequestOptions): Promise<LoadedContentFor<P>> =>
          client.content.load({ ...params, space_id: spaceId, locale: options?.locale ?? locale.get() }, options) as Promise<
            LoadedContentFor<P>
          >,
        loadRecords: (
          params: WithoutSpace<LoadSpaceContentRecordsParams>,
          options?: RequestOptions,
        ): Promise<PaginatedResponse<LoadedContent<ContentRecord>>> =>
          client.content.loadRecords(
            { ...params, space_id: spaceId, locale: options?.locale ?? locale.get() } as LoadSpaceContentRecordsParams,
            options,
          ),
      },
      commerce: {
        accessOffering: {
          find: (params: WithoutCommerceScope<FindClientAccessOfferingsParams> = {}, options?: RequestOptions) =>
            client.commerce.accessOffering.catalog.find(
              commerceContext<WithoutCommerceScope<FindClientAccessOfferingsParams>, FindClientAccessOfferingsParams>(params),
              options,
            ),
          get: (params: WithoutCommerceScope<GetClientAccessOfferingParams>, options?: RequestOptions) =>
            client.commerce.accessOffering.catalog.get(
              commerceContext<WithoutCommerceScope<GetClientAccessOfferingParams>, GetClientAccessOfferingParams>(params),
              options,
            ),
          getByKey: (params: WithoutCommerceScope<GetClientAccessOfferingByKeyParams>, options?: RequestOptions) =>
            client.commerce.accessOffering.catalog.getByKey(
              commerceContext<WithoutCommerceScope<GetClientAccessOfferingByKeyParams>, GetClientAccessOfferingByKeyParams>(params),
              options,
            ),
        },
        catalog: {
          find: (
            params: Omit<CatalogFindParams, "space_id">,
            options?: RequestOptions,
          ): Promise<PaginatedResponse<CatalogItem>> =>
            withCursorReset(params, (next) =>
              client.commerce.catalog.find({ ...next, space_id: spaceId } as CatalogFindParams, options),
            ),
          getAccess: (params: WithoutCommerceScope<GetCatalogAccessParams> = {}, options?: RequestOptions) =>
            client.commerce.catalog.getAccess(
              commerceContext<WithoutCommerceScope<GetCatalogAccessParams>, GetCatalogAccessParams>(params),
              options,
            ),
          getProduct: (params: WithoutCommerceScope<GetClientProductParams>, options?: RequestOptions) =>
            client.commerce.catalog.getProduct(
              commerceContext<WithoutCommerceScope<GetClientProductParams>, GetClientProductParams>(params),
              options,
            ),
          getProductByKey: (params: WithoutCommerceScope<GetClientProductByKeyParams>, options?: RequestOptions) =>
            client.commerce.catalog.getProductByKey(
              commerceContext<WithoutCommerceScope<GetClientProductByKeyParams>, GetClientProductByKeyParams>(params),
              options,
            ),
          findProductsByIds: (params: WithoutCommerceScope<FindClientProductsByIdsParams>, options?: RequestOptions) =>
            client.commerce.catalog.findProductsByIds(
              commerceContext<WithoutCommerceScope<FindClientProductsByIdsParams>, FindClientProductsByIdsParams>(params),
              options,
            ),
          findProductVariants: (
            params: WithoutCommerceScope<FindClientProductVariantsParams>,
            options?: RequestOptions,
          ) =>
            client.commerce.catalog.findProductVariants(
              commerceContext<WithoutCommerceScope<FindClientProductVariantsParams>, FindClientProductVariantsParams>(params),
              options,
            ),
          findProductVariantsByIds: (
            params: WithoutCommerceScope<FindClientProductVariantsByIdsParams>,
            options?: RequestOptions,
          ) =>
            client.commerce.catalog.findProductVariantsByIds(
              commerceContext<WithoutCommerceScope<FindClientProductVariantsByIdsParams>, FindClientProductVariantsByIdsParams>(
                params,
              ),
              options,
            ),
          getProductVariantById: (
            params: WithoutCommerceScope<GetClientProductVariantByIdParams>,
            options?: RequestOptions,
          ) =>
            client.commerce.catalog.getProductVariantById(
              commerceContext<WithoutCommerceScope<GetClientProductVariantByIdParams>, GetClientProductVariantByIdParams>(params),
              options,
            ),
          getProductVariant: (params: WithoutCommerceScope<GetClientProductVariantParams>, options?: RequestOptions) =>
            client.commerce.catalog.getProductVariant(
              commerceContext<WithoutCommerceScope<GetClientProductVariantParams>, GetClientProductVariantParams>(params),
              options,
            ),
          findBookingServicesByIds: (
            params: WithoutCommerceScope<FindClientBookingServicesByIdsParams>,
            options?: RequestOptions,
          ) =>
            client.commerce.catalog.findBookingServicesByIds(
              commerceContext<WithoutCommerceScope<FindClientBookingServicesByIdsParams>, FindClientBookingServicesByIdsParams>(
                params,
              ),
              options,
            ),
          getBookingService: (params: WithoutCommerceScope<GetClientBookingServiceParams>, options?: RequestOptions) =>
            client.commerce.catalog.getBookingService(
              commerceContext<WithoutCommerceScope<GetClientBookingServiceParams>, GetClientBookingServiceParams>(params),
              options,
            ),
          getBookingServiceByKey: (
            params: WithoutCommerceScope<GetClientBookingServiceByKeyParams>,
            options?: RequestOptions,
          ) =>
            client.commerce.catalog.getBookingServiceByKey(
              commerceContext<WithoutCommerceScope<GetClientBookingServiceByKeyParams>, GetClientBookingServiceByKeyParams>(params),
              options,
            ),
          getBookingServiceAvailability: (
            params: WithoutCommerceScope<GetClientAvailabilityParams>,
            options?: RequestOptions,
          ) =>
            client.commerce.catalog.getBookingServiceAvailability(
              commerceContext<WithoutCommerceScope<GetClientAvailabilityParams>, GetClientAvailabilityParams>(params),
              options,
            ),
          findBookingServiceOfferings: (
            params: WithoutCommerceScope<FindClientBookingOfferingsParams>,
            options?: RequestOptions,
          ) =>
            client.commerce.catalog.findBookingServiceOfferings(
              commerceContext<WithoutCommerceScope<FindClientBookingOfferingsParams>, FindClientBookingOfferingsParams>(params),
              options,
            ),
          getBookingOffering: (params: WithoutCommerceScope<GetClientBookingOfferingParams>, options?: RequestOptions) =>
            client.commerce.catalog.getBookingOffering(
              commerceContext<WithoutCommerceScope<GetClientBookingOfferingParams>, GetClientBookingOfferingParams>(params),
              options,
            ),
          findBookingOfferingsByIds: (
            params: WithoutCommerceScope<FindClientBookingOfferingsByIdsParams>,
            options?: RequestOptions,
          ) =>
            client.commerce.catalog.findBookingOfferingsByIds(
              commerceContext<WithoutCommerceScope<FindClientBookingOfferingsByIdsParams>, FindClientBookingOfferingsByIdsParams>(
                params,
              ),
              options,
            ),
          getBookingResource: (params: WithoutCommerceScope<GetClientBookingResourceParams>, options?: RequestOptions) =>
            client.commerce.catalog.getBookingResource(
              commerceContext<WithoutCommerceScope<GetClientBookingResourceParams>, GetClientBookingResourceParams>(params),
              options,
            ),
          findBookingResourcesByIds: (
            params: WithoutCommerceScope<FindClientBookingResourcesByIdsParams>,
            options?: RequestOptions,
          ) =>
            client.commerce.catalog.findBookingResourcesByIds(
              commerceContext<WithoutCommerceScope<FindClientBookingResourcesByIdsParams>, FindClientBookingResourcesByIdsParams>(
                params,
              ),
              options,
            ),
        },
        product: {
          get: (params: WithoutCommerceScope<GetClientProductParams>, options?: RequestOptions) =>
            client.commerce.catalog.getProduct(
              commerceContext<WithoutCommerceScope<GetClientProductParams>, GetClientProductParams>(params),
              options,
            ),
          getByKey: (params: WithoutCommerceScope<GetClientProductByKeyParams>, options?: RequestOptions) =>
            client.commerce.catalog.getProductByKey(
              commerceContext<WithoutCommerceScope<GetClientProductByKeyParams>, GetClientProductByKeyParams>(params),
              options,
            ),
          findByIds: (params: WithoutCommerceScope<FindClientProductsByIdsParams>, options?: RequestOptions) =>
            client.commerce.catalog.findProductsByIds(
              commerceContext<WithoutCommerceScope<FindClientProductsByIdsParams>, FindClientProductsByIdsParams>(params),
              options,
            ),
        },
        productVariant: {
          find: (params: WithoutCommerceScope<FindClientProductVariantsParams>, options?: RequestOptions) =>
            client.commerce.catalog.findProductVariants(
              commerceContext<WithoutCommerceScope<FindClientProductVariantsParams>, FindClientProductVariantsParams>(params),
              options,
            ),
          findByIds: (params: WithoutCommerceScope<FindClientProductVariantsByIdsParams>, options?: RequestOptions) =>
            client.commerce.catalog.findProductVariantsByIds(
              commerceContext<WithoutCommerceScope<FindClientProductVariantsByIdsParams>, FindClientProductVariantsByIdsParams>(
                params,
              ),
              options,
            ),
          getById: (params: WithoutCommerceScope<GetClientProductVariantByIdParams>, options?: RequestOptions) =>
            client.commerce.catalog.getProductVariantById(
              commerceContext<WithoutCommerceScope<GetClientProductVariantByIdParams>, GetClientProductVariantByIdParams>(params),
              options,
            ),
          get: (params: WithoutCommerceScope<GetClientProductVariantParams>, options?: RequestOptions) =>
            client.commerce.catalog.getProductVariant(
              commerceContext<WithoutCommerceScope<GetClientProductVariantParams>, GetClientProductVariantParams>(params),
              options,
            ),
        },
        bookingService: {
          find: (params: Omit<BookingServiceFindParams, "space_id">, options?: RequestOptions): Promise<PaginatedResponse<BookingService>> =>
            withCursorReset(params, (next) => client.commerce.bookingService.find({ space_id: spaceId, ...next }, options)),
          findByIds: (params: WithoutCommerceScope<FindClientBookingServicesByIdsParams>, options?: RequestOptions) =>
            client.commerce.catalog.findBookingServicesByIds(
              commerceContext<WithoutCommerceScope<FindClientBookingServicesByIdsParams>, FindClientBookingServicesByIdsParams>(
                params,
              ),
              options,
            ),
          get: (params: WithoutCommerceScope<GetClientBookingServiceParams>, options?: RequestOptions) =>
            client.commerce.catalog.getBookingService(
              commerceContext<WithoutCommerceScope<GetClientBookingServiceParams>, GetClientBookingServiceParams>(params),
              options,
            ),
          getByKey: (params: WithoutCommerceScope<GetClientBookingServiceByKeyParams>, options?: RequestOptions) =>
            client.commerce.catalog.getBookingServiceByKey(
              commerceContext<WithoutCommerceScope<GetClientBookingServiceByKeyParams>, GetClientBookingServiceByKeyParams>(params),
              options,
            ),
          getAvailability: (params: WithoutCommerceScope<GetClientAvailabilityParams>, options?: RequestOptions) =>
            client.commerce.catalog.getBookingServiceAvailability(
              commerceContext<WithoutCommerceScope<GetClientAvailabilityParams>, GetClientAvailabilityParams>(params),
              options,
            ),
        },
        promotion: {
          get: (params: WithoutSpace<GetPromotionParams>, options?: RequestOptions) =>
            client.commerce.promotion.get({ space_id: spaceId, ...params }, options),
          getByKey: (params: WithoutSpace<GetPromotionByKeyParams>, options?: RequestOptions) =>
            client.commerce.promotion.getByKey({ space_id: spaceId, ...params }, options),
          getCodeByCode: (params: WithoutSpace<GetPromotionCodeByCodeParams>, options?: RequestOptions) =>
            client.commerce.promotionCode.getByCode({ space_id: spaceId, ...params }, options),
        },
        bookingOffering: {
          find: (params: WithoutCommerceScope<FindClientBookingOfferingsParams>, options?: RequestOptions) =>
            client.commerce.catalog.findBookingServiceOfferings(
              commerceContext<WithoutCommerceScope<FindClientBookingOfferingsParams>, FindClientBookingOfferingsParams>(params),
              options,
            ),
          get: (params: WithoutCommerceScope<GetClientBookingOfferingParams>, options?: RequestOptions) =>
            client.commerce.catalog.getBookingOffering(
              commerceContext<WithoutCommerceScope<GetClientBookingOfferingParams>, GetClientBookingOfferingParams>(params),
              options,
            ),
          findByIds: (params: WithoutCommerceScope<FindClientBookingOfferingsByIdsParams>, options?: RequestOptions) =>
            client.commerce.catalog.findBookingOfferingsByIds(
              commerceContext<WithoutCommerceScope<FindClientBookingOfferingsByIdsParams>, FindClientBookingOfferingsByIdsParams>(
                params,
              ),
              options,
            ),
        },
        bookingResource: {
          find: (params: Omit<BookingResourceFindParams, "space_id">, options?: RequestOptions): Promise<PaginatedResponse<BookingResource>> =>
            withCursorReset(params, (next) => client.commerce.bookingResource.find({ space_id: spaceId, ...next }, options)),
          get: (params: WithoutCommerceScope<GetClientBookingResourceParams>, options?: RequestOptions) =>
            client.commerce.catalog.getBookingResource(
              commerceContext<WithoutCommerceScope<GetClientBookingResourceParams>, GetClientBookingResourceParams>(params),
              options,
            ),
          findByIds: (params: WithoutCommerceScope<FindClientBookingResourcesByIdsParams>, options?: RequestOptions) =>
            client.commerce.catalog.findBookingResourcesByIds(
              commerceContext<WithoutCommerceScope<FindClientBookingResourcesByIdsParams>, FindClientBookingResourcesByIdsParams>(
                params,
              ),
              options,
            ),
        },
        order: {
          find: (params: Omit<OrderFindParams, "space_id">, options?: RequestOptions): Promise<PaginatedResponse<Order>> =>
            withCursorReset(params, (next) => client.commerce.order.find({ space_id: spaceId, ...next }, options)),
          get: (params: Omit<ClientGetOrderParams, "space_id">, options?: RequestOptions) =>
            client.commerce.order.get({ space_id: spaceId, ...params }, options),
          fromLink: (params: Omit<OrderFromLinkParams, "space_id">, options?: RequestOptions) =>
            client.commerce.order.fromLink({ space_id: spaceId, ...params }, options),
          retainedToken: (params: Omit<ClientRetainedOrderTokenParams, "space_id">) =>
            client.commerce.order.retainedToken({ space_id: spaceId, ...params }),
          findFulfillments: (params: Omit<FindUserOrderFulfillmentsParams, "space_id">, options?: RequestOptions) =>
            client.commerce.order.findFulfillments({ space_id: spaceId, ...params }, options),
          findPayments: (params: Omit<ClientFindOrderPaymentsParams, "space_id">, options?: RequestOptions) =>
            client.commerce.order.findPayments({ space_id: spaceId, ...params }, options),
          findOrdersPayments: (params: Omit<ClientFindOrdersPaymentsParams, "space_id">, options?: RequestOptions) =>
            client.commerce.order.findOrdersPayments({ space_id: spaceId, ...params }, options),
          findProducts: (params: Omit<ClientFindOrderProductsParams, "space_id">, options?: RequestOptions) =>
            client.commerce.order.findProducts({ space_id: spaceId, ...params }, options),
          getPayment: (params: Omit<ClientOrderPaymentParams, "space_id">, options?: RequestOptions) =>
            client.commerce.order.getPayment({ space_id: spaceId, ...params }, options),
          getInvoice: (params: Omit<ClientOrderInvoiceParams, "space_id">, options?: RequestOptions) =>
            client.commerce.order.invoice.get({ space_id: spaceId, ...params }, options),
          resumePayment: (params: Omit<ClientResumeOrderPaymentParams, "space_id">, options?: RequestOptions) =>
            client.commerce.order.resumePayment({ space_id: spaceId, ...params }, options),
          downloadAsset: (params: Omit<ClientDownloadOrderAssetParams, "space_id">, options?: RequestOptions) =>
            client.commerce.order.downloadAsset({ space_id: spaceId, ...params }, options),
          cancelProductItem: (params: Omit<CancelOrderProductItemParams, "space_id">, options?: RequestOptions) =>
            client.commerce.order.cancelProductItem({ space_id: spaceId, ...params }, options),
          cancelBookingItem: (params: Omit<ClientCancelOrderBookingItemParams, "space_id">, options?: RequestOptions) =>
            client.commerce.order.cancelBookingItem({ space_id: spaceId, ...params }, options),
          rescheduleBookingItem: (
            params: Omit<ClientRescheduleOrderBookingItemParams, "space_id">,
            options?: RequestOptions,
          ) => client.commerce.order.rescheduleBookingItem({ space_id: spaceId, ...params }, options),
          answerBookingItem: (params: Omit<ClientAnswerOrderBookingItemParams, "space_id">, options?: RequestOptions) =>
            client.commerce.order.answerBookingItem({ space_id: spaceId, ...params }, options),
          answerBookingByLink: (params: Omit<AnswerBookingByLinkParams, "space_id">, options?: RequestOptions) =>
            client.commerce.order.answerBookingByLink({ space_id: spaceId, ...params }, options),
          disputeIdentity: (params: Omit<ClientDisputeOrderIdentityParams, "space_id">, options?: RequestOptions) =>
            client.commerce.order.disputeIdentity({ space_id: spaceId, ...params }, options),
        },
        library: {
          findGrants: (params: Omit<LibraryGrantsFindParams, "space_id">, options?: RequestOptions): Promise<PaginatedResponse<LibraryGrant>> =>
            withCursorReset(params, (next) => client.commerce.library.findGrants({ space_id: spaceId, ...next }, options)),
          getProduct: (params: WithoutSpace<GetLibraryProductParams>, options?: RequestOptions) =>
            client.commerce.library.getProduct({ space_id: spaceId, ...params }, options),
          findAssets: (params: WithoutSpace<FindLibraryAssetsParams>, options?: RequestOptions) =>
            client.commerce.library.findAssets({ space_id: spaceId, ...params }, options),
          download: (params: WithoutSpace<DownloadLibraryAssetParams>, options?: RequestOptions) =>
            client.commerce.library.download({ space_id: spaceId, ...params }, options),
        },
        paymentMethod: {
          find: (params: WithoutSpace<ClientFindPaymentMethodsParams> = {}, options?: RequestOptions) =>
            client.commerce.paymentMethod.find({ space_id: spaceId, ...params }, options),
          get: (params: Omit<ClientGetPaymentMethodParams, "space_id">, options?: RequestOptions) =>
            client.commerce.paymentMethod.get({ space_id: spaceId, ...params }, options),
          requestSetup: (params: Omit<ClientRequestPaymentMethodSetupParams, "space_id">, options?: RequestOptions) =>
            client.commerce.paymentMethod.requestSetup({ space_id: spaceId, ...params }, options),
          startSetup: (params: Omit<ClientGetPaymentMethodParams, "space_id">, options?: RequestOptions) =>
            client.commerce.paymentMethod.startSetup({ space_id: spaceId, ...params }, options),
          completeSetup: (params: Omit<ClientGetPaymentMethodParams, "space_id">, options?: RequestOptions) =>
            client.commerce.paymentMethod.completeSetup({ space_id: spaceId, ...params }, options),
          cancelSetup: (params: Omit<ClientCancelPaymentMethodSetupParams, "space_id">, options?: RequestOptions) =>
            client.commerce.paymentMethod.cancelSetup({ space_id: spaceId, ...params }, options),
          revoke: (params: Omit<ClientRevokePaymentMethodParams, "space_id">, options?: RequestOptions) =>
            client.commerce.paymentMethod.revoke({ space_id: spaceId, ...params }, options),
        },
        subscription: {
          find: (params: Omit<ClientFindSubscriptionsParams, "space_id">, options?: RequestOptions): Promise<PaginatedResponse<Subscription>> =>
            withCursorReset(params, (next) => client.commerce.subscription.find({ space_id: spaceId, ...next }, options)),
          get: (params: Omit<GetSubscriptionParams, "space_id">, options?: RequestOptions) =>
            client.commerce.subscription.get({ space_id: spaceId, ...params }, options),
          findHistory: (params: Omit<FindSubscriptionHistoryParams, "space_id">, options?: RequestOptions) =>
            client.commerce.subscription.findHistory({ space_id: spaceId, ...params }, options),
          getTerms: (params: Omit<ClientGetSubscriptionTermsParams, "space_id">, options?: RequestOptions) =>
            client.commerce.subscription.getTerms({ space_id: spaceId, ...params }, options),
          findOrders: (params: Omit<FindSubscriptionHistoryParams, "space_id">, options?: RequestOptions) =>
            client.commerce.subscription.findOrders({ space_id: spaceId, ...params }, options),
          cancel: (params: Omit<CancelSubscriptionParams, "space_id">, options?: RequestOptions) =>
            client.commerce.subscription.cancel({ space_id: spaceId, ...params }, options),
          pause: (params: Omit<PauseSubscriptionParams, "space_id">, options?: RequestOptions) =>
            client.commerce.subscription.pause({ space_id: spaceId, ...params }, options),
          resume: (params: Omit<SubscriptionActionParams, "space_id">, options?: RequestOptions) =>
            client.commerce.subscription.resume({ space_id: spaceId, ...params }, options),
          skipNext: (params: Omit<SkipNextSubscriptionRenewalParams, "space_id">, options?: RequestOptions) =>
            client.commerce.subscription.skipNext({ space_id: spaceId, ...params }, options),
          selectPaymentMethod: (
            params: Omit<SelectSubscriptionPaymentMethodParams, "space_id">,
            options?: RequestOptions,
          ) => client.commerce.subscription.selectPaymentMethod({ space_id: spaceId, ...params }, options),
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
          getSwitchDeliveryOptions: (
            params: Omit<ClientGetSubscriptionDeliveryOptionsParams, "space_id">,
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
          find: (params: Omit<RentalFindParams, "space_id">, options?: RequestOptions): Promise<PaginatedResponse<Rental>> =>
            withCursorReset(params, (next) => client.commerce.rental.find({ space_id: spaceId, ...next }, options)),
          get: (params: WithoutSpace<GetRentalParams>, options?: RequestOptions) =>
            client.commerce.rental.get({ space_id: spaceId, ...params }, options),
        },
        return: {
          find: (params: Omit<ReturnFindParams, "space_id">, options?: RequestOptions): Promise<PaginatedResponse<Return>> =>
            withCursorReset(params, (next) => client.commerce.return.find({ space_id: spaceId, ...next }, options)),
          create: (params: WithoutSpace<CreateReturnParams>, options?: RequestOptions) =>
            client.commerce.return.create({ space_id: spaceId, ...params }, options),
          get: (params: Omit<GetReturnParams, "space_id">, options?: RequestOptions) =>
            client.commerce.return.get({ space_id: spaceId, ...params }, options),
          cancel: (params: Omit<ClientCancelReturnParams, "space_id">, options?: RequestOptions) =>
            client.commerce.return.cancel({ space_id: spaceId, ...params }, options),
          updateTrackings: (params: Omit<ClientUpdateReturnTrackingsParams, "space_id">, options?: RequestOptions) =>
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
          withCursorReset(params, (next) => client.companies.find({ space_id: spaceId, ...next }, options)),
        get: (params: WithoutSpace<GetCompanyParams>, options?: RequestOptions) =>
          client.companies.get({ space_id: spaceId, ...params }, options),
        create: (params: WithoutSpace<CreateCompanyParams>, options?: RequestOptions) =>
          client.companies.create({ space_id: spaceId, ...params }, options),
        getAccess: (params: WithoutSpace<ClientGetCompanyAccessParams>, options?: RequestOptions) =>
          client.companies.getAccess({ space_id: spaceId, ...params }, options),
        update: (params: Omit<UpdateCompanyParams, "space_id">, options?: RequestOptions) =>
          client.companies.update({ space_id: spaceId, ...params }, options),
        location: {
          find: (params: Omit<CompanyLocationFindParams, "space_id">, options?: RequestOptions): Promise<PaginatedResponse<CompanyLocation>> =>
            withCursorReset(params, (next) => client.companies.location.find({ space_id: spaceId, ...next }, options)),
          get: (params: Omit<GetCompanyLocationParams, "space_id">, options?: RequestOptions) =>
            client.companies.location.get({ space_id: spaceId, ...params }, options),
          create: (params: Omit<CreateCompanyLocationParams, "space_id">, options?: RequestOptions) =>
            client.companies.location.create({ space_id: spaceId, ...params }, options),
          update: (params: Omit<UpdateCompanyLocationParams, "space_id">, options?: RequestOptions) =>
            client.companies.location.update({ space_id: spaceId, ...params }, options),
          delete: (params: Omit<DeleteCompanyLocationParams, "space_id">, options?: RequestOptions) =>
            client.companies.location.delete({ space_id: spaceId, ...params }, options),
        },
        identityAccess: {
          find: (params: Omit<CompanyIdentityAccessFindParams, "space_id">, options?: RequestOptions): Promise<PaginatedResponse<CompanyIdentityAccess>> =>
            withCursorReset(params, (next) => client.companies.identityAccess.find({ space_id: spaceId, ...next }, options)),
          get: (params: Omit<GetCompanyIdentityAccessParams, "space_id">, options?: RequestOptions) =>
            client.companies.identityAccess.get({ space_id: spaceId, ...params }, options),
          create: (params: Omit<CreateCompanyIdentityAccessParams, "space_id">, options?: RequestOptions) =>
            client.companies.identityAccess.create({ space_id: spaceId, ...params }, options),
          update: (params: Omit<UpdateCompanyIdentityAccessParams, "space_id">, options?: RequestOptions) =>
            client.companies.identityAccess.update({ space_id: spaceId, ...params }, options),
          delete: (params: Omit<DeleteCompanyIdentityAccessParams, "space_id">, options?: RequestOptions) =>
            client.companies.identityAccess.delete({ space_id: spaceId, ...params }, options),
          resendInvite: (params: Omit<ResendCompanyInviteParams, "space_id">, options?: RequestOptions) =>
            client.companies.identityAccess.resendInvite({ space_id: spaceId, ...params }, options),
        },
        findAssignableAccess: (params: WithoutSpace<ClientFindCompanyAssignableAccessParams>, options?: RequestOptions) =>
          client.companies.findAssignableAccess({ space_id: spaceId, ...params }, options),
      },
      delegates: {
        createIdentity: (params: CreateDelegateIdentityParams, options?: RequestOptions) =>
          client.space.delegates.createIdentity({ space_id: spaceId, ...params }, options),
        find: (params: FindDelegatesParams = {}, options?: RequestOptions) =>
          client.space.delegates.find({ space_id: spaceId, ...params }, options),
        get: (params: GetIdentityDelegatesParams, options?: RequestOptions) =>
          client.space.delegates.get({ space_id: spaceId, ...params }, options),
        invite: (params: InviteDelegateParams, options?: RequestOptions) =>
          client.space.delegates.invite({ space_id: spaceId, ...params }, options),
        findInvites: (params: FindDelegateInvitesParams = {}, options?: RequestOptions) =>
          client.space.delegates.findInvites({ space_id: spaceId, ...params }, options),
        acceptInvite: (params: AcceptDelegateInviteParams, options?: RequestOptions) =>
          client.space.delegates.acceptInvite({ space_id: spaceId, ...params }, options),
        resendInvite: (params: ResendDelegateInviteParams, options?: RequestOptions) =>
          client.space.delegates.resendInvite({ space_id: spaceId, ...params }, options),
        setStatus: (params: SetDelegateStatusParams, options?: RequestOptions) =>
          client.space.delegates.setStatus({ space_id: spaceId, ...params }, options),
        delete: (params: DeleteDelegateParams, options?: RequestOptions) =>
          client.space.delegates.delete({ space_id: spaceId, ...params }, options),
        handoverChannel: (params: HandoverDelegateChannelParams, options?: RequestOptions) =>
          client.space.delegates.handoverChannel({ space_id: spaceId, ...params }, options),
        verifyHandoverChannel: (params: VerifyDelegateHandoverChannelParams, options?: RequestOptions) =>
          client.space.delegates.verifyHandoverChannel({ space_id: spaceId, ...params }, options),
      },
      actions: {
        track: (params: Omit<TrackActionParams, "space_id">, options?: RequestOptions) =>
          client.actions.track({ space_id: spaceId, ...params }, options),
      },
      experiments: {
        use: (params: Omit<UseExperimentParams, "space_id">, options?: RequestOptions) =>
          client.experiments.use({ space_id: spaceId, ...params }, options),
        recordExposure: (params: Omit<RecordExperimentExposureParams, "space_id">, options?: RequestOptions) =>
          client.experiments.recordExposure({ space_id: spaceId, ...params }, options),
        useMany: (params: Omit<UseExperimentsParams, "space_id">, options?: RequestOptions) =>
          client.experiments.useMany({ space_id: spaceId, ...params }, options),
      },
      pageViews: {
        send: (params: Omit<SendPageViewParams, "space_id" | "sales_channel_id">) =>
          client.pageViews.send({ space_id: spaceId, sales_channel_id: salesChannelId, ...params }),
      },
      support: {
        conversation: {
          start: (params: Omit<StartConversationParams, "space_id">, options?: RequestOptions) =>
            client.support.conversation.start({ space_id: spaceId, ...params }, options),
          find: (
            params: Omit<ClientFindConversationsParams, "space_id">,
            options?: RequestOptions,
          ): Promise<PaginatedResponse<ClientConversation>> => {
            const findClient = Reflect.get(client.support.conversation, "findClient") as (
              input: ClientFindConversationsParams,
              reqOptions?: RequestOptions,
            ) => Promise<PaginatedResponse<ClientConversation>>;
            return withCursorReset(params, (next) => findClient({ space_id: spaceId, ...next }, options));
          },
          get: (params: Omit<ClientGetConversationParams, "space_id">, options?: RequestOptions): Promise<ClientConversation> =>
            client.support.conversation.get({ space_id: spaceId, ...params }, options),
          findMessages: (
            params: Omit<ClientFindConversationMessagesParams, "space_id">,
            options?: RequestOptions,
          ): Promise<PaginatedResponse<ClientConversationMessage>> =>
            client.support.conversation.findClientMessages({ space_id: spaceId, ...params }, options),
          getMessage: (params: Omit<ClientGetConversationMessageParams, "space_id">, options?: RequestOptions) =>
            client.support.conversation.getMessage({ space_id: spaceId, ...params }, options),
          getMessageMediaLink: (
            params: Omit<ClientGetConversationMediaLinkParams, "space_id">,
            options?: RequestOptions,
          ) => client.support.conversation.getMessageMediaLink({ space_id: spaceId, ...params }, options),
          markRead: (
            params: Omit<MarkClientConversationReadParams, "space_id">,
            options?: RequestOptions,
          ): Promise<ClientConversation> =>
            client.support.conversation.markRead({ space_id: spaceId, ...params }, options) as unknown as Promise<ClientConversation>,
          confirmProposal: (params: Omit<ClientAgentProposalParams, "space_id">, options?: RequestOptions) =>
            client.support.conversation.confirmProposal({ space_id: spaceId, ...params }, options),
          declineProposal: (params: Omit<ClientAgentProposalParams, "space_id">, options?: RequestOptions) =>
            client.support.conversation.declineProposal({ space_id: spaceId, ...params }, options),
          sendMessage: (params: Omit<SendConversationMessageParams, "space_id">, options?: RequestOptions) =>
            client.support.conversation.sendMessage({ space_id: spaceId, ...params }, options),
          streamMessage: (params: Omit<StreamConversationMessageParams, "space_id">, options?: RequestOptions) =>
            client.support.conversation.streamMessage({ space_id: spaceId, ...params }, options),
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

export function initialize(target: ClientTarget, options: ArkyStoreConfig): ArkyStore {
  return initializeStoreCore(target, options);
}

export type ArkyCartStore = CartStore;
export type ArkyCheckoutFlow = CheckoutFlow;
export type ArkyBookingCalendar = BookingCalendar;
