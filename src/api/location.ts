import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  CreateTenantLocationParams,
  DeleteTenantLocationParams,
  GetCountryParams,
  LocationCountry,
  SetTenantLocationFiscalParams,
  TenantLocation,
  TenantLocationFindParams,
  TenantRecordByKeyParams,
  TenantRecordParams,
  UpdateTenantLocationParams,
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
  find(params: TenantLocationFindParams, options?: RequestOptions): Promise<PaginatedResponse<TenantLocation>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<TenantLocation>>(
      tenantPath(space_id, "locations/query"),
      body,
      options,
    );
  },

  get(params: TenantRecordParams, options?: RequestOptions): Promise<TenantLocation> {
    return apiConfig.httpClient.get<TenantLocation>(tenantRecordPath(params.space_id, "locations", params.id), options);
  },

  getByKey(params: TenantRecordByKeyParams, options?: RequestOptions): Promise<TenantLocation> {
    return apiConfig.httpClient.get<TenantLocation>(
      tenantPath(params.space_id, `locations/by-key/${segment(params.key)}`),
      options,
    );
  },

  create(params: CreateTenantLocationParams, options?: RequestOptions): Promise<TenantLocation> {
    requireId(params.id, "location");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<TenantLocation>(tenantPath(space_id, "locations"), body, options);
  },

  update(params: UpdateTenantLocationParams, options?: RequestOptions): Promise<TenantLocation> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<TenantLocation>(tenantRecordPath(space_id, "locations", id), body, options);
  },

  setFiscal(params: SetTenantLocationFiscalParams, options?: RequestOptions): Promise<TenantLocation> {
    return apiConfig.httpClient.put<TenantLocation>(
      `${tenantRecordPath(params.space_id, "locations", params.id)}/fiscal`,
      { expected_updated_at: params.expected_updated_at, fiscal: params.fiscal },
      options,
    );
  },

  delete(params: DeleteTenantLocationParams, options?: RequestOptions): Promise<TenantLocation> {
    return apiConfig.httpClient.delete<TenantLocation>(tenantRecordPath(params.space_id, "locations", params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },
});
