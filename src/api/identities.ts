import type { ApiConfig } from "../services/clientTypes";
import type { HttpClient } from "../types/httpClient";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  AddIdentityChannelParams,
  BlockTenantIdentityParams,
  CreateIdentityParams,
  EraseIdentityParams,
  MergeIdentityParams,
  ExportIdentityParams,
  FindIdentitiesParams,
  FindIdentitySessionsParams,
  GetIdentityParams,
  GetIdentityFileParams,
  IdentityExport,
  IdentityRead,
  IdentityRecoveryCompleted,
  IdentityRecoveryStarted,
  IdentityStatusReview,
  IdentitySearchSnapshot,
  ImportIdentitiesParams,
  ImportIdentitiesPreviewResult,
  ImportIdentitiesResult,
  RemoveIdentityChannelParams,
  RevokeAllIdentitySessionsParams,
  RevokeIdentitySessionParams,
  StartIdentityRecoveryParams,
  UnblockTenantIdentityParams,
  UpdateIdentityParams,
  VerifyIdentityBirthDateParams,
  VerifyIdentityRecoveryParams,
} from "../types/user";
import type { PrivateFileLink } from "../types/content";
import type { Session } from "../types/session";
import { requireId } from "../utils/ids";
import { segment, tenantPath, tenantRecordPath } from "./paths";

const collection = "identities";

export const createIdentitiesApi = (apiConfig: ApiConfig) => {
  const identityPath = (tenantId: string, id: string) => tenantRecordPath(tenantId, collection, id);

  return {
    find(params: FindIdentitiesParams, options?: RequestOptions): Promise<PaginatedResponse<IdentitySearchSnapshot>> {
      const { tenant_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<IdentitySearchSnapshot>>(tenantPath(tenant_id, collection), {
        ...options,
        params: query,
      });
    },

    get(params: GetIdentityParams, options?: RequestOptions): Promise<IdentityRead> {
      return apiConfig.httpClient.get<IdentityRead>(identityPath(params.tenant_id, params.id), options);
    },

    create(params: CreateIdentityParams, options?: RequestOptions): Promise<IdentityRead> {
      requireId(params.id, "identity");
      const { tenant_id, ...body } = params;
      return apiConfig.httpClient.post<IdentityRead>(tenantPath(tenant_id, collection), body, options);
    },

    update(params: UpdateIdentityParams, options?: RequestOptions): Promise<IdentityRead> {
      const { tenant_id, id, ...body } = params;
      return apiConfig.httpClient.patch<IdentityRead>(identityPath(tenant_id, id), body, options);
    },

    erase(params: EraseIdentityParams, options?: RequestOptions): Promise<IdentityRead> {
      return apiConfig.httpClient.post<IdentityRead>(
        `${identityPath(params.tenant_id, params.id)}/erase`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    merge(params: MergeIdentityParams, options?: RequestOptions): Promise<IdentityRead> {
      return apiConfig.httpClient.post<IdentityRead>(
        `${identityPath(params.tenant_id, params.id)}/merge`,
        { source_identity_id: requireId(params.source_identity_id, "identity"), expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    block(params: BlockTenantIdentityParams, options?: RequestOptions): Promise<IdentityStatusReview> {
      return apiConfig.httpClient.post<IdentityStatusReview>(
        `${identityPath(params.tenant_id, params.identity_id)}/block`,
        { reason: params.reason },
        options,
      );
    },

    unblock(params: UnblockTenantIdentityParams, options?: RequestOptions): Promise<IdentityStatusReview> {
      return apiConfig.httpClient.post<IdentityStatusReview>(
        `${identityPath(params.tenant_id, params.identity_id)}/unblock`,
        undefined,
        options,
      );
    },

    startRecovery(params: StartIdentityRecoveryParams, options?: RequestOptions): Promise<IdentityRecoveryStarted> {
      return apiConfig.httpClient.post<IdentityRecoveryStarted>(
        `${identityPath(params.tenant_id, params.identity_id)}/recovery`,
        { recovery_id: requireId(params.id, "identity recovery"), action: params.action, channel: params.channel },
        options,
      );
    },

    getFile(params: GetIdentityFileParams, options?: RequestOptions): Promise<PrivateFileLink> {
      return apiConfig.httpClient.get<PrivateFileLink>(
        `${identityPath(params.tenant_id, params.identity_id)}/files/${segment(requireId(params.media_id, "media"))}`,
        { ...options, params: { variant: params.variant } },
      );
    },

    export(params: ExportIdentityParams, options?: RequestOptions): Promise<IdentityExport> {
      return apiConfig.httpClient.get<IdentityExport>(`${identityPath(params.tenant_id, params.id)}/export`, options);
    },

    addChannel(params: AddIdentityChannelParams, options?: RequestOptions): Promise<IdentityRead> {
      return apiConfig.httpClient.post<IdentityRead>(`${identityPath(params.tenant_id, params.identity_id)}/channels`, {
        expected_updated_at: params.expected_updated_at,
        contact: params.channel,
      }, options);
    },

    verifyBirthDate(params: VerifyIdentityBirthDateParams, options?: RequestOptions): Promise<IdentityRead> {
      return apiConfig.httpClient.put<IdentityRead>(
        `${identityPath(params.tenant_id, params.identity_id)}/birth-date`,
        { expected_updated_at: params.expected_updated_at, date: params.date },
        options,
      );
    },

    removeChannel(params: RemoveIdentityChannelParams, options?: RequestOptions): Promise<IdentityRead> {
      return apiConfig.httpClient.post<IdentityRead>(
        `${identityPath(params.tenant_id, params.identity_id)}/channels/remove`,
        { expected_updated_at: params.expected_updated_at, address: params.channel },
        options,
      );
    },

    import(params: ImportIdentitiesParams, options?: RequestOptions): Promise<ImportIdentitiesResult> {
      const { tenant_id, ...body } = params;
      return apiConfig.httpClient.post<ImportIdentitiesResult>(tenantPath(tenant_id, `${collection}/import`), body, options);
    },

    previewImport(params: ImportIdentitiesParams, options?: RequestOptions): Promise<ImportIdentitiesPreviewResult> {
      const { tenant_id, ...body } = params;
      return apiConfig.httpClient.post<ImportIdentitiesPreviewResult>(
        tenantPath(tenant_id, `${collection}/import/preview`),
        body,
        options,
      );
    },

    findSessions(params: FindIdentitySessionsParams, options?: RequestOptions): Promise<PaginatedResponse<Session>> {
      const { tenant_id, identity_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<Session>>(`${identityPath(tenant_id, identity_id)}/sessions`, {
        ...options,
        params: query,
      });
    },

    revokeSession(params: RevokeIdentitySessionParams, options?: RequestOptions): Promise<{ success: boolean }> {
      return apiConfig.httpClient.post<{ success: boolean }>(
        `${identityPath(params.tenant_id, params.identity_id)}/sessions/${segment(requireId(params.session_id, "session"))}/revoke`,
        undefined,
        options,
      );
    },

    revokeAllSessions(params: RevokeAllIdentitySessionsParams, options?: RequestOptions): Promise<{ success: boolean }> {
      return apiConfig.httpClient.post<{ success: boolean }>(
        `${identityPath(params.tenant_id, params.identity_id)}/sessions/revoke`,
        undefined,
        options,
      );
    },
  };
};

export const createIdentityRecoveryApi = (publicHttpClient: HttpClient) => ({
  verify(params: VerifyIdentityRecoveryParams, options?: RequestOptions): Promise<IdentityRecoveryCompleted> {
    return publicHttpClient.post<IdentityRecoveryCompleted>(
      tenantPath(params.tenant_id, "auth/recovery/verify"),
      { session_id: requireId(params.session_id, "recovery session"), code: params.code },
      options,
    );
  },
});
