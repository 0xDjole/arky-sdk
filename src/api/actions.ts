import type { ApiConfig } from "../services/clientTypes";
import { runDurableCreate } from "../services/durableCreate";
import type { ClientFlowContext } from "../services/clientTypes";
import { ArkyError } from "../types/apiError";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  Action,
  ActionAnalytics,
  ActionFindParams,
  ActionKeys,
  FindActionKeysParams,
  GetActionAnalyticsParams,
  TrackActionParams,
} from "../types/action";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { tenantPath } from "./paths";

export interface ActionTrackDeps {
  hasSession: () => boolean;
  flows: Pick<ClientFlowContext, "pendingKey" | "appId">;
}

export const createActionsApi = (apiConfig: ApiConfig, trackDeps?: ActionTrackDeps) => ({
  find(params: ActionFindParams, options?: RequestOptions): Promise<PaginatedResponse<Action>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<Action>>(tenantPath(space_id, "actions/query"), body, options);
  },

  findKeys(params: FindActionKeysParams, options?: RequestOptions): Promise<ActionKeys> {
    const { space_id, ...query } = params;
    return apiConfig.httpClient.get<ActionKeys>(tenantPath(space_id, "actions/keys"), {
      ...options,
      params: query,
    });
  },

  getAnalytics(params: GetActionAnalyticsParams, options?: RequestOptions): Promise<ActionAnalytics> {
    return apiConfig.httpClient.get<ActionAnalytics>(tenantPath(params.space_id, "analytics/actions"), {
      ...options,
      params: { from: params.from, to: params.to, keys: JSON.stringify(params.keys) },
    });
  },

  async track(params: TrackActionParams, options?: RequestOptions): Promise<void> {
    const post = (id: string) =>
      apiConfig.httpClient.post<void>(
        tenantPath(params.space_id, "actions/track"),
        params.data !== undefined ? { id, key: params.key, data: params.data } : { id, key: params.key },
        options,
      );
    if (trackDeps && !trackDeps.hasSession()) {
      throw new ArkyError("no_session", "An action needs a session first");
    }
    if (params.id !== undefined) {
      requireId(params.id, "action");
      await post(params.id);
      return;
    }
    if (!trackDeps) {
      throw new TypeError("Tracking an action requires an explicit id when durable flow context is absent");
    }
    await runDurableCreate({
      key: trackDeps.flows.pendingKey("action", `${params.space_id}:${params.key}`),
      label: "action",
      input: { space_id: params.space_id, key: params.key, data: params.data ?? null },
      appId: () => trackDeps.flows.appId("action"),
      send: (id) => post(id),
      confirms: () => true,
    });
  },
});
