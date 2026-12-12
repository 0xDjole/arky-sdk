import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type { HttpClient } from "../types/httpClient";
import type {
  ClientRoleGroup,
  CreateRoleGroupParams,
  DeleteRoleGroupParams,
  FindClientRoleGroupsParams,
  FindRoleGroupsParams,
  GetClientRoleGroupByKeyParams,
  GetClientRoleGroupParams,
  GetRoleGroupByKeyParams,
  GetRoleGroupParams,
  RoleGroup,
  UpdateRoleGroupParams,
} from "../types/roleGroup";
import { requireId } from "../utils/ids";
import { clientTenantPath, clientTenantRecordPath, segment, tenantPath, tenantRecordPath } from "./paths";

const collection = "role-groups";

export const createRoleGroupApi = (apiConfig: ApiConfig) => ({
  find(params: FindRoleGroupsParams, options?: RequestOptions): Promise<PaginatedResponse<RoleGroup>> {
    const { tenant_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<RoleGroup>>(tenantPath(tenant_id, collection), {
      ...options,
      params: query,
    });
  },

  get(params: GetRoleGroupParams, options?: RequestOptions): Promise<RoleGroup> {
    return apiConfig.httpClient.get<RoleGroup>(tenantRecordPath(params.tenant_id, collection, params.id), options);
  },

  getByKey(params: GetRoleGroupByKeyParams, options?: RequestOptions): Promise<RoleGroup> {
    return apiConfig.httpClient.get<RoleGroup>(
      tenantPath(params.tenant_id, `${collection}/by-key/${segment(params.key)}`),
      options,
    );
  },

  create(params: CreateRoleGroupParams, options?: RequestOptions): Promise<RoleGroup> {
    requireId(params.id, "role group");
    const { tenant_id, ...body } = params;
    return apiConfig.httpClient.post<RoleGroup>(tenantPath(tenant_id, collection), body, options);
  },

  update(params: UpdateRoleGroupParams, options?: RequestOptions): Promise<RoleGroup> {
    const { tenant_id, id, ...body } = params;
    return apiConfig.httpClient.put<RoleGroup>(tenantRecordPath(tenant_id, collection, id), body, options);
  },

  delete(params: DeleteRoleGroupParams, options?: RequestOptions): Promise<DeletedResponse> {
    return apiConfig.httpClient.delete<DeletedResponse>(tenantRecordPath(params.tenant_id, collection, params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },
});

export function createClientRoleGroupApi(httpClient: HttpClient) {
  return {
    find(params: FindClientRoleGroupsParams, options?: RequestOptions): Promise<PaginatedResponse<ClientRoleGroup>> {
      const { tenant_id, company_id, company_location_id, limit, cursor, market_id, language } = params;
      return httpClient.get<PaginatedResponse<ClientRoleGroup>>(clientTenantPath(tenant_id, collection), {
        ...options,
        params: {
          sales_channel_id: requireId(params.sales_channel_id, "sales channel"),
          ...(market_id !== undefined ? { market_id } : {}),
          ...(language !== undefined ? { language } : {}),
          ...(company_id !== undefined ? { company_id } : {}),
          ...(company_location_id !== undefined ? { company_location_id } : {}),
          ...(limit !== undefined ? { limit } : {}),
          ...(cursor !== undefined ? { cursor } : {}),
        },
      });
    },

    get(params: GetClientRoleGroupParams, options?: RequestOptions): Promise<ClientRoleGroup> {
      const { tenant_id, id, company_id, company_location_id, market_id, language } = params;
      return httpClient.get<ClientRoleGroup>(clientTenantRecordPath(tenant_id, collection, id), {
        ...options,
        params: {
          sales_channel_id: requireId(params.sales_channel_id, "sales channel"),
          ...(market_id !== undefined ? { market_id } : {}),
          ...(language !== undefined ? { language } : {}),
          ...(company_id !== undefined ? { company_id } : {}),
          ...(company_location_id !== undefined ? { company_location_id } : {}),
        },
      });
    },

    getByKey(params: GetClientRoleGroupByKeyParams, options?: RequestOptions): Promise<ClientRoleGroup> {
      const { tenant_id, key, company_id, company_location_id, market_id, language } = params;
      return httpClient.get<ClientRoleGroup>(
        clientTenantPath(tenant_id, `${collection}/by-key/${segment(key)}`),
        {
          ...options,
          params: {
            sales_channel_id: requireId(params.sales_channel_id, "sales channel"),
            ...(market_id !== undefined ? { market_id } : {}),
            ...(language !== undefined ? { language } : {}),
            ...(company_id !== undefined ? { company_id } : {}),
            ...(company_location_id !== undefined ? { company_location_id } : {}),
          },
        },
      );
    },
  };
}
