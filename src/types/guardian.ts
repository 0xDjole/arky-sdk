import type { EpochMilliseconds } from "./time";
import type { Block } from "./block";

export interface GuardedUser {
  id: string;
  blocks: Block[];
  since: EpochMilliseconds;
}

export interface FindGuardedUsersParams {
  limit?: number;
  cursor?: string | null;
}

export interface OpenGuardianKeyParams {
  identity_id: string;
  id: string;
}

export interface RemoveGuardedUserParams {
  identity_id: string;
}

export interface AddUserGuardianParams {
  tenant_id: string;
  identity_id: string;
  guardian_identity_id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface ClinicNetworkDependent {
  id: string;
  network_identity_id: string;
  grant_id: string;
  since: EpochMilliseconds;
}

export interface FindClinicNetworkDependentsParams {
  limit?: number;
  cursor?: string | null;
}

export interface NetworkGuardian {
  id: string;
  guardian_identity_id: string;
  since: EpochMilliseconds;
}

export interface NetworkDependent {
  id: string;
  grant_id: string;
  since: EpochMilliseconds;
}

export interface FindNetworkGuardiansParams {
  network_id: string;
  identity_id: string;
}

export interface GrantNetworkGuardianParams {
  network_id: string;
  identity_id: string;
  guardian_identity_id: string;
  approval_reference: string;
  verified_by_identity_id: string;
}

export interface RevokeNetworkGuardianParams {
  network_id: string;
  identity_id: string;
  grant_id: string;
}

export interface FindNetworkDependentsParams {
  limit?: number;
  cursor?: string | null;
}
