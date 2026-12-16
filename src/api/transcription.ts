import type { ApiConfig } from "../services/clientTypes";
import type { RequestOptions } from "../types/api";
import type {
  CreateTranscriptionParams,
  CreateWrittenTextParams,
  Transcription,
  WrittenText,
} from "../types/transcription";
import { tenantPath } from "./paths";

export const createTranscriptionApi = (apiConfig: ApiConfig) => ({
  create(params: CreateTranscriptionParams, options?: RequestOptions): Promise<Transcription> {
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<Transcription>(tenantPath(space_id, "transcriptions"), body, options);
  },
});

export const createWrittenTextApi = (apiConfig: ApiConfig) => ({
  create<Value = unknown>(params: CreateWrittenTextParams, options?: RequestOptions): Promise<WrittenText<Value>> {
    const { space_id, ...body } = params;
    return apiConfig.httpClient.post<WrittenText<Value>>(tenantPath(space_id, "written-texts"), body, options);
  },
});
