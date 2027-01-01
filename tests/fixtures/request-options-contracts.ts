import type {
  AdminRequestOptions,
  ArkyClient,
  ArkySession,
  AuthStateListener,
  GetIdentityParams,
  IdentityRead,
  RequestOptions,
  StorefrontRequestOptions,
} from "arky-sdk";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;

export type RequestOptionContracts = [
  Assert<Equal<keyof AdminRequestOptions, "headers" | "signal" | "timeoutMs" | "onSuccess" | "onError">>,
  Assert<Missing<AdminRequestOptions, "locale" | "market" | "order_token">>,
  Assert<Equal<keyof StorefrontRequestOptions, "headers" | "signal" | "timeoutMs" | "onSuccess" | "onError" | "order_token" | "locale" | "market">>,
  Assert<Equal<StorefrontRequestOptions, RequestOptions>>,
  Assert<Equal<Parameters<ArkyClient["identities"]["get"]>[1], AdminRequestOptions | undefined>>,
  Assert<Equal<Parameters<ArkyClient["companies"]["location"]["create"]>[1], AdminRequestOptions | undefined>>,
  Assert<Equal<Parameters<ArkyClient["me"]["getMe"]>[0], AdminRequestOptions | undefined>>,
  Assert<Equal<Parameters<ArkyClient["space"]["country"]["find"]>[0], AdminRequestOptions | undefined>>,
  Assert<Equal<Parameters<ArkyClient["identities"]["get"]>[0], GetIdentityParams>>,
  Assert<Equal<ReturnType<ArkyClient["identities"]["get"]>, Promise<IdentityRead>>>,
  Assert<Equal<Parameters<ArkyClient["onAuthStateChanged"]>[0], AuthStateListener<ArkySession>>>,
  Assert<Equal<ArkyClient["session"], ArkySession | null>>,
  Assert<Equal<Parameters<ArkyClient["commerce"]["order"]["get"]>[1], AdminRequestOptions | undefined>>,
];
