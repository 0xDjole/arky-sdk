import { ArkyApiError, ArkyError, isArkyApiError } from "./types/apiError";
import { requireId } from "./utils/ids";
import { isDefiniteRefusal } from "./utils/durableRequest";
import { isOrderToken } from "./utils/orderToken";
import { createAdminSessionState } from "./services/adminSession";
import { exclusive } from "./services/sessionLock";
import { shareRequest, type SharedRequest } from "./services/sharedRequest";
import { createHttpClient, refusedByArky } from "./services/createHttpClient";
import { durableCreateKey, runDurableCreate } from "./services/durableCreate";
import type { AuthStorage, HttpClientConfig, RequestContextOverride } from "./types/httpClient";
import type { AdminRequestOptions, RequestOptions } from "./types/api";
import type {
  AdminSessionInternal,
  AdminSessionUpdater,
  ApiConfig,
  StorefrontApiConfig,
  StorefrontFlowContext,
} from "./services/clientTypes";
import {
  PackageJoinError,
  type JoinFreePackageResult,
  type JoinNewsletterParams,
  type RequestNewsletterCodeParams,
  type RequestNewsletterCodeResult,
} from "./types/packageJoin";
import type {
  AddOwnChannelParams,
  StorefrontMe,
  OwnChannelParams,
  RemoveOwnChannelParams,
  UpdateIdentityMeParams,
  VerifyOwnChannelParams,
} from "./types/user";
import type {
  AnonymousSession,
  AuthToken,
  ChannelCodeSent,
  ChallengeChannel,
  ProvedChannel,
  SignInCodeSent,
  SignInStep,
} from "./types/session";
import {
  hasRefreshToken,
  parseStoredSession,
  publicSession,
  sameEmail,
  sessionTokens,
  storedIdentityId,
  storedSessionId,
  storedSessionOf,
  storedSessionText,
  storefrontSessionStorageKey,
  type StoredSession,
  type StorefrontSession,
} from "./services/storefrontSessions";
import { CartError } from "./types/cartSelection";
import type {
  GetStorefrontTenantByKeyParams,
  StorefrontMarket,
  StorefrontNetworkTenant,
  StorefrontSetup,
} from "./types/storefront";
import type { EmailContact } from "./types/common";
import { createIdentityMeApi } from "./api/identityMe";
import { createActionsApi } from "./api/actions";
import { createAuditLogApi } from "./api/auditLog";
import { createCountsApi } from "./api/counts";
import { createAuthApi } from "./api/auth";
import { createBookingOfferingApi, createBookingResourceApi, createBookingServiceApi, createNetworkBookingResourceApi } from "./api/booking";
import { createBroadcastApi, createStorefrontBroadcastApi } from "./api/broadcast";
import { createCartApi } from "./api/cart";
import { createCategoryApi, createNetworkCategoryApi, createTenantNetworkCategoryApi } from "./api/category";
import {
  createCompanyApi,
  createCompanyLocationApi,
  createCompanyIdentityRolesApi,
  createCompanyRoleApi,
} from "./api/company";
import { createCollectionApi, createEntryApi } from "./api/content";
import { createIdentitiesApi } from "./api/identities";
import { createDigitalAssetApi } from "./api/digitalAsset";
import { createExperimentsApi } from "./api/experiments";
import { createFormsApi } from "./api/forms";
import {
  createFulfillmentApi,
  createFulfillmentJobApi,
  createFulfillmentRoutingApi,
  createMinimumProgressApi,
} from "./api/fulfillment";
import { createInventoryItemApi } from "./api/inventoryItem";
import { createInventoryLevelApi } from "./api/inventoryLevel";
import { createInventoryMovementApi } from "./api/inventoryMovement";
import { createInventoryUnitApi } from "./api/inventoryUnit";
import { createLayoutApi } from "./api/layout";
import { createCountryApi, createLocationApi } from "./api/location";
import { createMarketApi } from "./api/market";
import { createMediaApi } from "./api/media";
import {
  createCompanyNoteApi,
  createUserNoteApi,
  createFormSubmissionNoteApi,
  createOrderNoteApi,
} from "./api/note";
import {
  createEmailAddressApi,
  createEmailLayoutApi,
  createNetworkMessageRuleApi,
  createOutgoingMessageApi,
  createTenantMessageRuleApi,
  createTenantResendEventApi,
} from "./api/notification";
import { createOrderApi } from "./api/order";
import { createInvoiceApi, createInvoiceNumbersApi, createTenantInvoicingApi, createTenantSellerApi } from "./api/invoice";
import { createFiscalDeviceApi } from "./api/fiscalDevice";
import { createFiscalReceiptApi } from "./api/fiscalReceipt";
import { createPackageAccessApi, createPackageApi, createPackageItemApi, createPackageItemPriceApi } from "./api/package";
import { createPackageMemberApi, createPackageOfferingApi } from "./api/packageMember";
import { createPaymentApi, createPaymentProviderEventApi } from "./api/payment";
import { createPaymentMethodApi } from "./api/paymentMethod";
import { createPaymentOptionApi } from "./api/paymentOption";
import { createPhoneNumberApi } from "./api/phoneNumber";
import { createNetworkApi } from "./api/network";
import { createPlatformApi } from "./api/platform";
import { createProductApi, createProductVariantApi } from "./api/product";
import { createPromotionApi, createPromotionCodeApi } from "./api/promotion";
import { createRentalApi } from "./api/rental";
import { createReturnApi } from "./api/return";
import { createSalesChannelApi } from "./api/salesChannel";
import { createShippingMethodApi } from "./api/shippingMethod";
import { createShippingProfileApi } from "./api/shippingProfile";
import { createTenantSimulatorApi } from "./api/simulator";
import { createTenantApi, createTenantOpenApi } from "./api/tenant";
import { createTenantProviderApi } from "./api/tenantProvider";
import { createAssistantIdentityRolesApi, createNetworkRoleOfTenantApi, createTenantRoleApi } from "./api/tenantRole";
import { createSuppressionApi } from "./api/suppression";
import {
  createStorefrontApi,
  type AnonymousAction,
  type EnterStorefrontSignInPinParams,
  type IdentitySessionUpdater,
  type RequestStorefrontSignInCodeParams,
  type VerifyStorefrontSignInCodeParams,
} from "./api/storefront";
import { createStorefrontPageViewsApi } from "./api/pageViews";
import { createAdminSupportApi, createStorefrontSupportApi } from "./api/support";
import { createTranscriptionApi, createWrittenTextApi } from "./api/transcription";
import { createTaxCategoryApi } from "./api/taxCategory";
import { createZoneApi } from "./api/zone";
import { isValidKey } from "./utils/keyValidation";
import { createDelegatesApi, createNetworkDelegatesApi, createTenantDelegatesApi } from "./api/delegates";
import type { NetworkIdentityClient } from "./networkIdentity";
import type { NetworkIdentitySignedIn } from "./types/networkIdentity";

export * from "./types";
export type { AdminLogoutResult } from "./services/adminSession";
export type { RecordNoteApi } from "./api/note";
export type { FindAdminRentalReturnOptionsParams } from "./api/return";
export { COMMON_USER_ACTION_KEYS } from "./api/storefront";
export type {
  AnonymousAction,
  CommonUserActionKey,
  EnterStorefrontSignInPinParams,
  OrderFromLink,
  OrderFromLinkParams,
  RequestStorefrontSignInCodeParams,
  StorefrontCheckoutCartRequest,
  VerifyStorefrontSignInCodeParams,
} from "./api/storefront";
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
export type { PaymentAmounts, PaymentRefundView } from "./utils/paymentAmounts";
export {
  blockContent,
  collectBlockReferences,
  findBlock,
  formatBlockValue,
  getBlockContentValue,
  getBlockLabel,
  getBlockTextValue,
  getBlockValue,
  getBlockValues,
  getImageUrl,
  selectLocalizedText,
} from "./utils/blocks";
export type { BlockReferences } from "./utils/blocks";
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
export { buildFormAnswers, formValuesFromAnswers } from "./utils/formAnswers";
export { mountCheckoutAction, mountPaymentMethodSetup } from "./checkout";
export { isSimulatedPayment, simulatePayment } from "./paymentSimulator";
export type { PaymentSimulation, SimulatePaymentOptions, SimulatePaymentParams } from "./paymentSimulator";
export { CheckoutFlowError, initialize } from "./storefrontStore";
export type * from "./storefrontStore";
export { createNetworkIdentity } from "./networkIdentity";
export type { NetworkIdentityClient } from "./networkIdentity";

export const SDK_VERSION = "0.26.154";

export interface AdminSession {
  id: string;
  signed_in_with?: ProvedChannel;
}

export type StorefrontLogoutResult =
  | { type: "revoked"; session_id: string }
  | { type: "unconfirmed"; session_id: string }
  | { type: "local_only" };

export type { StorefrontSession } from "./services/storefrontSessions";

export type AuthStateListener<T> = (session: T | null) => void;

function reportListenerFailure(error: unknown): void {
  console.error("An Arky auth state listener failed", error);
}

export interface CreateAdminConfig {
  apiUrl: string;
  apiToken?: string;
  refreshPath?: string | (() => string);
  forcedHeaders?: HttpClientConfig["forcedHeaders"];
  onUnauthorized?: HttpClientConfig["onUnauthorized"];
}

function validateApiToken(apiToken: string): string {
  const message = "A valid Arky API token is required";
  if (typeof apiToken !== "string") throw new TypeError(message);
  const token = apiToken.trim();
  if (!token || /\s/.test(token)) throw new TypeError(message);
  return token;
}

function createAdminClient(config: CreateAdminConfig) {
  const apiToken = config.apiToken === undefined ? null : validateApiToken(config.apiToken);
  const apiUrl = config.apiUrl.replace(/\/+$/, "");
  const sessionState = createAdminSessionState(apiUrl, config.refreshPath);
  const readAdminSession = sessionState.read;
  const writeAdminSession = sessionState.write;
  let actingFor: string | null = null;
  let unsubscribeStorage: (() => void) | null = null;
  const listeners = new Set<AuthStateListener<AdminSession>>();

  function toPublic(session: AdminSessionInternal | null): AdminSession | null {
    return session ? { id: session.id, signed_in_with: session.signed_in_with } : null;
  }

  function emit(): void {
    const current = toPublic(readAdminSession());
    for (const listener of listeners) {
      Promise.resolve()
        .then(() => listener(current))
        .catch(reportListenerFailure);
    }
  }

  const updateSession: AdminSessionUpdater = (updater) => {
    if (apiToken) return;
    writeAdminSession(updater(readAdminSession()));
    emit();
  };

  const authStorage: AuthStorage = apiToken
    ? { getTokens: () => ({ access_token: apiToken }) }
    : {
        getTokens() {
          const session = readAdminSession();
          if (!session) return null;
          return {
            id: session.id,
            access_token: session.access_token,
            refresh_token: session.refresh_token,
          };
        },
      };

  const httpClient = createHttpClient({
    baseUrl: apiUrl,
    forcedHeaders: config.forcedHeaders,
    refreshCredentials: apiToken ? undefined : sessionState.refresh,
    onUnauthorized: apiToken ? () => false : config.onUnauthorized,
    actAs: () => actingFor,
    authStorage,
  });

  const apiConfig: ApiConfig = { httpClient, baseUrl: apiUrl, authStorage };
  const authHttpClient = createHttpClient({
    baseUrl: apiUrl,
    authStorage: { getTokens: () => null },
    onUnauthorized: () => false,
  });

  const supportApi = createAdminSupportApi(apiConfig);

  return {
    me: createIdentityMeApi(apiConfig),
    delegates: createNetworkDelegatesApi(httpClient),
    auth: createAuthApi({ ...apiConfig, httpClient: authHttpClient }, httpClient, updateSession, sessionState.refreshExplicit),
    platform: createPlatformApi(apiConfig),
    network: {
      ...createNetworkApi(apiConfig),
      category: createNetworkCategoryApi(apiConfig),
      messageRule: createNetworkMessageRuleApi(apiConfig),
      bookingResource: createNetworkBookingResourceApi(apiConfig),
    },
    tenant: {
      ...createTenantApi(apiConfig),
      ...createTenantOpenApi(authHttpClient, updateSession),
      delegates: createTenantDelegatesApi(httpClient),
      networkCategory: createTenantNetworkCategoryApi(apiConfig),
      country: createCountryApi(apiConfig),
      role: createTenantRoleApi(apiConfig),
      networkRole: createNetworkRoleOfTenantApi(apiConfig),
      assistantIdentityRoles: createAssistantIdentityRolesApi(apiConfig),
      location: createLocationApi(apiConfig),
      market: createMarketApi(apiConfig),
      salesChannel: createSalesChannelApi(apiConfig),
      provider: createTenantProviderApi(apiConfig),
      phoneNumber: createPhoneNumberApi(apiConfig),
      auditLog: createAuditLogApi(apiConfig),
      paymentOption: createPaymentOptionApi(apiConfig),
      simulator: createTenantSimulatorApi(apiConfig),
      zone: createZoneApi(apiConfig),
      taxCategory: createTaxCategoryApi(apiConfig),
      shippingProfile: createShippingProfileApi(apiConfig),
      shippingMethod: createShippingMethodApi(apiConfig),
      seller: createTenantSellerApi(apiConfig),
      invoicing: createTenantInvoicingApi(apiConfig),
      invoiceNumbers: createInvoiceNumbersApi(apiConfig),
      fiscalDevice: createFiscalDeviceApi(apiConfig),
    },
    notification: {
      messageRule: createTenantMessageRuleApi(apiConfig),
      providerEvent: createPaymentProviderEventApi(apiConfig),
      outgoingMessage: createOutgoingMessageApi(apiConfig),
      layout: createEmailLayoutApi(apiConfig),
      emailAddress: createEmailAddressApi(apiConfig),
      resendEvent: createTenantResendEventApi(apiConfig),
    },
    broadcast: createBroadcastApi(apiConfig),
    support: supportApi,
    transcription: createTranscriptionApi(apiConfig),
    writtenText: createWrittenTextApi(apiConfig),
    media: createMediaApi(apiConfig),
    category: createCategoryApi(apiConfig),
    layout: createLayoutApi(apiConfig),
    content: {
      collection: createCollectionApi(apiConfig),
      entry: createEntryApi(apiConfig),
    },
    forms: {
      ...createFormsApi(apiConfig),
      notes: createFormSubmissionNoteApi(apiConfig),
    },
    companies: {
      ...createCompanyApi(apiConfig),
      location: createCompanyLocationApi(apiConfig),
      role: createCompanyRoleApi(apiConfig),
      identityRoles: createCompanyIdentityRolesApi(apiConfig),
      notes: createCompanyNoteApi(apiConfig),
    },
    identities: {
      ...createIdentitiesApi(apiConfig),
      suppression: createSuppressionApi(apiConfig),
      notes: createUserNoteApi(apiConfig),
    },
    actions: createActionsApi(apiConfig),
    experiments: createExperimentsApi(apiConfig),
    counts: createCountsApi(apiConfig),
    eshop: {
      product: createProductApi(apiConfig),
      productVariant: createProductVariantApi(apiConfig),
      digitalAsset: createDigitalAssetApi(apiConfig),
      bookingService: createBookingServiceApi(apiConfig),
      bookingResource: createBookingResourceApi(apiConfig),
      bookingOffering: createBookingOfferingApi(apiConfig),
      package: createPackageApi(apiConfig),
      packageItem: createPackageItemApi(apiConfig),
      packageItemPrice: createPackageItemPriceApi(apiConfig),
      packageAccess: createPackageAccessApi(apiConfig),
      packageOffering: createPackageOfferingApi(apiConfig),
      packageMember: createPackageMemberApi(apiConfig),
      promotion: createPromotionApi(apiConfig),
      promotionCode: createPromotionCodeApi(apiConfig),
      paymentMethod: createPaymentMethodApi(apiConfig),
      payment: createPaymentApi(apiConfig),
      cart: createCartApi(apiConfig),
      order: {
        ...createOrderApi(apiConfig),
        notes: createOrderNoteApi(apiConfig),
        invoice: createInvoiceApi(apiConfig),
        fiscalReceipt: createFiscalReceiptApi(apiConfig),
      },
      inventoryItem: createInventoryItemApi(apiConfig),
      inventoryLevel: createInventoryLevelApi(apiConfig),
      inventoryUnit: createInventoryUnitApi(apiConfig),
      inventoryMovement: createInventoryMovementApi(apiConfig),
      fulfillmentRouting: createFulfillmentRoutingApi(apiConfig),
      fulfillmentJob: createFulfillmentJobApi(apiConfig),
      fulfillment: createFulfillmentApi(apiConfig),
      minimumProgress: createMinimumProgressApi(apiConfig),
      return: createReturnApi(apiConfig),
      rental: createRentalApi(apiConfig),
    },

    get session(): AdminSession | null {
      if (apiToken) return null;
      return toPublic(readAdminSession());
    },

    get actAs(): string | null {
      return actingFor;
    },

    setActAs(identityId: string | null): void {
      if (identityId === null) {
        actingFor = null;
        return;
      }
      if (apiToken) throw new TypeError("Acting for an identity needs a signed-in session, never an API token");
      actingFor = requireId(identityId, "acted-on identity");
    },

    getAccessToken(): string | null {
      if (apiToken) return apiToken;
      return readAdminSession()?.access_token ?? null;
    },

    get isAuthenticated(): boolean {
      if (apiToken) return true;
      return readAdminSession() !== null;
    },

    get sessionStorageUnavailable(): boolean {
      return sessionState.isStorageUnavailable();
    },

    onAuthStateChanged(listener: AuthStateListener<AdminSession>): () => void {
      if (apiToken) return () => {};
      listeners.add(listener);
      if (!unsubscribeStorage) unsubscribeStorage = sessionState.subscribe(emit);
      const current = toPublic(readAdminSession());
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
    },

    async logout(): Promise<import("./services/adminSession").AdminLogoutResult> {
      if (apiToken) return { type: "api_token" };
      actingFor = null;
      const result = await sessionState.logout();
      emit();
      return result;
    },
  };
}

type SameType<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

type AdminArguments<Args extends readonly unknown[]> = {
  [Index in keyof Args]: SameType<Args[Index], RequestOptions | undefined> extends true ? AdminRequestOptions | undefined : Args[Index];
};

type AdminSurface<Surface> = {
  [Name in keyof Surface]: Surface[Name] extends (...args: infer Args) => infer Answer
    ? (...args: AdminArguments<Args>) => Answer
    : Surface[Name] extends object
      ? AdminSurface<Surface[Name]>
      : Surface[Name];
};

export type AdminClient = AdminSurface<ReturnType<typeof createAdminClient>>;

export function createAdmin(config: CreateAdminConfig): AdminClient {
  return createAdminClient(config);
}

export interface StorefrontSessionStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface StorefrontContext {
  locale?: string;
  market?: string;
}

export interface StorefrontIdentity {
  tenantId: string;
  salesChannelId: string;
}

export interface StorefrontOptions extends StorefrontContext {
  apiUrl?: string;
  sessionStorage?: StorefrontSessionStorage;
  networkIdentity?: NetworkIdentityClient;
  createSessionId: () => string;
  createId: () => string;
  createOrderToken: () => string;
}

export const DEFAULT_STOREFRONT_API_URL = "https://api.arky.io";

type DefaultSessionStorage =
  | { type: "none" }
  | { type: "refused" }
  | { type: "available"; storage: StorefrontSessionStorage };

interface SetupRead {
  credential: string | null;
  read: SharedRequest<StorefrontSetup>;
}

interface MarketRead {
  credential: string | null;
  read: Promise<StorefrontMarket>;
}

function defaultStorefrontSessionStorage(): DefaultSessionStorage {
  if (typeof window === "undefined") return { type: "none" };
  try {
    return { type: "available", storage: window.localStorage };
  } catch {
    return { type: "refused" };
  }
}

function normalizeStorefrontApiUrl(value: string | undefined): string {
  const input = value?.trim() || DEFAULT_STOREFRONT_API_URL;
  let parsed: URL;
  try {
    parsed = new URL(input);
  } catch {
    throw new TypeError("Storefront apiUrl must be a valid HTTP(S) URL");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new TypeError("Storefront apiUrl must use HTTP or HTTPS");
  }
  return input.replace(/\/+$/, "");
}

function contextKey(value: string | undefined, label: string): string {
  const key = value?.trim() ?? "";
  if (key && !isValidKey(key)) throw new TypeError(`The ${label} must be a valid exact key`);
  return key;
}

function requireIdFactories(options: StorefrontOptions | undefined): StorefrontOptions {
  if (
    typeof options?.createSessionId !== "function" ||
    typeof options.createId !== "function" ||
    typeof options.createOrderToken !== "function"
  ) {
    throw new TypeError(
      "A storefront needs createSessionId, createId and createOrderToken: the app picks every id and order token",
    );
  }
  return options;
}

function createStorefrontClientCore(identity: StorefrontIdentity, suppliedOptions: StorefrontOptions) {
  const tenantId = requireId(identity?.tenantId, "tenant");
  const salesChannelId = requireId(identity?.salesChannelId, "sales channel");
  const options = requireIdFactories(suppliedOptions);
  const network = options.networkIdentity ?? null;
  const apiUrl = normalizeStorefrontApiUrl(options.apiUrl);
  let locale = options.locale?.trim() ?? "";
  let market = contextKey(options.market, "market");
  const listeners = new Set<AuthStateListener<StorefrontSession>>();
  let automaticRefreshPromise: Promise<AuthToken> | null = null;
  let anonymousPromise: Promise<AnonymousSession> | null = null;
  let pendingSignIn: { session_id: string; signed_in_with: ProvedChannel; channel: ChallengeChannel; code_refused: boolean } | null = null;
  let setupRequest: SetupRead | null = null;
  let setupValue: { credential: string | null; setup: StorefrontSetup } | null = null;
  const explicitSessionStorage = options.sessionStorage;
  const defaultSessionStorage: DefaultSessionStorage = explicitSessionStorage
    ? { type: "none" }
    : defaultStorefrontSessionStorage();
  const sessionStorage: StorefrontSessionStorage | null =
    explicitSessionStorage ?? (defaultSessionStorage.type === "available" ? defaultSessionStorage.storage : null);
  const sharedWithOtherTabs = !explicitSessionStorage && defaultSessionStorage.type === "available";
  let storageUnavailable = defaultSessionStorage.type === "refused";
  const canCreateVisitorSession = typeof window !== "undefined" || Boolean(explicitSessionStorage);
  const storageKey = storefrontSessionStorageKey(apiUrl, tenantId, salesChannelId);
  let memorySession: StoredSession | null = null;
  let networkView: StoredSession | null = null;
  let actingFor: string | null = null;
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

  function networkSession(client: NetworkIdentityClient): StoredSession | null {
    const signedIn = client.session;
    if (!signedIn) {
      networkView = null;
      return null;
    }
    if (
      networkView?.type !== "network" ||
      networkView.session_id !== signedIn.id ||
      networkView.identity_id !== signedIn.identity_id
    ) {
      networkView = { type: "network", session_id: signedIn.id, identity_id: signedIn.identity_id, identity: null };
    }
    return networkView;
  }

  function storedSession(): StoredSession | null {
    if (network) return networkSession(network);
    const read = readStoredText();
    if (read.type === "refused") return memorySession;
    memorySession = parseStoredSession(read.value);
    return memorySession;
  }

  function authorizationToken(current: StoredSession | null = storedSession()): string | null {
    if (network) return network.credentials.getTokens()?.access_token ?? null;
    return current ? sessionTokens(current)?.access_token ?? null : null;
  }

  function writeSession(next: StoredSession | null): void {
    if (network) {
      networkView = next?.type === "network" ? next : null;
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

  function toPublic(value: StoredSession | null): StorefrontSession | null {
    return value ? publicSession(value) : null;
  }

  function emit(): void {
    const current = toPublic(storedSession());
    for (const listener of listeners) {
      Promise.resolve()
        .then(() => listener(current))
        .catch(reportListenerFailure);
    }
  }

  const updateSession: IdentitySessionUpdater = (updater) => {
    const previous = storedSession();
    const next = updater(previous);
    if (next === previous) return;
    writeSession(next);
    emit();
  };

  const sessionAuthStorage: AuthStorage = {
    getTokens() {
      if (network) return network.credentials.getTokens();
      const current = storedSession();
      return current ? sessionTokens(current) : null;
    },
  };

  function isSignedIn(current: StoredSession | null): boolean {
    return current?.type === "signed_in" || current?.type === "network";
  }

  function refuseNetworkCarried(label: string): void {
    if (network) {
      throw new ArkyError(
        "network_session",
        `${label} runs on the network identity client: this storefront carries the network sign-in`,
      );
    }
  }

  let recoverUnauthorized: (
    authorizationToken: string | null,
    path: string,
    response: { status: number; data: unknown },
  ) => Promise<boolean> = async () => false;
  let visitorRecoveryPromise: Promise<void> | null = null;

  function requestLocale(value: string | undefined): string {
    if (value === undefined) return locale;
    const requested = typeof value === "string" ? value.trim() : "";
    if (!requested) throw new TypeError("A per-call locale names a language");
    return requested;
  }

  function requestMarket(value: string | undefined): string {
    if (value === undefined) return market;
    const requested = contextKey(value, "market");
    if (!requested) throw new TypeError("A per-call market names a market key");
    return requested;
  }

  const storefrontHeaders = (context: RequestContextOverride): Record<string, string> => {
    const headerLocale = requestLocale(context.locale);
    const headerMarket = requestMarket(context.market);
    return {
      "X-Arky-Tenant-Id": tenantId,
      "X-Arky-Sales-Channel-Id": salesChannelId,
      ...(headerLocale ? { "X-Arky-Locale": headerLocale } : {}),
      ...(headerMarket ? { "X-Arky-Market": headerMarket } : {}),
    };
  };
  const credentialRenewal: Pick<HttpClientConfig, "onUnauthorized" | "refreshCredentials"> = network
    ? { refreshCredentials: network.credentials.refresh }
    : { onUnauthorized: ({ authorizationToken, path, response }) => recoverUnauthorized(authorizationToken, path, response) };
  const httpClient = createHttpClient({
    baseUrl: apiUrl,
    authStorage: sessionAuthStorage,
    storefrontMode: true,
    forcedHeaders: storefrontHeaders,
    ...credentialRenewal,
    actAs: () => actingFor,
    onRefused: forgetChangedSetup,
  });
  const publicHttpClient = createHttpClient({
    baseUrl: apiUrl,
    authStorage: { getTokens: () => null },
    storefrontMode: true,
    forcedHeaders: storefrontHeaders,
    onUnauthorized: () => false,
  });

  const apiConfig: StorefrontApiConfig = {
    httpClient,
    ownHttpClient: httpClient,
    publicHttpClient,
    apiUrl,
    tenantId,
    salesChannelId,
    authStorage: sessionAuthStorage,
  };

  function requireVisitorSessionCapability(): void {
    if (!canCreateVisitorSession) {
      throw new TypeError("Stateful storefront calls during SSR need an explicit request-local sessionStorage adapter");
    }
  }

  function forgetChangedSetup(error: ArkyApiError): void {
    if (error.code === "PAYMENT_METHOD.TERMS_CHANGED") setupValue = null;
  }

  async function getSetup(requestOptions?: RequestOptions): Promise<StorefrontSetup> {
    const credential = authorizationToken();
    if (setupValue && setupValue.credential === credential) return setupValue.setup;
    if (!setupRequest || setupRequest.credential !== credential || setupRequest.read.abandoned) {
      const request: SetupRead = {
        credential,
        read: shareRequest({ method: "GET", url: `${apiUrl}/v1/storefront` }, (signal) =>
          httpClient
            .get<StorefrontSetup>("/v1/storefront", { ...requestOptions, signal })
            .then((setup) => {
              if (authorizationToken() === credential) setupValue = { credential, setup };
              return setup;
            })
            .finally(() => {
              if (setupRequest === request) setupRequest = null;
            }),
        ),
      };
      setupRequest = request;
    }
    return setupRequest.read.join(requestOptions?.signal);
  }

  async function ensureVisitorSession(action: AnonymousAction): Promise<void> {
    if (authorizationToken()) return;
    if (network) {
      throw new ArkyError("no_session", "This storefront carries the network sign-in; sign in through the network identity client first");
    }
    requireVisitorSessionCapability();
    try {
      await openAnonymous(action);
    } catch (error) {
      if (error instanceof ArkyError && error.code === "session_changed" && authorizationToken()) return;
      throw error;
    }
  }

  const markets = new Map<string, MarketRead>();

  function currentMarket(): Promise<StorefrontMarket> {
    const key = market;
    if (!key) return Promise.reject(new CartError("not_ready", "Set the storefront market with setContext({ market }) first"));
    const credential = authorizationToken();
    const known = markets.get(key);
    if (known && known.credential === credential) return known.read;
    const entry: MarketRead = {
      credential,
      read: httpClient
        .get<StorefrontMarket>(`/v1/storefront/markets/by-key/${encodeURIComponent(key)}`)
        .then((value) => {
          if (value.key !== key) throw new CartError("answer_mismatch", "The market read didn't confirm the selected key");
          if (authorizationToken() !== credential && markets.get(key) === entry) markets.delete(key);
          return value;
        })
        .catch((error: unknown) => {
          if (markets.get(key) === entry) markets.delete(key);
          throw error;
        }),
    };
    markets.set(key, entry);
    return entry.read;
  }

  function marketId(): Promise<string> {
    return currentMarket().then((value) => value.id);
  }

  function appId(label: string): string {
    return requireId(options.createId(), label);
  }

  function appOrderToken(): string {
    const token = options.createOrderToken();
    if (!isOrderToken(token)) {
      throw new TypeError("createOrderToken must answer an order token: 32 random bytes in canonical base64url after arky_ot_");
    }
    return token;
  }

  function pendingKey(flow: string, target: string): string {
    const current = storedSession();
    if (!current) throw new ArkyError("no_session", "A retry-safe create needs the session first");
    const identityId = actingFor ?? storedIdentityId(current);
    return durableCreateKey(storageKey, flow, identityId, target);
  }

  function heldEmail(current: StoredSession, email: string): EmailContact | null {
    for (const channel of current.identity?.channels ?? []) {
      if (channel.type === "email" && sameEmail(channel.email, email)) {
        return { email: channel.email, language: channel.language };
      }
    }
    return null;
  }

  function verifiedContact(): EmailContact | null {
    const current = storedSession();
    if (current?.type === "network") {
      for (const channel of current.identity?.channels ?? []) {
        if (channel.type === "email") return { email: channel.email, language: channel.language };
      }
      return null;
    }
    if (!current || current.type !== "signed_in" || current.signed_in_with.type !== "email") return null;
    return heldEmail(current, current.signed_in_with.email);
  }

  function confirmedEmail(email: string): EmailContact | null {
    const current = storedSession();
    if (current?.type === "network") return heldEmail(current, email);
    if (!current || current.type !== "signed_in") return null;
    const held = heldEmail(current, email);
    if (held) return held;
    if (current.signed_in_with.type === "email" && sameEmail(current.signed_in_with.email, email)) {
      return { email: current.signed_in_with.email, language: locale };
    }
    return null;
  }

  const flows: StorefrontFlowContext = {
    appId,
    appOrderToken,
    pendingKey,
    locale(requestOptions) {
      const value = requestLocale(requestOptions?.locale);
      if (!value) throw new TypeError("Set the storefront locale with setContext({ locale }), or pass one with the call");
      return value;
    },
    verifiedContact,
    confirmedEmail,
  };

  const storefrontApi = createStorefrontApi(
    apiConfig,
    { update: updateSession, identityId: () => currentIdentityId(), actAs: () => actingFor },
    { ensureVisitorSession, hasSession: () => Boolean(authorizationToken()), getSetup },
    {
      namespace: storageKey,
      storage: sessionStorage,
      storageRefused: () => {
        storageUnavailable = true;
      },
      identityId: () => currentIdentityId(),
      market: () => market || null,
      marketId,
    },
    flows,
  );
  const userApi = storefrontApi.user;

  function currentIdentityId(): string | null {
    const current = storedSession();
    if (!current) return null;
    return actingFor ?? storedIdentityId(current);
  }

  function setActAs(identityId: string | null): void {
    if (identityId === null) {
      actingFor = null;
      return;
    }
    if (!isSignedIn(storedSession())) {
      throw new ArkyError("no_session", "Acting for an identity needs a signed-in session");
    }
    actingFor = requireId(identityId, "acted-on identity");
  }

  function openAnonymous(action: AnonymousAction): Promise<AnonymousSession> {
    refuseNetworkCarried("Opening an anonymous session");
    requireVisitorSessionCapability();
    if (anonymousPromise) return anonymousPromise;
    const promise = userApi.openAnonymous(action).finally(() => {
      if (anonymousPromise === promise) anonymousPromise = null;
    });
    anonymousPromise = promise;
    return promise;
  }

  async function requestCode(params: RequestStorefrontSignInCodeParams): Promise<SignInCodeSent> {
    refuseNetworkCarried("Signing in");
    requireVisitorSessionCapability();
    const sessionId =
      params.session_id !== undefined
        ? requireId(params.session_id, "sign-in session")
        : pendingSignIn && !pendingSignIn.code_refused && sameChallenge(pendingSignIn.channel, params.channel)
          ? pendingSignIn.session_id
          : requireId(options.createSessionId(), "sign-in session");
    const signedInWith: ProvedChannel = params.channel.type === "email"
      ? { type: "email", email: params.channel.email }
      : { type: "phone", number: params.channel.number };
    pendingSignIn = { session_id: sessionId, signed_in_with: signedInWith, channel: params.channel, code_refused: false };
    const result = await userApi.requestCode({ session_id: sessionId, channel: params.channel });
    if (result.session_id !== sessionId) {
      throw new ArkyError("answer_mismatch", "The code answer names another sign-in session");
    }
    return result;
  }

  function signInRequest(): { session_id: string; signed_in_with: ProvedChannel } {
    if (!pendingSignIn) throw new ArkyError("no_session", "Request a sign-in code first");
    return { session_id: pendingSignIn.session_id, signed_in_with: pendingSignIn.signed_in_with };
  }

  function sameChallenge(left: ChallengeChannel, right: ChallengeChannel): boolean {
    if (left.language !== right.language) return false;
    if (left.type === "email" && right.type === "email") return left.email === right.email;
    if (left.type === "phone" && right.type === "phone") return left.number === right.number;
    return false;
  }

  async function verify(params: VerifyStorefrontSignInCodeParams): Promise<SignInStep> {
    refuseNetworkCarried("Signing in");
    requireVisitorSessionCapability();
    const request = signInRequest();
    try {
      const result = await userApi.verify({ ...request, code: params.code });
      if (result.type === "pin_needed") return result;
      pendingSignIn = null;
      anonymousPromise = null;
      actingFor = null;
      await userApi.getMe();
      return result;
    } catch (error) {
      if (isArkyApiError(error) && error.code === "SIGN_IN.CODE_INVALID") {
        if (pendingSignIn) pendingSignIn = { ...pendingSignIn, code_refused: true };
      } else if (isDefiniteRefusal(error)) {
        pendingSignIn = null;
      }
      throw error;
    }
  }

  async function enterPin(params: EnterStorefrontSignInPinParams): Promise<AuthToken> {
    refuseNetworkCarried("Signing in");
    requireVisitorSessionCapability();
    const request = signInRequest();
    const result = await userApi.enterPin({ ...request, pin: params.pin });
    pendingSignIn = null;
    anonymousPromise = null;
    actingFor = null;
    await userApi.getMe();
    return result;
  }

  async function requestChannelCode(params: AddOwnChannelParams, options?: RequestOptions): Promise<ChannelCodeSent> {
    if (!isSignedIn(storedSession())) {
      throw new ArkyError("no_session", "Adding a channel needs a signed-in session");
    }
    return userApi.requestChannelCode(params, options);
  }

  async function verifyChannel(params: VerifyOwnChannelParams, options?: RequestOptions): Promise<StorefrontMe> {
    const result = await userApi.verifyChannel(params, options);
    anonymousPromise = null;
    return result;
  }

  async function removeChannel(params: RemoveOwnChannelParams, options?: RequestOptions): Promise<StorefrontMe | null> {
    if (!isSignedIn(storedSession())) {
      throw new ArkyError("no_session", "Removing a channel needs a signed-in session");
    }
    anonymousPromise = null;
    return userApi.removeChannel(params, options);
  }

  function visitorToken(): string | null {
    const current = storedSession();
    return current && current.type === "anonymous" ? current.session.token : null;
  }

  async function refresh(): Promise<AuthToken> {
    refuseNetworkCarried("Refreshing the session");
    requireVisitorSessionCapability();
    const result = await userApi.refresh();
    anonymousPromise = null;
    return result;
  }

  async function me(options?: RequestOptions): Promise<StorefrontMe | null> {
    if (!authorizationToken()) return null;
    return userApi.getMe(options);
  }

  async function updateMe(params: UpdateIdentityMeParams, options?: RequestOptions): Promise<StorefrontMe> {
    await ensureVisitorSession({ type: "checkout" });
    return userApi.updateMe(params, options);
  }

  function requireSession(label: string): void {
    if (!authorizationToken()) throw new ArkyError("no_session", `${label} needs the visitor's session first`);
  }

  async function resubscribe(params: OwnChannelParams, options?: RequestOptions): Promise<StorefrontMe> {
    requireSession("Resubscribing");
    return userApi.resubscribe(params, options);
  }

  async function unsubscribe(params: OwnChannelParams, options?: RequestOptions): Promise<StorefrontMe> {
    requireSession("Unsubscribing");
    return userApi.unsubscribe(params, options);
  }

  async function logout(): Promise<StorefrontLogoutResult> {
    refuseNetworkCarried("Signing out");
    anonymousPromise = null;
    pendingSignIn = null;
    actingFor = null;
    const requested = storedSession();
    if (!requested || !authorizationToken(requested)) {
      updateSession(() => null);
      return { type: "local_only" };
    }
    try {
      await userApi.logout();
      return { type: "revoked", session_id: storedSessionId(requested) };
    } catch {
      return { type: "unconfirmed", session_id: storedSessionId(requested) };
    }
  }

  async function requestNewsletterCode(params: RequestNewsletterCodeParams): Promise<RequestNewsletterCodeResult> {
    if (confirmedEmail(params.contact.email) !== null) return { type: "verified" };
    const current = storedSession();
    if (current && current.type === "signed_in") await logout();
    await requestCode({
      channel: { type: "email", email: params.contact.email, language: params.contact.language },
    });
    return { type: "code_sent" };
  }

  async function joinNewsletter(params: JoinNewsletterParams, requestOptions?: RequestOptions): Promise<JoinFreePackageResult> {
    if (params.code !== undefined) {
      const proving = signInRequest().signed_in_with;
      if (proving.type !== "email" || !sameEmail(proving.email, params.email)) {
        throw new PackageJoinError("email_mismatch", "The code was sent to another email address; start again");
      }
      const result = await verify({ code: params.code });
      if (result.type !== "signed_in") {
        throw new PackageJoinError("sign_in_required", "The email is proven; finish signing in with the PIN first");
      }
    }
    if (confirmedEmail(params.email) === null) {
      throw new PackageJoinError("sign_in_required", "Confirm the email address with its code first");
    }
    return storefrontApi.eshop.package.joinFree(
      "id" in params
        ? { id: params.id, package_id: params.package_id, language: params.language, email: params.email }
        : { key: params.key, package_id: params.package_id, language: params.language, email: params.email },
      requestOptions,
    );
  }

  function setMarket(value: string): void {
    market = contextKey(value, "market");
  }

  function setLocale(value: string): void {
    locale = value.trim();
  }

  function setContext(context: StorefrontContext): void {
    if (context.locale !== undefined) setLocale(context.locale);
    if (context.market !== undefined) setMarket(context.market);
  }

  recoverUnauthorized = async (failedAuthorizationToken, path, response) => {
    if (!failedAuthorizationToken) return false;
    const stored = storedSession();
    const storedToken = authorizationToken(stored);
    if (storedToken && storedToken !== failedAuthorizationToken) return true;
    if (storedToken === failedAuthorizationToken && stored && hasRefreshToken(stored)) {
      try {
        await exclusive(`${storageKey}:refresh`, async () => {
          if (authorizationToken(storedSession()) !== failedAuthorizationToken) return;
          if (!automaticRefreshPromise) {
            automaticRefreshPromise = refresh().finally(() => {
              automaticRefreshPromise = null;
            });
          }
          await automaticRefreshPromise;
        });
        return true;
      } catch (error) {
        if (!(error instanceof ArkyApiError) || !refusedByArky({ status: error.statusCode, data: error.response })) throw error;
        if (authorizationToken(storedSession()) === failedAuthorizationToken) updateSession(() => null);
        return false;
      }
    }
    if (visitorRecoveryPromise) {
      await visitorRecoveryPromise;
      return Boolean(authorizationToken(storedSession()));
    }
    if (!refusedByArky(response)) return false;
    if (authorizationToken(storedSession()) === failedAuthorizationToken) updateSession(() => null);
    return false;
  };

  function watchOtherTabs(): void {
    if (unsubscribeStorage) return;
    if (network) {
      let seenSessionId = network.session?.id ?? null;
      unsubscribeStorage = network.onAuthStateChanged((signedIn: NetworkIdentitySignedIn | null) => {
        const sessionId = signedIn?.id ?? null;
        if (sessionId === seenSessionId) return;
        seenSessionId = sessionId;
        emit();
      });
      return;
    }
    if (!sharedWithOtherTabs || typeof window === "undefined") return;
    const onStorage = (event: StorageEvent) => {
      if (event.key === storageKey || event.key === null) emit();
    };
    window.addEventListener("storage", onStorage);
    unsubscribeStorage = () => window.removeEventListener("storage", onStorage);
  }

  return {
    get session(): StorefrontSession | null {
      return toPublic(storedSession());
    },

    get hasSession(): boolean {
      return Boolean(authorizationToken());
    },

    get isAuthenticated(): boolean {
      return isSignedIn(storedSession());
    },

    get actAs(): string | null {
      return actingFor;
    },

    setActAs,

    get sessionStorageUnavailable(): boolean {
      return storageUnavailable;
    },

    onAuthStateChanged(listener: AuthStateListener<StorefrontSession>): () => void {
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
    },

    tenant: {
      ...storefrontApi.tenant,
      market: { ...storefrontApi.tenant.market, getCurrent: currentMarket },
    },
    category: storefrontApi.category,
    media: storefrontApi.media,
    content: storefrontApi.content,
    forms: storefrontApi.forms,
    eshop: storefrontApi.eshop,
    companies: storefrontApi.companies,
    delegates: createDelegatesApi(httpClient, `/v1/tenants/${tenantId}/delegates`),
    user: {
      openAnonymous,
      ensureSession: ensureVisitorSession,
      requestCode,
      verify,
      enterPin,
      requestChannelCode,
      verifyChannel,
      removeChannel,
      get visitorToken(): string | null {
        return visitorToken();
      },
      refresh,
      logout,
      getMe: me,
      updateMe,
      resubscribe,
      unsubscribe,
    },
    newsletter: {
      requestCode: requestNewsletterCode,
      join: joinNewsletter,
    },
    actions: storefrontApi.actions,
    experiments: storefrontApi.experiments,
    pageViews: createStorefrontPageViewsApi(apiConfig),
    support: createStorefrontSupportApi(httpClient, () => ensureVisitorSession({ type: "start_conversation" }), flows),
    broadcast: createStorefrontBroadcastApi(publicHttpClient),
    getSetup,
    setContext,
    getMarket: () => market,
    getLocale: () => locale,
  };
}

export type StorefrontClient = ReturnType<typeof createStorefrontClientCore>;

export function createStorefront(identity: StorefrontIdentity, options: StorefrontOptions): StorefrontClient {
  return createStorefrontClientCore(identity, options);
}

export function getStorefrontTenantByKey(
  params: GetStorefrontTenantByKeyParams,
  options?: RequestOptions,
): Promise<StorefrontNetworkTenant> {
  const key = params.key.trim();
  if (!key) throw new TypeError("Reading a tenant by key needs its key");
  const httpClient = createHttpClient({
    baseUrl: normalizeStorefrontApiUrl(params.apiUrl),
    authStorage: { getTokens: () => null },
    onUnauthorized: () => false,
  });
  return httpClient.get<StorefrontNetworkTenant>(
    `/v1/storefront/networks/${encodeURIComponent(requireId(params.network_id, "network"))}/tenants/by-key/${encodeURIComponent(key)}`,
    options,
  );
}

export { createOrderToken, isOrderToken, retainOrderToken, replaceOrderToken, readOrderToken } from "./utils/orderToken";
