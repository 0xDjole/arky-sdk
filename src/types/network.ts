import type { Currency, ProviderEffectError, SortDirection } from "./common";
import type { CalendarDate, CalendarMonth, Days, EpochMilliseconds } from "./time";
import type { DayFeatureType, FeatureType, MonthFeatureType, Tenant, TenantSearchStatus } from "./tenant";
import type { NetworkTenantAddresses } from "./notification";
import type { ProviderStatus, StripeSecretKeyType } from "./tenantProvider";
import type { NetworkAdminPermission, RoleGrant, RolePermission } from "./permission";
import type { AssistantToolType } from "./support";
import type {
  IdentityRolesEditableStatus,
  IdentityRolesInvite,
  IdentityRolesSearchStatus,
  IdentityRolesStatus,
  ListedIdentity,
} from "./tenantRole";
import type { ChallengeChannel, RecoveryAction } from "./session";

export type PhoneChannel = { type: "viber" } | { type: "whats_app" } | { type: "sms" };

export type NetworkStatus = { type: "active" } | { type: "deleting" };

export interface Network {
  id: string;
  key: string;
  roles: RoleGrant[];
  status: NetworkStatus;
  phone_order: PhoneChannel[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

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
  | { type: "sms_number"; provider_id: string; number: string }
  | { type: "sms_name"; provider_id: string; name: string }
  | { type: "whats_app"; phone_number_id: string; callback_url: string; verify_token: string }
  | { type: "viber"; sender: string }
  | { type: "eleven_labs"; region: NetworkElevenLabsRegion; setup: NetworkElevenLabsSetup }
  | { type: "anthropic" };

export type NetworkProviderTypeName = NetworkProviderType["type"];

export interface NetworkProvider {
  id: string;
  network_id: string;
  type: NetworkProviderType;
  status: ProviderStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type PlanLimit = { type: "unlimited" } | { type: "max"; count: number };
export type PlanFeatures = Record<FeatureType | MonthFeatureType | DayFeatureType, PlanLimit>;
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
  key: string;
  phone_order?: PhoneChannel[];
}
export interface UpdateNetworkParams {
  id: string;
  expected_updated_at: EpochMilliseconds;
  key?: string;
}
export interface ReplaceNetworkPhoneOrderParams {
  id: string;
  expected_updated_at: EpochMilliseconds;
  phone_order: PhoneChannel[];
}
export interface ReplaceNetworkRolesParams {
  id: string;
  expected_updated_at: EpochMilliseconds;
  roles: RoleGrant[];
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
  day: CalendarDate;
  phone_messages_day: number;
}
export interface NetworkUsage {
  network_id: string;
  month: CalendarMonth;
  tenants: NetworkUsageTenant[];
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
  status: ProviderStatus;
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

export interface ConnectNetworkSmsNumberParams {
  network_id: string;
  id: string;
  provider_id: string;
  number: string;
}

export interface ConnectNetworkSmsNameParams {
  network_id: string;
  id: string;
  provider_id: string;
  name: string;
}

export interface NetworkAdminRole {
  id: string;
  network_id: string;
  key: string;
  permissions: NetworkAdminPermission[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface NetworkAccess {
  permissions: NetworkAdminPermission[];
}

export interface NetworkAdminIdentityRoles {
  id: string;
  network_id: string;
  role_ids: string[];
  status: IdentityRolesStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface OwnNetworkAdminIdentityRoles extends NetworkAdminIdentityRoles {
  access: NetworkAccess;
}

export interface ListedNetworkAdminIdentityRoles {
  user: ListedIdentity | null;
  membership: NetworkAdminIdentityRoles;
}

export interface NetworkIdentityRoles {
  id: string;
  network_id: string;
  role_ids: string[];
  status: IdentityRolesStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface FindNetworkAdminRolesParams { network_id: string; limit?: number; cursor?: string | null }
export interface GetNetworkAdminRoleParams { network_id: string; id: string }
export interface CreateNetworkAdminRoleParams {
  network_id: string;
  id: string;
  key: string;
  permissions: NetworkAdminPermission[];
}
export interface UpdateNetworkAdminRoleParams {
  network_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key: string;
  permissions: NetworkAdminPermission[];
}
export interface DeleteNetworkAdminRoleParams { network_id: string; id: string; expected_updated_at: EpochMilliseconds }

export interface FindNetworkRolesParams { network_id: string; limit?: number; cursor?: string | null }
export interface GetNetworkRoleParams { network_id: string; id: string }
export interface CreateNetworkRoleParams {
  network_id: string;
  id: string;
  key: string;
  permissions: RolePermission[];
}
export interface UpdateNetworkRoleParams {
  network_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key: string;
  permissions: RolePermission[];
}
export interface DeleteNetworkRoleParams { network_id: string; id: string; expected_updated_at: EpochMilliseconds }

export interface FindNetworkIdentityRolesParams {
  network_id: string;
  query?: string;
  role_id?: string;
  status?: IdentityRolesSearchStatus;
  identity_id?: string;
  limit?: number;
  cursor?: string | null;
}
export interface InviteNetworkIdentityRolesParams {
  network_id: string;
  id: string;
  invite: IdentityRolesInvite;
  role_ids: string[];
}
export interface UpdateNetworkIdentityRolesParams {
  network_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  role_ids: string[];
}
export interface ChangeNetworkIdentityRolesStatusParams {
  network_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  status: IdentityRolesEditableStatus;
}
export interface DeleteNetworkIdentityRolesParams { network_id: string; id: string; expected_updated_at: EpochMilliseconds }
export interface GetOwnNetworkIdentityRolesParams { network_id: string }
export interface AcceptNetworkInviteParams { network_id: string; id: string; expected_updated_at: EpochMilliseconds }
export interface FindNetworkTenantSubscriptionsParams { network_id: string; ids: string[] }

export interface StartIdentityRecoveryParams {
  network_id: string;
  identity_id: string;
  id: string;
  action: RecoveryAction;
  channel: ChallengeChannel;
}

export interface IdentityRecoveryStarted {
  recovery_id: string;
  session_id: string;
  code_expires_at: EpochMilliseconds;
}

export interface IdentityRecoveryCompleted {
  recovery_id: string;
  identity_id: string;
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
  | { type: "session"; identity_id: string; session_id: string }
  | { type: "api_token"; identity_id: string; api_token_id: string }
  | { type: "arky" };

export type NetworkAuditAction =
  | { type: "identity_recovery_started"; identity_id: string; recovery_id: string }
  | { type: "identity_recovery_refused"; identity_id: string; recovery_id: string }
  | { type: "identity_recovery_completed"; identity_id: string; recovery_id: string }
  | { type: "identity_blocked"; identity_id: string; reason: string }
  | { type: "identity_unblocked"; identity_id: string }
  | { type: "identity_delegate_granted"; identity_id: string; delegate_identity_id: string; identity_roles_id: string }
  | { type: "identity_delegate_revoked"; identity_id: string; delegate_identity_id: string; identity_roles_id: string };

export interface NetworkAuditEntry {
  id: string;
  network_id: string;
  actor: NetworkAuditActor;
  action: NetworkAuditAction;
  ip: string | null;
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
