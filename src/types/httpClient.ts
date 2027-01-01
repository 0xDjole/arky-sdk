import type { QueryParams } from "../utils/queryParams";
import type { ArkyApiError } from "./apiError";
import type { RefusalCode } from "./refusalCodes";

export interface TokenSet {
  id?: string;
  access_token: string;
  refresh_token?: string;
}

export interface AuthStorage {
  getTokens(): TokenSet | null;
}

export interface RequestSuccessContext<T = unknown> {
  data: T;
  method: string;
  url: string;
  status: number;
  request?: unknown;
  duration_ms?: number;
}

export interface RequestErrorContext {
  error: unknown;
  method: string;
  url: string;
  status?: number;
  request?: unknown;
  response?: unknown;
  duration_ms?: number;
  aborted?: boolean;
}

export interface AdminRequestOptions<T = unknown> {
  headers?: Record<string, string>;
  signal?: AbortSignal;
  timeoutMs?: number;
  onSuccess?: (ctx: RequestSuccessContext<T>) => void | Promise<void>;
  onError?: (ctx: RequestErrorContext) => void | Promise<void>;
}

export interface RequestOptions<T = unknown> extends AdminRequestOptions<T> {
  order_token?: string | null;
  locale?: string;
  market?: string;
}

export type StorefrontRequestOptions<T = unknown> = RequestOptions<T>;

export type TransportOptions<T = unknown> = RequestOptions<T> & { params?: QueryParams };

export type RequestContextOverride = Pick<RequestOptions, "locale" | "market">;

export interface HttpClient {
  get<T>(path: string, opts?: TransportOptions<T>): Promise<T>;
  getHtml(path: string, opts?: TransportOptions<string>): Promise<string>;
  post<T>(path: string, body: unknown, opts?: TransportOptions<T>): Promise<T>;
  postStream(path: string, body: unknown, opts?: TransportOptions<Response>): Promise<Response>;
  put<T>(path: string, body: unknown, opts?: TransportOptions<T>): Promise<T>;
  patch<T>(path: string, body: unknown, opts?: TransportOptions<T>): Promise<T>;
  delete<T>(path: string, opts?: TransportOptions<T>, body?: unknown): Promise<T>;
}

export interface HttpClientConfig {
  baseUrl: string;
  authStorage: AuthStorage;
  clientMode?: boolean;
  forcedHeaders?: Record<string, string> | ((context: RequestContextOverride) => Record<string, string>);
  onUnauthorized?: (context: {
    hadAuthorization: boolean;
    authorizationToken: string | null;
    path: string;
    response: { status: number; data: unknown };
  }) => boolean | Promise<boolean>;
  refreshCredentials?: (expected: TokenSet | null) => Promise<void>;
  actAs?: () => string | null;
  authority?: () => AbortSignal;
  assertTarget?: (path: string) => void;
  onRefused?: (error: ArkyApiError) => void;
  redirect?: RequestRedirect;
  timeoutMs?: number;
}

export interface ServerError {
  message: string;
  error: RefusalCode;
  statusCode: number;
  validationErrors: Array<{ field: string; error: string }>;
}
