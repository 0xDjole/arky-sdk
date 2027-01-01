import { epochMilliseconds } from 'arky-sdk';
import type { AdminRequestOptions, AnonymousAction, AnonymousSession, IdentityScope, AuthToken, CodeChannel, ChannelCodeSent, EpochMilliseconds, OwnIdentity, ProvedChannel, Session, SessionState, SessionStatus, SignInCodeSent, SignInStep, StorefrontSession, UpdateIdentityMeParams, VerifyOwnChannelParams, ArkyClient, VerificationActivity } from 'arky-sdk';

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type Accepts<T, V> = V extends T ? true : false;

const status: SessionStatus = { type: 'superseded', at: epochMilliseconds(6) };
const revoked: SessionStatus = { type: 'revoked', at: epochMilliseconds(7) };
const visitor: AnonymousSession = {
  id: 'session', identity_id: 'user',
  token: 'user_visitor_exact', expires_at: epochMilliseconds(10),
};
const signedIn: AuthToken = {
  id: 'session', identity_id: 'user', access_token: 'user_access_exact', refresh_token: 'user_refresh_exact',
  access_expires_at: epochMilliseconds(10), refresh_expires_at: epochMilliseconds(20), authenticated_at: epochMilliseconds(1),
  created_at: epochMilliseconds(1), updated_at: epochMilliseconds(1),
};
const record: Session = {
  id: 'session', space_id: 'space',
  state: { type: 'anonymous', identity_id: 'user', last_seen_at: epochMilliseconds(5) },
  user_agent: null, status: { type: 'superseded', at: epochMilliseconds(5) },
  created_at: epochMilliseconds(1), updated_at: epochMilliseconds(5),
};

export type UserSessionContracts = [
  Assert<Equal<SessionStatus['type'], 'active' | 'superseded' | 'revoked'>>,
  Assert<Accepts<SessionStatus, 'active'> extends false ? true : false>,
  Assert<Equal<Extract<SessionStatus, { type: 'revoked' }>, { type: 'revoked'; at: EpochMilliseconds }>>,
  Assert<Equal<AnonymousSession['token'], string>>,
  Assert<Missing<AnonymousSession, 'access_token' | 'refresh_token' | 'email' | 'number'>>,
  Assert<Equal<SignInStep['type'], 'pin_needed' | 'signed_in'>>,
  Assert<Equal<Extract<SessionState, { type: 'signed_in' }>['signed_in_with'], ProvedChannel>>,
  Assert<Equal<Extract<ProvedChannel, { type: 'phone' }>['number'], string>>,
  Assert<Missing<AuthToken, 'login_id' | 'email' | 'number'>>,
  Assert<Equal<SessionState['type'], 'anonymous' | 'pending_code' | 'pending_pin' | 'signed_in'>>,
  Assert<Equal<Extract<Extract<SessionState, { type: 'signed_in' }>['signed_in_with'], { type: 'email' }>['email'], string>>,
  Assert<Equal<Extract<Extract<SessionState, { type: 'signed_in' }>['signed_in_with'], { type: 'phone' }>['number'], string>>,
  Assert<Equal<CodeChannel['type'], 'email' | 'phone'>>,
  Assert<Equal<SignInCodeSent, { session_id: string; code_expires_at: EpochMilliseconds }>>,
  Assert<Equal<ChannelCodeSent, { channel: ProvedChannel; code_expires_at: EpochMilliseconds }>>,
  Assert<Equal<Parameters<ArkyClient['auth']['openAnonymous']>, [params: { space_id: string; identity_scope?: IdentityScope; action: AnonymousAction; challenge_token?: string }, options?: AdminRequestOptions]>>,
  Assert<Equal<IdentityScope, { type: 'network' } | { type: 'space' }>>,
  Assert<Equal<VerificationActivity['outgoing_message_id'], string | null>>,
  Assert<Missing<ArkyClient['auth'], 'captureEmail'>>,
  Assert<Missing<Session, 'superseded_at'>>,
  Assert<Missing<Session, 'revoked_at'>>,
  Assert<Equal<typeof record, Session>>,
  Assert<Equal<keyof StorefrontSession, 'type' | 'id' | 'identity_id' | 'identity'>>,
  Assert<Equal<Extract<StorefrontSession, { type: 'signed_in' }>['signed_in_with'], ProvedChannel>>,
  Assert<Equal<keyof VerifyOwnChannelParams, 'channel' | 'code'>>,
  Assert<Equal<Awaited<ReturnType<ArkyClient['auth']['channel']['verify']>>, OwnIdentity | null>>,
  Assert<Missing<ArkyClient['auth'], 'changeEmail' | 'verifyNewLogin' | 'addLogin' | 'updateLogin' | 'deleteLogin'>>,
  Assert<Missing<UpdateIdentityMeParams, 'email'>>,
  Assert<Missing<UpdateIdentityMeParams, 'language'>>,
  Assert<Equal<keyof UpdateIdentityMeParams, 'expected_updated_at' | 'addresses'>>,
  Assert<Missing<UpdateIdentityMeParams, 'birth_date'>>,
  Assert<Equal<Parameters<ArkyClient['me']['updateProfile']>[0], UpdateIdentityMeParams>>,
];

const refreshedAway: Session = {
  id: 'session', space_id: 'space',
  state: {
    type: 'signed_in', identity_id: 'user', signed_in_with: { type: 'email', email: 'ana@example.test' }, pin: { type: 'not_verified' },
    access_expires_at: epochMilliseconds(10), refresh_expires_at: epochMilliseconds(20), authenticated_at: epochMilliseconds(1), last_seen_at: epochMilliseconds(5), push: { type: 'none' },
  },
  user_agent: null, status: { type: 'revoked', at: epochMilliseconds(6) },
  created_at: epochMilliseconds(1), updated_at: epochMilliseconds(6),
};

type Revoked = { type: 'revoked'; at: EpochMilliseconds };
type Superseded = { type: 'superseded'; at: EpochMilliseconds };
type SessionCommon = Omit<Session, 'state' | 'status'>;
type SignedIn = Extract<SessionState, { type: 'signed_in' }>;
type Anonymous = Extract<SessionState, { type: 'anonymous' }>;

export type UserSessionLifecycleContracts = [
  Assert<Equal<SessionStatus, { type: 'active' } | Superseded | Revoked>>,
  Assert<Equal<Session['status'], SessionStatus>>,
  Assert<Equal<Session['state'], SessionState>>,
  Assert<Equal<Session['space_id'], string>>,
  Assert<Missing<Session, 'scope'>>,
  Assert<Accepts<Session, SessionCommon & { state: SignedIn; status: { type: 'superseded' } }> extends false ? true : false>,
  Assert<Accepts<Session, SessionCommon & { state: SignedIn; status: Superseded }>>,
  Assert<Accepts<Session, SessionCommon & { state: Anonymous; status: Revoked }>>,
  Assert<Accepts<Session, SessionCommon & { state: SignedIn; status: Revoked }>>,
  Assert<Missing<AnonymousSession, 'status'>>,
  Assert<Missing<AuthToken, 'status'>>,
  Assert<Missing<StorefrontSession, 'status'>>,
  Assert<Equal<StorefrontSession['type'], 'anonymous' | 'signed_in' | 'parent'>>,
  Assert<Equal<Extract<StorefrontSession, { type: 'anonymous' }>, { type: 'anonymous'; id: string; identity_id: string; identity: OwnIdentity | null }>>,
];

void [status, revoked, visitor, signedIn, record, refreshedAway];
