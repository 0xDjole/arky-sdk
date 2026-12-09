import type {
  AdminRequestOptions,
  IdentitySearchSnapshot,
  FindIdentitiesParams,
  PaginatedResponse,
  RequestOptions,
  ClientRequestOptions,
} from "arky-sdk";
import type { AdminClient, AdminSession, AuthStateListener } from "arky-sdk/admin";
import type { ArkyClient } from "arky-sdk/client";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;

export type RequestOptionContracts = [
  Assert<Equal<keyof AdminRequestOptions, "headers" | "signal" | "onSuccess" | "onError">>,
  Assert<Missing<AdminRequestOptions, "locale" | "market" | "order_token">>,
  Assert<Equal<keyof ClientRequestOptions, "headers" | "signal" | "onSuccess" | "onError" | "order_token" | "locale" | "market">>,
  Assert<Equal<ClientRequestOptions, RequestOptions>>,
  Assert<Equal<Parameters<AdminClient["identities"]["find"]>[1], AdminRequestOptions | undefined>>,
  Assert<Equal<Parameters<AdminClient["commerce"]["order"]["notes"]["create"]>[1], AdminRequestOptions | undefined>>,
  Assert<Equal<Parameters<AdminClient["me"]["getMe"]>[0], AdminRequestOptions | undefined>>,
  Assert<Equal<Parameters<AdminClient["tenant"]["country"]["find"]>[0], AdminRequestOptions | undefined>>,
  Assert<Equal<Parameters<AdminClient["identities"]["find"]>[0], FindIdentitiesParams>>,
  Assert<Equal<ReturnType<AdminClient["identities"]["find"]>, Promise<PaginatedResponse<IdentitySearchSnapshot>>>>,
  Assert<Equal<Parameters<AdminClient["onAuthStateChanged"]>[0], AuthStateListener<AdminSession>>>,
  Assert<Equal<AdminClient["session"], AdminSession | null>>,
  Assert<Equal<Parameters<ArkyClient["commerce"]["order"]["get"]>[1], RequestOptions | undefined>>,
  Assert<Equal<Parameters<ArkyClient["tenant"]["country"]["find"]>[0], RequestOptions | undefined>>,
  Assert<Equal<Parameters<ArkyClient["identity"]["getMe"]>[1], RequestOptions | undefined>>,
];
