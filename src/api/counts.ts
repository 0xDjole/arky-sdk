import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type {
  GetSpaceStatusCountsParams,
  GetSpaceCountReportParams,
  SpaceCountReport,
  SpaceStatusCounts,
} from "../types/spaceCount";
import { spacePath } from "./paths";

export const createCountsApi = (apiConfig: ApiConfig) => ({
  getStatuses(params: GetSpaceStatusCountsParams, options?: RequestOptions): Promise<SpaceStatusCounts> {
    const { space_id, ...query } = params;
    return apiConfig.httpClient.get<SpaceStatusCounts>(spacePath(space_id, "counts/statuses"), {
      ...options,
      params: query,
    });
  },

  getReport(params: GetSpaceCountReportParams, options?: RequestOptions): Promise<SpaceCountReport> {
    const { space_id, ...query } = params;
    return apiConfig.httpClient.get<SpaceCountReport>(spacePath(space_id, "counts/report"), {
      ...options,
      params: query,
    });
  },
});
