import { ArkyApiError, ArkyError, ArkyNetworkError, isArkyApiError, isIndexCursorConflict } from "./types/apiError";
import { LiveSocketMultiplexer, buildLiveSocketUrl, liveTopicKey } from "./services/liveSocket";
import type { LiveSubscribeOptions, LiveSubscribeParams } from "./types/live";
import { defaultCreateId, requireId } from "./utils/ids";
import { clearPendingMediaCreates } from "./utils/durableMediaCreate";
import { isDefiniteRefusal } from "./utils/durableRequest";
import { createOrderToken, isOrderToken } from "./utils/orderToken";
import { requireSpaceId } from "./utils/spaceTarget";
import { DEFAULT_API_URL } from "./constants";
import { bindRequestLifetime, createRequestAuthority, sessionChanged } from "./services/requestAuthority";
import { exclusive } from "./services/sessionLock";
import { shareRequest, type SharedRequest } from "./services/sharedRequest";
import { createHttpClient, refusedByArky } from "./services/createHttpClient";
import { durableCreateKey } from "./services/durableCreate";
import { loadContent, loadLinkedRecords, loadRecords, resolveFields, type ContentReads } from "./services/contentLoad";
import {
  COMMON_ACTION_KEYS,
  bindStoreCartScope,
  createOrderTokenHelpers,
  createVisitorCartApi,
  type AnonymousAction,
  type StorefrontCheckoutCartRequest,
  type RequestStorefrontSignInCodeParams,
  type VisitorCartApi,
} from "./services/visitorStoreSupport";
import type { AuthStorage, HttpClientConfig, TokenSet } from "./types/httpClient";
import type { AdminRequestOptions, RequestOptions } from "./types/api";
import type {
  ApiConfig,
  CarriedSignIn,
  StorefrontFlowContext,
  ParentSession,
  SessionCarrier,
} from "./services/clientTypes";
import {
  SubscriptionJoinError,
  type StorefrontJoinNewsletterParams,
  type StorefrontRequestNewsletterCodeParams,
  type JoinFreeSubscriptionResult,
  type RequestNewsletterCodeResult,
} from "./types/subscription";
import type {
  AddOwnChannelParams,
  ChangeOwnPinParams,
  EnterOwnPinParams,
  ExportOwnIdentityParams,
  GetOwnIdentityFileParams,
  Identity,
  OwnIdentity,
  OwnIdentityExport,
  RemoveOwnChannelParams,
  UpdateIdentityMeParams,
  VerifyOwnChannelParams,
} from "./types/user";
import type { PrivateFileLink } from "./types/content";
import type { CollectionRecordField } from "./types/field";
import type {
  LinkedContent,
  LoadSpaceContentParams,
  LoadSpaceContentRecordsParams,
  LoadSpaceLinkedContentParams,
  LoadedContent,
  ResolvedContentFields,
} from "./types/contentView";
import type {
  AnonymousSession,
  AuthToken,
  ChannelCodeSent,
  CodeChannel,
  IdentityScope,
  ProvedChannel,
  RefreshSessionParams,
  RegisterSessionPushParams,
  RequestSignInCodeParams,
  Session,
  SignInCodeSent,
  SignInStep,
} from "./types/session";
import {
  clientSessionStorageKey,
  identityScope,
  isAuthToken,
  isStoredIdentity,
  parseStoredSession,
  publicSession,
  sameEmail,
  sessionContext,
  sessionTokens,
  storedIdentityId,
  storedSessionId,
  storedSessionOf,
  storedSessionText,
  hasRefreshToken,
  type StorefrontSession,
  type StorefrontSessionContext,
  type StoredSession,
} from "./services/clientSessions";
import type {
  GetSpaceChildByKeyParams,
  GetSpaceListingParams,
  GetSpaceSetupParams,
  ResolveSpaceParams,
  SpaceListing,
  SpaceSetup,
} from "./types/client";
import type { EmailContact } from "./types/common";
import type {
  AddCartLineParams,
  Cart,
  CartQuote,
  CheckoutAcceptance,
  CheckoutCartParams,
  ClearCartParams,
  StorefrontAddCartLineParams,
  StorefrontCart,
  StorefrontCartQuote,
  StorefrontCheckoutAcceptance,
  StorefrontClearCartParams,
  StorefrontCreateCartParams,
  StorefrontCreatedCart,
  StorefrontGetCartParams,
  StorefrontQuoteCartFutureDeliveriesParams,
  StorefrontQuoteCartParams,
  StorefrontRemoveCartLineParams,
  StorefrontSelectCartShippingMethodParams,
  StorefrontSetCartFutureDeliveriesParams,
  StorefrontUpdateCartParams,
  CreateCartParams,
  CreatedCart,
  GetCartParams,
  QuoteCartFutureDeliveriesParams,
  QuoteCartParams,
  RemoveCartLineParams,
  SelectCartShippingMethodParams,
  SetCartFutureDeliveriesParams,
  SubscriptionDeliveryOffers,
  UpdateCartParams,
} from "./types/cart";
import type {
  CartConfirmation,
  CartReview,
  StorefrontIssueCartCodeParams,
  StorefrontReviewCartParams,
  IssueCartCodeParams,
  ReviewCartParams,
} from "./types/checkoutPolicy";
import type {
  StorefrontInboxConversation,
  StorefrontGetInboxConversationParams,
  InboxConversation,
  GetInboxConversationParams,
  MarkInboxConversationReadParams,
} from "./types/support";
import type {
  DigitalLibraryFile,
  DigitalLibraryFileCandidate,
  DigitalLibraryFilesFindParams,
  FindDigitalLibraryFilesParams,
} from "./types/product";
import type { PaginatedResponse } from "./types/common";
import type { FunctionRunResult, TestAutomationFunctionParams, TestAutomationNodeParams } from "./types/automation";
import type { Message } from "./types/notification";
import { createIdentityMeApi } from "./api/identityMe";
import { createActionsApi } from "./api/actions";
import { createBookingOfferingApi, createBookingResourceApi, createBookingServiceApi } from "./api/booking";
import { createAutomationApi } from "./api/automation";
import { createCountsApi } from "./api/counts";
import {
  createCompanyApi,
  createCompanyGrantApi,
  createCompanyLocationApi,
} from "./api/company";
import { createCollectionApi, createCollectionRecordApi } from "./api/content";
import { createIndexRegistryApi } from "./api/lookup";
import { createIdentitiesApi, createIdentityRecoveryApi } from "./api/identities";
import { createExperimentsApi } from "./api/experiments";
import { createFulfillmentApi, createMinimumProgressApi } from "./api/fulfillment";
import { createInventoryItemApi } from "./api/inventoryItem";
import { createInventoryLevelApi } from "./api/inventoryLevel";
import { createInventoryMovementApi } from "./api/inventoryMovement";
import { createInventoryUnitApi } from "./api/inventoryUnit";
import { createJobsApi } from "./api/jobs";
import { createLayoutApi } from "./api/layout";
import { createLibraryApi } from "./api/library";
import { createCountryApi, createLocationApi } from "./api/location";
import { createMarketApi } from "./api/market";
import { createMediaApi } from "./api/media";
import {
  createEmailAddressApi,
  createMessageApi,
} from "./api/notification";
import { createOrderApi } from "./api/order";
import { createInvoiceCountersApi, createOrderInvoiceApi } from "./api/invoice";
import { createFiscalDeviceApi } from "./api/fiscalDevice";
import { createFiscalReceiptApi } from "./api/fiscalReceipt";
import { createPaymentApi, createPaymentRefundApi } from "./api/payment";
import { createSavedCardApi } from "./api/paymentMethod";
import { createPaymentOptionApi } from "./api/paymentOption";
import { createPhoneNumberApi } from "./api/phoneNumber";
import { createNetworkSpaceApi, createStandardSpaceApi } from "./api/networkSpace";
import { createPlatformApi } from "./api/platform";
import { createCatalogApi, createPriceApi, createPriceListApi } from "./api/price";
import { createProductApi, createProductVariantApi } from "./api/product";
import { createPromotionApi, createPromotionCodeApi } from "./api/promotion";
import { createRentalApi } from "./api/rental";
import { createReturnApi } from "./api/return";
import { createAccessOfferingApi } from "./api/accessOffering";
import { createSalesChannelApi } from "./api/salesChannel";
import { createShippingMethodApi } from "./api/shippingMethod";
import { createShippingProfileApi } from "./api/shippingProfile";
import { createSpaceSimulatorApi } from "./api/simulator";
import { createSubscriptionApi } from "./api/subscription";
import { createAuditLogApi, createSpaceApi } from "./api/space";
import { createProviderApi } from "./api/spaceProvider";
import {
  createAccessApi,
  createAccessGrantApi,
  createEveryoneAccessGrantApi,
  createParentAccessApi,
} from "./api/access";
import { createMessageSuppressionApi } from "./api/suppression";
import { createPageViewsApi } from "./api/pageViews";
import { createSupportApi } from "./api/support";
import { createTranscriptionApi, createWrittenTextApi } from "./api/transcription";
import { createTaxCategoryApi } from "./api/taxCategory";
import { createZoneApi } from "./api/zone";
import { createSpaceDelegatesApi } from "./api/delegates";
import { segment, spacePath } from "./api/paths";

export * from "./types";
export { LiveSocketMultiplexer, buildLiveSocketUrl, liveTopicKey, isIndexCursorConflict };
export type { FindAdminRentalReturnOptionsParams } from "./api/return";
export { COMMON_ACTION_KEYS, bindStoreCartScope };
export type {
  AnonymousAction,
  StorefrontCheckoutCartRequest,
  CommonActionKey,
  EnterStorefrontSignInPinParams,
  OrderFromLink,
  OrderFromLinkParams,
  RequestStorefrontSignInCodeParams,
  StoreCartScopeBinding,
  VerifyStorefrontSignInCodeParams,
} from "./services/visitorStoreSupport";
export { createFiscalDeviceAgent } from "./api/fiscalDevice";
export type { FiscalDeviceAgent, FiscalDeviceAgentConfig } from "./api/fiscalDevice";
export { toE164 } from "./utils/phone";
export type { E164Conversion, E164Refusal } from "./utils/phone";
export { ScheduledResultTimeoutError } from "./utils/scheduledResult";
export { isValidKey, validateKey, toKey } from "./utils/keyValidation";
export {
  epochMilliseconds,
  epochMillisecondsFromDate,
  epochMillisecondsNow,
  epochMillisecondsToDate,
} from "./utils/time";
export { isCanonicalId, requireId } from "./utils/ids";
export { DurableRequestError, isDefiniteRefusal, refusalClearsKeptRequest } from "./utils/durableRequest";
export type { DurableRequestErrorCode } from "./utils/durableRequest";
export { paginate, readAllPages } from "./utils/paginate";
export type { PageRead, PaginateOptions } from "./utils/paginate";
export { latestPayment, paymentOutcome } from "./utils/paymentOutcome";
export type { PaymentOutcome } from "./utils/paymentOutcome";
export { disputeWithdrawnAmount, paymentAmounts, refundAmounts } from "./utils/paymentAmounts";
export type { PaymentAmounts } from "./utils/paymentAmounts";
export {
  childFields,
  collectFieldReferences,
  fieldContent,
  findField,
  firstLocalizedText,
  formatFieldValue,
  getFieldContentValue,
  getFieldLabel,
  getFieldTextValue,
  getFieldValue,
  getFieldValues,
  localizedText,
  selectLocalizedText,
  topLevelFields,
} from "./utils/fields";
export type { FieldReferences } from "./utils/fields";
export {
  RECORD_LINK_TYPES,
  collectRecordLinks,
  isRecordLink,
  recordField,
  recordFieldInput,
  recordLink,
  recordLinkTarget,
} from "./utils/links";
export { getImageUrl, mediaContentType, mediaVisibility } from "./utils/media";
export {
  convertToMajor,
  convertToMinor,
  formatMinor,
  formatMoney,
  formatPrice,
  getCurrencyMinorUnits,
  getCurrencyName,
  getCurrencySymbol,
  getPriceAmount,
} from "./utils/price";
export { PIN_MIN_DIGITS, PIN_MAX_DIGITS, isValidPin } from "./utils/pin";
export { canBrowseCatalog } from "./utils/catalog";
export {
  POSTAL_ADDRESS_FIELDS,
  blankPostalAddressDraft,
  fromOptionalEmail,
  fromOptionalLocalizedText,
  fromOptionalPhone,
  fromOptionalText,
  isPostalAddress,
  optionalEmail,
  optionalLocalizedText,
  optionalPhone,
  optionalText,
  postalAddressDraft,
  postalAddressField,
  samePostalAddress,
  toPostalAddress,
  toPostalAddressInput,
} from "./utils/address";
export type { PostalAddressDraft, PostalAddressField, PostalAddressTextField } from "./utils/address";
export {
  BotCheckUnavailableError,
  botCheckScriptUrl,
  botCheckSiteKey,
  isBotCheckRefusal,
  mountBotCheck,
  sendWithBotCheck,
} from "./challenge";
export type { BotCheckAppearance, FormBotCheck, MountBotCheckOptions } from "./challenge";
export { mountCheckoutAction, mountSavedCardSetup } from "./checkout";
export { isSimulatedPayment, simulatePayment } from "./paymentSimulator";
export type { PaymentSimulation, SimulatePaymentOptions, SimulatePaymentParams } from "./paymentSimulator";
export { CheckoutFlowError, initialize } from "./clientStore";
export type * from "./clientStore";
export type { CarriedSignIn, ParentSession, SessionCarrier } from "./services/clientTypes";
export type { StorefrontSession, StorefrontSessionContext } from "./services/clientSessions";
export { DEFAULT_API_URL, SDK_VERSION } from "./constants";

export interface ArkySessionStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type ArkySession = StorefrontSession;

export type ArkyLogoutResult =
  | { type: "revoked"; session_id: string }
  | { type: "unconfirmed"; session_id: string }
  | { type: "local_only" }
  | { type: "api_token" };

export type AuthStateListener<T> = (session: T | null) => void;

export interface StorefrontContext {
  locale?: string;
  market?: string;
}

export interface StorefrontTarget {
  spaceId: string;
  salesChannelId: string;
}

export interface CreateArkyConfig {
  apiUrl?: string;
  apiToken?: string;
  timeoutMs?: number;
  sessionStorage?: ArkySessionStorage;
  sessionLock?: <T>(key: string, operation: () => Promise<T>) => Promise<T>;
  sessionContext?: StorefrontSessionContext;
  parentSession?: ParentSession;
  refreshPath?: string | (() => string);
  forcedHeaders?: HttpClientConfig["forcedHeaders"];
  onUnauthorized?: HttpClientConfig["onUnauthorized"];
  createSessionId?: () => string;
  createId?: () => string;
  createOrderToken?: () => string;
}

function reportListenerFailure(error: unknown): void {
  console.error("An Arky auth state listener failed", error);
}

function validateApiToken(apiToken: string): string {
  const message = "A valid Arky API token is required";
  if (typeof apiToken !== "string") throw new TypeError(message);
  const token = apiToken.trim();
  if (!token || /\s/.test(token)) throw new TypeError(message);
  return token;
}

function normalizeApiUrl(value: string | undefined): string {
  const input = value?.trim() || DEFAULT_API_URL;
  let parsed: URL;
  try {
    parsed = new URL(input);
  } catch {
    throw new TypeError("Arky apiUrl must be a valid HTTP(S) URL");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new TypeError("Arky apiUrl must use HTTP or HTTPS");
  }
  return input.replace(/\/+$/, "");
}

type DefaultSessionStorage =
  | { type: "none" }
  | { type: "refused" }
  | { type: "available"; storage: ArkySessionStorage };

interface SetupRead {
  credential: string | null;
  read: SharedRequest<SpaceSetup>;
}

function defaultBrowserSessionStorage(): DefaultSessionStorage {
  if (typeof window === "undefined") return { type: "none" };
  try {
    return { type: "available", storage: window.localStorage };
  } catch {
    return { type: "refused" };
  }
}

function createArkyCore(
  config: CreateArkyConfig = {},
) {
  const apiToken = config.apiToken === undefined ? null : validateApiToken(config.apiToken);
  if (apiToken && (config.sessionStorage || config.sessionContext || config.parentSession || config.sessionLock)) {
    throw new TypeError("An Arky client with an API token keeps no session to store or carry");
  }
  const lockSession = config.sessionLock ?? exclusive;
  const parent = config.parentSession?.carrier ?? null;
  const apiUrl = normalizeApiUrl(config.apiUrl);
  const listeners = new Set<AuthStateListener<ArkySession>>();
  let automaticRefreshPromise: Promise<AuthToken> | null = null;
  let anonymousPromise: {
    action: AnonymousAction["type"];
    challenge?: string;
    promise: Promise<AnonymousSession>;
  } | null = null;
  let pendingSignIn: {
    lifetime: AbortSignal;
    space_id: string;
    session_id: string;
    signed_in_with: ProvedChannel;
    channel: CodeChannel;
    code_refused: boolean;
  } | null = null;
  const setupRequests = new Map<string, SetupRead>();
  const setupValues = new Map<string, { credential: string | null; setup: SpaceSetup }>();
  const explicitSessionStorage = config.sessionStorage;
  const defaultSessionStorage: DefaultSessionStorage =
    apiToken || explicitSessionStorage ? { type: "none" } : defaultBrowserSessionStorage();
  const sessionStorage: ArkySessionStorage | null =
    apiToken
      ? null
      : explicitSessionStorage ?? (defaultSessionStorage.type === "available" ? defaultSessionStorage.storage : null);
  const sharedWithOtherTabs = !apiToken && !explicitSessionStorage && defaultSessionStorage.type === "available";
  let storageUnavailable = !apiToken && defaultSessionStorage.type === "refused";
  const canCreateVisitorSession = typeof window !== "undefined" || Boolean(explicitSessionStorage);
  let binding = config.sessionContext === undefined ? undefined : sessionContext(config.sessionContext);
  if (parent && binding?.identity_scope?.type === "space") {
    throw new TypeError("A private space sign-in cannot carry a parent session");
  }
  let storageKey = clientSessionStorageKey(apiUrl, binding);
  let memorySession: StoredSession | null = null;
  let parentView: StoredSession | null = null;
  let unsubscribeStorage: (() => void) | null = null;

  function readStoredText(): { type: "read"; value: string | null } | { type: "refused" } {
    if (!sessionStorage || storageUnavailable) return { type: "refused" };
    try {
      return { type: "read", value: sessionStorage.getItem(storageKey) };
    } catch {
      storageUnavailable = true;
      return { type: "refused" };
    }
  }

  if (!apiToken) {
    const startup = readStoredText();
    if (startup.type === "read") {
      memorySession = parseStoredSession(startup.value);
      if (startup.value && !memorySession && sessionStorage) {
        try {
          sessionStorage.removeItem(storageKey);
        } catch {
          storageUnavailable = true;
        }
      }
    }
  }

  function parentSession(carrier: SessionCarrier): StoredSession | null {
    const signedIn = carrier.signedIn;
    if (!signedIn) {
      parentView = null;
      return null;
    }
    if (
      parentView?.type !== "parent" ||
      parentView.session_id !== signedIn.id ||
      parentView.identity_id !== signedIn.identity_id
    ) {
      parentView = { type: "parent", session_id: signedIn.id, identity_id: signedIn.identity_id, identity: null };
    }
    return parentView;
  }

  function storedSession(): StoredSession | null {
    if (apiToken) return null;
    if (parent) return parentSession(parent);
    const read = readStoredText();
    if (read.type === "refused") return memorySession;
    memorySession = parseStoredSession(read.value);
    return memorySession;
  }

  function authorizationToken(current: StoredSession | null = storedSession()): string | null {
    if (apiToken) return apiToken;
    if (parent) return parent.credentials.getTokens()?.access_token ?? null;
    return current ? sessionTokens(current)?.access_token ?? null : null;
  }

  function writeSession(next: StoredSession | null): void {
    if (apiToken) return;
    if (parent) {
      parentView = next?.type === "parent" ? next : null;
      return;
    }
    if (next && !storedSessionOf(next)) {
      throw new RangeError("The stored session must be active, name its identity and carry epoch-millisecond times");
    }
    memorySession = next;
    if (!sessionStorage || storageUnavailable) return;
    try {
      if (next) {
        sessionStorage.setItem(storageKey, storedSessionText(next));
      } else {
        sessionStorage.removeItem(storageKey);
      }
    } catch {
      storageUnavailable = true;
    }
  }

  function toPublic(value: StoredSession | null): ArkySession | null {
    return value ? publicSession(value) : null;
  }

  const authority = createRequestAuthority(
    () => (apiToken ? null : toPublic(storedSession())),
    () => {
      anonymousPromise = null;
      pendingSignIn = null;
      for (const request of setupRequests.values()) request.read.cancel();
      setupRequests.clear();
      setupValues.clear();
    },
  );

  const liveSocket = new LiveSocketMultiplexer({
    apiUrl,
    getAuth: () => {
      const token = authorizationToken();
      const actAs = authority.actAs();
      return {
        ...(token ? { token } : {}),
        ...(actAs ? { act_as: actAs } : {}),
      };
    },
    onAuthFailure: apiToken
      ? undefined
      : parent
        ? async (failedToken) => {
            try {
              const tokens = parent.credentials.getTokens();
              if (!tokens) return false;
              await parent.credentials.refresh(tokens);
              return parent.credentials.getTokens()?.access_token !== failedToken;
            } catch {
              return false;
            }
          }
        : async (failedToken) => {
            if (!failedToken) return false;
            try {
              return await recoverUnauthorized(failedToken, "/live", {
                status: 401,
                data: { status_code: 401, error: "GENERAL.UNAUTHENTICATED" },
              });
            } catch {
              return false;
            }
          },
  });

  function emit(): void {
    authority.current();
    liveSocket.notifyAuthChange();
    const current = toPublic(storedSession());
    for (const listener of listeners) {
      Promise.resolve()
        .then(() => listener(current))
        .catch(reportListenerFailure);
    }
  }

  function updateSession(updater: (previous: StoredSession | null) => StoredSession | null): void {
    if (apiToken) return;
    const previous = storedSession();
    const next = updater(previous);
    if (next === previous) return;
    writeSession(next);
    emit();
  }

  function scopeFor(spaceId: string): IdentityScope["type"] | undefined {
    if (binding && spaceId !== binding.space_id) {
      throw new ArkyError("context_changed", "The requested space differs from the client's sign-in space");
    }
    return binding?.identity_scope?.type;
  }

  function bindSession(spaceId: string, requested?: IdentityScope): IdentityScope | undefined {
    const space = requireSpaceId(spaceId);
    const scope = identityScope(requested);
    if (!binding) {
      binding = { space_id: space, identity_scope: scope };
      storageKey = clientSessionStorageKey(apiUrl, binding);
      memorySession = null;
      authority.reset();
      emit();
    } else if (binding.space_id !== space || (scope && binding.identity_scope?.type !== scope.type)) {
      throw new ArkyError("context_changed", "Use a separate client for a different sign-in space or identity scope");
    }
    return binding.identity_scope;
  }

  const authStorage: AuthStorage = apiToken
    ? { getTokens: () => ({ access_token: apiToken }) }
    : {
        getTokens() {
          if (parent) return parent.credentials.getTokens();
          const current = storedSession();
          return current ? sessionTokens(current) : null;
        },
      };

  function isSignedIn(current: StoredSession | null): boolean {
    if (apiToken) return true;
    return current?.type === "signed_in" || current?.type === "parent";
  }

  function refuseApiToken(label: string): void {
    if (apiToken) {
      throw new TypeError(`${label} needs an identity session, never an API token`);
    }
  }

  function refuseParentCarried(label: string): void {
    if (parent) {
      throw new ArkyError(
        "parent_session",
        `${label} runs on the parent space's client: this client carries its sign-in`,
      );
    }
  }

  let recoverUnauthorized: (
    authorizationToken: string | null,
    path: string,
    response: { status: number; data: unknown },
  ) => Promise<boolean> = async () => false;

  const credentialRenewal: Pick<HttpClientConfig, "onUnauthorized" | "refreshCredentials"> = apiToken
    ? { onUnauthorized: () => false }
    : parent
      ? { refreshCredentials: parent.credentials.refresh }
      : {
          onUnauthorized: async (context) => {
            if (await recoverUnauthorized(context.authorizationToken, context.path, context.response)) return true;
            if (config.onUnauthorized) return config.onUnauthorized(context);
            return false;
          },
        };

  const httpClient = createHttpClient({
    baseUrl: apiUrl,
    timeoutMs: config.timeoutMs,
    clientMode: !apiToken,
    forcedHeaders: config.forcedHeaders,
    authStorage,
    assertTarget(path) {
      if (/^\/v1\/spaces\/test-spaces(?:$|[/?])/.test(path)) return;
      const space = /^\/v1\/spaces\/([^/?]+)/.exec(path)?.[1];
      if (space) scopeFor(space);
    },
    ...credentialRenewal,
    actAs: authority.actAs,
    authority: authority.current,
    onRefused: forgetChangedSetup,
  });

  const publicHttpClient = createHttpClient({
    baseUrl: apiUrl,
    timeoutMs: config.timeoutMs,
    forcedHeaders: config.forcedHeaders,
    authStorage: { getTokens: () => null },
    onUnauthorized: () => false,
  });

  const apiConfig: ApiConfig = { httpClient, baseUrl: apiUrl, authStorage };

  function forgetChangedSetup(error: ArkyApiError): void {
    if (error.code === "PAYMENT_METHOD.TERMS_CHANGED") setupValues.clear();
  }

  function requireVisitorSessionCapability(): void {
    if (!canCreateVisitorSession) {
      throw new TypeError("Stateful client calls during SSR need an explicit request-local sessionStorage adapter");
    }
  }

  function requireSessionIdFactory(): string {
    if (typeof config.createSessionId === "function") {
      return requireId(config.createSessionId(), "sign-in session");
    }
    return defaultCreateId("sign-in session");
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

  function currentIdentityId(): string | null {
    const current = storedSession();
    if (!current) return null;
    return authority.actAs() ?? storedIdentityId(current);
  }

  function pendingKey(flow: string, target: string): string {
    const current = storedSession();
    if (!current) throw new ArkyError("no_session", "A retry-safe create needs the session first");
    const identityId = authority.actAs() ?? storedIdentityId(current);
    return durableCreateKey(storageKey, flow, identityId, target);
  }

  function heldEmail(current: StoredSession, email: string): EmailContact | null {
    const channels = current.identity?.type.type === "person" ? current.identity.type.channels : [];
    for (const channel of channels) {
      if (channel.type === "email" && sameEmail(channel.email, email)) {
        return { email: channel.email, language: channel.language };
      }
    }
    return null;
  }

  function verifiedContact(): EmailContact | null {
    const current = storedSession();
    if (current?.type === "parent") {
      const channels = current.identity?.type.type === "person" ? current.identity.type.channels : [];
      for (const channel of channels) {
        if (channel.type === "email") return { email: channel.email, language: channel.language };
      }
      return null;
    }
    if (!current || current.type !== "signed_in" || current.signed_in_with.type !== "email") return null;
    return heldEmail(current, current.signed_in_with.email);
  }

  function confirmedEmail(email: string): EmailContact | null {
    const current = storedSession();
    if (current?.type === "parent") return heldEmail(current, email);
    if (!current || current.type !== "signed_in") return null;
    const held = heldEmail(current, email);
    if (held) return held;
    if (current.signed_in_with.type === "email" && sameEmail(current.signed_in_with.email, email)) {
      return { email: current.signed_in_with.email, language: "en" };
    }
    return null;
  }

  const flows: StorefrontFlowContext = {
    appId,
    appOrderToken,
    pendingKey,
    locale(requestOptions) {
      const value = typeof requestOptions?.locale === "string" ? requestOptions.locale.trim() : "";
      if (!value) throw new TypeError("Pass a language or locale when loading content");
      return value;
    },
    verifiedContact,
    confirmedEmail,
  };

  async function refreshWithToken(refreshToken?: string): Promise<AuthToken> {
    refuseApiToken("Refreshing a session");
    refuseParentCarried("Refreshing the session");
    const current = storedSession();
    if (!current || current.type !== "signed_in") {
      throw new ArkyError("no_session", "Refreshing needs a signed-in session");
    }
    if (refreshToken !== undefined && refreshToken !== current.token.refresh_token) {
      throw new ArkyError("session_changed", "The session changed before refresh");
    }
    const expectedRefreshToken = current.token.refresh_token;
    const refreshEndpoint =
      typeof config.refreshPath === "function" ? config.refreshPath() : config.refreshPath || "/v1/auth/refresh";
    const result = await publicHttpClient.post<AuthToken>(refreshEndpoint, { refresh_token: expectedRefreshToken });
    if (!isAuthToken(result) || result.id !== current.token.id || result.identity_id !== current.token.identity_id) {
      throw new ArkyError("answer_mismatch", "Session refresh returned invalid credentials");
    }
    updateSession((latest) => {
      if (!latest || latest.type !== "signed_in" || latest.token.id !== current.token.id) {
        throw new ArkyError("session_changed", "The session changed during refresh");
      }
      return {
        type: "signed_in",
        token: result,
        signed_in_with: latest.signed_in_with,
        identity: latest.identity,
      };
    });
    anonymousPromise = null;
    return result;
  }

  recoverUnauthorized = async (failedAuthorizationToken, path, response) => {
    if (!failedAuthorizationToken || !refusedByArky(response)) return false;
    const lifetime = authority.current();
    const stored = storedSession();
    const storedToken = authorizationToken(stored);
    if (storedToken && storedToken !== failedAuthorizationToken) return true;
    if (storedToken === failedAuthorizationToken && stored?.type === "anonymous") {
      const expired = Date.now() >= stored.session.expires_at;
      if (!expired && path !== "/v1/auth/session") return false;
    }
    if (storedToken === failedAuthorizationToken && stored && hasRefreshToken(stored)) {
      try {
        await lockSession(`${storageKey}:refresh`, async () => {
          if (lifetime !== authority.current()) throw sessionChanged();
          if (authorizationToken(storedSession()) !== failedAuthorizationToken) return;
          if (!automaticRefreshPromise) {
            automaticRefreshPromise = refreshWithToken().finally(() => {
              automaticRefreshPromise = null;
            });
          }
          await automaticRefreshPromise;
        });
        return true;
      } catch (error) {
        if (
          error instanceof ArkyNetworkError &&
          error.code === "unreadable_answer" &&
          (error.statusCode === 401 || error.statusCode === 403)
        ) {
          throw new ArkyError("refresh_failed", error.message);
        }
        if (!(error instanceof ArkyApiError) || !refusedByArky({ status: error.statusCode, data: error.response })) {
          throw error;
        }
        if (lifetime === authority.current() && authorizationToken(storedSession()) === failedAuthorizationToken) {
          updateSession(() => null);
        }
        throw error;
      }
    }
    if (authorizationToken(storedSession()) === failedAuthorizationToken) updateSession(() => null);
    return false;
  };

  const pendingChannels = new Map<string, ProvedChannel>();

  function sameChallenge(left: CodeChannel, right: CodeChannel): boolean {
    if (left.language !== right.language) return false;
    if (left.type === "email" && right.type === "email") return left.email === right.email;
    if (left.type === "phone" && right.type === "phone") return left.number === right.number;
    return false;
  }

  function provedChannel(channel: RequestSignInCodeParams["channel"]): ProvedChannel {
    return channel.type === "email" ? { type: "email", email: channel.email } : { type: "phone", number: channel.number };
  }

  function signInTarget(
    spaceId: string,
    explicitSessionId?: string,
  ): { space_id: string; session_id: string; signed_in_with?: ProvedChannel } {
    if (explicitSessionId !== undefined) {
      const sessionId = requireId(explicitSessionId, "sign-in session");
      return {
        space_id: requireSpaceId(spaceId),
        session_id: sessionId,
        signed_in_with: pendingChannels.get(sessionId),
      };
    }
    const lifetime = authority.current();
    if (!pendingSignIn || pendingSignIn.lifetime !== lifetime || pendingSignIn.space_id !== requireSpaceId(spaceId)) {
      throw new ArkyError("no_session", "Request a sign-in code first");
    }
    return {
      space_id: pendingSignIn.space_id,
      session_id: pendingSignIn.session_id,
      signed_in_with: pendingSignIn.signed_in_with,
    };
  }

  const meApi = createIdentityMeApi(apiConfig);

  async function hydrateSignedInIdentity(options?: RequestOptions): Promise<OwnIdentity | null> {
    if (apiToken) return null;
    try {
      return await getMe(options);
    } catch {
      return null;
    }
  }

  function keepSignedIn(token: AuthToken, sessionId: string, spaceId: string, proved?: ProvedChannel): AuthToken {
    if (token.id !== sessionId) {
      throw new ArkyError("answer_mismatch", "The sign-in answer names another session");
    }
    const previousIdentityId = currentIdentityId();
    const resolvedChannel: ProvedChannel = proved ?? { type: "email", email: "" };
    updateSession(() => ({
      type: "signed_in",
      token,
      signed_in_with: resolvedChannel,
      identity: null,
    }));
    visitorCartApi.recordSignInMerge(spaceId, previousIdentityId, token.identity_id);
    pendingChannels.delete(sessionId);
    pendingSignIn = null;
    anonymousPromise = null;
    authority.setActAs(null);
    return token;
  }

  async function openAnonymous(
    params: {
      space_id: string;
      identity_scope?: IdentityScope;
      action: AnonymousAction;
      challenge_token?: string;
    },
    requestOptions?: RequestOptions,
  ): Promise<AnonymousSession> {
    refuseApiToken("Opening an anonymous session");
    refuseParentCarried("Opening an anonymous session");
    requireVisitorSessionCapability();
    const spaceId = requireSpaceId(params.space_id);
    const scope = bindSession(spaceId, params.identity_scope);
    const lifetime = authority.current();
    if (anonymousPromise) {
      if (anonymousPromise.action !== params.action.type || anonymousPromise.challenge !== params.challenge_token) {
        throw new ArkyError("context_changed", "An anonymous session for a different action is already pending");
      }
      return anonymousPromise.promise;
    }
    const promise = publicHttpClient
      .post<AnonymousSession>(
        spacePath(spaceId, "auth/anonymous"),
        {
          identity_scope: scope,
          action: params.action,
          ...(params.challenge_token !== undefined ? { challenge_token: params.challenge_token } : {}),
        },
        requestOptions,
      )
      .then((session) => {
        if (authority.current() !== lifetime) throw sessionChanged();
        updateSession(() => ({ type: "anonymous", session, identity: null }));
        return session;
      })
      .catch((error: unknown) => {
        if (authority.current() !== lifetime) throw sessionChanged();
        throw error;
      })
      .finally(() => {
        if (anonymousPromise?.promise === promise) anonymousPromise = null;
      });
    anonymousPromise = { action: params.action.type, challenge: params.challenge_token, promise };
    return promise;
  }

  async function ensureVisitorSession(spaceId: string, action: AnonymousAction): Promise<void> {
    refuseApiToken("Opening a visitor session");
    const targetSpaceId = requireSpaceId(spaceId);
    if (authorizationToken()) {
      scopeFor(targetSpaceId);
      return;
    }
    bindSession(targetSpaceId);
    if (authorizationToken()) return;
    if (parent) {
      throw new ArkyError(
        "no_session",
        "This client carries its parent space's sign-in; sign in through the parent space's client first",
      );
    }
    requireVisitorSessionCapability();
    await openAnonymous({ space_id: spaceId, action });
  }

  async function requestCode(
    params: (RequestSignInCodeParams | (RequestStorefrontSignInCodeParams & { invitation?: undefined })) & { session_id?: string },
    options?: RequestOptions,
  ): Promise<SignInCodeSent> {
    refuseApiToken("Signing in");
    refuseParentCarried("Signing in");
    if (typeof params.sms_only !== "boolean") {
      throw new TypeError("Requesting a sign-in code requires an explicit sms_only boolean");
    }
    const spaceId = requireSpaceId(params.space_id);
    const hasExplicitSessionId = "session_id" in params;
    const usesPending = params.session_id === undefined;
    const explicitSessionId = hasExplicitSessionId ? requireId(params.session_id, "sign-in session") : undefined;
    const pendingGeneratedId = usesPending
      ? !params.sms_only &&
          pendingSignIn &&
          pendingSignIn.space_id === spaceId &&
          !pendingSignIn.code_refused &&
          sameChallenge(pendingSignIn.channel, params.channel)
        ? pendingSignIn.session_id
        : requireSessionIdFactory()
      : undefined;
    if (usesPending) {
      requireVisitorSessionCapability();
    }
    const resolvedScope = usesPending
      ? bindSession(spaceId, params.identity_scope)
      : identityScope(params.identity_scope) ?? binding?.identity_scope;
    const lifetime = authority.current();
    const sessionId = explicitSessionId ?? (pendingGeneratedId as string);
    const previous = pendingSignIn;
    if (previous?.session_id === sessionId && !sameChallenge(previous.channel, params.channel)) {
      throw new ArkyError("context_changed", "Use a new sign-in session when changing the challenge channel");
    }
    const proved = provedChannel(params.channel);
    const pending = {
      lifetime,
      space_id: spaceId,
      session_id: sessionId,
      signed_in_with: proved,
      channel: { ...params.channel },
      code_refused: false,
    };
    pendingSignIn = pending;
    pendingChannels.set(sessionId, proved);
    const invitation =
      "invitation" in params && params.invitation !== undefined
        ? {
            grant_id: requireId(params.invitation.grant_id, "access grant"),
          }
        : undefined;
    let result: SignInCodeSent;
    try {
      const transport = usesPending && storedSession()?.type === "anonymous" ? httpClient : publicHttpClient;
      result = await transport.post<SignInCodeSent>(
        spacePath(spaceId, "auth/code"),
        {
          session_id: sessionId,
          channel: pending.channel,
          sms_only: params.sms_only,
          identity_scope: resolvedScope,
          ...(invitation !== undefined ? { invitation } : {}),
        },
        options,
      );
    } catch (error) {
      if (pendingSignIn === pending && isDefiniteRefusal(error)) pendingSignIn = previous;
      throw error;
    }
    if (authority.current() !== lifetime || pendingSignIn?.session_id !== sessionId) throw sessionChanged();
    if (result.session_id !== sessionId) {
      pendingSignIn = null;
      throw new ArkyError("answer_mismatch", "The code answer names another sign-in session");
    }
    pendingChannels.set(result.session_id, proved);
    return result;
  }

  async function verify(
    params: { space_id: string; session_id?: string; code: string },
    options?: RequestOptions,
  ): Promise<SignInStep> {
    refuseApiToken("Signing in");
    refuseParentCarried("Signing in");
    if ("identity_scope" in params) throw new TypeError("Choose the identity scope when requesting the code");
    if (params.session_id === undefined) requireVisitorSessionCapability();
    const request = signInTarget(params.space_id, params.session_id);
    const lifetime = authority.current();
    const expectedPending = pendingSignIn;
    try {
      const result = await httpClient.post<SignInStep>(
        spacePath(request.space_id, "auth/verify"),
        { session_id: request.session_id, code: params.code },
        options,
      );
      if (authority.current() !== lifetime || pendingSignIn !== expectedPending) throw sessionChanged();
      if (result.type === "pin_needed") return result;
      keepSignedIn(result.token, request.session_id, request.space_id, request.signed_in_with);
      await hydrateSignedInIdentity(options);
      return result;
    } catch (error) {
      if (pendingSignIn?.session_id !== request.session_id) throw error;
      if (isArkyApiError(error) && error.code === "SIGN_IN.CODE_INVALID") {
        if (pendingSignIn) pendingSignIn = { ...pendingSignIn, code_refused: true };
      } else if (isDefiniteRefusal(error)) {
        pendingSignIn = null;
      }
      throw error;
    }
  }

  async function enterPin(
    params: { space_id: string; session_id?: string; pin: string },
    options?: RequestOptions,
  ): Promise<AuthToken> {
    refuseApiToken("Signing in");
    refuseParentCarried("Signing in");
    if ("identity_scope" in params) throw new TypeError("Choose the identity scope when requesting the code");
    if (params.session_id === undefined) requireVisitorSessionCapability();
    const request = signInTarget(params.space_id, params.session_id);
    const lifetime = authority.current();
    const expectedPending = pendingSignIn;
    const token = await httpClient.post<AuthToken>(
      spacePath(request.space_id, "auth/pin"),
      { session_id: request.session_id, pin: params.pin },
      options,
    );
    if (authority.current() !== lifetime || pendingSignIn !== expectedPending) throw sessionChanged();
    keepSignedIn(token, request.session_id, request.space_id, request.signed_in_with);
    await hydrateSignedInIdentity(options);
    return token;
  }

  async function sendLogout(accessToken: string): Promise<boolean> {
    const client = createHttpClient({
      baseUrl: apiUrl,
      forcedHeaders: config.forcedHeaders,
      authStorage: { getTokens: () => ({ access_token: accessToken }) },
      onUnauthorized: () => false,
    });
    return client.post<boolean>("/v1/auth/logout", undefined);
  }

  async function clearPendingMediaOnSignOut(identityIds: (string | null | undefined)[]): Promise<void> {
    if (typeof globalThis.indexedDB === "undefined") return;
    const seen = new Set<string>();
    for (const id of identityIds) {
      if (!id || seen.has(id)) continue;
      seen.add(id);
      await clearPendingMediaCreates(apiUrl, id).catch(() => undefined);
    }
  }

  async function logout(): Promise<ArkyLogoutResult> {
    if (apiToken) return { type: "api_token" };
    refuseParentCarried("Signing out");
    const actingId = authority.actAs();
    anonymousPromise = null;
    pendingSignIn = null;
    authority.reset();
    return lockSession(`${storageKey}:refresh`, async () => {
      const requested = storedSession();
      if (!requested || !authorizationToken(requested)) {
        updateSession(() => null);
        await clearPendingMediaOnSignOut([actingId, requested ? storedIdentityId(requested) : null]);
        return { type: "local_only" };
      }
      const sessionId = storedSessionId(requested);
      const identityId = storedIdentityId(requested);
      try {
        let currentToken = authorizationToken(requested)!;
        let confirmed = false;
        try {
          confirmed = await sendLogout(currentToken);
        } catch (error) {
          if (isArkyApiError(error) && refusedByArky({ status: error.statusCode, data: error.response }) && hasRefreshToken(requested)) {
            const renewed = await refreshWithToken(requested.token.refresh_token);
            currentToken = renewed.access_token;
            confirmed = await sendLogout(currentToken);
          } else {
            throw error;
          }
        }
        updateSession((latest) => (latest && storedSessionId(latest) === sessionId ? null : latest));
        await clearPendingMediaOnSignOut([identityId, actingId]);
        return confirmed ? { type: "revoked", session_id: sessionId } : { type: "unconfirmed", session_id: sessionId };
      } catch {
        updateSession((latest) => (latest && storedSessionId(latest) === sessionId ? null : latest));
        await clearPendingMediaOnSignOut([identityId, actingId]);
        return { type: "unconfirmed", session_id: sessionId };
      }
    });
  }

  function watchOtherTabs(): void {
    if (apiToken || unsubscribeStorage) return;
    if (parent) {
      let seenSessionId = parent.signedIn?.id ?? null;
      unsubscribeStorage = parent.onSignedInChanged((signedIn: CarriedSignIn | null) => {
        const sessionId = signedIn?.id ?? null;
        if (sessionId === seenSessionId) return;
        seenSessionId = sessionId;
        emit();
      });
      return;
    }
    if (!sharedWithOtherTabs || typeof window === "undefined" || typeof window.addEventListener !== "function") return;
    const onStorage = (event: StorageEvent) => {
      if (event.key === storageKey || event.key === null) emit();
    };
    window.addEventListener("storage", onStorage);
    unsubscribeStorage = () => window.removeEventListener("storage", onStorage);
  }

  function onAuthStateChanged(listener: AuthStateListener<ArkySession>): () => void {
    if (apiToken) return () => {};
    listeners.add(listener);
    watchOtherTabs();
    const current = toPublic(storedSession());
    if (current) {
      Promise.resolve()
        .then(() => listener(current))
        .catch(reportListenerFailure);
    }
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) {
        unsubscribeStorage?.();
        unsubscribeStorage = null;
      }
    };
  }

  function carriedSignIn(): CarriedSignIn | null {
    if (apiToken || parent) return null;
    const current = storedSession();
    return current?.type === "signed_in" ? { id: current.token.id, identity_id: current.token.identity_id } : null;
  }

  async function refreshCarried(expected: TokenSet | null): Promise<void> {
    await lockSession(`${storageKey}:refresh`, async () => {
      const current = storedSession();
      if (!expected || !current || current.type !== "signed_in" || current.token.id !== expected.id) {
        throw Object.assign(new ArkyError("session_changed", "The sign-in changed while this request was pending"), {
          statusCode: 401,
        });
      }
      if (current.token.access_token !== expected.access_token) return;
      if (!automaticRefreshPromise) {
        automaticRefreshPromise = refreshWithToken().finally(() => {
          automaticRefreshPromise = null;
        });
      }
      await automaticRefreshPromise;
    });
  }

  const carrier: SessionCarrier = {
    credentials: {
      getTokens() {
        if (apiToken || parent) return null;
        const current = storedSession();
        return current?.type === "signed_in" ? sessionTokens(current) : null;
      },
      refresh: refreshCarried,
    },
    get signedIn(): CarriedSignIn | null {
      return carriedSignIn();
    },
    get sessionStorageUnavailable(): boolean {
      return storageUnavailable;
    },
    onSignedInChanged(listener: (signedIn: CarriedSignIn | null) => void): () => void {
      if (apiToken) return () => {};
      let seen = carriedSignIn()?.id ?? null;
      return onAuthStateChanged(() => {
        const signedIn = carriedSignIn();
        const id = signedIn?.id ?? null;
        if (id === seen) return;
        seen = id;
        listener(signedIn);
      });
    },
  };

  function setActAs(identityId: string | null): void {
    if (identityId === null) {
      authority.setActAs(null);
      liveSocket.notifyAuthChange();
      return;
    }
    if (apiToken) {
      throw new TypeError("Acting for an identity needs a signed-in session, never an API token");
    }
    if (!isSignedIn(storedSession())) {
      throw new ArkyError("no_session", "Acting for an identity needs a signed-in session");
    }
    authority.setActAs(requireId(identityId, "acted-on identity"));
    liveSocket.notifyAuthChange();
  }

  function signInRequestForNewsletter(spaceId: string): { space_id: string; session_id: string; signed_in_with: ProvedChannel } {
    const lifetime = authority.current();
    if (!pendingSignIn || pendingSignIn.lifetime !== lifetime || pendingSignIn.space_id !== requireSpaceId(spaceId)) {
      throw new ArkyError("no_session", "Request a sign-in code first");
    }
    return {
      space_id: pendingSignIn.space_id,
      session_id: pendingSignIn.session_id,
      signed_in_with: pendingSignIn.signed_in_with,
    };
  }

  const spaceApi = createSpaceApi(apiConfig);

  async function setup(params: GetSpaceSetupParams, requestOptions?: RequestOptions): Promise<SpaceSetup> {
    const spaceId = requireSpaceId(params.space_id);
    const lifetime = authority.current();
    const credential = authorizationToken();
    const cached = setupValues.get(spaceId);
    if (cached && cached.credential === credential) return cached.setup;
    const path = spacePath(spaceId, "setup");
    let request = setupRequests.get(spaceId);
    if (!request || request.credential !== credential || request.read.abandoned) {
      const nextRequest: SetupRead = {
        credential,
        read: shareRequest({ method: "GET", url: `${apiUrl}${path}` }, (signal) =>
          httpClient
            .get<SpaceSetup>(path, { ...requestOptions, signal })
            .then((result) => {
              if (authority.current() !== lifetime) throw sessionChanged();
              if (!signal.aborted && setupRequests.get(spaceId) === nextRequest) {
                setupValues.set(spaceId, { credential: authorizationToken(), setup: result });
              }
              return result;
            })
            .finally(() => {
              if (setupRequests.get(spaceId) === nextRequest) setupRequests.delete(spaceId);
            }),
        ),
      };
      request = nextRequest;
      setupRequests.set(spaceId, nextRequest);
    }
    const result = await request.read.join(requestOptions?.signal);
    if (authority.current() !== lifetime) throw sessionChanged();
    return result;
  }

  const visitorDeps = {
    isApiToken: Boolean(apiToken),
    isAuthenticated: () => Boolean(apiToken) || isSignedIn(storedSession()),
    hasSession: () => Boolean(apiToken || authorizationToken()),
    identityId: currentIdentityId,
    storage: () => sessionStorage,
    storageRefused: () => {
      storageUnavailable = true;
    },
    ensureVisitorSession: apiToken ? async () => {} : ensureVisitorSession,
    flows,
    publicHttpClient,
    appOrderToken,
  };

  const visitorCartApi = createVisitorCartApi(apiConfig, visitorDeps);
  const orderTokens = createOrderTokenHelpers(apiConfig, visitorDeps);
  const collectionApi = createCollectionApi(apiConfig);
  async function prepareMediaSession(spaceId: string): Promise<void> {
    if (authorizationToken()) return;
    try {
      await ensureVisitorSession(spaceId, { type: "create_record" });
    } catch (error) {
      if (isArkyApiError(error) && error.statusCode === 403 && error.code === "ANONYMOUS_SESSION.NOT_ALLOWED") {
        await ensureVisitorSession(spaceId, { type: "start_conversation" });
        return;
      }
      throw error;
    }
  }

  const canPrepareSession = !apiToken && !parent;
  const mediaApi = createMediaApi(
    apiConfig,
    apiToken
      ? undefined
      : {
          ...(canPrepareSession ? { prepareSession: prepareMediaSession } : {}),
          identityId: () => currentIdentityId(),
        },
  );

  const collectionRecordApi = createCollectionRecordApi(
    apiConfig,
    apiToken
      ? undefined
      : {
          flows,
          ...(canPrepareSession
            ? { prepareSession: (spaceId: string) => ensureVisitorSession(spaceId, { type: "create_record" }) }
            : {}),
        },
  );

  const supportApi = createSupportApi(
    apiConfig,
    apiToken
      ? undefined
      : {
          flows,
          authority: authority.current,
          onRefused: forgetChangedSetup,
          ...(canPrepareSession
            ? { prepareSession: (spaceId: string) => ensureVisitorSession(spaceId, { type: "start_conversation" }) }
            : {}),
        },
  );

  const actionsApi = createActionsApi(
    apiConfig,
    apiToken
      ? undefined
      : {
          flows,
          hasSession: () => Boolean(authorizationToken()),
          ...(canPrepareSession
            ? { prepareSession: (spaceId: string) => ensureVisitorSession(spaceId, { type: "track_action" }) }
            : {}),
        },
  );

  const contentReadsFor = (spaceId: string): ContentReads => ({
    getRecord(params, options) {
      return collectionRecordApi.get({ space_id: spaceId, id: params.id }, options);
    },
    getRecordByKey(params, options) {
      return collectionRecordApi.getByKey(
        { space_id: spaceId, collection_id: params.collection_id, key: params.key },
        options,
      );
    },
    findCollectionRecords(params, options) {
      const { collection_id, ...rest } = params;
      return collectionApi.findRecords(
        {
          space_id: spaceId,
          id: collection_id,
          ...(rest.identity_id !== undefined
            ? { identity_id: rest.identity_id, identity_key: rest.identity_key }
            : { status: rest.status }),
          limit: rest.limit,
          cursor: rest.cursor,
        },
        options,
      );
    },
    queryRecords(params, options) {
      return collectionRecordApi.find({ space_id: spaceId, ...params }, options);
    },
    findLinkedRecords(params, options) {
      return collectionRecordApi.findLinked({ space_id: spaceId, ...params }, options);
    },
    getMedia(params, options) {
      return mediaApi.get({ space_id: spaceId, id: params.id }, options);
    },
    getMediaByIds(params, options) {
      return mediaApi.findByIds({ space_id: spaceId, ids: params.ids }, options);
    },
  });

  async function requestNewsletterCode(params: StorefrontRequestNewsletterCodeParams): Promise<RequestNewsletterCodeResult> {
    bindSession(params.space_id);
    if (confirmedEmail(params.contact.email) !== null) return { type: "verified" };
    await requestCode({
      space_id: params.space_id,
      channel: { type: "email", email: params.contact.email, language: params.contact.language },
      sms_only: false,
    });
    return { type: "code_sent" };
  }

  async function joinNewsletter(
    params: StorefrontJoinNewsletterParams,
    requestOptions?: RequestOptions,
  ): Promise<JoinFreeSubscriptionResult> {
    bindSession(params.space_id);
    if (params.code !== undefined) {
      const proving = signInRequestForNewsletter(params.space_id).signed_in_with;
      if (proving.type !== "email" || !sameEmail(proving.email, params.email)) {
        throw new SubscriptionJoinError("email_mismatch", "The code was sent to another email address; start again");
      }
      const result = await verify({ space_id: params.space_id, code: params.code });
      if (result.type !== "signed_in") {
        throw new SubscriptionJoinError("sign_in_required", "The email is proven; finish signing in with the PIN first");
      }
    }
    if (confirmedEmail(params.email) === null) {
      throw new SubscriptionJoinError("sign_in_required", "Confirm the email address with its code first");
    }
    return visitorCartApi.joinFreeSubscription(
      {
        space_id: params.space_id,
        sales_channel_id: params.sales_channel_id,
        market_id: params.market_id,
        access_offering_id: params.access_offering_id,
        access_id: params.access_id,
        ...(params.access_plan_id !== undefined ? { access_plan_id: params.access_plan_id } : {}),
        ...(params.price_list_id !== undefined ? { price_list_id: params.price_list_id } : {}),
        language: params.language,
        email: params.email,
      },
      requestOptions,
    );
  }

  function requireSignedInSession(action: string): string | null {
    if (apiToken) return null;
    const current = storedSession();
    if (!current || (current.type !== "signed_in" && current.type !== "parent")) {
      throw new ArkyError("no_session", `${action} requires a signed-in session`);
    }
    return current.type === "signed_in" ? current.token.identity_id : current.identity_id;
  }

  function sameProvedChannel(left: ProvedChannel | undefined, right: ProvedChannel): boolean {
    if (!left || left.type !== right.type) return false;
    return left.type === "email" && right.type === "email"
      ? sameEmail(left.email, right.email)
      : left.type === "phone" && right.type === "phone" && left.number === right.number;
  }

  const getMe = async (options?: RequestOptions): Promise<OwnIdentity | null> => {
    if (apiToken || config.forcedHeaders) return meApi.getMe(options);
    const current = storedSession();
    if (!current || (current.type !== "signed_in" && current.type !== "parent")) return null;
    const actingFor = authority.actAs();
    const expectedIdentityId = actingFor ?? storedIdentityId(current);
    const identity = await meApi.getMe(options);
    if (identity.id !== expectedIdentityId) {
      throw new ArkyError("answer_mismatch", "The identity answer does not match its session");
    }
    if (!actingFor) {
      updateSession((latest) => (latest && storedIdentityId(latest) === identity.id ? { ...latest, identity } : latest));
    }
    return identity;
  };

  const updateMe = async (params: UpdateIdentityMeParams, options?: RequestOptions): Promise<OwnIdentity> => {
    const sessionIdentityId = requireSignedInSession("Updating profile");
    const actingFor = authority.actAs();
    const expectedIdentityId = actingFor ?? sessionIdentityId;
    const identity = await meApi.updateProfile(params, options);
    if (expectedIdentityId !== null) {
      if (identity.id !== expectedIdentityId) {
        throw new ArkyError("answer_mismatch", "The identity answer does not match its session");
      }
      if (actingFor) return identity;
      updateSession((latest) => {
        if (!latest || storedIdentityId(latest) !== expectedIdentityId) return latest;
        if (isStoredIdentity(identity)) return { ...latest, identity };
        if (latest.identity) {
          return { ...latest, identity: { ...latest.identity, ...(identity as Partial<typeof latest.identity>) } };
        }
        return latest;
      });
    }
    return identity;
  };

  const getMeFile = async (params: GetOwnIdentityFileParams, options?: RequestOptions): Promise<PrivateFileLink> => {
    requireSignedInSession("Reading private file");
    return meApi.getFile(params, options);
  };

  const exportMe = async (params: ExportOwnIdentityParams, options?: RequestOptions): Promise<OwnIdentityExport> => {
    requireSignedInSession("Exporting account");
    return meApi.export(params, options);
  };

  const deleteMe = async (requestOptions?: RequestOptions): Promise<Identity> => {
    refuseApiToken("Deleting an identity");
    refuseParentCarried("Deleting the account");
    const current = storedSession();
    if (!isSignedIn(current)) {
      throw new ArkyError("no_session", "Deleting the account needs a signed-in session");
    }
    const actingId = authority.actAs();
    const sessionIdentityId = current ? storedIdentityId(current) : null;
    const identity = await meApi.delete(requestOptions);
    anonymousPromise = null;
    pendingSignIn = null;
    authority.setActAs(null);
    updateSession(() => null);
    await clearPendingMediaOnSignOut([sessionIdentityId, actingId]);
    return identity;
  };

  return bindRequestLifetime(
    {
      carrier,

      get session(): ArkySession | null {
        return toPublic(storedSession());
      },

      get hasSession(): boolean {
        return Boolean(authorizationToken());
      },

      get isAuthenticated(): boolean {
        if (apiToken) return true;
        return isSignedIn(storedSession());
      },

      get actAs(): string | null {
        return authority.actAs();
      },

      setActAs,

      getAccessToken(): string | null {
        return authorizationToken();
      },

      get sessionStorageUnavailable(): boolean {
        return storageUnavailable;
      },

      onAuthStateChanged,

      index: createIndexRegistryApi(httpClient),

      live: {
        subscribe(params: LiveSubscribeParams, options?: LiveSubscribeOptions): () => void {
          return liveSocket.subscribe(params, options);
        },
      },

      me: {
        ...meApi,
        getMe,
        updateProfile: updateMe,
        getFile: getMeFile,
        export: exportMe,
        delete: deleteMe,
      },

      auth: {
        openAnonymous,
        ensureSession: ensureVisitorSession,
        requestCode,
        verify,
        enterPin,
        refresh(params?: RefreshSessionParams): Promise<AuthToken> {
          refuseApiToken("Refreshing a session");
          refuseParentCarried("Refreshing the session");
          const requestedRefreshToken = params?.refresh_token;
          return lockSession(`${storageKey}:refresh`, () => refreshWithToken(requestedRefreshToken));
        },
        getSession(options?: RequestOptions): Promise<Session> {
          return httpClient.get<Session>("/v1/auth/session", options);
        },
        confirmPin(params: EnterOwnPinParams, options?: RequestOptions): Promise<Session> {
          refuseParentCarried("Confirming PIN");
          return httpClient.post<Session>("/v1/auth/pin/confirm", { pin: params.pin }, options);
        },
        setPin(params: EnterOwnPinParams, options?: RequestOptions): Promise<Session> {
          refuseParentCarried("Setting PIN");
          return httpClient.post<Session>("/v1/auth/pin/set", { pin: params.pin }, options);
        },
        changePin(params: ChangeOwnPinParams, options?: RequestOptions): Promise<Session> {
          refuseParentCarried("Changing PIN");
          return httpClient.post<Session>(
            "/v1/auth/pin/change",
            { pin: params.pin, new_pin: params.new_pin },
            options,
          );
        },
        get visitorToken(): string | null {
          const current = storedSession();
          return current && current.type === "anonymous" ? current.session.token : null;
        },
        logout,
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
        channel: {
          async requestCode(params: AddOwnChannelParams, options?: RequestOptions): Promise<ChannelCodeSent> {
            requireSignedInSession("Proving a channel");
            return httpClient.post<ChannelCodeSent>("/v1/auth/channels/code", { channel: params.channel }, options);
          },
          async verify(params: VerifyOwnChannelParams, options?: RequestOptions): Promise<OwnIdentity | null> {
            requireSignedInSession("Proving a channel");
            await httpClient.post<Session>(
              "/v1/auth/channels/verify",
              { channel: params.channel, code: params.code },
              options,
            );
            anonymousPromise = null;
            return apiToken ? meApi.getMe(options) : hydrateSignedInIdentity(options);
          },
          async remove(params: RemoveOwnChannelParams, options?: RequestOptions): Promise<OwnIdentity | null> {
            requireSignedInSession("Removing a channel");
            await httpClient.post<Session>("/v1/auth/channels/remove", { channel: params.channel }, options);
            anonymousPromise = null;
            const current = storedSession();
            if (current?.type === "signed_in" && sameProvedChannel(current.signed_in_with, params.channel)) {
              const actingId = authority.actAs();
              const sessionIdentityId = storedIdentityId(current);
              pendingSignIn = null;
              authority.setActAs(null);
              updateSession(() => null);
              await clearPendingMediaOnSignOut([sessionIdentityId, actingId]);
              return null;
            }
            return apiToken ? meApi.getMe(options) : hydrateSignedInIdentity(options);
          },
        },
      },

      space: {
        ...spaceApi,
        getSetup: setup,
        standardSpaces: createStandardSpaceApi(apiConfig),
        networks: createNetworkSpaceApi(apiConfig),
        delegates: createSpaceDelegatesApi(httpClient),
        country: createCountryApi(apiConfig),
        location: createLocationApi(apiConfig),
        market: createMarketApi(apiConfig),
        salesChannel: createSalesChannelApi(apiConfig),
        paymentOption: createPaymentOptionApi(apiConfig),
        zone: createZoneApi(apiConfig),
        taxCategory: createTaxCategoryApi(apiConfig),
        shippingProfile: createShippingProfileApi(apiConfig),
        shippingMethod: createShippingMethodApi(apiConfig),
        provider: createProviderApi(apiConfig),
        phoneNumber: createPhoneNumberApi(apiConfig),
        simulator: createSpaceSimulatorApi(apiConfig),
        invoiceCounters: createInvoiceCountersApi(apiConfig),
        fiscalDevice: createFiscalDeviceApi(apiConfig),
        auditLog: createAuditLogApi(apiConfig),
        counts: createCountsApi(apiConfig),
        transcription: createTranscriptionApi(apiConfig),
        writtenText: createWrittenTextApi(apiConfig),
      },

      access: createAccessApi(apiConfig),
      parentAccess: createParentAccessApi(apiConfig),
      accessGrant: createAccessGrantApi(apiConfig),
      everyoneAccessGrant: createEveryoneAccessGrantApi(apiConfig),

      content: {
        collection: collectionApi,
        collectionRecord: collectionRecordApi,
        async load(params: LoadSpaceContentParams, options?: RequestOptions): Promise<LoadedContent> {
          const spaceId = requireSpaceId(params.space_id);
          const { space_id: _spaceId, locale, ...contentParams } = params;
          const requestedLocale = locale ?? options?.locale;
          const targetLocale = typeof requestedLocale === "string" ? requestedLocale.trim() : "";
          if (!targetLocale) throw new TypeError("Pass a language or locale when loading content");
          return loadContent(contentReadsFor(spaceId), contentParams, targetLocale, options);
        },
        async loadRecords(params: LoadSpaceContentRecordsParams, options?: RequestOptions) {
          const spaceId = requireSpaceId(params.space_id);
          const requestedLocale = params.locale ?? options?.locale;
          const targetLocale = typeof requestedLocale === "string" ? requestedLocale.trim() : "";
          if (!targetLocale) throw new TypeError("Pass a language or locale when loading records");
          if ("index" in params) {
            const { space_id: _spaceId, locale: _locale, ...rest } = params;
            return loadRecords(contentReadsFor(spaceId), rest, targetLocale, options);
          }
          const { space_id: _spaceId, locale: _locale, collection_id, ...rest } = params;
          if (typeof collection_id !== "string" || !collection_id) {
            throw new TypeError("Pass a collection_id or an index when loading records");
          }
          return loadRecords(
            contentReadsFor(spaceId),
            {
              collection_id,
              ...(rest.identity_id !== undefined
                ? { identity_id: rest.identity_id, identity_key: rest.identity_key }
                : { status: rest.status }),
              limit: rest.limit,
              cursor: rest.cursor,
            },
            targetLocale,
            options,
          );
        },
        async loadLinked(params: LoadSpaceLinkedContentParams, options?: RequestOptions): Promise<LinkedContent> {
          const spaceId = requireSpaceId(params.space_id);
          const requestedLocale = params.locale ?? options?.locale;
          const targetLocale = typeof requestedLocale === "string" ? requestedLocale.trim() : "";
          if (!targetLocale) throw new TypeError("Pass a language or locale when loading linked records");
          return loadLinkedRecords(
            contentReadsFor(spaceId),
            {
              collection_id: params.collection_id,
              link_field_id: params.link_field_id,
              target_ids: params.target_ids,
            },
            targetLocale,
            options,
          );
        },
        async resolveFields(
          params: { space_id: string; fields: CollectionRecordField[]; locale?: string },
          options?: RequestOptions,
        ): Promise<ResolvedContentFields> {
          const spaceId = requireSpaceId(params.space_id);
          const requestedLocale = params.locale ?? options?.locale;
          const targetLocale = typeof requestedLocale === "string" ? requestedLocale.trim() : "";
          if (!targetLocale) throw new TypeError("Pass a language or locale when resolving content fields");
          return resolveFields(contentReadsFor(spaceId), params.fields, targetLocale, options);
        },
      },

      media: mediaApi,

      identities: {
        ...createIdentitiesApi(apiConfig),
        verifyRecovery: createIdentityRecoveryApi(publicHttpClient).verify,
        messageSuppression: createMessageSuppressionApi(apiConfig),
      },

      companies: {
        ...createCompanyApi(apiConfig),
        location: createCompanyLocationApi(apiConfig),
        grants: createCompanyGrantApi(apiConfig),
      },

      commerce: {
        catalog: createCatalogApi(httpClient),
        accessOffering: createAccessOfferingApi(apiConfig),
        product: createProductApi(apiConfig),
        productVariant: createProductVariantApi(apiConfig),
        bookingService: createBookingServiceApi(apiConfig),
        bookingResource: createBookingResourceApi(apiConfig),
        bookingOffering: createBookingOfferingApi(apiConfig),
        priceList: createPriceListApi(apiConfig),
        price: createPriceApi(apiConfig),
        cart: visitorCartApi,
        order: {
          ...createOrderApi(apiConfig, publicHttpClient),
          fiscalReceipt: createFiscalReceiptApi(apiConfig),
          fromLink: orderTokens.fromLink,
          retainedToken: orderTokens.retainedToken,
        },
        orderInvoice: createOrderInvoiceApi(apiConfig),
        payment: createPaymentApi(apiConfig),
        paymentRefund: createPaymentRefundApi(apiConfig),
        savedCard: createSavedCardApi(apiConfig),
        subscription: createSubscriptionApi(apiConfig),
        promotion: createPromotionApi(apiConfig),
        promotionCode: createPromotionCodeApi(apiConfig),
        inventoryItem: createInventoryItemApi(apiConfig),
        inventoryLevel: createInventoryLevelApi(apiConfig),
        inventoryUnit: createInventoryUnitApi(apiConfig),
        inventoryMovement: createInventoryMovementApi(apiConfig),
        fulfillment: createFulfillmentApi(apiConfig),
        minimumProgress: createMinimumProgressApi(apiConfig),
        return: createReturnApi(apiConfig),
        rental: createRentalApi(apiConfig),
        library: createLibraryApi(apiConfig),
      },

      support: supportApi,

      notification: {
        message: createMessageApi(apiConfig),
        emailAddress: createEmailAddressApi(apiConfig),
      },

      automation: createAutomationApi(apiConfig, publicHttpClient),
      jobs: createJobsApi(apiConfig),
      newsletter: {
        requestCode: requestNewsletterCode,
        join: joinNewsletter,
      },
      experiments: createExperimentsApi(apiConfig),
      actions: actionsApi,
      pageViews: createPageViewsApi(apiConfig),
      layout: createLayoutApi(apiConfig),
      platform: createPlatformApi(apiConfig),
    },
    authority.current,
    () => binding !== undefined,
  );
}

type SameType<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

type ArkyArguments<Args extends readonly unknown[]> = {
  [Index in keyof Args]: SameType<Args[Index], RequestOptions | undefined> extends true ? AdminRequestOptions | undefined : Args[Index];
};

type ArkySurface<Surface> = {
  [Name in keyof Surface]: Surface[Name] extends (...args: infer Args) => infer Answer
    ? (...args: ArkyArguments<Args>) => Answer
    : Surface[Name] extends object
      ? ArkySurface<Surface[Name]>
      : Surface[Name];
};

type ArkyCartApi = Omit<
  ArkySurface<VisitorCartApi>,
  | "get"
  | "create"
  | "update"
  | "addLine"
  | "removeLine"
  | "clear"
  | "selectShippingMethod"
  | "setFutureDeliveries"
  | "quoteFutureDeliveries"
  | "quote"
  | "checkout"
  | "review"
  | "issueCode"
> & {
  get: {
    (params: StorefrontGetCartParams & { token: string | null }, options?: AdminRequestOptions): Promise<StorefrontCart>;
    (params: GetCartParams, options?: AdminRequestOptions): Promise<Cart>;
  };
  create: {
    (params: CreateCartParams, options?: AdminRequestOptions): Promise<CreatedCart>;
    (params: StorefrontCreateCartParams, options?: AdminRequestOptions): Promise<StorefrontCreatedCart>;
  };
  update: {
    (
      params: StorefrontUpdateCartParams & ({ token: string | null } | { market_id: string }),
      options?: AdminRequestOptions,
    ): Promise<StorefrontCart>;
    (params: UpdateCartParams, options?: AdminRequestOptions): Promise<Cart>;
  };
  addLine: {
    (
      params: StorefrontAddCartLineParams & ({ token: string | null } | { market_id: string }),
      options?: AdminRequestOptions,
    ): Promise<StorefrontCart>;
    (params: AddCartLineParams, options?: AdminRequestOptions): Promise<Cart>;
  };
  removeLine: {
    (
      params: StorefrontRemoveCartLineParams & ({ token: string | null } | { market_id: string }),
      options?: AdminRequestOptions,
    ): Promise<StorefrontCart>;
    (params: RemoveCartLineParams, options?: AdminRequestOptions): Promise<Cart>;
  };
  clear: {
    (
      params: StorefrontClearCartParams & ({ token: string | null } | { market_id: string }),
      options?: AdminRequestOptions,
    ): Promise<StorefrontCart>;
    (params: ClearCartParams, options?: AdminRequestOptions): Promise<Cart>;
  };
  selectShippingMethod: {
    (
      params: StorefrontSelectCartShippingMethodParams & ({ token: string | null } | { market_id: string }),
      options?: AdminRequestOptions,
    ): Promise<StorefrontCart>;
    (params: SelectCartShippingMethodParams, options?: AdminRequestOptions): Promise<Cart>;
  };
  setFutureDeliveries: {
    (params: SetCartFutureDeliveriesParams, options?: AdminRequestOptions): Promise<Cart>;
    (params: StorefrontSetCartFutureDeliveriesParams, options?: AdminRequestOptions): Promise<StorefrontCart>;
  };
  quoteFutureDeliveries: {
    (params: QuoteCartFutureDeliveriesParams, options?: AdminRequestOptions): Promise<SubscriptionDeliveryOffers[]>;
    (
      params: StorefrontQuoteCartFutureDeliveriesParams,
      options?: AdminRequestOptions,
    ): Promise<SubscriptionDeliveryOffers[]>;
  };
  quote: {
    (params: QuoteCartParams, options?: AdminRequestOptions): Promise<CartQuote>;
    (params: StorefrontQuoteCartParams, options?: AdminRequestOptions): Promise<StorefrontCartQuote>;
  };
  checkout: {
    (params: CheckoutCartParams, options?: AdminRequestOptions): Promise<CheckoutAcceptance>;
    (params: StorefrontCheckoutCartRequest, options?: AdminRequestOptions): Promise<StorefrontCheckoutAcceptance>;
  };
  review: {
    (params: ReviewCartParams, options?: AdminRequestOptions): Promise<CartReview>;
    (params: StorefrontReviewCartParams, options?: AdminRequestOptions): Promise<CartReview>;
  };
  issueCode: {
    (params: IssueCartCodeParams, options?: AdminRequestOptions): Promise<CartConfirmation>;
    (params: StorefrontIssueCartCodeParams, options?: AdminRequestOptions): Promise<CartConfirmation>;
  };
};

type ArkyLibraryApi = Omit<ArkySurface<ReturnType<typeof createArkyCore>["commerce"]["library"]>, "findFiles"> & {
  findFiles: {
    (params: DigitalLibraryFilesFindParams, options?: AdminRequestOptions): Promise<PaginatedResponse<DigitalLibraryFileCandidate>>;
    (params: FindDigitalLibraryFilesParams, options?: AdminRequestOptions): Promise<PaginatedResponse<DigitalLibraryFile>>;
  };
};

type ArkySupportApi = Omit<ArkySurface<ReturnType<typeof createArkyCore>["support"]>, "inboxConversation"> & {
  inboxConversation: Omit<
    ArkySurface<ReturnType<typeof createArkyCore>["support"]["inboxConversation"]>,
    "get" | "markRead"
  > & {
    get: {
      (params: StorefrontGetInboxConversationParams, options?: AdminRequestOptions): Promise<StorefrontInboxConversation>;
      (params: GetInboxConversationParams, options?: AdminRequestOptions): Promise<InboxConversation>;
    };
    markRead: {
      (params: { space_id: string; id: string; sequence: number }, options?: AdminRequestOptions): Promise<StorefrontInboxConversation>;
      (params: MarkInboxConversationReadParams, options?: AdminRequestOptions): Promise<InboxConversation>;
    };
  };
};

type ArkyAutomationApi = Omit<ArkySurface<ReturnType<typeof createArkyCore>["automation"]>, "test"> & {
  test: {
    (params: TestAutomationNodeParams, options?: AdminRequestOptions): Promise<Message>;
    (params: TestAutomationFunctionParams, options?: AdminRequestOptions): Promise<FunctionRunResult>;
  };
};

export type ArkyClient = Omit<ArkySurface<ReturnType<typeof createArkyCore>>, "commerce" | "support" | "automation"> & {
  commerce: Omit<ArkySurface<ReturnType<typeof createArkyCore>["commerce"]>, "cart" | "library"> & {
    cart: ArkyCartApi;
    library: ArkyLibraryApi;
  };
  support: ArkySupportApi;
  automation: ArkyAutomationApi;
};

export type Arky = ArkyClient;

export function createArky(config?: CreateArkyConfig): ArkyClient {
  return createArkyCore(config) as ArkyClient;
}

function unauthenticatedHttp(apiUrl?: string) {
  return createHttpClient({
    baseUrl: normalizeApiUrl(apiUrl),
    authStorage: { getTokens: () => null },
    onUnauthorized: () => false,
  });
}

export function resolveSpace(params: ResolveSpaceParams & { apiUrl?: string }, options?: RequestOptions): Promise<SpaceListing> {
  const domain = params.domain.trim();
  if (!domain) throw new TypeError("Resolving a space needs the domain it is served on");
  return unauthenticatedHttp(params.apiUrl).get<SpaceListing>("/v1/resolve", { ...options, params: { domain } });
}

export function getSpaceSetup(
  params: GetSpaceSetupParams & { apiUrl?: string },
  options?: RequestOptions,
): Promise<SpaceSetup> {
  return unauthenticatedHttp(params.apiUrl).get<SpaceSetup>(spacePath(params.space_id, "setup"), options);
}

export function getSpaceListing(
  params: GetSpaceListingParams & { apiUrl?: string },
  options?: RequestOptions,
): Promise<SpaceListing> {
  return unauthenticatedHttp(params.apiUrl).get<SpaceListing>(spacePath(params.space_id, "listing"), options);
}

export function getChildSpaceByKey(
  params: GetSpaceChildByKeyParams & { apiUrl?: string },
  options?: RequestOptions,
): Promise<SpaceListing> {
  const key = params.key.trim();
  if (!key) throw new TypeError("Reading a child space by key needs its key");
  return unauthenticatedHttp(params.apiUrl).get<SpaceListing>(
    spacePath(params.space_id, `children/by-key/${segment(key)}`),
    options,
  );
}

export { createOrderToken, isOrderToken, retainOrderToken, replaceOrderToken, readOrderToken } from "./utils/orderToken";
