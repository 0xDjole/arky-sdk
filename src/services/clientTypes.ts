import type { EmailContact } from "../types/common";
import type { ProvedChannel } from "../types/session";
import type { AuthStorage, HttpClient } from "./createHttpClient";
import type { TokenSet } from "../types/httpClient";

export interface ApiConfig {
  httpClient: HttpClient;
  baseUrl: string;
  authStorage: AuthStorage;
}

export interface ClientApiConfig {
  httpClient: HttpClient;
  ownHttpClient: HttpClient;
  publicHttpClient: HttpClient;
  apiUrl: string;
  authStorage: AuthStorage;
  actAs?: () => string | null;
  authority: () => AbortSignal;
  refreshAuth?: (context: {
    hadAuthorization: boolean;
    authorizationToken: string | null;
    path: string;
    response: { status: number; data: unknown };
  }) => Promise<boolean>;
  onRefused?: (error: import("../types/apiError").ArkyApiError) => void;
}

export interface ClientFlowContext {
  appId(label: string): string;
  appOrderToken(): string;
  pendingKey(flow: string, target: string): string;
  locale(options?: { locale?: string }): string;
  verifiedContact(): EmailContact | null;
  confirmedEmail(email: string): EmailContact | null;
}

export interface CarriedSignIn {
  id: string;
  identity_id: string;
}

export interface SessionCarrier {
  readonly credentials: {
    getTokens(): TokenSet | null;
    refresh(expected: TokenSet | null): Promise<void>;
  };
  readonly signedIn: CarriedSignIn | null;
  readonly sessionStorageUnavailable: boolean;
  onSignedInChanged(listener: (signedIn: CarriedSignIn | null) => void): () => void;
}

export interface ParentSession {
  readonly carrier: SessionCarrier;
}

export interface AdminSessionStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface AdminSessionInternal {
  id: string;
  identity_id: string;
  access_token: string;
  refresh_token: string;
  signed_in_with?: ProvedChannel;
}

export type AdminSessionUpdater = (
  updater: (prev: AdminSessionInternal | null) => AdminSessionInternal | null,
) => void;
