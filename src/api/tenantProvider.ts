import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type { StripeSetup } from "../types/payment";
import type {
  CheckResendSetupParams,
  ConnectAnthropicTenantProviderParams,
  ConnectCerebrasTenantProviderParams,
  ConnectDeepSeekTenantProviderParams,
  ConnectArkyAnthropicTenantProviderParams,
  ConnectArkyCerebrasTenantProviderParams,
  ConnectArkyDeepSeekTenantProviderParams,
  ConnectArkyInstagramTenantProviderParams,
  ConnectArkyOpenAiTenantProviderParams,
  ConnectArkyPushTenantProviderParams,
  ConnectArkyTurnstileTenantProviderParams,
  ConnectArkyViberTenantProviderParams,
  ConnectArkyWhatsAppTenantProviderParams,
  ConnectInstagramTenantProviderParams,
  ConnectOpenAiTenantProviderParams,
  ConnectPushTenantProviderParams,
  ConnectTurnstileTenantProviderParams,
  ConnectViberTenantProviderParams,
  ConnectWhatsAppTenantProviderParams,
  ReplaceAnthropicKeyParams,
  ReplaceCerebrasKeyParams,
  ReplaceDeepSeekKeyParams,
  ReplaceInstagramKeysParams,
  ReplaceOpenAiKeyParams,
  ReplacePushKeysParams,
  ReplaceTurnstileKeyParams,
  ReplaceViberKeysParams,
  ReplaceWhatsAppKeysParams,
  CheckStripeSetupParams,
  ConnectArkyCroatiaCisTenantProviderParams,
  ConnectArkyElevenLabsTenantProviderParams,
  ConnectArkyMonriTenantProviderParams,
  ConnectArkyOfsCloudTenantProviderParams,
  ConnectArkyResendTenantProviderParams,
  ConnectArkyStripeTenantProviderParams,
  ConnectArkyTwilioTenantProviderParams,
  ConnectCroatiaCisTenantProviderParams,
  ConnectElevenLabsTenantProviderParams,
  ConnectMonriTenantProviderParams,
  ConnectSmsNameTenantProviderParams,
  ConnectSmsNumberTenantProviderParams,
  ConnectOfsCloudTenantProviderParams,
  ConnectResendTenantProviderParams,
  ConnectStripeTenantProviderParams,
  ConnectTwilioTenantProviderParams,
  DeleteTenantProviderParams,
  FindResendDomainsParams,
  FindTenantParentLoginsParams,
  FindTenantProviderLoginsParams,
  FindTenantProvidersParams,
  GetTenantProviderParams,
  RefreshStripeTenantProviderParams,
  ReplaceCroatiaCisCertificateParams,
  ReplaceElevenLabsKeyParams,
  ReplaceMonriMerchantKeyParams,
  ReplaceResendKeyParams,
  ReplaceStripeKeysParams,
  ReplaceTwilioAuthTokenParams,
  ResendDomain,
  ResendSetup,
  SaveStripeWebhookSecretParams,
  SetTenantProviderStatusParams,
  SetUpTenantElevenLabsAgainParams,
  TenantParentLogin,
  SetResendStandardAddressesParams,
  TenantProvider,
  TenantProviderLogin,
} from "../types/tenantProvider";
import { requireId } from "../utils/ids";
import { segment, tenantPath, tenantRecordPath } from "./paths";

const collection = "tenant-providers";

export const createTenantProviderApi = (apiConfig: ApiConfig) => {
  const resendPath = (tenantId: string, id: string, verb: string) =>
    tenantPath(tenantId, `${collection}/resend/${segment(id)}/${verb}`);

  const stripePath = (tenantId: string, id: string, verb: string) =>
    tenantPath(tenantId, `${collection}/stripe/${segment(id)}/${verb}`);

  return {
    find(params: FindTenantProvidersParams, options?: RequestOptions): Promise<PaginatedResponse<TenantProvider>> {
      const { space_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<TenantProvider>>(tenantPath(space_id, collection), {
        ...options,
        params: query,
      });
    },

    findLogins(params: FindTenantProviderLoginsParams, options?: RequestOptions): Promise<PaginatedResponse<TenantProviderLogin>> {
      const { space_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<TenantProviderLogin>>(tenantPath(space_id, `${collection}/logins`), {
        ...options,
        params: query,
      });
    },

    findParentLogins(params: FindTenantParentLoginsParams, options?: RequestOptions): Promise<PaginatedResponse<TenantParentLogin>> {
      return apiConfig.httpClient.get<PaginatedResponse<TenantParentLogin>>(tenantPath(params.space_id, "parent-logins"), options);
    },

    get(params: GetTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      return apiConfig.httpClient.get<TenantProvider>(tenantRecordPath(params.space_id, collection, params.id), options);
    },

    setStatus(params: SetTenantProviderStatusParams, options?: RequestOptions): Promise<TenantProvider> {
      return apiConfig.httpClient.put<TenantProvider>(
        `${tenantRecordPath(params.space_id, collection, params.id)}/status`,
        { expected_updated_at: params.expected_updated_at, status: params.status },
        options,
      );
    },

    delete(params: DeleteTenantProviderParams, options?: RequestOptions): Promise<DeletedResponse> {
      return apiConfig.httpClient.delete<DeletedResponse>(tenantRecordPath(params.space_id, collection, params.id), {
        ...options,
        params: { expected_updated_at: params.expected_updated_at },
      });
    },

    connectResend(params: ConnectResendTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/resend`),
        { id: params.id, api_key: params.api_key, webhook_secret: params.webhook_secret },
        options,
      );
    },

    connectArkyResend(params: ConnectArkyResendTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, "tenant-providers/arky-resend"),
        { id: params.id, domains: params.domains },
        options,
      );
    },

    setResendStandardAddresses(params: SetResendStandardAddressesParams, options?: RequestOptions): Promise<TenantProvider> {
      return apiConfig.httpClient.put<TenantProvider>(
        resendPath(params.space_id, params.id, "standard-addresses"),
        { expected_updated_at: params.expected_updated_at, standard_addresses: params.standard_addresses },
        options,
      );
    },

    replaceResendKey(params: ReplaceResendKeyParams, options?: RequestOptions): Promise<TenantProvider> {
      return apiConfig.httpClient.post<TenantProvider>(
        resendPath(params.space_id, params.id, "replace-key"),
        { expected_updated_at: params.expected_updated_at, api_key: params.api_key, webhook_secret: params.webhook_secret },
        options,
      );
    },

    findResendDomains(params: FindResendDomainsParams, options?: RequestOptions): Promise<ResendDomain[]> {
      return apiConfig.httpClient.get<ResendDomain[]>(resendPath(params.space_id, params.id, "domains"), options);
    },

    checkResendSetup(params: CheckResendSetupParams, options?: RequestOptions): Promise<ResendSetup> {
      return apiConfig.httpClient.get<ResendSetup>(resendPath(params.space_id, params.id, "setup"), options);
    },

    connectTwilio(params: ConnectTwilioTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/twilio`),
        { id: params.id, account_sid: params.account_sid, auth_token: params.auth_token },
        options,
      );
    },

    connectArkyTwilio(params: ConnectArkyTwilioTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/arky-twilio`),
        { id: params.id },
        options,
      );
    },

    connectSmsNumber(params: ConnectSmsNumberTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/sms-number`),
        { id: params.id, provider_id: requireId(params.provider_id, "Twilio login"), number: params.number },
        options,
      );
    },

    connectSmsName(params: ConnectSmsNameTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/sms-name`),
        { id: params.id, provider_id: requireId(params.provider_id, "Twilio login"), name: params.name },
        options,
      );
    },

    connectElevenLabs(params: ConnectElevenLabsTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/elevenlabs`),
        { id: params.id, api_key: params.api_key, region: params.region },
        options,
      );
    },

    connectArkyElevenLabs(params: ConnectArkyElevenLabsTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/arky-elevenlabs`),
        { id: params.id },
        options,
      );
    },

    setUpElevenLabsAgain(params: SetUpTenantElevenLabsAgainParams, options?: RequestOptions): Promise<TenantProvider> {
      return apiConfig.httpClient.post<TenantProvider>(
        `${tenantRecordPath(params.space_id, collection, params.id)}/elevenlabs-setup`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    replaceElevenLabsKey(params: ReplaceElevenLabsKeyParams, options?: RequestOptions): Promise<TenantProvider> {
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/elevenlabs/${segment(requireId(params.id, "tenant provider"))}/replace-api-key`),
        { expected_updated_at: params.expected_updated_at, api_key: params.api_key },
        options,
      );
    },

    replaceTwilioAuthToken(params: ReplaceTwilioAuthTokenParams, options?: RequestOptions): Promise<TenantProvider> {
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/twilio/${segment(params.id)}/replace-auth-token`),
        { expected_updated_at: params.expected_updated_at, auth_token: params.auth_token },
        options,
      );
    },


    connectStripe(params: ConnectStripeTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/stripe`),
        { id: params.id, restricted_key: params.restricted_key, publishable_key: params.publishable_key },
        options,
      );
    },

    connectMonri(params: ConnectMonriTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/monri`),
        {
          id: params.id,
          environment: params.environment,
          merchant_key: params.merchant_key,
          authenticity_token: params.authenticity_token,
        },
        options,
      );
    },

    connectArkyStripe(params: ConnectArkyStripeTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, "tenant-providers/arky-stripe"),
        { id: params.id },
        options,
      );
    },

    connectArkyMonri(params: ConnectArkyMonriTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, "tenant-providers/arky-monri"),
        { id: params.id },
        options,
      );
    },

    replaceStripeKeys(params: ReplaceStripeKeysParams, options?: RequestOptions): Promise<TenantProvider> {
      return apiConfig.httpClient.post<TenantProvider>(
        stripePath(params.space_id, params.id, "replace-keys"),
        {
          expected_updated_at: params.expected_updated_at,
          restricted_key: params.restricted_key,
          publishable_key: params.publishable_key,
        },
        options,
      );
    },

    saveStripeWebhookSecret(params: SaveStripeWebhookSecretParams, options?: RequestOptions): Promise<TenantProvider> {
      return apiConfig.httpClient.post<TenantProvider>(
        stripePath(params.space_id, params.id, "webhook-secret"),
        {
          expected_updated_at: params.expected_updated_at,
          signing_secret: params.signing_secret,
          previous_secret_expires_at: params.previous_secret_expires_at,
        },
        options,
      );
    },

    refreshStripe(params: RefreshStripeTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      return apiConfig.httpClient.post<TenantProvider>(
        stripePath(params.space_id, params.id, "refresh"),
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    checkStripeSetup(params: CheckStripeSetupParams, options?: RequestOptions): Promise<StripeSetup> {
      return apiConfig.httpClient.get<StripeSetup>(stripePath(params.space_id, params.id, "setup"), options);
    },

    replaceMonriMerchantKey(params: ReplaceMonriMerchantKeyParams, options?: RequestOptions): Promise<TenantProvider> {
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/monri/${segment(params.id)}/replace-merchant-key`),
        { expected_updated_at: params.expected_updated_at, merchant_key: params.merchant_key },
        options,
      );
    },

    connectCroatiaCis(params: ConnectCroatiaCisTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/croatia-cis`),
        { id: params.id, certificate_p12: params.certificate_p12, password: params.password },
        options,
      );
    },

    replaceCroatiaCisCertificate(params: ReplaceCroatiaCisCertificateParams, options?: RequestOptions): Promise<TenantProvider> {
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/croatia-cis/${segment(params.id)}/replace-certificate`),
        {
          expected_updated_at: params.expected_updated_at,
          certificate_p12: params.certificate_p12,
          password: params.password,
        },
        options,
      );
    },

    connectArkyCroatiaCis(params: ConnectArkyCroatiaCisTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/arky-croatia-cis`),
        { id: params.id },
        options,
      );
    },

    connectOfsCloud(params: ConnectOfsCloudTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/ofs-cloud`),
        { id: params.id, api_key: params.api_key },
        options,
      );
    },

    connectArkyOfsCloud(params: ConnectArkyOfsCloudTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/arky-ofs-cloud`),
        { id: params.id },
        options,
      );
    },

    connectAnthropic(params: ConnectAnthropicTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/anthropic`),
        { id: params.id, api_key: params.api_key },
        options,
      );
    },

    replaceAnthropicKey(params: ReplaceAnthropicKeyParams, options?: RequestOptions): Promise<TenantProvider> {
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/anthropic/${segment(params.id)}/replace-api-key`),
        { expected_updated_at: params.expected_updated_at, api_key: params.api_key },
        options,
      );
    },

    connectArkyAnthropic(params: ConnectArkyAnthropicTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/arky-anthropic`),
        { id: params.id },
        options,
      );
    },

    connectDeepSeek(params: ConnectDeepSeekTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/deepseek`),
        { id: params.id, api_key: params.api_key },
        options,
      );
    },

    replaceDeepSeekKey(params: ReplaceDeepSeekKeyParams, options?: RequestOptions): Promise<TenantProvider> {
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/deepseek/${segment(params.id)}/replace-api-key`),
        { expected_updated_at: params.expected_updated_at, api_key: params.api_key },
        options,
      );
    },

    connectArkyDeepSeek(params: ConnectArkyDeepSeekTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/arky-deepseek`),
        { id: params.id },
        options,
      );
    },

    connectWhatsApp(params: ConnectWhatsAppTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/whatsapp`),
        {
          id: params.id,
          phone_number_id: params.phone_number_id,
          access_token: params.access_token,
          webhook_secret: params.webhook_secret,
        },
        options,
      );
    },

    connectArkyWhatsApp(params: ConnectArkyWhatsAppTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/arky-whatsapp`),
        { id: params.id },
        options,
      );
    },

    connectViber(params: ConnectViberTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/viber`),
        {
          id: params.id,
          sender: params.sender,
          api_key: params.api_key,
          webhook_secret: params.webhook_secret,
        },
        options,
      );
    },

    connectArkyViber(params: ConnectArkyViberTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/arky-viber`),
        { id: params.id },
        options,
      );
    },

    connectPush(params: ConnectPushTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/push`),
        { id: params.id, app_key: params.app_key, credentials: params.credentials },
        options,
      );
    },

    connectArkyPush(params: ConnectArkyPushTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/arky-push`),
        { id: params.id, app_key: params.app_key },
        options,
      );
    },

    replacePushKeys(params: ReplacePushKeysParams, options?: RequestOptions): Promise<TenantProvider> {
      return apiConfig.httpClient.put<TenantProvider>(
        tenantPath(params.space_id, `${collection}/${segment(requireId(params.id, "tenant provider"))}/push-keys`),
        { expected_updated_at: params.expected_updated_at, credentials: params.credentials },
        options,
      );
    },

    connectTurnstile(params: ConnectTurnstileTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/turnstile`),
        { id: params.id, site_key: params.site_key, secret_key: params.secret_key },
        options,
      );
    },

    connectArkyTurnstile(params: ConnectArkyTurnstileTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/arky-turnstile`),
        { id: params.id },
        options,
      );
    },

    replaceWhatsAppKeys(params: ReplaceWhatsAppKeysParams, options?: RequestOptions): Promise<TenantProvider> {
      return apiConfig.httpClient.put<TenantProvider>(
        tenantPath(params.space_id, `${collection}/${segment(requireId(params.id, "tenant provider"))}/whatsapp-keys`),
        {
          expected_updated_at: params.expected_updated_at,
          access_token: params.access_token,
          webhook_secret: params.webhook_secret,
        },
        options,
      );
    },

    replaceViberKeys(params: ReplaceViberKeysParams, options?: RequestOptions): Promise<TenantProvider> {
      return apiConfig.httpClient.put<TenantProvider>(
        tenantPath(params.space_id, `${collection}/${segment(requireId(params.id, "tenant provider"))}/viber-keys`),
        { expected_updated_at: params.expected_updated_at, api_key: params.api_key, webhook_secret: params.webhook_secret },
        options,
      );
    },

    replaceTurnstileKey(params: ReplaceTurnstileKeyParams, options?: RequestOptions): Promise<TenantProvider> {
      return apiConfig.httpClient.put<TenantProvider>(
        tenantPath(params.space_id, `${collection}/${segment(requireId(params.id, "tenant provider"))}/turnstile-key`),
        { expected_updated_at: params.expected_updated_at, secret_key: params.secret_key },
        options,
      );
    },

    connectOpenAi(params: ConnectOpenAiTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/openai`),
        { id: params.id, api_key: params.api_key },
        options,
      );
    },

    connectArkyOpenAi(params: ConnectArkyOpenAiTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/arky-openai`),
        { id: params.id },
        options,
      );
    },

    replaceOpenAiKey(params: ReplaceOpenAiKeyParams, options?: RequestOptions): Promise<TenantProvider> {
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/openai/${segment(requireId(params.id, "tenant provider"))}/replace-api-key`),
        { expected_updated_at: params.expected_updated_at, api_key: params.api_key },
        options,
      );
    },

    connectCerebras(params: ConnectCerebrasTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/cerebras`),
        { id: params.id, api_key: params.api_key },
        options,
      );
    },

    connectArkyCerebras(params: ConnectArkyCerebrasTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/arky-cerebras`),
        { id: params.id },
        options,
      );
    },

    replaceCerebrasKey(params: ReplaceCerebrasKeyParams, options?: RequestOptions): Promise<TenantProvider> {
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/cerebras/${segment(requireId(params.id, "tenant provider"))}/replace-api-key`),
        { expected_updated_at: params.expected_updated_at, api_key: params.api_key },
        options,
      );
    },

    connectInstagram(params: ConnectInstagramTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/instagram`),
        {
          id: params.id,
          account_id: params.account_id,
          access_token: params.access_token,
          webhook_secret: params.webhook_secret,
        },
        options,
      );
    },

    connectArkyInstagram(params: ConnectArkyInstagramTenantProviderParams, options?: RequestOptions): Promise<TenantProvider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<TenantProvider>(
        tenantPath(params.space_id, `${collection}/arky-instagram`),
        { id: params.id },
        options,
      );
    },

    replaceInstagramKeys(params: ReplaceInstagramKeysParams, options?: RequestOptions): Promise<TenantProvider> {
      return apiConfig.httpClient.put<TenantProvider>(
        tenantPath(params.space_id, `${collection}/${segment(requireId(params.id, "tenant provider"))}/instagram-keys`),
        {
          expected_updated_at: params.expected_updated_at,
          access_token: params.access_token,
          webhook_secret: params.webhook_secret,
        },
        options,
      );
    },
  };
};
