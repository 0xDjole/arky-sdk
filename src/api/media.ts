import type { ApiConfig, ClientWriteContext } from "../services/clientTypes";
import { oneContext } from "../services/sessionLock";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  CreateMediaParams,
  DeleteMediaParams,
  GetMediaParams,
  Media,
  MediaFindParams,
  MediaTypeName,
  ReplaceMediaContentParams,
  UpdateMediaParams,
} from "../types/content";
import type { ElevenLabsVoice, FindVoicesParams, SpeakMediaParams } from "../types/support";
import {
  clearPendingMediaCreate,
  getOrCreatePendingMediaCreate,
  mediaCreateLabel,
  mediaCreateStorageKey,
} from "../utils/durableMediaCreate";
import { DurableRequestError, isDefiniteRefusal, withDurableRequestLock } from "../utils/durableRequest";
import { requireId } from "../utils/ids";
import { checkFlatQuery } from "../utils/indexQuery";
import { requireTenantId } from "../utils/tenantTarget";
import { tenantPath, tenantRecordPath } from "./paths";

function responseStatusCode(value: unknown): number | null {
  if (typeof value !== "object" || value === null || !("statusCode" in value)) return null;
  return typeof value.statusCode === "number" ? value.statusCode : null;
}

function isAmbiguousMediaResult(error: unknown): boolean {
  const status = responseStatusCode(error);
  return status === null || status >= 500;
}

function matchingMedia(media: Media, tenantId: string, mediaId: string, type: MediaTypeName): boolean {
  return (
    typeof media === "object" &&
    media !== null &&
    media.id === mediaId &&
    media.space_id === tenantId &&
    media.type.type === type
  );
}

function requireMediaType(value: unknown): MediaTypeName {
  if (value !== "public" && value !== "private") {
    throw new TypeError('A media file needs an explicit type, "public" or "private"');
  }
  return value;
}

export const createMediaApi = (
  apiConfig: ApiConfig,
  writeContext?: ClientWriteContext,
) => {
  const send = (exact: CreateMediaParams, options?: RequestOptions) => {
    const formData = new FormData();
    if (exact.file) formData.append("file", exact.file);
    else formData.append("source_url", exact.source_url);
    const type = requireMediaType(exact.type);
    if (exact.alt && type === "public") formData.append("alt", JSON.stringify(exact.alt));
    formData.append("type", type);
    return apiConfig.httpClient.put<Media>(tenantRecordPath(exact.space_id, "media", exact.id), formData, options);
  };

  return {
    find(params: MediaFindParams, options?: RequestOptions): Promise<PaginatedResponse<Media>> {
      checkFlatQuery(params);
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<PaginatedResponse<Media>>(tenantPath(space_id, "media/query"), body, options);
    },

    async create(params: CreateMediaParams, options?: RequestOptions): Promise<Media> {
      const tenantId = requireTenantId(params.space_id);
      requireId(params.id, "media");
      requireMediaType(params.type);
      await writeContext?.prepareSession?.(tenantId);
      if (oneContext()) return send(params, options);
      const storageKey = mediaCreateStorageKey(tenantId, params.id);
      return withDurableRequestLock(storageKey, mediaCreateLabel, async () => {
        const pending = await getOrCreatePendingMediaCreate(tenantId, params);
        let result: Media;
        try {
          result = await send(pending.params, options);
        } catch (error) {
          if (isDefiniteRefusal(error)) {
            await clearPendingMediaCreate(pending.durable);
            throw error;
          }
          if (isAmbiguousMediaResult(error)) {
            try {
              const reconciled = await apiConfig.httpClient.get<Media>(
                tenantRecordPath(tenantId, "media", pending.params.id),
              );
              if (matchingMedia(reconciled, tenantId, pending.params.id, pending.params.type)) {
                await clearPendingMediaCreate(pending.durable);
                return reconciled;
              }
            } catch {}
          }
          throw error;
        }
        if (!matchingMedia(result, tenantId, pending.params.id, pending.params.type)) {
          throw new DurableRequestError(
            "answer_mismatch",
            `${mediaCreateLabel} was answered with another media; the request is kept for a retry`,
          );
        }
        await clearPendingMediaCreate(pending.durable);
        return result;
      });
    },

    get(params: GetMediaParams, options?: RequestOptions): Promise<Media> {
      return apiConfig.httpClient.get<Media>(tenantRecordPath(params.space_id, "media", params.id), options);
    },

    update(params: UpdateMediaParams, options?: RequestOptions): Promise<Media> {
      return apiConfig.httpClient.patch<Media>(
        tenantRecordPath(params.space_id, "media", params.id),
        { expected_updated_at: params.expected_updated_at, alt: params.alt },
        options,
      );
    },

    replaceContent(params: ReplaceMediaContentParams, options?: RequestOptions): Promise<Media> {
      const formData = new FormData();
      formData.append("expected_updated_at", String(params.expected_updated_at));
      formData.append("file", params.file);
      return apiConfig.httpClient.put<Media>(
        `${tenantRecordPath(params.space_id, "media", params.id)}/content`,
        formData,
        options,
      );
    },

    delete(params: DeleteMediaParams, options?: RequestOptions): Promise<Media> {
      return apiConfig.httpClient.delete<Media>(tenantRecordPath(params.space_id, "media", params.id), {
        ...options,
        params: { expected_updated_at: params.expected_updated_at },
      });
    },

    speak(params: SpeakMediaParams, options?: RequestOptions): Promise<Media> {
      requireId(params.media_id, "media");
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<Media>(tenantPath(space_id, "spoken-prompts"), body, options);
    },

    findVoices(params: FindVoicesParams, options?: RequestOptions): Promise<PaginatedResponse<ElevenLabsVoice>> {
      const { space_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<ElevenLabsVoice>>(tenantPath(space_id, "voices"), {
        ...options,
        params: query,
      });
    },
  };
};
