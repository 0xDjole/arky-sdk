import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type { HttpClient } from "../types/httpClient";
import type {
  BatchPricesParams,
  CatalogAccess,
  CatalogContext,
  CatalogItem,
  CatalogReadOptions,
  CopyPricesParams,
  CreatePriceParams,
  DeletePriceParams,
  FindClientCatalogItemsParams,
  FindPricesParams,
  GetClientCatalogAccessParams,
  GetPriceParams,
  Price,
  PriceBatchItemResult,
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
    const { tenant_id, tier, market_id, parent, limit, cursor } = params;
    return apiConfig.httpClient.get<PaginatedResponse<Price>>(tenantPath(tenant_id, collection), {
      ...options,
      params: {
        ...(tier !== undefined ? { tier } : {}),
        ...(market_id !== undefined ? { market_id } : {}),
        ...(parent !== undefined ? { parent } : {}),
        ...(limit !== undefined ? { limit } : {}),
        ...(cursor !== undefined ? { cursor } : {}),
      },
    });
  },

  get(params: GetPriceParams, options?: RequestOptions): Promise<Price> {
    return apiConfig.httpClient.get<Price>(tenantRecordPath(params.tenant_id, collection, params.id), options);
  },

  create(params: CreatePriceParams, options?: RequestOptions): Promise<Price> {
    requireId(params.id, "price");
    const { tenant_id, changes, ...body } = params;
    return apiConfig.httpClient.post<Price>(
      tenantPath(tenant_id, collection),
      { ...body, changes: changes ?? [] },
      options,
    );
  },

  update(params: UpdatePriceParams, options?: RequestOptions): Promise<Price> {
    const { tenant_id, id, changes, ...body } = params;
    return apiConfig.httpClient.put<Price>(
      tenantRecordPath(tenant_id, collection, id),
      { ...body, changes: changes ?? [] },
      options,
    );
  },

  delete(params: DeletePriceParams, options?: RequestOptions): Promise<DeletedResponse> {
    return apiConfig.httpClient.delete<DeletedResponse>(
      tenantRecordPath(params.tenant_id, collection, params.id),
      options,
    );
  },

  batch(params: BatchPricesParams, options?: RequestOptions): Promise<PriceBatchItemResult[]> {
    const { tenant_id, operations } = params;
    const normalized = operations.map((operation) => {
      if (operation.type === "delete") return operation;
      return { ...operation, changes: operation.changes ?? [] };
    });
    return apiConfig.httpClient.post<PriceBatchItemResult[]>(
      tenantPath(tenant_id, `${collection}/batch`),
      { operations: normalized },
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
          ...(params.language !== undefined ? { language: params.language } : {}),
          ...(params.company_id !== undefined ? { company_id: params.company_id } : {}),
          ...(params.company_location_id !== undefined ? { company_location_id: params.company_location_id } : {}),
        },
      });
    },

    findItems(params: FindClientCatalogItemsParams, options?: RequestOptions): Promise<PaginatedResponse<CatalogItem>> {
      return httpClient.get<PaginatedResponse<CatalogItem>>(clientTenantPath(params.tenant_id, "catalog-items"), {
        ...options,
        params: {
          sales_channel_id: requireId(params.sales_channel_id, "sales channel"),
          tier: params.tier,
          ...(params.market_id !== undefined ? { market_id: params.market_id } : {}),
          ...(params.language !== undefined ? { language: params.language } : {}),
          ...(params.company_id !== undefined ? { company_id: params.company_id } : {}),
          ...(params.company_location_id !== undefined ? { company_location_id: params.company_location_id } : {}),
          ...(params.include_price !== undefined ? { include_price: params.include_price } : {}),
          ...(params.selection !== undefined ? { selection: params.selection } : {}),
          ...(params.limit !== undefined ? { limit: params.limit } : {}),
          ...(params.cursor !== undefined ? { cursor: params.cursor } : {}),
        },
      });
    },
  };
}
