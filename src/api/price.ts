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
  CreatePriceListParams,
  CreatePriceParams,
  DeletePriceListParams,
  DeletePriceParams,
  FindPricesParams,
  GetCatalogAccessParams,
  GetPriceByTargetParams,
  GetPriceListByKeyParams,
  GetPriceListParams,
  GetPriceParams,
  Price,
  PriceBatchItemResult,
  PriceCopyResult,
  PriceList,
  PriceListFindParams,
  UpdatePriceListParams,
  UpdatePriceParams,
} from "../types/price";
import type {
  AvailabilityResponse,
  StorefrontBookingOffering,
  StorefrontBookingResource,
  StorefrontBookingService,
  StorefrontProduct,
  StorefrontProductVariant,
  FindStorefrontBookingOfferingsByIdsParams,
  FindStorefrontBookingOfferingsParams,
  FindStorefrontBookingResourcesByIdsParams,
  FindStorefrontBookingServicesByIdsParams,
  FindStorefrontProductVariantsByIdsParams,
  FindStorefrontProductVariantsParams,
  FindStorefrontProductsByIdsParams,
  GetStorefrontAvailabilityParams,
  GetStorefrontBookingOfferingParams,
  GetStorefrontBookingResourceParams,
  GetStorefrontBookingServiceByKeyParams,
  GetStorefrontBookingServiceParams,
  GetStorefrontProductByKeyParams,
  GetStorefrontProductParams,
  GetStorefrontProductVariantByIdParams,
  GetStorefrontProductVariantParams,
} from "../types/product";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, spacePath, spaceRecordPath } from "./paths";

const collection = "prices";
const priceListCollection = "price-lists";

export const createPriceListApi = (apiConfig: ApiConfig) => ({
  find(params: PriceListFindParams, options?: RequestOptions): Promise<PaginatedResponse<PriceList>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<PriceList>>(
      spacePath(space_id, `${priceListCollection}/query`),
      body,
      options,
    );
  },

  get(params: GetPriceListParams, options?: RequestOptions): Promise<PriceList> {
    return apiConfig.httpClient.get<PriceList>(spaceRecordPath(params.space_id, priceListCollection, params.id), options);
  },

  getByKey(params: GetPriceListByKeyParams, options?: RequestOptions): Promise<PriceList> {
    return apiConfig.httpClient.get<PriceList>(
      spacePath(params.space_id, `${priceListCollection}/by-key/${segment(params.key)}`),
      options,
    );
  },

  create(params: CreatePriceListParams, options?: RequestOptions): Promise<PriceList> {
    requireId(params.id, "price list");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PriceList>(spacePath(space_id, priceListCollection), body, options);
  },

  update(params: UpdatePriceListParams, options?: RequestOptions): Promise<PriceList> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<PriceList>(spaceRecordPath(space_id, priceListCollection, id), body, options);
  },

  delete(params: DeletePriceListParams, options?: RequestOptions): Promise<DeletedResponse> {
    return apiConfig.httpClient.delete<DeletedResponse>(spaceRecordPath(params.space_id, priceListCollection, params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },
});

export function catalogContextQuery(params: CatalogContext) {
  return {
    sales_channel_id: requireId(params.sales_channel_id, "sales channel"),
    ...(params.market_id !== undefined ? { market_id: requireId(params.market_id, "market") } : {}),
    ...(params.price_list_id !== undefined
      ? { price_list_id: requireId(params.price_list_id, "price list") }
      : {}),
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
    const { space_id, price_list_id, market_id, parent, limit, cursor } = params;
    return apiConfig.httpClient.get<PaginatedResponse<Price>>(spacePath(space_id, collection), {
      ...options,
      params: {
        ...(price_list_id !== undefined ? { price_list_id } : {}),
        ...(market_id !== undefined ? { market_id } : {}),
        ...(parent !== undefined ? { parent } : {}),
        ...(limit !== undefined ? { limit } : {}),
        ...(cursor !== undefined ? { cursor } : {}),
      },
    });
  },

  get(params: GetPriceParams, options?: RequestOptions): Promise<Price> {
    return apiConfig.httpClient.get<Price>(spaceRecordPath(params.space_id, collection, params.id), options);
  },

  getByTarget(params: GetPriceByTargetParams, options?: RequestOptions): Promise<Price> {
    const { space_id, market_id, price_list_id, target } = params;
    return apiConfig.httpClient.get<Price>(spacePath(space_id, `${collection}/by-target`), {
      ...options,
      params: {
        market_id: requireId(market_id, "market"),
        price_list_id: requireId(price_list_id, "price list"),
        target,
      },
    });
  },

  create(params: CreatePriceParams, options?: RequestOptions): Promise<Price> {
    requireId(params.id, "price");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<Price>(
      spacePath(space_id, collection),
      body,
      options,
    );
  },

  update(params: UpdatePriceParams, options?: RequestOptions): Promise<Price> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<Price>(
      spaceRecordPath(space_id, collection, id),
      body,
      options,
    );
  },

  delete(params: DeletePriceParams, options?: RequestOptions): Promise<DeletedResponse> {
    return apiConfig.httpClient.delete<DeletedResponse>(
      spaceRecordPath(params.space_id, collection, params.id),
      { ...options, params: { expected_updated_at: params.expected_updated_at } },
    );
  },

  batch(params: BatchPricesParams, options?: RequestOptions): Promise<PriceBatchItemResult[]> {
    const { space_id, operations } = params;
    return apiConfig.httpClient.post<PriceBatchItemResult[]>(
      spacePath(space_id, `${collection}/batch`),
      { operations },
      options,
    );
  },

  copy(params: CopyPricesParams, options?: RequestOptions): Promise<PriceCopyResult> {
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PriceCopyResult>(
      spacePath(space_id, `${collection}/copy`),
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
      return httpClient.post<PaginatedResponse<CatalogItem>>(spacePath(space_id, "catalog-items/query"), body, options);
    },

    getAccess(params: GetCatalogAccessParams, options?: RequestOptions): Promise<CatalogAccess> {
      return httpClient.get<CatalogAccess>(spacePath(params.space_id, "catalog-access"), {
        ...options,
        params: {
          sales_channel_id: requireId(params.sales_channel_id, "sales channel"),
          ...(params.market_id !== undefined ? { market_id: params.market_id } : {}),
          ...(params.company_id !== undefined ? { company_id: params.company_id } : {}),
          ...(params.company_location_id !== undefined ? { company_location_id: params.company_location_id } : {}),
        },
      });
    },

    getProduct(params: GetStorefrontProductParams, options?: RequestOptions): Promise<StorefrontProduct> {
      return httpClient.get<StorefrontProduct>(spaceRecordPath(params.space_id, "catalog-items/products", params.id), {
        ...options,
        params: catalogContextQuery(params),
      });
    },

    getProductByKey(params: GetStorefrontProductByKeyParams, options?: RequestOptions): Promise<StorefrontProduct> {
      return httpClient.get<StorefrontProduct>(
        spacePath(params.space_id, `catalog-items/products/by-key/${segment(params.key)}`),
        { ...options, params: catalogContextQuery(params) },
      );
    },

    findProductsByIds(params: FindStorefrontProductsByIdsParams, options?: RequestOptions): Promise<PaginatedResponse<StorefrontProduct>> {
      return httpClient.get<PaginatedResponse<StorefrontProduct>>(spacePath(params.space_id, "catalog-items/products"), {
        ...options,
        params: { ids: params.ids, ...catalogContextQuery(params) },
      });
    },

    findProductVariants(
      params: FindStorefrontProductVariantsParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<StorefrontProductVariant>> {
      return httpClient.get<PaginatedResponse<StorefrontProductVariant>>(
        `${spaceRecordPath(params.space_id, "catalog-items/products", params.product_id)}/variants`,
        {
          ...options,
          params: {
            ...catalogContextQuery(params),
            include_price: params.include_price ?? false,
            ...(params.limit !== undefined ? { limit: params.limit } : {}),
            ...(params.cursor !== undefined ? { cursor: params.cursor } : {}),
          },
        },
      );
    },

    findProductVariantsByIds(
      params: FindStorefrontProductVariantsByIdsParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<StorefrontProductVariant>> {
      return httpClient.get<PaginatedResponse<StorefrontProductVariant>>(
        spacePath(params.space_id, "catalog-items/product-variants"),
        { ...options, params: { ids: params.ids, ...catalogQuery(params) } },
      );
    },

    getProductVariantById(
      params: GetStorefrontProductVariantByIdParams,
      options?: RequestOptions,
    ): Promise<StorefrontProductVariant> {
      return httpClient.get<StorefrontProductVariant>(
        spaceRecordPath(params.space_id, "catalog-items/product-variants", params.id),
        { ...options, params: catalogQuery(params) },
      );
    },

    getProductVariant(params: GetStorefrontProductVariantParams, options?: RequestOptions): Promise<StorefrontProductVariant> {
      return httpClient.get<StorefrontProductVariant>(
        `${spaceRecordPath(params.space_id, "catalog-items/products", params.product_id)}/variants/${segment(params.id)}`,
        { ...options, params: catalogQuery(params) },
      );
    },

    getBookingService(params: GetStorefrontBookingServiceParams, options?: RequestOptions): Promise<StorefrontBookingService> {
      return httpClient.get<StorefrontBookingService>(
        spaceRecordPath(params.space_id, "catalog-items/booking-services", params.id),
        { ...options, params: catalogContextQuery(params) },
      );
    },

    getBookingServiceByKey(
      params: GetStorefrontBookingServiceByKeyParams,
      options?: RequestOptions,
    ): Promise<StorefrontBookingService> {
      return httpClient.get<StorefrontBookingService>(
        spacePath(params.space_id, `catalog-items/booking-services/by-key/${segment(params.key)}`),
        { ...options, params: catalogContextQuery(params) },
      );
    },

    findBookingServicesByIds(
      params: FindStorefrontBookingServicesByIdsParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<StorefrontBookingService>> {
      return httpClient.get<PaginatedResponse<StorefrontBookingService>>(
        spacePath(params.space_id, "catalog-items/booking-services"),
        { ...options, params: { ids: params.ids, ...catalogQuery(params) } },
      );
    },

    getBookingServiceAvailability(params: GetStorefrontAvailabilityParams, options?: RequestOptions): Promise<AvailabilityResponse> {
      return httpClient.get<AvailabilityResponse>(
        spacePath(params.space_id, "catalog-items/booking-services/availability"),
        {
          ...options,
          params: {
            ...catalogQuery(params),
            ...(params.selection ? { selection: JSON.stringify(params.selection) } : {}),
            booking_service_id: params.booking_service_id,
            location_id: params.location_id,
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
      params: FindStorefrontBookingOfferingsParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<StorefrontBookingOffering>> {
      return httpClient.get<PaginatedResponse<StorefrontBookingOffering>>(
        `${spaceRecordPath(params.space_id, "catalog-items/booking-services", params.booking_service_id)}/offerings`,
        {
          ...options,
          params: {
            ...catalogContextQuery(params),
            include_price: params.include_price ?? false,
            ...(params.limit !== undefined ? { limit: params.limit } : {}),
            ...(params.cursor !== undefined ? { cursor: params.cursor } : {}),
          },
        },
      );
    },

    getBookingOffering(params: GetStorefrontBookingOfferingParams, options?: RequestOptions): Promise<StorefrontBookingOffering> {
      return httpClient.get<StorefrontBookingOffering>(
        spaceRecordPath(params.space_id, "catalog-items/booking-offerings", params.id),
        { ...options, params: catalogQuery(params) },
      );
    },

    findBookingOfferingsByIds(
      params: FindStorefrontBookingOfferingsByIdsParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<StorefrontBookingOffering>> {
      return httpClient.get<PaginatedResponse<StorefrontBookingOffering>>(
        spacePath(params.space_id, "catalog-items/booking-offerings"),
        { ...options, params: { ids: params.ids, ...catalogQuery(params) } },
      );
    },

    getBookingResource(params: GetStorefrontBookingResourceParams, options?: RequestOptions): Promise<StorefrontBookingResource> {
      return httpClient.get<StorefrontBookingResource>(
        spaceRecordPath(params.space_id, "catalog-items/booking-resources", params.id),
        {
          ...options,
          params: { ...catalogContextQuery(params), booking_offering_id: params.booking_offering_id },
        },
      );
    },

    findBookingResourcesByIds(
      params: FindStorefrontBookingResourcesByIdsParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<StorefrontBookingResource>> {
      return httpClient.get<PaginatedResponse<StorefrontBookingResource>>(
        spacePath(params.space_id, "catalog-items/booking-resources/by-ids"),
        {
          ...options,
          params: { ids: params.ids, booking_offering_id: params.booking_offering_id, ...catalogContextQuery(params) },
        },
      );
    },
  };
}
