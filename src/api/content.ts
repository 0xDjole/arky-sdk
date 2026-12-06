import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type {
  Collection,
  CollectionCleanup,
  CreateCollectionParams,
  CreateEntryParams,
  DeleteCollectionParams,
  DeleteEntryParams,
  Entry,
  EntryFileLinkParams,
  FindCollectionEntryPageParams,
  FindCollectionsParams,
  FindEntriesParams,
  GetCollectionByKeyParams,
  GetCollectionCleanupParams,
  GetCollectionParams,
  GetEntryByKeyParams,
  GetEntryParams,
  ImportEntriesParams,
  ImportEntriesResult,
  PrintEntryParams,
  PrivateFileLink,
  UpdateCollectionParams,
  UpdateEntryParams,
} from "../types/content";
import { requireId } from "../utils/ids";
import { segment, tenantPath, tenantRecordPath } from "./paths";

export const createCollectionApi = (apiConfig: ApiConfig) => ({
  find(params: FindCollectionsParams, options?: RequestOptions): Promise<PaginatedResponse<Collection>> {
    const { tenant_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<Collection>>(tenantPath(tenant_id, "collections"), {
      ...options,
      params: query,
    });
  },

  get(params: GetCollectionParams, options?: RequestOptions): Promise<Collection> {
    return apiConfig.httpClient.get<Collection>(tenantRecordPath(params.tenant_id, "collections", params.id), options);
  },

  getByKey(params: GetCollectionByKeyParams, options?: RequestOptions): Promise<Collection> {
    return apiConfig.httpClient.get<Collection>(tenantPath(params.tenant_id, `collections/by-key/${segment(params.key)}`), options);
  },

  findEntries(params: FindCollectionEntryPageParams, options?: RequestOptions): Promise<PaginatedResponse<Entry>> {
    return apiConfig.httpClient.get<PaginatedResponse<Entry>>(`${tenantRecordPath(params.tenant_id, "collections", params.id)}/entries`, {
      ...options,
      params: { identity_id: params.identity_id, status: params.status, limit: params.limit, cursor: params.cursor },
    });
  },

  create(params: CreateCollectionParams, options?: RequestOptions): Promise<Collection> {
    requireId(params.id, "collection");
    const { tenant_id, ...body } = params;
    return apiConfig.httpClient.post<Collection>(tenantPath(tenant_id, "collections"), body, options);
  },

  update(params: UpdateCollectionParams, options?: RequestOptions): Promise<Collection> {
    const { tenant_id, id, ...body } = params;
    return apiConfig.httpClient.put<Collection>(tenantRecordPath(tenant_id, "collections", id), body, options);
  },

  delete(params: DeleteCollectionParams, options?: RequestOptions): Promise<Collection> {
    return apiConfig.httpClient.delete<Collection>(tenantRecordPath(params.tenant_id, "collections", params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },

  getCleanup(params: GetCollectionCleanupParams, options?: RequestOptions): Promise<CollectionCleanup> {
    return apiConfig.httpClient.get<CollectionCleanup>(
      `${tenantRecordPath(params.tenant_id, "collections", params.id)}/cleanup`,
      options,
    );
  },
});

export const createEntryApi = (apiConfig: ApiConfig) => ({
  find(params: FindEntriesParams, options?: RequestOptions): Promise<PaginatedResponse<Entry>> {
    const { tenant_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<Entry>>(tenantPath(tenant_id, "entries"), { ...options, params: query });
  },

  get(params: GetEntryParams, options?: RequestOptions): Promise<Entry> {
    return apiConfig.httpClient.get<Entry>(tenantRecordPath(params.tenant_id, "entries", params.id), options);
  },

  getByKey(params: GetEntryByKeyParams, options?: RequestOptions): Promise<Entry> {
    return apiConfig.httpClient.get<Entry>(tenantPath(params.tenant_id, `entries/by-key/${segment(params.key)}`), {
      ...options,
      params: { collection_id: params.collection_id },
    });
  },

  create(params: CreateEntryParams, options?: RequestOptions): Promise<Entry> {
    requireId(params.id, "entry");
    const { tenant_id, ...body } = params;
    return apiConfig.httpClient.post<Entry>(tenantPath(tenant_id, "entries"), body, options);
  },

  import(params: ImportEntriesParams, options?: RequestOptions): Promise<ImportEntriesResult> {
    for (const row of params.rows) requireId(row.id, "entry");
    const { tenant_id, ...body } = params;
    return apiConfig.httpClient.post<ImportEntriesResult>(tenantPath(tenant_id, "entries/import"), body, options);
  },

  update(params: UpdateEntryParams, options?: RequestOptions): Promise<Entry> {
    const { tenant_id, id, ...body } = params;
    return apiConfig.httpClient.put<Entry>(tenantRecordPath(tenant_id, "entries", id), body, options);
  },

  delete(params: DeleteEntryParams, options?: RequestOptions): Promise<DeletedResponse> {
    return apiConfig.httpClient.delete<DeletedResponse>(tenantRecordPath(params.tenant_id, "entries", params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },

  print(params: PrintEntryParams, options?: RequestOptions): Promise<Entry> {
    return apiConfig.httpClient.post<Entry>(`${tenantRecordPath(params.tenant_id, "entries", params.id)}/print`, undefined, options);
  },

  fileLink(params: EntryFileLinkParams, options?: RequestOptions): Promise<PrivateFileLink> {
    return apiConfig.httpClient.get<PrivateFileLink>(
      `${tenantRecordPath(params.tenant_id, "entries", params.id)}/files/${segment(requireId(params.media_id, "media"))}`,
      { ...options, params: { variant: params.variant } },
    );
  },
});
