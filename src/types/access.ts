import type { EpochMilliseconds } from "./time";
import type { CommerceParty, PlaceOfSale, When } from "./common";
import type { SpaceType } from "./space";
import type { AccessPlanRef, AccessOfferingOwnership, EntitlementDelivery } from "./accessOffering";
import type { AccessCondition, AccessRuleType } from "./permission";
import type { IdentityAddress } from "./user";
import type {
  AccessGrantPendingChange,
  AccessGrantVersion,
  AccessGrantVersionOutcome,
  SubscriptionEveryStatus,
  SubscriptionNeverStatus,
  SubscriptionPaymentMethod,
  SubscriptionProductChoice,
  SubscriptionTarget,
} from "./subscription";

export interface AccessProductChoice {
  access_rule_id: string;
  variant_ids: string[];
  quantity: number;
  delivery: EntitlementDelivery;
  allocation_weight: number;
}

export interface AccessRule {
  id: string;
  space_id: string;
  access_id: string;
  type: AccessRuleType;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface AccessRuleInput {
  id: string;
  type: AccessRuleType;
}

export interface Access {
  id: string;
  space_id: string;
  key: string;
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
  | { type: "space_grant" }
  | { type: "identity_access" };

export interface AccessEntry {
  access_id: string;
  space_id: string;
  key: string;
  source: AccessSource;
  rules: AccessRuleInput[];
}

export interface SpaceAccess {
  owner: boolean;
  access_definitions: AccessEntry[];
}

export type SpaceAccessLocations = { type: "all" } | { type: "at_locations"; location_ids: string[] };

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

export type AccessGrantSubject =
  | { type: "party"; party: CommerceParty }
  | { type: "company_catalog"; company_id: string; locations: CompanyGrantLocations };

export type CompanyIdentityScope = { type: "same_space" } | { type: "other_space"; space_id: string };
export type RenewalLimit = { type: "unlimited" } | { type: "remaining"; count: number };

export type CheckoutTool =
  | { type: "book"; sales_channel_id: string; market_id: string }
  | { type: "order"; sales_channel_id: string; market_id: string; place_of_sale: PlaceOfSale };

export type AccessGrantType =
  | { type: "default"; parties: DefaultGrantParty[]; access_ids: string[] }
  | { type: "space"; access_ids: string[]; status: AccessGrantStatus }
  | { type: "delegate"; access_ids: string[]; identity_id: string; status: AccessGrantStatus }
  | { type: "agent"; step_id: string; access_ids: string[]; checkout_tools: CheckoutTool[] }
  | { type: "company"; access_ids: string[]; company_id: string; identity_scope: CompanyIdentityScope; locations: CompanyGrantLocations; status: AccessGrantStatus }
  | {
      type: "direct";
      subject: AccessGrantSubject;
      target: SubscriptionTarget;
      access_id: string;
      by_identity_id: string;
      accepted_at: EpochMilliseconds;
      effective_at: EpochMilliseconds;
      valid_until: When;
      timezone: string;
      status: SubscriptionNeverStatus;
    }
  | {
      type: "assigned_plan";
      subject: AccessGrantSubject;
      target: SubscriptionTarget;
      access_id: string;
      grant_version_id: string;
      plan: AccessPlanRef;
      ownership: AccessOfferingOwnership;
      by_identity_id: string;
      entered_plan_at: EpochMilliseconds;
      accepted_at: EpochMilliseconds;
      effective_at: EpochMilliseconds;
      valid_until: When;
      timezone: string;
      negotiated_minimum: boolean;
      status: SubscriptionNeverStatus;
    }
  | {
      type: "one_time";
      subject: AccessGrantSubject;
      target: SubscriptionTarget;
      offering_id: string;
      ownership: AccessOfferingOwnership;
      entered_plan_at: EpochMilliseconds;
      effective_at: EpochMilliseconds;
      valid_until: When;
      version: AccessGrantVersion;
      pending: AccessGrantPendingChange;
      status: SubscriptionNeverStatus;
    }
  | {
      type: "recurring";
      subject: AccessGrantSubject;
      target: SubscriptionTarget;
      offering_id: string;
      ownership: AccessOfferingOwnership;
      entered_plan_at: EpochMilliseconds;
      effective_at: EpochMilliseconds;
      valid_until: When;
      version: AccessGrantVersion;
      pending: AccessGrantPendingChange;
      renewals: RenewalLimit;
      next_occurrence_index: number;
      payment_method: SubscriptionPaymentMethod;
      status: SubscriptionEveryStatus;
    }
  | {
      type: "historical";
      grant_id: string;
      subject: AccessGrantSubject;
      target: SubscriptionTarget;
      offering_id: string;
      ownership: AccessOfferingOwnership;
      version: AccessGrantVersion;
      outcome: AccessGrantVersionOutcome;
      closed_at: EpochMilliseconds;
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

export interface SpaceIdentityAccess {
  id: string;
  space_id: string;
  access_ids: string[];
  status: IdentityAccessStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface SpaceIdentityAccessWithSpace extends SpaceIdentityAccess {
  space_key: string;
  space_type: SpaceType;
  access: SpaceAccess;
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
  addresses: IdentityAddress[];
}

export interface ListedSpaceIdentityAccess {
  user: ListedIdentity | null;
  identity_access: SpaceIdentityAccess;
}

export interface IdentityProfile {
  identity_id: string;
}

export interface FindSpaceIdentityDirectoryParams {
  space_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface FindSpaceIdentitySessionsParams {
  space_id: string;
  id: string;
  limit?: number;
  cursor?: string | null;
}

export interface RevokeSpaceIdentitySessionParams {
  space_id: string;
  id: string;
  session_id: string;
}

export interface IdentityDirectAccessGrant {
  id: string;
  space_id: string;
  identity_id: string;
  target: SubscriptionTarget;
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
  target: SubscriptionTarget;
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

export interface DirectIssuance {
  timezone?: string;
  target_space_id?: string;
  choices?: SubscriptionProductChoice[];
  minimum_amount?: number;
}

export interface CreateIdentityDirectAccessGrantParams {
  issuance?: DirectIssuance;
  space_id: string;
  id: string;
  identity_id: string;
  access_id: string;
  valid_until: When;
}

export interface UpdateIdentityDirectAccessGrantParams {
  issuance?: DirectIssuance;
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  access_id: string;
  valid_until: When;
}

export interface CreateCompanyDirectAccessGrantParams {
  issuance?: DirectIssuance;
  space_id: string;
  id: string;
  company_id: string;
  locations: CompanyGrantLocations;
  access_id: string;
  valid_until: When;
}

export interface UpdateCompanyDirectAccessGrantParams {
  issuance?: DirectIssuance;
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
  conditions?: AccessCondition[];
  rules: AccessRuleInput[];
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
  conditions?: AccessCondition[];
  rules: AccessRuleInput[];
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

export interface InviteSpaceIdentityAccessParams {
  space_id: string;
  id: string;
  invite: IdentityAccessInvite;
  access_ids: string[];
}

export interface ResendSpaceIdentityAccessInviteParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface DeleteSpaceIdentityAccessParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface UpdateSpaceIdentityAccessParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  access_ids: string[];
}

export interface ChangeSpaceIdentityAccessStatusParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  status: IdentityAccessEditableStatus;
}

export interface AcceptSpaceInviteParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export type IdentityAccessSearchStatus = "active" | "disabled" | "invited";

export interface GetSpaceIdentityAccessParams {
  space_id: string;
  id: string;
}

export interface GetOwnSpaceIdentityAccessParams {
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

export type OwnMembership = SpaceIdentityAccessWithSpace;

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
  sort_field?: "email";
  sort_direction?: "asc" | "desc";
}

export interface DefaultAccessGrantFindParams {
  space_id: string;
  index: string;
  limit?: number;
  cursor?: string | null;
}
