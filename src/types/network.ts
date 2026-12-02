import type { Currency, EmailContact, ProviderEffectError, SortDirection } from "./common";
import type { CalendarDate, CalendarMonth, Days, EpochMilliseconds } from "./time";
import type { FeatureType, MonthFeatureType, Tenant, TenantSearchStatus, TenantSubdomain } from "./tenant";
import type { NetworkTenantAddresses } from "./notification";
import type { StripeSecretKeyType } from "./tenantProvider";
import type { ListedMembershipUser, LoginAddress } from "./member";
import type { NetworkPermission, RoleSecondFactor, TenantPermission } from "./permission";
import type { NetworkCheckout } from "./checkoutPolicy";
import type { AssistantToolType } from "./support";

export type NetworkMemberRegistration =
  | { type: "network_invite" }
  | { type: "network_or_tenant_invite" }
  | { type: "open" };

export type NetworkMembers = { type: "connected"; registration: NetworkMemberRegistration } | { type: "isolated" };

export type NetworkGuardians = { type: "tenant_only" } | { type: "network_and_tenant" };

export type NetworkUsers =
  | { type: "connected"; guardians: NetworkGuardians }
  | { type: "isolated" }
  | { type: "tenant_and_network"; guardians: NetworkGuardians };

export interface NetworkIdentity {
  members: NetworkMembers;
  users: NetworkUsers;
}

export type PhoneChannel = { type: "viber" } | { type: "whats_app" } | { type: "sms" };

export type NetworkSubdomains = { type: "none" } | { type: "domain"; domain: string; reserved_keys: string[] };

export type NetworkStatus = { type: "active" } | { type: "deleting" };

export interface NetworkMessageBudget {
  network_day: PlanLimit;
  tenant_day: PlanLimit;
}

export interface Network {
  id: string;
  name: string;
  status: NetworkStatus;
  identity: NetworkIdentity;
  phone_order: PhoneChannel[];
  message_budget: NetworkMessageBudget;
  checkout: NetworkCheckout;
  subdomains: NetworkSubdomains;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type NetworkProviderStatus = "active" | "disabled";

export type NetworkElevenLabsRegion = "global" | "us" | "eu" | "in" | "sg";

export interface NetworkElevenLabsTools {
  confirm: string;
  transfer: string;
  request_callback: string;
  optional: Partial<Record<AssistantToolType, string>>;
}

export type NetworkElevenLabsSetup =
  | { type: "waiting" }
  | { type: "ready"; agent_id: string; tools: NetworkElevenLabsTools; at: EpochMilliseconds }
  | { type: "failed"; error: ProviderEffectError; at: EpochMilliseconds };

export type NetworkProviderType =
  | {
      type: "resend";
      webhook_id: string;
      from_name: string;
      from_address: string;
      tenant_addresses: NetworkTenantAddresses;
    }
  | { type: "stripe"; account_id: string; publishable_key: string; secret_key: StripeSecretKeyType }
  | { type: "twilio"; account_sid: string }
  | { type: "whats_app"; phone_number_id: string; callback_url: string; verify_token: string }
  | { type: "viber"; sender: string }
  | { type: "eleven_labs"; region: NetworkElevenLabsRegion; setup: NetworkElevenLabsSetup }
  | { type: "anthropic" }
  | { type: "turnstile"; site_key: string };

export interface NetworkProvider {
  id: string;
  network_id: string;
  type: NetworkProviderType;
  status: NetworkProviderStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type PlanLimit = { type: "unlimited" } | { type: "max"; count: number };
export type PlanFeatures = Record<FeatureType | MonthFeatureType, PlanLimit>;
export type PlanTrial = { type: "none" } | { type: "days"; period: Days };
export type NetworkPlanPublicPrice =
  | { type: "free" }
  | { type: "lifetime"; amount: number; currency: Currency }
  | { type: "monthly"; amount: number; currency: Currency; months: number; trial: PlanTrial }
  | { type: "yearly"; amount: number; currency: Currency; years: number; trial: PlanTrial };
export type NetworkPlanNetworkPrice =
  | { type: "free" }
  | { type: "outside" }
  | { type: "lifetime"; amount: number; currency: Currency }
  | { type: "monthly"; amount: number; currency: Currency; months: number; trial: PlanTrial }
  | { type: "yearly"; amount: number; currency: Currency; years: number; trial: PlanTrial };
export type NetworkPlanAccess =
  | { type: "public"; price: NetworkPlanPublicPrice }
  | { type: "network_only"; price: NetworkPlanNetworkPrice };

export interface NetworkPlan {
  id: string;
  network_id: string;
  name: string;
  tier: number;
  access: NetworkPlanAccess;
  features: PlanFeatures;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface FindNetworksParams { limit?: number; cursor?: string | null }
export interface GetNetworkParams { id: string }
export interface CreateNetworkParams {
  id: string;
  name: string;
  identity: NetworkIdentity;
  phone_order?: PhoneChannel[];
  checkout?: NetworkCheckout;
  subdomains?: NetworkSubdomains;
}
export interface UpdateNetworkParams {
  id: string;
  expected_updated_at: EpochMilliseconds;
  name?: string;
}
export interface ReplaceNetworkPhoneOrderParams {
  id: string;
  expected_updated_at: EpochMilliseconds;
  phone_order: PhoneChannel[];
}
export interface ReplaceNetworkMessageBudgetParams {
  id: string;
  expected_updated_at: EpochMilliseconds;
  message_budget: NetworkMessageBudget;
}
export interface GetNetworkUsageParams {
  network_id: string;
  month: CalendarMonth;
  ids: string[];
}
export interface UsageByLogin {
  tenant: number;
  network: number;
}
export interface NetworkUsageTenant {
  tenant_id: string;
  sms_by_login: UsageByLogin;
  viber_messages: number;
  whats_app_messages: number;
  emails_by_login: UsageByLogin;
  call_seconds_by_login: UsageByLogin;
  budget_day: CalendarDate;
  budget_day_messages: number;
}
export interface NetworkUsage {
  network_id: string;
  month: CalendarMonth;
  message_budget: NetworkMessageBudget;
  budget_day: CalendarDate;
  budget_day_messages: number;
  tenants: NetworkUsageTenant[];
}
export interface ReplaceNetworkSubdomainsParams {
  id: string;
  expected_updated_at: EpochMilliseconds;
  subdomains: NetworkSubdomains;
}
export interface SetNetworkUserGuardiansParams {
  id: string;
  expected_updated_at: EpochMilliseconds;
  guardians: NetworkGuardians;
}
export interface DeleteNetworkParams { id: string; expected_updated_at: EpochMilliseconds }
export interface FindNetworkPlansParams extends FindNetworksParams { network_id: string }
export interface CreateNetworkPlanParams {
  id: string;
  network_id: string;
  name: string;
  tier: number;
  access: NetworkPlanAccess;
  features: PlanFeatures;
}
export interface UpdateNetworkPlanParams {
  id: string;
  network_id: string;
  expected_updated_at: EpochMilliseconds;
  name?: string;
  tier?: number;
  access?: NetworkPlanAccess;
  features?: PlanFeatures;
}
export interface DeleteNetworkPlanParams extends DeleteNetworkParams { network_id: string }
export interface FindNetworkTenantsParams extends FindNetworksParams { network_id: string }

export type NetworkTenantUsageField =
  | "assistant_seconds"
  | "model_input_tokens"
  | "model_output_tokens"
  | "transcriptions"
  | "call_seconds"
  | "sms"
  | "emails";

interface SearchNetworkTenantsFilters {
  network_id: string;
  query?: string;
  city?: string;
  status?: TenantSearchStatus;
  limit?: number;
  cursor?: string | null;
}

export type SearchNetworkTenantsParams =
  | (SearchNetworkTenantsFilters & { sort_direction?: SortDirection; sort_field?: never; month?: never })
  | (SearchNetworkTenantsFilters & { sort_field: NetworkTenantUsageField; month: CalendarMonth; sort_direction?: never });

export interface GetNetworkTenantParams { network_id: string; tenant_id: string }

export interface NameNetworkTenantOwnerParams {
  network_id: string;
  tenant_id: string;
  email: string;
  language: string;
  expected_updated_at: EpochMilliseconds;
}

export interface SetNetworkTenantSubdomainParams {
  network_id: string;
  tenant_id: string;
  expected_updated_at: EpochMilliseconds;
  subdomain: TenantSubdomain;
}

export interface NetworkTenantCounts {
  members: number;
  users: number;
}

export interface NetworkTenantUsage {
  month: CalendarMonth;
  assistant_seconds: number;
  model_input_tokens: number;
  model_output_tokens: number;
  transcriptions: number;
  call_seconds: number;
  sms: number;
  emails: number;
}

export interface NetworkTenant extends Tenant {
  owner_email: string;
  city: string | null;
  counts: NetworkTenantCounts;
  usage: NetworkTenantUsage;
}

export interface FindNetworkProvidersParams { network_id: string; limit?: number; cursor?: string | null }
export interface GetNetworkProviderParams { network_id: string; id: string }
export interface SetNetworkProviderStatusParams {
  network_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  status: NetworkProviderStatus;
}
export interface DeleteNetworkProviderParams {
  network_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}
export interface ConnectNetworkResendParams {
  network_id: string;
  id: string;
  api_key: string;
  from_name: string;
  from_address: string;
  tenant_addresses: NetworkTenantAddresses;
}
export interface ReplaceNetworkResendKeyParams {
  network_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  api_key: string;
}
export interface UpdateNetworkResendParams {
  network_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  from_name: string;
  from_address: string;
  tenant_addresses: NetworkTenantAddresses;
}
export interface ConnectNetworkStripeParams {
  network_id: string;
  id: string;
  publishable_key: string;
  secret_key: string;
  webhook_secret: string;
}
export interface ReplaceNetworkStripeKeysParams {
  network_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  publishable_key: string;
  secret_key: string;
  webhook_secret: string;
}
export interface ConnectNetworkTwilioParams {
  network_id: string;
  id: string;
  account_sid: string;
  auth_token: string;
}
export interface ReplaceNetworkTwilioAuthTokenParams {
  network_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  auth_token: string;
}
export interface ConnectNetworkElevenLabsParams {
  network_id: string;
  id: string;
  api_key: string;
  region: NetworkElevenLabsRegion;
}
export interface SetUpNetworkElevenLabsAgainParams {
  network_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}
export interface ConnectNetworkAnthropicParams {
  network_id: string;
  id: string;
  api_key: string;
}

export interface ReplaceNetworkAnthropicKeyParams {
  network_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  api_key: string;
}

export interface ConnectNetworkWhatsAppParams {
  network_id: string;
  id: string;
  phone_number_id: string;
  access_token: string;
  webhook_secret: string;
}

export interface ReplaceNetworkWhatsAppKeysParams {
  network_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  access_token: string;
  webhook_secret: string;
}

export interface ConnectNetworkViberParams {
  network_id: string;
  id: string;
  sender: string;
  api_key: string;
  webhook_secret: string;
}

export interface ReplaceNetworkViberKeysParams {
  network_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  api_key: string;
  webhook_secret: string;
}

export interface ConnectNetworkTurnstileParams {
  network_id: string;
  id: string;
  site_key: string;
  secret_key: string;
}

export interface ReplaceNetworkTurnstileKeyParams {
  network_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  secret_key: string;
}

export interface NetworkRole {
  id: string;
  network_id: string;
  key: string;
  permissions: NetworkPermission[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface NetworkAccess {
  permissions: NetworkPermission[];
}

export type NetworkMembershipStatus =
  | { type: "invited"; contact: EmailContact }
  | { type: "active"; identity_id: string }
  | { type: "disabled"; identity_id: string };

export type NetworkMembershipEditableStatus = { type: "active" } | { type: "disabled" };

export interface NetworkMembership {
  id: string;
  network_id: string;
  role_ids: string[];
  status: NetworkMembershipStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface OwnNetworkMembership extends NetworkMembership {
  access: NetworkAccess;
}

export interface ListedNetworkMembership {
  user: ListedMembershipUser | null;
  membership: NetworkMembership;
}

export interface FindNetworkRolesParams { network_id: string; limit?: number; cursor?: string | null }
export interface GetNetworkRoleParams { network_id: string; id: string }
export interface CreateNetworkRoleParams {
  network_id: string;
  id: string;
  key: string;
  permissions: NetworkPermission[];
}
export interface UpdateNetworkRoleParams {
  network_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key: string;
  permissions: NetworkPermission[];
}
export interface DeleteNetworkRoleParams { network_id: string; id: string; expected_updated_at: EpochMilliseconds }

export interface FindNetworkTenantRolesParams { network_id: string; limit?: number; cursor?: string | null }
export interface GetNetworkTenantRoleParams { network_id: string; id: string }
export interface CreateNetworkTenantRoleParams {
  network_id: string;
  id: string;
  key: string;
  permissions: TenantPermission[];
  second_factor: RoleSecondFactor;
}
export interface UpdateNetworkTenantRoleParams {
  network_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key: string;
  permissions: TenantPermission[];
  second_factor: RoleSecondFactor;
}
export interface DeleteNetworkTenantRoleParams { network_id: string; id: string; expected_updated_at: EpochMilliseconds }

export interface FindNetworkMembersParams { network_id: string; limit?: number; cursor?: string | null }
export interface InviteNetworkMemberParams {
  network_id: string;
  id: string;
  contact: EmailContact;
  role_ids: string[];
}
export interface UpdateNetworkMemberRolesParams {
  network_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  role_ids: string[];
}
export interface ChangeNetworkMemberStatusParams {
  network_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  status: NetworkMembershipEditableStatus;
}
export interface DeleteNetworkMemberParams { network_id: string; id: string; expected_updated_at: EpochMilliseconds }
export interface GetOwnNetworkMembershipParams { network_id: string }
export interface ResetNetworkMemberSecondFactorParams { network_id: string; id: string }
export interface AcceptNetworkInviteParams { network_id: string; expected_updated_at: EpochMilliseconds }
export interface FindNetworkTenantSubscriptionsParams { network_id: string; ids: string[] }

export interface StartIdentityRecoveryParams {
  network_id: string;
  identity_id: string;
  id: string;
  lost: LoginAddress;
}

export interface IdentityRecoveryStarted {
  recovery_id: string;
  sent_to: string;
  code_expires_at: EpochMilliseconds;
}

export type GetVerificationActivityParams =
  | { network_id: string; request_id: string }
  | { network_id: string; outgoing_message_id: string };

export type VerificationOutcome =
  | { type: "issued"; expires_at: EpochMilliseconds }
  | { type: "used"; used_at: EpochMilliseconds }
  | { type: "expired"; expired_at: EpochMilliseconds };

export interface VerificationActivity {
  request_id: string;
  outgoing_message_id: string;
  destination: string;
  issued_at: EpochMilliseconds;
  outcome: VerificationOutcome;
}

export type NetworkAuditActor =
  | { type: "member"; identity_id: string }
  | { type: "network_user"; identity_id: string }
  | { type: "arky" };

export type MessageBudgetScope = { type: "network" } | { type: "tenant"; tenant_id: string };

export type NetworkAuditAction =
  | {
      type: "network_guardian_granted";
      dependent_identity_id: string;
      guardian_identity_id: string;
      grant_id: string;
      approval_reference: string;
      verified_by_identity_id: string;
    }
  | { type: "network_guardian_revoked"; dependent_identity_id: string; guardian_identity_id: string; grant_id: string }
  | { type: "identity_recovery_started"; identity_id: string; recovery_id: string }
  | { type: "identity_recovery_refused"; identity_id: string; recovery_id: string }
  | { type: "identity_recovery_completed"; identity_id: string; recovery_id: string }
  | { type: "identity_blocked"; identity_id: string; reason: string }
  | { type: "identity_unblocked"; identity_id: string }
  | { type: "network_checkout_replaced" }
  | { type: "message_budget_reached"; scope: MessageBudgetScope; day: CalendarDate };

export interface NetworkAuditEntry {
  id: string;
  network_id: string;
  actor: NetworkAuditActor;
  action: NetworkAuditAction;
  at: EpochMilliseconds;
}

export interface FindNetworkAuditLogsParams {
  network_id: string;
  target_identity_id?: string;
  limit?: number;
  cursor?: string | null;
}

export interface BlockNetworkIdentityParams {
  network_id: string;
  identity_id: string;
  reason: string;
}

export interface UnblockNetworkIdentityParams {
  network_id: string;
  identity_id: string;
}
