import { ArkyError } from "../types/apiError";

interface Principal {
  id: string;
  identity_id: string;
  type?: string;
}

export function sessionChanged(): ArkyError {
  return Object.assign(new ArkyError("session_changed", "The session changed while this request was pending"), {
    statusCode: 401,
  });
}

export function createRequestAuthority(read: () => Principal | null, invalidate?: () => void) {
  let principal = read();
  let actingFor: string | null = null;
  let controller = new AbortController();

  function reset(next: string | null = null): void {
    const previous = controller;
    controller = new AbortController();
    actingFor = next;
    invalidate?.();
    previous.abort();
  }

  function current(): AbortSignal {
    const next = read();
    if (next?.id !== principal?.id || next?.identity_id !== principal?.identity_id || next?.type !== principal?.type) {
      principal = next;
      reset();
    }
    return controller.signal;
  }

  function actAs(): string | null {
    current();
    return actingFor;
  }

  function setActAs(next: string | null): void {
    if (next !== actAs()) reset(next);
  }

  return { current, actAs, setActAs, reset };
}

const lifetime = Symbol.for("arky.requestLifetime");

export function bindRequestLifetime<T extends object>(
  client: T,
  current: () => AbortSignal,
  boundToTenant?: () => boolean,
): T {
  Object.defineProperty(client, lifetime, {
    value: (boundOnly = false) => boundOnly && !boundToTenant?.() ? undefined : current(),
  });
  return client;
}

export function requestLifetime(client: object): AbortSignal | undefined {
  const current: unknown = Reflect.get(client, lifetime);
  return typeof current === "function" ? current() : undefined;
}
