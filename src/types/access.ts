import type { EpochMilliseconds } from "./time";
import type { CommerceParty, When } from "./common";
import type { RecordAssignment } from "./content";
import type { PlanFeatures, SpaceType } from "./tenant";
import type { AccessPlanRef, AccessOfferingOwnership, EntitlementDelivery } from "./accessOffering";
import type { Field } from "./field";
import type { AccessCondition, AccessRule } from "./permission";
import type {
  AccessGrantSubscriptionTermsState,
  SubscriptionEntitlement,
  SubscriptionEveryStatus,
  SubscriptionNeverStatus,
  SubscriptionPaymentMethod,
  SubscriptionTarget,
  SubscriptionTerms,
} from "./subscription";

export interface AccessProductChoice {
  entitlement_id: string;
  variant_ids: string[];
  quantity: number;
  delivery: EntitlementDelivery;
  allocation_weight: number;
}

export interface Access {
  id: string;
  space_id: string;
  key: string;
  fields: Field[];
  conditions: AccessCondition[];
  rules: AccessRule[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface AccessDetail extends Access {
  product_choices: AccessProductChoice[];
}

export type AccessSource =
  | { type: "standard_grant" }
  | { type: "tenant_grant" }
  | { type: "identity_access" };

export interface AccessEntry {
  access_id: string;
  space_id: string;
  source: AccessSource;
  rules: AccessRule[];
}

export interface TenantAccess {
  owner: boolean;
  access_definitions: AccessEntry[];
}

export type TenantAccessLocations = { type: "all" } | { type: "at_locations"; tenant_location_ids: string[] };

export type IdentityAccessStatus =
  | { type: "invited_identity"; identity_id: string }
  | { type: "invited_email"; email: string; language: string }
  | { type: "invited_phone"; number: string; language: string }
  | { type: "invited_key_by_email"; key: string; email: string; language: string }
  | { type: "invited_key_by_phone"; key: string; number: string; language: string }
  | { type: "active"; identity_id: string }
  | { type: "disabled"; identity_id: string };

export type IdentityAccessStatusTypeName = IdentityAccessStatus["type"];

export type AccessGrantStatus = IdentityAccessStatus;

export type CompanyGrantLocations =
  | { type: "all" }
  | { type: "ids"; company_location_ids: string[] };

export type DefaultGrantParty =
  | { type: "no_session" }
  | { type: "identity_anonymous" }
  | { type: "identity_network" }
  | { type: "identity_private" }
  | { type: "company" }
  | { type: "platform_self" };

export type GrantSubject =
  | { type: "party"; party: CommerceParty }
  | { type: "company_catalog"; company_id: string; locations: CompanyGrantLocations };

export type AssignedPlan =
  | { type: "none" }
  | {
      type: "plan";
      plan: AccessPlanRef;
      ownership: AccessOfferingOwnership;
      entered_plan_at: EpochMilliseconds;
      features: PlanFeatures | null;
      entitlements: SubscriptionEntitlement[];
    };

interface PurchasedGrant {
  subject: GrantSubject;
  target: SubscriptionTarget;
  access_id: string;
  offering_id: string;
  ownership: AccessOfferingOwnership;
  entered_plan_at: EpochMilliseconds;
  effective_at: EpochMilliseconds;
  valid_until: When;
  terms: AccessGrantSubscriptionTermsState;
}

export type AccessGrantType =
  | { type: "default"; parties: DefaultGrantParty[]; access_ids: string[] }
  | { type: "tenant"; access_ids: string[]; status: AccessGrantStatus }
  | { type: "delegate"; access_ids: string[]; identity_id: string; status: AccessGrantStatus }
  | { type: "agent"; access_ids: string[]; agent_id: string }
  | { type: "company"; access_ids: string[]; company_id: string; locations: CompanyGrantLocations; status: AccessGrantStatus }
  | {
      type: "assigned";
      subject: GrantSubject;
      target: SubscriptionTarget;
      access_id: string;
      by_identity_id: string;
      plan: AssignedPlan;
      accepted_at: EpochMilliseconds;
      effective_at: EpochMilliseconds;
      valid_until: When;
      timezone: string;
      status: SubscriptionNeverStatus;
    }
  | (PurchasedGrant & { type: "one_time"; status: SubscriptionNeverStatus })
  | (PurchasedGrant & {
      type: "recurring";
      status: SubscriptionEveryStatus;
      next_occurrence_index: number;
      payment_method: SubscriptionPaymentMethod;
      occurrence: number | null;
      remaining_renewals: number | null;
    })
  | {
      type: "ended";
      agreement_id: string;
      effective_at: EpochMilliseconds;
      offering_id: string;
      subject: CommerceParty;
      target: SubscriptionTarget;
      reason:
        | { type: "replaced"; next_terms_id: string }
        | { type: "withdrawn"; reason: string }
        | { type: "expired"; reason: string };
      terms: SubscriptionTerms;
    };

export interface AccessGrant {
  id: string;
  space_id: string;
  type: AccessGrantType;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type IdentityAccessInvite =
  | { type: "identity"; identity_id: string }
  | { type: "email"; email: string; language: string }
  | { type: "phone"; number: string; language: string }
  | { type: "key_by_email"; key: string; email: string; language: string }
  | { type: "key_by_phone"; key: string; number: string; language: string };

export type IdentityAccessEditableStatus = { type: "active" } | { type: "disabled" };

export interface TenantIdentityAccess {
  id: string;
  space_id: string;
  access_ids: string[];
  status: IdentityAccessStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface TenantIdentityAccessWithTenant extends TenantIdentityAccess {
  tenant_key: string;
  tenant_type: SpaceType;
  access: TenantAccess;
}

export interface AgentIdentityAccess {
  id: string;
  space_id: string;
  agent_id: string;
  access_ids: string[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface DefaultAccessGrant {
  id: string;
  space_id: string;
  parties: DefaultGrantParty[];
  access_ids: string[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface GetDefaultAccessGrantParams {
  space_id: string;
  id: string;
}

export interface CreateDefaultAccessGrantParams {
  space_id: string;
  id: string;
  parties: DefaultGrantParty[];
  access_ids: string[];
}

export interface UpdateDefaultAccessGrantParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  parties?: DefaultGrantParty[];
  access_ids?: string[];
}

export interface DeleteDefaultAccessGrantParams {
  space_id: string;
  id: string;
}

export interface ListedIdentity {
  id: string;
  email: string | null;
  number: string | null;
  records: RecordAssignment[];
}

export interface ListedTenantIdentityAccess {
  user: ListedIdentity | null;
  identity_access: TenantIdentityAccess;
}

export interface IdentityProfile {
  identity_id: string;
  records: RecordAssignment[];
}

export interface FindTenantIdentityDirectoryParams {
  space_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface FindTenantIdentitySessionsParams {
  space_id: string;
  id: string;
  limit?: number;
  cursor?: string | null;
}

export interface RevokeTenantIdentitySessionParams {
  space_id: string;
  id: string;
  session_id: string;
}

export interface IdentityDirectAccessGrant {
  id: string;
  space_id: string;
  identity_id: string;
  access_id: string;
  by_identity_id: string;
  effective_at: EpochMilliseconds;
  valid_until: When;
  timezone: string;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface CompanyDirectAccessGrant {
  id: string;
  space_id: string;
  company_id: string;
  locations: CompanyGrantLocations;
  access_id: string;
  by_identity_id: string;
  effective_at: EpochMilliseconds;
  valid_until: When;
  timezone: string;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface FindIdentityDirectAccessGrantsParams {
  space_id: string;
  identity_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface FindCompanyDirectAccessGrantsParams {
  space_id: string;
  company_id?: string;
  company_location_id?: string;
  limit?: number;
  cursor?: string | null;
}

export interface GetAccessGrantParams {
  space_id: string;
  id: string;
}

export interface CreateIdentityDirectAccessGrantParams {
  space_id: string;
  id: string;
  identity_id: string;
  access_id: string;
  valid_until: When;
}

export interface UpdateIdentityDirectAccessGrantParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  access_id: string;
  valid_until: When;
}

export interface CreateCompanyDirectAccessGrantParams {
  space_id: string;
  id: string;
  company_id: string;
  locations: CompanyGrantLocations;
  access_id: string;
  valid_until: When;
}

export interface UpdateCompanyDirectAccessGrantParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  locations: CompanyGrantLocations;
  access_id: string;
  valid_until: When;
}

export interface DeleteAccessGrantParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface CreateAccessParams {
  space_id: string;
  id: string;
  key: string;
  fields: Field[];
  conditions?: AccessCondition[];
  rules: AccessRule[];
}

export interface GetAccessParams {
  space_id: string;
  id: string;
}

export interface GetAccessByKeyParams {
  space_id: string;
  key: string;
}

export interface UpdateAccessParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key: string;
  fields: Field[];
  conditions?: AccessCondition[];
  rules: AccessRule[];
}

export interface DeleteAccessParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface FindParentAccessParams {
  space_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface FindAgentIdentityAccessParams {
  space_id: string;
  agent_id?: string;
  limit?: number;
  cursor?: string | null;
}

export interface GetAgentIdentityAccessParams {
  space_id: string;
  id: string;
}

export interface CreateAgentIdentityAccessParams {
  space_id: string;
  id: string;
  agent_id: string;
  access_ids: string[];
}

export interface UpdateAgentIdentityAccessParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  access_ids: string[];
}

export interface DeleteAgentIdentityAccessParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface InviteTenantIdentityAccessParams {
  space_id: string;
  id: string;
  invite: IdentityAccessInvite;
  access_ids: string[];
}

export interface ResendTenantIdentityAccessInviteParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface DeleteTenantIdentityAccessParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface UpdateTenantIdentityAccessParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  access_ids: string[];
}

export interface ChangeTenantIdentityAccessStatusParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  status: IdentityAccessEditableStatus;
}

export interface AcceptTenantInviteParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export type IdentityAccessSearchStatus = "active" | "disabled" | "invited";

export type IdentityAccessSortField = "email";

export interface GetOwnTenantIdentityAccessParams {
  space_id: string;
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

export type OwnMembership = TenantIdentityAccessWithTenant;

export interface AccessFindParams {
  space_id: string;
  index: string;
  limit?: number;
  cursor?: string | null;
}

export interface AccessGrantFindParams {
  space_id: string;
  index: string;
  query?: string;
  access_id?: string;
  status?: IdentityAccessSearchStatus;
  identity_id?: string;
  limit?: number;
  cursor?: string | null;
  sort_field?: "id" | "email" | "created_at" | "updated_at";
  sort_direction?: "asc" | "desc";
}

export interface DefaultAccessGrantFindParams {
  space_id: string;
  index: string;
  limit?: number;
  cursor?: string | null;
}
