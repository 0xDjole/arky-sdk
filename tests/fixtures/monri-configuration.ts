import { epochMilliseconds } from 'arky-sdk';
import type { createArky, ConnectMonriProviderParams, CreateCardPaymentOptionParams, UpdatePaymentOptionParams, ProviderEnvironment, PaymentOption, LocalizedMarkdown, PaymentMethodTerms, ReplaceMonriMerchantKeyParams, EpochMilliseconds, Provider, ProviderStatus } from 'arky-sdk';
type Arky = ReturnType<typeof createArky>;
type True<T extends true> = T;
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
type RequiredField<T, K extends keyof T> = {} extends Pick<T, K> ? false : true;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type MonriOption = Extract<PaymentOption['type'], { type: 'monri' }>;
type MonriLogin = Extract<Provider['type'], { type: 'monri' }>;

export type MonriConfigurationContracts = [
  True<Same<Parameters<Arky['space']['provider']['connectMonri']>[0], ConnectMonriProviderParams>>,
  True<Same<Awaited<ReturnType<Arky['space']['provider']['connectMonri']>>, Provider>>,
  True<Same<ConnectMonriProviderParams, { space_id: string; id: string; environment: ProviderEnvironment; merchant_key: string; authenticity_token: string }>>,
  True<Same<MonriLogin, { type: 'monri'; environment: ProviderEnvironment }>>,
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
  True<Same<ProviderStatus, { type: 'active' } | { type: 'disabled' } | { type: 'refused'; at: EpochMilliseconds }>>,
  True<Same<MonriOption['provider_updated_at'], EpochMilliseconds>>,
  True<RequiredField<CreateCardPaymentOptionParams, 'provider_id'>>,
  True<RequiredField<CreateCardPaymentOptionParams, 'id'>>,
  True<RequiredField<CreateCardPaymentOptionParams, 'payment_method_terms'>>,
  True<Missing<CreateCardPaymentOptionParams, 'environment' | 'merchant_key' | 'authenticity_token'>>,
  True<Same<CreateCardPaymentOptionParams['payment_method_terms'], PaymentMethodTerms>>,
  True<Same<PaymentMethodTerms, { type: 'disabled' } | { type: 'enabled'; terms: LocalizedMarkdown }>>,
  True<Same<MonriOption['payment_method_terms'], PaymentMethodTerms>>,
  True<RequiredField<UpdatePaymentOptionParams, 'payment_method_terms'>>,
  True<Same<UpdatePaymentOptionParams['payment_method_terms'], PaymentMethodTerms | null>>,
  True<Same<PaymentOption['status'], { type: 'active' } | { type: 'disabled' }>>,
  True<Same<Parameters<Arky['space']['provider']['replaceMonriMerchantKey']>[0], ReplaceMonriMerchantKeyParams>>,
  True<Same<ReplaceMonriMerchantKeyParams, { space_id: string; id: string; expected_updated_at: EpochMilliseconds; merchant_key: string; previous_secret_expires_at: EpochMilliseconds | null }>>,
  True<Same<Awaited<ReturnType<Arky['space']['provider']['replaceMonriMerchantKey']>>, Provider>>,
  True<Missing<ReplaceMonriMerchantKeyParams, 'authenticity_token' | 'environment'>>,
];

export const login: ConnectMonriProviderParams = {
  space_id: 'space', id: 'provider', environment: 'test',
  merchant_key: 'submitted-secret', authenticity_token: 'submitted-token',
};
export const input: CreateCardPaymentOptionParams = {
  space_id: 'space', provider_id: 'provider', id: 'option', key: 'cards', status: { type: 'disabled' },
  payment_method_terms: { type: 'enabled', terms: { bs: 'Saglasnost za čuvanje kartice i ugovorene obnove.' } },
};
export const environment: ProviderEnvironment = 'live';
export const config: PaymentOption['type'] = {
  type: 'monri', provider_id: 'provider', provider_status: { type: 'active' }, provider_updated_at: epochMilliseconds(1),
  environment: 'test', payment_method_terms: { type: 'disabled' }, previous_webhook_secret: { type: 'none' },
};
export const filter: import('arky-sdk').FindPaymentOptionsParams = { space_id: 'space', type_name: 'monri', limit: 1 };
