import type { EpochMilliseconds } from "./time";
import type { ProviderEffectError } from "./common";
import type { MonriEnvironment, StripeWebhook } from "./payment";
import type { PhoneNumberSetup } from "./phoneNumber";

export type ProviderStatus = "active" | "disabled";

export interface TenantProviderEmailAddress {
  id: string;
  email: string;
}

export type StandardAddresses = { type: "off" } | { type: "domain"; domain: string };

export interface SetResendStandardAddressesParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  standard_addresses: StandardAddresses;
}

export type StripeSecretKeyType = "standard" | "restricted";

export interface TenantStripeLogin {
  account_id: string;
  livemode: boolean;
  publishable_key: string;
  secret_key: StripeSecretKeyType;
  charges_enabled: boolean;
  account_checked_at: EpochMilliseconds;
  webhook: StripeWebhook;
}

export type ElevenLabsRegion = "global" | "us" | "eu" | "in" | "sg";

export type ElevenLabsSetup =
  | { type: "waiting" }
  | { type: "ready"; agent_id: string; at: EpochMilliseconds }
  | { type: "failed"; error: ProviderEffectError; at: EpochMilliseconds };

export type ArkyElevenLabsSetup =
  | { type: "waiting" }
  | { type: "ready"; agent_id: string; at: EpochMilliseconds }
  | { type: "failed"; error: ProviderEffectError; at: EpochMilliseconds };

export type CroatiaCertificate =
  | { type: "readable"; oib: string; expires_at: EpochMilliseconds }
  | { type: "unreadable" };

export type PushCredentials =
  | { type: "expo"; access_token: string }
  | { type: "fcm"; project_id: string; service_account: string }
  | { type: "web_push"; public_key: string; private_key: string; subject: string };

export type PushConnection =
  | { type: "expo" }
  | { type: "fcm"; project_id: string }
  | { type: "web_push"; public_key: string; subject: string };

export type TenantProviderType =
  | { type: "resend"; webhook_id: string; addresses: TenantProviderEmailAddress[]; standard_addresses: StandardAddresses }
  | { type: "parent_resend"; provider_id: string; addresses: TenantProviderEmailAddress[] }
  | ({ type: "stripe" } & TenantStripeLogin)
  | { type: "monri"; environment: MonriEnvironment }
  | { type: "arky_resend"; addresses: TenantProviderEmailAddress[] }
  | ({ type: "arky_stripe" } & TenantStripeLogin)
  | { type: "arky_monri"; environment: MonriEnvironment }
  | { type: "twilio"; account_sid: string }
  | { type: "arky_twilio"; account_sid: string }
  | { type: "phone_number"; provider_id: string; number: string; setup: PhoneNumberSetup }
  | { type: "sms_number"; provider_id: string; number: string }
  | { type: "sms_name"; provider_id: string; name: string }
  | { type: "eleven_labs"; region: ElevenLabsRegion; setup: ElevenLabsSetup }
  | { type: "arky_eleven_labs"; setup: ArkyElevenLabsSetup }
  | { type: "croatia_cis"; certificate: CroatiaCertificate }
  | { type: "arky_croatia_cis"; certificate: CroatiaCertificate }
  | { type: "ofs_cloud" }
  | { type: "arky_ofs_cloud" }
  | { type: "anthropic" }
  | { type: "arky_anthropic" }
  | { type: "deepseek" }
  | { type: "arky_deepseek" }
  | { type: "open_ai" }
  | { type: "arky_open_ai" }
  | { type: "whats_app"; phone_number_id: string; callback_url: string; verify_token: string }
  | { type: "arky_whats_app" }
  | { type: "viber"; sender: string }
  | { type: "arky_viber" }
  | { type: "instagram"; account_id: string; callback_url: string; verify_token: string }
  | { type: "arky_instagram" }
  | { type: "push"; app_key: string; connection: PushConnection }
  | { type: "arky_push"; app_key: string }
  | { type: "turnstile"; site_key: string }
  | { type: "arky_turnstile"; site_key: string };

export interface TenantProvider {
  id: string;
  tenant_id: string;
  type: TenantProviderType;
  status: ProviderStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type TenantProviderTypeName = TenantProviderType["type"];

export interface TenantProviderLogin {
  id: string;
  type: TenantProviderTypeName;
  status: ProviderStatus;
}

export type TenantParentLoginType =
  | "resend"
  | "twilio"
  | "whats_app"
  | "viber"
  | "instagram"
  | "eleven_labs"
  | "anthropic"
  | "deepseek"
  | "open_ai"
  | "turnstile"
  | "push";

export interface TenantParentLogin {
  id: string;
  type: TenantParentLoginType;
  status: ProviderStatus;
}

export interface FindTenantProviderLoginsParams {
  tenant_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface FindTenantParentLoginsParams {
  tenant_id: string;
}

export type ResendSetupProblem =
  | { type: "webhook_missing" }
  | { type: "webhook_duplicated"; webhook_ids: string[] }
  | { type: "webhook_secret_mismatch" }
  | { type: "webhook_disabled" }
  | { type: "webhook_events_missing"; events: string[] };

export interface ResendSetup {
  webhook_address: string;
  events: string[];
  webhook_id: string | null;
  problems: ResendSetupProblem[];
}

export type ResendDomainStatus =
  | "not_started"
  | "pending"
  | "verified"
  | "partially_verified"
  | "partially_failed"
  | "failed"
  | "temporary_failure"
  | "unknown";

export interface ResendDnsRecord {
  record: string;
  status: string;
  type: string;
  name: string;
  value: string;
  priority: number | null;
}

export interface ResendDomain {
  id: string;
  name: string;
  status: ResendDomainStatus;
  records: ResendDnsRecord[];
  sending_enabled: boolean;
  receiving_enabled: boolean;
}

export interface FindTenantProvidersParams {
  tenant_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface GetTenantProviderParams {
  tenant_id: string;
  id: string;
}

export interface SetTenantProviderStatusParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  status: ProviderStatus;
}

export interface DeleteTenantProviderParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface ConnectResendTenantProviderParams {
  tenant_id: string;
  id: string;
  api_key: string;
  webhook_secret: string;
}

export interface ConnectArkyResendTenantProviderParams {
  tenant_id: string;
  id: string;
  domains: string[];
}

export interface ReplaceResendKeyParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  api_key: string;
  webhook_secret: string;
}

export interface ConnectTwilioTenantProviderParams {
  tenant_id: string;
  id: string;
  account_sid: string;
  auth_token: string;
}

export interface ConnectArkyTwilioTenantProviderParams {
  tenant_id: string;
  id: string;
}

export interface ConnectSmsNumberTenantProviderParams {
  tenant_id: string;
  id: string;
  provider_id: string;
  number: string;
}

export interface ConnectSmsNameTenantProviderParams {
  tenant_id: string;
  id: string;
  provider_id: string;
  name: string;
}

export interface ConnectElevenLabsTenantProviderParams {
  tenant_id: string;
  id: string;
  api_key: string;
  region: ElevenLabsRegion;
}

export interface ConnectArkyElevenLabsTenantProviderParams {
  tenant_id: string;
  id: string;
}

export interface SetUpTenantElevenLabsAgainParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface ReplaceTwilioAuthTokenParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  auth_token: string;
}

export interface ConnectStripeTenantProviderParams {
  tenant_id: string;
  id: string;
  restricted_key: string;
  publishable_key: string;
}

export interface ConnectMonriTenantProviderParams {
  tenant_id: string;
  id: string;
  environment: MonriEnvironment;
  merchant_key: string;
  authenticity_token: string;
}

export interface ConnectArkyStripeTenantProviderParams {
  tenant_id: string;
  id: string;
}

export interface ConnectArkyMonriTenantProviderParams {
  tenant_id: string;
  id: string;
}

export interface ReplaceStripeKeysParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  restricted_key: string;
  publishable_key: string;
}

export interface SaveStripeWebhookSecretParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  signing_secret: string;
  previous_secret_expires_at: EpochMilliseconds | null;
}

export interface RefreshStripeTenantProviderParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface CheckStripeSetupParams {
  tenant_id: string;
  id: string;
}

export interface ReplaceMonriMerchantKeyParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  merchant_key: string;
}

export interface ConnectCroatiaCisTenantProviderParams {
  tenant_id: string;
  id: string;
  certificate_p12: string;
  password: string;
}

export interface ReplaceCroatiaCisCertificateParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  certificate_p12: string;
  password: string;
}

export interface ConnectArkyCroatiaCisTenantProviderParams {
  tenant_id: string;
  id: string;
}

export interface ConnectOfsCloudTenantProviderParams {
  tenant_id: string;
  id: string;
  api_key: string;
}

export interface ConnectArkyOfsCloudTenantProviderParams {
  tenant_id: string;
  id: string;
}

export interface ConnectAnthropicTenantProviderParams {
  tenant_id: string;
  id: string;
  api_key: string;
}

export interface ConnectArkyAnthropicTenantProviderParams {
  tenant_id: string;
  id: string;
}

export interface ConnectDeepSeekTenantProviderParams {
  tenant_id: string;
  id: string;
  api_key: string;
}

export interface ConnectArkyDeepSeekTenantProviderParams {
  tenant_id: string;
  id: string;
}

export interface ConnectWhatsAppTenantProviderParams {
  tenant_id: string;
  id: string;
  phone_number_id: string;
  access_token: string;
  webhook_secret: string;
}

export interface ConnectArkyWhatsAppTenantProviderParams {
  tenant_id: string;
  id: string;
}

export interface ConnectViberTenantProviderParams {
  tenant_id: string;
  id: string;
  sender: string;
  api_key: string;
  webhook_secret: string;
}

export interface ConnectArkyViberTenantProviderParams {
  tenant_id: string;
  id: string;
}

export interface ConnectInstagramTenantProviderParams {
  tenant_id: string;
  id: string;
  account_id: string;
  access_token: string;
  webhook_secret: string;
}

export interface ConnectArkyInstagramTenantProviderParams {
  tenant_id: string;
  id: string;
}

export interface ReplaceInstagramKeysParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  access_token: string;
  webhook_secret: string;
}

export interface ConnectPushTenantProviderParams {
  tenant_id: string;
  id: string;
  app_key: string;
  credentials: PushCredentials;
}

export interface ConnectArkyPushTenantProviderParams {
  tenant_id: string;
  id: string;
  app_key: string;
}

export interface ReplacePushKeysParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  credentials: PushCredentials;
}

export interface ConnectTurnstileTenantProviderParams {
  tenant_id: string;
  id: string;
  site_key: string;
  secret_key: string;
}

export interface ConnectArkyTurnstileTenantProviderParams {
  tenant_id: string;
  id: string;
}

export interface ReplaceWhatsAppKeysParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  access_token: string;
  webhook_secret: string;
}

export interface ReplaceViberKeysParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  api_key: string;
  webhook_secret: string;
}

export interface ReplaceTurnstileKeyParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  secret_key: string;
}

export interface ReplaceAnthropicKeyParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  api_key: string;
}

export interface ReplaceDeepSeekKeyParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  api_key: string;
}

export interface ConnectOpenAiTenantProviderParams {
  tenant_id: string;
  id: string;
  api_key: string;
}

export interface ConnectArkyOpenAiTenantProviderParams {
  tenant_id: string;
  id: string;
}

export interface ReplaceOpenAiKeyParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  api_key: string;
}

export interface FindResendDomainsParams {
  tenant_id: string;
  id: string;
}

export interface CheckResendSetupParams {
  tenant_id: string;
  id: string;
}
