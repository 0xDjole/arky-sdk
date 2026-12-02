import type { EpochMilliseconds } from "./time";
import type { EmailContact, SortDirection } from "./common";
import type { ListedMembershipUser, MemberSortField } from "./member";
import type { Block } from "./block";
import type { TenantType } from "./tenant";
import type { DefaultPermission, RoleSecondFactor, TenantPermission } from "./permission";

export interface TenantRole {
  id: string;
  tenant_id: string;
  key: string;
  permissions: TenantPermission[];
  second_factor: RoleSecondFactor;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface NetworkTenantRole {
  id: string;
  network_id: string;
  key: string;
  permissions: TenantPermission[];
  second_factor: RoleSecondFactor;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface DefaultRole {
  id: string;
  tenant_id: string;
  key: string;
  permissions: DefaultPermission[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface TenantRoleAccess {
  role_id: string;
  permissions: TenantPermission[];
}

export interface TenantAccess {
  owner: boolean;
  roles: TenantRoleAccess[];
}

export type TenantAccessLocations = { type: "all" } | { type: "at_locations"; tenant_location_ids: string[] };

export type TenantMembershipStatus =
  | { type: "invited"; contact: EmailContact }
  | { type: "owner_invited"; contact: EmailContact }
  | { type: "active"; identity_id: string }
  | { type: "disabled"; identity_id: string };

export type TenantMembershipEditableStatus = { type: "active" } | { type: "disabled" };

export interface TenantMembership {
  id: string;
  tenant_id: string;
  role_ids: string[];
  status: TenantMembershipStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface TenantAssistantMembership {
  id: string;
  tenant_id: string;
  assistant_id: string;
  role_ids: string[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface TenantMembershipWithTenantName extends TenantMembership {
  tenant_name: string;
  tenant_type: TenantType;
  access: TenantAccess;
}

export interface TenantMemberProfile {
  identity_id: string;
  blocks: Block[];
}

export interface FindTenantMemberDirectoryParams {
  tenant_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface FindTenantMemberSessionsParams {
  tenant_id: string;
  id: string;
  limit?: number;
  cursor?: string | null;
}

export interface RevokeTenantMemberSessionParams {
  tenant_id: string;
  id: string;
  session_id: string;
}

export interface ListedTenantMembership {
  user: ListedMembershipUser | null;
  membership: TenantMembership;
}

export interface CreateTenantRoleParams {
  tenant_id: string;
  id: string;
  key: string;
  permissions: TenantPermission[];
  second_factor: RoleSecondFactor;
}

export interface GetTenantRoleParams {
  tenant_id: string;
  id: string;
}

export interface UpdateTenantRoleParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key: string;
  permissions: TenantPermission[];
  second_factor: RoleSecondFactor;
}

export interface DeleteTenantRoleParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface FindTenantRolesParams {
  tenant_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface FindNetworkTenantRolesOfTenantParams {
  tenant_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface GetDefaultRoleParams {
  tenant_id: string;
}

export interface CreateDefaultRoleParams {
  tenant_id: string;
  id: string;
  key: string;
  permissions: DefaultPermission[];
}

export interface UpdateDefaultRoleParams {
  tenant_id: string;
  expected_updated_at: EpochMilliseconds;
  key: string;
  permissions: DefaultPermission[];
}

export interface DeleteDefaultRoleParams {
  tenant_id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface FindTenantAssistantMembershipsParams {
  tenant_id: string;
  assistant_id?: string;
  limit?: number;
  cursor?: string | null;
}

export interface GetTenantAssistantMembershipParams {
  tenant_id: string;
  id: string;
}

export interface CreateTenantAssistantMembershipParams {
  tenant_id: string;
  id: string;
  assistant_id: string;
  role_ids: string[];
}

export interface UpdateTenantAssistantMembershipParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  role_ids: string[];
}

export interface DeleteTenantAssistantMembershipParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface InviteTenantMemberParams {
  tenant_id: string;
  id: string;
  contact: EmailContact;
  role_ids: string[];
}

export interface ResendTenantInviteParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface DeleteTenantMemberParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface UpdateTenantMemberRolesParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  role_ids: string[];
}

export interface ChangeTenantMemberStatusParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  status: TenantMembershipEditableStatus;
}

export interface AcceptTenantInviteParams {
  tenant_id: string;
  expected_updated_at: EpochMilliseconds;
}

export type TenantMemberSearchStatus = "active" | "disabled" | "invited";

export interface FindTenantMembersParams {
  tenant_id: string;
  query?: string;
  role_id?: string;
  status?: TenantMemberSearchStatus;
  identity_id?: string;
  sort_field?: MemberSortField;
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface FindOwnTenantMembershipsParams {
  limit?: number;
  cursor?: string | null;
}

export interface GetOwnTenantMembershipParams {
  tenant_id: string;
}
