import type {
  AvailableIndex,
  AvailableIndexesParams,
  CatalogFindParams,
  CatalogItem,
  CatalogQueryParams,
  Collection,
  CollectionFindParams,
  CreateCollectionParams,
  CreateIndexParams,
  DeleteIndexParams,
  FindIndexesParams,
  GetIndexParams,
  IdentityDirectoryShare,
  IdentityRecordQueryParams,
  IndexEmbedding,
  IndexLanguage,
  IndexLink,
  IndexRequiredRecords,
  IndexSpaces,
  IndexStatus,
  IndexTarget,
  IndexType,
  IndexTypeName,
  Index,
  MeFindSpacesParams,
  PaginatedResponse,
  ProductQueryParams,
  CollectionRecordQueryParams,
  Space,
  UpdateCollectionParams,
  createArky,
  initialize,
  ProductSearchQueryParams,
} from "arky-sdk";

type Arky = ReturnType<typeof createArky>;
type Store = ReturnType<typeof initialize>;
type IndexApi = Arky["index"];
type CatalogItemSearch = Extract<IndexType, { type: "catalog_item_search" }>;
type IdentityRecordSearch = Extract<IndexType, { type: "identity_record_search" }>;
type BookingResourceSearch = Extract<IndexType, { type: "booking_resource_search" }>;
type NetworkBookingResourceSearch = Extract<IndexType, { type: "network_booking_resource_search" }>;
type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type OptionalField<T, K extends keyof T> = {} extends Pick<T, K> ? true : false;

declare const arky: Arky;
declare const store: Store;
const catalogPage: Promise<PaginatedResponse<CatalogItem>> = arky.commerce.catalog.find({
  space_id: "space",
  index: "storefront-eu",
  include_price: true,
  types: ["product"],
  limit: 10,
});
const storeCatalogPage: Promise<PaginatedResponse<CatalogItem>> = store.commerce.catalog.find({
  index: "storefront-eu",
  include_price: true,
  types: ["product"],
  limit: 10,
});
const collectionsPage: Promise<PaginatedResponse<Collection>> = arky.content.collection.find({
  space_id: "space",
  index: "collections",
  query: "blog",
  limit: 20,
});
const mySpacesPage: Promise<PaginatedResponse<Space>> = arky.me.findSpaces({
  index: "my-spaces",
  limit: 20,
});
void [catalogPage, storeCatalogPage, collectionsPage, mySpacesPage];

export type StaffLookups = [
  Assert<Missing<Arky, "query">>,
  Assert<Missing<Arky["me"], "query">>,
  Assert<Missing<Store, "query">>,
  Assert<Equal<Parameters<Arky["commerce"]["catalog"]["find"]>[0], CatalogFindParams>>,
  Assert<Equal<Parameters<Arky["content"]["collection"]["find"]>[0], CollectionFindParams>>,
  Assert<Equal<Parameters<Arky["me"]["findSpaces"]>[0], MeFindSpacesParams>>,
  Assert<Equal<keyof IndexApi, "create" | "find" | "get" | "delete" | "available">>,
  Assert<Equal<Parameters<IndexApi["create"]>[0], CreateIndexParams>>,
  Assert<Equal<Parameters<IndexApi["find"]>[0], FindIndexesParams>>,
  Assert<Equal<Parameters<IndexApi["get"]>[0], GetIndexParams>>,
  Assert<Equal<Parameters<IndexApi["delete"]>[0], DeleteIndexParams>>,
  Assert<Equal<Parameters<IndexApi["available"]>[0], AvailableIndexesParams>>,
  Assert<Equal<Awaited<ReturnType<IndexApi["create"]>>, Index>>,
  Assert<Equal<Awaited<ReturnType<IndexApi["get"]>>, Index>>,
  Assert<Equal<Awaited<ReturnType<IndexApi["find"]>>, PaginatedResponse<Index>>>,
  Assert<Equal<Awaited<ReturnType<IndexApi["available"]>>, AvailableIndex[]>>,
  Assert<Equal<Index["type"], IndexType>>,
  Assert<Missing<Index, "definition" | "embedding">>,
  Assert<Equal<AvailableIndex, { id: string; key: string; type: IndexTypeName }>>,
  Assert<Missing<Index, "replaces" | "source">>,
  Assert<Missing<Collection, "embedding">>,
  Assert<Missing<CreateCollectionParams, "embedding">>,
  Assert<Missing<UpdateCollectionParams, "embedding">>,
  Assert<Equal<CatalogItemSearch, {
    type: "catalog_item_search";
    sales_channel_id: string;
    market_id: string;
    tier: string;
    language: IndexLanguage;
    fields: string[];
    links: IndexLink[];
    embedding: IndexEmbedding;
  }>>,
  Assert<Equal<IdentityRecordSearch, {
    type: "identity_record_search";
    identity_scope: { type: "network" } | { type: "space" };
    identity_index_key: string;
    record_lookup_key: string;
  }>>,
  Assert<Equal<IdentityDirectoryShare, { space_id: string; allow_identity_records?: boolean }>>,
  Assert<Equal<BookingResourceSearch, { type: "booking_resource_search"; links: IndexLink[]; required: IndexRequiredRecords[]; embedding: IndexEmbedding }>>,
  Assert<Equal<NetworkBookingResourceSearch, { type: "network_booking_resource_search"; spaces: IndexSpaces; links: IndexLink[]; required: IndexRequiredRecords[]; embedding: IndexEmbedding }>>,
  Assert<Equal<IndexStatus["type"], "queued" | "building" | "ready" | "failed" | "removing">>,
  Assert<Missing<CatalogQueryParams, "sales_channel_id" | "market_id" | "tier" | "language" | "context">>,
  Assert<Missing<CollectionRecordQueryParams & ProductQueryParams, "context">>,
  Assert<Missing<IdentityRecordQueryParams, "context">>,
  Assert<Equal<Extract<IndexTarget, "catalog_items" | "identity_records" | "platform_spaces">, "catalog_items" | "identity_records" | "platform_spaces">>,
  Assert<OptionalField<CatalogFindParams, "limit">>,
  Assert<Equal<MeFindSpacesParams["sort_field"], "key" | undefined>>,
  Assert<Equal<ProductSearchQueryParams["status"], "active" | "draft" | "archived" | undefined>>,
  Assert<Equal<ProductSearchQueryParams["sort_field"], "key" | "status" | "created_at" | "updated_at" | undefined>>,
];
