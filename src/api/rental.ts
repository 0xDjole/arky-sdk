import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type { ActOnRentalParams, GetRentalParams, Rental, RentalDetail, RentalFindParams } from "../types/rental";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { spacePath, spaceRecordPath } from "./paths";

export const createRentalApi = (apiConfig: ApiConfig) => ({
  find(params: RentalFindParams, options?: RequestOptions): Promise<PaginatedResponse<Rental>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<Rental>>(spacePath(space_id, "rentals/query"), body, options);
  },

  get(params: GetRentalParams, options?: RequestOptions): Promise<RentalDetail> {
    return apiConfig.httpClient.get<RentalDetail>(spaceRecordPath(params.space_id, "rentals", params.id), options);
  },

  execute(params: ActOnRentalParams, options?: RequestOptions): Promise<Rental> {
    if (params.command.type === "request_replacement") {
      requireId(params.command.fulfillment_job_id, "fulfillment job");
      requireId(params.command.fulfillment_job_line_id, "fulfillment job line");
    }
    return apiConfig.httpClient.post<Rental>(
      `${spaceRecordPath(params.space_id, "rentals", params.id)}/execute`,
      { expected_updated_at: params.expected_updated_at, command: params.command },
      options,
    );
  },
});
