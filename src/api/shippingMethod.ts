import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type {
  CreateShippingMethodParams,
  DeleteShippingMethodParams,
  ShippingMethod,
  ShippingMethodFindParams,
  UpdateShippingMethodParams,
} from "../types/shipping";
import type { SpaceRecordByKeyParams, SpaceRecordParams } from "../types/market";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, spacePath, spaceRecordPath } from "./paths";

const collection = "shipping-methods";

export const createShippingMethodApi = (apiConfig: ApiConfig) => ({
  find(params: ShippingMethodFindParams, options?: RequestOptions): Promise<PaginatedResponse<ShippingMethod>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<ShippingMethod>>(
      spacePath(space_id, `${collection}/query`),
      body,
      options,
    );
  },

  get(params: SpaceRecordParams, options?: RequestOptions): Promise<ShippingMethod> {
    return apiConfig.httpClient.get<ShippingMethod>(spaceRecordPath(params.space_id, collection, params.id), options);
  },

  getByKey(params: SpaceRecordByKeyParams, options?: RequestOptions): Promise<ShippingMethod> {
    return apiConfig.httpClient.get<ShippingMethod>(spacePath(params.space_id, `${collection}/by-key/${segment(params.key)}`), options);
  },

  create(params: CreateShippingMethodParams, options?: RequestOptions): Promise<ShippingMethod> {
    requireId(params.id, "shipping method");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<ShippingMethod>(spacePath(space_id, collection), body, options);
  },

  update(params: UpdateShippingMethodParams, options?: RequestOptions): Promise<ShippingMethod> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<ShippingMethod>(spaceRecordPath(space_id, collection, id), body, options);
  },

  delete(params: DeleteShippingMethodParams, options?: RequestOptions): Promise<DeletedResponse> {
    return apiConfig.httpClient.delete<DeletedResponse>(spaceRecordPath(params.space_id, collection, params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },
});
