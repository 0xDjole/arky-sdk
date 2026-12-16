import type { ApiConfig } from "../services/clientTypes";
import type { ClientFlowContext } from "../services/clientTypes";
import { runDurableCreate } from "../services/durableCreate";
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
  ShareRecordParams,
  UpdateCollectionParams,
  UpdateRecordParams,
} from "../types/content";
import type { CollectionFindParams, RecordFindParams } from "../types/lookup";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, tenantPath, tenantRecordPath } from "./paths";

function checkCollectionWrite(params: CreateCollectionParams | UpdateCollectionParams) {
  if ("embedding" in params) throw new TypeError("Configure embeddings on a named search index");
}

export const createCollectionApi = (apiConfig: ApiConfig) => ({
  find(params: CollectionFindParams, options?: RequestOptions): Promise<PaginatedResponse<Collection>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<Collection>>(
      tenantPath(space_id, "collections/query"),
      body,
      options,
    );
  },

  get(params: GetCollectionParams, options?: RequestOptions): Promise<Collection> {
    return apiConfig.httpClient.get<Collection>(tenantRecordPath(params.space_id, "collections", params.id), options);
  },

  getByKey(params: GetCollectionByKeyParams, options?: RequestOptions): Promise<Collection> {
    return apiConfig.httpClient.get<Collection>(tenantPath(params.space_id, `collections/by-key/${segment(params.key)}`), options);
  },

  findRecords(params: FindCollectionRecordPageParams, options?: RequestOptions): Promise<PaginatedResponse<ContentRecord>> {
    return apiConfig.httpClient.get<PaginatedResponse<ContentRecord>>(`${tenantRecordPath(params.space_id, "collections", params.id)}/records`, {
      ...options,
      params: { identity_id: params.identity_id, status: params.status, limit: params.limit, cursor: params.cursor },
    });
  },

  create(params: CreateCollectionParams, options?: RequestOptions): Promise<Collection> {
    requireId(params.id, "collection");
    checkCollectionWrite(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<Collection>(tenantPath(space_id, "collections"), body, options);
  },

  update(params: UpdateCollectionParams, options?: RequestOptions): Promise<Collection> {
    checkCollectionWrite(params);
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<Collection>(tenantRecordPath(space_id, "collections", id), body, options);
  },

  delete(params: DeleteCollectionParams, options?: RequestOptions): Promise<Collection> {
    return apiConfig.httpClient.delete<Collection>(tenantRecordPath(params.space_id, "collections", params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },

  getCleanup(params: GetCollectionCleanupParams, options?: RequestOptions): Promise<CollectionCleanup> {
    return apiConfig.httpClient.get<CollectionCleanup>(
      `${tenantRecordPath(params.space_id, "collections", params.id)}/cleanup`,
      options,
    );
  },
});

export interface RecordCreateFlowDeps {
  prepareSession?: (spaceId: string) => Promise<void>;
  flows?: Pick<ClientFlowContext, "pendingKey" | "appId">;
}

export const createRecordApi = (apiConfig: ApiConfig, flowDeps?: RecordCreateFlowDeps) => ({
  find(params: RecordFindParams, options?: RequestOptions): Promise<PaginatedResponse<ContentRecord>> {
    checkFlatQuery(params);
    const { space_id, collection_id, ...body } = params;
    const collectionId = requireId(collection_id, "collection");
    return apiConfig.httpClient.post<PaginatedResponse<ContentRecord>>(
      tenantPath(space_id, `collections/${segment(collectionId)}/records/query`),
      body,
      options,
    );
  },

  get(params: GetRecordParams, options?: RequestOptions): Promise<ContentRecord> {
    return apiConfig.httpClient.get<ContentRecord>(tenantRecordPath(params.space_id, "records", params.id), options);
  },

  getByKey(params: GetRecordByKeyParams, options?: RequestOptions): Promise<ContentRecord> {
    return apiConfig.httpClient.get<ContentRecord>(tenantPath(params.space_id, `records/by-key/${segment(params.key)}`), {
      ...options,
      params: { collection_id: requireId(params.collection_id, "collection") },
    });
  },

  async create(params: CreateRecordParams, options?: RequestOptions): Promise<ContentRecord> {
    if (flowDeps?.prepareSession) await flowDeps.prepareSession(params.space_id);
    const { space_id, ...rest } = params;
    const post = (id: string) =>
      apiConfig.httpClient.post<ContentRecord>(tenantPath(space_id, "records"), { ...rest, id }, options);
    if (params.id !== undefined) {
      requireId(params.id, "record");
      return post(params.id);
    }
    if (!flowDeps?.flows) {
      throw new TypeError("Creating a record requires an explicit id");
    }
    return runDurableCreate({
      key: flowDeps.flows.pendingKey("record", `${space_id}:${params.collection_id}:${params.key}`),
      label: "content record",
      input: {
        space_id,
        collection_id: params.collection_id,
        key: params.key,
        fields: params.fields,
        status: params.status ?? null,
        language: params.language ?? null,
      },
      appId: () => flowDeps.flows!.appId("record"),
      send: (id) => post(id),
      confirms: (created, id) => created.id === id,
    });
  },

  import(params: ImportRecordsParams, options?: RequestOptions): Promise<ImportRecordsResult> {
    for (const row of params.rows) requireId(row.id, "record");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<ImportRecordsResult>(tenantPath(space_id, "records/import"), body, options);
  },

  update(params: UpdateRecordParams, options?: RequestOptions): Promise<ContentRecord> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<ContentRecord>(tenantRecordPath(space_id, "records", id), body, options);
  },

  delete(params: DeleteRecordParams, options?: RequestOptions): Promise<DeletedResponse> {
    return apiConfig.httpClient.delete<DeletedResponse>(tenantRecordPath(params.space_id, "records", params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },

  print(params: PrintRecordParams, options?: RequestOptions): Promise<ContentRecord> {
    return apiConfig.httpClient.post<ContentRecord>(`${tenantRecordPath(params.space_id, "records", params.id)}/print`, undefined, options);
  },

  fileLink(params: RecordFileLinkParams, options?: RequestOptions): Promise<PrivateFileLink> {
    return apiConfig.httpClient.get<PrivateFileLink>(
      `${tenantRecordPath(params.space_id, "records", params.id)}/files/${segment(requireId(params.media_id, "media"))}`,
      { ...options, params: { variant: params.variant } },
    );
  },

  share(params: ShareRecordParams, options?: RequestOptions): Promise<ContentRecord> {
    return apiConfig.httpClient.post<ContentRecord>(
      `${tenantRecordPath(params.space_id, "records", requireId(params.record_id, "record"))}/share`,
      {
        target_tenant_id: requireId(params.target_tenant_id, "target tenant"),
        target_doctor_id: requireId(params.target_doctor_id, "target doctor"),
      },
      options,
    );
  },
});
