import { DEFAULT_API_URL } from "./constants";
import { ArkyError, isArkyApiError } from "./types/apiError";
import type { ChallengeWidget } from "./types/content";

export type BotCheckAppearance = "always" | "execute" | "interaction-only";

interface TurnstileRenderOptions {
  sitekey: string;
  appearance: BotCheckAppearance;
  callback: (token: string) => void;
  "expired-callback": () => void;
  "error-callback": () => boolean;
}

interface TurnstileApi {
  render(container: HTMLElement, options: TurnstileRenderOptions): string;
  reset(widgetId: string): void;
  remove(widgetId: string): void;
}

interface TurnstileGlobal {
  turnstile?: TurnstileApi;
}

export interface FormBotCheck {
  take(): Promise<string>;
  reset(): void;
  remove(): void;
}

export interface MountBotCheckOptions {
  apiUrl?: string;
  appearance?: BotCheckAppearance;
  onToken?: (token: string | null) => void;
  onError?: (error: Error) => void;
}

const botCheckErrorBrand = Symbol.for("arky.botCheck.BotCheckUnavailableError");

export class BotCheckUnavailableError extends ArkyError {
  readonly name = "BotCheckUnavailableError";
  readonly code = "CHALLENGE_UNAVAILABLE" as const;
  readonly [botCheckErrorBrand] = true;

  static [Symbol.hasInstance](value: unknown): boolean {
    return value instanceof Error && botCheckErrorBrand in value;
  }

  constructor(message = "The form bot check could not run") {
    super("CHALLENGE_UNAVAILABLE", message);
  }
}

const refusalCodes = [
  "RECORD.CHALLENGE_REQUIRED",
  "RECORD.CHALLENGE_REFUSED",
  "AUTOMATION.CHALLENGE_REQUIRED",
  "AUTOMATION.CHALLENGE_REFUSED",
  "ANONYMOUS_SESSION.CHALLENGE_FAILED",
] as const;

export function isBotCheckRefusal(error: unknown): boolean {
  return isArkyApiError(error) && refusalCodes.some((code) => code === error.code);
}

export function botCheckSiteKey(challenge: ChallengeWidget | null | undefined): string | null {
  return challenge?.type === "turnstile" ? challenge.site_key : null;
}

export function botCheckScriptUrl(apiUrl?: string): string {
  const input = apiUrl?.trim() || DEFAULT_API_URL;
  let parsed: URL;
  try {
    parsed = new URL(input);
  } catch {
    throw new TypeError("Arky apiUrl must be a valid HTTP(S) URL");
  }
  if ((parsed.protocol !== "http:" && parsed.protocol !== "https:") || parsed.origin === "null") {
    throw new TypeError("Arky apiUrl must use HTTP or HTTPS");
  }
  const defaultOrigin = new URL(DEFAULT_API_URL).origin;
  return parsed.origin === defaultOrigin
    ? "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
    : `${parsed.origin}/v1/simulator/turnstile/turnstile/v0/api.js`;
}

const loadingByUrl = new Map<string, Promise<TurnstileApi>>();

function globalTurnstile(): TurnstileApi | undefined {
  return (globalThis as TurnstileGlobal).turnstile;
}

function loadTurnstile(url: string): Promise<TurnstileApi> {
  if (typeof document === "undefined") {
    return Promise.reject(new BotCheckUnavailableError());
  }
  const current = globalTurnstile();
  const existingScript = document.querySelector(`script[src="${url}"]`);
  const existing = loadingByUrl.get(url);
  if (existing && (current || existingScript)) return existing;
  if (existing) loadingByUrl.delete(url);
  if (current && existingScript) {
    return Promise.resolve(current);
  }
  const promise = new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = url;
    script.async = true;
    script.addEventListener("load", () => {
      const api = globalTurnstile();
      if (api) resolve(api);
      else {
        loadingByUrl.delete(url);
        reject(new BotCheckUnavailableError());
      }
    });
    script.addEventListener("error", () => {
      script.remove();
      loadingByUrl.delete(url);
      reject(new BotCheckUnavailableError());
    });
    document.head.append(script);
  });
  loadingByUrl.set(url, promise);
  return promise;
}

export function mountBotCheck(
  container: HTMLElement,
  challenge: ChallengeWidget | string,
  options?: MountBotCheckOptions,
): FormBotCheck {
  const siteKey = typeof challenge === "string" ? challenge : botCheckSiteKey(challenge);
  if (!siteKey) {
    throw new TypeError("A Turnstile bot check requires a site key");
  }
  const url = botCheckScriptUrl(options?.apiUrl);
  const appearance = options?.appearance ?? "interaction-only";
  let token: string | null = null;
  let failed = false;
  let unloaded = false;
  let removed = false;
  let widgetId: string | null = null;
  let waiter: { resolve: (value: string) => void; reject: (error: Error) => void } | null = null;

  function solved(value: string) {
    failed = false;
    options?.onToken?.(value);
    const current = waiter;
    waiter = null;
    if (current) current.resolve(value);
    else token = value;
  }

  function broke(error = new BotCheckUnavailableError()) {
    token = null;
    failed = true;
    options?.onToken?.(null);
    options?.onError?.(error);
    const current = waiter;
    waiter = null;
    current?.reject(error);
  }

  const ready = loadTurnstile(url).then((turnstile) => {
    if (!removed) {
      widgetId = turnstile.render(container, {
        sitekey: siteKey,
        appearance,
        callback: solved,
        "expired-callback": () => {
          token = null;
          options?.onToken?.(null);
        },
        "error-callback": () => {
          broke();
          return true;
        },
      });
    }
    return turnstile;
  });
  ready.catch((error: unknown) => {
    unloaded = true;
    broke(
      error instanceof BotCheckUnavailableError
        ? error
        : new BotCheckUnavailableError(error instanceof Error ? error.message : undefined),
    );
  });

  return {
    take() {
      if (removed || failed) return Promise.reject(new BotCheckUnavailableError());
      if (token !== null) {
        const value = token;
        token = null;
        return Promise.resolve(value);
      }
      if (waiter !== null) {
        return Promise.reject(new BotCheckUnavailableError("A form bot check token request is already in progress"));
      }
      return new Promise<string>((resolve, reject) => {
        waiter = { resolve, reject };
      });
    },
    reset() {
      if (removed) return;
      token = null;
      failed = unloaded;
      options?.onToken?.(null);
      void ready.then(
        (turnstile) => {
          if (widgetId !== null && !removed) turnstile.reset(widgetId);
        },
        () => undefined,
      );
    },
    remove() {
      removed = true;
      token = null;
      failed = true;
      const current = waiter;
      waiter = null;
      current?.reject(new BotCheckUnavailableError());
      void ready.then(
        (turnstile) => {
          if (widgetId !== null) turnstile.remove(widgetId);
        },
        () => undefined,
      );
    },
  };
}

export async function sendWithBotCheck<T>(
  botCheck: FormBotCheck | null,
  send: (token: string | undefined) => Promise<T>,
): Promise<T> {
  if (!botCheck) return send(undefined);
  try {
    try {
      return await send(await botCheck.take());
    } catch (error) {
      if (!isBotCheckRefusal(error)) throw error;
      botCheck.reset();
      return await send(await botCheck.take());
    }
  } finally {
    botCheck.reset();
  }
}
