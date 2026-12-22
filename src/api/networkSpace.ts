import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  ChangeNetworkTypeParams,
  CreateNetworkSpaceParams,
  GetStandardSpaceParams,
  GetStandardSpacesUsageParams,
  NetworkSpace,
  NetworkSpaceFindParams,
  Space,
  StandardSpace,
  StandardSpacesFindParams,
  StandardSpacesUsage,
} from "../types/space";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, spacePath } from "./paths";

const standardSpaces = "standard-spaces";

export const createNetworkSpaceApi = (apiConfig: ApiConfig) => ({
  find(params: NetworkSpaceFindParams, options?: RequestOptions): Promise<PaginatedResponse<NetworkSpace>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<NetworkSpace>>(
      spacePath(space_id, "network-spaces/query"),
      body,
      options,
    );
  },

  create(params: CreateNetworkSpaceParams, options?: RequestOptions): Promise<Space> {
    requireId(params.id, "space");
    return apiConfig.httpClient.post<Space>("/v1/network-spaces", params, options);
  },

  changeType(params: ChangeNetworkTypeParams, options?: RequestOptions): Promise<Space> {
    const { space_id, type, expected_updated_at } = params;
    requireId(space_id, "network");
    return apiConfig.httpClient.put<Space>(
      `/v1/network-spaces/${segment(space_id)}/type`,
      { type, expected_updated_at },
      options,
    );
  },
});

export const createStandardSpaceApi = (apiConfig: ApiConfig) => ({
  find(params: StandardSpacesFindParams, options?: RequestOptions): Promise<PaginatedResponse<StandardSpace>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<StandardSpace>>(
      spacePath(space_id, `${standardSpaces}/query`),
      body,
      options,
    );
  },

  get(params: GetStandardSpaceParams, options?: RequestOptions): Promise<StandardSpace> {
    return apiConfig.httpClient.get<StandardSpace>(
      spacePath(params.space_id, `${standardSpaces}/${segment(requireId(params.standard_space_id, "space"))}`),
      { ...options, params: { month: params.month } },
    );
  },

  getUsage(params: GetStandardSpacesUsageParams, options?: RequestOptions): Promise<StandardSpacesUsage> {
    return apiConfig.httpClient.get<StandardSpacesUsage>(spacePath(params.space_id, `${standardSpaces}/usage`), {
      ...options,
      params: { month: params.month, ids: params.ids },
    });
  },
});
