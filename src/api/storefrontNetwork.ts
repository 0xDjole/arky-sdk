import type { HttpClient } from "../types/httpClient";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type { Category, FindStorefrontNetworkCategoriesParams } from "../types/content";
import type {
  FindStorefrontNetworkTenantsByIdsParams,
  SearchStorefrontNetworkBookingResourcesParams,
  SearchStorefrontNetworkBookingServicesParams,
  SearchStorefrontNetworkTenantsParams,
  StorefrontNetworkBookingResource,
  StorefrontNetworkBookingService,
  StorefrontNetworkTenant,
} from "../types/storefront";
import { segment } from "./paths";

export function createStorefrontNetworkApi(publicHttpClient: HttpClient, networkTenantId: string) {
  const base = `/v1/storefront/networks/${segment(networkTenantId)}`;
  return {
    get(options?: RequestOptions): Promise<StorefrontNetworkTenant> {
      return publicHttpClient.get<StorefrontNetworkTenant>(base, options);
    },

    tenants: {
      search(
        params: SearchStorefrontNetworkTenantsParams = {},
        options?: RequestOptions,
      ): Promise<PaginatedResponse<StorefrontNetworkTenant>> {
        return publicHttpClient.get<PaginatedResponse<StorefrontNetworkTenant>>(`${base}/tenants`, {
          ...options,
          params: {
            query: params.query,
            city: params.city,
            category_ids: params.category_ids,
            limit: params.limit,
            cursor: params.cursor,
          },
        });
      },

      findByIds(
        params: FindStorefrontNetworkTenantsByIdsParams,
        options?: RequestOptions,
      ): Promise<PaginatedResponse<StorefrontNetworkTenant>> {
        return publicHttpClient.get<PaginatedResponse<StorefrontNetworkTenant>>(`${base}/tenants`, {
          ...options,
          params: { ids: params.ids },
        });
      },
    },

    bookingResources: {
      search(
        params: SearchStorefrontNetworkBookingResourcesParams = {},
        options?: RequestOptions,
      ): Promise<PaginatedResponse<StorefrontNetworkBookingResource>> {
        return publicHttpClient.get<PaginatedResponse<StorefrontNetworkBookingResource>>(`${base}/booking-resources`, {
          ...options,
          params: { query: params.query, category_id: params.category_id, limit: params.limit, cursor: params.cursor },
        });
      },
    },

    bookingServices: {
      search(
        params: SearchStorefrontNetworkBookingServicesParams = {},
        options?: RequestOptions,
      ): Promise<PaginatedResponse<StorefrontNetworkBookingService>> {
        return publicHttpClient.get<PaginatedResponse<StorefrontNetworkBookingService>>(`${base}/booking-services`, {
          ...options,
          params: { query: params.query, category_id: params.category_id, limit: params.limit, cursor: params.cursor },
        });
      },
    },

    categories: {
      find(params: FindStorefrontNetworkCategoriesParams = {}, options?: RequestOptions): Promise<PaginatedResponse<Category>> {
        return publicHttpClient.get<PaginatedResponse<Category>>(`${base}/categories`, {
          ...options,
          params: { type: params.type, parent_id: params.parent_id, limit: params.limit, cursor: params.cursor },
        });
      },
    },
  };
}
