import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type { HttpClient } from "../types/httpClient";
import type {
  BatchPricesParams,
  BatchPricesResult,
  CatalogAccess,
  CatalogContext,
  CatalogItem,
  CatalogReadOptions,
  ClientPrice,
  CopyPricesParams,
  CreatePriceParams,
  DeletePriceParams,
  FindClientCatalogItemsParams,
  FindClientPricesParams,
  FindPricesParams,
  GetClientCatalogAccessParams,
  GetClientCatalogItemByParentParams,
  GetPriceParams,
  Price,
  PriceCopyResult,
  UpdatePriceParams,
} from "../types/price";
import { requireId } from "../utils/ids";
import { clientTenantPath, tenantPath, tenantRecordPath } from "./paths";

const collection = "prices";

export function catalogContextQuery(params: CatalogContext) {
  return {
    sales_channel_id: requireId(params.sales_channel_id, "sales channel"),
    ...(params.market_id !== undefined ? { market_id: requireId(params.market_id, "market") } : {}),
    ...(params.tier !== undefined ? { tier: params.tier } : {}),
    ...(params.language !== undefined ? { language: params.language } : {}),
    ...(params.company_id !== undefined ? { company_id: params.company_id } : {}),
    ...(params.company_location_id !== undefined ? { company_location_id: params.company_location_id } : {}),
  };
}

export function catalogQuery(params: CatalogReadOptions) {
  return {
    ...catalogContextQuery(params),
    ...(params.include_price !== undefined ? { include_price: params.include_price } : {}),
  };
}

export const createPriceApi = (apiConfig: ApiConfig) => ({
  find(params: FindPricesParams, options?: RequestOptions): Promise<PaginatedResponse<Price>> {
    const { tenant_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<Price>>(tenantPath(tenant_id, collection), {
      ...options,
      params: query,
    });
  },

  get(params: GetPriceParams, options?: RequestOptions): Promise<Price> {
    return apiConfig.httpClient.get<Price>(tenantRecordPath(params.tenant_id, collection, params.id), options);
  },

  create(params: CreatePriceParams, options?: RequestOptions): Promise<Price> {
    requireId(params.id, "price");
    const { tenant_id, ...body } = params;
    return apiConfig.httpClient.post<Price>(tenantPath(tenant_id, collection), body, options);
  },

  update(params: UpdatePriceParams, options?: RequestOptions): Promise<Price> {
    const { tenant_id, id, ...body } = params;
    return apiConfig.httpClient.put<Price>(tenantRecordPath(tenant_id, collection, id), body, options);
  },

  delete(params: DeletePriceParams, options?: RequestOptions): Promise<DeletedResponse> {
    return apiConfig.httpClient.delete<DeletedResponse>(tenantRecordPath(params.tenant_id, collection, params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },

  batch(params: BatchPricesParams, options?: RequestOptions): Promise<BatchPricesResult> {
    const { tenant_id, operations } = params;
    return apiConfig.httpClient.post<BatchPricesResult>(
      tenantPath(tenant_id, `${collection}/batch`),
      { operations },
      options,
    );
  },

  copy(params: CopyPricesParams, options?: RequestOptions): Promise<PriceCopyResult> {
    const { tenant_id, ...body } = params;
    return apiConfig.httpClient.post<PriceCopyResult>(
      tenantPath(tenant_id, `${collection}/copy`),
      body,
      options,
    );
  },
});

export function createClientCatalogApi(httpClient: HttpClient) {
  return {
    getAccess(params: GetClientCatalogAccessParams, options?: RequestOptions): Promise<CatalogAccess> {
      return httpClient.get<CatalogAccess>(clientTenantPath(params.tenant_id, "catalog-access"), {
        ...options,
        params: {
          sales_channel_id: requireId(params.sales_channel_id, "sales channel"),
          ...(params.market_id !== undefined ? { market_id: params.market_id } : {}),
          ...(params.tier !== undefined ? { tier: params.tier } : {}),
          ...(params.company_id !== undefined ? { company_id: params.company_id } : {}),
          ...(params.company_location_id !== undefined ? { company_location_id: params.company_location_id } : {}),
        },
      });
    },

    findItems(params: FindClientCatalogItemsParams, options?: RequestOptions): Promise<PaginatedResponse<CatalogItem>> {
      return httpClient.get<PaginatedResponse<CatalogItem>>(clientTenantPath(params.tenant_id, "catalog-items"), {
        ...options,
        params: {
          ...catalogQuery(params),
          selection: params.selection,
          query: params.query,
          category_id: params.category_id,
          role_group_id: params.role_group_id,
          eligible_only: params.eligible_only,
          sort_direction: params.sort_direction,
          limit: params.limit,
          cursor: params.cursor,
        },
      });
    },

    getItemByParent(params: GetClientCatalogItemByParentParams, options?: RequestOptions): Promise<CatalogItem> {
      return httpClient.get<CatalogItem>(clientTenantPath(params.tenant_id, "catalog-items/by-parent"), {
        ...options,
        params: {
          ...catalogContextQuery(params),
          item: params.item,
        },
      });
    },

    findPrices(params: FindClientPricesParams, options?: RequestOptions): Promise<PaginatedResponse<ClientPrice>> {
      return httpClient.get<PaginatedResponse<ClientPrice>>(clientTenantPath(params.tenant_id, collection), {
        ...options,
        params: {
          ...catalogQuery(params),
          target_type: params.target_type,
          product_id: params.product_id,
          variant_id: params.variant_id,
          booking_service_id: params.booking_service_id,
          offering_id: params.offering_id,
          role_group_id: params.role_group_id,
          role_id: params.role_id,
          limit: params.limit,
          cursor: params.cursor,
        },
      });
    },
  };
}
