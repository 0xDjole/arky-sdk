import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type {
  AddMemberContactParams,
  ChooseMemberAlertPhoneParams,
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
  RemoveMemberContactParams,
  RemoveMemberLoginParams,
  RequestMemberContactCodeParams,
  RequestMemberLoginCodeParams,
  RevokeMemberSessionParams,
  RevokeMemberTokenParams,
  SecondFactorSetup,
  SecondFactorTurnedOn,
  TurnOffMemberAlertPhoneParams,
  TurnOffSecondFactorParams,
  TurnOnSecondFactorParams,
  VerifyMemberContactParams,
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
    return apiConfig.httpClient.patch<Member>(
      "/v1/members/me",
      { expected_updated_at: params.expected_updated_at, blocks: params.blocks },
      options,
    );
  },

  contact: {
    add(params: AddMemberContactParams, options?: RequestOptions): Promise<Member> {
      return apiConfig.httpClient.post<Member>(
        "/v1/members/me/contacts",
        { contact: params.contact, expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    remove(params: RemoveMemberContactParams, options?: RequestOptions): Promise<Member> {
      return apiConfig.httpClient.post<Member>(
        "/v1/members/me/contacts/remove",
        { address: params.address, expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    requestCode(params: RequestMemberContactCodeParams, options?: RequestOptions): Promise<LoginCodeSent> {
      return apiConfig.httpClient.post<LoginCodeSent>("/v1/members/me/contacts/code", { number: params.number }, options);
    },

    verify(params: VerifyMemberContactParams, options?: RequestOptions): Promise<Member> {
      return apiConfig.httpClient.post<Member>(
        "/v1/members/me/contacts/verify",
        { number: params.number, code: params.code },
        options,
      );
    },
  },

  alertPhone: {
    choose(params: ChooseMemberAlertPhoneParams, options?: RequestOptions): Promise<Member> {
      return apiConfig.httpClient.post<Member>(
        "/v1/members/me/alert-phone",
        { number: params.number, expected_updated_at: params.expected_updated_at },
        options,
      );
    },

    turnOff(params: TurnOffMemberAlertPhoneParams, options?: RequestOptions): Promise<Member> {
      return apiConfig.httpClient.post<Member>(
        "/v1/members/me/alert-phone/off",
        { expected_updated_at: params.expected_updated_at },
        options,
      );
    },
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
