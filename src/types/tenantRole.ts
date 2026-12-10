import type { EpochMilliseconds } from "./time";
import type { CommerceParty, SortDirection } from "./common";
import type { CategoryAssignment } from "./content";
import type { TenantType } from "./tenant";
import type { Field } from "./field";
import type { RoleCondition, RolePermission } from "./permission";
import type { SubscriptionRenewal, SubscriptionTarget, SubscriptionTermsState } from "./subscription";

export interface TenantRole {
  id: string;
  tenant_id: string;
  role_group_id: string;
  role_group_position: number;
  key: string;
  fields: Field[];
  permissions: RolePermission[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type Role = TenantRole;

export type RoleSource =
  | { type: "standard_grant" }
  | { type: "tenant_grant" }
  | { type: "identity_roles" };

export interface TenantRoleAccess {
  role_id: string;
  tenant_id: string;
  source: RoleSource;
  permissions: RolePermission[];
}

export interface TenantAccess {
  owner: boolean;
  roles: TenantRoleAccess[];
}

export type TenantAccessLocations = { type: "all" } | { type: "at_locations"; tenant_location_ids: string[] };

export type IdentityRolesStatus =
  | { type: "invited_identity"; identity_id: string }
  | { type: "invited_email"; email: string; language: string }
  | { type: "invited_phone"; number: string; language: string }
  | { type: "invited_key_by_email"; key: string; email: string; language: string }
  | { type: "invited_key_by_phone"; key: string; number: string; language: string }
  | { type: "active"; identity_id: string }
  | { type: "disabled"; identity_id: string };

export type IdentityRolesStatusTypeName = IdentityRolesStatus["type"];

export type RoleGrantStatus = IdentityRolesStatus;

export type CompanyGrantLocations =
  | { type: "all" }
  | { type: "ids"; company_location_ids: string[] };

export type DefaultGrantParty =
  | { type: "identities" }
  | { type: "companies" }
  | { type: "all_parties" };

export type RoleGrantType =
  | { type: "default"; party: DefaultGrantParty; role_ids: string[]; conditions: RoleCondition[] }
  | { type: "tenant"; role_ids: string[]; status: RoleGrantStatus }
  | { type: "delegate"; role_ids: string[]; identity_id: string; status: RoleGrantStatus }
  | { type: "agent"; role_ids: string[]; agent_id: string }
  | { type: "company"; role_ids: string[]; company_id: string; locations: CompanyGrantLocations; status: RoleGrantStatus }
  | { type: "identity_direct"; role_ids: string[]; identity_id: string }
  | { type: "company_direct"; role_ids: string[]; company_id: string; locations: CompanyGrantLocations }
  | {
      type: "subscription";
      role_group_id: string;
      role_id: string;
      subject: CommerceParty;
      target: SubscriptionTarget;
      renewal: SubscriptionRenewal;
      terms: SubscriptionTermsState;
    };

export interface RoleGrant {
  id: string;
  tenant_id: string;
  type: RoleGrantType;
  role_ids: string[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type IdentityRolesInvite =
  | { type: "identity"; identity_id: string }
  | { type: "email"; email: string; language: string }
  | { type: "phone"; number: string; language: string }
  | { type: "key_by_email"; key: string; email: string; language: string }
  | { type: "key_by_phone"; key: string; number: string; language: string };

export type IdentityRolesEditableStatus = { type: "active" } | { type: "disabled" };

export interface TenantIdentityRoles {
  id: string;
  tenant_id: string;
  role_ids: string[];
  status: IdentityRolesStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface TenantIdentityRolesWithTenant extends TenantIdentityRoles {
  tenant_key: string;
  tenant_type: TenantType;
  access: TenantAccess;
}

export interface AllStandardTenantsIdentityRoles {
  id: string;
  network_tenant_id: string;
  role_ids: string[];
  status: IdentityRolesStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface AllStandardTenantsSeatUser {
  id: string;
  key: string | null;
  email: string | null;
  number: string | null;
  categories: CategoryAssignment[];
  pin: "set" | "none";
}

export interface ListedAllStandardTenantsIdentityRoles {
  user: AllStandardTenantsSeatUser | null;
  identity_roles: AllStandardTenantsIdentityRoles;
}

export interface AgentIdentityRoles {
  id: string;
  tenant_id: string;
  agent_id: string;
  role_ids: string[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface DefaultRoleGrant {
  id: string;
  tenant_id: string;
  party: DefaultGrantParty;
  conditions: RoleCondition[];
  role_ids: string[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface FindDefaultRoleGrantsParams {
  tenant_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface GetDefaultRoleGrantParams {
  tenant_id: string;
  id: string;
}

export interface CreateDefaultRoleGrantParams {
  tenant_id: string;
  id: string;
  party: DefaultGrantParty;
  conditions: RoleCondition[];
  role_ids: string[];
}

export interface UpdateDefaultRoleGrantParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  party: DefaultGrantParty;
  conditions: RoleCondition[];
  role_ids: string[];
}

export interface DeleteDefaultRoleGrantParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface ListedIdentity {
  id: string;
  email: string | null;
  number: string | null;
  categories: CategoryAssignment[];
}

export interface ListedTenantIdentityRoles {
  user: ListedIdentity | null;
  identity_roles: TenantIdentityRoles;
}

export interface IdentityProfile {
  identity_id: string;
  categories: CategoryAssignment[];
}

export interface FindTenantIdentityDirectoryParams {
  tenant_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface FindTenantIdentitySessionsParams {
  tenant_id: string;
  id: string;
  limit?: number;
  cursor?: string | null;
}

export interface RevokeTenantIdentitySessionParams {
  tenant_id: string;
  id: string;
  session_id: string;
}

export interface IdentityDirectRoleGrant {
  id: string;
  tenant_id: string;
  identity_id: string;
  role_ids: string[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface CompanyDirectRoleGrant {
  id: string;
  tenant_id: string;
  company_id: string;
  locations: CompanyGrantLocations;
  role_ids: string[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface FindRoleGrantsParams {
  tenant_id: string;
  type?: RoleGrantType["type"];
  identity_id?: string;
  company_id?: string;
  role_id?: string;
  limit?: number;
  cursor?: string | null;
}

export interface GetRoleGrantParams {
  tenant_id: string;
  id: string;
}

export interface CreateIdentityDirectRoleGrantParams {
  tenant_id: string;
  id: string;
  identity_id: string;
  role_ids: string[];
}

export interface UpdateIdentityDirectRoleGrantParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  role_ids: string[];
}

export interface CreateCompanyDirectRoleGrantParams {
  tenant_id: string;
  id: string;
  company_id: string;
  locations: CompanyGrantLocations;
  role_ids: string[];
}

export interface UpdateCompanyDirectRoleGrantParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  locations: CompanyGrantLocations;
  role_ids: string[];
}

export interface DeleteRoleGrantParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface CreateTenantRoleParams {
  tenant_id: string;
  id: string;
  role_group_id: string;
  role_group_position: number;
  key: string;
  fields: Field[];
  permissions: RolePermission[];
}

export interface GetTenantRoleParams {
  tenant_id: string;
  id: string;
}

export interface UpdateTenantRoleParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  role_group_position: number;
  key: string;
  fields: Field[];
  permissions: RolePermission[];
}

export interface DeleteTenantRoleParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface FindTenantRolesParams {
  tenant_id: string;
  role_group_id?: string;
  limit?: number;
  cursor?: string | null;
}

export interface FindParentRolesParams {
  tenant_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface FindAgentIdentityRolesParams {
  tenant_id: string;
  agent_id?: string;
  limit?: number;
  cursor?: string | null;
}

export interface GetAgentIdentityRolesParams {
  tenant_id: string;
  id: string;
}

export interface CreateAgentIdentityRolesParams {
  tenant_id: string;
  id: string;
  agent_id: string;
  role_ids: string[];
}

export interface UpdateAgentIdentityRolesParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  role_ids: string[];
}

export interface DeleteAgentIdentityRolesParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface InviteTenantIdentityRolesParams {
  tenant_id: string;
  id: string;
  invite: IdentityRolesInvite;
  role_ids: string[];
}

export interface ResendTenantIdentityRolesInviteParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface DeleteTenantIdentityRolesParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface UpdateTenantIdentityRolesParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  role_ids: string[];
}

export interface ChangeTenantIdentityRolesStatusParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  status: IdentityRolesEditableStatus;
}

export interface AcceptTenantInviteParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export type IdentityRolesSearchStatus = "active" | "disabled" | "invited";

export type IdentityRolesSortField = "email";

export interface FindTenantIdentityRolesParams {
  tenant_id: string;
  query?: string;
  role_id?: string;
  status?: IdentityRolesSearchStatus;
  identity_id?: string;
  sort_field?: IdentityRolesSortField;
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface FindAllStandardTenantsIdentityRolesParams {
  tenant_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface FindOwnTenantIdentityRolesParams {
  limit?: number;
  cursor?: string | null;
}

export interface GetOwnTenantIdentityRolesParams {
  tenant_id: string;
}

export interface BlockPlatformIdentityParams {
  identity_id: string;
  reason: string;
}

export interface UnblockPlatformIdentityParams {
  identity_id: string;
}

export interface GetPlatformIdentityStatusParams {
  identity_id: string;
}
