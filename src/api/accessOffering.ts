import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type {
  AccessOffering,
  AccessOfferingDetail,
  AccessOfferingFindParams,
  AccessPlan,
  ClientAccessOffering,
  ControlMigrationParams,
  CreateAccessOfferingParams,
  CreateAccessPlanParams,
  DeleteAccessOfferingParams,
  FindAccessPlansParams,
  FindClientAccessOfferingsParams,
  GetAccessOfferingByKeyParams,
  GetAccessOfferingParams,
  GetAccessPlanParams,
  GetClientAccessOfferingByKeyParams,
  GetClientAccessOfferingParams,
  MigrationPreview,
  PreviewMigrationParams,
  StartMigrationParams,
  UpdateAccessOfferingParams,
  UpdateAccessPlanParams,
} from "../types/accessOffering";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, tenantPath, tenantRecordPath } from "./paths";

const collection = "access-offerings";

function migrationPath(scope: GetAccessPlanParams, action: "preview" | "start" | "pause" | "resume" | "stop") {
  const path = tenantRecordPath(scope.space_id, collection, requireId(scope.offering_id, "access offering"));
  return path + "/plans/" + segment(requireId(scope.id, "access plan")) + "/migration/" + action;
}

export const createAccessOfferingApi = (apiConfig: ApiConfig) => ({
  catalog: {
    find(
      params: FindClientAccessOfferingsParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<ClientAccessOffering>> {
      const { space_id, company_id, company_location_id, limit, cursor, market_id, language } = params;
      return apiConfig.httpClient.get<PaginatedResponse<ClientAccessOffering>>(
        tenantPath(space_id, `${collection}/catalog`),
        {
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
        },
      );
    },

    get(params: GetClientAccessOfferingParams, options?: RequestOptions): Promise<ClientAccessOffering> {
      const { space_id, id, company_id, company_location_id, market_id, language } = params;
      return apiConfig.httpClient.get<ClientAccessOffering>(
        tenantRecordPath(space_id, `${collection}/catalog`, id),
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

    getByKey(params: GetClientAccessOfferingByKeyParams, options?: RequestOptions): Promise<ClientAccessOffering> {
      const { space_id, key, company_id, company_location_id, market_id, language } = params;
      return apiConfig.httpClient.get<ClientAccessOffering>(
        tenantPath(space_id, `${collection}/catalog/by-key/${segment(key)}`),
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
  },

  find(params: AccessOfferingFindParams, options?: RequestOptions): Promise<PaginatedResponse<AccessOffering>> {
    checkFlatQuery(params);
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<PaginatedResponse<AccessOffering>>(
      tenantPath(space_id, `${collection}/query`),
      body,
      options,
    );
  },

  getPlan(params: GetAccessPlanParams, options?: RequestOptions): Promise<AccessPlan> {
    const path = tenantRecordPath(params.space_id, collection, requireId(params.offering_id, "access offering"));
    return apiConfig.httpClient.get<AccessPlan>(path + "/plans/" + segment(requireId(params.id, "access plan")), options);
  },

  findPlans(params: FindAccessPlansParams, options?: RequestOptions): Promise<PaginatedResponse<AccessPlan>> {
    const { space_id, offering_id, ...query } = params;
    const path = tenantRecordPath(space_id, collection, requireId(offering_id, "access offering"));
    return apiConfig.httpClient.get<PaginatedResponse<AccessPlan>>(path + "/plans", {
      ...options,
      params: query,
    });
  },

  createPlan(params: CreateAccessPlanParams, options?: RequestOptions): Promise<AccessPlan> {
    const { space_id, offering_id, ...body } = params;
    requireId(body.id, "access plan");
    requireId(body.access_id, "access");
    const path = tenantRecordPath(space_id, collection, requireId(offering_id, "access offering"));
    return apiConfig.httpClient.post<AccessPlan>(path + "/plans", body, options);
  },

  updatePlan(params: UpdateAccessPlanParams, options?: RequestOptions): Promise<AccessPlan> {
    const { space_id, offering_id, id, ...body } = params;
    const path = tenantRecordPath(space_id, collection, requireId(offering_id, "access offering"));
    return apiConfig.httpClient.put<AccessPlan>(path + "/plans/" + segment(requireId(id, "access plan")), body, options);
  },

  previewMigration(params: PreviewMigrationParams, options?: RequestOptions): Promise<MigrationPreview> {
    const body = { expected_updated_at: params.expected_updated_at, segments: params.segments, cursor: params.cursor };
    return apiConfig.httpClient.post<MigrationPreview>(migrationPath(params, "preview"), body, options);
  },

  startMigration(params: StartMigrationParams, options?: RequestOptions): Promise<AccessPlan> {
    const body = { expected_updated_at: params.expected_updated_at, segments: params.segments };
    return apiConfig.httpClient.post<AccessPlan>(migrationPath(params, "start"), body, options);
  },

  pauseMigration(params: ControlMigrationParams, options?: RequestOptions): Promise<AccessPlan> {
    const body = { expected_updated_at: params.expected_updated_at };
    return apiConfig.httpClient.post<AccessPlan>(migrationPath(params, "pause"), body, options);
  },

  resumeMigration(params: ControlMigrationParams, options?: RequestOptions): Promise<AccessPlan> {
    const body = { expected_updated_at: params.expected_updated_at };
    return apiConfig.httpClient.post<AccessPlan>(migrationPath(params, "resume"), body, options);
  },

  stopMigration(params: ControlMigrationParams, options?: RequestOptions): Promise<AccessPlan> {
    const body = { expected_updated_at: params.expected_updated_at };
    return apiConfig.httpClient.post<AccessPlan>(migrationPath(params, "stop"), body, options);
  },

  get(params: GetAccessOfferingParams, options?: RequestOptions): Promise<AccessOfferingDetail> {
    return apiConfig.httpClient.get<AccessOfferingDetail>(tenantRecordPath(params.space_id, collection, params.id), options);
  },

  getByKey(params: GetAccessOfferingByKeyParams, options?: RequestOptions): Promise<AccessOfferingDetail> {
    return apiConfig.httpClient.get<AccessOfferingDetail>(
      tenantPath(params.space_id, `${collection}/by-key/${segment(params.key)}`),
      options,
    );
  },

  create(params: CreateAccessOfferingParams, options?: RequestOptions): Promise<AccessOffering> {
    requireId(params.id, "access offering");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<AccessOffering>(tenantPath(space_id, collection), body, options);
  },

  update(params: UpdateAccessOfferingParams, options?: RequestOptions): Promise<AccessOffering> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<AccessOffering>(tenantRecordPath(space_id, collection, id), body, options);
  },

  delete(params: DeleteAccessOfferingParams, options?: RequestOptions): Promise<DeletedResponse> {
    return apiConfig.httpClient.delete<DeletedResponse>(tenantRecordPath(params.space_id, collection, params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },
});
