import type { createArky, initialize } from "arky-sdk";
import type { ContentRecord, PaginatedResponse, RecordQueryParams } from "arky-sdk";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = Extract<K, keyof T> extends never ? true : false;
type OptionalField<T, K extends keyof T> = {} extends Pick<T, K> ? true : false;
type Arky = ReturnType<typeof createArky>;
type Store = ReturnType<typeof initialize>;
type ArkyRecords = Arky["content"]["record"];
type StoreRecords = Store["content"]["record"];
declare const arkyFind: ArkyRecords["find"];
declare const storeFind: StoreRecords["find"];

export type PortalReadContracts = [
  Assert<Equal<keyof ContentRecord, "id" | "space_id" | "collection_id" | "key" | "fields" | "schema" | "status" | "created_at" | "updated_at" | "validation_errors" | "access">>,
  Assert<OptionalField<ContentRecord, "validation_errors">>,
  Assert<OptionalField<ContentRecord, "access">>,
  Assert<Missing<ContentRecord, "identity_id" | "source" | "email_contact" | "stage_history" | "snapshot">>,
  Assert<Missing<ArkyRecords, "query">>,
  Assert<Missing<StoreRecords, "query">>,
  Assert<Equal<Awaited<ReturnType<typeof arkyFind>>, PaginatedResponse<ContentRecord>>>,
  Assert<Equal<Awaited<ReturnType<typeof storeFind>>, PaginatedResponse<ContentRecord>>>,
];
