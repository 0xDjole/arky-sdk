import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  AddIdentityChannelParams,
  CreateIdentityParams,
  EraseIdentityParams,
  MergeIdentityParams,
  ExportIdentityParams,
  FindIdentitiesParams,
  FindIdentitySessionsParams,
  GetIdentityParams,
  IdentityExport,
  IdentityRead,
  IdentitySearchSnapshot,
  ImportIdentitiesParams,
  ImportIdentitiesPreviewResult,
  ImportIdentitiesResult,
  RemoveIdentityChannelParams,
  RevokeAllIdentitySessionsParams,
  RevokeIdentitySessionParams,
  UpdateIdentityParams,
} from "../types/user";
import type { Session } from "../types/session";
import { requireId } from "../utils/ids";
import { segment, tenantPath, tenantRecordPath } from "./paths";

const collection = "users";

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
        { target_identity_id: requireId(params.target_identity_id, "identity"), expected_updated_at: params.expected_updated_at },
        options,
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
