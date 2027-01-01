import type { ApiConfig } from "../services/clientTypes";
import type { HttpClient } from "../types/httpClient";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type { PrivateFileLink } from "../types/content";
import type { Session } from "../types/session";
import type { IdentityFindParams, IdentityRecordMatch, IdentityRecordsFindParams } from "../types/lookup";
import type {
  AddIdentityChannelParams,
  BlockSpaceIdentityParams,
  CreateIdentityParams,
  EraseIdentityParams,
  ExportIdentityParams,
  FindIdentitySessionsParams,
  GetIdentityByKeyParams,
  GetIdentityFileParams,
  GetIdentityParams,
  IdentityExport,
  IdentityRead,
  IdentityRecoveryCompleted,
  IdentityRecoveryStarted,
  IdentitySearchSnapshot,
  IdentityStatusReview,
  ImportIdentitiesParams,
  ImportIdentitiesPreviewResult,
  ImportIdentitiesResult,
  MergeIdentityParams,
  RemoveIdentityChannelParams,
  RevokeAllIdentitySessionsParams,
  RevokeIdentitySessionParams,
  StartIdentityRecoveryParams,
  UnblockSpaceIdentityParams,
  UpdateIdentityParams,
  VerifyIdentityRecoveryParams,
} from "../types/user";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, spacePath, spaceRecordPath } from "./paths";

const collection = "identities";

export const createIdentitiesApi = (apiConfig: ApiConfig) => {
  const identityPath = (spaceId: string, id: string) => spaceRecordPath(spaceId, collection, id);

  return {
    find(params: IdentityFindParams, options?: RequestOptions): Promise<PaginatedResponse<IdentitySearchSnapshot>> {
      checkFlatQuery(params);
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<PaginatedResponse<IdentitySearchSnapshot>>(
        spacePath(space_id, `${collection}/query`),
        body,
        options,
      );
    },

    findRecords(
      params: IdentityRecordsFindParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<IdentityRecordMatch>> {
      checkFlatQuery(params);
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<PaginatedResponse<IdentityRecordMatch>>(
        spacePath(space_id, "identities/records/query"),
        body,
        options,
      );
    },

    get(params: GetIdentityParams, options?: RequestOptions): Promise<IdentityRead> {
      return apiConfig.httpClient.get<IdentityRead>(identityPath(params.space_id, params.id), options);
    },

    getByKey(params: GetIdentityByKeyParams, options?: RequestOptions): Promise<IdentityRead> {
      return apiConfig.httpClient.get<IdentityRead>(
        spacePath(params.space_id, `${collection}/by-key/${segment(params.key)}`),
        options,
      );
    },

    create(params: CreateIdentityParams, options?: RequestOptions): Promise<IdentityRead> {
      requireId(params.id, "identity");
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<IdentityRead>(spacePath(space_id, collection), body, options);
    },

    update(params: UpdateIdentityParams, options?: RequestOptions): Promise<IdentityRead> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.put<IdentityRead>(identityPath(space_id, id), body, options);
    },

    erase(params: EraseIdentityParams, options?: RequestOptions): Promise<IdentityRead> {
      return apiConfig.httpClient.post<IdentityRead>(
        `${identityPath(params.space_id, params.id)}/erase`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    merge(params: MergeIdentityParams, options?: RequestOptions): Promise<IdentityRead> {
      return apiConfig.httpClient.post<IdentityRead>(
        `${identityPath(params.space_id, params.id)}/merge`,
        { source_identity_id: requireId(params.source_identity_id, "identity"), expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    suspend(params: BlockSpaceIdentityParams, options?: RequestOptions): Promise<IdentityStatusReview> {
      return apiConfig.httpClient.post<IdentityStatusReview>(
        `${identityPath(params.space_id, params.identity_id)}/suspend`,
        { reason: params.reason },
        options,
      );
    },

    unsuspend(params: UnblockSpaceIdentityParams, options?: RequestOptions): Promise<IdentityStatusReview> {
      return apiConfig.httpClient.post<IdentityStatusReview>(
        `${identityPath(params.space_id, params.identity_id)}/unsuspend`,
        undefined,
        options,
      );
    },

    startRecovery(params: StartIdentityRecoveryParams, options?: RequestOptions): Promise<IdentityRecoveryStarted> {
      return apiConfig.httpClient.post<IdentityRecoveryStarted>(
        `${identityPath(params.space_id, params.identity_id)}/recovery`,
        {
          session_id: requireId(params.session_id, "recovery session"),
          action: params.action,
          channel: params.channel,
        },
        options,
      );
    },

    getFile(params: GetIdentityFileParams, options?: RequestOptions): Promise<PrivateFileLink> {
      return apiConfig.httpClient.get<PrivateFileLink>(
        `${identityPath(params.space_id, params.identity_id)}/files/${segment(requireId(params.media_id, "media"))}`,
        { ...options, params: { variant: params.variant } },
      );
    },

    export(params: ExportIdentityParams, options?: RequestOptions): Promise<IdentityExport> {
      return apiConfig.httpClient.get<IdentityExport>(
        `${identityPath(params.space_id, params.id)}/export`,
        {
          ...options,
          params: {
            section: params.section,
            limit: params.limit,
            cursor: params.cursor,
          },
        },
      );
    },

    addChannel(params: AddIdentityChannelParams, options?: RequestOptions): Promise<IdentityRead> {
      return apiConfig.httpClient.post<IdentityRead>(`${identityPath(params.space_id, params.identity_id)}/channels`, {
        expected_updated_at: params.expected_updated_at,
        channel: params.channel,
      }, options);
    },

    removeChannel(params: RemoveIdentityChannelParams, options?: RequestOptions): Promise<IdentityRead> {
      return apiConfig.httpClient.post<IdentityRead>(
        `${identityPath(params.space_id, params.identity_id)}/channels/remove`,
        { expected_updated_at: params.expected_updated_at, channel: params.channel },
        options,
      );
    },

    import(params: ImportIdentitiesParams, options?: RequestOptions): Promise<ImportIdentitiesResult> {
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<ImportIdentitiesResult>(spacePath(space_id, `${collection}/import`), body, options);
    },

    previewImport(params: ImportIdentitiesParams, options?: RequestOptions): Promise<ImportIdentitiesPreviewResult> {
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<ImportIdentitiesPreviewResult>(
        spacePath(space_id, `${collection}/import/preview`),
        body,
        options,
      );
    },

    findSessions(params: FindIdentitySessionsParams, options?: RequestOptions): Promise<PaginatedResponse<Session>> {
      const { space_id, identity_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<Session>>(`${identityPath(space_id, identity_id)}/sessions`, {
        ...options,
        params: query,
      });
    },

    revokeSession(params: RevokeIdentitySessionParams, options?: RequestOptions): Promise<{ success: boolean }> {
      return apiConfig.httpClient.post<{ success: boolean }>(
        `${identityPath(params.space_id, params.identity_id)}/sessions/${segment(requireId(params.session_id, "session"))}/revoke`,
        undefined,
        options,
      );
    },

    revokeAllSessions(params: RevokeAllIdentitySessionsParams, options?: RequestOptions): Promise<{ success: boolean }> {
      return apiConfig.httpClient.post<{ success: boolean }>(
        `${identityPath(params.space_id, params.identity_id)}/sessions/revoke`,
        undefined,
        options,
      );
    },
  };
};

export const createIdentityRecoveryApi = (publicHttpClient: HttpClient) => ({
  verify(params: VerifyIdentityRecoveryParams, options?: RequestOptions): Promise<IdentityRecoveryCompleted> {
    return publicHttpClient.post<IdentityRecoveryCompleted>(
      spacePath(params.space_id, "auth/recovery/verify"),
      { session_id: requireId(params.session_id, "recovery session"), code: params.code },
      options,
    );
  },
});
