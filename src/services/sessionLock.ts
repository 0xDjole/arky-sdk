const queues = new Map<string, Promise<unknown>>();

function webLocks(): LockManager | undefined {
  try {
    const locks = typeof navigator === "undefined" ? undefined : navigator.locks;
    return locks && typeof locks.request === "function" ? locks : undefined;
  } catch {
    return undefined;
  }
}

export function oneContext(): boolean {
  return typeof window === "undefined" || (typeof document === "undefined" && !webLocks());
}

async function runQueued<T>(key: string, operation: () => Promise<T>): Promise<T> {
  const previous = queues.get(key) ?? Promise.resolve();
  const current = previous.then(operation, operation);
  queues.set(key, current);
  try {
    return await current;
  } finally {
    if (queues.get(key) === current) queues.delete(key);
  }
}

export async function exclusive<T>(key: string, operation: () => Promise<T>): Promise<T> {
  const locks = webLocks();
  if (locks) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 35_000);
    let entered = false;
    try {
      return await locks.request(key, { signal: controller.signal }, () => {
        entered = true;
        return operation();
      });
    } catch (error) {
      if (entered || controller.signal.aborted) throw error;
    } finally {
      clearTimeout(timer);
    }
  }
  return runQueued(key, operation);
}
