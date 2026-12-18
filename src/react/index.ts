import { hashKey, QueryClientProvider, useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  DataTag,
  DefaultError,
  InfiniteData,
  QueryClient,
  QueryFunction,
  QueryKey,
  UseInfiniteQueryOptions,
  UseInfiniteQueryResult,
  UseMutationOptions,
  UseMutationResult,
  UseQueryOptions,
  UseQueryResult,
} from "@tanstack/react-query";
import { createContext, createElement, useContext, useEffect, useMemo, useRef } from "react";
import type { ReactElement, ReactNode } from "react";
import type { AdminRequestOptions, RequestOptions } from "../types/httpClient";
import type { LiveEvent, LiveSubscribeOptions, LiveTopic } from "../types/live";
import { ARKY_METHOD_TYPES, ARKY_METHODS_WITHOUT_PARAMS, ARKY_NON_INFINITE_FINDS } from "./methodTypes";
import type { ArkyMethodType } from "./methodTypes";

export { ARKY_METHOD_TYPES, ARKY_METHODS_WITHOUT_PARAMS, ARKY_NON_INFINITE_FINDS } from "./methodTypes";
export type { ArkyMethodType } from "./methodTypes";

type ArkyMethod = (...args: never[]) => unknown;

type JoinPath<Path extends readonly string[]> = Path extends readonly [infer Only extends string]
  ? Only
  : Path extends readonly [infer Head extends string, ...infer Rest extends readonly string[]]
    ? `${Head}.${JoinPath<Rest>}`
    : never;

type DeclaredMethodTypes = typeof ARKY_METHOD_TYPES;

export type ArkyMethodTypeOf<Path extends readonly string[], Name extends string> =
  JoinPath<[...Path, Name]> extends keyof DeclaredMethodTypes
    ? DeclaredMethodTypes[JoinPath<[...Path, Name]>]
    : Name extends `get${string}` | `find${string}`
      ? "read"
      : "write";

type SameType<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

type IsRequestOptions<Value> = SameType<Value, RequestOptions | undefined> extends true
  ? true
  : SameType<Value, AdminRequestOptions | undefined>;

export type ArkyParams<Method> = Method extends (...args: infer Args) => unknown
  ? Args extends readonly []
    ? undefined
    : IsRequestOptions<Args[0]> extends true
      ? undefined
      : Args[0]
  : never;

export type ArkyRequest<Method> = Method extends (...args: infer Args) => unknown
  ? Args extends readonly []
    ? never
    : IsRequestOptions<Args[0]> extends true
      ? Exclude<Args[0], undefined>
      : "1" extends keyof Args
        ? Exclude<Args[1], undefined>
        : never
  : never;

export type ArkyReadRequest<Method> = [ArkyRequest<Method>] extends [never] ? never : Omit<ArkyRequest<Method>, "signal">;

export type ArkyData<Method> = Method extends (...args: never[]) => infer Answer ? Awaited<Answer> : never;

type ArkyVariables<Params> = [Params] extends [undefined] ? void : undefined extends Params ? Params | void : Params;

type ArkyRequestInput<Request> = [Request] extends [never] ? { request?: never } : { request?: Request };

export interface ArkyKeyRequest {
  scope?: string;
  order_token?: string;
  locale?: string;
  market?: string;
  act_as?: string;
}

export type ArkyGroupKey<Path extends readonly string[]> = readonly ["arky", ...Path];

export type ArkyMethodKey<Path extends readonly string[], Name extends string, Params> = readonly [
  "arky",
  ...Path,
  Name,
  Params,
];

export type ArkyMethodRequestKey<Path extends readonly string[], Name extends string, Params> = readonly [
  "arky",
  ...Path,
  Name,
  Params,
  ArkyKeyRequest,
];

export type ArkyInfiniteMethodKey<Path extends readonly string[], Name extends string, Params> = readonly [
  "arky",
  ...Path,
  Name,
  "infinite",
  Params,
];

export type ArkyInfiniteMethodRequestKey<Path extends readonly string[], Name extends string, Params> = readonly [
  "arky",
  ...Path,
  Name,
  "infinite",
  Params,
  ArkyKeyRequest,
];

type ArkyReadKey<Method, Path extends readonly string[], Name extends string> =
  [ArkyRequest<Method>] extends [never]
    ? ArkyMethodKey<Path, Name, ArkyParams<Method>>
    : [Extract<keyof ArkyRequest<Method>, keyof ArkyKeyRequest>] extends [never]
      ? ArkyMethodKey<Path, Name, ArkyParams<Method>>
      : ArkyMethodKey<Path, Name, ArkyParams<Method>> | ArkyMethodRequestKey<Path, Name, ArkyParams<Method>>;

type OmitCursor<Params> = Params extends unknown ? Omit<Params, "cursor"> : never;

export type ArkyWithoutCursor<Params> = [Exclude<Params, undefined>] extends [never]
  ? undefined
  : undefined extends Params
    ? OmitCursor<Exclude<Params, undefined>> | undefined
    : OmitCursor<Exclude<Params, undefined>>;

type ArkyInfiniteReadKey<Method, Path extends readonly string[], Name extends string> =
  [ArkyRequest<Method>] extends [never]
    ? ArkyInfiniteMethodKey<Path, Name, ArkyWithoutCursor<ArkyParams<Method>>>
    : [Extract<keyof ArkyRequest<Method>, keyof ArkyKeyRequest>] extends [never]
      ? ArkyInfiniteMethodKey<Path, Name, ArkyWithoutCursor<ArkyParams<Method>>>
      : ArkyInfiniteMethodKey<Path, Name, ArkyWithoutCursor<ArkyParams<Method>>>
        | ArkyInfiniteMethodRequestKey<Path, Name, ArkyWithoutCursor<ArkyParams<Method>>>;

export type ArkyQueryInput<Data, Selected, Key extends QueryKey> = Omit<
  UseQueryOptions<Data, DefaultError, Selected, Key>,
  "queryKey" | "queryFn"
>;

export type ArkyQueryOptions<Data, Selected, Key extends QueryKey> = ArkyQueryInput<Data, Selected, Key> & {
  queryKey: DataTag<Key, Data, DefaultError>;
  queryFn: QueryFunction<Data, Key>;
};

export type ArkyInfiniteQueryInput<Page, Selected, Key extends QueryKey> = Omit<
  UseInfiniteQueryOptions<Page, DefaultError, Selected, Key, string | null>,
  "queryKey" | "queryFn" | "initialPageParam" | "getNextPageParam"
>;

export type ArkyInfiniteQueryOptions<Page, Selected, Key extends QueryKey> = ArkyInfiniteQueryInput<Page, Selected, Key> & {
  queryKey: DataTag<Key, InfiniteData<Page, string | null>, DefaultError>;
  queryFn: QueryFunction<Page, Key, string | null>;
  initialPageParam: string | null;
  getNextPageParam: (lastPage: Page) => string | null | undefined;
};

export interface ArkyRead<Params, Data, Key extends QueryKey, Request = never> {
  useQuery<Selected = Data>(
    params: Params,
    options?: ArkyQueryInput<Data, Selected, Key> & ArkyRequestInput<Request>,
  ): UseQueryResult<Selected, DefaultError>;
  useLive<Selected = Data>(
    params: Params,
    options?: ArkyQueryInput<Data, Selected, Key> & ArkyRequestInput<Request>,
  ): UseQueryResult<Selected, DefaultError>;
  options<Selected = Data>(
    params: Params,
    options?: ArkyQueryInput<Data, Selected, Key> & ArkyRequestInput<Request>,
  ): ArkyQueryOptions<Data, Selected, Key>;
  key(params: Params, request?: Request): DataTag<Key, Data, DefaultError>;
}

export interface ArkyOptionalRead<Params, Data, Key extends QueryKey, Request = never> {
  useQuery<Selected = Data>(
    params?: Params,
    options?: ArkyQueryInput<Data, Selected, Key> & ArkyRequestInput<Request>,
  ): UseQueryResult<Selected, DefaultError>;
  useLive<Selected = Data>(
    params?: Params,
    options?: ArkyQueryInput<Data, Selected, Key> & ArkyRequestInput<Request>,
  ): UseQueryResult<Selected, DefaultError>;
  options<Selected = Data>(
    params?: Params,
    options?: ArkyQueryInput<Data, Selected, Key> & ArkyRequestInput<Request>,
  ): ArkyQueryOptions<Data, Selected, Key>;
  key(params?: Params, request?: Request): DataTag<Key, Data, DefaultError>;
}

export interface ArkyInfiniteRead<
  Params,
  Page,
  Key extends QueryKey,
  InfKey extends QueryKey,
  Request = never,
> extends ArkyRead<Params, Page, Key, Request> {
  useInfiniteQuery<Selected = InfiniteData<Page, string | null>>(
    params: OmitCursor<Params>,
    options?: ArkyInfiniteQueryInput<Page, Selected, InfKey> & ArkyRequestInput<Request>,
  ): UseInfiniteQueryResult<Selected, DefaultError>;
  useInfiniteLive<Selected = InfiniteData<Page, string | null>>(
    params: OmitCursor<Params>,
    options?: ArkyInfiniteQueryInput<Page, Selected, InfKey> & ArkyRequestInput<Request>,
  ): UseInfiniteQueryResult<Selected, DefaultError>;
  infiniteOptions<Selected = InfiniteData<Page, string | null>>(
    params: OmitCursor<Params>,
    options?: ArkyInfiniteQueryInput<Page, Selected, InfKey> & ArkyRequestInput<Request>,
  ): ArkyInfiniteQueryOptions<Page, Selected, InfKey>;
}

export interface ArkyInfiniteOptionalRead<
  Params,
  Page,
  Key extends QueryKey,
  InfKey extends QueryKey,
  Request = never,
> extends ArkyOptionalRead<Params, Page, Key, Request> {
  useInfiniteQuery<Selected = InfiniteData<Page, string | null>>(
    params?: OmitCursor<Params>,
    options?: ArkyInfiniteQueryInput<Page, Selected, InfKey> & ArkyRequestInput<Request>,
  ): UseInfiniteQueryResult<Selected, DefaultError>;
  useInfiniteLive<Selected = InfiniteData<Page, string | null>>(
    params?: OmitCursor<Params>,
    options?: ArkyInfiniteQueryInput<Page, Selected, InfKey> & ArkyRequestInput<Request>,
  ): UseInfiniteQueryResult<Selected, DefaultError>;
  infiniteOptions<Selected = InfiniteData<Page, string | null>>(
    params?: OmitCursor<Params>,
    options?: ArkyInfiniteQueryInput<Page, Selected, InfKey> & ArkyRequestInput<Request>,
  ): ArkyInfiniteQueryOptions<Page, Selected, InfKey>;
}

export type ArkyMutationInput<Data, Variables, OnMutateResult> = Omit<
  UseMutationOptions<Data, DefaultError, Variables, OnMutateResult>,
  "mutationFn"
> & {
  invalidates?: readonly QueryKey[];
};

export interface ArkyWrite<Data, Variables, Request = never> {
  useMutation<OnMutateResult = unknown>(
    options?: ArkyMutationInput<Data, Variables, OnMutateResult> & ArkyRequestInput<Request>,
  ): UseMutationResult<Data, DefaultError, Variables, OnMutateResult>;
  options<OnMutateResult = unknown>(
    options?: ArkyMutationInput<Data, Variables, OnMutateResult> & ArkyRequestInput<Request>,
  ): UseMutationOptions<Data, DefaultError, Variables, OnMutateResult>;
}

interface PaginatedShape {
  items: unknown[];
  cursor: string | null;
}

type HasCursorParamMember<Params> = Params extends unknown
  ? "cursor" extends keyof Params
    ? true
    : false
  : false;

type HasCursorParam<Params> = [Exclude<Params, undefined>] extends [never]
  ? false
  : true extends HasCursorParamMember<Exclude<Params, undefined>>
    ? true
    : false;

type IsInfiniteRead<Method, Name extends string> = Name extends `find${string}`
  ? ArkyData<Method> extends PaginatedShape
    ? HasCursorParam<ArkyParams<Method>>
    : false
  : false;

type ArkyReadOf<Method, Path extends readonly string[], Name extends string> =
  IsInfiniteRead<Method, Name> extends true
    ? undefined extends ArkyParams<Method>
      ? ArkyInfiniteOptionalRead<
          Exclude<ArkyParams<Method>, undefined>,
          ArkyData<Method>,
          ArkyReadKey<Method, Path, Name>,
          ArkyInfiniteReadKey<Method, Path, Name>,
          ArkyReadRequest<Method>
        >
      : ArkyInfiniteRead<
          ArkyParams<Method>,
          ArkyData<Method>,
          ArkyReadKey<Method, Path, Name>,
          ArkyInfiniteReadKey<Method, Path, Name>,
          ArkyReadRequest<Method>
        >
    : undefined extends ArkyParams<Method>
      ? ArkyOptionalRead<
          Exclude<ArkyParams<Method>, undefined>,
          ArkyData<Method>,
          ArkyReadKey<Method, Path, Name>,
          ArkyReadRequest<Method>
        >
      : ArkyRead<
          ArkyParams<Method>,
          ArkyData<Method>,
          ArkyReadKey<Method, Path, Name>,
          ArkyReadRequest<Method>
        >;

export type ArkyMethodHooks<Method, Path extends readonly string[], Name extends string> =
  ArkyMethodTypeOf<Path, Name> extends "read"
    ? ArkyReadOf<Method, Path, Name>
    : ArkyWrite<ArkyData<Method>, ArkyVariables<ArkyParams<Method>>, ArkyRequest<Method>>;

type ArkyAtomLike = {
  get(): unknown;
  subscribe: (...args: never[]) => unknown;
  listen: (...args: never[]) => unknown;
  lc: number;
};

type ArkyMemberValueName<Value, Name extends string> =
  [Value] extends [ArkyMethod]
    ? Name
    : [Value] extends [ArkyAtomLike]
      ? never
      : [Value] extends [object]
        ? Name
        : never;

type ArkyMemberName<Value, Name, Path extends readonly string[]> = Name extends string
  ? Path extends readonly []
    ? Name extends "live"
      ? never
      : ArkyMemberValueName<Value, Name>
    : ArkyMemberValueName<Value, Name>
  : never;

export type ArkyHooks<Client, Path extends readonly string[] = []> = {
  readonly [Name in keyof Client as ArkyMemberName<Client[Name], Name, Path>]: Client[Name] extends ArkyMethod
    ? ArkyMethodHooks<Client[Name], Path, Name & string>
    : ArkyHooks<Client[Name], [...Path, Name & string]>;
} & {
  key(): ArkyGroupKey<Path>;
};

export interface ArkyProviderProps<Client> {
  client: Client;
  queryClient: QueryClient;
  children?: ReactNode;
}

export interface ArkyReact<Client> {
  ArkyProvider: (props: ArkyProviderProps<Client>) => ReactElement;
  useArky: () => ArkyHooks<Client>;
}

type Callable = (...args: unknown[]) => unknown;

type Send = (params: unknown, request: RequestOptions | undefined) => unknown;

type Hooks = Record<string, unknown>;

type LiveSubscribeFn = (
  params: {
    space_id: string;
    topics: readonly LiveTopic[];
    onEvent: (event: LiveEvent) => void;
  },
  options?: LiveSubscribeOptions,
) => () => void;

interface QueryInput {
  enabled?: boolean;
  request?: RequestOptions;
}

interface MutationInput {
  invalidates?: readonly QueryKey[];
  onSuccess?: Callable;
  request?: RequestOptions;
}

interface ClientContext {
  client: object;
  queryClient: QueryClient;
  boundSpaceId: string | undefined;
  locale(): string;
  market(): string;
  actAs(): string;
  scope(): string | undefined;
  lifetime(): AbortSignal | undefined;
  track(key: QueryKey): QueryKey;
}

interface LiveTarget {
  spaceId: string;
  topics: LiveTopic[];
}

function contextValue(client: object, name: "getLocale" | "getMarket"): () => string {
  const read: unknown = Reflect.get(client, name);
  return () => {
    if (typeof read !== "function") return "";
    const value: unknown = read.call(client);
    return typeof value === "string" ? value : "";
  };
}

function actingFor(client: object): () => string {
  return () => {
    const value: unknown = Reflect.get(client, "actAs");
    return typeof value === "string" ? value : "";
  };
}

function readBoundSpaceId(client: object): string | undefined {
  const value: unknown = Reflect.get(client, "spaceId");
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

const scopeIds = new WeakMap<AbortSignal, string>();
let nextScopeId = 0;

function clientContext(client: object, queryClient: QueryClient): ClientContext {
  const current: unknown = Reflect.get(client, Symbol.for("arky.requestLifetime"));
  const lifetime = (boundOnly = false): AbortSignal | undefined => typeof current === "function" ? current(boundOnly) : undefined;
  const tracked = new WeakMap<AbortSignal, WeakSet<QueryKey>>();
  return {
    client,
    queryClient,
    boundSpaceId: readBoundSpaceId(client),
    lifetime,
    scope() {
      const signal = lifetime(true);
      if (!signal) return undefined;
      let id = scopeIds.get(signal);
      if (!id) {
        id = String(++nextScopeId);
        scopeIds.set(signal, id);
      }
      return id;
    },
    track(key) {
      const scope = lifetime();
      if (!scope) return key;
      let keys = tracked.get(scope);
      if (!keys) {
        const owned = new WeakSet<QueryKey>();
        keys = owned;
        tracked.set(scope, owned);
        scope.addEventListener("abort", () => {
          queryClient.removeQueries({ predicate: (query) => owned.has(query.queryKey) });
        }, { once: true });
      }
      keys.add(key);
      return key;
    },
    locale: contextValue(client, "getLocale"),
    market: contextValue(client, "getMarket"),
    actAs: actingFor(client),
  };
}

const declaredMethodTypes: Readonly<Partial<Record<string, ArkyMethodType>>> = ARKY_METHOD_TYPES;

const methodsWithoutParams: ReadonlySet<string> = new Set<string>(ARKY_METHODS_WITHOUT_PARAMS);

const nonInfiniteFinds: ReadonlySet<string> = new Set<string>(ARKY_NON_INFINITE_FINDS);

function isCallable(value: unknown): value is Callable {
  return typeof value === "function";
}

function methodType(dotted: string, name: string): ArkyMethodType {
  const declared = Object.prototype.hasOwnProperty.call(declaredMethodTypes, dotted) ? declaredMethodTypes[dotted] : undefined;
  return declared ?? (name.startsWith("get") || name.startsWith("find") ? "read" : "write");
}

function keyRequest(request: RequestOptions | undefined, context: ClientContext): ArkyKeyRequest | null {
  const keyed: ArkyKeyRequest = {};
  const scope = context.scope();
  if (scope) keyed.scope = scope;
  if (typeof request?.order_token === "string") keyed.order_token = request.order_token;
  const locale = request?.locale ?? context.locale();
  if (locale) keyed.locale = locale;
  const market = request?.market ?? context.market();
  if (market) keyed.market = market;
  const actAs = context.actAs();
  if (actAs) keyed.act_as = actAs;
  return Object.keys(keyed).length > 0 ? keyed : null;
}

function readString(source: unknown, field: string): string | undefined {
  if (!source || typeof source !== "object") return undefined;
  const value: unknown = Reflect.get(source, field);
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function isSpacelessGroup(dotted: string): boolean {
  return (
    dotted.startsWith("me.") ||
    dotted.startsWith("identity.") ||
    dotted.startsWith("auth.") ||
    dotted.startsWith("platform.") ||
    dotted === "space.country.find" ||
    dotted === "space.resolve"
  );
}

function resolveLiveTarget(dotted: string, params: unknown, data: unknown, boundSpaceId: string | undefined): LiveTarget | null {
  const explicitSpaceId = readString(params, "space_id");
  const spaceId = isSpacelessGroup(dotted)
    ? explicitSpaceId
    : explicitSpaceId ?? (dotted === "space.get" ? readString(params, "id") : undefined) ?? boundSpaceId;
  if (!spaceId) return null;

  if (dotted === "content.record.get" || dotted === "content.record.getByKey") {
    const id = readString(data, "id");
    return { spaceId, topics: id ? [{ type: "record", id }] : [] };
  }
  if (dotted === "content.collection.get" || dotted === "content.collection.getByKey" || dotted === "content.collection.findRecords") {
    const id = readString(data, "id") ?? readString(params, "id") ?? readString(params, "collection_id");
    return { spaceId, topics: id ? [{ type: "collection", id }] : [] };
  }
  const index = readString(params, "index");
  if (index) return { spaceId, topics: [{ type: "index", index }] };
  if (dotted === "index.find") return { spaceId, topics: [{ type: "indexes" }] };
  if (dotted === "broadcast.find") return { spaceId, topics: [{ type: "broadcasts" }] };
  if (dotted === "notification.outgoingMessage.find") return { spaceId, topics: [{ type: "outgoing_deliveries" }] };
  if (dotted === "commerce.product.get" || dotted === "commerce.catalog.getProduct" || dotted === "commerce.catalog.getProductByKey") {
    const id = readString(data, "id") ?? readString(params, "id");
    return { spaceId, topics: id ? [{ type: "product", id }] : [] };
  }
  if (
    dotted === "commerce.bookingService.get" ||
    dotted === "commerce.bookingService.getAvailability" ||
    dotted === "commerce.catalog.getBookingService" ||
    dotted === "commerce.catalog.getBookingServiceByKey" ||
    dotted === "commerce.catalog.getBookingServiceAvailability"
  ) {
    const id = readString(data, "id") ?? readString(params, "booking_service_id") ?? readString(params, "id");
    return { spaceId, topics: id ? [{ type: "booking_service", id }] : [] };
  }
  if (
    dotted === "commerce.bookingResource.get" ||
    dotted === "commerce.bookingResource.getAvailability" ||
    dotted === "commerce.catalog.getBookingResource" ||
    dotted === "commerce.catalog.getBookingResourceAvailability"
  ) {
    const id = readString(data, "id") ?? readString(params, "booking_resource_id") ?? readString(params, "id");
    return { spaceId, topics: id ? [{ type: "booking_resource", id }] : [] };
  }
  if (dotted.startsWith("commerce.order.")) {
    const id = readString(params, "order_id") ?? readString(params, "id");
    return { spaceId, topics: id ? [{ type: "order", id }] : [] };
  }
  if (dotted.startsWith("commerce.cart.")) {
    const id = readString(data, "id") ?? readString(params, "id") ?? readString(params, "cart_id");
    return { spaceId, topics: id ? [{ type: "cart", id }] : [] };
  }
  if (dotted.startsWith("support.conversation.")) {
    const id = readString(params, "conversation_id") ?? readString(params, "id");
    return { spaceId, topics: id ? [{ type: "conversation", id }] : [] };
  }
  return null;
}

function resolveLiveSubscriber(client: object): { subscribe: LiveSubscribeFn; boundSpaceId?: string } | null {
  const arkyClient: unknown = Reflect.get(client, "arky");
  const target = arkyClient && typeof arkyClient === "object" ? arkyClient : client;
  const live: unknown = Reflect.get(target, "live");
  if (live && typeof live === "object") {
    const subscribe: unknown = Reflect.get(live, "subscribe");
    if (typeof subscribe === "function") {
      return {
        subscribe: (params, options) => (subscribe as LiveSubscribeFn).call(live, params, options),
      };
    }
  }
  const directLive: unknown = Reflect.get(client, "live");
  const boundSpaceId = readBoundSpaceId(client);
  if (directLive && typeof directLive === "object" && boundSpaceId) {
    const subscribe: unknown = Reflect.get(directLive, "subscribe");
    if (typeof subscribe === "function") {
      return {
        boundSpaceId,
        subscribe: (params, options) =>
          (subscribe as (topics: readonly LiveTopic[], onEvent: (event: LiveEvent) => void, opts?: LiveSubscribeOptions) => () => void).call(
            directLive,
            params.topics,
            params.onEvent,
            options,
          ),
      };
    }
  }
  return null;
}

const LiveClientContext = createContext<object | null>(null);

function useLiveEffect(
  client: object | null,
  queryClient: QueryClient,
  spaceId: string | undefined,
  topics: readonly LiveTopic[],
  queryKeys: readonly QueryKey[],
  enabled: boolean,
): void {
  const topicsRef = useRef(topics);
  topicsRef.current = topics;
  const queryKeysRef = useRef(queryKeys);
  queryKeysRef.current = queryKeys;
  const topicsHash = hashKey(topics);
  const queryKeysHash = hashKey(queryKeys);

  useEffect(() => {
    if (!enabled || !spaceId || !client) return;
    const currentTopics = topicsRef.current;
    if (currentTopics.length === 0) return;
    const resolved = resolveLiveSubscriber(client);
    if (!resolved) return;
    if (resolved.boundSpaceId && resolved.boundSpaceId !== spaceId) return;
    return resolved.subscribe({
      space_id: spaceId,
      topics: currentTopics,
      onEvent: (event) => {
        if (event.type === "refused") return;
        for (const queryKey of queryKeysRef.current) {
          void queryClient.invalidateQueries({ queryKey });
        }
      },
    });
  }, [client, queryClient, spaceId, enabled, topicsHash, queryKeysHash]);
}

export function useLive(
  spaceId: string | undefined,
  topics: readonly LiveTopic[],
  queryKeys: readonly QueryKey[],
  enabled = true,
): void {
  const client = useContext(LiveClientContext);
  const queryClient = useQueryClient();
  useLiveEffect(client, queryClient, spaceId, topics, queryKeys, enabled);
}

function readHooks(send: Send, path: readonly string[], name: string, dotted: string, context: ClientContext): object {
  const key = (params?: unknown, request?: RequestOptions): QueryKey => {
    const keyed = keyRequest(request, context);
    return context.track(keyed ? ["arky", ...path, name, params, keyed] : ["arky", ...path, name, params]);
  };
  const buildOptions = (params?: unknown, input: QueryInput = {}) => {
    const { request, ...rest } = input;
    const lifetime = context.lifetime();
    const queryKey = key(params, request);
    const assertCurrent = () => {
      if (lifetime !== context.lifetime() || hashKey(queryKey) !== hashKey(key(params, request))) {
        throw Object.assign(new Error("The Arky read context changed"), { code: "session_changed" });
      }
    };
    return {
      ...rest,
      queryKey,
      queryFn: async ({ signal }: { signal: AbortSignal }) => {
        assertCurrent();
        const data = await send(params, { ...request, signal });
        assertCurrent();
        return data;
      },
    };
  };
  const useQueryHook = (params?: unknown, input?: QueryInput) =>
    useQuery(buildOptions(params, input) as UseQueryOptions<unknown, DefaultError, unknown, QueryKey>, context.queryClient);

  const useLiveHook = (params?: unknown, input?: QueryInput) => {
    const queryOptions = buildOptions(params, input);
    const result = useQuery(
      queryOptions as UseQueryOptions<unknown, DefaultError, unknown, QueryKey>,
      context.queryClient,
    );
    const target = resolveLiveTarget(dotted, params, result.data, context.boundSpaceId);
    useLiveEffect(
      context.client,
      context.queryClient,
      target?.spaceId,
      target?.topics ?? [],
      [queryOptions.queryKey],
      input?.enabled !== false && Boolean(target && target.topics.length > 0),
    );
    return result;
  };

  if (!name.startsWith("find") || nonInfiniteFinds.has(dotted)) {
    return { key, options: buildOptions, useQuery: useQueryHook, useLive: useLiveHook };
  }

  const infiniteKey = (params?: unknown, request?: RequestOptions): QueryKey => {
    const keyed = keyRequest(request, context);
    return context.track(keyed ? ["arky", ...path, name, "infinite", params, keyed] : ["arky", ...path, name, "infinite", params]);
  };
  const buildInfiniteOptions = (params?: unknown, input: QueryInput = {}) => {
    const { request, ...rest } = input;
    const lifetime = context.lifetime();
    const queryKey = infiniteKey(params, request);
    const assertCurrent = () => {
      if (lifetime !== context.lifetime() || hashKey(queryKey) !== hashKey(infiniteKey(params, request))) {
        throw Object.assign(new Error("The Arky read context changed"), { code: "session_changed" });
      }
    };
    return {
      ...rest,
      queryKey,
      initialPageParam: null as string | null,
      getNextPageParam: (lastPage: PaginatedShape) => lastPage.cursor ?? undefined,
      queryFn: async ({ pageParam, signal }: { pageParam: string | null; signal: AbortSignal }) => {
        assertCurrent();
        const base = params && typeof params === "object" ? (params as Record<string, unknown>) : undefined;
        const pageParams =
          base !== undefined
            ? pageParam == null
              ? { ...base }
              : { ...base, cursor: pageParam }
            : pageParam == null
              ? undefined
              : { cursor: pageParam };
        const data = await send(pageParams, { ...request, signal });
        assertCurrent();
        return data;
      },
    };
  };
  const useInfiniteQueryHook = (params?: unknown, input?: QueryInput) =>
    useInfiniteQuery(
      buildInfiniteOptions(params, input) as UseInfiniteQueryOptions<
        unknown,
        DefaultError,
        InfiniteData<unknown, string | null>,
        QueryKey,
        string | null
      >,
      context.queryClient,
    );
  const useInfiniteLiveHook = (params?: unknown, input?: QueryInput) => {
    const queryOptions = buildInfiniteOptions(params, input);
    const result = useInfiniteQuery(
      queryOptions as UseInfiniteQueryOptions<
        unknown,
        DefaultError,
        InfiniteData<unknown, string | null>,
        QueryKey,
        string | null
      >,
      context.queryClient,
    );
    const target = resolveLiveTarget(dotted, params, undefined, context.boundSpaceId);
    useLiveEffect(
      context.client,
      context.queryClient,
      target?.spaceId,
      target?.topics ?? [],
      [queryOptions.queryKey],
      input?.enabled !== false && Boolean(target && target.topics.length > 0),
    );
    return result;
  };

  return {
    key,
    options: buildOptions,
    useQuery: useQueryHook,
    useLive: useLiveHook,
    infiniteOptions: buildInfiniteOptions,
    useInfiniteQuery: useInfiniteQueryHook,
    useInfiniteLive: useInfiniteLiveHook,
  };
}

function writeHooks(send: Send, path: readonly string[], name: string, queryClient: QueryClient): Hooks {
  const buildOptions = (input: MutationInput = {}) => {
    const { invalidates = [], onSuccess, request, ...rest } = input;
    return {
      mutationKey: ["arky", ...path, name],
      ...rest,
      mutationFn: async (variables: unknown) => send(variables, request),
      onSuccess: async (...args: unknown[]) => {
        await Promise.all(
          [["arky", ...path], ...invalidates].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
        );
        return onSuccess?.(...args);
      },
    };
  };
  return {
    options: buildOptions,
    useMutation: (input?: MutationInput) =>
      useMutation(buildOptions(input) as UseMutationOptions<unknown, DefaultError, unknown, unknown>, queryClient),
  };
}

function methodHooks(
  group: object,
  method: Callable,
  path: readonly string[],
  name: string,
  queryClient: QueryClient,
  context: ClientContext,
): object {
  const dotted = [...path, name].join(".");
  const send: Send = methodsWithoutParams.has(dotted)
    ? (_params, request) => method.call(group, request)
    : (params, request) => method.call(group, params, request);
  return methodType(dotted, name) === "read"
    ? readHooks(send, path, name, dotted, context)
    : writeHooks(send, path, name, queryClient);
}

function hookName(path: readonly string[], name: string): string {
  if (name === "key") throw new TypeError(`${[...path, name].join(".")} can't get hooks: key() names its group`);
  return name;
}

function isPlainObject(value: object): boolean {
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function isStoreAtom(value: object): boolean {
  const record = value as Record<string, unknown>;
  return (
    typeof record.get === "function" &&
    typeof record.subscribe === "function" &&
    typeof record.listen === "function" &&
    typeof record.lc === "number"
  );
}

function isHookGroup(value: unknown, ancestors: Set<object>): value is object {
  if (typeof value !== "object" || value === null || ancestors.has(value) || !isPlainObject(value) || isStoreAtom(value)) {
    return false;
  }
  const nextAncestors = new Set<object>(ancestors);
  nextAncestors.add(value);
  for (const property of Object.values(Object.getOwnPropertyDescriptors(value))) {
    if (!("value" in property)) continue;
    if (isCallable(property.value) || isHookGroup(property.value, nextAncestors)) return true;
  }
  return false;
}

function mirror(
  group: object,
  path: readonly string[],
  queryClient: QueryClient,
  context: ClientContext,
  ancestors: Set<object> = new Set<object>(),
): Hooks {
  const hooks: Hooks = { key: (): QueryKey => ["arky", ...path] };
  const nextAncestors = new Set<object>(ancestors);
  nextAncestors.add(group);
  for (const [name, property] of Object.entries(Object.getOwnPropertyDescriptors(group))) {
    if (!("value" in property)) continue;
    if (path.length === 0 && name === "live") continue;
    const value: unknown = property.value;
    if (isCallable(value)) {
      hooks[hookName(path, name)] = methodHooks(group, value, path, name, queryClient, context);
    } else if (isHookGroup(value, nextAncestors)) {
      hooks[hookName(path, name)] = mirror(value, [...path, name], queryClient, context, nextAncestors);
    }
  }
  return hooks;
}

export function createArkyReact<Client extends object>(): ArkyReact<Client> {
  const ArkyContext = createContext<ArkyHooks<Client> | null>(null);

  function ArkyProvider({ client, queryClient, children }: ArkyProviderProps<Client>): ReactElement {
    const hooks = useMemo(
      () => mirror(client, [], queryClient, clientContext(client, queryClient)) as unknown as ArkyHooks<Client>,
      [client, queryClient],
    );
    return createElement(
      QueryClientProvider,
      { client: queryClient },
      createElement(LiveClientContext, { value: client }, createElement(ArkyContext, { value: hooks }, children)),
    );
  }

  function useArky(): ArkyHooks<Client> {
    const hooks = useContext(ArkyContext);
    if (!hooks) throw new TypeError("useArky() needs an ArkyProvider above it");
    return hooks;
  }

  return { ArkyProvider, useArky };
}
