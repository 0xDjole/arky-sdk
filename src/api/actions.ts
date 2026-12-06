import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  Action,
  ActionAnalytics,
  ActionKeys,
  FindActionKeysParams,
  FindActionsParams,
  GetActionAnalyticsParams,
} from "../types/action";
import { tenantPath } from "./paths";

export const createActionsApi = (apiConfig: ApiConfig) => ({
  find(params: FindActionsParams, options?: RequestOptions): Promise<PaginatedResponse<Action>> {
    const { tenant_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<Action>>(tenantPath(tenant_id, "actions"), {
      ...options,
      params: query,
    });
  },

  findKeys(params: FindActionKeysParams, options?: RequestOptions): Promise<ActionKeys> {
    const { tenant_id, ...query } = params;
    return apiConfig.httpClient.get<ActionKeys>(tenantPath(tenant_id, "actions/keys"), {
      ...options,
      params: query,
    });
  },

  getAnalytics(params: GetActionAnalyticsParams, options?: RequestOptions): Promise<ActionAnalytics> {
    return apiConfig.httpClient.get<ActionAnalytics>(tenantPath(params.tenant_id, "analytics/actions"), {
      ...options,
      params: { from: params.from, to: params.to, keys: JSON.stringify(params.keys) },
    });
  },
});
