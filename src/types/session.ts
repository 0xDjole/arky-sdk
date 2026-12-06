import type { CalendarDate, EpochMilliseconds } from "./time";

export type ChallengeChannel =
  | { type: "email"; email: string; language: string }
  | { type: "phone"; number: string; language: string };

export type ProvedChannel = { type: "email"; email: string } | { type: "phone"; number: string };

export type RecoveryAction =
  | { type: "reset_pin" }
  | { type: "remove_email"; email: string }
  | { type: "remove_phone"; number: string };

export type SessionScope =
  | { type: "platform" }
  | { type: "tenant"; tenant_id: string };

export type SessionPin = { type: "not_verified" } | { type: "verified"; at: EpochMilliseconds };

export type PushTargetType = "expo" | "fcm" | "web_push";

export type PushTarget =
  | { type: "expo"; token: string }
  | { type: "fcm"; token: string }
  | { type: "web_push"; endpoint: string; p256dh: string; auth: string };

export type SessionPush =
  | { type: "none" }
  | {
      type: "registered";
      provider_id: string;
      target: PushTargetType;
      language: string;
      updated_at: EpochMilliseconds;
    };

export interface RegisterSessionPushParams {
  app_key: string;
  target: PushTarget;
  language: string;
}

export type SessionState =
  | { type: "anonymous"; identity_id: string; last_seen_at: EpochMilliseconds }
  | { type: "pending_code"; expires_at: EpochMilliseconds }
  | { type: "pending_pin"; identity_id: string; expires_at: EpochMilliseconds }
  | {
      type: "signed_in";
      identity_id: string;
      signed_in_with: ProvedChannel;
      pin: SessionPin;
      access_expires_at: EpochMilliseconds;
      refresh_expires_at: EpochMilliseconds;
      authenticated_at: EpochMilliseconds;
      last_seen_at: EpochMilliseconds;
      push: SessionPush;
    };

export type SessionStateTypeName = SessionState["type"];

export type SessionStatus =
  | { type: "active" }
  | { type: "superseded"; at: EpochMilliseconds }
  | { type: "revoked"; at: EpochMilliseconds };

export interface Session {
  id: string;
  scope: SessionScope;
  state: SessionState;
  user_agent: string | null;
  status: SessionStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface AuthToken {
  id: string;
  identity_id: string;
  access_token: string;
  refresh_token: string;
  access_expires_at: EpochMilliseconds;
  refresh_expires_at: EpochMilliseconds;
  authenticated_at: EpochMilliseconds;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface AnonymousSession {
  id: string;
  identity_id: string;
  token: string;
  expires_at: EpochMilliseconds;
}

export interface SignInCodeSent {
  session_id: string;
  code_expires_at: EpochMilliseconds;
}

export type SignInPinStep = { type: "enter" } | { type: "choose" };

export type SignInStep =
  | { type: "pin_needed"; session_id: string; pin: SignInPinStep; expires_at: EpochMilliseconds }
  | { type: "signed_in"; token: AuthToken };

export interface ChannelCodeSent {
  channel: ProvedChannel;
  code_expires_at: EpochMilliseconds;
}

export interface RequestSignInCodeParams {
  scope: SessionScope;
  session_id: string;
  channel: ChallengeChannel;
  sms_only?: boolean;
}

export interface VerifySignInCodeParams {
  scope: SessionScope;
  session_id: string;
  code: string;
  birth_date?: CalendarDate;
}

export interface EnterSignInPinParams {
  scope: SessionScope;
  session_id: string;
  pin: string;
}

export interface RefreshSessionParams {
  refresh_token: string;
}

export type SignInRefusalCode =
  | "SIGN_IN.CODE_RECENT"
  | "SIGN_IN.CODES_BUSY"
  | "SIGN_IN.CODE_INVALID"
  | "SIGN_IN.ATTEMPTS_EXHAUSTED"
  | "SIGN_IN.NOT_ALLOWED"
  | "SIGN_IN.SUSPENDED"
  | "SIGN_IN.PIN_INVALID"
  | "SIGN_IN.PIN_LOCKED"
  | "SIGN_IN.PIN_NOT_SET"
  | "SIGN_IN.PIN_ALREADY_SET"
  | "SIGN_IN.UNAVAILABLE"
  | "SIGN_IN.BIRTH_DATE_REQUIRED"
  | "SIGN_IN.AGE_BELOW_MINIMUM"
  | "SESSION.PIN_REQUIRED"
  | "SESSION.SCOPE_REQUIRED"
  | "ANONYMOUS_SESSION.NOT_ALLOWED"
  | "IDENTITY_CHANNEL.LIMIT";

export type ApiTokenStandardTenants = { type: "none" } | { type: "all" } | { type: "ids"; tenant_ids: string[] };

export type ApiTokenScope =
  | { type: "platform" }
  | { type: "tenant"; tenant_id: string; standard_tenants: ApiTokenStandardTenants };

export type ApiTokenExpiry = { type: "never" } | { type: "at"; expires_at: EpochMilliseconds };

export type TokenStatus = { type: "active" } | { type: "revoked"; at: EpochMilliseconds };

export interface ApiToken {
  id: string;
  scope: ApiTokenScope;
  identity_id: string;
  name: string;
  token_hint: string;
  expiry: ApiTokenExpiry;
  status: TokenStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type ApiTokenCreated =
  | { type: "secret_created"; token: ApiToken; value: string }
  | { type: "existing"; token: ApiToken };

export type ApiTokenRefusalCode = "API_TOKEN.LIMIT" | "API_TOKEN.REVOKED" | "API_TOKEN.ACTIVE" | "API_TOKEN.SCOPE";

export interface CreateApiTokenParams {
  id: string;
  name: string;
  scope: ApiTokenScope;
  expiry: ApiTokenExpiry;
}

export interface FindApiTokensParams {
  limit?: number;
  cursor?: string | null;
}

export interface RevokeApiTokenParams {
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface DeleteApiTokenParams {
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface FindSessionsParams {
  limit?: number;
  cursor?: string | null;
}

export interface RevokeSessionParams {
  id: string;
}

export type GetVerificationActivityParams =
  | { tenant_id: string; request_id: string }
  | { tenant_id: string; outgoing_message_id: string };

export type VerificationOutcome =
  | { type: "issued"; expires_at: EpochMilliseconds }
  | { type: "used"; used_at: EpochMilliseconds }
  | { type: "expired"; expired_at: EpochMilliseconds };

export interface VerificationActivity {
  request_id: string;
  outgoing_message_id: string;
  destination: string;
  issued_at: EpochMilliseconds;
  outcome: VerificationOutcome;
}
