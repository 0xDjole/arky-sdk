import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type { Identity, UpdateIdentityProfileParams } from "../types/user";
import type {
  ApiToken,
  ApiTokenCreated,
  CreateApiTokenParams,
  DeleteApiTokenParams,
  FindApiTokensParams,
  FindSessionsParams,
  RevokeApiTokenParams,
  RevokeSessionParams,
  Session,
} from "../types/session";
import { requireId } from "../utils/ids";
import { segment } from "./paths";

const mePath = "/v1/members/me";
const tokensPath = `${mePath}/tokens`;

export const createIdentityMeApi = (apiConfig: ApiConfig) => ({
  getMe(options?: RequestOptions): Promise<Identity> {
    return apiConfig.httpClient.get<Identity>(mePath, options);
  },

  delete(options?: RequestOptions): Promise<Identity> {
    return apiConfig.httpClient.delete<Identity>(mePath, options);
  },

  updateProfile(params: UpdateIdentityProfileParams, options?: RequestOptions): Promise<Identity> {
    return apiConfig.httpClient.patch<Identity>(
      mePath,
      { blocks: params.blocks, expected_updated_at: params.expected_updated_at },
      options,
    );
  },

  session: {
    find(params: FindSessionsParams = {}, options?: RequestOptions): Promise<PaginatedResponse<Session>> {
      return apiConfig.httpClient.get<PaginatedResponse<Session>>(`${mePath}/sessions`, {
        ...options,
        params: { limit: params.limit, cursor: params.cursor },
      });
    },

    revoke(params: RevokeSessionParams, options?: RequestOptions): Promise<Session> {
      return apiConfig.httpClient.delete<Session>(`${mePath}/sessions/${segment(requireId(params.id, "session"))}`, options);
    },
  },

  token: {
    create(params: CreateApiTokenParams, options?: RequestOptions): Promise<ApiTokenCreated> {
      return apiConfig.httpClient.post<ApiTokenCreated>(
        tokensPath,
        {
          id: requireId(params.id, "API token"),
          name: params.name,
          scope: params.scope,
          expiry: params.expiry,
        },
        options,
      );
    },

    find(params: FindApiTokensParams = {}, options?: RequestOptions): Promise<PaginatedResponse<ApiToken>> {
      return apiConfig.httpClient.get<PaginatedResponse<ApiToken>>(tokensPath, { ...options, params });
    },

    revoke(params: RevokeApiTokenParams, options?: RequestOptions): Promise<ApiToken> {
      return apiConfig.httpClient.post<ApiToken>(
        `${tokensPath}/${segment(requireId(params.id, "API token"))}/revoke`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    delete(params: DeleteApiTokenParams, options?: RequestOptions): Promise<DeletedResponse> {
      return apiConfig.httpClient.delete<DeletedResponse>(`${tokensPath}/${segment(requireId(params.id, "API token"))}`, {
        ...options,
        params: { expected_updated_at: params.expected_updated_at },
      });
    },
  },
});
