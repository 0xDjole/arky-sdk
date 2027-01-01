import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  ActOnRentalParams,
  FindRentalsByIdsParams,
  GetRentalParams,
  Rental,
  RentalDetail,
  RentalFindParams,
  RentalListItem,
} from "../types/rental";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { spacePath, spaceRecordPath } from "./paths";

export const createRentalApi = (apiConfig: ApiConfig) => ({
  find(params: RentalFindParams, options?: RequestOptions): Promise<PaginatedResponse<RentalListItem>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<RentalListItem>>(spacePath(space_id, "rentals/query"), body, options);
  },

  findByIds(params: FindRentalsByIdsParams, options?: RequestOptions): Promise<PaginatedResponse<RentalListItem>> {
    return apiConfig.httpClient.get<PaginatedResponse<RentalListItem>>(spacePath(params.space_id, "rentals/by-ids"), {
      ...options,
      params: { ids: params.ids },
    });
  },

  get(params: GetRentalParams, options?: RequestOptions): Promise<RentalDetail> {
    return apiConfig.httpClient.get<RentalDetail>(spaceRecordPath(params.space_id, "rentals", params.id), options);
  },

  execute(params: ActOnRentalParams, options?: RequestOptions): Promise<Rental> {
    if (params.command.type === "request_replacement") {
      requireId(params.command.fulfillment_id, "fulfillment");
      requireId(params.command.fulfillment_line_id, "fulfillment line");
    }
    return apiConfig.httpClient.post<Rental>(
      `${spaceRecordPath(params.space_id, "rentals", params.id)}/command`,
      { expected_updated_at: params.expected_updated_at, command: params.command },
      options,
    );
  },
});
