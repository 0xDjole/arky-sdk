import { epochMilliseconds } from 'arky-sdk';
import type { createArky, ConnectMonriTenantProviderParams, CreateCardPaymentOptionParams, UpdatePaymentOptionParams, MonriEnvironment, PaymentOption, LocalizedMarkdown, ReplaceMonriMerchantKeyParams, EpochMilliseconds, TenantProvider, ProviderStatus } from 'arky-sdk';
type Arky = ReturnType<typeof createArky>;
type True<T extends true> = T;
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
type RequiredField<T, K extends keyof T> = {} extends Pick<T, K> ? false : true;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type MonriOption = Extract<PaymentOption['type'], { type: 'monri' }>;
type MonriLogin = Extract<TenantProvider['type'], { type: 'monri' }>;

export type MonriConfigurationContracts = [
  True<Same<Parameters<Arky['space']['provider']['connectMonri']>[0], ConnectMonriTenantProviderParams>>,
  True<Same<Awaited<ReturnType<Arky['space']['provider']['connectMonri']>>, TenantProvider>>,
  True<Same<ConnectMonriTenantProviderParams, { space_id: string; id: string; environment: MonriEnvironment; merchant_key: string; authenticity_token: string }>>,
  True<Same<MonriLogin, { type: 'monri'; environment: MonriEnvironment }>>,
  True<Same<Parameters<Arky['space']['paymentOption']['createMonri']>[0], CreateCardPaymentOptionParams>>,
  True<Same<Awaited<ReturnType<Arky['space']['paymentOption']['createMonri']>>, PaymentOption>>,
  True<Missing<Arky['space']['paymentOption'], 'monri'>>,
  True<Same<Parameters<Arky['space']['paymentOption']['update']>[0], UpdatePaymentOptionParams>>,
  True<Same<Awaited<ReturnType<Arky['space']['paymentOption']['update']>>, PaymentOption>>,
  True<Missing<UpdatePaymentOptionParams, 'merchant_key'>>,
  True<Missing<MonriOption, 'merchant_key'>>,
  True<Missing<MonriOption, 'encrypted_merchant_key'>>,
  True<Missing<MonriOption, 'authenticity_token'>>,
  True<Same<MonriOption['provider_id'], string>>,
  True<Same<MonriOption['provider_status'], ProviderStatus>>,
  True<Same<ProviderStatus, 'active' | 'disabled'>>,
  True<Same<MonriOption['provider_updated_at'], EpochMilliseconds>>,
  True<RequiredField<CreateCardPaymentOptionParams, 'provider_id'>>,
  True<RequiredField<CreateCardPaymentOptionParams, 'id'>>,
  True<RequiredField<CreateCardPaymentOptionParams, 'saved_card_terms'>>,
  True<Missing<CreateCardPaymentOptionParams, 'environment' | 'merchant_key' | 'authenticity_token'>>,
  True<Same<CreateCardPaymentOptionParams['saved_card_terms'], LocalizedMarkdown>>,
  True<Same<MonriOption['saved_card_terms'], LocalizedMarkdown>>,
  True<RequiredField<UpdatePaymentOptionParams, 'saved_card_terms'>>,
  True<Same<UpdatePaymentOptionParams['saved_card_terms'], LocalizedMarkdown | null>>,
  True<Same<PaymentOption['status'], 'active' | 'disabled'>>,
  True<Same<Parameters<Arky['space']['provider']['replaceMonriMerchantKey']>[0], ReplaceMonriMerchantKeyParams>>,
  True<Same<ReplaceMonriMerchantKeyParams, { space_id: string; id: string; expected_updated_at: EpochMilliseconds; merchant_key: string }>>,
  True<Same<Awaited<ReturnType<Arky['space']['provider']['replaceMonriMerchantKey']>>, TenantProvider>>,
  True<Missing<ReplaceMonriMerchantKeyParams, 'authenticity_token' | 'environment'>>,
];

export const login: ConnectMonriTenantProviderParams = {
  space_id: 'tenant', id: 'provider', environment: 'test',
  merchant_key: 'submitted-secret', authenticity_token: 'submitted-token',
};
export const input: CreateCardPaymentOptionParams = {
  space_id: 'tenant', provider_id: 'provider', id: 'option', key: 'cards', fields: [], status: 'disabled',
  saved_card_terms: { bs: 'Saglasnost za čuvanje kartice i ugovorene obnove.' },
};
export const environment: MonriEnvironment = 'live';
export const config: PaymentOption['type'] = {
  type: 'monri', provider_id: 'provider', provider_status: 'active', provider_updated_at: epochMilliseconds(1),
  environment: 'test', saved_card_terms: {},
};
export const filter: import('arky-sdk').FindPaymentOptionsParams = { space_id: 'tenant', type_name: 'monri', limit: 1 };
