import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  FindSpaceChildrenParams,
  GetSpaceChildByKeyParams,
  GetSpaceListingParams,
  GetSpaceSetupParams,
  ResolveSpaceParams,
  SpaceListing,
  SpaceSetup,
} from "../types/client";
import type {
  ActivateSpaceDomainParams,
  AddSpaceDomainParams,
  ArchiveSpaceParams,
  CreateSpaceParams,
  FindTestSpacesByLiveSpacesParams,
  FindTestSpacesParams,
  GetSpaceParams,
  GetSpacePlanParams,
  GetSpaceUsageParams,
  RemoveSpaceDomainParams,
  RequestSpaceDeletionParams,
  ResumeSpaceParams,
  SetDomainSubdomainsParams,
  Space,
  SpaceChildrenFindParams,
  SpaceRead,
  SuspendSpaceParams,
  SpacePlan,
  SpaceUsageSummary,
  UpdateSpaceParams,
  VerifySpaceDomainParams,
} from "../types/space";
import type {
  AcceptSpaceInviteParams,
  ChangeSpaceIdentityAccessStatusParams,
  DeleteSpaceIdentityAccessParams,
  FindSpaceIdentityDirectoryParams,
  FindSpaceIdentitySessionsParams,
  GetOwnSpaceIdentityAccessParams,
  GetSpaceIdentityAccessParams,
  IdentityProfile,
  InviteSpaceIdentityAccessParams,
  ListedSpaceIdentityAccess,
  ResendSpaceIdentityAccessInviteParams,
  RevokeSpaceIdentitySessionParams,
  SpaceIdentityAccess,
  SpaceIdentityAccessWithSpace,
  UpdateSpaceIdentityAccessParams,
} from "../types/access";
import type { AuditLog, AuditLogFindParams } from "../types/auditLog";
import type { GetVerificationActivityParams, Session, VerificationActivity } from "../types/session";
import { requireSpaceId } from "../utils/spaceTarget";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, spacePath } from "./paths";

export const createAuditLogApi = (apiConfig: ApiConfig) => ({
  find(params: AuditLogFindParams, options?: RequestOptions): Promise<PaginatedResponse<AuditLog>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<AuditLog>>(spacePath(space_id, "audit-logs/query"), body, options);
  },
});

function childrenByIds(apiConfig: ApiConfig, params: FindSpaceChildrenParams, options?: RequestOptions): Promise<SpaceListing[]> {
  const ids = params.ids.map((id) => requireSpaceId(id));
  if (!ids.length) return Promise.resolve([]);
  return apiConfig.httpClient
    .get<PaginatedResponse<SpaceListing>>(spacePath(params.space_id, "children"), {
      ...options,
      params: { ids },
    })
    .then((page) => page.items);
}

export const createSpaceApi = (apiConfig: ApiConfig) => ({
  resolve(params: ResolveSpaceParams, options?: RequestOptions): Promise<SpaceListing> {
    const domain = params.domain.trim();
    if (!domain) throw new TypeError("Resolving a space needs its domain");
    return apiConfig.httpClient.get<SpaceListing>("/v1/resolve", { ...options, params: { domain } });
  },

  setup(params: GetSpaceSetupParams, options?: RequestOptions): Promise<SpaceSetup> {
    return apiConfig.httpClient.get<SpaceSetup>(spacePath(params.space_id, "setup"), options);
  },

  listing(params: GetSpaceListingParams, options?: RequestOptions): Promise<SpaceListing> {
    return apiConfig.httpClient.get<SpaceListing>(spacePath(params.space_id, "listing"), options);
  },

  children(params: FindSpaceChildrenParams, options?: RequestOptions): Promise<SpaceListing[]> {
    return childrenByIds(apiConfig, params, options);
  },

  findChildrenByIds(params: FindSpaceChildrenParams, options?: RequestOptions): Promise<SpaceListing[]> {
    return childrenByIds(apiConfig, params, options);
  },

  findChildren(params: SpaceChildrenFindParams, options?: RequestOptions): Promise<PaginatedResponse<SpaceListing>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<SpaceListing>>(
      spacePath(space_id, "children/query"),
      body,
      options,
    );
  },

  getChildByKey(params: GetSpaceChildByKeyParams, options?: RequestOptions): Promise<SpaceListing> {
    const key = params.key.trim();
    if (!key) throw new TypeError("Reading a child space by key needs its key");
    return apiConfig.httpClient.get<SpaceListing>(
      spacePath(params.space_id, `children/by-key/${segment(key)}`),
      options,
    );
  },

  create(params: CreateSpaceParams, options?: RequestOptions): Promise<Space> {
    requireId(params.id, "space");
    return apiConfig.httpClient.post<Space>("/v1/spaces", params, options);
  },

  update(params: UpdateSpaceParams, options?: RequestOptions): Promise<Space> {
    const { id, ...body } = params;
    return apiConfig.httpClient.put<Space>(`/v1/spaces/${requireSpaceId(id)}`, body, options);
  },

  get(params: GetSpaceParams, options?: RequestOptions): Promise<SpaceRead> {
    return apiConfig.httpClient.get<SpaceRead>(`/v1/spaces/${requireSpaceId(params.id)}`, options);
  },


  archive(params: ArchiveSpaceParams, options?: RequestOptions): Promise<Space> {
    return apiConfig.httpClient.post<Space>(
      spacePath(params.space_id, "archive"),
      { expected_updated_at: params.expected_updated_at },
      options,
    );
  },

  getVerificationActivity(params: GetVerificationActivityParams, options?: RequestOptions): Promise<VerificationActivity> {
    const query = "request_id" in params
      ? { request_id: requireId(params.request_id, "request") }
      : { outgoing_message_id: requireId(params.outgoing_message_id, "outgoing message") };
    return apiConfig.httpClient.get<VerificationActivity>(spacePath(params.space_id, "verification-activity"), {
      ...options,
      params: query,
    });
  },

  suspend(params: SuspendSpaceParams, options?: RequestOptions): Promise<Space> {
    return apiConfig.httpClient.post<Space>(
      spacePath(params.space_id, "suspend"),
      { expected_updated_at: params.expected_updated_at, reason: params.reason },
      options,
    );
  },

  resume(params: ResumeSpaceParams, options?: RequestOptions): Promise<Space> {
    return apiConfig.httpClient.post<Space>(
      spacePath(params.space_id, "resume"),
      { expected_updated_at: params.expected_updated_at },
      options,
    );
  },

  requestDeletion(params: RequestSpaceDeletionParams, options?: RequestOptions): Promise<Space> {
    return apiConfig.httpClient.post<Space>(
      `/v1/spaces/${requireSpaceId(params.id)}/deletion`,
      {
        confirmation: params.confirmation,
        expected_updated_at: params.expected_updated_at,
        ...(params.acknowledge_open_disputes !== undefined
          ? { acknowledge_open_disputes: params.acknowledge_open_disputes }
          : {}),
      },
      options,
    );
  },

  testSpaces: {
    find(params: FindTestSpacesParams, options?: RequestOptions): Promise<PaginatedResponse<Space>> {
      const { space_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<Space>>(spacePath(space_id, "test-spaces"), { ...options, params: query });
    },

    findByLiveSpaces(params: FindTestSpacesByLiveSpacesParams, options?: RequestOptions): Promise<PaginatedResponse<Space>> {
      return apiConfig.httpClient.get<PaginatedResponse<Space>>("/v1/spaces/test-spaces", {
        ...options,
        params: { live_space_ids: params.live_space_ids, limit: params.limit, cursor: params.cursor },
      });
    },
  },


  domains: {
    add(params: AddSpaceDomainParams, options?: RequestOptions): Promise<Space> {
      return apiConfig.httpClient.post<Space>(
        spacePath(params.space_id, "domains"),
        { domain: params.domain, expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    verify(params: VerifySpaceDomainParams, options?: RequestOptions): Promise<Space> {
      return apiConfig.httpClient.post<Space>(spacePath(params.space_id, `domains/${segment(params.domain)}/verify`), undefined, options);
    },

    activate(params: ActivateSpaceDomainParams, options?: RequestOptions): Promise<Space> {
      return apiConfig.httpClient.post<Space>(
        spacePath(params.space_id, `domains/${segment(params.domain)}/activate`),
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    remove(params: RemoveSpaceDomainParams, options?: RequestOptions): Promise<Space> {
      return apiConfig.httpClient.delete<Space>(spacePath(params.space_id, `domains/${segment(params.domain)}`), {
        ...options,
        params: { expected_updated_at: params.expected_updated_at },
      });
    },

    setSubdomains(params: SetDomainSubdomainsParams, options?: RequestOptions): Promise<Space> {
      return apiConfig.httpClient.put<Space>(
        spacePath(params.space_id, `domains/${segment(params.domain)}/subdomains`),
        { expected_updated_at: params.expected_updated_at, subdomains: params.subdomains },
        options,
      );
    },
  },

  usage: {
    get(params: GetSpaceUsageParams, options?: RequestOptions): Promise<SpaceUsageSummary> {
      return apiConfig.httpClient.get<SpaceUsageSummary>(spacePath(params.space_id, "usage"), options);
    },
  },

  plan: {
    get(params: GetSpacePlanParams, options?: RequestOptions): Promise<SpacePlan | null> {
      return apiConfig.httpClient.get<SpacePlan | null>(spacePath(params.space_id, "plan"), options);
    },
  },

  identityAccess: {
    invite(params: InviteSpaceIdentityAccessParams, options?: RequestOptions): Promise<SpaceIdentityAccess> {
      return apiConfig.httpClient.post<SpaceIdentityAccess>(
        spacePath(params.space_id, "identity-access"),
        { id: requireId(params.id, "identity access"), invite: params.invite, access_ids: params.access_ids },
        options,
      );
    },

    resendInvite(params: ResendSpaceIdentityAccessInviteParams, options?: RequestOptions): Promise<boolean> {
      return apiConfig.httpClient.post<boolean>(
        spacePath(params.space_id, `identity-access/${segment(requireId(params.id, "identity access"))}/invitation`),
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    findDirectory(
      params: FindSpaceIdentityDirectoryParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<IdentityProfile>> {
      const { space_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<IdentityProfile>>(spacePath(space_id, "identity-access/directory"), {
        ...options,
        params: query,
      });
    },

    get(params: GetSpaceIdentityAccessParams, options?: RequestOptions): Promise<ListedSpaceIdentityAccess> {
      return apiConfig.httpClient.get<ListedSpaceIdentityAccess>(
        spacePath(params.space_id, `identity-access/${segment(requireId(params.id, "identity access"))}`),
        options,
      );
    },

    getOwn(params: GetOwnSpaceIdentityAccessParams, options?: RequestOptions): Promise<SpaceIdentityAccessWithSpace | null> {
      return apiConfig.httpClient.get<SpaceIdentityAccessWithSpace | null>(spacePath(params.space_id, "identity-access/me"), options);
    },

    acceptInvite(params: AcceptSpaceInviteParams, options?: RequestOptions): Promise<SpaceIdentityAccess> {
      return apiConfig.httpClient.post<SpaceIdentityAccess>(
        spacePath(params.space_id, `identity-access/${segment(requireId(params.id, "identity access"))}/accept`),
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    delete(params: DeleteSpaceIdentityAccessParams, options?: RequestOptions): Promise<true> {
      return apiConfig.httpClient.delete<true>(
        spacePath(params.space_id, `identity-access/${segment(requireId(params.id, "identity access"))}`),
        {
          ...options,
          params: { expected_updated_at: params.expected_updated_at },
        },
      );
    },

    updateAccess(params: UpdateSpaceIdentityAccessParams, options?: RequestOptions): Promise<SpaceIdentityAccess> {
      return apiConfig.httpClient.put<SpaceIdentityAccess>(
        spacePath(params.space_id, `identity-access/${segment(requireId(params.id, "identity access"))}/access`),
        { expected_updated_at: params.expected_updated_at, access_ids: params.access_ids },
        options,
      );
    },

    changeStatus(params: ChangeSpaceIdentityAccessStatusParams, options?: RequestOptions): Promise<SpaceIdentityAccess> {
      return apiConfig.httpClient.put<SpaceIdentityAccess>(
        spacePath(params.space_id, `identity-access/${segment(requireId(params.id, "identity access"))}/status`),
        { expected_updated_at: params.expected_updated_at, status: params.status },
        options,
      );
    },

    findSessions(
      params: FindSpaceIdentitySessionsParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<Session>> {
      const { space_id, id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<Session>>(
        spacePath(space_id, `identity-access/${segment(requireId(id, "identity access"))}/sessions`),
        { ...options, params: query },
      );
    },

    revokeSession(params: RevokeSpaceIdentitySessionParams, options?: RequestOptions): Promise<Session> {
      return apiConfig.httpClient.delete<Session>(
        spacePath(
          params.space_id,
          `identity-access/${segment(requireId(params.id, "identity access"))}/sessions/${segment(requireId(params.session_id, "session"))}`,
        ),
        options,
      );
    },
  },
});
