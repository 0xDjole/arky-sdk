import type { EpochMilliseconds } from "./time";
import type { SortDirection } from "./common";
import type { Block } from "./block";
import type { IdentityChannel, IdentityContact, IdentityStatus } from "./user";

export type MemberSecondFactor =
  | { type: "off" }
  | { type: "totp"; since: EpochMilliseconds; recovery_codes_left: number };

export type LoginAddress =
  | { type: "email"; email: string }
  | { type: "phone"; number: string };

export type LoginContact =
  | { type: "email"; email: string; language: string }
  | { type: "phone"; number: string; language: string };

export interface LoginCodeSent {
  code_expires_at: EpochMilliseconds;
}

export type MemberType =
  | { type: "platform_member"; second_factor: MemberSecondFactor }
  | { type: "network_member"; network_id: string; second_factor: MemberSecondFactor }
  | { type: "tenant_member"; tenant_id: string; second_factor: MemberSecondFactor };

export type MemberTypeName = MemberType["type"];

export interface Member {
  id: string;
  type: MemberType;
  status: IdentityStatus;
  channels: IdentityChannel[];
  contacts: IdentityContact[];
  blocks: Block[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface MemberMe {
  id: string;
  type: MemberType;
  status: IdentityStatus;
  channels: IdentityChannel[];
  contacts: IdentityContact[];
  blocks: Block[];
  session_email: string;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type ListedMemberType =
  | { type: "platform_member" }
  | { type: "network_member"; network_id: string }
  | { type: "tenant_member"; tenant_id: string };

export interface ListedMember {
  id: string;
  type: ListedMemberType;
  email: string;
  blocks: Block[];
  second_factor: MemberSecondFactor;
  status: IdentityStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type ListedMembershipSecondFactor = "on" | "off" | "hidden";

export interface ListedMembershipUser {
  id: string;
  email: string;
  blocks: Block[];
  second_factor: ListedMembershipSecondFactor;
}

export interface UpdateMemberProfileParams {
  blocks?: Block[];
  expected_updated_at: EpochMilliseconds;
}

export interface AddMemberContactParams {
  contact: LoginContact;
  expected_updated_at: EpochMilliseconds;
}

export interface RemoveMemberContactParams {
  address: LoginAddress;
  expected_updated_at: EpochMilliseconds;
}

export interface RequestMemberContactCodeParams {
  number: string;
}

export interface VerifyMemberContactParams {
  number: string;
  code: string;
}

export type MemberContactRefusalCode =
  | "MEMBER_SIGN_IN.CODE_RECENT"
  | "MEMBER_SIGN_IN.CODE_INVALID"
  | "MEMBER_SIGN_IN.ATTEMPTS_EXHAUSTED"
  | "MEMBER_SIGN_IN.UNAVAILABLE"
  | "MEMBER.OWN_DOOR_SIGN_IN_REQUIRED"
  | "MEMBER_CONTACT.ALERT_PHONE_UNCONFIRMED";

export interface ChooseMemberAlertPhoneParams {
  number: string;
  expected_updated_at: EpochMilliseconds;
}

export interface TurnOffMemberAlertPhoneParams {
  expected_updated_at: EpochMilliseconds;
}

export interface RequestMemberLoginCodeParams {
  email: string;
  language: string;
}

export interface VerifyMemberLoginParams {
  email: string;
  code: string;
}

export interface RemoveMemberLoginParams {
  address: { type: "email"; email: string };
}

export interface NewRecoveryCodesParams {
  code: string;
}

export interface RecoveryCodes {
  member: Member;
  recovery_codes: string[];
}

export interface ResetMemberSecondFactorParams {
  identity_id: string;
}

export interface SecondFactorSetup {
  secret: string;
  setup_token: string;
  expires_at: EpochMilliseconds;
}

export interface TurnOnSecondFactorParams {
  setup_token: string;
  code: string;
}

export interface SecondFactorTurnedOn {
  member: Member;
  recovery_codes: string[];
}

export interface TurnOffSecondFactorParams {
  code: string;
}

export type MemberSessionStatus =
  | {
      type: "pending_verification";
      email: string;
      failed_attempts: number;
      verification_expires_at: EpochMilliseconds;
    }
  | {
      type: "pending_second_factor";
      identity_id: string;
      failed_attempts: number;
      expires_at: EpochMilliseconds;
    }
  | {
      type: "active";
      identity_id: string;
      access_expires_at: EpochMilliseconds;
      refresh_expires_at: EpochMilliseconds;
      authenticated_at: EpochMilliseconds;
    }
  | { type: "superseded" }
  | { type: "revoked" };

export type MemberSessionScope =
  | { type: "platform" }
  | { type: "network"; network_id: string }
  | { type: "tenant"; tenant_id: string };

export interface MemberSession {
  id: string;
  scope: MemberSessionScope;
  status: MemberSessionStatus;
  user_agent: string | null;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type MemberSortField = "email";

export interface FindMembersParams {
  query?: string;
  sort_field?: MemberSortField;
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface FindMemberSessionsParams {
  limit?: number;
  cursor?: string | null;
}

export interface RevokeMemberSessionParams {
  id: string;
}

export type MemberTokenTenants =
  | { type: "all" }
  | { type: "ids"; tenant_ids: string[] };

export type MemberTokenStatus = { type: "active" } | { type: "revoked"; revoked_at: EpochMilliseconds };

export type MemberTokenExpiry = { type: "never" } | { type: "at"; expires_at: EpochMilliseconds };

export interface MemberToken {
  id: string;
  identity_id: string;
  email: string;
  name: string;
  token_hint: string;
  tenants: MemberTokenTenants;
  expiry: MemberTokenExpiry;
  status: MemberTokenStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type MemberTokenCreated =
  | { type: "secret_created"; token: MemberToken; value: string }
  | { type: "existing"; token: MemberToken };

export interface CreateMemberTokenParams {
  id: string;
  name: string;
  tenants: MemberTokenTenants;
  expiry: MemberTokenExpiry;
}

export interface FindMemberTokensParams {
  limit?: number;
  cursor?: string | null;
}

export interface RevokeMemberTokenParams {
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface DeleteMemberTokenParams {
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface FindPlatformMembersParams {
  limit?: number;
  cursor?: string | null;
}

export interface AddPlatformMemberParams {
  id: string;
  email: string;
  language: string;
}

export interface BlockPlatformMemberParams {
  identity_id: string;
  reason: string;
}

export interface UnblockPlatformMemberParams {
  identity_id: string;
}

export interface GetPlatformMemberStatusParams {
  identity_id: string;
}

export interface DeletePlatformMemberParams {
  identity_id: string;
}
