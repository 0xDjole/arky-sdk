import { requireId } from "../utils/ids";
import { segment, spacePath } from "./paths";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type { HttpClient } from "../types/httpClient";
import type {
  AcceptDelegateInviteParams,
  CreateDelegateIdentityParams,
  DelegateIdentityCreated,
  DeleteDelegateParams,
  FindDelegateInvitesParams,
  FindDelegatesParams,
  GetIdentityDelegatesParams,
  HandoverDelegateChannelParams,
  IdentityDelegate,
  InviteDelegateParams,
  ListedIdentityDelegate,
  ResendDelegateInviteParams,
  SetDelegateStatusParams,
  SpaceDelegateParams,
  VerifyDelegateHandoverChannelParams,
} from "../types/delegate";
import type { ChannelCodeSent } from "../types/session";
import type { Identity } from "../types/user";

function delegatesAt(httpClient: HttpClient, base: string) {
  return {
    createIdentity(params: CreateDelegateIdentityParams, options?: RequestOptions): Promise<DelegateIdentityCreated> {
      return httpClient.post<DelegateIdentityCreated>(
        `${base}/identities`,
        {
          id: requireId(params.id, "identity"),
          ...(params.records !== undefined ? { records: params.records } : {}),
        },
        options,
      );
    },

    find(params: FindDelegatesParams = {}, options?: RequestOptions): Promise<PaginatedResponse<ListedIdentityDelegate>> {
      return httpClient.get<PaginatedResponse<ListedIdentityDelegate>>(base, {
        ...options,
        params: { limit: params.limit, cursor: params.cursor },
      });
    },

    get(
      params: GetIdentityDelegatesParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<ListedIdentityDelegate>> {
      return httpClient.get<PaginatedResponse<ListedIdentityDelegate>>(
        `${base}/identities/${segment(requireId(params.identity_id, "identity"))}`,
        { ...options, params: { limit: params.limit, cursor: params.cursor } },
      );
    },

    invite(params: InviteDelegateParams, options?: RequestOptions): Promise<IdentityDelegate> {
      return httpClient.post<IdentityDelegate>(
        `${base}/identities/${segment(requireId(params.identity_id, "identity"))}`,
        { id: requireId(params.id, "delegate"), invite: params.invite, access_ids: params.access_ids },
        options,
      );
    },

    findInvites(
      params: FindDelegateInvitesParams = {},
      options?: RequestOptions,
    ): Promise<PaginatedResponse<ListedIdentityDelegate>> {
      return httpClient.get<PaginatedResponse<ListedIdentityDelegate>>(`${base}/invites`, {
        ...options,
        params: { limit: params.limit, cursor: params.cursor },
      });
    },

    acceptInvite(params: AcceptDelegateInviteParams, options?: RequestOptions): Promise<IdentityDelegate> {
      return httpClient.post<IdentityDelegate>(
        `${base}/invites/${segment(requireId(params.id, "delegate"))}/accept`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    resendInvite(params: ResendDelegateInviteParams, options?: RequestOptions): Promise<IdentityDelegate> {
      return httpClient.post<IdentityDelegate>(
        `${base}/${segment(requireId(params.id, "delegate"))}/invitation`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    setStatus(params: SetDelegateStatusParams, options?: RequestOptions): Promise<IdentityDelegate> {
      return httpClient.put<IdentityDelegate>(
        `${base}/${segment(requireId(params.id, "delegate"))}/status`,
        { expected_updated_at: params.expected_updated_at, status: params.status },
        options,
      );
    },

    delete(params: DeleteDelegateParams, options?: RequestOptions): Promise<DeletedResponse> {
      return httpClient.delete<DeletedResponse>(`${base}/${segment(requireId(params.id, "delegate"))}`, {
        ...options,
        params: { expected_updated_at: params.expected_updated_at },
      });
    },

    handoverChannel(params: HandoverDelegateChannelParams, options?: RequestOptions): Promise<ChannelCodeSent> {
      return httpClient.post<ChannelCodeSent>(
        `${base}/identities/${segment(requireId(params.identity_id, "identity"))}/handover/code`,
        { channel: params.channel },
        options,
      );
    },

    verifyHandoverChannel(params: VerifyDelegateHandoverChannelParams, options?: RequestOptions): Promise<Identity> {
      return httpClient.post<Identity>(
        `${base}/identities/${segment(requireId(params.identity_id, "identity"))}/handover/verify`,
        { channel: params.channel, code: params.code },
        options,
      );
    },
  };
}

export function createDelegatesApi(httpClient: HttpClient, base: string) {
  return delegatesAt(httpClient, base);
}

function spaceDelegates(httpClient: HttpClient, spaceId: string) {
  return delegatesAt(httpClient, spacePath(spaceId, "delegates"));
}

export function createSpaceDelegatesApi(httpClient: HttpClient) {
  return {
    createIdentity(
      params: SpaceDelegateParams<CreateDelegateIdentityParams>,
      options?: RequestOptions,
    ): Promise<DelegateIdentityCreated> {
      return spaceDelegates(httpClient, params.space_id).createIdentity(params, options);
    },

    find(
      params: SpaceDelegateParams<FindDelegatesParams>,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<ListedIdentityDelegate>> {
      return spaceDelegates(httpClient, params.space_id).find(params, options);
    },

    get(
      params: SpaceDelegateParams<GetIdentityDelegatesParams>,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<ListedIdentityDelegate>> {
      return spaceDelegates(httpClient, params.space_id).get(params, options);
    },

    invite(params: SpaceDelegateParams<InviteDelegateParams>, options?: RequestOptions): Promise<IdentityDelegate> {
      return spaceDelegates(httpClient, params.space_id).invite(params, options);
    },

    findInvites(
      params: SpaceDelegateParams<FindDelegateInvitesParams>,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<ListedIdentityDelegate>> {
      return spaceDelegates(httpClient, params.space_id).findInvites(params, options);
    },

    acceptInvite(
      params: SpaceDelegateParams<AcceptDelegateInviteParams>,
      options?: RequestOptions,
    ): Promise<IdentityDelegate> {
      return spaceDelegates(httpClient, params.space_id).acceptInvite(params, options);
    },

    resendInvite(
      params: SpaceDelegateParams<ResendDelegateInviteParams>,
      options?: RequestOptions,
    ): Promise<IdentityDelegate> {
      return spaceDelegates(httpClient, params.space_id).resendInvite(params, options);
    },

    setStatus(params: SpaceDelegateParams<SetDelegateStatusParams>, options?: RequestOptions): Promise<IdentityDelegate> {
      return spaceDelegates(httpClient, params.space_id).setStatus(params, options);
    },

    delete(params: SpaceDelegateParams<DeleteDelegateParams>, options?: RequestOptions): Promise<DeletedResponse> {
      return spaceDelegates(httpClient, params.space_id).delete(params, options);
    },

    handoverChannel(
      params: SpaceDelegateParams<HandoverDelegateChannelParams>,
      options?: RequestOptions,
    ): Promise<ChannelCodeSent> {
      return spaceDelegates(httpClient, params.space_id).handoverChannel(params, options);
    },

    verifyHandoverChannel(
      params: SpaceDelegateParams<VerifyDelegateHandoverChannelParams>,
      options?: RequestOptions,
    ): Promise<Identity> {
      return spaceDelegates(httpClient, params.space_id).verifyHandoverChannel(params, options);
    },
  };
}
