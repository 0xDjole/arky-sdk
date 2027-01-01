import type { ArkyApiError } from "../types/apiError";
import type { EmailContact } from "../types/common";
import type { AuthStorage, HttpClient } from "./createHttpClient";
import type { TokenSet } from "../types/httpClient";

export interface ApiConfig {
  httpClient: HttpClient;
  baseUrl: string;
  authStorage: AuthStorage;
}

export interface StorefrontFlowContext {
  appId(label: string): string;
  appOrderToken(): string;
  pendingKey(flow: string, target: string): string;
  locale(options?: { locale?: string }): string;
  verifiedContact(): EmailContact | null;
  confirmedEmail(email: string): EmailContact | null;
}

export interface StorefrontWriteContext {
  flows?: StorefrontFlowContext;
  prepareSession?: (spaceId: string) => Promise<void>;
  identityId?: () => string | null;
  hasSession?: () => boolean;
  authority?: () => AbortSignal;
  onRefused?: (error: ArkyApiError) => void;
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
