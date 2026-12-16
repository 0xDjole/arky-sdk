import { identityScope } from "../services/clientSessions";
import { ArkyError } from "../types/apiError";
import { requireId } from "../utils/ids";
import { requireTenantId } from "../utils/tenantTarget";
import type { ApiConfig, AdminSessionInternal, AdminSessionUpdater } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { AddOwnChannelParams, ChangeOwnPinParams, EnterOwnPinParams, RemoveOwnChannelParams, VerifyOwnChannelParams } from "../types/user";
import type {
  AuthToken,
  ChannelCodeSent,
  EnterSignInPinParams,
  Session,
  ProvedChannel,
  RefreshSessionParams,
  RegisterSessionPushParams,
  RequestSignInCodeParams,
  SignInCodeSent,
  SignInStep,
  VerifySignInCodeParams,
} from "../types/session";

function authPath(tenantId: string, step: "code" | "verify" | "pin"): string {
  return `/v1/tenants/${requireTenantId(tenantId)}/auth/${step}`;
}

function provedChannel(channel: RequestSignInCodeParams["channel"]): ProvedChannel {
  return channel.type === "email" ? { type: "email", email: channel.email } : { type: "phone", number: channel.number };
}

export const createAuthApi = (
  apiConfig: ApiConfig,
  sessionHttpClient: ApiConfig["httpClient"],
  updateSession: AdminSessionUpdater,
  refreshSession: (refreshToken: string) => Promise<AuthToken>,
) => {
  const pendingChannels = new Map<string, ProvedChannel>();

  function keepSignedIn(token: AuthToken, expectedSessionId: string | undefined, sessionId: string): AuthToken {
    if (token.id !== sessionId) {
      throw new ArkyError("answer_mismatch", "The sign-in answer names another session");
    }
    updateSession((previous) => {
      if (previous?.id !== expectedSessionId) {
        throw new ArkyError("session_changed", "The session changed during sign-in");
      }
      const signedInWith = pendingChannels.get(sessionId);
      const next: AdminSessionInternal = {
        id: token.id,
        identity_id: token.identity_id,
        access_token: token.access_token,
        refresh_token: token.refresh_token,
      };
      return signedInWith === undefined ? next : { ...next, signed_in_with: signedInWith };
    });
    pendingChannels.delete(sessionId);
    return token;
  }

  return {
    async requestCode(params: RequestSignInCodeParams, options?: RequestOptions): Promise<SignInCodeSent> {
      const sessionId = requireId(params.session_id, "sign-in session");
      const invitation = params.invitation === undefined ? undefined : {
        space_id: requireTenantId(params.invitation.space_id),
        id: requireId(params.invitation.id, "invitation"),
      };
      const result = await apiConfig.httpClient.post<SignInCodeSent>(
        authPath(params.space_id, "code"),
        { session_id: sessionId, channel: params.channel, sms_only: params.sms_only, identity_scope: identityScope(params.identity_scope), invitation },
        options,
      );
      pendingChannels.set(result.session_id, provedChannel(params.channel));
      return result;
    },

    async verify(params: VerifySignInCodeParams, options?: RequestOptions): Promise<SignInStep> {
      if ("identity_scope" in params) throw new TypeError("Choose the identity scope when requesting the code");
      const expectedSessionId = apiConfig.authStorage.getTokens()?.id;
      const sessionId = requireId(params.session_id, "sign-in session");
      const result = await apiConfig.httpClient.post<SignInStep>(
        authPath(params.space_id, "verify"),
        { session_id: sessionId, code: params.code },
        options,
      );
      if (result.type === "signed_in") keepSignedIn(result.token, expectedSessionId, sessionId);
      return result;
    },

    async enterPin(params: EnterSignInPinParams, options?: RequestOptions): Promise<AuthToken> {
      if ("identity_scope" in params) throw new TypeError("Choose the identity scope when requesting the code");
      const expectedSessionId = apiConfig.authStorage.getTokens()?.id;
      const sessionId = requireId(params.session_id, "sign-in session");
      const token = await apiConfig.httpClient.post<AuthToken>(
        authPath(params.space_id, "pin"),
        { session_id: sessionId, pin: params.pin },
        options,
      );
      return keepSignedIn(token, expectedSessionId, sessionId);
    },

    refresh(params: RefreshSessionParams): Promise<AuthToken> {
      return refreshSession(params.refresh_token);
    },

    getSession(options?: RequestOptions): Promise<Session> {
      return sessionHttpClient.get<Session>("/v1/auth/session", options);
    },

    enterSessionPin(params: EnterOwnPinParams, options?: RequestOptions): Promise<Session> {
      return sessionHttpClient.post<Session>("/v1/auth/pin", { pin: params.pin }, options);
    },

    changePin(params: ChangeOwnPinParams, options?: RequestOptions): Promise<Session> {
      return sessionHttpClient.post<Session>("/v1/auth/pin/change", { pin: params.pin, new_pin: params.new_pin }, options);
    },

    push: {
      register(params: RegisterSessionPushParams, options?: RequestOptions): Promise<Session> {
        return sessionHttpClient.put<Session>(
          "/v1/auth/session/push",
          { app_key: params.app_key, target: params.target, language: params.language },
          options,
        );
      },

      stop(options?: RequestOptions): Promise<Session> {
        return sessionHttpClient.delete<Session>("/v1/auth/session/push", options);
      },
    },

    channel: {
      requestCode(params: AddOwnChannelParams, options?: RequestOptions): Promise<ChannelCodeSent> {
        return sessionHttpClient.post<ChannelCodeSent>("/v1/auth/channels/code", { channel: params.channel }, options);
      },

      verify(params: VerifyOwnChannelParams, options?: RequestOptions): Promise<Session> {
        return sessionHttpClient.post<Session>(
          "/v1/auth/channels/verify",
          { channel: params.channel, code: params.code },
          options,
        );
      },

      remove(params: RemoveOwnChannelParams, options?: RequestOptions): Promise<Session> {
        return sessionHttpClient.post<Session>("/v1/auth/channels/remove", { channel: params.channel }, options);
      },
    },
  };
};
