import { ArkyApiError, ArkyError, isArkyApiError } from "./types/apiError";
import { requireId } from "./utils/ids";
import { isDefiniteRefusal } from "./utils/durableRequest";
import { isOrderToken } from "./utils/orderToken";
import { createAdminSessionState } from "./services/adminSession";
import { exclusive } from "./services/sessionLock";
import { shareRequest, type SharedRequest } from "./services/sharedRequest";
import { createHttpClient, refusedByArky } from "./services/createHttpClient";
import { durableCreateKey, runDurableCreate } from "./services/durableCreate";
import type { AuthStorage, HttpClientConfig, TokenSet } from "./types/httpClient";
import type { AdminRequestOptions, RequestOptions } from "./types/api";
import type {
  AdminSessionInternal,
  AdminSessionStorage,
  AdminSessionUpdater,
  ApiConfig,
  CarriedSignIn,
  ClientApiConfig,
  ClientFlowContext,
  ParentSession,
  SessionCarrier,
} from "./services/clientTypes";
import {
  PackageJoinError,
  type ClientJoinNewsletterParams,
  type ClientRequestNewsletterCodeParams,
  type JoinFreePackageResult,
  type RequestNewsletterCodeResult,
} from "./types/packageJoin";
import type {
  AddOwnChannelParams,
  ChangeOwnPinParams,
  ClientMe,
  ClientOwnChannelParams,
  ClientRemoveOwnChannelParams,
  ClientUpdateIdentityMeParams,
  ClientVerifyOwnChannelParams,
  Identity,
} from "./types/user";
import type {
  AnonymousSession,
  AuthToken,
  Session,
  ChannelCodeSent,
  ChallengeChannel,
  ProvedChannel,
  SignInCodeSent,
  SignInStep,
} from "./types/session";
import {
  clientSessionStorageKey,
  hasRefreshToken,
  parseStoredSession,
  publicSession,
  sameEmail,
  sessionTokens,
  storedIdentityId,
  storedSessionId,
  storedSessionOf,
  storedSessionText,
  type ClientSession,
  type StoredSession,
} from "./services/clientSessions";
import type {
  ClientNetworkTenant,
  ClientSetup,
  GetClientNetworkTenantParams,
  GetClientTenantByKeyParams,
  ResolveClientTenantParams,
} from "./types/client";
import type { EmailContact } from "./types/common";
import { createIdentityMeApi, createOwnBookingsApi } from "./api/identityMe";
import { createActionsApi } from "./api/actions";
import { createAuditLogApi } from "./api/auditLog";
import { createCountsApi } from "./api/counts";
import { createAuthApi } from "./api/auth";
import { createBookingOfferingApi, createBookingResourceApi, createBookingServiceApi } from "./api/booking";
import { createBroadcastApi, createClientBroadcastApi } from "./api/broadcast";
import { createCartApi } from "./api/cart";
import { createCategoryApi } from "./api/category";
import {
  createCompanyApi,
  createCompanyLocationApi,
  createCompanyIdentityRolesApi,
} from "./api/company";
import { createCollectionApi, createEntryApi } from "./api/content";
import { createIdentitiesApi, createIdentityRecoveryApi } from "./api/identities";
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
import { createNetworkTenantApi, createStandardTenantApi } from "./api/networkTenant";
import { createPlatformApi } from "./api/platform";
import { createProductApi, createProductVariantApi } from "./api/product";
import { createPromotionApi, createPromotionCodeApi } from "./api/promotion";
import { createRentalApi } from "./api/rental";
import { createReturnApi } from "./api/return";
import { createSalesChannelApi } from "./api/salesChannel";
import { createShippingMethodApi } from "./api/shippingMethod";
import { createShippingProfileApi } from "./api/shippingProfile";
import { createTenantSimulatorApi } from "./api/simulator";
import { createTenantApi } from "./api/tenant";
import { createTenantProviderApi } from "./api/tenantProvider";
import {
  createAgentIdentityRolesApi,
  createDefaultRoleGrantApi,
  createParentRoleApi,
  createTenantRoleApi,
} from "./api/tenantRole";
import { createSuppressionApi } from "./api/suppression";
import {
  createClientApi,
  type AnonymousAction,
  type ClientCheckoutCartRequest,
  type EnterClientSignInPinParams,
  type IdentitySessionUpdater,
  type OrderFromLink,
  type OrderFromLinkParams,
  type RequestClientSignInCodeParams,
  type VerifyClientSignInCodeParams,
} from "./api/client";
import { createClientPageViewsApi } from "./api/pageViews";
import { createAdminSupportApi, createClientSupportApi } from "./api/support";
import { createTranscriptionApi, createWrittenTextApi } from "./api/transcription";
import { createTaxCategoryApi } from "./api/taxCategory";
import { createZoneApi } from "./api/zone";
import { requireTenantId } from "./utils/tenantTarget";
import { createTenantDelegatesApi } from "./api/delegates";
import { createClientNetworkApi } from "./api/clientNetwork";

export * from "./types";
export type { AdminLogoutResult } from "./services/adminSession";
export type { RecordNoteApi } from "./api/note";
export type { FindAdminRentalReturnOptionsParams } from "./api/return";
export { COMMON_ACTION_KEYS } from "./api/client";
export type {
  AnonymousAction,
  ClientCheckoutCartRequest,
  CommonActionKey,
  EnterClientSignInPinParams,
  OrderFromLink,
  OrderFromLinkParams,
  RequestClientSignInCodeParams,
  VerifyClientSignInCodeParams,
} from "./api/client";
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
export { CheckoutFlowError, initialize } from "./clientStore";
export type * from "./clientStore";
export type { AdminSessionStorage, CarriedSignIn, ParentSession, SessionCarrier } from "./services/clientTypes";

export const SDK_VERSION = "0.27.0";

export interface AdminSession {
  id: string;
  identity_id: string;
  signed_in_with?: ProvedChannel;
}

export type ClientLogoutResult =
  | { type: "revoked"; session_id: string }
  | { type: "unconfirmed"; session_id: string }
  | { type: "local_only" };

export type { ClientSession } from "./services/clientSessions";

export type AuthStateListener<T> = (session: T | null) => void;

function reportListenerFailure(error: unknown): void {
  console.error("An Arky auth state listener failed", error);
}

export interface CreateAdminConfig {
  apiUrl: string;
  apiToken?: string;
  sessionStorage?: AdminSessionStorage;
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
  if (apiToken && config.sessionStorage) throw new TypeError("An Admin client with an API token keeps no session to store");
  const apiUrl = config.apiUrl.replace(/\/+$/, "");
  const sessionState = createAdminSessionState(apiUrl, config.refreshPath, config.sessionStorage);
  const readAdminSession = sessionState.read;
  const writeAdminSession = sessionState.write;
  let actingFor: string | null = null;
  let unsubscribeStorage: (() => void) | null = null;
  const listeners = new Set<AuthStateListener<AdminSession>>();

  function toPublic(session: AdminSessionInternal | null): AdminSession | null {
    return session ? { id: session.id, identity_id: session.identity_id, signed_in_with: session.signed_in_with } : null;
  }

  function currentSession(): AdminSession | null {
    return toPublic(readAdminSession());
  }

  function emit(): void {
    const current = currentSession();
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

  const auth = createAuthApi({ ...apiConfig, httpClient: authHttpClient }, httpClient, updateSession, sessionState.refreshExplicit);

  function onAuthStateChanged(listener: AuthStateListener<AdminSession>): () => void {
    if (apiToken) return () => {};
    listeners.add(listener);
    if (!unsubscribeStorage) unsubscribeStorage = sessionState.subscribe(emit);
    const current = currentSession();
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
    if (apiToken) return null;
    const session = readAdminSession();
    return session ? { id: session.id, identity_id: session.identity_id } : null;
  }

  const carrier: SessionCarrier = {
    credentials: {
      getTokens: () => (apiToken ? null : authStorage.getTokens()),
      refresh: sessionState.refresh,
    },
    get signedIn(): CarriedSignIn | null {
      return carriedSignIn();
    },
    get sessionStorageUnavailable(): boolean {
      return sessionState.isStorageUnavailable();
    },
    onSignedInChanged(listener: (signedIn: CarriedSignIn | null) => void): () => void {
      let seen = carriedSignIn()?.id ?? null;
      return onAuthStateChanged((session) => {
        const id = session?.id ?? null;
        if (id === seen) return;
        seen = id;
        listener(carriedSignIn());
      });
    },
  };

  return {
    carrier,
    me: createIdentityMeApi(apiConfig),
    auth,
    platform: createPlatformApi(apiConfig),
    networkTenant: createNetworkTenantApi(apiConfig),
    tenant: {
      ...createTenantApi(apiConfig),
      standardTenants: createStandardTenantApi(apiConfig),
      delegates: createTenantDelegatesApi(httpClient),
      country: createCountryApi(apiConfig),
      role: createTenantRoleApi(apiConfig),
      parentRole: createParentRoleApi(apiConfig),
      defaultRoleGrant: createDefaultRoleGrantApi(apiConfig),
      agentIdentityRoles: createAgentIdentityRolesApi(apiConfig),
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
      identityRoles: createCompanyIdentityRolesApi(apiConfig),
      notes: createCompanyNoteApi(apiConfig),
    },
    identities: {
      ...createIdentitiesApi(apiConfig),
      verifyRecovery: createIdentityRecoveryApi(authHttpClient).verify,
      suppression: createSuppressionApi(apiConfig),
      notes: createUserNoteApi(apiConfig),
    },
    actions: createActionsApi(apiConfig),
    experiments: createExperimentsApi(apiConfig),
    counts: createCountsApi(apiConfig),
    commerce: {
      product: createProductApi(apiConfig),
      productVariant: createProductVariantApi(apiConfig),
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
      return currentSession();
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
      return currentSession() !== null;
    },

    get sessionStorageUnavailable(): boolean {
      return sessionState.isStorageUnavailable();
    },

    onAuthStateChanged,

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

export interface ClientSessionStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface ClientContext {
  locale?: string;
  market?: string;
}

export interface ClientTarget {
  tenantId: string;
  salesChannelId: string;
}

export interface ClientOptions {
  apiUrl?: string;
  sessionStorage?: ClientSessionStorage;
  parentSession?: ParentSession;
  createSessionId: () => string;
  createId: () => string;
  createOrderToken: () => string;
}

export const DEFAULT_CLIENT_API_URL = "https://api.arky.io";

type DefaultSessionStorage =
  | { type: "none" }
  | { type: "refused" }
  | { type: "available"; storage: ClientSessionStorage };

interface SetupRead {
  credential: string | null;
  read: SharedRequest<ClientSetup>;
}

function defaultClientSessionStorage(): DefaultSessionStorage {
  if (typeof window === "undefined") return { type: "none" };
  try {
    return { type: "available", storage: window.localStorage };
  } catch {
    return { type: "refused" };
  }
}

function normalizeClientApiUrl(value: string | undefined): string {
  const input = value?.trim() || DEFAULT_CLIENT_API_URL;
  let parsed: URL;
  try {
    parsed = new URL(input);
  } catch {
    throw new TypeError("Client apiUrl must be a valid HTTP(S) URL");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new TypeError("Client apiUrl must use HTTP or HTTPS");
  }
  return input.replace(/\/+$/, "");
}

function requireIdFactories(options: ClientOptions | undefined): ClientOptions {
  if (
    typeof options?.createSessionId !== "function" ||
    typeof options.createId !== "function" ||
    typeof options.createOrderToken !== "function"
  ) {
    throw new TypeError(
      "An Arky client needs createSessionId, createId and createOrderToken: the app picks every id and order token",
    );
  }
  return options;
}

function createClientCore(suppliedOptions: ClientOptions) {
  const options = requireIdFactories(suppliedOptions);
  const parent = options.parentSession?.carrier ?? null;
  const apiUrl = normalizeClientApiUrl(options.apiUrl);
  const listeners = new Set<AuthStateListener<ClientSession>>();
  let automaticRefreshPromise: Promise<AuthToken> | null = null;
  let anonymousPromise: Promise<AnonymousSession> | null = null;
  let pendingSignIn: {
    tenant_id: string;
    session_id: string;
    signed_in_with: ProvedChannel;
    channel: ChallengeChannel;
    code_refused: boolean;
  } | null = null;
  const setupRequests = new Map<string, SetupRead>();
  const setupValues = new Map<string, { credential: string | null; setup: ClientSetup }>();
  const explicitSessionStorage = options.sessionStorage;
  const defaultSessionStorage: DefaultSessionStorage = explicitSessionStorage
    ? { type: "none" }
    : defaultClientSessionStorage();
  const sessionStorage: ClientSessionStorage | null =
    explicitSessionStorage ?? (defaultSessionStorage.type === "available" ? defaultSessionStorage.storage : null);
  const sharedWithOtherTabs = !explicitSessionStorage && defaultSessionStorage.type === "available";
  let storageUnavailable = defaultSessionStorage.type === "refused";
  const canCreateVisitorSession = typeof window !== "undefined" || Boolean(explicitSessionStorage);
  const storageKey = clientSessionStorageKey(apiUrl);
  let memorySession: StoredSession | null = null;
  let parentView: StoredSession | null = null;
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
    if (parent) return parentSession(parent);
    const read = readStoredText();
    if (read.type === "refused") return memorySession;
    memorySession = parseStoredSession(read.value);
    return memorySession;
  }

  function authorizationToken(current: StoredSession | null = storedSession()): string | null {
    if (parent) return parent.credentials.getTokens()?.access_token ?? null;
    return current ? sessionTokens(current)?.access_token ?? null : null;
  }

  function writeSession(next: StoredSession | null): void {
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

  function toPublic(value: StoredSession | null): ClientSession | null {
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
      if (parent) return parent.credentials.getTokens();
      const current = storedSession();
      return current ? sessionTokens(current) : null;
    },
  };

  function isSignedIn(current: StoredSession | null): boolean {
    return current?.type === "signed_in" || current?.type === "parent";
  }

  function refuseParentCarried(label: string): void {
    if (parent) {
      throw new ArkyError(
        "parent_session",
        `${label} runs on the parent tenant's client: this client carries its sign-in`,
      );
    }
  }

  let recoverUnauthorized: (
    authorizationToken: string | null,
    path: string,
    response: { status: number; data: unknown },
  ) => Promise<boolean> = async () => false;
  let visitorRecoveryPromise: Promise<void> | null = null;

  const credentialRenewal: Pick<HttpClientConfig, "onUnauthorized" | "refreshCredentials"> = parent
    ? { refreshCredentials: parent.credentials.refresh }
    : { onUnauthorized: ({ authorizationToken, path, response }) => recoverUnauthorized(authorizationToken, path, response) };
  const httpClient = createHttpClient({
    baseUrl: apiUrl,
    authStorage: sessionAuthStorage,
    clientMode: true,
    ...credentialRenewal,
    actAs: () => actingFor,
    onRefused: forgetChangedSetup,
  });
  const publicHttpClient = createHttpClient({
    baseUrl: apiUrl,
    authStorage: { getTokens: () => null },
    clientMode: true,
    onUnauthorized: () => false,
  });

  const apiConfig: ClientApiConfig = {
    httpClient,
    ownHttpClient: httpClient,
    publicHttpClient,
    apiUrl,
    authStorage: sessionAuthStorage,
    actAs: () => actingFor,
    refreshAuth: parent
      ? undefined
      : ({ authorizationToken, path, response }) => recoverUnauthorized(authorizationToken, path, response),
    onRefused: forgetChangedSetup,
  };

  function requireVisitorSessionCapability(): void {
    if (!canCreateVisitorSession) {
      throw new TypeError("Stateful client calls during SSR need an explicit request-local sessionStorage adapter");
    }
  }

  function forgetChangedSetup(error: ArkyApiError): void {
    if (error.code === "PAYMENT_METHOD.TERMS_CHANGED") setupValues.clear();
  }

  async function getSetup(params: { tenant_id: string }, requestOptions?: RequestOptions): Promise<ClientSetup> {
    const tenantId = requireTenantId(params.tenant_id);
    const credential = authorizationToken();
    const cached = setupValues.get(tenantId);
    if (cached && cached.credential === credential) return cached.setup;
    const path = `/v1/client/tenants/${encodeURIComponent(tenantId)}`;
    let request = setupRequests.get(tenantId);
    if (!request || request.credential !== credential || request.read.abandoned) {
      const nextRequest: SetupRead = {
        credential,
        read: shareRequest({ method: "GET", url: `${apiUrl}${path}` }, (signal) =>
          httpClient
            .get<ClientSetup>(path, { ...requestOptions, signal })
            .then((setup) => {
              if (authorizationToken() === credential) setupValues.set(tenantId, { credential, setup });
              return setup;
            })
            .finally(() => {
              if (setupRequests.get(tenantId) === nextRequest) setupRequests.delete(tenantId);
            }),
        ),
      };
      request = nextRequest;
      setupRequests.set(tenantId, nextRequest);
    }
    return request.read.join(requestOptions?.signal);
  }

  async function ensureVisitorSession(tenantId: string, action: AnonymousAction): Promise<void> {
    if (authorizationToken()) return;
    if (parent) {
      throw new ArkyError("no_session", "This client carries its parent tenant's sign-in; sign in through the parent tenant's client first");
    }
    requireVisitorSessionCapability();
    try {
      await openAnonymous({ tenant_id: tenantId, action });
    } catch (error) {
      if (error instanceof ArkyError && error.code === "session_changed" && authorizationToken()) return;
      throw error;
    }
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
    if (current?.type === "parent") {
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
    if (current?.type === "parent") return heldEmail(current, email);
    if (!current || current.type !== "signed_in") return null;
    const held = heldEmail(current, email);
    if (held) return held;
    if (current.signed_in_with.type === "email" && sameEmail(current.signed_in_with.email, email)) {
      return { email: current.signed_in_with.email, language: "en" };
    }
    return null;
  }

  const flows: ClientFlowContext = {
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

  const clientApi = createClientApi(
    apiConfig,
    { update: updateSession, identityId: () => currentIdentityId(), actAs: () => actingFor },
    { ensureVisitorSession, hasSession: () => Boolean(authorizationToken()) },
    {
      storage: sessionStorage,
      storageRefused: () => {
        storageUnavailable = true;
      },
      identityId: () => currentIdentityId(),
    },
    flows,
  );
  const identityApi = clientApi.identity;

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

  function openAnonymous(params: { tenant_id: string; action: AnonymousAction }, requestOptions?: RequestOptions): Promise<AnonymousSession> {
    refuseParentCarried("Opening an anonymous session");
    requireVisitorSessionCapability();
    if (anonymousPromise) return anonymousPromise;
    const promise = identityApi.openAnonymous(params, requestOptions).finally(() => {
      if (anonymousPromise === promise) anonymousPromise = null;
    });
    anonymousPromise = promise;
    return promise;
  }

  async function requestCode(params: RequestClientSignInCodeParams): Promise<SignInCodeSent> {
    refuseParentCarried("Signing in");
    requireVisitorSessionCapability();
    const tenantId = requireTenantId(params.tenant_id);
    const sessionId =
      params.session_id !== undefined
        ? requireId(params.session_id, "sign-in session")
        : !params.sms_only &&
            pendingSignIn &&
            pendingSignIn.tenant_id === tenantId &&
            !pendingSignIn.code_refused &&
            sameChallenge(pendingSignIn.channel, params.channel)
          ? pendingSignIn.session_id
          : requireId(options.createSessionId(), "sign-in session");
    const signedInWith: ProvedChannel = params.channel.type === "email"
      ? { type: "email", email: params.channel.email }
      : { type: "phone", number: params.channel.number };
    pendingSignIn = {
      tenant_id: tenantId,
      session_id: sessionId,
      signed_in_with: signedInWith,
      channel: params.channel,
      code_refused: false,
    };
    const result = await identityApi.requestCode({
      tenant_id: tenantId,
      session_id: sessionId,
      channel: params.channel,
      sms_only: params.sms_only,
    });
    if (result.session_id !== sessionId) {
      throw new ArkyError("answer_mismatch", "The code answer names another sign-in session");
    }
    return result;
  }

  function signInRequest(tenantId: string): { tenant_id: string; session_id: string; signed_in_with: ProvedChannel } {
    if (!pendingSignIn || pendingSignIn.tenant_id !== requireTenantId(tenantId)) {
      throw new ArkyError("no_session", "Request a sign-in code first");
    }
    return {
      tenant_id: pendingSignIn.tenant_id,
      session_id: pendingSignIn.session_id,
      signed_in_with: pendingSignIn.signed_in_with,
    };
  }

  function sameChallenge(left: ChallengeChannel, right: ChallengeChannel): boolean {
    if (left.language !== right.language) return false;
    if (left.type === "email" && right.type === "email") return left.email === right.email;
    if (left.type === "phone" && right.type === "phone") return left.number === right.number;
    return false;
  }

  async function verify(params: VerifyClientSignInCodeParams): Promise<SignInStep> {
    refuseParentCarried("Signing in");
    requireVisitorSessionCapability();
    const request = signInRequest(params.tenant_id);
    try {
      const result = await identityApi.verify({ ...request, code: params.code });
      if (result.type === "pin_needed") return result;
      pendingSignIn = null;
      anonymousPromise = null;
      actingFor = null;
      await identityApi.getMe({ tenant_id: request.tenant_id });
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

  async function enterPin(params: EnterClientSignInPinParams): Promise<AuthToken> {
    refuseParentCarried("Signing in");
    requireVisitorSessionCapability();
    const request = signInRequest(params.tenant_id);
    const result = await identityApi.enterPin({ ...request, pin: params.pin });
    pendingSignIn = null;
    anonymousPromise = null;
    actingFor = null;
    await identityApi.getMe({ tenant_id: request.tenant_id });
    return result;
  }

  async function changePin(params: ChangeOwnPinParams, requestOptions?: RequestOptions): Promise<Session> {
    refuseParentCarried("Changing the PIN");
    if (!isSignedIn(storedSession())) {
      throw new ArkyError("no_session", "Changing the PIN needs a signed-in session");
    }
    return httpClient.post<Session>("/v1/auth/pin/change", { pin: params.pin, new_pin: params.new_pin }, requestOptions);
  }

  async function deleteMe(requestOptions?: RequestOptions): Promise<Identity> {
    refuseParentCarried("Deleting the account");
    if (!isSignedIn(storedSession())) {
      throw new ArkyError("no_session", "Deleting the account needs a signed-in session");
    }
    const identity = await httpClient.delete<Identity>("/v1/identities/me", requestOptions);
    anonymousPromise = null;
    pendingSignIn = null;
    actingFor = null;
    updateSession(() => null);
    return identity;
  }

  async function requestChannelCode(params: AddOwnChannelParams, requestOptions?: RequestOptions): Promise<ChannelCodeSent> {
    if (!isSignedIn(storedSession())) {
      throw new ArkyError("no_session", "Adding a channel needs a signed-in session");
    }
    return identityApi.requestChannelCode(params, requestOptions);
  }

  async function verifyChannel(params: ClientVerifyOwnChannelParams, requestOptions?: RequestOptions): Promise<ClientMe> {
    const result = await identityApi.verifyChannel(params, requestOptions);
    anonymousPromise = null;
    return result;
  }

  async function removeChannel(params: ClientRemoveOwnChannelParams, requestOptions?: RequestOptions): Promise<ClientMe | null> {
    if (!isSignedIn(storedSession())) {
      throw new ArkyError("no_session", "Removing a channel needs a signed-in session");
    }
    anonymousPromise = null;
    return identityApi.removeChannel(params, requestOptions);
  }

  function visitorToken(): string | null {
    const current = storedSession();
    return current && current.type === "anonymous" ? current.session.token : null;
  }

  async function refresh(): Promise<AuthToken> {
    refuseParentCarried("Refreshing the session");
    requireVisitorSessionCapability();
    const result = await identityApi.refresh();
    anonymousPromise = null;
    return result;
  }

  async function me(params: { tenant_id: string }, requestOptions?: RequestOptions): Promise<ClientMe | null> {
    if (!authorizationToken()) return null;
    return identityApi.getMe(params, requestOptions);
  }

  async function updateMe(params: ClientUpdateIdentityMeParams, requestOptions?: RequestOptions): Promise<ClientMe> {
    await ensureVisitorSession(params.tenant_id, { type: "checkout" });
    return identityApi.updateMe(params, requestOptions);
  }

  function requireSession(label: string): void {
    if (!authorizationToken()) throw new ArkyError("no_session", `${label} needs the visitor's session first`);
  }

  async function getMyTenants(requestOptions?: RequestOptions): Promise<string[]> {
    requireSession("Listing tenants");
    return identityApi.getMyTenants(requestOptions);
  }

  async function resubscribe(params: ClientOwnChannelParams, requestOptions?: RequestOptions): Promise<ClientMe> {
    requireSession("Resubscribing");
    return identityApi.resubscribe(params, requestOptions);
  }

  async function unsubscribe(params: ClientOwnChannelParams, requestOptions?: RequestOptions): Promise<ClientMe> {
    requireSession("Unsubscribing");
    return identityApi.unsubscribe(params, requestOptions);
  }

  async function logout(): Promise<ClientLogoutResult> {
    refuseParentCarried("Signing out");
    anonymousPromise = null;
    pendingSignIn = null;
    actingFor = null;
    const requested = storedSession();
    if (!requested || !authorizationToken(requested)) {
      updateSession(() => null);
      return { type: "local_only" };
    }
    try {
      await identityApi.logout();
      return { type: "revoked", session_id: storedSessionId(requested) };
    } catch {
      return { type: "unconfirmed", session_id: storedSessionId(requested) };
    }
  }

  async function requestNewsletterCode(params: ClientRequestNewsletterCodeParams): Promise<RequestNewsletterCodeResult> {
    if (confirmedEmail(params.contact.email) !== null) return { type: "verified" };
    await requestCode({
      tenant_id: params.tenant_id,
      channel: { type: "email", email: params.contact.email, language: params.contact.language },
    });
    return { type: "code_sent" };
  }

  async function joinNewsletter(params: ClientJoinNewsletterParams, requestOptions?: RequestOptions): Promise<JoinFreePackageResult> {
    if (params.code !== undefined) {
      const proving = signInRequest(params.tenant_id).signed_in_with;
      if (proving.type !== "email" || !sameEmail(proving.email, params.email)) {
        throw new PackageJoinError("email_mismatch", "The code was sent to another email address; start again");
      }
      const result = await verify({ tenant_id: params.tenant_id, code: params.code });
      if (result.type !== "signed_in") {
        throw new PackageJoinError("sign_in_required", "The email is proven; finish signing in with the PIN first");
      }
    }
    if (confirmedEmail(params.email) === null) {
      throw new PackageJoinError("sign_in_required", "Confirm the email address with its code first");
    }
    return clientApi.commerce.package.joinFree(
      "id" in params
        ? {
            tenant_id: params.tenant_id,
            sales_channel_id: params.sales_channel_id,
            market_id: params.market_id,
            id: params.id,
            package_id: params.package_id,
            language: params.language,
            email: params.email,
          }
        : {
            tenant_id: params.tenant_id,
            sales_channel_id: params.sales_channel_id,
            market_id: params.market_id,
            key: params.key,
            package_id: params.package_id,
            language: params.language,
            email: params.email,
          },
      requestOptions,
    );
  }

  recoverUnauthorized = async (failedAuthorizationToken, _path, response) => {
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
    if (!sharedWithOtherTabs || typeof window === "undefined") return;
    const onStorage = (event: StorageEvent) => {
      if (event.key === storageKey || event.key === null) emit();
    };
    window.addEventListener("storage", onStorage);
    unsubscribeStorage = () => window.removeEventListener("storage", onStorage);
  }

  function onAuthStateChanged(listener: AuthStateListener<ClientSession>): () => void {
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
    if (parent) return null;
    const current = storedSession();
    return current?.type === "signed_in" ? { id: current.token.id, identity_id: current.token.identity_id } : null;
  }

  async function refreshCarried(expected: TokenSet | null): Promise<void> {
    await exclusive(`${storageKey}:refresh`, async () => {
      const current = storedSession();
      if (!expected || !current || current.type !== "signed_in" || current.token.id !== expected.id) {
        throw Object.assign(new ArkyError("session_changed", "The sign-in changed while this request was pending"), {
          statusCode: 401,
        });
      }
      if (current.token.access_token !== expected.access_token) return;
      if (!automaticRefreshPromise) {
        automaticRefreshPromise = refresh().finally(() => {
          automaticRefreshPromise = null;
        });
      }
      await automaticRefreshPromise;
    });
  }

  const carrier: SessionCarrier = {
    credentials: {
      getTokens() {
        if (parent) return null;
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

  return {
    get session(): ClientSession | null {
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

    onAuthStateChanged,

    carrier,

    network: createClientNetworkApi(publicHttpClient),

    tenant: clientApi.tenant,
    category: clientApi.category,
    media: clientApi.media,
    content: clientApi.content,
    forms: clientApi.forms,
    commerce: clientApi.commerce,
    companies: clientApi.companies,
    delegates: createTenantDelegatesApi(httpClient),
    identity: {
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
      changePin,
      deleteMe,
      getMe: me,
      updateMe,
      getMyTenants,
      getFile: identityApi.getFile,
      resubscribe,
      unsubscribe,
      push: identityApi.push,
      bookings: createOwnBookingsApi(httpClient),
    },
    newsletter: {
      requestCode: requestNewsletterCode,
      join: joinNewsletter,
    },
    actions: clientApi.actions,
    experiments: clientApi.experiments,
    pageViews: createClientPageViewsApi(apiConfig),
    support: createClientSupportApi(
      apiConfig,
      (tenantId) => ensureVisitorSession(tenantId, { type: "start_conversation" }),
      flows,
    ),
    broadcast: createClientBroadcastApi(publicHttpClient),
    getSetup,
  };
}

export type ArkyClient = ReturnType<typeof createClientCore>;

export function createClient(options: ClientOptions): ArkyClient {
  return createClientCore(options);
}

export function getClientTenantByKey(
  params: GetClientTenantByKeyParams,
  options?: RequestOptions,
): Promise<ClientNetworkTenant> {
  const key = params.key.trim();
  if (!key) throw new TypeError("Reading a tenant by key needs its key");
  const httpClient = createHttpClient({
    baseUrl: normalizeClientApiUrl(params.apiUrl),
    authStorage: { getTokens: () => null },
    onUnauthorized: () => false,
  });
  return httpClient.get<ClientNetworkTenant>(
    `/v1/client/network-tenants/${encodeURIComponent(requireId(params.network_tenant_id, "network tenant"))}/tenants/by-key/${encodeURIComponent(key)}`,
    options,
  );
}

export function getClientNetworkTenant(
  params: GetClientNetworkTenantParams,
  options?: RequestOptions,
): Promise<ClientNetworkTenant> {
  const httpClient = createHttpClient({
    baseUrl: normalizeClientApiUrl(params.apiUrl),
    authStorage: { getTokens: () => null },
    onUnauthorized: () => false,
  });
  return httpClient.get<ClientNetworkTenant>(
    `/v1/client/network-tenants/${encodeURIComponent(requireId(params.network_tenant_id, "network tenant"))}`,
    options,
  );
}

export function resolveClientTenant(
  params: ResolveClientTenantParams,
  options?: RequestOptions,
): Promise<ClientNetworkTenant> {
  const domain = params.domain.trim();
  if (!domain) throw new TypeError("Resolving a tenant needs the domain it is served on");
  const httpClient = createHttpClient({
    baseUrl: normalizeClientApiUrl(params.apiUrl),
    authStorage: { getTokens: () => null },
    onUnauthorized: () => false,
  });
  return httpClient.get<ClientNetworkTenant>("/v1/client/resolve", { ...options, params: { domain } });
}

export { createOrderToken, isOrderToken, retainOrderToken, replaceOrderToken, readOrderToken } from "./utils/orderToken";
