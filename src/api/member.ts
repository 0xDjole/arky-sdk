import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type {
  Member,
  MemberMe,
  MemberSession,
  MemberToken,
  MemberTokenCreated,
  CreateMemberTokenParams,
  DeleteMemberTokenParams,
  FindMemberSessionsParams,
  FindMembersParams,
  FindMemberTokensParams,
  ListedMember,
  LoginCodeSent,
  NewRecoveryCodesParams,
  RecoveryCodes,
  RemoveMemberLoginParams,
  RequestMemberLoginCodeParams,
  RevokeMemberSessionParams,
  RevokeMemberTokenParams,
  SecondFactorSetup,
  SecondFactorTurnedOn,
  TurnOffSecondFactorParams,
  TurnOnSecondFactorParams,
  UpdateMemberProfileParams,
  VerifyMemberLoginParams,
} from "../types/member";
import { requireId } from "../utils/ids";
import { segment } from "./paths";

const tokensPath = "/v1/members/me/tokens";
const loginsPath = "/v1/members/me/logins";

export const createMemberApi = (apiConfig: ApiConfig) => ({
  getMe(options?: RequestOptions): Promise<MemberMe> {
    return apiConfig.httpClient.get<MemberMe>("/v1/members/me", options);
  },

  delete(options?: RequestOptions): Promise<Member> {
    return apiConfig.httpClient.delete<Member>("/v1/members/me", options);
  },

  updateProfile(params: UpdateMemberProfileParams, options?: RequestOptions): Promise<Member> {
    const body: { name?: UpdateMemberProfileParams["name"]; phone?: string | null; expected_updated_at: number } = {
      expected_updated_at: params.expected_updated_at,
    };
    if (params.name !== undefined) body.name = params.name;
    if (params.phone !== undefined) body.phone = params.phone;
    return apiConfig.httpClient.patch<Member>("/v1/members/me", body, options);
  },

  login: {
    requestCode(params: RequestMemberLoginCodeParams, options?: RequestOptions): Promise<LoginCodeSent> {
      return apiConfig.httpClient.post<LoginCodeSent>(
        `${loginsPath}/code`,
        { email: params.email, language: params.language },
        options,
      );
    },

    verify(params: VerifyMemberLoginParams, options?: RequestOptions): Promise<MemberMe> {
      return apiConfig.httpClient.post<MemberMe>(
        `${loginsPath}/verify`,
        { email: params.email, code: params.code },
        options,
      );
    },

    remove(params: RemoveMemberLoginParams, options?: RequestOptions): Promise<MemberMe> {
      return apiConfig.httpClient.post<MemberMe>(`${loginsPath}/remove`, { address: params.address }, options);
    },
  },

  secondFactor: {
    setup(options?: RequestOptions): Promise<SecondFactorSetup> {
      return apiConfig.httpClient.post<SecondFactorSetup>("/v1/members/me/second-factor/setup", undefined, options);
    },

    turnOn(params: TurnOnSecondFactorParams, options?: RequestOptions): Promise<SecondFactorTurnedOn> {
      return apiConfig.httpClient.post<SecondFactorTurnedOn>(
        "/v1/members/me/second-factor/turn-on",
        { setup_token: params.setup_token, code: params.code },
        options,
      );
    },

    turnOff(params: TurnOffSecondFactorParams, options?: RequestOptions): Promise<Member> {
      return apiConfig.httpClient.post<Member>(
        "/v1/members/me/second-factor/turn-off",
        { code: params.code },
        options,
      );
    },

    newRecoveryCodes(params: NewRecoveryCodesParams, options?: RequestOptions): Promise<RecoveryCodes> {
      return apiConfig.httpClient.post<RecoveryCodes>(
        "/v1/members/me/second-factor/recovery-codes",
        { code: params.code },
        options,
      );
    },
  },

  find(params: FindMembersParams = {}, options?: RequestOptions): Promise<PaginatedResponse<ListedMember>> {
    return apiConfig.httpClient.get<PaginatedResponse<ListedMember>>("/v1/members/search", { ...options, params });
  },

  session: {
    find(params: FindMemberSessionsParams = {}, options?: RequestOptions): Promise<PaginatedResponse<MemberSession>> {
      return apiConfig.httpClient.get<PaginatedResponse<MemberSession>>("/v1/members/me/sessions", {
        ...options,
        params,
      });
    },

    revoke(params: RevokeMemberSessionParams, options?: RequestOptions): Promise<boolean> {
      return apiConfig.httpClient.delete<boolean>(`/v1/members/me/sessions/${segment(params.id)}`, options);
    },
  },

  token: {
    create(params: CreateMemberTokenParams, options?: RequestOptions): Promise<MemberTokenCreated> {
      return apiConfig.httpClient.post<MemberTokenCreated>(
        tokensPath,
        {
          id: requireId(params.id, "member token"),
          name: params.name,
          tenants: params.tenants,
          expiry: params.expiry,
        },
        options,
      );
    },

    find(params: FindMemberTokensParams = {}, options?: RequestOptions): Promise<PaginatedResponse<MemberToken>> {
      return apiConfig.httpClient.get<PaginatedResponse<MemberToken>>(tokensPath, { ...options, params });
    },

    revoke(params: RevokeMemberTokenParams, options?: RequestOptions): Promise<MemberToken> {
      return apiConfig.httpClient.post<MemberToken>(
        `${tokensPath}/${segment(params.id)}/revoke`,
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    delete(params: DeleteMemberTokenParams, options?: RequestOptions): Promise<DeletedResponse> {
      return apiConfig.httpClient.delete<DeletedResponse>(`${tokensPath}/${segment(params.id)}`, {
        ...options,
        params: { expected_updated_at: params.expected_updated_at },
      });
    },
  },
});
