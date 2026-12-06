import type { createAdmin } from "arky-sdk/admin";
import type {
  Action,
  ActionAnalytics,
  ActionKeys,
  ActionOrigin,
  FindActionKeysParams,
  FindActionsParams,
  GetActionAnalyticsParams,
  PaginatedResponse,
} from "arky-sdk";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Admin = ReturnType<typeof createAdmin>;

export const filters: FindActionsParams = { tenant_id: "0f7c2d4e-5a61-4b8c-9d3e-2f1a6b7c8d90", identity_id: "identity", limit: 1, cursor: null };

export type ActionDiscoveryContracts = [
  Assert<Equal<keyof FindActionsParams, "tenant_id" | "identity_id" | "limit" | "cursor">>,
  Assert<Equal<Parameters<Admin["actions"]["find"]>[0], FindActionsParams>>,
  Assert<Equal<Awaited<ReturnType<Admin["actions"]["find"]>>, PaginatedResponse<Action>>>,
  Assert<Equal<ActionOrigin["type"], "storefront" | "manual" | "arky">>,
  Assert<Equal<Extract<ActionOrigin, { type: "storefront" }>, { type: "storefront"; session_id: string }>>,
  Assert<Equal<keyof FindActionKeysParams, "tenant_id" | "limit" | "cursor">>,
  Assert<Equal<Awaited<ReturnType<Admin["actions"]["findKeys"]>>, ActionKeys>>,
  Assert<Equal<keyof ActionKeys, "built_in" | "custom" | "cursor">>,
  Assert<Equal<keyof GetActionAnalyticsParams, "tenant_id" | "from" | "to" | "keys">>,
  Assert<Equal<Awaited<ReturnType<Admin["actions"]["getAnalytics"]>>, ActionAnalytics>>,
  Assert<Equal<keyof ActionAnalytics, "tenant_id" | "from" | "to" | "page_views" | "actions">>,
];
