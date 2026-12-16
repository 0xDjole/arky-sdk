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
  CreateBookingOfferingParams,
  CreateBookingResourceParams,
  CreateBookingServiceParams,
  DeleteBookingOfferingParams,
  DeleteBookingResourceParams,
  DeleteBookingServiceParams,
  FindFieldTargetBookingServicesParams,
  FindParentBookingResourcesParams,
  FindRecordBookingResourcesParams,
  FindResourceBookingOfferingsParams,
  FindServiceBookingOfferingsParams,
  GetAvailabilityParams,
  GetBookingOfferingParams,
  GetBookingResourceByKeyParams,
  GetBookingResourceParams,
  GetBookingServiceByKeyParams,
  GetBookingServiceParams,
  UpdateBookingOfferingParams,
  UpdateBookingResourceLocationHoursParams,
  UpdateBookingResourceParams,
  UpdateBookingServiceParams,
} from "../types/product";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, tenantPath, tenantRecordPath } from "./paths";

export const createBookingServiceApi = (apiConfig: ApiConfig) => ({
  find(params: BookingServiceFindParams, options?: RequestOptions): Promise<PaginatedResponse<BookingService>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<BookingService>>(
      tenantPath(space_id, "booking-services/query"),
      body,
      options,
    );
  },

  findByFieldTarget(params: FindFieldTargetBookingServicesParams, options?: RequestOptions): Promise<PaginatedResponse<BookingService>> {
    return apiConfig.httpClient.get<PaginatedResponse<BookingService>>(
      tenantPath(params.space_id, `booking-services/by-field-target/${segment(requireId(params.field_target_id, "field target"))}`),
      { ...options, params: { limit: params.limit, cursor: params.cursor } },
    );
  },

  get(params: GetBookingServiceParams, options?: RequestOptions): Promise<BookingService> {
    return apiConfig.httpClient.get<BookingService>(
      tenantRecordPath(params.space_id, "booking-services", params.id),
      options,
    );
  },

  getByKey(params: GetBookingServiceByKeyParams, options?: RequestOptions): Promise<BookingService> {
    return apiConfig.httpClient.get<BookingService>(
      tenantPath(params.space_id, `booking-services/by-key/${segment(params.key)}`),
      options,
    );
  },

  getAvailability(params: GetAvailabilityParams, options?: RequestOptions): Promise<AvailabilityResponse> {
    const { space_id, selection, ...query } = params;
    return apiConfig.httpClient.get<AvailabilityResponse>(tenantPath(space_id, "booking-services/availability"), {
      ...options,
      params: { ...query, ...(selection ? { selection: JSON.stringify(selection) } : {}) },
    });
  },

  create(params: CreateBookingServiceParams, options?: RequestOptions): Promise<BookingService> {
    requireId(params.id, "booking service");
    const { space_id } = params;
    const body = { id: params.id, key: params.key, slugs: params.slugs, fields: params.fields, records: params.records, status: params.status, length: params.length, slot_interval: params.slot_interval, booking_window: params.booking_window, self_changes: params.self_changes, conditions: params.conditions, collection_id: params.collection_id, tax_category_id: params.tax_category_id, document_item: params.document_item };
    return apiConfig.httpClient.post<BookingService>(tenantPath(space_id, "booking-services"), body, options);
  },

  update(params: UpdateBookingServiceParams, options?: RequestOptions): Promise<BookingService> {
    const { space_id, id } = params;
    const body = { key: params.key, slugs: params.slugs, fields: params.fields, records: params.records, status: params.status, length: params.length, slot_interval: params.slot_interval, booking_window: params.booking_window, self_changes: params.self_changes, conditions: params.conditions, collection_id: params.collection_id, tax_category_id: params.tax_category_id, document_item: params.document_item, expected_updated_at: params.expected_updated_at };
    return apiConfig.httpClient.put<BookingService>(tenantRecordPath(space_id, "booking-services", id), body, options);
  },

  delete(params: DeleteBookingServiceParams, options?: RequestOptions): Promise<BookingService> {
    return apiConfig.httpClient.delete<BookingService>(
      tenantRecordPath(params.space_id, "booking-services", params.id),
      { ...options, params: { expected_updated_at: params.expected_updated_at } },
    );
  },
});

export const createBookingResourceApi = (apiConfig: ApiConfig) => ({
  find(params: BookingResourceFindParams, options?: RequestOptions): Promise<PaginatedResponse<BookingResource>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<BookingResource>>(
      tenantPath(space_id, "booking-resources/query"),
      body,
      options,
    );
  },

  findByRecord(params: FindRecordBookingResourcesParams, options?: RequestOptions): Promise<PaginatedResponse<BookingResource>> {
    return apiConfig.httpClient.get<PaginatedResponse<BookingResource>>(
      tenantPath(params.space_id, `booking-resources/by-record/${segment(requireId(params.record_id, "record"))}`),
      { ...options, params: { parent_key: params.parent_key, limit: params.limit, cursor: params.cursor } },
    );
  },

  get(params: GetBookingResourceParams, options?: RequestOptions): Promise<BookingResource> {
    return apiConfig.httpClient.get<BookingResource>(
      tenantRecordPath(params.space_id, "booking-resources", params.id),
      options,
    );
  },

  getByKey(params: GetBookingResourceByKeyParams, options?: RequestOptions): Promise<BookingResource> {
    return apiConfig.httpClient.get<BookingResource>(
      tenantPath(params.space_id, `booking-resources/by-key/${segment(params.key)}`),
      options,
    );
  },

  create(params: CreateBookingResourceParams, options?: RequestOptions): Promise<BookingResource> {
    requireId(params.id, "booking resource");
    const { space_id } = params;
    const body = { id: params.id, type: params.type, hours: params.hours, key: params.key, slugs: params.slugs, status: params.status, fields: params.fields, records: params.records, timezone: params.timezone, capacity: params.capacity, hard_capacity: params.hard_capacity, daily_limits: params.daily_limits };
    return apiConfig.httpClient.post<BookingResource>(tenantPath(space_id, "booking-resources"), body, options);
  },

  update(params: UpdateBookingResourceParams, options?: RequestOptions): Promise<BookingResource> {
    const { space_id, id } = params;
    const body = { key: params.key, slugs: params.slugs, status: params.status, fields: params.fields, records: params.records, timezone: params.timezone, capacity: params.capacity, hard_capacity: params.hard_capacity, hours: params.hours, daily_limits: params.daily_limits, time_off: params.time_off, expected_updated_at: params.expected_updated_at };
    return apiConfig.httpClient.put<BookingResource>(tenantRecordPath(space_id, "booking-resources", id), body, options);
  },

  delete(params: DeleteBookingResourceParams, options?: RequestOptions): Promise<BookingResource> {
    return apiConfig.httpClient.delete<BookingResource>(
      tenantRecordPath(params.space_id, "booking-resources", params.id),
      { ...options, params: { expected_updated_at: params.expected_updated_at } },
    );
  },

  findParent(params: FindParentBookingResourcesParams, options?: RequestOptions): Promise<PaginatedResponse<BookingResource>> {
    return apiConfig.httpClient.get<PaginatedResponse<BookingResource>>(tenantPath(params.space_id, "booking-resources/parent"), {
      ...options,
      params: { limit: params.limit, cursor: params.cursor },
    });
  },

  updateLocationHours(params: UpdateBookingResourceLocationHoursParams, options?: RequestOptions): Promise<BookingResource> {
    return apiConfig.httpClient.put<BookingResource>(
      `${tenantRecordPath(params.space_id, "booking-resources", params.id)}/location-hours`,
      { expected_updated_at: params.expected_updated_at, hours: params.hours, daily_limits: params.daily_limits },
      options,
    );
  },
});

export const createBookingOfferingApi = (apiConfig: ApiConfig) => ({
  find(params: BookingOfferingFindParams, options?: RequestOptions): Promise<PaginatedResponse<BookingOffering>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<BookingOffering>>(
      tenantPath(space_id, "booking-offerings/query"),
      body,
      options,
    );
  },

  findByService(params: FindServiceBookingOfferingsParams, options?: RequestOptions): Promise<PaginatedResponse<BookingOffering>> {
    return apiConfig.httpClient.get<PaginatedResponse<BookingOffering>>(
      tenantPath(params.space_id, `booking-offerings/by-service/${segment(requireId(params.booking_service_id, "booking service"))}`),
      { ...options, params: { limit: params.limit, cursor: params.cursor } },
    );
  },

  findByResource(params: FindResourceBookingOfferingsParams, options?: RequestOptions): Promise<PaginatedResponse<BookingOffering>> {
    return apiConfig.httpClient.get<PaginatedResponse<BookingOffering>>(
      tenantPath(params.space_id, `booking-offerings/by-resource/${segment(requireId(params.booking_resource_id, "booking resource"))}`),
      { ...options, params: { limit: params.limit, cursor: params.cursor } },
    );
  },

  get(params: GetBookingOfferingParams, options?: RequestOptions): Promise<BookingOffering> {
    return apiConfig.httpClient.get<BookingOffering>(
      tenantRecordPath(params.space_id, "booking-offerings", params.id),
      options,
    );
  },

  create(params: CreateBookingOfferingParams, options?: RequestOptions): Promise<BookingOffering> {
    requireId(params.id, "booking offering");
    const { space_id } = params;
    const body = {
      id: params.id,
      booking_service_id: params.booking_service_id,
      resources: params.resources,
      times: params.times,
      locations: params.locations,
      hours: params.hours,
      resource_demand: params.resource_demand,
      add_ons: params.add_ons ?? [],
      status: params.status,
    };
    return apiConfig.httpClient.post<BookingOffering>(tenantPath(space_id, "booking-offerings"), body, options);
  },

  update(params: UpdateBookingOfferingParams, options?: RequestOptions): Promise<BookingOffering> {
    const { space_id, id } = params;
    const body = {
      resources: params.resources,
      times: params.times,
      locations: params.locations,
      hours: params.hours,
      resource_demand: params.resource_demand,
      add_ons: params.add_ons,
      status: params.status,
      expected_updated_at: params.expected_updated_at,
    };
    return apiConfig.httpClient.put<BookingOffering>(tenantRecordPath(space_id, "booking-offerings", id), body, options);
  },

  delete(params: DeleteBookingOfferingParams, options?: RequestOptions): Promise<BookingOffering> {
    return apiConfig.httpClient.delete<BookingOffering>(
      tenantRecordPath(params.space_id, "booking-offerings", params.id),
      { ...options, params: { expected_updated_at: params.expected_updated_at } },
    );
  },
});
