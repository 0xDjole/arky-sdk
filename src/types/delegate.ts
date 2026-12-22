import type { EpochMilliseconds } from "./time";
import type { CollectionRecordFieldInput } from "./field";
import type { ChallengeChannel, ProvedChannel } from "./session";
import type { IdentityAccessStatus, ListedIdentity } from "./access";
import type { Identity } from "./user";

export type DelegateInvite =
  | { type: "identity"; identity_id: string }
  | { type: "email"; email: string; language: string }
  | { type: "phone"; number: string; language: string };

export type DelegateEditableStatus = { type: "active" } | { type: "disabled" };

export type IdentityDelegateRefusalCode =
  | "IDENTITY_DELEGATE.CHANGED"
  | "IDENTITY_DELEGATE.ALREADY_DELEGATE"
  | "IDENTITY_DELEGATE.INVITE_TAKEN"
  | "IDENTITY_DELEGATE.NOT_JOINED"
  | "IDENTITY_DELEGATE.NOT_INVITED"
  | "IDENTITY_DELEGATE.OWN_IDENTITY"
  | "IDENTITY_DELEGATE.ACCESS_SCOPE";

export type ActAsRefusalCode =
  | "ACT_AS.SESSION_REQUIRED"
  | "ACT_AS.OWN_IDENTITY"
  | "ACT_AS.NOT_DELEGATE"
  | "ACT_AS.NOT_HERE"
  | "SESSION.PIN_REQUIRED";

export interface IdentityDelegate {
  id: string;
  identity_id: string;
  access_ids: string[];
  status: IdentityAccessStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface ListedIdentityDelegate {
  identity: ListedIdentity | null;
  delegate: IdentityDelegate;
}

export interface DelegateIdentityCreated {
  identity: Identity;
  delegate: IdentityDelegate;
}

export interface DelegateIdentityRecordInput {
  id: string;
  collection_id: string;
  key: string;
  fields: CollectionRecordFieldInput[];
}

export interface CreateDelegateIdentityParams {
  id: string;
  records?: DelegateIdentityRecordInput[];
}

export interface HandoverDelegateChannelParams {
  identity_id: string;
  channel: ChallengeChannel;
}

export interface VerifyDelegateHandoverChannelParams {
  identity_id: string;
  channel: ProvedChannel;
  code: string;
}

export interface FindDelegatesParams {
  limit?: number;
  cursor?: string | null;
}

export interface GetIdentityDelegatesParams {
  identity_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface InviteDelegateParams {
  identity_id: string;
  id: string;
  invite: DelegateInvite;
  access_ids: string[];
}

export interface FindDelegateInvitesParams {
  limit?: number;
  cursor?: string | null;
}

export interface AcceptDelegateInviteParams {
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface ResendDelegateInviteParams {
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface SetDelegateStatusParams {
  id: string;
  expected_updated_at: EpochMilliseconds;
  status: DelegateEditableStatus;
}

export interface DeleteDelegateParams {
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export type SpaceDelegateParams<P> = P & { space_id: string };
