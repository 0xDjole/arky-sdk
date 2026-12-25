import { isRecord } from "../utils/record";
import { isEpochMilliseconds } from "../utils/time";
import { requireSpaceId } from "../utils/spaceTarget";
import { isCanonicalId } from "../utils/ids";
import type { TokenSet } from "../types/httpClient";
import type { OwnIdentity } from "../types/user";
import type { AnonymousSession, AuthToken, IdentityScope, ProvedChannel } from "../types/session";

export type StoredSession =
  | { type: "anonymous"; session: AnonymousSession; identity: OwnIdentity | null }
  | { type: "signed_in"; token: AuthToken; signed_in_with: ProvedChannel; identity: OwnIdentity | null }
  | { type: "parent"; session_id: string; identity_id: string; identity: OwnIdentity | null };

export type ClientSession =
  | { type: "anonymous"; id: string; identity_id: string; identity: OwnIdentity | null }
  | { type: "signed_in"; id: string; identity_id: string; identity: OwnIdentity | null; signed_in_with: ProvedChannel }
  | { type: "parent"; id: string; identity_id: string; identity: OwnIdentity | null };

export interface ClientSessionContext {
  space_id: string;
  identity_scope?: IdentityScope;
}

export function identityScope(value: unknown): IdentityScope | undefined {
  if (value === undefined) return undefined;
  if (isRecord(value) && Object.keys(value).length === 1 && Object.prototype.hasOwnProperty.call(value, "type")) {
    const type = value.type;
    if (type === "network" || type === "space") return { type };
  }
  throw new TypeError("An identity scope must contain only a network or space type");
}

export function sessionContext(value: ClientSessionContext): ClientSessionContext {
  return { space_id: requireSpaceId(value.space_id), identity_scope: identityScope(value.identity_scope) };
}

export function clientSessionStorageKey(apiUrl: string, context?: ClientSessionContext): string {
  const base = `arky_identity_session:v10:${encodeURIComponent(apiUrl)}`;
  return `${base}:${context?.space_id ?? "unbound"}:${context?.identity_scope?.type ?? "auto"}`;
}

export function sameEmail(left: string, right: string): boolean {
  return left.trim().toLowerCase() === right.trim().toLowerCase();
}

export function sameChannel(left: ProvedChannel, right: ProvedChannel): boolean {
  if (left.type === "email" && right.type === "email") return sameEmail(left.email, right.email);
  if (left.type === "phone" && right.type === "phone") return left.number === right.number;
  return false;
}

function isStoredIdentityType(value: unknown): boolean {
  if (!isRecord(value) || typeof value.type !== "string") return false;
  switch (value.type) {
    case "visitor":
      return true;
    case "person":
      return (
        typeof value.key === "string" &&
        isRecord(value.status) &&
        Array.isArray(value.channels) &&
        isRecord(value.pin) &&
        Array.isArray(value.addresses)
      );
    case "merging":
    case "merged":
      return typeof value.into_identity_id === "string" && isEpochMilliseconds(value.at);
    case "erased":
      return isEpochMilliseconds(value.at);
    default:
      return false;
  }
}

export function isStoredIdentity(value: unknown): value is OwnIdentity {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.space_id === "string" &&
    isStoredIdentityType(value.type) &&
    isEpochMilliseconds(value.created_at) &&
    isEpochMilliseconds(value.updated_at)
  );
}

function isProvedChannel(value: unknown): value is ProvedChannel {
  if (!isRecord(value)) return false;
  if (value.type === "email") return typeof value.email === "string";
  if (value.type === "phone") return typeof value.number === "string";
  return false;
}

export function isAnonymousSession(value: unknown): value is AnonymousSession {
  return (
    isRecord(value) &&
    isCanonicalId(value.id) &&
    isCanonicalId(value.identity_id) &&
    typeof value.token === "string" &&
    value.token.length > 0 &&
    isEpochMilliseconds(value.expires_at)
  );
}

export function isAuthToken(value: unknown): value is AuthToken {
  return (
    isRecord(value) &&
    isCanonicalId(value.id) &&
    isCanonicalId(value.identity_id) &&
    typeof value.access_token === "string" &&
    value.access_token.length > 0 &&
    typeof value.refresh_token === "string" &&
    value.refresh_token.length > 0 &&
    isEpochMilliseconds(value.access_expires_at) &&
    isEpochMilliseconds(value.refresh_expires_at) &&
    isEpochMilliseconds(value.authenticated_at)
  );
}

function storedIdentity(value: unknown, identityId: string): OwnIdentity | null | undefined {
  if (value === null) return null;
  if (!isStoredIdentity(value) || value.id !== identityId) return undefined;
  return value;
}

export function storedSessionOf(value: unknown): StoredSession | null {
  if (!isRecord(value)) return null;
  if (value.type === "anonymous" && isAnonymousSession(value.session)) {
    const identity = storedIdentity(value.identity, value.session.identity_id);
    if (identity === undefined) return null;
    return { type: "anonymous", session: value.session, identity };
  }
  if (value.type === "signed_in" && isAuthToken(value.token) && isProvedChannel(value.signed_in_with)) {
    const identity = storedIdentity(value.identity, value.token.identity_id);
    if (identity === undefined) return null;
    return { type: "signed_in", token: value.token, signed_in_with: value.signed_in_with, identity };
  }
  return null;
}

export function storedSessionId(current: StoredSession): string {
  switch (current.type) {
    case "anonymous":
      return current.session.id;
    case "signed_in":
      return current.token.id;
    case "parent":
      return current.session_id;
  }
}

export function storedIdentityId(current: StoredSession): string {
  switch (current.type) {
    case "anonymous":
      return current.session.identity_id;
    case "signed_in":
      return current.token.identity_id;
    case "parent":
      return current.identity_id;
  }
}

export function hasRefreshToken(current: StoredSession): current is Extract<StoredSession, { type: "signed_in" }> {
  return current.type === "signed_in";
}

export function sessionTokens(current: StoredSession): TokenSet | null {
  switch (current.type) {
    case "anonymous":
      return { id: current.session.id, access_token: current.session.token };
    case "signed_in":
      return { id: current.token.id, access_token: current.token.access_token, refresh_token: current.token.refresh_token };
    case "parent":
      return null;
  }
}

export function parseStoredSession(value: string | null): StoredSession | null {
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    if (!isRecord(parsed) || parsed.version !== 10) return null;
    return storedSessionOf(parsed.session);
  } catch {
    return null;
  }
}

export function storedSessionText(current: StoredSession): string {
  return JSON.stringify({ version: 10, session: current });
}

export function publicSession(current: StoredSession): ClientSession {
  switch (current.type) {
    case "anonymous":
      return {
        type: "anonymous",
        id: current.session.id,
        identity_id: current.session.identity_id,
        identity: current.identity,
      };
    case "signed_in":
      return {
        type: "signed_in",
        id: current.token.id,
        identity_id: current.token.identity_id,
        identity: current.identity,
        signed_in_with: current.signed_in_with,
      };
    case "parent":
      return {
        type: "parent",
        id: current.session_id,
        identity_id: current.identity_id,
        identity: current.identity,
      };
  }
}

export function afterChannelRemoved(current: StoredSession, channel: ProvedChannel): StoredSession | null {
  if (current.type === "signed_in" && sameChannel(current.signed_in_with, channel)) return null;
  if (!current.identity || current.identity.type.type !== "person") return current;
  const channels = current.identity.type.channels.filter((held) => {
    switch (held.type) {
      case "email":
      case "unverified_email":
        return !sameChannel({ type: "email", email: held.email }, channel);
      case "phone":
      case "unverified_phone":
        return !sameChannel({ type: "phone", number: held.number }, channel);
    }
  });
  return {
    ...current,
    identity: {
      ...current.identity,
      type: { ...current.identity.type, channels },
    },
  };
}
