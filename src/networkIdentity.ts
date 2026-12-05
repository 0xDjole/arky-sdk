import { ArkyApiError, ArkyError } from "./types/apiError";
import type { RequestOptions } from "./types/api";
import type { PaginatedResponse } from "./types/common";
import type { AuthStorage, TokenSet } from "./types/httpClient";
import type {
  EnterNetworkSignInPinParams,
  FindNetworkIdentityBookingsParams,
  NetworkIdentityBooking,
  NetworkIdentityConfig,
  NetworkIdentityCredentials,
  NetworkIdentityLogoutResult,
  NetworkIdentitySignedIn,
  NetworkIdentityStorage,
  RequestNetworkSignInCodeParams,
  VerifyNetworkRecoveryParams,
  VerifyNetworkSignInCodeParams,
} from "./types/networkIdentity";
import type { IdentityRecoveryCompleted } from "./types/network";
import type { AuthToken, ChannelCodeSent, Session, SignInCodeSent, SignInStep } from "./types/session";
import type {
  AddOwnChannelParams,
  ChangeOwnPinParams,
  EnterOwnPinParams,
  Identity,
  RemoveOwnChannelParams,
  UpdateIdentityProfileParams,
  VerifyOwnChannelParams,
} from "./types/user";
import type {
  FindStorefrontNetworkProductsParams,
  SearchStorefrontNetworkTenantsParams,
  StorefrontNetworkProduct,
  StorefrontNetworkTenant,
} from "./types/storefront";
import type { Category, FindStorefrontNetworkCategoriesParams } from "./types/content";
import { createHttpClient, refusedByArky } from "./services/createHttpClient";
import { exclusive } from "./services/sessionLock";
import { isCanonicalId, requireId } from "./utils/ids";
import { isRecord } from "./utils/record";
import { segment } from "./api/paths";
import { createDelegatesApi } from "./api/delegates";

type NetworkIdentityListener = (session: NetworkIdentitySignedIn | null) => void;

type ChosenStorage =
  | { type: "none" }
  | { type: "refused" }
  | { type: "available"; storage: NetworkIdentityStorage };

interface StoredToken {
  id: string;
  identity_id: string;
  access_token: string;
  refresh_token: string;
}

function reportListenerFailure(error: unknown): void {
  console.error("An Arky auth state listener failed", error);
}

function isStoredToken(value: unknown): value is StoredToken {
  return (
    isRecord(value) &&
    isCanonicalId(value.id) &&
    isCanonicalId(value.identity_id) &&
    typeof value.access_token === "string" &&
    value.access_token.length > 0 &&
    typeof value.refresh_token === "string" &&
    value.refresh_token.length > 0
  );
}

function storedToken(answer: AuthToken): StoredToken {
  const token = {
    id: answer.id,
    identity_id: answer.identity_id,
    access_token: answer.access_token,
    refresh_token: answer.refresh_token,
  };
  if (!isStoredToken(token)) throw new ArkyError("answer_mismatch", "The network sign-in answer is invalid");
  return token;
}

function parseStored(raw: string | null): StoredToken | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isRecord(parsed) && parsed.version === 3 && isStoredToken(parsed.token) ? parsed.token : null;
  } catch {
    return null;
  }
}

function sameToken(left: StoredToken | null, right: StoredToken): boolean {
  return (
    left?.id === right.id &&
    left.identity_id === right.identity_id &&
    left.access_token === right.access_token &&
    left.refresh_token === right.refresh_token
  );
}

function sessionChanged(): ArkyError {
  return Object.assign(
    new ArkyError("session_changed", "The network sign-in changed while this request was pending"),
    { statusCode: 401 },
  );
}

function normalizedApiUrl(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) throw new TypeError("A network identity client needs its apiUrl");
  const input = value.trim();
  let parsed: URL;
  try {
    parsed = new URL(input);
  } catch {
    throw new TypeError("A network identity client's apiUrl must be a valid HTTP(S) URL");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new TypeError("A network identity client's apiUrl must use HTTP or HTTPS");
  }
  return input.replace(/\/+$/, "");
}

function chooseStorage(explicit: NetworkIdentityStorage | undefined): ChosenStorage {
  if (explicit) return { type: "available", storage: explicit };
  if (typeof window === "undefined") return { type: "none" };
  try {
    return { type: "available", storage: window.localStorage };
  } catch {
    return { type: "refused" };
  }
}

export function createNetworkIdentity(config: NetworkIdentityConfig) {
  const networkId = requireId(config?.networkId, "network");
  const apiUrl = normalizedApiUrl(config.apiUrl);
  const authBase = `/v1/networks/${segment(networkId)}/auth`;
  const meBase = "/v1/members/me";
  const storageKey = `arky_network_session:v3:${encodeURIComponent(apiUrl)}:${networkId}`;
  const lockKey = `${storageKey}:refresh`;
  const chosen = chooseStorage(config.sessionStorage);
  const storage = chosen.type === "available" ? chosen.storage : null;
  const sharedWithOtherTabs = !config.sessionStorage && chosen.type === "available";
  let storageUnavailable = chosen.type === "refused";
  let memory: StoredToken | null = null;
  let actingFor: string | null = null;
  const listeners = new Set<NetworkIdentityListener>();
  let unsubscribeStorage: (() => void) | null = null;

  function readRaw(): { type: "read"; value: string | null } | { type: "refused" } {
    if (!storage || storageUnavailable) return { type: "refused" };
    try {
      return { type: "read", value: storage.getItem(storageKey) };
    } catch {
      storageUnavailable = true;
      return { type: "refused" };
    }
  }

  function read(): StoredToken | null {
    const raw = readRaw();
    if (raw.type === "refused") return memory;
    memory = parseStored(raw.value);
    return memory;
  }

  const startup = readRaw();
  if (startup.type === "read") {
    memory = parseStored(startup.value);
    if (startup.value && !memory && storage) {
      try {
        storage.removeItem(storageKey);
      } catch {
        storageUnavailable = true;
      }
    }
  }

  function toPublic(token: StoredToken | null): NetworkIdentitySignedIn | null {
    return token ? { id: token.id, identity_id: token.identity_id } : null;
  }

  function emit(): void {
    const current = toPublic(read());
    for (const listener of listeners) {
      Promise.resolve()
        .then(() => listener(current))
        .catch(reportListenerFailure);
    }
  }

  function write(token: StoredToken | null): void {
    memory = token;
    if (storage && !storageUnavailable) {
      try {
        if (token) storage.setItem(storageKey, JSON.stringify({ version: 3, token }));
        else storage.removeItem(storageKey);
      } catch {
        storageUnavailable = true;
      }
    }
    emit();
  }

  const publicHttpClient = createHttpClient({
    baseUrl: apiUrl,
    authStorage: { getTokens: () => null },
    onUnauthorized: () => false,
  });

  async function rotate(expected: StoredToken): Promise<StoredToken> {
    let answer: AuthToken;
    try {
      answer = await publicHttpClient.post<AuthToken>("/v1/auth/refresh", { refresh_token: expected.refresh_token });
    } catch (error) {
      if (
        error instanceof ArkyApiError &&
        refusedByArky({ status: error.statusCode, data: error.response }) &&
        sameToken(read(), expected)
      ) {
        write(null);
      }
      throw error;
    }
    const next = storedToken(answer);
    if (next.id !== expected.id || next.identity_id !== expected.identity_id) {
      throw new ArkyError("answer_mismatch", "The network session refresh named another session");
    }
    return next;
  }

  async function refreshCredentials(expected: TokenSet | null): Promise<void> {
    await exclusive(lockKey, async () => {
      const current = read();
      if (!expected || !current || current.id !== expected.id) throw sessionChanged();
      if (current.access_token !== expected.access_token) return;
      const next = await rotate(current);
      if (!sameToken(read(), current)) throw sessionChanged();
      write(next);
    });
  }

  const authStorage: AuthStorage = {
    getTokens() {
      const current = read();
      return current ? { id: current.id, access_token: current.access_token, refresh_token: current.refresh_token } : null;
    },
  };

  const httpClient = createHttpClient({ baseUrl: apiUrl, authStorage, refreshCredentials, actAs: () => actingFor });

  const credentials: NetworkIdentityCredentials = {
    getTokens: () => authStorage.getTokens(),
    refresh: refreshCredentials,
  };

  function keepSignedIn(answer: AuthToken, sessionId: string): AuthToken {
    if (answer.id !== sessionId) {
      throw new ArkyError("answer_mismatch", "The network sign-in answer names another session");
    }
    actingFor = null;
    write(storedToken(answer));
    return answer;
  }

  function watchOtherTabs(): void {
    if (unsubscribeStorage || !sharedWithOtherTabs || typeof window === "undefined") return;
    const onStorage = (event: StorageEvent) => {
      if (event.key === storageKey || event.key === null) emit();
    };
    window.addEventListener("storage", onStorage);
    unsubscribeStorage = () => window.removeEventListener("storage", onStorage);
  }

  return {
    credentials,

    get session(): NetworkIdentitySignedIn | null {
      return toPublic(read());
    },

    get isAuthenticated(): boolean {
      return read() !== null;
    },

    get sessionStorageUnavailable(): boolean {
      return storageUnavailable;
    },

    get actAs(): string | null {
      return actingFor;
    },

    setActAs(identityId: string | null): void {
      if (identityId === null) {
        actingFor = null;
        return;
      }
      if (!read()) throw new ArkyError("no_session", "Acting for an identity needs the network sign-in");
      actingFor = requireId(identityId, "acted-on identity");
    },

    delegates: createDelegatesApi(httpClient, `/v1/networks/${segment(networkId)}/delegates`),

    onAuthStateChanged(listener: NetworkIdentityListener): () => void {
      listeners.add(listener);
      watchOtherTabs();
      const current = toPublic(read());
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

    requestCode(params: RequestNetworkSignInCodeParams, options?: RequestOptions): Promise<SignInCodeSent> {
      return publicHttpClient.post<SignInCodeSent>(
        `${authBase}/code`,
        { session_id: requireId(params.session_id, "network sign-in"), channel: params.channel },
        options,
      );
    },

    async verify(params: VerifyNetworkSignInCodeParams, options?: RequestOptions): Promise<SignInStep> {
      const sessionId = requireId(params.session_id, "network sign-in");
      const answer = await publicHttpClient.post<SignInStep>(
        `${authBase}/verify`,
        { session_id: sessionId, code: params.code },
        options,
      );
      if (answer.type === "signed_in") keepSignedIn(answer.token, sessionId);
      return answer;
    },

    async enterPin(params: EnterNetworkSignInPinParams, options?: RequestOptions): Promise<AuthToken> {
      const sessionId = requireId(params.session_id, "network sign-in");
      const answer = await publicHttpClient.post<AuthToken>(
        `${authBase}/pin`,
        { session_id: sessionId, pin: params.pin },
        options,
      );
      return keepSignedIn(answer, sessionId);
    },

    async refresh(): Promise<NetworkIdentitySignedIn> {
      const requested = read();
      if (!requested) throw new ArkyError("no_session", "Refreshing needs the network sign-in");
      return exclusive(lockKey, async () => {
        if (!sameToken(read(), requested)) throw sessionChanged();
        const next = await rotate(requested);
        if (!sameToken(read(), requested)) throw sessionChanged();
        write(next);
        return { id: next.id, identity_id: next.identity_id };
      });
    },

    async logout(): Promise<NetworkIdentityLogoutResult> {
      const requested = read();
      actingFor = null;
      if (!requested) return { type: "local_only" };
      try {
        await httpClient.post<unknown>("/v1/auth/logout", undefined);
        return { type: "ended", session_id: requested.id };
      } catch {
        return { type: "unconfirmed", session_id: requested.id };
      } finally {
        if (read()?.id === requested.id) write(null);
      }
    },

    async getMe(options?: RequestOptions): Promise<Identity | null> {
      if (!read()) return null;
      return httpClient.get<Identity>(meBase, options);
    },

    updateProfile(params: UpdateIdentityProfileParams, options?: RequestOptions): Promise<Identity> {
      return httpClient.patch<Identity>(
        meBase,
        { blocks: params.blocks, expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    getSession(options?: RequestOptions): Promise<Session> {
      return httpClient.get<Session>("/v1/auth/session", options);
    },

    enterSessionPin(params: EnterOwnPinParams, options?: RequestOptions): Promise<Session> {
      return httpClient.post<Session>("/v1/auth/pin", { pin: params.pin }, options);
    },

    changePin(params: ChangeOwnPinParams, options?: RequestOptions): Promise<Session> {
      return httpClient.post<Session>("/v1/auth/pin/change", { pin: params.pin, new_pin: params.new_pin }, options);
    },

    verifyRecovery(params: VerifyNetworkRecoveryParams, options?: RequestOptions): Promise<IdentityRecoveryCompleted> {
      return publicHttpClient.post<IdentityRecoveryCompleted>(
        `${authBase}/recovery/verify`,
        { session_id: requireId(params.session_id, "recovery session"), code: params.code },
        options,
      );
    },

    async deleteMe(options?: RequestOptions): Promise<Identity> {
      const requested = read();
      if (!requested) throw new ArkyError("no_session", "Deleting the identity needs its own sign-in");
      const answer = await httpClient.delete<Identity>(meBase, options);
      actingFor = null;
      if (read()?.id === requested.id) write(null);
      return answer;
    },

    channel: {
      requestCode(params: AddOwnChannelParams, options?: RequestOptions): Promise<ChannelCodeSent> {
        return httpClient.post<ChannelCodeSent>("/v1/auth/channels/code", { channel: params.channel }, options);
      },

      verify(params: VerifyOwnChannelParams, options?: RequestOptions): Promise<Session> {
        return httpClient.post<Session>("/v1/auth/channels/verify", { channel: params.channel, code: params.code }, options);
      },

      remove(params: RemoveOwnChannelParams, options?: RequestOptions): Promise<Session> {
        return httpClient.post<Session>("/v1/auth/channels/remove", { channel: params.channel }, options);
      },
    },

    category: {
      find(params: FindStorefrontNetworkCategoriesParams = {}, options?: RequestOptions): Promise<PaginatedResponse<Category>> {
        return publicHttpClient.get<PaginatedResponse<Category>>(`/v1/storefront/networks/${segment(networkId)}/categories`, {
          ...options,
          params: { type: params.type, parent_id: params.parent_id, limit: params.limit, cursor: params.cursor },
        });
      },
    },

    bookings: {
      find(params: FindNetworkIdentityBookingsParams = {}, options?: RequestOptions): Promise<PaginatedResponse<NetworkIdentityBooking>> {
        return httpClient.get<PaginatedResponse<NetworkIdentityBooking>>(`/v1/networks/${segment(networkId)}/user/bookings`, {
          ...options,
          params: { limit: params.limit, cursor: params.cursor },
        });
      },
    },

    product: {
      find(params: FindStorefrontNetworkProductsParams, options?: RequestOptions): Promise<PaginatedResponse<StorefrontNetworkProduct>> {
        return publicHttpClient.get<PaginatedResponse<StorefrontNetworkProduct>>(`/v1/storefront/networks/${segment(networkId)}/products`, {
          ...options,
          params: { category_id: params.category_id, limit: params.limit, cursor: params.cursor },
        });
      },
    },

    tenant: {
      search(
        params: SearchStorefrontNetworkTenantsParams = {},
        options?: RequestOptions,
      ): Promise<PaginatedResponse<StorefrontNetworkTenant>> {
        return publicHttpClient.get<PaginatedResponse<StorefrontNetworkTenant>>(
          `/v1/storefront/networks/${segment(networkId)}/tenants`,
          {
            ...options,
            params: {
              query: params.query,
              city: params.city,
              category_ids: params.category_ids,
              limit: params.limit,
              cursor: params.cursor,
            },
          },
        );
      },
    },
  };
}

export type NetworkIdentityClient = ReturnType<typeof createNetworkIdentity>;
