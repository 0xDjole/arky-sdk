import { ArkyError } from "../types/apiError";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse, RemovedResponse } from "../types/common";
import type {
  ClinicNetworkDependent,
  FindClinicNetworkDependentsParams,
  FindGuardedUsersParams,
  GuardedUser,
  OpenGuardianKeyParams,
  RemoveGuardedUserParams,
} from "../types/guardian";
import type { HttpClient } from "../types/httpClient";
import type { UserSessionResult } from "../types/user";
import { requireId } from "../utils/ids";
import { segment, storefrontBase } from "./paths";

export interface OpenGuardianKey {
  key_id: string;
  identity_id: string;
}

export interface GuardianKeyHolder {
  guardianSignedIn(): boolean;
  keep(result: UserSessionResult): UserSessionResult;
  open(): OpenGuardianKey | null;
  drop(keyId: string): void;
}

const guardedPath = `${storefrontBase}/user/me/guarded`;

export const createGuardianApi = (ownHttpClient: HttpClient, holder: GuardianKeyHolder) => {
  function requireGuardian(): void {
    if (!holder.guardianSignedIn()) {
      throw new ArkyError("no_session", "A guardian call needs the guardian's own signed-in session");
    }
  }

  return {
    findPeople(params: FindGuardedUsersParams = {}, options?: RequestOptions): Promise<PaginatedResponse<GuardedUser>> {
      requireGuardian();
      return ownHttpClient.get<PaginatedResponse<GuardedUser>>(guardedPath, {
        ...options,
        params: { limit: params.limit, cursor: params.cursor },
      });
    },

    findNetworkPeople(
      params: FindClinicNetworkDependentsParams = {},
      options?: RequestOptions,
    ): Promise<PaginatedResponse<ClinicNetworkDependent>> {
      requireGuardian();
      return ownHttpClient.get<PaginatedResponse<ClinicNetworkDependent>>(`${storefrontBase}/user/me/network-guarded`, {
        ...options,
        params: { limit: params.limit, cursor: params.cursor },
      });
    },

    async openKey(params: OpenGuardianKeyParams, options?: RequestOptions): Promise<UserSessionResult> {
      requireGuardian();
      const identityId = requireId(params.identity_id, "user");
      const result = await ownHttpClient.post<UserSessionResult>(
        `${guardedPath}/${segment(identityId)}/keys`,
        { id: requireId(params.id, "guardian key") },
        options,
      );
      if (result.user.id !== identityId || result.session.identity_id !== identityId) {
        throw new ArkyError("answer_mismatch", "The guardian key opened another person");
      }
      return holder.keep(result);
    },

    async closeKey(options?: RequestOptions): Promise<void> {
      const open = holder.open();
      if (open === null) return;
      try {
        await ownHttpClient.delete<RemovedResponse>(`${guardedPath}/keys/${segment(open.key_id)}`, options);
      } finally {
        holder.drop(open.key_id);
      }
    },

    async remove(params: RemoveGuardedUserParams, options?: RequestOptions): Promise<RemovedResponse> {
      requireGuardian();
      const identityId = requireId(params.identity_id, "user");
      const result = await ownHttpClient.delete<RemovedResponse>(`${guardedPath}/${segment(identityId)}`, options);
      const open = holder.open();
      if (open?.identity_id === identityId) holder.drop(open.key_id);
      return result;
    },
  };
};
