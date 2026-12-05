import type { EmailContact } from "../types/common";
import type { ProvedChannel } from "../types/session";
import type { AuthStorage, HttpClient } from "./createHttpClient";

export interface ApiConfig {
  httpClient: HttpClient;
  baseUrl: string;
  authStorage: AuthStorage;
}

export interface StorefrontApiConfig {
  httpClient: HttpClient;
  ownHttpClient: HttpClient;
  publicHttpClient: HttpClient;
  apiUrl: string;
  tenantId: string;
  salesChannelId: string;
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

export interface AdminSessionInternal {
  id: string;
  access_token: string;
  refresh_token: string;
  signed_in_with?: ProvedChannel;
}

export type AdminSessionUpdater = (
  updater: (prev: AdminSessionInternal | null) => AdminSessionInternal | null,
) => void;
