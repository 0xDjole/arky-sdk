import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  CreateLocationParams,
  DeleteLocationParams,
  GetCountryParams,
  LocationCountry,
  SetLocationFiscalParams,
  Location,
  LocationFindParams,
  TenantRecordByKeyParams,
  TenantRecordParams,
  UpdateLocationParams,
} from "../types/market";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, tenantPath, tenantRecordPath } from "./paths";

export const createCountryApi = (apiConfig: Pick<ApiConfig, "httpClient">) => ({
  find(options?: RequestOptions): Promise<PaginatedResponse<LocationCountry>> {
    return apiConfig.httpClient.get<PaginatedResponse<LocationCountry>>("/v1/platform/countries", options);
  },

  get(params: GetCountryParams, options?: RequestOptions): Promise<LocationCountry> {
    return apiConfig.httpClient.get<LocationCountry>(`/v1/platform/countries/${segment(params.code)}`, options);
  },
});

export const createLocationApi = (apiConfig: ApiConfig) => ({
  find(params: LocationFindParams, options?: RequestOptions): Promise<PaginatedResponse<Location>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<Location>>(
      tenantPath(space_id, "locations/query"),
      body,
      options,
    );
  },

  get(params: TenantRecordParams, options?: RequestOptions): Promise<Location> {
    return apiConfig.httpClient.get<Location>(tenantRecordPath(params.space_id, "locations", params.id), options);
  },

  getByKey(params: TenantRecordByKeyParams, options?: RequestOptions): Promise<Location> {
    return apiConfig.httpClient.get<Location>(
      tenantPath(params.space_id, `locations/by-key/${segment(params.key)}`),
      options,
    );
  },

  create(params: CreateLocationParams, options?: RequestOptions): Promise<Location> {
    requireId(params.id, "location");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<Location>(tenantPath(space_id, "locations"), body, options);
  },

  update(params: UpdateLocationParams, options?: RequestOptions): Promise<Location> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<Location>(tenantRecordPath(space_id, "locations", id), body, options);
  },

  setFiscal(params: SetLocationFiscalParams, options?: RequestOptions): Promise<Location> {
    return apiConfig.httpClient.put<Location>(
      `${tenantRecordPath(params.space_id, "locations", params.id)}/fiscal`,
      { expected_updated_at: params.expected_updated_at, fiscal: params.fiscal },
      options,
    );
  },

  delete(params: DeleteLocationParams, options?: RequestOptions): Promise<Location> {
    return apiConfig.httpClient.delete<Location>(tenantRecordPath(params.space_id, "locations", params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },
});
