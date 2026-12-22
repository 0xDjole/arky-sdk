import type {
  createArky,
  ActionOrigin,
  GetActionAnalyticsParams,
} from "arky-sdk";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type Arky = ReturnType<typeof createArky>;

export type ActionDiscoveryContracts = [
  Assert<"find" extends keyof Arky["actions"] ? true : false>,
  Assert<Equal<ActionOrigin["type"], "client" | "space" | "platform">>,
  Assert<Equal<Extract<ActionOrigin, { type: "client" }>, { type: "client"; session_id: string }>>,
  Assert<Equal<keyof GetActionAnalyticsParams, "space_id" | "from" | "to" | "keys">>,
  Assert<Equal<Awaited<ReturnType<Arky["actions"]["getAnalytics"]>>, import("arky-sdk").ActionAnalytics>>,
  Assert<Equal<keyof import("arky-sdk").ActionAnalytics, "space_id" | "from" | "to" | "page_views" | "actions">>,
];
