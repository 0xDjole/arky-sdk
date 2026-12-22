import type { ApiConfig, ClientWriteContext } from "../services/clientTypes";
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
  UpdateCollectionParams,
  UpdateRecordParams,
} from "../types/content";
import type { CollectionFindParams, RecordFindParams } from "../types/lookup";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, spacePath, spaceRecordPath } from "./paths";

function checkCollectionWrite(params: CreateCollectionParams | UpdateCollectionParams) {
  if ("embedding" in params) throw new TypeError("Configure embeddings on a named search index");
}

export const createCollectionApi = (apiConfig: ApiConfig) => ({
  find(params: CollectionFindParams, options?: RequestOptions): Promise<PaginatedResponse<Collection>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<Collection>>(
      spacePath(space_id, "collections/query"),
      body,
      options,
    );
  },

  get(params: GetCollectionParams, options?: RequestOptions): Promise<Collection> {
    return apiConfig.httpClient.get<Collection>(spaceRecordPath(params.space_id, "collections", params.id), options);
  },

  getByKey(params: GetCollectionByKeyParams, options?: RequestOptions): Promise<Collection> {
    return apiConfig.httpClient.get<Collection>(spacePath(params.space_id, `collections/by-key/${segment(params.key)}`), options);
  },

  findRecords(params: FindCollectionRecordPageParams, options?: RequestOptions): Promise<PaginatedResponse<ContentRecord>> {
    return apiConfig.httpClient.get<PaginatedResponse<ContentRecord>>(`${spaceRecordPath(params.space_id, "collections", params.id)}/records`, {
      ...options,
      params: { identity_id: params.identity_id, status: params.status, limit: params.limit, cursor: params.cursor },
    });
  },

  create(params: CreateCollectionParams, options?: RequestOptions): Promise<Collection> {
    requireId(params.id, "collection");
    checkCollectionWrite(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<Collection>(spacePath(space_id, "collections"), body, options);
  },

  update(params: UpdateCollectionParams, options?: RequestOptions): Promise<Collection> {
    checkCollectionWrite(params);
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<Collection>(spaceRecordPath(space_id, "collections", id), body, options);
  },

  delete(params: DeleteCollectionParams, options?: RequestOptions): Promise<Collection> {
    return apiConfig.httpClient.delete<Collection>(spaceRecordPath(params.space_id, "collections", params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },

  getCleanup(params: GetCollectionCleanupParams, options?: RequestOptions): Promise<CollectionCleanup> {
    return apiConfig.httpClient.get<CollectionCleanup>(
      `${spaceRecordPath(params.space_id, "collections", params.id)}/cleanup`,
      options,
    );
  },
});

export const createRecordApi = (apiConfig: ApiConfig, writeContext?: ClientWriteContext) => ({
  find(params: RecordFindParams, options?: RequestOptions): Promise<PaginatedResponse<ContentRecord>> {
    checkFlatQuery(params);
    const { space_id, collection_id, ...body } = params;
    const collectionId = requireId(collection_id, "collection");
    return apiConfig.httpClient.post<PaginatedResponse<ContentRecord>>(
      spacePath(space_id, `collections/${segment(collectionId)}/records/query`),
      body,
      options,
    );
  },

  get(params: GetRecordParams, options?: RequestOptions): Promise<ContentRecord> {
    return apiConfig.httpClient.get<ContentRecord>(spaceRecordPath(params.space_id, "records", params.id), options);
  },

  getByKey(params: GetRecordByKeyParams, options?: RequestOptions): Promise<ContentRecord> {
    return apiConfig.httpClient.get<ContentRecord>(spacePath(params.space_id, `records/by-key/${segment(params.key)}`), {
      ...options,
      params: { collection_id: requireId(params.collection_id, "collection") },
    });
  },

  async create(params: CreateRecordParams, options?: RequestOptions): Promise<ContentRecord> {
    await writeContext?.prepareSession?.(params.space_id);
    const { space_id, ...rest } = params;
    const post = (id: string) =>
      apiConfig.httpClient.post<ContentRecord>(spacePath(space_id, "records"), { ...rest, id }, options);
    if (params.id !== undefined) {
      requireId(params.id, "record");
      return post(params.id);
    }
    const flows = writeContext?.flows;
    if (!flows) {
      throw new TypeError("Creating a record requires an explicit id");
    }
    return runDurableCreate({
      key: flows.pendingKey("record", `${space_id}:${params.collection_id}:${params.key}`),
      label: "content record",
      input: {
        space_id,
        collection_id: params.collection_id,
        key: params.key,
        fields: params.fields,
        status: params.status ?? null,
        language: params.language ?? null,
      },
      appId: () => flows.appId("record"),
      send: (id) => post(id),
      confirms: (created, id) => created.id === id,
    });
  },

  import(params: ImportRecordsParams, options?: RequestOptions): Promise<ImportRecordsResult> {
    for (const row of params.rows) requireId(row.id, "record");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<ImportRecordsResult>(spacePath(space_id, "records/import"), body, options);
  },

  update(params: UpdateRecordParams, options?: RequestOptions): Promise<ContentRecord> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<ContentRecord>(spaceRecordPath(space_id, "records", id), body, options);
  },

  delete(params: DeleteRecordParams, options?: RequestOptions): Promise<DeletedResponse> {
    return apiConfig.httpClient.delete<DeletedResponse>(spaceRecordPath(params.space_id, "records", params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },

  print(params: PrintRecordParams, options?: RequestOptions): Promise<ContentRecord> {
    return apiConfig.httpClient.post<ContentRecord>(`${spaceRecordPath(params.space_id, "records", params.id)}/print`, undefined, options);
  },

  fileLink(params: RecordFileLinkParams, options?: RequestOptions): Promise<PrivateFileLink> {
    return apiConfig.httpClient.get<PrivateFileLink>(
      `${spaceRecordPath(params.space_id, "records", params.id)}/files/${segment(requireId(params.media_id, "media"))}`,
      { ...options, params: { variant: params.variant } },
    );
  },

});
