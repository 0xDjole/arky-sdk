import type { EpochMilliseconds } from "./time";
import type { DataResidency, ProviderEffectError, SecretInput } from "./common";
import type { PreviousWebhookSecret, StripeWebhook } from "./payment";
import type { PhoneNumberSetup } from "./phoneNumber";

export type ProviderStatus =
  | { type: "active" }
  | { type: "disabled" }
  | { type: "refused"; at: EpochMilliseconds };

export type EditableProviderStatus = { type: "active" } | { type: "disabled" };

export type ProviderEnvironment = "test" | "live";

export type StandardAddresses = { type: "off" } | { type: "domain"; domain: string };

export interface SetResendStandardAddressesParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  standard_addresses: StandardAddresses;
}

export type StripeSecretKeyType = "standard" | "restricted";

export interface SpaceStripeLogin {
  account_id: string;
  environment: ProviderEnvironment;
  publishable_key: string;
  secret_key: StripeSecretKeyType;
  charges_enabled: boolean;
  account_checked_at: EpochMilliseconds;
  webhook: StripeWebhook;
}

export type ElevenLabsRegion = "global" | "us" | "eu" | "in" | "sg";

export type OpenAiRegion = "global" | "eu";

export type TwilioRegion = "us1" | "ie1";

export type InfobipRegion = "standard" | "eu_residency";

export type ElevenLabsSetup =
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

export type HttpStandardUse = { type: "allowed" } | { type: "disallowed" };

export type InfobipCalls =
  | { type: "none" }
  | { type: "configured"; calls_configuration_id: string; sip_trunk_id: string };

export type ProviderType =
  | { type: "resend"; standard_addresses: StandardAddresses }
  | { type: "resend_address"; provider_id: string; email: string; delegated: boolean }
  | ({ type: "stripe" } & SpaceStripeLogin)
  | { type: "monri"; environment: ProviderEnvironment }
  | { type: "simulated_resend" }
  | ({ type: "simulated_stripe" } & SpaceStripeLogin)
  | { type: "simulated_monri"; environment: ProviderEnvironment }
  | { type: "twilio"; account_sid: string; region: TwilioRegion; previous_webhook_secret: PreviousWebhookSecret }
  | { type: "simulated_twilio"; account_sid: string; region: TwilioRegion; previous_webhook_secret: PreviousWebhookSecret }
  | {
      type: "infobip";
      base_url: string;
      region: InfobipRegion;
      calls: InfobipCalls;
      previous_webhook_secret: PreviousWebhookSecret;
      sms_report_url: string;
      sms_received_url: string;
      viber_report_url: string;
      calls_webhook_url: string | null;
    }
  | {
      type: "simulated_infobip";
      base_url: string;
      region: InfobipRegion;
      calls: InfobipCalls;
      previous_webhook_secret: PreviousWebhookSecret;
      sms_report_url: string;
      sms_received_url: string;
      viber_report_url: string;
      calls_webhook_url: string | null;
    }
  | { type: "phone_number"; provider_id: string; number: string; setup: PhoneNumberSetup }
  | { type: "sms_number"; provider_id: string; number: string }
  | { type: "sms_name"; provider_id: string; name: string }
  | { type: "viber_sender"; provider_id: string; sender: string }
  | { type: "eleven_labs"; region: ElevenLabsRegion; setup: ElevenLabsSetup }
  | { type: "simulated_eleven_labs"; region: ElevenLabsRegion; setup: ElevenLabsSetup }
  | { type: "croatia_cis"; certificate: CroatiaCertificate }
  | { type: "simulated_croatia_cis"; certificate: CroatiaCertificate }
  | { type: "ofs_cloud" }
  | { type: "simulated_ofs_cloud" }
  | { type: "anthropic" }
  | { type: "simulated_anthropic" }
  | { type: "deepseek" }
  | { type: "simulated_deepseek" }
  | { type: "open_ai"; region: OpenAiRegion }
  | { type: "simulated_open_ai"; region: OpenAiRegion }
  | { type: "cerebras" }
  | { type: "simulated_cerebras" }
  | { type: "whats_app"; phone_number_id: string; callback_url: string; verify_token: string }
  | { type: "simulated_whats_app" }
  | { type: "instagram"; account_id: string; callback_url: string; verify_token: string; expires_at: EpochMilliseconds }
  | { type: "simulated_instagram" }
  | { type: "expo_push"; app_key: string }
  | { type: "fcm_push"; app_key: string; project_id: string }
  | { type: "web_push"; app_key: string; public_key: string; subject: string }
  | { type: "simulated_push"; app_key: string }
  | { type: "turnstile"; site_key: string }
  | { type: "simulated_turnstile"; site_key: string }
  | { type: "http_connection"; origin: string; header_names: string[]; residency: DataResidency; standard_use: HttpStandardUse };

export interface Provider {
  id: string;
  space_id: string;
  type: ProviderType;
  status: ProviderStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type ProviderTypeName = ProviderType["type"];

export interface ProviderLogin {
  id: string;
  type: ProviderTypeName;
  status: ProviderStatus;
}

export type SpaceParentLoginType = ProviderTypeName;

export interface SpaceParentLogin {
  id: string;
  type: SpaceParentLoginType;
  status: ProviderStatus;
}

export interface FindProviderLoginsParams {
  space_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface FindSpaceParentLoginsParams {
  space_id: string;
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

export interface FindProvidersParams {
  space_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface GetProviderParams {
  space_id: string;
  id: string;
}

export interface SetProviderStatusParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  status: EditableProviderStatus;
}

export interface DeleteProviderParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface ConnectResendProviderParams {
  space_id: string;
  id: string;
  api_key: string;
  webhook_secret: string;
}

export interface ConnectSimulatedResendProviderParams {
  space_id: string;
  id: string;
  domains: string[];
}

export interface ReplaceResendKeyParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  api_key: string;
  webhook_secret: string;
}

export interface ConnectTwilioProviderParams {
  space_id: string;
  id: string;
  account_sid: string;
  auth_token: string;
  region: TwilioRegion;
}

export interface ConnectSimulatedTwilioProviderParams {
  space_id: string;
  id: string;
}

export interface ConnectInfobipProviderParams {
  space_id: string;
  id: string;
  base_url: string;
  api_key: string;
  webhook_secret: string;
  calls: InfobipCalls;
  region: InfobipRegion;
}

export interface ConnectSimulatedInfobipProviderParams {
  space_id: string;
  id: string;
}

export interface ReplaceInfobipKeysParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  api_key: string;
  webhook_secret?: string | null;
  previous_secret_expires_at?: EpochMilliseconds | null;
}

export interface UpdateInfobipConfigParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  base_url?: string | null;
  calls?: InfobipCalls | null;
}

export interface ConnectSmsNumberProviderParams {
  space_id: string;
  id: string;
  provider_id: string;
  number: string;
}

export interface ConnectSmsNameProviderParams {
  space_id: string;
  id: string;
  provider_id: string;
  name: string;
}

export interface ConnectViberSenderProviderParams {
  space_id: string;
  id: string;
  provider_id: string;
  sender: string;
}

export interface ConnectElevenLabsProviderParams {
  space_id: string;
  id: string;
  api_key: string;
  region: ElevenLabsRegion;
}

export interface ConnectSimulatedElevenLabsProviderParams {
  space_id: string;
  id: string;
  region: ElevenLabsRegion;
}

export interface SetUpSpaceElevenLabsAgainParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface ReplaceTwilioAuthTokenParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  auth_token: string;
  previous_secret_expires_at?: EpochMilliseconds | null;
}

export interface ConnectStripeProviderParams {
  space_id: string;
  id: string;
  restricted_key: string;
  publishable_key: string;
}

export interface ConnectMonriProviderParams {
  space_id: string;
  id: string;
  environment: ProviderEnvironment;
  merchant_key: string;
  authenticity_token: string;
}

export interface ConnectSimulatedStripeProviderParams {
  space_id: string;
  id: string;
}

export interface ConnectSimulatedMonriProviderParams {
  space_id: string;
  id: string;
}

export interface ReplaceStripeKeysParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  restricted_key: string;
  publishable_key: string;
}

export interface SaveStripeWebhookSecretParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  signing_secret: string;
  previous_secret_expires_at?: EpochMilliseconds | null;
}

export interface RefreshStripeProviderParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface CheckStripeSetupParams {
  space_id: string;
  id: string;
}

export interface ReplaceMonriMerchantKeyParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  merchant_key: string;
  previous_secret_expires_at: EpochMilliseconds | null;
}

export interface ConnectCroatiaCisProviderParams {
  space_id: string;
  id: string;
  certificate_p12: string;
  password: string;
}

export interface ReplaceCroatiaCisCertificateParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  certificate_p12: string;
  password: string;
}

export interface ConnectSimulatedCroatiaCisProviderParams {
  space_id: string;
  id: string;
}

export interface ConnectOfsCloudProviderParams {
  space_id: string;
  id: string;
  api_key: string;
}

export interface ConnectSimulatedOfsCloudProviderParams {
  space_id: string;
  id: string;
}

export interface ConnectAnthropicProviderParams {
  space_id: string;
  id: string;
  api_key: string;
}

export interface ConnectSimulatedAnthropicProviderParams {
  space_id: string;
  id: string;
}

export interface ConnectDeepSeekProviderParams {
  space_id: string;
  id: string;
  api_key: string;
}

export interface ConnectSimulatedDeepSeekProviderParams {
  space_id: string;
  id: string;
}

export interface ConnectWhatsAppProviderParams {
  space_id: string;
  id: string;
  phone_number_id: string;
  access_token: string;
  webhook_secret: string;
}

export interface ConnectSimulatedWhatsAppProviderParams {
  space_id: string;
  id: string;
}

export interface ConnectInstagramProviderParams {
  space_id: string;
  id: string;
  account_id: string;
  access_token: string;
  webhook_secret: string;
  expires_at: EpochMilliseconds;
}

export interface ConnectSimulatedInstagramProviderParams {
  space_id: string;
  id: string;
}

export interface ReplaceInstagramKeysParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  access_token: string;
  webhook_secret: string;
  expires_at: EpochMilliseconds;
}

export interface ConnectPushProviderParams {
  space_id: string;
  id: string;
  app_key: string;
  credentials: PushCredentials;
}

export interface ConnectSimulatedPushProviderParams {
  space_id: string;
  id: string;
  app_key: string;
}

export interface ReplacePushKeysParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  credentials: PushCredentials;
}

export interface ConnectTurnstileProviderParams {
  space_id: string;
  id: string;
  site_key: string;
  secret_key: string;
}

export interface ConnectSimulatedTurnstileProviderParams {
  space_id: string;
  id: string;
}

export interface ReplaceWhatsAppKeysParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  access_token: string;
  webhook_secret: string;
}

export interface ReplaceTurnstileKeyParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  secret_key: string;
}

export interface ReplaceAnthropicKeyParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  api_key: string;
}

export interface ReplaceDeepSeekKeyParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  api_key: string;
}

export interface ConnectOpenAiProviderParams {
  space_id: string;
  id: string;
  api_key: string;
  region: OpenAiRegion;
}

export interface ConnectSimulatedOpenAiProviderParams {
  space_id: string;
  id: string;
}

export interface ReplaceOpenAiKeyParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  api_key: string;
}

export interface ConnectCerebrasProviderParams {
  space_id: string;
  id: string;
  api_key: string;
}

export interface ConnectSimulatedCerebrasProviderParams {
  space_id: string;
  id: string;
}

export interface ReplaceCerebrasKeyParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  api_key: string;
}

export interface ReplaceElevenLabsKeyParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  api_key: string;
}

export interface FindResendDomainsParams {
  space_id: string;
  id: string;
}

export interface ConnectHttpConnectionProviderParams {
  space_id: string;
  id: string;
  origin: string;
  headers: Record<string, string>;
  residency: DataResidency;
  standard_use: HttpStandardUse;
}

export interface UpdateHttpConnectionProviderParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  origin: string;
  headers: Record<string, SecretInput>;
  residency?: DataResidency;
  standard_use: HttpStandardUse;
}

