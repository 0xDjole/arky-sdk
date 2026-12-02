import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  Category,
  CreateCategoryParams,
  CreateNetworkCategoryParams,
  DeleteCategoryParams,
  FindCategoriesParams,
  FindCategoryChildrenParams,
  FindNetworkCategoriesParams,
  FindNetworkCategoryChildrenParams,
  GetCategoryByKeyParams,
  GetCategoryParams,
  GetNetworkCategoryByKeyParams,
  GetNetworkCategoryParams,
  SetTenantNetworkCategoriesParams,
  UpdateCategoryParams,
  UpdateNetworkCategoryParams,
} from "../types/content";
import type { Tenant } from "../types/tenant";
import { requireId } from "../utils/ids";
import { segment, tenantPath, tenantRecordPath } from "./paths";

export const createCategoryApi = (apiConfig: ApiConfig) => ({
  find(params: FindCategoriesParams, options?: RequestOptions): Promise<PaginatedResponse<Category>> {
    const { tenant_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<Category>>(tenantPath(tenant_id, "categories"), {
      ...options,
      params: query,
    });
  },

  get(params: GetCategoryParams, options?: RequestOptions): Promise<Category> {
    return apiConfig.httpClient.get<Category>(tenantRecordPath(params.tenant_id, "categories", params.id), options);
  },

  getByKey(params: GetCategoryByKeyParams, options?: RequestOptions): Promise<Category> {
    return apiConfig.httpClient.get<Category>(tenantPath(params.tenant_id, `categories/by-key/${segment(params.key)}`), {
      ...options,
      params: { type: params.type },
    });
  },

  findChildren(params: FindCategoryChildrenParams, options?: RequestOptions): Promise<PaginatedResponse<Category>> {
    const { tenant_id, id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<Category>>(`${tenantRecordPath(tenant_id, "categories", id)}/children`, {
      ...options,
      params: query,
    });
  },

  create(params: CreateCategoryParams, options?: RequestOptions): Promise<Category> {
    requireId(params.id, "category");
    const { tenant_id, ...body } = params;
    return apiConfig.httpClient.post<Category>(tenantPath(tenant_id, "categories"), body, options);
  },

  update(params: UpdateCategoryParams, options?: RequestOptions): Promise<Category> {
    const { tenant_id, id, ...body } = params;
    return apiConfig.httpClient.put<Category>(tenantRecordPath(tenant_id, "categories", id), body, options);
  },

  delete(params: DeleteCategoryParams, options?: RequestOptions): Promise<Category> {
    return apiConfig.httpClient.delete<Category>(tenantRecordPath(params.tenant_id, "categories", params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },
});

function networkCategoryPath(networkId: string, path: string): string {
  return `/v1/networks/${segment(requireId(networkId, "network"))}/categories${path}`;
}

export const createNetworkCategoryApi = (apiConfig: ApiConfig) => ({
  find(params: FindNetworkCategoriesParams, options?: RequestOptions): Promise<PaginatedResponse<Category>> {
    const { network_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<Category>>(networkCategoryPath(network_id, ""), {
      ...options,
      params: query,
    });
  },

  get(params: GetNetworkCategoryParams, options?: RequestOptions): Promise<Category> {
    return apiConfig.httpClient.get<Category>(
      networkCategoryPath(params.network_id, `/${segment(requireId(params.id, "category"))}`),
      options,
    );
  },

  getByKey(params: GetNetworkCategoryByKeyParams, options?: RequestOptions): Promise<Category> {
    return apiConfig.httpClient.get<Category>(networkCategoryPath(params.network_id, `/by-key/${segment(params.key)}`), {
      ...options,
      params: { type: params.type },
    });
  },

  findChildren(params: FindNetworkCategoryChildrenParams, options?: RequestOptions): Promise<PaginatedResponse<Category>> {
    const { network_id, id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<Category>>(
      networkCategoryPath(network_id, `/${segment(requireId(id, "category"))}/children`),
      { ...options, params: query },
    );
  },

  create(params: CreateNetworkCategoryParams, options?: RequestOptions): Promise<Category> {
    requireId(params.id, "category");
    const { network_id, ...body } = params;
    return apiConfig.httpClient.post<Category>(networkCategoryPath(network_id, ""), body, options);
  },

  update(params: UpdateNetworkCategoryParams, options?: RequestOptions): Promise<Category> {
    const { network_id, id, ...body } = params;
    return apiConfig.httpClient.put<Category>(networkCategoryPath(network_id, `/${segment(requireId(id, "category"))}`), body, options);
  },
});

export const createTenantNetworkCategoryApi = (apiConfig: ApiConfig) => ({
  set(params: SetTenantNetworkCategoriesParams, options?: RequestOptions): Promise<Tenant> {
    return apiConfig.httpClient.put<Tenant>(
      tenantPath(params.tenant_id, "network-categories"),
      { expected_updated_at: params.expected_updated_at, categories: params.categories },
      options,
    );
  },
});
