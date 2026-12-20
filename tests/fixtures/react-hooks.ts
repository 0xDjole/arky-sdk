import { QueryClient, useInfiniteQuery, useMutation, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import type {
  AdminRequestOptions,
  ArkyClient,
  ArkyStore,
  AvailableIndex,
  CatalogItem,
  ClientCartQuote,
  CreateIndexParams,
  IdentityRead,
  IndexView,
  OrderDetail,
  OwnIdentity,
  PaginatedResponse,
  RequestOptions,
  Space,
  SpaceSetup,
} from "arky-sdk";
import {
  ARKY_METHOD_TYPES,
  ARKY_METHODS_WITHOUT_PARAMS,
  ARKY_NON_INFINITE_FINDS,
  createArkyReact,
  useLive,
} from "arky-sdk/react";
import type { ArkyHooks, ArkyKeyRequest, ArkyMethodType, ArkyParams, ArkyProviderProps } from "arky-sdk/react";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type Variables<F extends (...args: never[]) => unknown> = Parameters<F>[0];
type ArkyAtomLike = {
  get(): unknown;
  subscribe: (...args: never[]) => unknown;
  listen: (...args: never[]) => unknown;
  lc: number;
};
type ArkyMethod = (...args: never[]) => unknown;
type MethodPaths<Group, Prefix extends string = ""> = {
  [Name in keyof Group & string]: Group[Name] extends ArkyMethod
    ? `${Prefix}${Name}`
    : Group[Name] extends ArkyAtomLike
      ? never
      : Name extends "arky" | "live"
        ? never
        : [Group[Name]] extends [object]
          ? MethodPaths<Group[Name], `${Prefix}${Name}.`>
          : never;
}[keyof Group & string];
type PathsWithoutParams<Group, Prefix extends string = ""> = {
  [Name in keyof Group & string]: Group[Name] extends ArkyMethod
    ? [ArkyParams<Group[Name]>] extends [undefined]
      ? `${Prefix}${Name}`
      : never
    : Group[Name] extends ArkyAtomLike
      ? never
      : Name extends "arky" | "live"
        ? never
        : [Group[Name]] extends [object]
          ? PathsWithoutParams<Group[Name], `${Prefix}${Name}.`>
          : never;
}[keyof Group & string];
type ListedWithoutParams = (typeof ARKY_METHODS_WITHOUT_PARAMS)[number];
type QueryRequest<F extends (...args: never[]) => unknown> = NonNullable<Parameters<F>[1]>["request"];
type MutationRequest<F extends (...args: never[]) => unknown> = NonNullable<Parameters<F>[0]>["request"];

export const arkyHooks = createArkyReact<ArkyClient>();
export const storeHooks = createArkyReact<ArkyStore>();

declare const arky: ArkyHooks<ArkyClient>;
declare const store: ArkyHooks<ArkyStore>;
const space_id = "5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19";
const id = "6c1f4e2a-9b37-4d85-a0c6-2e7b9d1f3a58";
const order_token = `arky_ot_${"F".repeat(42)}A`;

export function useHookContracts() {
  const user = useSuspenseQuery(arky.identities.get.options({ space_id, id }));
  const me = useQuery(arky.me.getMe.options());
  const availableIndexes = useQuery(arky.index.available.options({ space_id, target: "catalog_items" }));
  const catalogSearch = store.commerce.catalog.find.useQuery({
    index: "storefront-eu",
    mode: "hybrid",
    query: "silk",
  });
  const catalogPages = store.commerce.catalog.find.useInfiniteQuery({
    index: "storefront-eu",
    mode: "hybrid",
    query: "silk",
  });
  const meSpaces = useQuery(arky.me.findSpaces.options({ index: "my-spaces", limit: 10 }));
  const saveIndex = arky.index.create.useMutation();
  const indexes = useQuery(arky.index.find.options({ space_id, status: "ready" }));
  const indexPages = useInfiniteQuery(arky.index.find.infiniteOptions({ space_id, status: "ready" }));
  const quote = useQuery(arky.commerce.cart.quote.options({ space_id, id, language: "en" }));
  const setup = useQuery(arky.space.setup.options({ space_id }));
  const shopper = useQuery(store.me.getMe.options());
  const order = store.commerce.order.get.useQuery({ id }, { request: { order_token } });
  const countries = useQuery(store.space.country.find.options(undefined, { request: { locale: "bs" } }));
  const save = useMutation(
    arky.identities.update.options({
      invalidates: [arky.commerce.order.key(), arky.identities.get.key({ space_id, id })],
      onSuccess: (data, variables) => [data.id, variables.space_id],
      request: { headers: { "x-request-label": "save" } },
    }),
  );
  const resume = useMutation(store.commerce.order.resumePayment.options({ request: { order_token } }));
  const logout = useMutation(arky.logout.options());
  const anonymous = useMutation(arky.auth.openAnonymous.options());
  logout.mutate();
  anonymous.mutate({ space_id, action: { type: "checkout" } });
  const queryClient = new QueryClient();
  queryClient.setQueryData(arky.identities.get.key({ space_id, id }), (old) => old);
  const cached = queryClient.getQueryData(arky.identities.get.key({ space_id, id }));
  const orderKey = store.commerce.order.get.key({ id }, { order_token });
  useLive(
    space_id,
    [{ type: "indexes" }],
    [arky.index.find.key({ space_id }), arky.index.find.infiniteKey({ space_id })],
    true,
  );
  return {
    user,
    me,
    availableIndexes,
    catalogSearch,
    catalogPages,
    meSpaces,
    saveIndex,
    indexes,
    indexPages,
    quote,
    setup,
    shopper,
    order,
    countries,
    save,
    resume,
    logout,
    anonymous,
    cached,
    orderKey,
  };
}

type Used = ReturnType<typeof useHookContracts>;

export type ReactHookContracts = [
  Assert<Equal<keyof typeof arkyHooks, "ArkyProvider" | "useArky">>,
  Assert<Equal<Parameters<typeof arkyHooks.ArkyProvider>[0], ArkyProviderProps<ArkyClient>>>,
  Assert<Equal<ReturnType<typeof arkyHooks.useArky>, ArkyHooks<ArkyClient>>>,
  Assert<Equal<ReturnType<typeof storeHooks.useArky>, ArkyHooks<ArkyStore>>>,
  Assert<Equal<ArkyProviderProps<ArkyClient>["queryClient"], QueryClient>>,
  Assert<Equal<(typeof ARKY_METHOD_TYPES)[keyof typeof ARKY_METHOD_TYPES], ArkyMethodType>>,
  Assert<Equal<ArkyMethodType, "read" | "write">>,
  Assert<Equal<PathsWithoutParams<ArkyClient>, Exclude<Extract<ListedWithoutParams, MethodPaths<ArkyClient>>, "space.listing">>>,
  Assert<Equal<PathsWithoutParams<ArkyStore>, Extract<ListedWithoutParams, MethodPaths<ArkyStore>>>>,
  Assert<Equal<ListedWithoutParams, PathsWithoutParams<ArkyClient> | PathsWithoutParams<ArkyStore>>>,
  Assert<Equal<Used["user"]["data"], IdentityRead>>,
  Assert<Equal<Used["me"]["data"], OwnIdentity | null | undefined>>,
  Assert<Equal<Used["indexes"]["data"], PaginatedResponse<IndexView> | undefined>>,
  Assert<Equal<Used["quote"]["data"], ClientCartQuote | undefined>>,
  Assert<Equal<Used["setup"]["data"], SpaceSetup | undefined>>,
  Assert<Equal<Used["shopper"]["data"], OwnIdentity | null | undefined>>,
  Assert<Equal<Used["order"]["data"], OrderDetail | undefined>>,
  Assert<Equal<Used["cached"], IdentityRead | undefined>>,
  Assert<Equal<Variables<Used["save"]["mutate"]>, Parameters<ArkyClient["identities"]["update"]>[0]>>,
  Assert<Equal<Awaited<ReturnType<Used["save"]["mutateAsync"]>>, IdentityRead>>,
  Assert<Equal<NonNullable<QueryRequest<typeof store.commerce.order.get.options>>, Omit<RequestOptions, "signal">>>,
  Assert<Missing<NonNullable<QueryRequest<typeof store.commerce.order.get.options>>, "signal">>,
  Assert<Equal<NonNullable<QueryRequest<typeof arky.me.getMe.options>>, Omit<AdminRequestOptions, "signal">>>,
  Assert<Equal<NonNullable<MutationRequest<typeof arky.identities.update.options>>, AdminRequestOptions>>,
  Assert<Equal<NonNullable<QueryRequest<typeof store.space.country.find.options>>, Omit<RequestOptions, "signal">>>,
  Assert<Equal<Extract<ReturnType<typeof arky.identities.get.key>, { length: 5 }>, never>>,
  Assert<Equal<NonNullable<MutationRequest<typeof arky.me.delete.options>>, AdminRequestOptions>>,
  Assert<Equal<NonNullable<MutationRequest<typeof store.commerce.order.resumePayment.options>>, RequestOptions>>,
  Assert<Equal<MutationRequest<typeof arky.logout.options>, undefined>>,
  Assert<Equal<NonNullable<MutationRequest<typeof arky.auth.openAnonymous.options>>, AdminRequestOptions>>,
  Assert<Equal<Extract<Used["orderKey"], { length: 6 }>[5], ArkyKeyRequest>>,
  Assert<Equal<Used["orderKey"][4], Parameters<ArkyStore["commerce"]["order"]["get"]>[0]>>,
  Assert<Equal<ArkyKeyRequest, { scope?: string; order_token?: string; locale?: string; market?: string; act_as?: string }>>,
  Assert<Equal<ReturnType<typeof arky.key>, readonly ["arky"]>>,
  Assert<Equal<ReturnType<typeof arky.identities.key>, readonly ["arky", "identities"]>>,
  Assert<Equal<ReturnType<typeof arky.companies.location.key>, readonly ["arky", "companies", "location"]>>,
  Assert<Equal<Parameters<typeof arky.me.getMe.options>[0], undefined>>,
  Assert<Missing<typeof arky, "session" | "isAuthenticated" | "sessionStorageUnavailable" | "query" | "live">>,
  Assert<Missing<typeof store, "session" | "hasSession" | "isAuthenticated" | "sessionStorageUnavailable" | "query" | "live">>,
  Assert<Missing<typeof arky.identities.update, "options" extends never ? never : "useQuery" | "key">>,
  Assert<Missing<typeof arky.commerce.cart.quote, "useMutation">>,
  Assert<Missing<typeof arky.commerce.subscription.reviewSwitch, "useMutation">>,
  Assert<Missing<typeof arky.companies.reviewTaxRegistration, "useQuery" | "key">>,
  Assert<Missing<typeof arky.space.provider.checkStripeSetup, "useMutation">>,
  Assert<Missing<typeof store.commerce.order.fromLink, "useMutation">>,
  Assert<Missing<typeof store.auth.verify, "useQuery" | "key">>,
  Assert<Missing<typeof store.space.country.find, "useInfiniteQuery" | "infiniteOptions" | "infiniteKey">>,
  Assert<Missing<typeof store.commerce.order.get, "useLive">>,
  Assert<Missing<typeof store.commerce.catalog.find, "useLive" | "useInfiniteLive">>,
  Assert<Equal<Used["availableIndexes"]["data"], AvailableIndex[] | undefined>>,
  Assert<Equal<Used["catalogSearch"]["data"], PaginatedResponse<CatalogItem> | undefined>>,
  Assert<Equal<Used["catalogPages"]["data"], { pages: PaginatedResponse<CatalogItem>[]; pageParams: (string | null)[] } | undefined>>,
  Assert<Equal<Used["meSpaces"]["data"], PaginatedResponse<Space> | undefined>>,
  Assert<Equal<Variables<Used["saveIndex"]["mutate"]>, CreateIndexParams>>,
  Assert<Missing<typeof arky.index.available, "useMutation">>,
  Assert<Missing<typeof arky.index.create, "useQuery" | "key">>,
  Assert<Missing<typeof arky.me, "query">>,
  Assert<Equal<typeof ARKY_NON_INFINITE_FINDS[number] extends string ? true : false, true>>,
];
