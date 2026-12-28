import { ArkyError } from "../types/apiError";

export type DurableRequestStorage = Pick<Storage, "getItem" | "setItem" | "removeItem"> &
  Partial<Pick<Storage, "key" | "length">>;

export interface DurableRequest {
  storageKey: string;
  requestJson: string;
}

type StoredDurableRequest = Omit<DurableRequest, "storageKey">;

export type DurableRequestErrorCode = "storage" | "busy" | "pending" | "answer_mismatch" | "settled_elsewhere";

const durableRequestErrorBrand = Symbol.for("arky.DurableRequestError");

export class DurableRequestError extends ArkyError {
  readonly name: string = "DurableRequestError";
  readonly [durableRequestErrorBrand] = true;

  static [Symbol.hasInstance](value: unknown): boolean {
    return value instanceof Error && durableRequestErrorBrand in value;
  }

  constructor(
    readonly code: DurableRequestErrorCode,
    message: string,
  ) {
    super(code, message);
  }
}

function refusalStatus(error: unknown): number | null {
  if (typeof error !== "object" || error === null || !("statusCode" in error)) return null;
  return typeof error.statusCode === "number" ? error.statusCode : null;
}

export function isDefiniteRefusal(error: unknown): boolean {
  const status = refusalStatus(error);
  return status !== null && status >= 400 && status < 500 && status !== 408 && status !== 429;
}

export function refusalClearsKeptRequest(error: unknown): boolean {
  const status = refusalStatus(error);
  return isDefiniteRefusal(error) && status !== 401 && status !== 403;
}

function unavailable(
  label: string,
  reason: string,
): DurableRequestError {
  return new DurableRequestError(
    "storage",
    `Cannot safely start ${label} because its durable request ${reason}`,
  );
}

function requestStorage(label: string, storage?: DurableRequestStorage): DurableRequestStorage {
  if (storage) return storage;
  try {
    const defaultStorage = globalThis.localStorage;
    if (!defaultStorage) throw new Error("localStorage is unavailable");
    return defaultStorage;
  } catch {
    throw unavailable(label, "storage is unavailable");
  }
}

function readStoredRequest(
  storage: DurableRequestStorage,
  storageKey: string,
  label: string,
): StoredDurableRequest | null {
  let raw: string | null;
  try {
    raw = storage.getItem(storageKey);
  } catch {
    throw unavailable(label, "state cannot be read");
  }
  if (raw === null) return null;

  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw unavailable(label, "state is corrupt");
  }
  if (
    typeof value !== "object" ||
    value === null ||
    Object.keys(value).length !== 1 ||
    typeof (value as Record<string, unknown>).requestJson !== "string" ||
    !(value as Record<string, unknown>).requestJson
  ) {
    throw unavailable(label, "state is invalid");
  }
  try {
    JSON.parse((value as Record<string, string>).requestJson);
  } catch {
    throw unavailable(label, "payload is corrupt");
  }
  return value as StoredDurableRequest;
}

function serializeRequest(request: unknown, label: string): string {
  try {
    const serialized = JSON.stringify(request);
    if (!serialized) throw new Error("Request is not JSON serializable");
    return serialized;
  } catch {
    throw unavailable(label, "payload cannot be persisted");
  }
}

export function readDurableRequest(
  storageKey: string,
  label: string,
  storage?: DurableRequestStorage,
): DurableRequest | null {
  const stored = readStoredRequest(requestStorage(label, storage), storageKey, label);
  return stored ? { storageKey, ...stored } : null;
}

export function durableRequestPayload(request: DurableRequest): unknown {
  return JSON.parse(request.requestJson);
}

export function durableRequestKeys(
  prefix: string,
  label: string,
  storageOverride?: DurableRequestStorage,
): string[] {
  const storage = requestStorage(label, storageOverride);
  if (typeof storage.key !== "function" || typeof storage.length !== "number") {
    throw unavailable(label, "storage cannot list keys");
  }
  const keys: string[] = [];
  try {
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (key !== null && key.startsWith(prefix)) keys.push(key);
    }
  } catch {
    throw unavailable(label, "state cannot be read");
  }
  return keys;
}

const localQueues = new Map<string, Promise<unknown>>();

function webLocks(): LockManager | undefined {
  try {
    const locks = typeof globalThis.navigator === "undefined" ? undefined : globalThis.navigator.locks;
    return locks && typeof locks.request === "function" ? locks : undefined;
  } catch {
    return undefined;
  }
}

async function runInLocalQueue<T>(lockName: string, task: () => Promise<T>): Promise<T> {
  const previous = localQueues.get(lockName) ?? Promise.resolve();
  const current = previous.then(task, task);
  localQueues.set(lockName, current);
  try {
    return await current;
  } finally {
    if (localQueues.get(lockName) === current) localQueues.delete(lockName);
  }
}

export async function withDurableRequestLock<T>(
  storageKey: string,
  label: string,
  task: () => Promise<T>,
): Promise<T> {
  const lockName = `arky:durable-request:${storageKey}`;
  const locks = webLocks();
  if (!locks) {
    return runInLocalQueue(lockName, task);
  }

  let callbackEntered = false;
  try {
    return await locks.request(
      lockName,
      { mode: "exclusive", ifAvailable: true },
      async (lock) => {
        callbackEntered = true;
        if (!lock) {
          throw new DurableRequestError("busy", `${label} is already running in this or another tab`);
        }
        return task();
      },
    );
  } catch (error) {
    if (callbackEntered) throw error;
    throw unavailable(label, "cross-tab lock could not be acquired");
  }
}

export function getOrCreateDurableRequest(
  storageKey: string,
  payload: unknown,
  label: string,
  storageOverride?: DurableRequestStorage,
): DurableRequest {
  const storage = requestStorage(label, storageOverride);
  const requestJson = serializeRequest(payload, label);
  const stored = readStoredRequest(storage, storageKey, label);
  if (stored) {
    if (stored.requestJson !== requestJson) {
      throw new DurableRequestError("pending", `${label} still keeps a different unresolved request; finish that one first`);
    }
    return { storageKey, ...stored };
  }

  const request: StoredDurableRequest = {
    requestJson,
  };
  try {
    storage.setItem(storageKey, JSON.stringify(request));
  } catch {
    throw unavailable(label, "state cannot be saved");
  }
  const persisted = readStoredRequest(storage, storageKey, label);
  if (persisted?.requestJson !== request.requestJson) {
    throw unavailable(label, "state was not saved exactly");
  }
  return { storageKey, ...request };
}

export function clearDurableRequest(
  request: DurableRequest,
  label: string,
  storageOverride?: DurableRequestStorage,
): void {
  const storage = requestStorage(label, storageOverride);
  const stored = readStoredRequest(storage, request.storageKey, label);
  if (stored?.requestJson !== request.requestJson) {
    throw unavailable(label, "state changed before it could be cleared");
  }
  try {
    storage.removeItem(request.storageKey);
  } catch {
    throw unavailable(label, "state could not be cleared");
  }
  if (readStoredRequest(storage, request.storageKey, label) !== null) {
    throw unavailable(label, "state was not cleared");
  }
}
