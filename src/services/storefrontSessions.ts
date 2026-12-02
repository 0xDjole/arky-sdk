import { isRecord } from "../utils/record";
import { isEpochMilliseconds } from "../utils/time";
import type { TokenSet } from "../types/httpClient";
import type { LoginAddress } from "../types/member";
import type {
  NetworkUserTenantKeyStatus,
  StorefrontUser,
  IdentityChannel,
  TenantUserGuardianKeyStatus,
  TenantUserLink,
  TenantUserLoginRef,
  TenantUserSignedInByEmailStatus,
  TenantUserSignedInByPhoneStatus,
  UserSessionIssued,
  UserSessionResult,
  VisitorStatus,
} from "../types/user";

export type StorefrontUserSession = {
  user: StorefrontUser;
  id: string;
  signed_in_with: LoginAddress | null;
} & (
  | { type: "visitor"; status: VisitorStatus }
  | { type: "tenant_user_signed_in_by_email"; status: TenantUserSignedInByEmailStatus }
  | { type: "tenant_user_signed_in_by_phone"; status: TenantUserSignedInByPhoneStatus }
  | { type: "network_user_tenant_key"; status: NetworkUserTenantKeyStatus }
  | { type: "tenant_user_guardian_key"; status: TenantUserGuardianKeyStatus; guardian_identity_id: string }
);

export interface StorefrontSessions {
  own: UserSessionResult;
  guardian_key: UserSessionResult | null;
}

export const guardianKeyTokenPrefix = "user_guardian_key_";

export function storefrontSessionStorageKey(apiUrl: string, tenantId: string, salesChannelId: string): string {
  return `arky_user_session:v7:${encodeURIComponent(apiUrl)}:${tenantId}:${salesChannelId}`;
}

export function sameEmail(left: string, right: string): boolean {
  return left.trim().toLowerCase() === right.trim().toLowerCase();
}

function isSignedInByCode(value: Record<string, unknown>): boolean {
  return (
    typeof value.access_token === "string" &&
    value.access_token.startsWith("user_access_") &&
    typeof value.refresh_token === "string" &&
    value.refresh_token.startsWith("user_refresh_") &&
    isEpochMilliseconds(value.access_expires_at) &&
    isEpochMilliseconds(value.refresh_expires_at) &&
    isEpochMilliseconds(value.authenticated_at)
  );
}

export function isIssuedUserSession(value: unknown): value is UserSessionIssued {
  if (!isRecord(value)) return false;
  if (
    typeof value.id !== "string" ||
    typeof value.identity_id !== "string" ||
    !isRecord(value.status) ||
    value.status.type !== "active" ||
    Object.keys(value.status).length !== 1
  ) {
    return false;
  }
  switch (value.type) {
    case "visitor":
      return (
        typeof value.token === "string" && value.token.startsWith("user_visitor_") && isEpochMilliseconds(value.expires_at)
      );
    case "tenant_user_signed_in_by_email":
      return typeof value.email === "string" && isSignedInByCode(value);
    case "tenant_user_signed_in_by_phone":
      return typeof value.number === "string" && isSignedInByCode(value);
    case "network_user_tenant_key":
      return (
        typeof value.access_token === "string" &&
        value.access_token.startsWith("user_tenant_key_") &&
        value.refresh_token === undefined
      );
    case "tenant_user_guardian_key":
      return (
        typeof value.guardian_identity_id === "string" &&
        typeof value.access_token === "string" &&
        value.access_token.startsWith(guardianKeyTokenPrefix) &&
        value.refresh_token === undefined
      );
    default:
      return false;
  }
}

export function isSignedIn(session: UserSessionIssued): boolean {
  if (session.status.type !== "active") return false;
  switch (session.type) {
    case "tenant_user_signed_in_by_email":
    case "tenant_user_signed_in_by_phone":
    case "network_user_tenant_key":
      return true;
    case "visitor":
    case "tenant_user_guardian_key":
      return false;
  }
}

export function hasRefreshToken(session: UserSessionIssued): boolean {
  return session.type === "tenant_user_signed_in_by_email" || session.type === "tenant_user_signed_in_by_phone";
}

export function sessionTokens(session: UserSessionIssued): TokenSet | null {
  if (session.status.type !== "active") return null;
  switch (session.type) {
    case "visitor":
      return { access_token: session.token };
    case "tenant_user_signed_in_by_email":
    case "tenant_user_signed_in_by_phone":
      return { access_token: session.access_token, refresh_token: session.refresh_token };
    case "network_user_tenant_key":
    case "tenant_user_guardian_key":
      return { access_token: session.access_token };
  }
}

function isStoredOptionalId(value: unknown): boolean {
  return value === null || typeof value === "string";
}

function isStoredUserType(value: unknown): boolean {
  if (!isRecord(value)) return false;
  switch (value.type) {
    case "tenant_anonymous_user":
      return true;
    case "tenant_user":
      return Array.isArray(value.links);
    default:
      return false;
  }
}

export function isStoredUser(value: unknown): value is StorefrontUser {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.tenant_id === "string" &&
    isStoredUserType(value.type) &&
    Array.isArray(value.channels) &&
    Array.isArray(value.contacts) &&
    Array.isArray(value.addresses) &&
    isStoredOptionalId(value.default_shipping_address_id) &&
    isStoredOptionalId(value.default_billing_address_id) &&
    Array.isArray(value.blocks) &&
    isEpochMilliseconds(value.created_at) &&
    isEpochMilliseconds(value.updated_at)
  );
}

export function ownSessionOf(user: unknown, session: unknown): UserSessionResult | null {
  if (!isStoredUser(user) || !isIssuedUserSession(session)) return null;
  if (session.type === "tenant_user_guardian_key" || session.identity_id !== user.id) return null;
  return { user, session };
}

export function guardianKeyOf(user: unknown, session: unknown, own: UserSessionResult): UserSessionResult | null {
  if (!isSignedIn(own.session) || !isStoredUser(user) || !isIssuedUserSession(session)) return null;
  if (session.type !== "tenant_user_guardian_key") return null;
  if (session.identity_id !== user.id || session.guardian_identity_id !== own.user.id) return null;
  if (user.tenant_id !== own.user.tenant_id || user.id === own.user.id) return null;
  return { user, session };
}

export function parseStoredSessions(value: string | null): StorefrontSessions | null {
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    if (!isRecord(parsed) || parsed.version !== 7) return null;
    const own = ownSessionOf(parsed.user, parsed.session);
    if (!own) return null;
    if (parsed.guardian_key === null) return { own, guardian_key: null };
    if (!isRecord(parsed.guardian_key)) return null;
    const key = guardianKeyOf(parsed.guardian_key.user, parsed.guardian_key.session, own);
    return key ? { own, guardian_key: key } : null;
  } catch {
    return null;
  }
}

export function storedSessionsText(sessions: StorefrontSessions): string {
  return JSON.stringify({
    version: 7,
    user: sessions.own.user,
    session: sessions.own.session,
    guardian_key: sessions.guardian_key
      ? { user: sessions.guardian_key.user, session: sessions.guardian_key.session }
      : null,
  });
}

export function publicSession({ user, session }: UserSessionResult): StorefrontUserSession {
  switch (session.type) {
    case "visitor":
      return { user, id: session.id, type: session.type, status: session.status, signed_in_with: null };
    case "tenant_user_signed_in_by_email":
      return {
        user,
        id: session.id,
        type: session.type,
        status: session.status,
        signed_in_with: { type: "email", email: session.email },
      };
    case "tenant_user_signed_in_by_phone":
      return {
        user,
        id: session.id,
        type: session.type,
        status: session.status,
        signed_in_with: { type: "phone", number: session.number },
      };
    case "network_user_tenant_key":
      return { user, id: session.id, type: session.type, status: session.status, signed_in_with: null };
    case "tenant_user_guardian_key":
      return {
        user,
        id: session.id,
        type: session.type,
        status: session.status,
        guardian_identity_id: session.guardian_identity_id,
        signed_in_with: null,
      };
  }
}

function namesChannel(channel: IdentityChannel, ref: TenantUserLoginRef): boolean {
  switch (ref.type) {
    case "email":
      return channel.type === "email" && sameEmail(channel.email, ref.email);
    case "phone":
      return channel.type === "phone" && channel.number === ref.number;
    case "network":
    case "guardian":
      return false;
  }
}

function namesLink(link: TenantUserLink, ref: TenantUserLoginRef): boolean {
  switch (ref.type) {
    case "network":
      return link.type === "network";
    case "guardian":
      return link.type === "guardian" && link.identity_id === ref.identity_id;
    case "email":
    case "phone":
      return false;
  }
}

function standsOnLogin(session: UserSessionIssued, ref: TenantUserLoginRef): boolean {
  switch (session.type) {
    case "tenant_user_signed_in_by_email":
      return ref.type === "email" && sameEmail(ref.email, session.email);
    case "tenant_user_signed_in_by_phone":
      return ref.type === "phone" && ref.number === session.number;
    case "network_user_tenant_key":
      return ref.type === "network";
    case "visitor":
    case "tenant_user_guardian_key":
      return false;
  }
}

export function afterLoginRemoved(current: UserSessionResult, ref: TenantUserLoginRef): UserSessionResult | null {
  if (current.user.type.type !== "tenant_user") return current;
  const channels = current.user.channels.filter((channel) => !namesChannel(channel, ref));
  const links = current.user.type.links.filter((link) => !namesLink(link, ref));
  if (channels.length + links.length === 0 || standsOnLogin(current.session, ref)) return null;
  return { user: { ...current.user, channels, type: { type: "tenant_user", links } }, session: current.session };
}
