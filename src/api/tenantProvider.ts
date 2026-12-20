import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type { StripeSetup } from "../types/payment";
import type {
  CheckResendSetupParams,
  ConnectAnthropicProviderParams,
  ConnectCerebrasProviderParams,
  ConnectDeepSeekProviderParams,
  ConnectArkyAnthropicProviderParams,
  ConnectArkyCerebrasProviderParams,
  ConnectArkyDeepSeekProviderParams,
  ConnectArkyInstagramProviderParams,
  ConnectArkyOpenAiProviderParams,
  ConnectArkyPushProviderParams,
  ConnectArkyTurnstileProviderParams,
  ConnectArkyViberProviderParams,
  ConnectArkyWhatsAppProviderParams,
  ConnectInstagramProviderParams,
  ConnectOpenAiProviderParams,
  ConnectPushProviderParams,
  ConnectTurnstileProviderParams,
  ConnectViberProviderParams,
  ConnectWhatsAppProviderParams,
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
  ConnectArkyCroatiaCisProviderParams,
  ConnectArkyElevenLabsProviderParams,
  ConnectArkyMonriProviderParams,
  ConnectArkyOfsCloudProviderParams,
  ConnectArkyResendProviderParams,
  ConnectArkyStripeProviderParams,
  ConnectArkyTwilioProviderParams,
  ConnectCroatiaCisProviderParams,
  ConnectElevenLabsProviderParams,
  ConnectMonriProviderParams,
  ConnectSmsNameProviderParams,
  ConnectSmsNumberProviderParams,
  ConnectOfsCloudProviderParams,
  ConnectResendProviderParams,
  ConnectStripeProviderParams,
  ConnectTwilioProviderParams,
  DeleteProviderParams,
  FindResendDomainsParams,
  FindTenantParentLoginsParams,
  FindProviderLoginsParams,
  FindProvidersParams,
  GetProviderParams,
  RefreshStripeProviderParams,
  ReplaceCroatiaCisCertificateParams,
  ReplaceElevenLabsKeyParams,
  ReplaceMonriMerchantKeyParams,
  ReplaceResendKeyParams,
  ReplaceStripeKeysParams,
  ReplaceTwilioAuthTokenParams,
  ResendDomain,
  ResendSetup,
  SaveStripeWebhookSecretParams,
  SetProviderStatusParams,
  SetUpTenantElevenLabsAgainParams,
  TenantParentLogin,
  SetResendStandardAddressesParams,
  Provider,
  ProviderLogin,
} from "../types/tenantProvider";
import { requireId } from "../utils/ids";
import { segment, tenantPath, tenantRecordPath } from "./paths";

const collection = "tenant-providers";

export const createProviderApi = (apiConfig: ApiConfig) => {
  const resendPath = (tenantId: string, id: string, verb: string) =>
    tenantPath(tenantId, `${collection}/resend/${segment(id)}/${verb}`);

  const stripePath = (tenantId: string, id: string, verb: string) =>
    tenantPath(tenantId, `${collection}/stripe/${segment(id)}/${verb}`);

  return {
    find(params: FindProvidersParams, options?: RequestOptions): Promise<PaginatedResponse<Provider>> {
      const { space_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<Provider>>(tenantPath(space_id, collection), {
        ...options,
        params: query,
      });
    },

    findLogins(params: FindProviderLoginsParams, options?: RequestOptions): Promise<PaginatedResponse<ProviderLogin>> {
      const { space_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<ProviderLogin>>(tenantPath(space_id, `${collection}/logins`), {
        ...options,
        params: query,
      });
    },

    findParentLogins(params: FindTenantParentLoginsParams, options?: RequestOptions): Promise<PaginatedResponse<TenantParentLogin>> {
      return apiConfig.httpClient.get<PaginatedResponse<TenantParentLogin>>(tenantPath(params.space_id, "parent-logins"), options);
    },

    get(params: GetProviderParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.get<Provider>(tenantRecordPath(params.space_id, collection, params.id), options);
    },

    setStatus(params: SetProviderStatusParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.put<Provider>(
        `${tenantRecordPath(params.space_id, collection, params.id)}/status`,
        { expected_updated_at: params.expected_updated_at, status: params.status },
        options,
      );
    },

    delete(params: DeleteProviderParams, options?: RequestOptions): Promise<DeletedResponse> {
      return apiConfig.httpClient.delete<DeletedResponse>(tenantRecordPath(params.space_id, collection, params.id), {
        ...options,
        params: { expected_updated_at: params.expected_updated_at },
      });
    },

    connectResend(params: ConnectResendProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/resend`),
        { id: params.id, api_key: params.api_key, webhook_secret: params.webhook_secret },
        options,
      );
    },

    connectArkyResend(params: ConnectArkyResendProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, "tenant-providers/arky-resend"),
        { id: params.id, domains: params.domains },
        options,
      );
    },

    setResendStandardAddresses(params: SetResendStandardAddressesParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.put<Provider>(
        resendPath(params.space_id, params.id, "standard-addresses"),
        { expected_updated_at: params.expected_updated_at, standard_addresses: params.standard_addresses },
        options,
      );
    },

    replaceResendKey(params: ReplaceResendKeyParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.post<Provider>(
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

    connectTwilio(params: ConnectTwilioProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/twilio`),
        { id: params.id, account_sid: params.account_sid, auth_token: params.auth_token },
        options,
      );
    },

    connectArkyTwilio(params: ConnectArkyTwilioProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/arky-twilio`),
        { id: params.id },
        options,
      );
    },

    connectSmsNumber(params: ConnectSmsNumberProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/sms-number`),
        { id: params.id, provider_id: requireId(params.provider_id, "Twilio login"), number: params.number },
        options,
      );
    },

    connectSmsName(params: ConnectSmsNameProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/sms-name`),
        { id: params.id, provider_id: requireId(params.provider_id, "Twilio login"), name: params.name },
        options,
      );
    },

    connectElevenLabs(params: ConnectElevenLabsProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/elevenlabs`),
        { id: params.id, api_key: params.api_key, region: params.region },
        options,
      );
    },

    connectArkyElevenLabs(params: ConnectArkyElevenLabsProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/arky-elevenlabs`),
        { id: params.id },
        options,
      );
    },

    setUpElevenLabsAgain(params: SetUpTenantElevenLabsAgainParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.post<Provider>(
        `${tenantRecordPath(params.space_id, collection, params.id)}/elevenlabs-setup`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    replaceElevenLabsKey(params: ReplaceElevenLabsKeyParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/elevenlabs/${segment(requireId(params.id, "tenant provider"))}/replace-api-key`),
        { expected_updated_at: params.expected_updated_at, api_key: params.api_key },
        options,
      );
    },

    replaceTwilioAuthToken(params: ReplaceTwilioAuthTokenParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/twilio/${segment(params.id)}/replace-auth-token`),
        { expected_updated_at: params.expected_updated_at, auth_token: params.auth_token },
        options,
      );
    },


    connectStripe(params: ConnectStripeProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/stripe`),
        { id: params.id, restricted_key: params.restricted_key, publishable_key: params.publishable_key },
        options,
      );
    },

    connectMonri(params: ConnectMonriProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<Provider>(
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

    connectArkyStripe(params: ConnectArkyStripeProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, "tenant-providers/arky-stripe"),
        { id: params.id },
        options,
      );
    },

    connectArkyMonri(params: ConnectArkyMonriProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, "tenant-providers/arky-monri"),
        { id: params.id },
        options,
      );
    },

    replaceStripeKeys(params: ReplaceStripeKeysParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.post<Provider>(
        stripePath(params.space_id, params.id, "replace-keys"),
        {
          expected_updated_at: params.expected_updated_at,
          restricted_key: params.restricted_key,
          publishable_key: params.publishable_key,
        },
        options,
      );
    },

    saveStripeWebhookSecret(params: SaveStripeWebhookSecretParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.post<Provider>(
        stripePath(params.space_id, params.id, "webhook-secret"),
        {
          expected_updated_at: params.expected_updated_at,
          signing_secret: params.signing_secret,
          previous_secret_expires_at: params.previous_secret_expires_at,
        },
        options,
      );
    },

    refreshStripe(params: RefreshStripeProviderParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.post<Provider>(
        stripePath(params.space_id, params.id, "refresh"),
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    checkStripeSetup(params: CheckStripeSetupParams, options?: RequestOptions): Promise<StripeSetup> {
      return apiConfig.httpClient.get<StripeSetup>(stripePath(params.space_id, params.id, "setup"), options);
    },

    replaceMonriMerchantKey(params: ReplaceMonriMerchantKeyParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/monri/${segment(params.id)}/replace-merchant-key`),
        { expected_updated_at: params.expected_updated_at, merchant_key: params.merchant_key },
        options,
      );
    },

    connectCroatiaCis(params: ConnectCroatiaCisProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/croatia-cis`),
        { id: params.id, certificate_p12: params.certificate_p12, password: params.password },
        options,
      );
    },

    replaceCroatiaCisCertificate(params: ReplaceCroatiaCisCertificateParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/croatia-cis/${segment(params.id)}/replace-certificate`),
        {
          expected_updated_at: params.expected_updated_at,
          certificate_p12: params.certificate_p12,
          password: params.password,
        },
        options,
      );
    },

    connectArkyCroatiaCis(params: ConnectArkyCroatiaCisProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/arky-croatia-cis`),
        { id: params.id },
        options,
      );
    },

    connectOfsCloud(params: ConnectOfsCloudProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/ofs-cloud`),
        { id: params.id, api_key: params.api_key },
        options,
      );
    },

    connectArkyOfsCloud(params: ConnectArkyOfsCloudProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/arky-ofs-cloud`),
        { id: params.id },
        options,
      );
    },

    connectAnthropic(params: ConnectAnthropicProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/anthropic`),
        { id: params.id, api_key: params.api_key },
        options,
      );
    },

    replaceAnthropicKey(params: ReplaceAnthropicKeyParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/anthropic/${segment(params.id)}/replace-api-key`),
        { expected_updated_at: params.expected_updated_at, api_key: params.api_key },
        options,
      );
    },

    connectArkyAnthropic(params: ConnectArkyAnthropicProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/arky-anthropic`),
        { id: params.id },
        options,
      );
    },

    connectDeepSeek(params: ConnectDeepSeekProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/deepseek`),
        { id: params.id, api_key: params.api_key },
        options,
      );
    },

    replaceDeepSeekKey(params: ReplaceDeepSeekKeyParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/deepseek/${segment(params.id)}/replace-api-key`),
        { expected_updated_at: params.expected_updated_at, api_key: params.api_key },
        options,
      );
    },

    connectArkyDeepSeek(params: ConnectArkyDeepSeekProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/arky-deepseek`),
        { id: params.id },
        options,
      );
    },

    connectWhatsApp(params: ConnectWhatsAppProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<Provider>(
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

    connectArkyWhatsApp(params: ConnectArkyWhatsAppProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/arky-whatsapp`),
        { id: params.id },
        options,
      );
    },

    connectViber(params: ConnectViberProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<Provider>(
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

    connectArkyViber(params: ConnectArkyViberProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/arky-viber`),
        { id: params.id },
        options,
      );
    },

    connectPush(params: ConnectPushProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/push`),
        { id: params.id, app_key: params.app_key, credentials: params.credentials },
        options,
      );
    },

    connectArkyPush(params: ConnectArkyPushProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/arky-push`),
        { id: params.id, app_key: params.app_key },
        options,
      );
    },

    replacePushKeys(params: ReplacePushKeysParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.put<Provider>(
        tenantPath(params.space_id, `${collection}/${segment(requireId(params.id, "tenant provider"))}/push-keys`),
        { expected_updated_at: params.expected_updated_at, credentials: params.credentials },
        options,
      );
    },

    connectTurnstile(params: ConnectTurnstileProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/turnstile`),
        { id: params.id, site_key: params.site_key, secret_key: params.secret_key },
        options,
      );
    },

    connectArkyTurnstile(params: ConnectArkyTurnstileProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/arky-turnstile`),
        { id: params.id },
        options,
      );
    },

    replaceWhatsAppKeys(params: ReplaceWhatsAppKeysParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.put<Provider>(
        tenantPath(params.space_id, `${collection}/${segment(requireId(params.id, "tenant provider"))}/whatsapp-keys`),
        {
          expected_updated_at: params.expected_updated_at,
          access_token: params.access_token,
          webhook_secret: params.webhook_secret,
        },
        options,
      );
    },

    replaceViberKeys(params: ReplaceViberKeysParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.put<Provider>(
        tenantPath(params.space_id, `${collection}/${segment(requireId(params.id, "tenant provider"))}/viber-keys`),
        { expected_updated_at: params.expected_updated_at, api_key: params.api_key, webhook_secret: params.webhook_secret },
        options,
      );
    },

    replaceTurnstileKey(params: ReplaceTurnstileKeyParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.put<Provider>(
        tenantPath(params.space_id, `${collection}/${segment(requireId(params.id, "tenant provider"))}/turnstile-key`),
        { expected_updated_at: params.expected_updated_at, secret_key: params.secret_key },
        options,
      );
    },

    connectOpenAi(params: ConnectOpenAiProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/openai`),
        { id: params.id, api_key: params.api_key },
        options,
      );
    },

    connectArkyOpenAi(params: ConnectArkyOpenAiProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/arky-openai`),
        { id: params.id },
        options,
      );
    },

    replaceOpenAiKey(params: ReplaceOpenAiKeyParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/openai/${segment(requireId(params.id, "tenant provider"))}/replace-api-key`),
        { expected_updated_at: params.expected_updated_at, api_key: params.api_key },
        options,
      );
    },

    connectCerebras(params: ConnectCerebrasProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/cerebras`),
        { id: params.id, api_key: params.api_key },
        options,
      );
    },

    connectArkyCerebras(params: ConnectArkyCerebrasProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/arky-cerebras`),
        { id: params.id },
        options,
      );
    },

    replaceCerebrasKey(params: ReplaceCerebrasKeyParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/cerebras/${segment(requireId(params.id, "tenant provider"))}/replace-api-key`),
        { expected_updated_at: params.expected_updated_at, api_key: params.api_key },
        options,
      );
    },

    connectInstagram(params: ConnectInstagramProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<Provider>(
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

    connectArkyInstagram(params: ConnectArkyInstagramProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "tenant provider");
      return apiConfig.httpClient.post<Provider>(
        tenantPath(params.space_id, `${collection}/arky-instagram`),
        { id: params.id },
        options,
      );
    },

    replaceInstagramKeys(params: ReplaceInstagramKeysParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.put<Provider>(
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
