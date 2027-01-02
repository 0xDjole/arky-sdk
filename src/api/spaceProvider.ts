import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type { StripeSetup } from "../types/payment";
import type {
  ConnectAnthropicProviderParams,
  ConnectCerebrasProviderParams,
  ConnectDeepSeekProviderParams,
  ConnectHttpConnectionProviderParams,
  ConnectSimulatedAnthropicProviderParams,
  ConnectSimulatedCerebrasProviderParams,
  ConnectSimulatedDeepSeekProviderParams,
  ConnectSimulatedInstagramProviderParams,
  ConnectSimulatedOpenAiProviderParams,
  ConnectSimulatedPushProviderParams,
  ConnectSimulatedTurnstileProviderParams,
  ConnectSimulatedWhatsAppProviderParams,
  ConnectInstagramProviderParams,
  ConnectOpenAiProviderParams,
  ConnectPushProviderParams,
  ConnectTurnstileProviderParams,
  ConnectViberSenderProviderParams,
  ConnectWhatsAppProviderParams,
  ReplaceAnthropicKeyParams,
  ReplaceCerebrasKeyParams,
  ReplaceDeepSeekKeyParams,
  ReplaceInstagramKeysParams,
  ReplaceOpenAiKeyParams,
  ReplacePushKeysParams,
  ReplaceTurnstileKeyParams,
  ReplaceWhatsAppKeysParams,
  CheckStripeSetupParams,
  ConnectSimulatedCroatiaCisProviderParams,
  ConnectSimulatedElevenLabsProviderParams,
  ConnectSimulatedMonriProviderParams,
  ConnectSimulatedOfsCloudProviderParams,
  ConnectSimulatedResendProviderParams,
  ConnectSimulatedStripeProviderParams,
  ConnectSimulatedTwilioProviderParams,
  ConnectCroatiaCisProviderParams,
  ConnectElevenLabsProviderParams,
  ConnectInfobipProviderParams,
  ConnectMonriProviderParams,
  ConnectSimulatedInfobipProviderParams,
  ConnectSmsNameProviderParams,
  ConnectSmsNumberProviderParams,
  ConnectOfsCloudProviderParams,
  ConnectResendProviderParams,
  ConnectStripeProviderParams,
  ConnectTwilioProviderParams,
  DeleteProviderParams,
  FindResendDomainsParams,
  FindSpaceParentLoginsParams,
  FindProviderLoginsParams,
  FindProvidersParams,
  GetProviderParams,
  RefreshStripeProviderParams,
  ReplaceCroatiaCisCertificateParams,
  ReplaceElevenLabsKeyParams,
  ReplaceInfobipKeysParams,
  ReplaceMonriMerchantKeyParams,
  ReplaceResendKeyParams,
  ReplaceStripeKeysParams,
  ReplaceTwilioAuthTokenParams,
  ResendDomain,
  SaveStripeWebhookSecretParams,
  SetProviderStatusParams,
  SetUpSpaceElevenLabsAgainParams,
  SpaceParentLogin,
  SetResendStandardAddressesParams,
  UpdateHttpConnectionProviderParams,
  UpdateInfobipConfigParams,
  Provider,
  ProviderLogin,
} from "../types/spaceProvider";
import { requireId } from "../utils/ids";
import { segment, spacePath, spaceRecordPath } from "./paths";

const collection = "space-providers";

export const createProviderApi = (apiConfig: ApiConfig) => {
  const resendPath = (spaceId: string, id: string, verb: string) =>
    spacePath(spaceId, `${collection}/resend/${segment(id)}/${verb}`);

  const stripePath = (spaceId: string, id: string, verb: string) =>
    spacePath(spaceId, `${collection}/stripe/${segment(id)}/${verb}`);

  return {
    find(params: FindProvidersParams, options?: RequestOptions): Promise<PaginatedResponse<Provider>> {
      const { space_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<Provider>>(spacePath(space_id, collection), {
        ...options,
        params: query,
      });
    },

    findLogins(params: FindProviderLoginsParams, options?: RequestOptions): Promise<PaginatedResponse<ProviderLogin>> {
      const { space_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<ProviderLogin>>(spacePath(space_id, `${collection}/logins`), {
        ...options,
        params: query,
      });
    },

    findParentLogins(params: FindSpaceParentLoginsParams, options?: RequestOptions): Promise<PaginatedResponse<SpaceParentLogin>> {
      return apiConfig.httpClient.get<PaginatedResponse<SpaceParentLogin>>(spacePath(params.space_id, "parent-logins"), options);
    },

    get(params: GetProviderParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.get<Provider>(spaceRecordPath(params.space_id, collection, params.id), options);
    },

    setStatus(params: SetProviderStatusParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.put<Provider>(
        `${spaceRecordPath(params.space_id, collection, params.id)}/status`,
        { expected_updated_at: params.expected_updated_at, status: params.status },
        options,
      );
    },

    delete(params: DeleteProviderParams, options?: RequestOptions): Promise<DeletedResponse> {
      return apiConfig.httpClient.delete<DeletedResponse>(spaceRecordPath(params.space_id, collection, params.id), {
        ...options,
        params: { expected_updated_at: params.expected_updated_at },
      });
    },

    connectResend(params: ConnectResendProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/resend`),
        { type: "real", id: params.id, api_key: params.api_key, webhook_secret: params.webhook_secret },
        options,
      );
    },

    connectSimulatedResend(params: ConnectSimulatedResendProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/resend`),
        { type: "simulated", id: params.id, domains: params.domains },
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
      return apiConfig.httpClient.put<Provider>(
        resendPath(params.space_id, params.id, "secret"),
        { expected_updated_at: params.expected_updated_at, api_key: params.api_key, webhook_secret: params.webhook_secret },
        options,
      );
    },

    findResendDomains(params: FindResendDomainsParams, options?: RequestOptions): Promise<ResendDomain[]> {
      return apiConfig.httpClient.get<ResendDomain[]>(resendPath(params.space_id, params.id, "domains"), options);
    },

    connectTwilio(params: ConnectTwilioProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/twilio`),
        {
          type: "real",
          id: params.id,
          account_sid: params.account_sid,
          auth_token: params.auth_token,
          region: params.region,
        },
        options,
      );
    },

    connectSimulatedTwilio(params: ConnectSimulatedTwilioProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/twilio`),
        { type: "simulated", id: params.id },
        options,
      );
    },

    connectInfobip(params: ConnectInfobipProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/infobip`),
        {
          type: "real",
          id: params.id,
          base_url: params.base_url,
          api_key: params.api_key,
          webhook_secret: params.webhook_secret,
          calls: params.calls,
          region: params.region,
        },
        options,
      );
    },

    connectSimulatedInfobip(params: ConnectSimulatedInfobipProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/infobip`),
        { type: "simulated", id: params.id },
        options,
      );
    },

    replaceInfobipKeys(params: ReplaceInfobipKeysParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.put<Provider>(
        spacePath(params.space_id, `${collection}/infobip/${segment(requireId(params.id, "space provider"))}/secret`),
        {
          expected_updated_at: params.expected_updated_at,
          api_key: params.api_key,
          webhook_secret: params.webhook_secret ?? null,
          ...(params.previous_secret_expires_at !== undefined
            ? { previous_secret_expires_at: params.previous_secret_expires_at }
            : {}),
        },
        options,
      );
    },

    updateInfobipConfig(params: UpdateInfobipConfigParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.put<Provider>(
        spacePath(params.space_id, `${collection}/${segment(requireId(params.id, "space provider"))}/infobip-config`),
        {
          expected_updated_at: params.expected_updated_at,
          base_url: params.base_url ?? null,
          calls: params.calls ?? null,
        },
        options,
      );
    },

    connectSmsNumber(params: ConnectSmsNumberProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/sms-number`),
        { id: params.id, provider_id: requireId(params.provider_id, "telephony login"), number: params.number },
        options,
      );
    },

    connectSmsName(params: ConnectSmsNameProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/sms-name`),
        { id: params.id, provider_id: requireId(params.provider_id, "telephony login"), name: params.name },
        options,
      );
    },

    connectViberSender(params: ConnectViberSenderProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/viber-sender`),
        { id: params.id, provider_id: requireId(params.provider_id, "infobip login"), sender: params.sender },
        options,
      );
    },

    connectElevenLabs(params: ConnectElevenLabsProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/elevenlabs`),
        { type: "real", id: params.id, api_key: params.api_key, region: params.region },
        options,
      );
    },

    connectSimulatedElevenLabs(params: ConnectSimulatedElevenLabsProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/elevenlabs`),
        { type: "simulated", id: params.id, region: params.region },
        options,
      );
    },

    setUpElevenLabsAgain(params: SetUpSpaceElevenLabsAgainParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.post<Provider>(
        `${spaceRecordPath(params.space_id, collection, params.id)}/elevenlabs-setup`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    replaceElevenLabsKey(params: ReplaceElevenLabsKeyParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.put<Provider>(
        spacePath(params.space_id, `${collection}/elevenlabs/${segment(requireId(params.id, "space provider"))}/secret`),
        { expected_updated_at: params.expected_updated_at, api_key: params.api_key },
        options,
      );
    },

    replaceTwilioAuthToken(params: ReplaceTwilioAuthTokenParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.put<Provider>(
        spacePath(params.space_id, `${collection}/twilio/${segment(params.id)}/secret`),
        {
          expected_updated_at: params.expected_updated_at,
          auth_token: params.auth_token,
          ...(params.previous_secret_expires_at !== undefined
            ? { previous_secret_expires_at: params.previous_secret_expires_at }
            : {}),
        },
        options,
      );
    },


    connectStripe(params: ConnectStripeProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/stripe`),
        { type: "real", id: params.id, restricted_key: params.restricted_key, publishable_key: params.publishable_key },
        options,
      );
    },

    connectMonri(params: ConnectMonriProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/monri`),
        {
          type: "real",
          id: params.id,
          environment: params.environment,
          merchant_key: params.merchant_key,
          authenticity_token: params.authenticity_token,
        },
        options,
      );
    },

    connectSimulatedStripe(params: ConnectSimulatedStripeProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/stripe`),
        { type: "simulated", id: params.id },
        options,
      );
    },

    connectSimulatedMonri(params: ConnectSimulatedMonriProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/monri`),
        { type: "simulated", id: params.id },
        options,
      );
    },

    replaceStripeKeys(params: ReplaceStripeKeysParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.put<Provider>(
        stripePath(params.space_id, params.id, "secret"),
        {
          expected_updated_at: params.expected_updated_at,
          restricted_key: params.restricted_key,
          publishable_key: params.publishable_key,
        },
        options,
      );
    },

    saveStripeWebhookSecret(params: SaveStripeWebhookSecretParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.put<Provider>(
        stripePath(params.space_id, params.id, "webhook-secret"),
        {
          expected_updated_at: params.expected_updated_at,
          signing_secret: params.signing_secret,
          ...(params.previous_secret_expires_at !== undefined
            ? { previous_secret_expires_at: params.previous_secret_expires_at }
            : {}),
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
      return apiConfig.httpClient.put<Provider>(
        spacePath(params.space_id, `${collection}/monri/${segment(params.id)}/secret`),
        {
          expected_updated_at: params.expected_updated_at,
          merchant_key: params.merchant_key,
          ...(params.previous_secret_expires_at !== undefined
            ? { previous_secret_expires_at: params.previous_secret_expires_at }
            : {}),
        },
        options,
      );
    },

    connectCroatiaCis(params: ConnectCroatiaCisProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/croatia-cis`),
        { type: "real", id: params.id, certificate_p12: params.certificate_p12, password: params.password },
        options,
      );
    },

    replaceCroatiaCisCertificate(params: ReplaceCroatiaCisCertificateParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.put<Provider>(
        spacePath(params.space_id, `${collection}/croatia-cis/${segment(params.id)}/secret`),
        {
          expected_updated_at: params.expected_updated_at,
          certificate_p12: params.certificate_p12,
          password: params.password,
        },
        options,
      );
    },

    connectSimulatedCroatiaCis(params: ConnectSimulatedCroatiaCisProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/croatia-cis`),
        { type: "simulated", id: params.id },
        options,
      );
    },

    connectOfsCloud(params: ConnectOfsCloudProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/ofs-cloud`),
        { type: "real", id: params.id, api_key: params.api_key },
        options,
      );
    },

    connectSimulatedOfsCloud(params: ConnectSimulatedOfsCloudProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/ofs-cloud`),
        { type: "simulated", id: params.id },
        options,
      );
    },

    connectAnthropic(params: ConnectAnthropicProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/anthropic`),
        { type: "real", id: params.id, api_key: params.api_key },
        options,
      );
    },

    replaceAnthropicKey(params: ReplaceAnthropicKeyParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.put<Provider>(
        spacePath(params.space_id, `${collection}/anthropic/${segment(params.id)}/secret`),
        { expected_updated_at: params.expected_updated_at, api_key: params.api_key },
        options,
      );
    },

    connectSimulatedAnthropic(params: ConnectSimulatedAnthropicProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/anthropic`),
        { type: "simulated", id: params.id },
        options,
      );
    },

    connectDeepSeek(params: ConnectDeepSeekProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/deepseek`),
        { type: "real", id: params.id, api_key: params.api_key },
        options,
      );
    },

    replaceDeepSeekKey(params: ReplaceDeepSeekKeyParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.put<Provider>(
        spacePath(params.space_id, `${collection}/deepseek/${segment(params.id)}/secret`),
        { expected_updated_at: params.expected_updated_at, api_key: params.api_key },
        options,
      );
    },

    connectSimulatedDeepSeek(params: ConnectSimulatedDeepSeekProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/deepseek`),
        { type: "simulated", id: params.id },
        options,
      );
    },

    connectWhatsApp(params: ConnectWhatsAppProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/whatsapp`),
        {
          type: "real",
          id: params.id,
          phone_number_id: params.phone_number_id,
          access_token: params.access_token,
          webhook_secret: params.webhook_secret,
        },
        options,
      );
    },

    connectSimulatedWhatsApp(params: ConnectSimulatedWhatsAppProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/whatsapp`),
        { type: "simulated", id: params.id },
        options,
      );
    },

    connectPush(params: ConnectPushProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/push`),
        { type: "real", id: params.id, app_key: params.app_key, credentials: params.credentials },
        options,
      );
    },

    connectSimulatedPush(params: ConnectSimulatedPushProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/push`),
        { type: "simulated", id: params.id, app_key: params.app_key },
        options,
      );
    },

    replacePushKeys(params: ReplacePushKeysParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.put<Provider>(
        spacePath(params.space_id, `${collection}/push/${segment(requireId(params.id, "space provider"))}/secret`),
        { expected_updated_at: params.expected_updated_at, credentials: params.credentials },
        options,
      );
    },

    connectTurnstile(params: ConnectTurnstileProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/turnstile`),
        { type: "real", id: params.id, site_key: params.site_key, secret_key: params.secret_key },
        options,
      );
    },

    connectSimulatedTurnstile(params: ConnectSimulatedTurnstileProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/turnstile`),
        { type: "simulated", id: params.id },
        options,
      );
    },

    replaceWhatsAppKeys(params: ReplaceWhatsAppKeysParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.put<Provider>(
        spacePath(params.space_id, `${collection}/whatsapp/${segment(requireId(params.id, "space provider"))}/secret`),
        {
          expected_updated_at: params.expected_updated_at,
          access_token: params.access_token,
          webhook_secret: params.webhook_secret,
        },
        options,
      );
    },

    replaceTurnstileKey(params: ReplaceTurnstileKeyParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.put<Provider>(
        spacePath(params.space_id, `${collection}/turnstile/${segment(requireId(params.id, "space provider"))}/secret`),
        { expected_updated_at: params.expected_updated_at, secret_key: params.secret_key },
        options,
      );
    },

    connectOpenAi(params: ConnectOpenAiProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/openai`),
        {
          type: "real",
          id: params.id,
          api_key: params.api_key,
          region: params.region,
        },
        options,
      );
    },

    connectSimulatedOpenAi(params: ConnectSimulatedOpenAiProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/openai`),
        { type: "simulated", id: params.id },
        options,
      );
    },

    replaceOpenAiKey(params: ReplaceOpenAiKeyParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.put<Provider>(
        spacePath(params.space_id, `${collection}/openai/${segment(requireId(params.id, "space provider"))}/secret`),
        { expected_updated_at: params.expected_updated_at, api_key: params.api_key },
        options,
      );
    },

    connectCerebras(params: ConnectCerebrasProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/cerebras`),
        { type: "real", id: params.id, api_key: params.api_key },
        options,
      );
    },

    connectSimulatedCerebras(params: ConnectSimulatedCerebrasProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/cerebras`),
        { type: "simulated", id: params.id },
        options,
      );
    },

    replaceCerebrasKey(params: ReplaceCerebrasKeyParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.put<Provider>(
        spacePath(params.space_id, `${collection}/cerebras/${segment(requireId(params.id, "space provider"))}/secret`),
        { expected_updated_at: params.expected_updated_at, api_key: params.api_key },
        options,
      );
    },

    connectInstagram(params: ConnectInstagramProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/instagram`),
        {
          type: "real",
          id: params.id,
          account_id: params.account_id,
          access_token: params.access_token,
          webhook_secret: params.webhook_secret,
          expires_at: params.expires_at,
        },
        options,
      );
    },

    connectSimulatedInstagram(params: ConnectSimulatedInstagramProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/instagram`),
        { type: "simulated", id: params.id },
        options,
      );
    },

    replaceInstagramKeys(params: ReplaceInstagramKeysParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.put<Provider>(
        spacePath(params.space_id, `${collection}/instagram/${segment(requireId(params.id, "space provider"))}/secret`),
        {
          expected_updated_at: params.expected_updated_at,
          access_token: params.access_token,
          webhook_secret: params.webhook_secret,
          expires_at: params.expires_at,
        },
        options,
      );
    },

    connectHttpConnection(params: ConnectHttpConnectionProviderParams, options?: RequestOptions): Promise<Provider> {
      requireId(params.id, "space provider");
      return apiConfig.httpClient.post<Provider>(
        spacePath(params.space_id, `${collection}/http-connection`),
        {
          id: params.id,
          origin: params.origin,
          headers: params.headers,
          residency: params.residency,
          standard_use: params.standard_use,
        },
        options,
      );
    },

    updateHttpConnection(params: UpdateHttpConnectionProviderParams, options?: RequestOptions): Promise<Provider> {
      return apiConfig.httpClient.put<Provider>(
        spacePath(params.space_id, `${collection}/${segment(requireId(params.id, "space provider"))}/http-connection`),
        {
          expected_updated_at: params.expected_updated_at,
          origin: params.origin,
          headers: params.headers,
          ...(params.residency !== undefined ? { residency: params.residency } : {}),
          standard_use: params.standard_use,
        },
        options,
      );
    },
  };
};
