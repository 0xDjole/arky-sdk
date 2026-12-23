import type { createArky, initialize } from "arky-sdk";
import type { CollectionRecord, LinkedCollectionRecords, PaginatedResponse, CollectionAction } from "arky-sdk";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = Extract<K, keyof T> extends never ? true : false;
type OptionalField<T, K extends keyof T> = {} extends Pick<T, K> ? true : false;
type Arky = ReturnType<typeof createArky>;
type Store = ReturnType<typeof initialize>;
type ArkyRecords = Arky["content"]["collectionRecord"];
type StoreRecords = Store["content"]["collectionRecord"];
declare const arkyFind: ArkyRecords["find"];
declare const storeFind: StoreRecords["find"];
declare const arkyFindLinked: ArkyRecords["findLinked"];
declare const storeFindLinked: StoreRecords["findLinked"];

export type PortalReadContracts = [
  Assert<Equal<keyof CollectionRecord, "id" | "space_id" | "collection_id" | "key" | "fields" | "status" | "created_at" | "updated_at" | "validation_errors" | "access">>,
  Assert<OptionalField<CollectionRecord, "validation_errors">>,
  Assert<Equal<CollectionRecord["access"], CollectionAction>>,
  Assert<Missing<CollectionRecord, "identity_id" | "source" | "email_contact" | "stage_history" | "snapshot">>,
  Assert<Missing<ArkyRecords, "query">>,
  Assert<Missing<StoreRecords, "query">>,
  Assert<Equal<Awaited<ReturnType<typeof arkyFind>>, PaginatedResponse<CollectionRecord>>>,
  Assert<Equal<Awaited<ReturnType<typeof storeFind>>, PaginatedResponse<CollectionRecord>>>,
  Assert<Equal<Awaited<ReturnType<typeof arkyFindLinked>>, LinkedCollectionRecords[]>>,
  Assert<Equal<Awaited<ReturnType<typeof storeFindLinked>>, LinkedCollectionRecords[]>>,
  Assert<Equal<LinkedCollectionRecords, { target_id: string; records: CollectionRecord[] }>>,
];
