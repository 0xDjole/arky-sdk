import type {
  createArky,
  CheckoutPaymentAction,
  CheckStripeSetupParams,
  ConnectStripeProviderParams,
  CreateCardPaymentOptionParams,
  EpochMilliseconds,
  PaymentOption,
  PaymentOptionType,
  RefreshStripeProviderParams,
  ReplaceStripeKeysParams,
  PaymentMethodTerms,
  SaveStripeWebhookSecretParams,
  Provider,
  StripeCheckoutLogin,
  StripeSecretKeyType,
  StripeSetup,
  StripeSetupProblem,
  StripeWebhook,
  StripeWebhookEndpoint,
  LocalizedMarkdown,
  UpdatePaymentOptionParams,
} from "arky-sdk";

type Arky = ReturnType<typeof createArky>;
type ProviderApi = Arky["space"]["provider"];
type Options = Arky["space"]["paymentOption"];
type StripeLogin = Extract<Provider["type"], { type: "stripe" }>;
type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type RequiredField<T, K extends keyof T> = {} extends Pick<T, K> ? false : true;
type OptionalField<T, K extends keyof T> = {} extends Pick<T, K> ? true : false;
type StripeCheckout = Extract<CheckoutPaymentAction, { type: "stripe_embedded_checkout" }>;
type CardConfirmation = Extract<CheckoutPaymentAction, { type: "stripe_card_confirmation" }>;

export type StripeConnectionContracts = [
  Assert<Missing<Options, "stripe" | "simulatedStripe">>,
  Assert<Equal<Parameters<ProviderApi["connectStripe"]>[0], ConnectStripeProviderParams>>,
  Assert<Equal<ConnectStripeProviderParams, { space_id: string; id: string; restricted_key: string; publishable_key: string }>>,
  Assert<Equal<Awaited<ReturnType<ProviderApi["connectStripe"]>>, Provider>>,
  Assert<Equal<StripeLogin["secret_key"], StripeSecretKeyType>>,
  Assert<Equal<StripeSecretKeyType, "standard" | "restricted">>,
  Assert<Equal<Parameters<ProviderApi["saveStripeWebhookSecret"]>[0], SaveStripeWebhookSecretParams>>,
  Assert<Equal<SaveStripeWebhookSecretParams, { space_id: string; id: string; expected_updated_at: EpochMilliseconds; signing_secret: string; previous_secret_expires_at?: EpochMilliseconds | null }>>,
  Assert<OptionalField<SaveStripeWebhookSecretParams, "previous_secret_expires_at">>,
  Assert<Equal<Awaited<ReturnType<ProviderApi["saveStripeWebhookSecret"]>>, Provider>>,
  Assert<Equal<Parameters<ProviderApi["checkStripeSetup"]>[0], CheckStripeSetupParams>>,
  Assert<Equal<CheckStripeSetupParams, { space_id: string; id: string }>>,
  Assert<Equal<Awaited<ReturnType<ProviderApi["checkStripeSetup"]>>, StripeSetup>>,
  Assert<Equal<StripeSetup, { webhook_address: string; events: string[]; webhook_id: string | null; problems: StripeSetupProblem[] }>>,
  Assert<Missing<StripeSetup, "api_version">>,
  Assert<Equal<StripeSetupProblem["type"], "charges_disabled" | "webhook_secret_missing" | "webhook_unreadable" | "webhook_missing" | "webhook_duplicated" | "webhook_disabled" | "webhook_events_missing" | "webhook_replaced">>,
  Assert<Equal<Extract<StripeSetupProblem, { type: "webhook_replaced" }>, { type: "webhook_replaced"; saved_webhook_id: string }>>,
  Assert<Missing<Provider, "createWebhook" | "rotateWebhookSecret">>,
  Assert<Equal<Parameters<ProviderApi["replaceStripeKeys"]>[0], ReplaceStripeKeysParams>>,
  Assert<Equal<Awaited<ReturnType<ProviderApi["replaceStripeKeys"]>>, Provider>>,
  Assert<Equal<Parameters<ProviderApi["refreshStripe"]>[0], RefreshStripeProviderParams>>,
  Assert<Equal<Awaited<ReturnType<ProviderApi["refreshStripe"]>>, Provider>>,
  Assert<Equal<Parameters<Options["createStripe"]>[0], CreateCardPaymentOptionParams>>,
  Assert<Equal<Awaited<ReturnType<Options["createStripe"]>>, PaymentOption>>,
  Assert<RequiredField<ConnectStripeProviderParams, "id">>,
  Assert<RequiredField<ConnectStripeProviderParams, "restricted_key">>,
  Assert<RequiredField<CreateCardPaymentOptionParams, "provider_id">>,
  Assert<RequiredField<CreateCardPaymentOptionParams, "payment_method_terms">>,
  Assert<Equal<CreateCardPaymentOptionParams["payment_method_terms"], PaymentMethodTerms>>,
  Assert<Equal<PaymentMethodTerms, { type: "disabled" } | { type: "enabled"; terms: LocalizedMarkdown }>>,
  Assert<Equal<StripeCheckoutLogin["payment_method_terms"], PaymentMethodTerms>>,
  Assert<Equal<StripeCheckoutLogin["provider_id"], string>>,
  Assert<RequiredField<UpdatePaymentOptionParams, "payment_method_terms">>,
  Assert<Equal<UpdatePaymentOptionParams["payment_method_terms"], PaymentMethodTerms | null>>,
  Assert<RequiredField<RefreshStripeProviderParams, "expected_updated_at">>,
  Assert<RequiredField<ReplaceStripeKeysParams, "expected_updated_at">>,
  Assert<Missing<ConnectStripeProviderParams, "request_id" | "connected_account_id" | "configuration">>,
  Assert<Equal<StripeWebhook["type"], "not_configured" | "awaiting_first_event" | "verified">>,
  Assert<Missing<StripeWebhookEndpoint, "endpoint_url" | "api_version">>,
  Assert<Equal<keyof StripeWebhookEndpoint, "endpoint_id" | "previous_signing_secret">>,
  Assert<Equal<Extract<PaymentOptionType, { type: "stripe" }>["account_id"], StripeCheckoutLogin["account_id"]>>,
  Assert<Missing<StripeCheckoutLogin, "restricted_key" | "secret_key" | "signing_secret">>,
  Assert<Missing<StripeCheckout, "account_id" | "connected_account_id">>,
  Assert<Missing<CardConfirmation, "account_id" | "stripe_account_id">>,
  Assert<Equal<PaymentOption["status"], { type: "active" } | { type: "disabled" }>>,
];

export const connect: ConnectStripeProviderParams = {
  space_id: "4c7a2e95-1d38-4b60-8f9e-0a5d3c7b2e14",
  id: "5b8c1e47-3d29-4a6f-9c15-7e0d2f4a8b31",
  restricted_key: "rk_test",
  publishable_key: "pk_test",
};

export const option: CreateCardPaymentOptionParams = {
  space_id: "4c7a2e95-1d38-4b60-8f9e-0a5d3c7b2e14",
  provider_id: "5b8c1e47-3d29-4a6f-9c15-7e0d2f4a8b31",
  id: "2e9d4b17-6a35-4c80-b1f2-8d7e3a5c9f04",
  key: "stripe",
  status: { type: "active" },
  payment_method_terms: { type: "enabled", terms: { en: "The Space's exact saved-card wording." } },
};
