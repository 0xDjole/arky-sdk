import type { createClient } from "arky-sdk/client";
import type { initialize } from "arky-sdk";
import type {
  ClientFindRecordsParams,
  ClientRecord,
  PaginatedResponse,
} from "arky-sdk";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = Extract<K, keyof T> extends never ? true : false;
type ClientRecords = ReturnType<typeof createClient>["content"]["record"];
type TenantRecords = ReturnType<typeof initialize>["content"]["record"];

export type PortalReadContracts = [
  Assert<Equal<keyof ClientRecord, "id" | "tenant_id" | "collection_id" | "key" | "fields" | "schema" | "status" | "created_at" | "updated_at">>,
  Assert<Missing<ClientRecord, "identity_id" | "source" | "email_contact" | "stage_history" | "snapshot">>,
  Assert<Equal<Awaited<ReturnType<ClientRecords["find"]>>, PaginatedResponse<ClientRecord>>>,
  Assert<Equal<Awaited<ReturnType<TenantRecords["find"]>>, PaginatedResponse<ClientRecord>>>,
  Assert<Equal<Parameters<ClientRecords["find"]>[0], ClientFindRecordsParams>>,
];
