import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  AvailabilityResponse,
  BookingOffering,
  BookingOfferingFindParams,
  BookingResource,
  BookingResourceFindParams,
  BookingService,
  BookingServiceFindParams,
  StorefrontBookingService,
  CreateBookingOfferingParams,
  CreateBookingResourceParams,
  CreateBookingServiceParams,
  DeleteBookingOfferingParams,
  DeleteBookingResourceParams,
  DeleteBookingServiceParams,
  FindBookingResourcesByIdentityParams,
  FindParentBookingResourcesParams,
  FindResourceBookingOfferingsParams,
  FindServiceBookingOfferingsParams,
  GetAvailabilityParams,
  GetBookingOfferingByKeyParams,
  GetBookingOfferingParams,
  GetBookingResourceByKeyParams,
  GetBookingResourceParams,
  GetBookingServiceByKeyParams,
  GetBookingServiceParams,
  ReleaseBookingResourceHoldsParams,
  ReleasedBookingResourceHolds,
  UpdateBookingOfferingParams,
  UpdateBookingResourceLocationHoursParams,
  UpdateBookingResourceParams,
  UpdateBookingServiceParams,
} from "../types/product";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, spacePath, spaceRecordPath } from "./paths";

export const createBookingServiceApi = (apiConfig: ApiConfig) => ({
  find(params: BookingServiceFindParams, options?: RequestOptions): Promise<PaginatedResponse<StorefrontBookingService>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<StorefrontBookingService>>(
      spacePath(space_id, "booking-services/query"),
      body,
      options,
    );
  },

  get(params: GetBookingServiceParams, options?: RequestOptions): Promise<BookingService> {
    return apiConfig.httpClient.get<BookingService>(
      spaceRecordPath(params.space_id, "booking-services", params.id),
      options,
    );
  },

  getByKey(params: GetBookingServiceByKeyParams, options?: RequestOptions): Promise<BookingService> {
    return apiConfig.httpClient.get<BookingService>(
      spacePath(params.space_id, `booking-services/by-key/${segment(params.key)}`),
      options,
    );
  },

  getAvailability(params: GetAvailabilityParams, options?: RequestOptions): Promise<AvailabilityResponse> {
    const { space_id, selection, ...query } = params;
    return apiConfig.httpClient.get<AvailabilityResponse>(spacePath(space_id, "booking-services/availability"), {
      ...options,
      params: { ...query, ...(selection ? { selection: JSON.stringify(selection) } : {}) },
    });
  },

  create(params: CreateBookingServiceParams, options?: RequestOptions): Promise<BookingService> {
    requireId(params.id, "booking service");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<BookingService>(spacePath(space_id, "booking-services"), body, options);
  },

  update(params: UpdateBookingServiceParams, options?: RequestOptions): Promise<BookingService> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<BookingService>(spaceRecordPath(space_id, "booking-services", id), body, options);
  },

  delete(params: DeleteBookingServiceParams, options?: RequestOptions): Promise<BookingService> {
    return apiConfig.httpClient.delete<BookingService>(
      spaceRecordPath(params.space_id, "booking-services", params.id),
      { ...options, params: { expected_updated_at: params.expected_updated_at } },
    );
  },
});

export const createBookingResourceApi = (apiConfig: ApiConfig) => ({
  find(params: BookingResourceFindParams, options?: RequestOptions): Promise<PaginatedResponse<BookingResource>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<BookingResource>>(
      spacePath(space_id, "booking-resources/query"),
      body,
      options,
    );
  },

  get(params: GetBookingResourceParams, options?: RequestOptions): Promise<BookingResource> {
    return apiConfig.httpClient.get<BookingResource>(
      spaceRecordPath(params.space_id, "booking-resources", params.id),
      options,
    );
  },

  getByKey(params: GetBookingResourceByKeyParams, options?: RequestOptions): Promise<BookingResource> {
    return apiConfig.httpClient.get<BookingResource>(
      spacePath(params.space_id, `booking-resources/by-key/${segment(params.key)}`),
      options,
    );
  },

  create(params: CreateBookingResourceParams, options?: RequestOptions): Promise<BookingResource> {
    requireId(params.id, "booking resource");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<BookingResource>(spacePath(space_id, "booking-resources"), body, options);
  },

  update(params: UpdateBookingResourceParams, options?: RequestOptions): Promise<BookingResource> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<BookingResource>(spaceRecordPath(space_id, "booking-resources", id), body, options);
  },

  delete(params: DeleteBookingResourceParams, options?: RequestOptions): Promise<BookingResource> {
    return apiConfig.httpClient.delete<BookingResource>(
      spaceRecordPath(params.space_id, "booking-resources", params.id),
      { ...options, params: { expected_updated_at: params.expected_updated_at } },
    );
  },

  findParent(params: FindParentBookingResourcesParams, options?: RequestOptions): Promise<PaginatedResponse<BookingResource>> {
    return apiConfig.httpClient.get<PaginatedResponse<BookingResource>>(spacePath(params.space_id, "booking-resources/parent"), {
      ...options,
      params: { limit: params.limit, cursor: params.cursor },
    });
  },

  findByIdentity(params: FindBookingResourcesByIdentityParams, options?: RequestOptions): Promise<PaginatedResponse<BookingResource>> {
    return apiConfig.httpClient.get<PaginatedResponse<BookingResource>>(spacePath(params.space_id, "booking-resources"), {
      ...options,
      params: { identity_id: requireId(params.identity_id, "person"), limit: params.limit, cursor: params.cursor },
    });
  },

  updateLocationHours(params: UpdateBookingResourceLocationHoursParams, options?: RequestOptions): Promise<BookingResource> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<BookingResource>(
      `${spaceRecordPath(space_id, "booking-resources", id)}/location-hours`,
      body,
      options,
    );
  },

  releaseHolds(params: ReleaseBookingResourceHoldsParams, options?: RequestOptions): Promise<ReleasedBookingResourceHolds> {
    return apiConfig.httpClient.post<ReleasedBookingResourceHolds>(
      `${spaceRecordPath(params.space_id, "booking-resources", params.id)}/holds/release`,
      { date: params.date },
      options,
    );
  },
});

export const createBookingOfferingApi = (apiConfig: ApiConfig) => ({
  find(params: BookingOfferingFindParams, options?: RequestOptions): Promise<PaginatedResponse<BookingOffering>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<BookingOffering>>(
      spacePath(space_id, "booking-offerings/query"),
      body,
      options,
    );
  },

  findByService(params: FindServiceBookingOfferingsParams, options?: RequestOptions): Promise<PaginatedResponse<BookingOffering>> {
    return apiConfig.httpClient.get<PaginatedResponse<BookingOffering>>(
      spacePath(params.space_id, `booking-offerings/by-service/${segment(requireId(params.booking_service_id, "booking service"))}`),
      { ...options, params: { limit: params.limit, cursor: params.cursor } },
    );
  },

  findByResource(params: FindResourceBookingOfferingsParams, options?: RequestOptions): Promise<PaginatedResponse<BookingOffering>> {
    return apiConfig.httpClient.get<PaginatedResponse<BookingOffering>>(
      spacePath(params.space_id, `booking-offerings/by-resource/${segment(requireId(params.booking_resource_id, "booking resource"))}`),
      { ...options, params: { limit: params.limit, cursor: params.cursor } },
    );
  },

  get(params: GetBookingOfferingParams, options?: RequestOptions): Promise<BookingOffering> {
    return apiConfig.httpClient.get<BookingOffering>(
      spaceRecordPath(params.space_id, "booking-offerings", params.id),
      options,
    );
  },

  getByKey(params: GetBookingOfferingByKeyParams, options?: RequestOptions): Promise<BookingOffering> {
    return apiConfig.httpClient.get<BookingOffering>(
      spacePath(params.space_id, `booking-offerings/by-key/${segment(params.key)}`),
      options,
    );
  },

  create(params: CreateBookingOfferingParams, options?: RequestOptions): Promise<BookingOffering> {
    requireId(params.id, "booking offering");
    for (const rule of params.rules) requireId(rule.id, "booking offering rule");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<BookingOffering>(spacePath(space_id, "booking-offerings"), body, options);
  },

  update(params: UpdateBookingOfferingParams, options?: RequestOptions): Promise<BookingOffering> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<BookingOffering>(spaceRecordPath(space_id, "booking-offerings", id), body, options);
  },

  delete(params: DeleteBookingOfferingParams, options?: RequestOptions): Promise<BookingOffering> {
    return apiConfig.httpClient.delete<BookingOffering>(
      spaceRecordPath(params.space_id, "booking-offerings", params.id),
      { ...options, params: { expected_updated_at: params.expected_updated_at } },
    );
  },
});
