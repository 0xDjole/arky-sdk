import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type {
  CreateShippingProfileParams,
  DeleteShippingProfileParams,
  ShippingProfile,
  ShippingProfileFindParams,
  UpdateShippingProfileParams,
} from "../types/shipping";
import type { SpaceRecordByKeyParams, SpaceRecordParams } from "../types/market";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, spacePath, spaceRecordPath } from "./paths";

const collection = "shipping-profiles";

export const createShippingProfileApi = (apiConfig: ApiConfig) => ({
  find(params: ShippingProfileFindParams, options?: RequestOptions): Promise<PaginatedResponse<ShippingProfile>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<ShippingProfile>>(
      spacePath(space_id, `${collection}/query`),
      body,
      options,
    );
  },

  get(params: SpaceRecordParams, options?: RequestOptions): Promise<ShippingProfile> {
    return apiConfig.httpClient.get<ShippingProfile>(spaceRecordPath(params.space_id, collection, params.id), options);
  },

  getByKey(params: SpaceRecordByKeyParams, options?: RequestOptions): Promise<ShippingProfile> {
    return apiConfig.httpClient.get<ShippingProfile>(spacePath(params.space_id, `${collection}/by-key/${segment(params.key)}`), options);
  },

  create(params: CreateShippingProfileParams, options?: RequestOptions): Promise<ShippingProfile> {
    requireId(params.id, "shipping profile");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<ShippingProfile>(spacePath(space_id, collection), body, options);
  },

  update(params: UpdateShippingProfileParams, options?: RequestOptions): Promise<ShippingProfile> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<ShippingProfile>(spaceRecordPath(space_id, collection, id), body, options);
  },

  delete(params: DeleteShippingProfileParams, options?: RequestOptions): Promise<DeletedResponse> {
    return apiConfig.httpClient.delete<DeletedResponse>(spaceRecordPath(params.space_id, collection, params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },
});
