import type { EpochMilliseconds } from "./time";
import type { IdentityName } from "./user";

export interface GuardedUser {
  id: string;
  name: IdentityName | null;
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
