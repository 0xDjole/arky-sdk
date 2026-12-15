import type { EpochMilliseconds } from "./time";
import type { CommerceParty, SortDirection, When } from "./common";
import type { RecordAssignment } from "./content";
import type { PlanFeatures, TenantType } from "./tenant";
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
  tenant_id: string;
  key: string;
  fields: Field[];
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
  tenant_id: string;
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
  | { type: "identities" }
  | { type: "companies" }
  | { type: "all_parties" };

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
  | { type: "default"; party: DefaultGrantParty; access_ids: string[]; conditions: AccessCondition[] }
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
  tenant_id: string;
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
  tenant_id: string;
  access_ids: string[];
  status: IdentityAccessStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface TenantIdentityAccessWithTenant extends TenantIdentityAccess {
  tenant_key: string;
  tenant_type: TenantType;
  access: TenantAccess;
}

export interface AgentIdentityAccess {
  id: string;
  tenant_id: string;
  agent_id: string;
  access_ids: string[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface DefaultAccessGrant {
  id: string;
  tenant_id: string;
  party: DefaultGrantParty;
  conditions: AccessCondition[];
  access_ids: string[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface FindDefaultAccessGrantsParams {
  tenant_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface GetDefaultAccessGrantParams {
  tenant_id: string;
  id: string;
}

export interface CreateDefaultAccessGrantParams {
  tenant_id: string;
  id: string;
  party: DefaultGrantParty;
  conditions: AccessCondition[];
  access_ids: string[];
}

export interface UpdateDefaultAccessGrantParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  party?: DefaultGrantParty;
  conditions?: AccessCondition[];
  access_ids?: string[];
}

export interface DeleteDefaultAccessGrantParams {
  tenant_id: string;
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

export interface IdentityDirectAccessGrant {
  id: string;
  tenant_id: string;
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
  tenant_id: string;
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
  tenant_id: string;
  identity_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface FindCompanyDirectAccessGrantsParams {
  tenant_id: string;
  company_id?: string;
  company_location_id?: string;
  limit?: number;
  cursor?: string | null;
}

export interface GetAccessGrantParams {
  tenant_id: string;
  id: string;
}

export interface CreateIdentityDirectAccessGrantParams {
  tenant_id: string;
  id: string;
  identity_id: string;
  access_id: string;
  valid_until: When;
}

export interface UpdateIdentityDirectAccessGrantParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  access_id: string;
  valid_until: When;
}

export interface CreateCompanyDirectAccessGrantParams {
  tenant_id: string;
  id: string;
  company_id: string;
  locations: CompanyGrantLocations;
  access_id: string;
  valid_until: When;
}

export interface UpdateCompanyDirectAccessGrantParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  locations: CompanyGrantLocations;
  access_id: string;
  valid_until: When;
}

export interface DeleteAccessGrantParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface CreateAccessParams {
  tenant_id: string;
  id: string;
  key: string;
  fields: Field[];
  rules: AccessRule[];
}

export interface GetAccessParams {
  tenant_id: string;
  id: string;
}

export interface UpdateAccessParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key: string;
  fields: Field[];
  rules: AccessRule[];
}

export interface DeleteAccessParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface FindAccessParams {
  tenant_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface FindParentAccessParams {
  tenant_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface FindAgentIdentityAccessParams {
  tenant_id: string;
  agent_id?: string;
  limit?: number;
  cursor?: string | null;
}

export interface GetAgentIdentityAccessParams {
  tenant_id: string;
  id: string;
}

export interface CreateAgentIdentityAccessParams {
  tenant_id: string;
  id: string;
  agent_id: string;
  access_ids: string[];
}

export interface UpdateAgentIdentityAccessParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  access_ids: string[];
}

export interface DeleteAgentIdentityAccessParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface InviteTenantIdentityAccessParams {
  tenant_id: string;
  id: string;
  invite: IdentityAccessInvite;
  access_ids: string[];
}

export interface ResendTenantIdentityAccessInviteParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface DeleteTenantIdentityAccessParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface UpdateTenantIdentityAccessParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  access_ids: string[];
}

export interface ChangeTenantIdentityAccessStatusParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  status: IdentityAccessEditableStatus;
}

export interface AcceptTenantInviteParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export type IdentityAccessSearchStatus = "active" | "disabled" | "invited";

export type IdentityAccessSortField = "email";

export interface FindTenantIdentityAccessParams {
  tenant_id: string;
  query?: string;
  access_id?: string;
  status?: IdentityAccessSearchStatus;
  identity_id?: string;
  sort_field?: IdentityAccessSortField;
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface FindOwnTenantIdentityAccessParams {
  limit?: number;
  cursor?: string | null;
}

export interface GetOwnTenantIdentityAccessParams {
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
