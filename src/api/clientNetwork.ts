import type { HttpClient } from "../types/httpClient";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  ClientNetworkBookingResource,
  ClientNetworkBookingService,
  ClientNetworkTenant,
  FindClientNetworkTenantsByIdsParams,
  GetClientNetworkTenantParams,
  SearchClientNetworkBookingResourcesParams,
  SearchClientNetworkBookingServicesParams,
  SearchClientNetworkTenantsParams,
} from "../types/client";
import { clientNetworkPath } from "./paths";

export function createClientNetworkApi(publicHttpClient: HttpClient) {
  return {
    get(params: GetClientNetworkTenantParams, options?: RequestOptions): Promise<ClientNetworkTenant> {
      return publicHttpClient.get<ClientNetworkTenant>(clientNetworkPath(params.network_tenant_id), options);
    },

    tenants: {
      search(
        params: SearchClientNetworkTenantsParams,
        options?: RequestOptions,
      ): Promise<PaginatedResponse<ClientNetworkTenant>> {
        return publicHttpClient.get<PaginatedResponse<ClientNetworkTenant>>(
          clientNetworkPath(params.network_tenant_id, "tenants"),
          {
            ...options,
            params: {
              query: params.query,
              city: params.city,
              record_ids: params.record_ids,
              limit: params.limit,
              cursor: params.cursor,
            },
          },
        );
      },

      findByIds(
        params: FindClientNetworkTenantsByIdsParams,
        options?: RequestOptions,
      ): Promise<PaginatedResponse<ClientNetworkTenant>> {
        return publicHttpClient.get<PaginatedResponse<ClientNetworkTenant>>(
          clientNetworkPath(params.network_tenant_id, "tenants"),
          {
            ...options,
            params: { ids: params.ids },
          },
        );
      },
    },

    bookingResources: {
      search(
        params: SearchClientNetworkBookingResourcesParams,
        options?: RequestOptions,
      ): Promise<PaginatedResponse<ClientNetworkBookingResource>> {
        return publicHttpClient.get<PaginatedResponse<ClientNetworkBookingResource>>(
          clientNetworkPath(params.network_tenant_id, "booking-resources"),
          {
            ...options,
            params: { query: params.query, record_id: params.record_id, limit: params.limit, cursor: params.cursor },
          },
        );
      },
    },

    bookingServices: {
      search(
        params: SearchClientNetworkBookingServicesParams,
        options?: RequestOptions,
      ): Promise<PaginatedResponse<ClientNetworkBookingService>> {
        return publicHttpClient.get<PaginatedResponse<ClientNetworkBookingService>>(
          clientNetworkPath(params.network_tenant_id, "booking-services"),
          {
            ...options,
            params: { query: params.query, record_id: params.record_id, limit: params.limit, cursor: params.cursor },
          },
        );
      },
    },
  };
}
