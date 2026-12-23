import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type {
  CreateExperimentParams,
  DeleteExperimentParams,
  Experiment,
  ExperimentActionParams,
  ExperimentAssignment,
  ExperimentFindParams,
  ExperimentResults,
  ExperimentUseResponse,
  GetExperimentByKeyParams,
  GetExperimentParams,
  RecordExperimentExposureParams,
  UpdateExperimentParams,
  UseExperimentParams,
  UseExperimentsParams,
  UsedExperiments,
} from "../types/experiment";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { segment, spacePath, spaceRecordPath } from "./paths";

export const createExperimentsApi = (apiConfig: ApiConfig) => {
  const experimentPath = (spaceId: string, id: string) => spaceRecordPath(spaceId, "experiments", id);
  const action = (verb: string, params: ExperimentActionParams, options?: RequestOptions) =>
    apiConfig.httpClient.post<Experiment>(
      `${experimentPath(params.space_id, params.id)}/${verb}`,
      { expected_updated_at: params.expected_updated_at },
      options,
    );

  return {
    find(params: ExperimentFindParams, options?: RequestOptions): Promise<PaginatedResponse<Experiment>> {
      checkFlatQuery(params);
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<PaginatedResponse<Experiment>>(
        spacePath(space_id, "experiments/query"),
        body,
        options,
      );
    },

    get(params: GetExperimentParams, options?: RequestOptions): Promise<Experiment> {
      return apiConfig.httpClient.get<Experiment>(experimentPath(params.space_id, params.id), options);
    },

    getByKey(params: GetExperimentByKeyParams, options?: RequestOptions): Promise<Experiment> {
      return apiConfig.httpClient.get<Experiment>(
        spacePath(params.space_id, `experiments/by-key/${segment(params.key)}`),
        options,
      );
    },

    getResults(params: GetExperimentParams, options?: RequestOptions): Promise<ExperimentResults> {
      return apiConfig.httpClient.get<ExperimentResults>(`${experimentPath(params.space_id, params.id)}/results`, options);
    },

    create(params: CreateExperimentParams, options?: RequestOptions): Promise<Experiment> {
      requireId(params.id, "experiment");
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<Experiment>(spacePath(space_id, "experiments"), body, options);
    },

    update(params: UpdateExperimentParams, options?: RequestOptions): Promise<Experiment> {
      const { space_id, id, ...body } = params;
      return apiConfig.httpClient.put<Experiment>(experimentPath(space_id, id), body, options);
    },

    delete(params: DeleteExperimentParams, options?: RequestOptions): Promise<DeletedResponse> {
      return apiConfig.httpClient.delete<DeletedResponse>(experimentPath(params.space_id, params.id), {
        ...options,
        params: { expected_updated_at: params.expected_updated_at },
      });
    },

    start(params: ExperimentActionParams, options?: RequestOptions): Promise<Experiment> {
      return action("start", params, options);
    },

    pause(params: ExperimentActionParams, options?: RequestOptions): Promise<Experiment> {
      return action("pause", params, options);
    },

    resume(params: ExperimentActionParams, options?: RequestOptions): Promise<Experiment> {
      return action("resume", params, options);
    },

    complete(params: ExperimentActionParams, options?: RequestOptions): Promise<Experiment> {
      return action("complete", params, options);
    },

    use(params: UseExperimentParams, options?: RequestOptions): Promise<ExperimentUseResponse> {
      return apiConfig.httpClient.post<ExperimentUseResponse>(
        spacePath(params.space_id, `experiments/${segment(params.key)}/use`),
        undefined,
        options,
      );
    },

    recordExposure(params: RecordExperimentExposureParams, options?: RequestOptions): Promise<ExperimentAssignment> {
      const { space_id, id, identity_id, experiment_id, variant_key } = params;
      return apiConfig.httpClient.post<ExperimentAssignment>(
        spacePath(space_id, "experiments/exposures"),
        { id, identity_id, experiment_id, variant_key },
        options,
      );
    },

    useMany(params: UseExperimentsParams, options?: RequestOptions): Promise<UsedExperiments> {
      return apiConfig.httpClient.post<UsedExperiments>(
        spacePath(params.space_id, "experiments/use"),
        { keys: params.keys },
        options,
      );
    },
  };
};
