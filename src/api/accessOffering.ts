import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type {
  AccessOffering,
  AccessOfferingDetail,
  AccessOfferingFindParams,
  AccessPlan,
  StorefrontAccessOffering,
  ControlMigrationParams,
  CreateAccessOfferingParams,
  CreateAccessPlanParams,
  DeleteAccessOfferingParams,
  DeleteAccessPlanParams,
  FindAccessPlansParams,
  FindStorefrontAccessOfferingsParams,
  FindMigrationsParams,
  GetAccessOfferingByKeyParams,
  GetAccessOfferingParams,
  GetAccessPlanByKeyParams,
  GetAccessPlanParams,
  GetStorefrontAccessOfferingByKeyParams,
  GetStorefrontAccessOfferingParams,
  MigrationPreview,
  PreviewMigrationParams,
  StartMigrationParams,
  UpdateAccessOfferingParams,
  UpdateAccessPlanParams,
} from "../types/accessOffering";
import type { AccessPlanMigrationJob } from "../types/job";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, spacePath, spaceRecordPath } from "./paths";

const collection = "access-offerings";

function plansPath(spaceId: string, accessOfferingId: string) {
  return `${spaceRecordPath(spaceId, collection, requireId(accessOfferingId, "access offering"))}/plans`;
}

function planPath(scope: GetAccessPlanParams) {
  return `${plansPath(scope.space_id, scope.access_offering_id)}/${segment(requireId(scope.id, "access plan"))}`;
}

export const createAccessOfferingApi = (apiConfig: ApiConfig) => ({
  catalog: {
    find(
      params: FindStorefrontAccessOfferingsParams,
      options?: RequestOptions,
    ): Promise<PaginatedResponse<StorefrontAccessOffering>> {
      const { space_id, company_id, company_location_id, limit, cursor, market_id } = params;
      return apiConfig.httpClient.get<PaginatedResponse<StorefrontAccessOffering>>(
        spacePath(space_id, `${collection}/catalog`),
        {
          ...options,
          params: {
            sales_channel_id: requireId(params.sales_channel_id, "sales channel"),
            ...(market_id !== undefined ? { market_id } : {}),
            ...(company_id !== undefined ? { company_id } : {}),
            ...(company_location_id !== undefined ? { company_location_id } : {}),
            ...(limit !== undefined ? { limit } : {}),
            ...(cursor !== undefined ? { cursor } : {}),
          },
        },
      );
    },

    get(params: GetStorefrontAccessOfferingParams, options?: RequestOptions): Promise<StorefrontAccessOffering> {
      const { space_id, id, company_id, company_location_id, market_id } = params;
      return apiConfig.httpClient.get<StorefrontAccessOffering>(
        spaceRecordPath(space_id, `${collection}/catalog`, id),
        {
          ...options,
          params: {
            sales_channel_id: requireId(params.sales_channel_id, "sales channel"),
            ...(market_id !== undefined ? { market_id } : {}),
            ...(company_id !== undefined ? { company_id } : {}),
            ...(company_location_id !== undefined ? { company_location_id } : {}),
          },
        },
      );
    },

    getByKey(params: GetStorefrontAccessOfferingByKeyParams, options?: RequestOptions): Promise<StorefrontAccessOffering> {
      const { space_id, key, company_id, company_location_id, market_id } = params;
      return apiConfig.httpClient.get<StorefrontAccessOffering>(
        spacePath(space_id, `${collection}/catalog/by-key/${segment(key)}`),
        {
          ...options,
          params: {
            sales_channel_id: requireId(params.sales_channel_id, "sales channel"),
            ...(market_id !== undefined ? { market_id } : {}),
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
      spacePath(space_id, `${collection}/query`),
      body,
      options,
    );
  },

  getPlan(params: GetAccessPlanParams, options?: RequestOptions): Promise<AccessPlan> {
    return apiConfig.httpClient.get<AccessPlan>(planPath(params), options);
  },

  getPlanByKey(params: GetAccessPlanByKeyParams, options?: RequestOptions): Promise<AccessPlan> {
    const plans = plansPath(params.space_id, params.access_offering_id);
    return apiConfig.httpClient.get<AccessPlan>(`${plans}/by-key/${segment(params.key)}`, options);
  },

  findPlans(params: FindAccessPlansParams, options?: RequestOptions): Promise<PaginatedResponse<AccessPlan>> {
    const { space_id, access_offering_id, ...query } = params;
    return apiConfig.httpClient.get<PaginatedResponse<AccessPlan>>(plansPath(space_id, access_offering_id), {
      ...options,
      params: query,
    });
  },

  createPlan(params: CreateAccessPlanParams, options?: RequestOptions): Promise<AccessPlan> {
    const { space_id, access_offering_id, ...body } = params;
    requireId(body.id, "access plan");
    requireId(body.access_id, "access");
    return apiConfig.httpClient.post<AccessPlan>(plansPath(space_id, access_offering_id), body, options);
  },

  updatePlan(params: UpdateAccessPlanParams, options?: RequestOptions): Promise<AccessPlan> {
    const { space_id, access_offering_id, id, ...body } = params;
    return apiConfig.httpClient.put<AccessPlan>(planPath({ space_id, access_offering_id, id }), body, options);
  },

  deletePlan(params: DeleteAccessPlanParams, options?: RequestOptions): Promise<DeletedResponse> {
    return apiConfig.httpClient.delete<DeletedResponse>(planPath(params), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },

  findMigrations(params: FindMigrationsParams, options?: RequestOptions): Promise<PaginatedResponse<AccessPlanMigrationJob>> {
    const { limit, cursor } = params;
    return apiConfig.httpClient.get<PaginatedResponse<AccessPlanMigrationJob>>(`${planPath(params)}/migrations`, {
      ...options,
      params: { limit, cursor },
    });
  },

  previewMigration(params: PreviewMigrationParams, options?: RequestOptions): Promise<MigrationPreview> {
    return apiConfig.httpClient.post<MigrationPreview>(
      `${planPath(params)}/migration/preview`,
      { expected_updated_at: params.expected_updated_at, segments: params.segments, cursor: params.cursor },
      options,
    );
  },

  startMigration(params: StartMigrationParams, options?: RequestOptions): Promise<AccessPlanMigrationJob> {
    return apiConfig.httpClient.post<AccessPlanMigrationJob>(
      `${planPath(params)}/migration/start`,
      {
        id: requireId(params.job_id, "job"),
        expected_updated_at: params.expected_updated_at,
        segments: params.segments,
      },
      options,
    );
  },

  pauseMigration(params: ControlMigrationParams, options?: RequestOptions): Promise<AccessPlanMigrationJob> {
    return apiConfig.httpClient.post<AccessPlanMigrationJob>(
      `${planPath(params)}/migration/pause`,
      { expected_updated_at: params.expected_updated_at },
      options,
    );
  },

  resumeMigration(params: ControlMigrationParams, options?: RequestOptions): Promise<AccessPlanMigrationJob> {
    return apiConfig.httpClient.post<AccessPlanMigrationJob>(
      `${planPath(params)}/migration/resume`,
      { expected_updated_at: params.expected_updated_at },
      options,
    );
  },

  stopMigration(params: ControlMigrationParams, options?: RequestOptions): Promise<AccessPlanMigrationJob> {
    return apiConfig.httpClient.post<AccessPlanMigrationJob>(
      `${planPath(params)}/migration/stop`,
      { expected_updated_at: params.expected_updated_at },
      options,
    );
  },

  get(params: GetAccessOfferingParams, options?: RequestOptions): Promise<AccessOfferingDetail> {
    return apiConfig.httpClient.get<AccessOfferingDetail>(spaceRecordPath(params.space_id, collection, params.id), options);
  },

  getByKey(params: GetAccessOfferingByKeyParams, options?: RequestOptions): Promise<AccessOfferingDetail> {
    return apiConfig.httpClient.get<AccessOfferingDetail>(
      spacePath(params.space_id, `${collection}/by-key/${segment(params.key)}`),
      options,
    );
  },

  create(params: CreateAccessOfferingParams, options?: RequestOptions): Promise<AccessOffering> {
    requireId(params.id, "access offering");
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<AccessOffering>(spacePath(space_id, collection), body, options);
  },

  update(params: UpdateAccessOfferingParams, options?: RequestOptions): Promise<AccessOffering> {
    const { space_id, id, ...body } = params;
    return apiConfig.httpClient.put<AccessOffering>(spaceRecordPath(space_id, collection, id), body, options);
  },

  delete(params: DeleteAccessOfferingParams, options?: RequestOptions): Promise<DeletedResponse> {
    return apiConfig.httpClient.delete<DeletedResponse>(spaceRecordPath(params.space_id, collection, params.id), {
      ...options,
      params: { expected_updated_at: params.expected_updated_at },
    });
  },
});
