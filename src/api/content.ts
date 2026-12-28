import type { ApiConfig, ClientWriteContext } from "../services/clientTypes";
import { runDurableCreate } from "../services/durableCreate";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type {
  AggregateCollectionRecordsParams,
  BackfillCollectionRetentionParams,
  BackfillCollectionRetentionResult,
  Collection,
  CollectionCleanup,
  CollectionRecord,
  CreateCollectionParams,
  CreateCollectionRecordParams,
  DeleteCollectionParams,
  DeleteCollectionRecordParams,
  FindCollectionRecordPageParams,
  FindLinkedCollectionRecordsParams,
  GetCollectionByKeyParams,
  GetCollectionCleanupParams,
  GetCollectionParams,
  GetCollectionRecordByKeyParams,
  GetCollectionRecordParams,
  ImportCollectionRecordsParams,
  ImportCollectionRecordsResult,
  LinkedCollectionRecords,
  PrintCollectionRecordParams,
  PrivateFileLink,
  RecordAggregateGroup,
  CollectionRecordFileLinkParams,
  UpdateCollectionParams,
  UpdateCollectionRecordParams,
} from "../types/content";
import type { CollectionFindParams, CollectionRecordFindParams } from "../types/lookup";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, spacePath, spaceRecordPath } from "./paths";

const LINKED_TARGETS_PER_REQUEST = 100;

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

  findRecords(params: FindCollectionRecordPageParams, options?: RequestOptions): Promise<PaginatedResponse<CollectionRecord>> {
    return apiConfig.httpClient.get<PaginatedResponse<CollectionRecord>>(`${spaceRecordPath(params.space_id, "collections", params.id)}/records`, {
      ...options,
      params: {
        identity_id: params.identity_id,
        identity_key: params.identity_key,
        status: params.status,
        limit: params.limit,
        cursor: params.cursor,
      },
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

  backfillRetention(
    params: BackfillCollectionRetentionParams,
    options?: RequestOptions,
  ): Promise<BackfillCollectionRetentionResult> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.post<BackfillCollectionRetentionResult>(
      `${spaceRecordPath(space_id, "collections", id)}/retention/backfill`,
      body,
      options,
    );
  },
});

export const createCollectionRecordApi = (apiConfig: ApiConfig, writeContext?: ClientWriteContext) => ({
  find(params: CollectionRecordFindParams, options?: RequestOptions): Promise<PaginatedResponse<CollectionRecord>> {
    checkFlatQuery(params);
    const { space_id, collection_id, ...body } = params;
    const collectionId = requireId(collection_id, "collection");
    return apiConfig.httpClient.post<PaginatedResponse<CollectionRecord>>(
      spacePath(space_id, `collections/${segment(collectionId)}/records/query`),
      body,
      options,
    );
  },

  aggregate(
    params: AggregateCollectionRecordsParams,
    options?: RequestOptions,
  ): Promise<PaginatedResponse<RecordAggregateGroup>> {
    checkFlatQuery(params);
    const { space_id, collection_id, ...body } = params;
    const collectionId = requireId(collection_id, "collection");
    return apiConfig.httpClient.post<PaginatedResponse<RecordAggregateGroup>>(
      spacePath(space_id, `collections/${segment(collectionId)}/records/aggregate`),
      body,
      options,
    );
  },

  async findLinked(params: FindLinkedCollectionRecordsParams, options?: RequestOptions): Promise<LinkedCollectionRecords[]> {
    const { space_id, collection_id, link_field_id } = params;
    const targetIds = [...new Set(params.target_ids.map((id) => requireId(id, "link target")))];
    const pages: string[][] = [];
    for (let start = 0; start < targetIds.length; start += LINKED_TARGETS_PER_REQUEST) {
      pages.push(targetIds.slice(start, start + LINKED_TARGETS_PER_REQUEST));
    }
    const answers = await Promise.all(
      pages.map((target_ids) =>
        apiConfig.httpClient.post<LinkedCollectionRecords[]>(
          spacePath(space_id, "collection-records/linked"),
          {
            collection_id: requireId(collection_id, "collection"),
            link_field_id: requireId(link_field_id, "link field"),
            target_ids,
          },
          options,
        ),
      ),
    );
    return answers.flat();
  },

  get(params: GetCollectionRecordParams, options?: RequestOptions): Promise<CollectionRecord> {
    return apiConfig.httpClient.get<CollectionRecord>(spaceRecordPath(params.space_id, "collection-records", params.id), options);
  },

  getByKey(params: GetCollectionRecordByKeyParams, options?: RequestOptions): Promise<CollectionRecord> {
    return apiConfig.httpClient.get<CollectionRecord>(spacePath(params.space_id, `collection-records/by-key/${segment(params.key)}`), {
      ...options,
      params: { collection_id: requireId(params.collection_id, "collection") },
    });
  },

  async create(params: CreateCollectionRecordParams, options?: RequestOptions): Promise<CollectionRecord> {
    await writeContext?.prepareSession?.(params.space_id);
    const { space_id, ...rest } = params;
    const post = (id: string) =>
      apiConfig.httpClient.post<CollectionRecord>(spacePath(space_id, "collection-records"), { ...rest, id }, options);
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

  import(params: ImportCollectionRecordsParams, options?: RequestOptions): Promise<ImportCollectionRecordsResult> {
    for (const row of params.rows) requireId(row.id, "record");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<ImportCollectionRecordsResult>(spacePath(space_id, "collection-records/import"), body, options);
  },

  update(params: UpdateCollectionRecordParams, options?: RequestOptions): Promise<CollectionRecord> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.patch<CollectionRecord>(spaceRecordPath(space_id, "collection-records", id), body, options);
  },

  delete(params: DeleteCollectionRecordParams, options?: RequestOptions): Promise<DeletedResponse> {
    return apiConfig.httpClient.delete<DeletedResponse>(spaceRecordPath(params.space_id, "collection-records", params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },

  print(params: PrintCollectionRecordParams, options?: RequestOptions): Promise<CollectionRecord> {
    return apiConfig.httpClient.post<CollectionRecord>(`${spaceRecordPath(params.space_id, "collection-records", params.id)}/print`, undefined, options);
  },

  fileLink(params: CollectionRecordFileLinkParams, options?: RequestOptions): Promise<PrivateFileLink> {
    return apiConfig.httpClient.get<PrivateFileLink>(
      `${spaceRecordPath(params.space_id, "collection-records", params.id)}/files/${segment(requireId(params.media_id, "media"))}`,
      { ...options, params: { variant: params.variant } },
    );
  },
});
