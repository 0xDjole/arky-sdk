import type { EpochMilliseconds } from "./time";

export type { AdminRequestOptions, RequestOptions, StorefrontRequestOptions } from "./httpClient";

export type RequestPendingMemberSessionParams =
  | { session_id: string; email: string; network_id: string; language: string; tenant_id?: undefined }
  | { session_id: string; email: string; tenant_id: string; language: string };

export interface RequestPlatformMemberSessionParams {
  session_id: string;
  email: string;
  language: string;
}

export interface VerifyPlatformMemberSessionParams {
  session_id: string;
  code: string;
}

export type VerifyPendingMemberSessionParams =
  | { session_id: string; code: string; network_id: string; tenant_id?: undefined }
  | { session_id: string; code: string; tenant_id: string; network_id?: undefined };

export interface RefreshMemberSessionParams {
  refresh_token: string;
}

export interface PendingMemberSession {
  session_id: string;
  verification_expires_at: EpochMilliseconds;
}

export interface FindMemberSignInChoicesParams {
  session_id: string;
  code: string;
  limit?: number;
  cursor?: string | null;
}

export type MemberSignInChoice =
  | { type: "network"; network_id: string; name: string }
  | { type: "tenant"; tenant_id: string; name: string };

export interface MemberSignInChoices {
  choices: MemberSignInChoice[];
  cursor: string | null;
}

export type VerifySecondFactorParams =
  | { session_id: string; code: string; second_factor_code: string; network_id: string; tenant_id?: undefined }
  | { session_id: string; code: string; second_factor_code: string; tenant_id: string; network_id?: undefined };

export type SetUpSecondFactorParams =
  | { session_id: string; code: string; network_id: string; tenant_id?: undefined }
  | { session_id: string; code: string; tenant_id: string; network_id?: undefined };

export type ConfirmSecondFactorParams =
  | {
      session_id: string;
      code: string;
      setup_token: string;
      second_factor_code: string;
      network_id: string;
      tenant_id?: undefined;
    }
  | {
      session_id: string;
      code: string;
      setup_token: string;
      second_factor_code: string;
      tenant_id: string;
      network_id?: undefined;
    };

export interface VerifyPlatformSecondFactorParams {
  session_id: string;
  code: string;
  second_factor_code: string;
}

export interface SetUpPlatformSecondFactorParams {
  session_id: string;
  code: string;
}

export interface ConfirmPlatformSecondFactorParams {
  session_id: string;
  code: string;
  setup_token: string;
  second_factor_code: string;
}

export interface SecondFactorSignedIn {
  token: AuthToken;
  recovery_codes: string[];
}

export interface AuthToken {
  id: string;
  access_token: string;
  refresh_token: string;
  access_expires_at: EpochMilliseconds;
  refresh_expires_at: EpochMilliseconds;
  authenticated_at: EpochMilliseconds;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}
