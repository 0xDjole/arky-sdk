import { requireId } from "../utils/ids";
import { segment, tenantPath } from "./paths";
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
  TenantDelegateParams,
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
          ...(params.categories !== undefined ? { categories: params.categories } : {}),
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
        { id: requireId(params.id, "delegate"), invite: params.invite, role_ids: params.role_ids },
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

function tenantDelegates(httpClient: HttpClient, tenantId: string) {
  return delegatesAt(httpClient, tenantPath(tenantId, "delegates"));
}

export function createTenantDelegatesApi(httpClient: HttpClient) {
  return {
    createIdentity(
      params: TenantDelegateParams<CreateDelegateIdentityParams>,
      options?: RequestOptions,
    ): Promise<DelegateIdentityCreated> {
      return tenantDelegates(httpClient, params.tenant_id).createIdentity(params, options);
    },

    find(
      params: TenantDelegateParams<FindDelegatesParams>,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<ListedIdentityDelegate>> {
      return tenantDelegates(httpClient, params.tenant_id).find(params, options);
    },

    get(
      params: TenantDelegateParams<GetIdentityDelegatesParams>,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<ListedIdentityDelegate>> {
      return tenantDelegates(httpClient, params.tenant_id).get(params, options);
    },

    invite(params: TenantDelegateParams<InviteDelegateParams>, options?: RequestOptions): Promise<IdentityDelegate> {
      return tenantDelegates(httpClient, params.tenant_id).invite(params, options);
    },

    findInvites(
      params: TenantDelegateParams<FindDelegateInvitesParams>,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<ListedIdentityDelegate>> {
      return tenantDelegates(httpClient, params.tenant_id).findInvites(params, options);
    },

    acceptInvite(
      params: TenantDelegateParams<AcceptDelegateInviteParams>,
      options?: RequestOptions,
    ): Promise<IdentityDelegate> {
      return tenantDelegates(httpClient, params.tenant_id).acceptInvite(params, options);
    },

    resendInvite(
      params: TenantDelegateParams<ResendDelegateInviteParams>,
      options?: RequestOptions,
    ): Promise<IdentityDelegate> {
      return tenantDelegates(httpClient, params.tenant_id).resendInvite(params, options);
    },

    setStatus(params: TenantDelegateParams<SetDelegateStatusParams>, options?: RequestOptions): Promise<IdentityDelegate> {
      return tenantDelegates(httpClient, params.tenant_id).setStatus(params, options);
    },

    delete(params: TenantDelegateParams<DeleteDelegateParams>, options?: RequestOptions): Promise<DeletedResponse> {
      return tenantDelegates(httpClient, params.tenant_id).delete(params, options);
    },

    handoverChannel(
      params: TenantDelegateParams<HandoverDelegateChannelParams>,
      options?: RequestOptions,
    ): Promise<ChannelCodeSent> {
      return tenantDelegates(httpClient, params.tenant_id).handoverChannel(params, options);
    },

    verifyHandoverChannel(
      params: TenantDelegateParams<VerifyDelegateHandoverChannelParams>,
      options?: RequestOptions,
    ): Promise<Identity> {
      return tenantDelegates(httpClient, params.tenant_id).verifyHandoverChannel(params, options);
    },
  };
}
