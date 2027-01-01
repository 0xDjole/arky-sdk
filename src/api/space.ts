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
  SetTestDeliveryParams,
  Space,
  SpaceChildrenFindParams,
  SpaceRead,
  SuspendSpaceParams,
  SpacePlan,
  SpaceUsageSummary,
  TransferSpaceOwnershipParams,
  UpdateSpaceParams,
  VerifySpaceDomainParams,
} from "../types/space";
import type {
  AcceptSpaceInviteParams,
  ChangeSpaceGrantStatusParams,
  DeleteSpaceGrantParams,
  FindSpaceIdentityDirectoryParams,
  FindSpaceIdentitySessionsParams,
  GetOwnSpaceGrantParams,
  GetSpaceGrantParams,
  IdentityProfile,
  InviteSpaceGrantParams,
  ListedSpaceGrant,
  ResendSpaceGrantInviteParams,
  RevokeSpaceIdentitySessionParams,
  SpaceGrant,
  SpaceGrantFindParams,
  SpaceGrantWithSpace,
  UpdateSpaceGrantParams,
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

function standardSpacesByIds(apiConfig: ApiConfig, params: FindSpaceChildrenParams, options?: RequestOptions): Promise<SpaceListing[]> {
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

  getSetup(params: GetSpaceSetupParams, options?: RequestOptions): Promise<SpaceSetup> {
    return apiConfig.httpClient.get<SpaceSetup>(spacePath(params.space_id, "setup"), options);
  },

  getListing(params: GetSpaceListingParams, options?: RequestOptions): Promise<SpaceListing> {
    return apiConfig.httpClient.get<SpaceListing>(spacePath(params.space_id, "listing"), options);
  },

  findStandardSpacesByIds(params: FindSpaceChildrenParams, options?: RequestOptions): Promise<SpaceListing[]> {
    return standardSpacesByIds(apiConfig, params, options);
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

  transferOwnership(params: TransferSpaceOwnershipParams, options?: RequestOptions): Promise<Space> {
    requireId(params.target_identity_id, "target identity");
    return apiConfig.httpClient.post<Space>(
      spacePath(params.space_id, "ownership"),
      { target_identity_id: params.target_identity_id, expected_updated_at: params.expected_updated_at },
      options,
    );
  },

  setTestDelivery(params: SetTestDeliveryParams, options?: RequestOptions): Promise<Space> {
    return apiConfig.httpClient.post<Space>(
      spacePath(params.space_id, "test-delivery"),
      { test_delivery: params.test_delivery, expected_updated_at: params.expected_updated_at },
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
        ...(params.acknowledge_retained_records !== undefined
          ? { acknowledge_retained_records: params.acknowledge_retained_records }
          : {}),
      },
      options,
    );
  },

  testSpaces: {
    find(params: FindTestSpacesParams, options?: RequestOptions): Promise<PaginatedResponse<Space>> {
      const { space_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<Space>>("/v1/spaces/test-spaces", {
        ...options,
        params: { space_id: requireSpaceId(space_id), ...query },
      });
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

  grants: {
    find(params: SpaceGrantFindParams, options?: RequestOptions): Promise<PaginatedResponse<ListedSpaceGrant>> {
      checkFlatQuery(params);
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<PaginatedResponse<ListedSpaceGrant>>(
        spacePath(space_id, "space-grants/query"),
        body,
        options,
      );
    },

    invite(params: InviteSpaceGrantParams, options?: RequestOptions): Promise<SpaceGrant> {
      return apiConfig.httpClient.post<SpaceGrant>(
        spacePath(params.space_id, "space-grants"),
        { id: requireId(params.id, "space grant"), invite: params.invite, access_ids: params.access_ids },
        options,
      );
    },

    resendInvite(params: ResendSpaceGrantInviteParams, options?: RequestOptions): Promise<boolean> {
      return apiConfig.httpClient.post<boolean>(
        spacePath(params.space_id, `space-grants/${segment(requireId(params.id, "space grant"))}/invitation`),
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    findDirectory(
      params: FindSpaceIdentityDirectoryParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<IdentityProfile>> {
      const { space_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<IdentityProfile>>(spacePath(space_id, "space-grants/directory"), {
        ...options,
        params: query,
      });
    },

    get(params: GetSpaceGrantParams, options?: RequestOptions): Promise<ListedSpaceGrant> {
      return apiConfig.httpClient.get<ListedSpaceGrant>(
        spacePath(params.space_id, `space-grants/${segment(requireId(params.id, "space grant"))}`),
        options,
      );
    },

    getOwn(params: GetOwnSpaceGrantParams, options?: RequestOptions): Promise<SpaceGrantWithSpace | null> {
      return apiConfig.httpClient.get<SpaceGrantWithSpace | null>(spacePath(params.space_id, "space-grants/me"), options);
    },

    acceptInvite(params: AcceptSpaceInviteParams, options?: RequestOptions): Promise<SpaceGrant> {
      return apiConfig.httpClient.post<SpaceGrant>(
        spacePath(params.space_id, `space-grants/${segment(requireId(params.id, "space grant"))}/accept`),
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    delete(params: DeleteSpaceGrantParams, options?: RequestOptions): Promise<true> {
      return apiConfig.httpClient.delete<true>(
        spacePath(params.space_id, `space-grants/${segment(requireId(params.id, "space grant"))}`),
        {
          ...options,
          params: { expected_updated_at: params.expected_updated_at },
        },
      );
    },

    updateAccess(params: UpdateSpaceGrantParams, options?: RequestOptions): Promise<SpaceGrant> {
      return apiConfig.httpClient.put<SpaceGrant>(
        spacePath(params.space_id, `space-grants/${segment(requireId(params.id, "space grant"))}/access`),
        { expected_updated_at: params.expected_updated_at, access_ids: params.access_ids },
        options,
      );
    },

    changeStatus(params: ChangeSpaceGrantStatusParams, options?: RequestOptions): Promise<SpaceGrant> {
      return apiConfig.httpClient.put<SpaceGrant>(
        spacePath(params.space_id, `space-grants/${segment(requireId(params.id, "space grant"))}/status`),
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
        spacePath(space_id, `space-grants/${segment(requireId(id, "space grant"))}/sessions`),
        { ...options, params: query },
      );
    },

    revokeSession(params: RevokeSpaceIdentitySessionParams, options?: RequestOptions): Promise<Session> {
      return apiConfig.httpClient.delete<Session>(
        spacePath(
          params.space_id,
          `space-grants/${segment(requireId(params.id, "space grant"))}/sessions/${segment(requireId(params.session_id, "session"))}`,
        ),
        options,
      );
    },
  },
});
