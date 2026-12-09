import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type {
  Collection,
  CollectionCleanup,
  ContentRecord,
  CreateCollectionParams,
  CreateRecordParams,
  DeleteCollectionParams,
  DeleteRecordParams,
  FindCollectionRecordPageParams,
  FindCollectionsParams,
  FindRecordsParams,
  GetCollectionByKeyParams,
  GetCollectionCleanupParams,
  GetCollectionParams,
  GetRecordByKeyParams,
  GetRecordParams,
  ImportRecordsParams,
  ImportRecordsResult,
  PrintRecordParams,
  PrivateFileLink,
  RecordFileLinkParams,
  UpdateCollectionParams,
  UpdateRecordParams,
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

  findRecords(params: FindCollectionRecordPageParams, options?: RequestOptions): Promise<PaginatedResponse<ContentRecord>> {
    return apiConfig.httpClient.get<PaginatedResponse<ContentRecord>>(`${tenantRecordPath(params.tenant_id, "collections", params.id)}/records`, {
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

export const createRecordApi = (apiConfig: ApiConfig) => ({
  find(params: FindRecordsParams, options?: RequestOptions): Promise<PaginatedResponse<ContentRecord>> {
    const { tenant_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<ContentRecord>>(tenantPath(tenant_id, "records"), { ...options, params: query });
  },

  get(params: GetRecordParams, options?: RequestOptions): Promise<ContentRecord> {
    return apiConfig.httpClient.get<ContentRecord>(tenantRecordPath(params.tenant_id, "records", params.id), options);
  },

  getByKey(params: GetRecordByKeyParams, options?: RequestOptions): Promise<ContentRecord> {
    return apiConfig.httpClient.get<ContentRecord>(tenantPath(params.tenant_id, `records/by-key/${segment(params.key)}`), {
      ...options,
      params: { collection_id: params.collection_id },
    });
  },

  create(params: CreateRecordParams, options?: RequestOptions): Promise<ContentRecord> {
    requireId(params.id, "record");
    const { tenant_id, ...body } = params;
    return apiConfig.httpClient.post<ContentRecord>(tenantPath(tenant_id, "records"), body, options);
  },

  import(params: ImportRecordsParams, options?: RequestOptions): Promise<ImportRecordsResult> {
    for (const row of params.rows) requireId(row.id, "record");
    const { tenant_id, ...body } = params;
    return apiConfig.httpClient.post<ImportRecordsResult>(tenantPath(tenant_id, "records/import"), body, options);
  },

  update(params: UpdateRecordParams, options?: RequestOptions): Promise<ContentRecord> {
    const { tenant_id, id, ...body } = params;
    return apiConfig.httpClient.put<ContentRecord>(tenantRecordPath(tenant_id, "records", id), body, options);
  },

  delete(params: DeleteRecordParams, options?: RequestOptions): Promise<DeletedResponse> {
    return apiConfig.httpClient.delete<DeletedResponse>(tenantRecordPath(params.tenant_id, "records", params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },

  print(params: PrintRecordParams, options?: RequestOptions): Promise<ContentRecord> {
    return apiConfig.httpClient.post<ContentRecord>(`${tenantRecordPath(params.tenant_id, "records", params.id)}/print`, undefined, options);
  },

  fileLink(params: RecordFileLinkParams, options?: RequestOptions): Promise<PrivateFileLink> {
    return apiConfig.httpClient.get<PrivateFileLink>(
      `${tenantRecordPath(params.tenant_id, "records", params.id)}/files/${segment(requireId(params.media_id, "media"))}`,
      { ...options, params: { variant: params.variant } },
    );
  },
});
