import { DEFAULT_API_URL } from "../constants";
import type { OptionalLocalizedText } from "../types/common";
import type { CreateMediaParams, MediaVisibility } from "../types/content";
import { DurableRequestError, withDurableRequestLock } from "./durableRequest";
import { isCanonicalId } from "./ids";
import { isRecord } from "./record";

const databaseName = "arky-durable-requests-v1";
const objectStoreName = "media-create";
const databaseVersion = 1;
export const mediaCreateLabel = "Media create";

export interface MediaCreateScope {
  apiUrl?: string;
  identityId?: string | null;
}

function normalizedScope(scope?: MediaCreateScope): { apiUrl: string; identityId: string } {
  const rawApiUrl = scope?.apiUrl?.trim() || DEFAULT_API_URL;
  const identityId = scope?.identityId?.trim() || "api_token";
  return { apiUrl: rawApiUrl.replace(/\/+$/, ""), identityId };
}

interface DurableMediaCreate {
  storageKey: string;
  requestJson: string;
  blob: Blob | null;
}

interface FileMediaCreatePayload {
  space_id: string;
  media_id: string;
  alt: OptionalLocalizedText | null;
  media_type: MediaVisibility;
  type: "file";
  file_name: string;
  mime_type: string;
  last_modified: number;
  size: number;
  sha256: string;
}

interface UrlMediaCreatePayload {
  space_id: string;
  media_id: string;
  alt: OptionalLocalizedText | null;
  media_type: MediaVisibility;
  type: "source_url";
  source_url: string;
}

type MediaCreatePayload = FileMediaCreatePayload | UrlMediaCreatePayload;

function unavailable(reason: string): DurableRequestError {
  return new DurableRequestError(
    "storage",
    `Cannot safely start ${mediaCreateLabel} because its durable IndexedDB request ${reason}`,
  );
}

function indexedDb(): IDBFactory {
  try {
    const factory = globalThis.indexedDB;
    if (!factory) throw new Error("IndexedDB is unavailable");
    return factory;
  } catch {
    throw unavailable("storage is unavailable");
  }
}

async function openDatabase(): Promise<IDBDatabase> {
  const factory = indexedDb();
  return new Promise((resolve, reject) => {
    let settled = false;
    let request: IDBOpenDBRequest;
    try {
      request = factory.open(databaseName, databaseVersion);
    } catch {
      reject(unavailable("storage cannot be opened"));
      return;
    }
    request.onupgradeneeded = () => {
      try {
        if (!request.result.objectStoreNames.contains(objectStoreName)) {
          request.result.createObjectStore(objectStoreName, {
            keyPath: "storageKey",
          });
        }
      } catch {
        request.transaction?.abort();
      }
    };
    request.onerror = () => {
      settled = true;
      reject(unavailable("storage cannot be opened"));
    };
    request.onblocked = () => {
      settled = true;
      reject(unavailable("storage upgrade is blocked"));
    };
    request.onsuccess = () => {
      if (settled) {
        request.result.close();
        return;
      }
      settled = true;
      resolve(request.result);
    };
  });
}

async function readRaw(storageKey: string): Promise<unknown | null> {
  const database = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      let result: unknown;
      let transaction: IDBTransaction;
      try {
        transaction = database.transaction(objectStoreName, "readonly");
        const request = transaction.objectStore(objectStoreName).get(storageKey);
        request.onsuccess = () => {
          result = request.result;
        };
        request.onerror = () => reject(unavailable("state cannot be read"));
      } catch {
        reject(unavailable("state cannot be read"));
        return;
      }
      transaction.oncomplete = () => resolve(result ?? null);
      transaction.onerror = () => reject(unavailable("state cannot be read"));
      transaction.onabort = () => reject(unavailable("state cannot be read"));
    });
  } finally {
    database.close();
  }
}

async function writeRaw(request: DurableMediaCreate): Promise<void> {
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      let transaction: IDBTransaction;
      try {
        transaction = database.transaction(objectStoreName, "readwrite");
        const write = transaction.objectStore(objectStoreName).put(request);
        write.onerror = () => reject(unavailable("state cannot be saved"));
      } catch {
        reject(unavailable("state cannot be saved"));
        return;
      }
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(unavailable("state cannot be saved"));
      transaction.onabort = () => reject(unavailable("state cannot be saved"));
    });
  } finally {
    database.close();
  }
}

async function deleteRaw(storageKey: string): Promise<void> {
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      let transaction: IDBTransaction;
      try {
        transaction = database.transaction(objectStoreName, "readwrite");
        const deletion = transaction.objectStore(objectStoreName).delete(storageKey);
        deletion.onerror = () => reject(unavailable("state could not be cleared"));
      } catch {
        reject(unavailable("state could not be cleared"));
        return;
      }
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(unavailable("state could not be cleared"));
      transaction.onabort = () => reject(unavailable("state could not be cleared"));
    });
  } finally {
    database.close();
  }
}

async function readAllRaw(): Promise<unknown[]> {
  const database = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      let result: unknown[] = [];
      let transaction: IDBTransaction;
      try {
        transaction = database.transaction(objectStoreName, "readonly");
        const request = transaction.objectStore(objectStoreName).getAll();
        request.onsuccess = () => {
          result = Array.isArray(request.result) ? request.result : [];
        };
        request.onerror = () => reject(unavailable("state cannot be read"));
      } catch {
        reject(unavailable("state cannot be read"));
        return;
      }
      transaction.oncomplete = () => resolve(result);
      transaction.onerror = () => reject(unavailable("state cannot be read"));
      transaction.onabort = () => reject(unavailable("state cannot be read"));
    });
  } finally {
    database.close();
  }
}

function exactKeys(value: Record<string, unknown>, expected: string[]): boolean {
  const keys = Object.keys(value);
  return (
    keys.length === expected.length && expected.every((key) => keys.includes(key))
  );
}

function validAlt(value: unknown): value is OptionalLocalizedText | null {
  if (value === null) return true;
  if (!isRecord(value)) return false;
  if (value.type === "none") return true;
  return value.type === "text" && isRecord(value.text) && Object.values(value.text).every((text) => typeof text === "string");
}

function parsePayload(requestJson: string): MediaCreatePayload {
  let value: unknown;
  try {
    value = JSON.parse(requestJson);
  } catch {
    throw unavailable("payload is corrupt");
  }
  if (!isRecord(value)) throw unavailable("payload is invalid");
  if (!isCanonicalId(value.space_id) || !isCanonicalId(value.media_id)) {
    throw unavailable("payload identity is invalid");
  }
  if (!validAlt(value.alt)) throw unavailable("payload alt text is invalid");
  if (value.media_type !== "public" && value.media_type !== "private") throw unavailable("payload media type is invalid");
  if (
    value.type === "source_url" &&
    exactKeys(value, ["space_id", "media_id", "alt", "media_type", "type", "source_url"]) &&
    typeof value.source_url === "string" &&
    value.source_url.length > 0
  ) {
    return value as unknown as UrlMediaCreatePayload;
  }
  if (
    value.type === "file" &&
    exactKeys(value, [
      "space_id",
      "media_id",
      "alt",
      "media_type",
      "type",
      "file_name",
      "mime_type",
      "last_modified",
      "size",
      "sha256",
    ]) &&
    typeof value.file_name === "string" &&
    value.file_name.length > 0 &&
    typeof value.mime_type === "string" &&
    Number.isSafeInteger(value.last_modified) &&
    (value.last_modified as number) >= 0 &&
    Number.isSafeInteger(value.size) &&
    (value.size as number) >= 0 &&
    typeof value.sha256 === "string" &&
    /^[0-9a-f]{64}$/.test(value.sha256)
  ) {
    return value as unknown as FileMediaCreatePayload;
  }
  throw unavailable("payload is invalid");
}

async function sha256(blob: Blob): Promise<string> {
  const digest = globalThis.crypto?.subtle?.digest;
  if (!digest) throw unavailable("Blob integrity verification is unavailable");
  let bytes: ArrayBuffer;
  try {
    bytes = await blob.arrayBuffer();
  } catch {
    throw unavailable("Blob cannot be read");
  }
  let hash: ArrayBuffer;
  try {
    hash = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  } catch {
    throw unavailable("Blob integrity cannot be calculated");
  }
  return [...new Uint8Array(hash)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function durableRecord(value: unknown, storageKey: string): DurableMediaCreate {
  if (
    !isRecord(value) ||
    !exactKeys(value, ["storageKey", "requestJson", "blob"]) ||
    value.storageKey !== storageKey ||
    typeof value.requestJson !== "string" ||
    (value.blob !== null && !(value.blob instanceof Blob))
  ) {
    throw unavailable("state is invalid");
  }
  return value as unknown as DurableMediaCreate;
}

async function decodeDurable(
  value: unknown,
  storageKey: string,
  scope?: MediaCreateScope,
): Promise<{ durable: DurableMediaCreate; payload: MediaCreatePayload }> {
  const durable = durableRecord(value, storageKey);
  const payload = parsePayload(durable.requestJson);
  if (storageKey !== mediaCreateStorageKey(payload.space_id, payload.media_id, scope)) {
    throw unavailable("key does not match its exact media operation");
  }
  if (payload.type === "source_url") {
    if (durable.blob !== null) throw unavailable("URL payload contains a Blob");
  } else {
    if (
      durable.blob === null ||
      durable.blob.size !== payload.size ||
      durable.blob.type !== payload.mime_type ||
      (await sha256(durable.blob)) !== payload.sha256
    ) {
      throw unavailable("Blob does not match its exact payload");
    }
  }
  return { durable, payload };
}

async function payloadFor(
  spaceId: string,
  params: CreateMediaParams,
): Promise<{ payload: MediaCreatePayload; blob: Blob | null }> {
  if (!isCanonicalId(spaceId) || !isCanonicalId(params.id)) {
    throw unavailable("identity is not a canonical UUID-v4");
  }
  if (params.file) {
    const blob = params.file;
    return {
      payload: {
        space_id: spaceId,
        media_id: params.id,
        alt: params.alt ?? null,
        media_type: params.type,
        type: "file",
        file_name: params.file.name,
        mime_type: params.file.type,
        last_modified: params.file.lastModified,
        size: params.file.size,
        sha256: await sha256(params.file),
      },
      blob,
    };
  }
  return {
    payload: {
      space_id: spaceId,
      media_id: params.id,
      alt: params.alt ?? null,
      media_type: params.type,
      type: "source_url",
      source_url: params.source_url,
    },
    blob: null,
  };
}

function paramsFrom(
  durable: DurableMediaCreate,
  payload: MediaCreatePayload,
): CreateMediaParams {
  if (payload.type === "source_url") {
    return {
      space_id: payload.space_id,
      id: payload.media_id,
      ...(payload.alt !== null ? { alt: payload.alt } : {}),
      type: payload.media_type,
      source_url: payload.source_url,
    };
  }
  const FileConstructor = globalThis.File;
  if (!FileConstructor || durable.blob === null) {
    throw unavailable("Blob cannot be reconstructed as a File");
  }
  return {
    space_id: payload.space_id,
    id: payload.media_id,
    ...(payload.alt !== null ? { alt: payload.alt } : {}),
    type: payload.media_type,
    file: new FileConstructor([durable.blob], payload.file_name, {
      type: payload.mime_type,
      lastModified: payload.last_modified,
    }),
  };
}

export function mediaCreateStoragePrefix(spaceId: string, scope?: MediaCreateScope): string {
  const { apiUrl, identityId } = normalizedScope(scope);
  return `arky:media-create:v6:${encodeURIComponent(apiUrl)}:${encodeURIComponent(spaceId)}:${encodeURIComponent(identityId)}:`;
}

export function mediaCreateStorageKey(spaceId: string, mediaId: string, scope?: MediaCreateScope): string {
  return `${mediaCreateStoragePrefix(spaceId, scope)}${encodeURIComponent(mediaId)}`;
}

function rawStorageKey(value: unknown): string | null {
  return isRecord(value) && typeof value.storageKey === "string" ? value.storageKey : null;
}

export async function readPendingMediaCreate(
  spaceId: string,
  mediaId?: string,
  scope?: MediaCreateScope,
): Promise<CreateMediaParams | null> {
  if (mediaId !== undefined) {
    const storageKey = mediaCreateStorageKey(spaceId, mediaId, scope);
    const value = await readRaw(storageKey);
    if (value === null) return null;
    const decoded = await decodeDurable(value, storageKey, scope);
    return paramsFrom(decoded.durable, decoded.payload);
  }
  const prefix = mediaCreateStoragePrefix(spaceId, scope);
  const rows = (await readAllRaw()).filter((row) => rawStorageKey(row)?.startsWith(prefix));
  if (rows.length === 0) return null;
  const first = rows[0];
  const key = rawStorageKey(first);
  if (!key) throw unavailable("state is invalid");
  const decoded = await decodeDurable(first, key, scope);
  return paramsFrom(decoded.durable, decoded.payload);
}

export async function getOrCreatePendingMediaCreate(
  spaceId: string,
  params: CreateMediaParams,
  scope?: MediaCreateScope,
): Promise<{ durable: DurableMediaCreate; params: CreateMediaParams }> {
  const storageKey = mediaCreateStorageKey(spaceId, params.id, scope);
  const candidate = await payloadFor(spaceId, params);
  const requestJson = JSON.stringify(candidate.payload);
  const existing = await readRaw(storageKey);
  if (existing !== null) {
    const decoded = await decodeDurable(existing, storageKey, scope);
    if (decoded.durable.requestJson !== requestJson) {
      throw new DurableRequestError("pending", `${mediaCreateLabel} still keeps a different unresolved request; finish that one first`);
    }
    return {
      durable: decoded.durable,
      params: paramsFrom(decoded.durable, decoded.payload),
    };
  }
  await writeRaw({ storageKey, requestJson, blob: candidate.blob });
  const persisted = await readRaw(storageKey);
  if (persisted === null) throw unavailable("state was not saved exactly");
  const decoded = await decodeDurable(persisted, storageKey, scope);
  if (decoded.durable.requestJson !== requestJson) {
    throw unavailable("state was not saved exactly");
  }
  return {
    durable: decoded.durable,
    params: paramsFrom(decoded.durable, decoded.payload),
  };
}

export async function clearPendingMediaCreate(
  durable: DurableMediaCreate,
  scope?: MediaCreateScope,
): Promise<void> {
  const stored = await readRaw(durable.storageKey);
  if (stored === null) throw unavailable("state changed before it could be cleared");
  const decoded = await decodeDurable(stored, durable.storageKey, scope);
  if (decoded.durable.requestJson !== durable.requestJson) {
    throw unavailable("state changed before it could be cleared");
  }
  await deleteRaw(durable.storageKey);
  if ((await readRaw(durable.storageKey)) !== null) {
    throw unavailable("state was not cleared");
  }
}

export async function discardPendingMediaCreate(
  spaceId: string,
  mediaId?: string,
  scope?: MediaCreateScope,
): Promise<void> {
  if (mediaId !== undefined) {
    const storageKey = mediaCreateStorageKey(spaceId, mediaId, scope);
    await withDurableRequestLock(storageKey, mediaCreateLabel, async () => {
      await deleteRaw(storageKey);
      if ((await readRaw(storageKey)) !== null) throw unavailable("state was not cleared");
    });
    return;
  }
  const prefix = mediaCreateStoragePrefix(spaceId, scope);
  const keys = (await readAllRaw())
    .map(rawStorageKey)
    .filter((key): key is string => typeof key === "string" && key.startsWith(prefix));
  for (const storageKey of keys) {
    await withDurableRequestLock(storageKey, mediaCreateLabel, async () => {
      await deleteRaw(storageKey);
      if ((await readRaw(storageKey)) !== null) throw unavailable("state was not cleared");
    });
  }
}

export async function clearPendingMediaCreates(apiUrl: string, identityId?: string | null): Promise<void> {
  const normalizedApi = apiUrl.trim().replace(/\/+$/, "") || DEFAULT_API_URL;
  const apiPrefix = `arky:media-create:v6:${encodeURIComponent(normalizedApi)}:`;
  const identitySegment = identityId ? `:${encodeURIComponent(identityId)}:` : null;
  const keys = (await readAllRaw())
    .map(rawStorageKey)
    .filter((key): key is string => {
      if (typeof key !== "string" || !key.startsWith(apiPrefix)) return false;
      if (identitySegment === null) return true;
      const rest = key.slice(apiPrefix.length);
      const sep = rest.indexOf(":");
      return sep >= 0 && rest.slice(sep).startsWith(identitySegment);
    });
  for (const storageKey of keys) {
    await withDurableRequestLock(storageKey, mediaCreateLabel, async () => {
      await deleteRaw(storageKey);
      if ((await readRaw(storageKey)) !== null) throw unavailable("state was not cleared");
    });
  }
}

export type { DurableMediaCreate };
