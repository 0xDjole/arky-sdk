import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type {
  CreateZoneParams,
  DeleteZoneParams,
  GetZoneByKeyParams,
  SpaceRecordParams,
  UpdateZoneParams,
  Zone,
  ZoneFindParams,
} from "../types/market";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, spacePath, spaceRecordPath } from "./paths";

const collection = "zones";

export const createZoneApi = (apiConfig: ApiConfig) => ({
  find(params: ZoneFindParams, options?: RequestOptions): Promise<PaginatedResponse<Zone>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<Zone>>(spacePath(space_id, `${collection}/query`), body, options);
  },

  get(params: SpaceRecordParams, options?: RequestOptions): Promise<Zone> {
    return apiConfig.httpClient.get<Zone>(spaceRecordPath(params.space_id, collection, params.id), options);
  },

  getByKey(params: GetZoneByKeyParams, options?: RequestOptions): Promise<Zone> {
    return apiConfig.httpClient.get<Zone>(spacePath(params.space_id, `${collection}/by-key/${segment(params.key)}`), {
      ...options,
      params: { market_id: params.market_id },
    });
  },

  create(params: CreateZoneParams, options?: RequestOptions): Promise<Zone> {
    requireId(params.id, "zone");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<Zone>(spacePath(space_id, collection), body, options);
  },

  update(params: UpdateZoneParams, options?: RequestOptions): Promise<Zone> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<Zone>(spaceRecordPath(space_id, collection, id), body, options);
  },

  delete(params: DeleteZoneParams, options?: RequestOptions): Promise<DeletedResponse> {
    return apiConfig.httpClient.delete<DeletedResponse>(spaceRecordPath(params.space_id, collection, params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },
});
