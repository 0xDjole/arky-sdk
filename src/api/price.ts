import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type { HttpClient } from "../types/httpClient";
import type {
  BatchPricesParams,
  CatalogAccess,
  CatalogContext,
  CatalogFindParams,
  CatalogItem,
  CatalogReadOptions,
  CopyPricesParams,
  CreatePriceParams,
  DeletePriceParams,
  FindPricesParams,
  GetCatalogAccessParams,
  GetPriceParams,
  Price,
  PriceBatchItemResult,
  PriceCopyResult,
  UpdatePriceParams,
} from "../types/price";
import type {
  AvailabilityResponse,
  ClientBookingOffering,
  ClientBookingResource,
  ClientBookingService,
  ClientProduct,
  ClientProductVariant,
  FindClientBookingOfferingsByIdsParams,
  FindClientBookingOfferingsParams,
  FindClientBookingResourcesByIdsParams,
  FindClientBookingServicesByIdsParams,
  FindClientProductVariantsByIdsParams,
  FindClientProductVariantsParams,
  FindClientProductsByIdsParams,
  GetClientAvailabilityParams,
  GetClientBookingOfferingParams,
  GetClientBookingResourceParams,
  GetClientBookingServiceByKeyParams,
  GetClientBookingServiceParams,
  GetClientProductByKeyParams,
  GetClientProductParams,
  GetClientProductVariantByIdParams,
  GetClientProductVariantParams,
} from "../types/product";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, tenantPath, tenantRecordPath } from "./paths";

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
    const { space_id, tier, market_id, parent, limit, cursor } = params;
    return apiConfig.httpClient.get<PaginatedResponse<Price>>(tenantPath(space_id, collection), {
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
    return apiConfig.httpClient.get<Price>(tenantRecordPath(params.space_id, collection, params.id), options);
  },

  create(params: CreatePriceParams, options?: RequestOptions): Promise<Price> {
    requireId(params.id, "price");
    const { space_id, changes, ...body } = params;
    return apiConfig.httpClient.post<Price>(
      tenantPath(space_id, collection),
      { ...body, changes: changes ?? [] },
      options,
    );
  },

  update(params: UpdatePriceParams, options?: RequestOptions): Promise<Price> {
    const { space_id, id, changes, ...body } = params;
    return apiConfig.httpClient.put<Price>(
      tenantRecordPath(space_id, collection, id),
      { ...body, changes: changes ?? [] },
      options,
    );
  },

  delete(params: DeletePriceParams, options?: RequestOptions): Promise<DeletedResponse> {
    return apiConfig.httpClient.delete<DeletedResponse>(
      tenantRecordPath(params.space_id, collection, params.id),
      options,
    );
  },

  batch(params: BatchPricesParams, options?: RequestOptions): Promise<PriceBatchItemResult[]> {
    const { space_id, operations } = params;
    const normalized = operations.map((operation) => {
      if (operation.type === "delete") return operation;
      return { ...operation, changes: operation.changes ?? [] };
    });
    return apiConfig.httpClient.post<PriceBatchItemResult[]>(
      tenantPath(space_id, `${collection}/batch`),
      { operations: normalized },
      options,
    );
  },

  copy(params: CopyPricesParams, options?: RequestOptions): Promise<PriceCopyResult> {
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PriceCopyResult>(
      tenantPath(space_id, `${collection}/copy`),
      body,
      options,
    );
  },
});

export function createCatalogApi(httpClient: HttpClient) {
  return {
    find(params: CatalogFindParams, options?: RequestOptions): Promise<PaginatedResponse<CatalogItem>> {
      checkFlatQuery(params);
      const { space_id, ...body } = params;
      return httpClient.post<PaginatedResponse<CatalogItem>>(tenantPath(space_id, "catalog-items/query"), body, options);
    },

    getAccess(params: GetCatalogAccessParams, options?: RequestOptions): Promise<CatalogAccess> {
      return httpClient.get<CatalogAccess>(tenantPath(params.space_id, "catalog-access"), {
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

    getProduct(params: GetClientProductParams, options?: RequestOptions): Promise<ClientProduct> {
      const identifier = "id" in params ? params.id : params.slug;
      if (!identifier) throw new TypeError("A product read needs its id or its slug; a key is read with getProductByKey");
      return httpClient.get<ClientProduct>(tenantRecordPath(params.space_id, "catalog-items/products", identifier), {
        ...options,
        params: catalogContextQuery(params),
      });
    },

    getProductByKey(params: GetClientProductByKeyParams, options?: RequestOptions): Promise<ClientProduct> {
      return httpClient.get<ClientProduct>(
        tenantPath(params.space_id, `catalog-items/products/by-key/${segment(params.key)}`),
        { ...options, params: catalogContextQuery(params) },
      );
    },

    findProductsByIds(params: FindClientProductsByIdsParams, options?: RequestOptions): Promise<PaginatedResponse<ClientProduct>> {
      return httpClient.get<PaginatedResponse<ClientProduct>>(tenantPath(params.space_id, "catalog-items/products"), {
        ...options,
        params: { ids: params.ids, ...catalogContextQuery(params) },
      });
    },

    findProductVariants(
      params: FindClientProductVariantsParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<ClientProductVariant>> {
      return httpClient.get<PaginatedResponse<ClientProductVariant>>(
        `${tenantRecordPath(params.space_id, "catalog-items/products", params.product_id)}/variants`,
        {
          ...options,
          params: {
            ...catalogQuery(params),
            ...(params.limit !== undefined ? { limit: params.limit } : {}),
            ...(params.cursor !== undefined ? { cursor: params.cursor } : {}),
          },
        },
      );
    },

    findProductVariantsByIds(
      params: FindClientProductVariantsByIdsParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<ClientProductVariant>> {
      return httpClient.get<PaginatedResponse<ClientProductVariant>>(
        tenantPath(params.space_id, "catalog-items/product-variants"),
        { ...options, params: { ids: params.ids, ...catalogQuery(params) } },
      );
    },

    getProductVariantById(
      params: GetClientProductVariantByIdParams,
      options?: RequestOptions,
    ): Promise<ClientProductVariant> {
      return httpClient.get<ClientProductVariant>(
        tenantRecordPath(params.space_id, "catalog-items/product-variants", params.id),
        { ...options, params: catalogQuery(params) },
      );
    },

    getProductVariant(params: GetClientProductVariantParams, options?: RequestOptions): Promise<ClientProductVariant> {
      return httpClient.get<ClientProductVariant>(
        `${tenantRecordPath(params.space_id, "catalog-items/products", params.product_id)}/variants/${segment(params.id)}`,
        { ...options, params: catalogQuery(params) },
      );
    },

    getBookingService(params: GetClientBookingServiceParams, options?: RequestOptions): Promise<ClientBookingService> {
      const identifier = "id" in params ? params.id : params.slug;
      if (!identifier) {
        throw new TypeError("A booking service read needs its id or its slug; a key is read with getBookingServiceByKey");
      }
      return httpClient.get<ClientBookingService>(
        tenantRecordPath(params.space_id, "catalog-items/booking-services", identifier),
        { ...options, params: catalogContextQuery(params) },
      );
    },

    getBookingServiceByKey(
      params: GetClientBookingServiceByKeyParams,
      options?: RequestOptions,
    ): Promise<ClientBookingService> {
      return httpClient.get<ClientBookingService>(
        tenantPath(params.space_id, `catalog-items/booking-services/by-key/${segment(params.key)}`),
        { ...options, params: catalogContextQuery(params) },
      );
    },

    findBookingServicesByIds(
      params: FindClientBookingServicesByIdsParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<ClientBookingService>> {
      return httpClient.get<PaginatedResponse<ClientBookingService>>(
        tenantPath(params.space_id, "catalog-items/booking-services"),
        { ...options, params: { ids: params.ids, ...catalogQuery(params) } },
      );
    },

    getBookingServiceAvailability(params: GetClientAvailabilityParams, options?: RequestOptions): Promise<AvailabilityResponse> {
      return httpClient.get<AvailabilityResponse>(
        tenantPath(params.space_id, "catalog-items/booking-services/availability"),
        {
          ...options,
          params: {
            ...catalogQuery(params),
            ...(params.selection ? { selection: JSON.stringify(params.selection) } : {}),
            booking_service_id: params.booking_service_id,
            tenant_location_id: params.tenant_location_id,
            booking_resource_id: params.booking_resource_id,
            from: params.from,
            to: params.to,
            limit: params.limit,
            cursor: params.cursor,
          },
        },
      );
    },

    findBookingServiceOfferings(
      params: FindClientBookingOfferingsParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<ClientBookingOffering>> {
      return httpClient.get<PaginatedResponse<ClientBookingOffering>>(
        `${tenantRecordPath(params.space_id, "catalog-items/booking-services", params.booking_service_id)}/offerings`,
        {
          ...options,
          params: {
            ...catalogQuery(params),
            ...(params.limit !== undefined ? { limit: params.limit } : {}),
            ...(params.cursor !== undefined ? { cursor: params.cursor } : {}),
          },
        },
      );
    },

    getBookingOffering(params: GetClientBookingOfferingParams, options?: RequestOptions): Promise<ClientBookingOffering> {
      return httpClient.get<ClientBookingOffering>(
        tenantRecordPath(params.space_id, "catalog-items/booking-offerings", params.id),
        { ...options, params: catalogQuery(params) },
      );
    },

    findBookingOfferingsByIds(
      params: FindClientBookingOfferingsByIdsParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<ClientBookingOffering>> {
      return httpClient.get<PaginatedResponse<ClientBookingOffering>>(
        tenantPath(params.space_id, "catalog-items/booking-offerings"),
        { ...options, params: { ids: params.ids, ...catalogQuery(params) } },
      );
    },

    getBookingResource(params: GetClientBookingResourceParams, options?: RequestOptions): Promise<ClientBookingResource> {
      return httpClient.get<ClientBookingResource>(
        tenantRecordPath(params.space_id, "catalog-items/booking-resources", params.id),
        {
          ...options,
          params: { ...catalogContextQuery(params), offering_id: params.offering_id },
        },
      );
    },

    findBookingResourcesByIds(
      params: FindClientBookingResourcesByIdsParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<ClientBookingResource>> {
      return httpClient.get<PaginatedResponse<ClientBookingResource>>(
        tenantPath(params.space_id, "catalog-items/booking-resources"),
        {
          ...options,
          params: { ids: params.ids, offering_id: params.offering_id, ...catalogContextQuery(params) },
        },
      );
    },
  };
}
