import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type { ChangeJobParams, FindJobsParams, GetJobParams, Job } from "../types/job";
import { spacePath, spaceRecordPath } from "./paths";

const collection = "jobs";

export const createJobsApi = (apiConfig: ApiConfig) => ({
  find(params: FindJobsParams, options?: RequestOptions): Promise<PaginatedResponse<Job>> {
    const { space_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<Job>>(spacePath(space_id, collection), {
      ...options,
      params: query,
    });
  },

  get(params: GetJobParams, options?: RequestOptions): Promise<Job> {
    return apiConfig.httpClient.get<Job>(spaceRecordPath(params.space_id, collection, params.id), options);
  },

  retry(params: ChangeJobParams, options?: RequestOptions): Promise<{ success: boolean }> {
    return apiConfig.httpClient.post<{ success: boolean }>(
      `${spaceRecordPath(params.space_id, collection, params.id)}/retry`,
      { expected_updated_at: params.expected_updated_at },
      options,
    );
  },

  dismiss(params: ChangeJobParams, options?: RequestOptions): Promise<{ success: boolean }> {
    return apiConfig.httpClient.post<{ success: boolean }>(
      `${spaceRecordPath(params.space_id, collection, params.id)}/dismiss`,
      { expected_updated_at: params.expected_updated_at },
      options,
    );
  },
});
