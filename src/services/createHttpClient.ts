import { DEFAULT_REQUEST_TIMEOUT_MS } from "../constants";
import { buildQueryString, type QueryParams } from "../utils/queryParams";
import { orderTokenOptions } from "../utils/orderToken";
import { ArkyApiError, ArkyNetworkError } from "../types/apiError";
import type { RefusalCode } from "../types/refusalCodes";
import { sessionChanged } from "./requestAuthority";
import { isRecord } from "../utils/record";

import type { HttpClient, HttpClientConfig, ServerError, TransportOptions } from "../types/httpClient";
export type { TokenSet, AuthStorage, RequestSuccessContext, RequestErrorContext, RequestOptions, HttpClient, HttpClientConfig } from "../types/httpClient";

export function callerHeaders(
  supplied?: Record<string, string>,
  forced: Record<string, string> = {},
  allowCartToken = false,
): Record<string, string> {
  const reserved = new Set([
    "authorization",
    "x-arky-act-as",
    ...(allowCartToken ? [] : ["x-arky-cart-token"]),
    ...Object.keys(forced).map((key) => key.toLowerCase()),
  ]);
  return Object.fromEntries(Object.entries(supplied ?? {}).filter(([key]) => !reserved.has(key.toLowerCase())));
}

function isValidationError(value: unknown): value is { field: string; error: string } {
  return isRecord(value) && typeof value.field === "string" && typeof value.error === "string";
}

function arkyRefusal(payload: unknown, statusCode: number): ServerError | null {
  if (!isRecord(payload) || payload.status_code !== statusCode) return null;
  if (typeof payload.error !== "string" || typeof payload.message !== "string") return null;
  const validationErrors = Array.isArray(payload.validation_errors)
    ? payload.validation_errors.filter(isValidationError).map(({ field, error }) => ({ field, error }))
    : [];
  return { message: payload.message, error: payload.error as RefusalCode, statusCode, validationErrors };
}

export { arkyRefusal };

export function reportHookFailure(error: unknown): void {
  console.error("An Arky request hook failed", error);
}

export function refusedByArky(response: { status: number; data: unknown }): boolean {
  if (!isRecord(response.data) || response.data.status_code !== response.status) return false;
  return (
    (response.status === 401 && response.data.error === "GENERAL.UNAUTHENTICATED") ||
    (response.status === 403 && response.data.error === "GENERAL.UNAUTHORIZED")
  );
}

export function createHttpClient(cfg: HttpClientConfig): HttpClient {
  const { authStorage } = cfg;

  function resolveTimeoutMs(value: number | undefined): number {
    const candidate = value ?? cfg.timeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS;
    if (typeof candidate !== "number" || !Number.isFinite(candidate) || candidate <= 0) {
      throw new TypeError("Arky request timeoutMs must be a positive finite number");
    }
    return candidate;
  }

  async function request<T>(
    method: string,
    path: string,
    body?: unknown,
    options?: TransportOptions<T>,
    answer: "json" | "html" | "stream" = "json",
  ): Promise<T> {
    cfg.assertTarget?.(path);
    if (!cfg.clientMode && (options?.locale !== undefined || options?.market !== undefined)) {
      throw new TypeError("A per-call locale or market is a client request option");
    }

    const forcedHeaders =
      typeof cfg.forcedHeaders === "function"
        ? cfg.forcedHeaders({ locale: options?.locale, market: options?.market })
        : cfg.forcedHeaders || {};
    const read = method === "GET" || (method === "POST" && /\/(query|quote|future-delivery-quote|linked)$/.test(path));
    const lifetime = cfg.authority?.();
    const assertCurrent = () => {
      if (lifetime !== cfg.authority?.()) throw sessionChanged();
    };

    const canCarryOrderToken =
      !path.endsWith("/query") &&
      /^\/v1\/spaces\/[^/]+\/(orders|returns|order-invoices|fiscal-receipts)(\/|$)|^\/v1\/spaces\/[^/]+\/carts\/(links\/|accept$)/.test(
        path,
      );
    const normalizedOptions =
      canCarryOrderToken && options?.order_token !== undefined
        ? (orderTokenOptions(options as unknown as Parameters<typeof orderTokenOptions>[0]) as TransportOptions<T>)
        : options;
    const canCarryCartToken = !path.endsWith("/query") && /^\/v1\/spaces\/[^/]+\/carts(\/|$)/.test(path);
    const multipart = typeof FormData !== "undefined" && body instanceof FormData;
    const headers: Record<string, string> = {
      Accept: answer === "html" ? "text/html" : answer === "stream" ? "text/event-stream" : "application/json",
      ...(multipart ? {} : { "Content-Type": "application/json" }),
      ...callerHeaders(normalizedOptions?.headers, forcedHeaders, canCarryCartToken),
      ...forcedHeaders,
    };

    const tokens = authStorage.getTokens();

    if (tokens?.access_token) {
      headers["Authorization"] = `Bearer ${tokens.access_token}`;
      const actingFor = cfg.actAs?.() ?? null;
      if (actingFor) headers["X-Arky-Act-As"] = actingFor;
    }

    const requestParams = options?.params as QueryParams | undefined;
    const finalPath = requestParams
      ? path + buildQueryString(requestParams)
      : path;

    const timeoutMs = resolveTimeoutMs(options?.timeoutMs);
    const baseFetchOptions: RequestInit = {
      method,
      headers,
      redirect: cfg.redirect ?? "follow",
    };
    if (method !== "GET" && body !== undefined) {
      baseFetchOptions.body = multipart
        ? (body as FormData)
        : body instanceof URLSearchParams
          ? body.toString()
          : JSON.stringify(body);
    }

    const fullUrl = `${cfg.baseUrl}${finalPath}`;
    async function attempt(retried: boolean): Promise<T> {
      let res: Response;
      let data: unknown;
      const startedAt = performance.now();
      const attemptController = new AbortController();
      let timedOut = false;
      const externalSignal = options?.signal;
      const authoritySignal = read || answer === "stream" ? lifetime : undefined;

      const onExternalAbort = () => attemptController.abort(externalSignal?.reason);
      const onAuthorityAbort = () => attemptController.abort(authoritySignal?.reason);

      if (externalSignal) {
        if (externalSignal.aborted) attemptController.abort(externalSignal.reason);
        else externalSignal.addEventListener("abort", onExternalAbort, { once: true });
      }
      if (authoritySignal) {
        if (authoritySignal.aborted) attemptController.abort(authoritySignal.reason);
        else authoritySignal.addEventListener("abort", onAuthorityAbort, { once: true });
      }

      const timer = setTimeout(() => {
        timedOut = true;
        attemptController.abort();
      }, timeoutMs);

      const cleanupListeners = () => {
        externalSignal?.removeEventListener("abort", onExternalAbort);
        authoritySignal?.removeEventListener("abort", onAuthorityAbort);
      };

      const fetchOptions: RequestInit = {
        ...baseFetchOptions,
        signal: attemptController.signal,
      };

      try {
        try {
          res = await fetch(fullUrl, fetchOptions);
        } catch (error) {
          if (read || answer === "stream") assertCurrent();
          const aborted = Boolean(externalSignal?.aborted) || (
            !timedOut &&
            error instanceof Error &&
            error.name === "AbortError"
          );
          const err = new ArkyNetworkError(
            timedOut ? "timeout" : aborted ? "aborted" : "network",
            timedOut
              ? `Request timed out after ${timeoutMs}ms`
              : error instanceof Error
                ? error.message
                : "Network request failed",
            { method, url: fullUrl },
          );
          if (options?.onError && !read) {
            Promise.resolve(
              options.onError({ error: err, method, url: fullUrl, aborted }),
            ).catch(reportHookFailure);
          }
          throw err;
        }

        if (read || answer === "stream") assertCurrent();
        if (res.ok && answer === "stream") {
          clearTimeout(timer);
          if (!res.body) {
            const err = new ArkyNetworkError("unreadable_answer", "Arky answered without a readable event stream", {
              method,
              url: fullUrl,
              statusCode: res.status,
            });
            if (options?.onError) {
              Promise.resolve(
                options.onError({
                  error: err,
                  method,
                  url: fullUrl,
                  status: res.status,
                }),
              ).catch(reportHookFailure);
            }
            throw err;
          }
          if (options?.onSuccess) {
            Promise.resolve(
              options.onSuccess({
                data: res as T,
                method,
                url: fullUrl,
                status: res.status,
                duration_ms: performance.now() - startedAt,
              }),
            ).catch(reportHookFailure);
          }
          return res as T;
        }

        const contentLength = res.headers.get("content-length");
        const contentType = res.headers.get("content-type");
        const page = res.ok && answer === "html";
        const readable = contentLength !== "0" && Boolean(contentType?.includes(page ? "text/html" : "application/json"));
        if (res.ok && res.status !== 204 && !readable) {
          const err = new ArkyNetworkError("unreadable_answer", page ? "Arky answered without a readable page" : "Arky answered without a readable JSON body", {
            method,
            url: fullUrl,
            statusCode: res.status,
          });
          if (options?.onError && !read) {
            Promise.resolve(
              options.onError({
                error: err,
                method,
                url: fullUrl,
                status: res.status,
              }),
            ).catch(reportHookFailure);
          }
          throw err;
        }

        try {
          if (res.status === 204) {
            data = undefined;
          } else if (!readable) {
            data = {};
          } else {
            data = page ? await res.text() : await res.json();
          }
        } catch (error) {
          if (read) assertCurrent();
          const aborted = Boolean(externalSignal?.aborted);
          const err = timedOut
            ? new ArkyNetworkError("timeout", `Request timed out after ${timeoutMs}ms`, { method, url: fullUrl })
            : new ArkyNetworkError("unreadable_answer", "Failed to parse response", {
                method,
                url: fullUrl,
                statusCode: res.status,
              });
          if (options?.onError && !read) {
            Promise.resolve(
              options.onError({
                error: err,
                method,
                url: fullUrl,
                status: res.status,
                ...(timedOut || aborted ? { aborted } : {}),
              }),
            ).catch(reportHookFailure);
          }
          throw err;
        }
      } finally {
        clearTimeout(timer);
        cleanupListeners();
      }

      if (read || res.status === 401) assertCurrent();
      if (res.status === 401 && !retried && !options?.signal?.aborted) {
        let recovered = false;
        if (cfg.onUnauthorized) {
          const authorization = Object.entries(headers).find(([name]) => name.toLowerCase() === "authorization")?.[1];
          recovered = await cfg.onUnauthorized({
            hadAuthorization: Boolean(authorization),
            authorizationToken: authorization?.replace(/^Bearer\s+/i, "") || null,
            path,
            response: { status: res.status, data },
          });
        } else if (cfg.refreshCredentials && tokens && refusedByArky({ status: res.status, data })) {
          await cfg.refreshCredentials(tokens);
          recovered = true;
        }
        if (recovered) {
          assertCurrent();
          const refreshed = authStorage.getTokens();
          if (!tokens?.id || refreshed?.id !== tokens.id || !refreshed.access_token) throw sessionChanged();
          headers["Authorization"] = `Bearer ${refreshed.access_token}`;
          return attempt(true);
        }
      }

      if (!res.ok) {
        const refusal = arkyRefusal(data, res.status);
        if (!refusal) {
          const err = new ArkyNetworkError("unreadable_answer", "The refused answer carries no Arky refusal", {
            method,
            url: fullUrl,
            statusCode: res.status,
          });
          if (options?.onError && !read) {
            Promise.resolve(
              options.onError({
                error: err,
                method,
                url: fullUrl,
                status: res.status,
              }),
            ).catch(reportHookFailure);
          }
          throw err;
        }
        const err = new ArkyApiError({
          message: refusal.message,
          code: refusal.error,
          response: data,
          statusCode: refusal.statusCode,
          validationErrors: refusal.validationErrors,
          method,
          url: fullUrl,
        });
        if (options?.onError && !read) {
          Promise.resolve(
            options.onError({
              error: err,
              method,
              url: fullUrl,
              status: res.status,
              response: refusal,
              duration_ms: performance.now() - startedAt,
            }),
          ).catch(reportHookFailure);
        }
        cfg.onRefused?.(err);
        throw err;
      }

      if (options?.onSuccess && !read) {
        Promise.resolve(
          options.onSuccess({
            data: data as T,
            method,
            url: fullUrl,
            status: res.status,
            duration_ms: performance.now() - startedAt,
          }),
        ).catch(reportHookFailure);
      }
      return data as T;
    }
    return attempt(false);
  }

  return {
    get: <T>(path: string, opts?: TransportOptions<T>) =>
      request<T>("GET", path, undefined, opts),
    getHtml: (path: string, opts?: TransportOptions<string>) =>
      request<string>("GET", path, undefined, opts, "html"),
    post: <T>(path: string, body: unknown, opts?: TransportOptions<T>) =>
      request<T>("POST", path, body, opts),
    postStream: (path: string, body: unknown, opts?: TransportOptions<Response>) =>
      request<Response>("POST", path, body, opts, "stream"),
    put: <T>(path: string, body: unknown, opts?: TransportOptions<T>) =>
      request<T>("PUT", path, body, opts),
    patch: <T>(path: string, body: unknown, opts?: TransportOptions<T>) =>
      request<T>("PATCH", path, body, opts),
    delete: <T>(path: string, opts?: TransportOptions<T>, body?: unknown) =>
      request<T>("DELETE", path, body, opts),
  };
}
