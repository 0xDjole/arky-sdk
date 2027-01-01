import type { ApiConfig, StorefrontWriteContext } from "../services/clientTypes";
import { oneContext } from "../services/sessionLock";
import type { RequestOptions } from "../types/api";
import type { PaginatedResponse } from "../types/common";
import type {
  CreateMediaParams,
  DeleteMediaParams,
  FindMediaByIdsParams,
  GetMediaParams,
  Media,
  MediaFindParams,
  MediaVisibility,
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
import { mediaVisibility } from "../utils/media";
import { requireSpaceId } from "../utils/spaceTarget";
import { spacePath, spaceRecordPath } from "./paths";

function responseStatusCode(value: unknown): number | null {
  if (typeof value !== "object" || value === null || !("statusCode" in value)) return null;
  return typeof value.statusCode === "number" ? value.statusCode : null;
}

function isAmbiguousMediaResult(error: unknown): boolean {
  const status = responseStatusCode(error);
  return status === null || status >= 500;
}

function matchingMedia(media: Media, spaceId: string, mediaId: string, visibility: MediaVisibility): boolean {
  return (
    typeof media === "object" &&
    media !== null &&
    media.id === mediaId &&
    media.space_id === spaceId &&
    mediaVisibility(media.type) === visibility
  );
}

function requireMediaVisibility(value: unknown): MediaVisibility {
  if (value !== "public" && value !== "private") {
    throw new TypeError('A media file needs an explicit type, "public" or "private"');
  }
  return value;
}

export const createMediaApi = (
  apiConfig: ApiConfig,
  writeContext?: StorefrontWriteContext,
) => {
  const send = (exact: CreateMediaParams, options?: RequestOptions) => {
    const formData = new FormData();
    if (exact.file) formData.append("file", exact.file);
    else formData.append("source_url", exact.source_url);
    const type = requireMediaVisibility(exact.type);
    if (exact.alt && type === "public") formData.append("alt", JSON.stringify(exact.alt));
    formData.append("type", type);
    return apiConfig.httpClient.post<Media>(spaceRecordPath(exact.space_id, "media", exact.id), formData, options);
  };

  return {
    find(params: MediaFindParams, options?: RequestOptions): Promise<PaginatedResponse<Media>> {
      checkFlatQuery(params);
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<PaginatedResponse<Media>>(spacePath(space_id, "media/query"), body, options);
    },

    findByIds(params: FindMediaByIdsParams, options?: RequestOptions): Promise<Media[]> {
      const spaceId = requireSpaceId(params.space_id);
      const ids = params.ids.map((id) => requireId(id, "media"));
      if (ids.length === 0) return Promise.resolve([]);
      return apiConfig.httpClient.post<Media[]>(spacePath(spaceId, "media/by-ids"), { ids }, options);
    },

    async create(params: CreateMediaParams, options?: RequestOptions): Promise<Media> {
      const spaceId = requireSpaceId(params.space_id);
      requireId(params.id, "media");
      requireMediaVisibility(params.type);
      await writeContext?.prepareSession?.(spaceId);
      if (oneContext()) return send(params, options);
      const scope = { apiUrl: apiConfig.baseUrl, identityId: writeContext?.identityId?.() ?? null };
      const storageKey = mediaCreateStorageKey(spaceId, params.id, scope);
      return withDurableRequestLock(storageKey, mediaCreateLabel, async () => {
        const pending = await getOrCreatePendingMediaCreate(spaceId, params, scope);
        let result: Media;
        try {
          result = await send(pending.params, options);
        } catch (error) {
          if (isDefiniteRefusal(error)) {
            await clearPendingMediaCreate(pending.durable, scope);
            throw error;
          }
          if (isAmbiguousMediaResult(error)) {
            try {
              const reconciled = await apiConfig.httpClient.get<Media>(
                spaceRecordPath(spaceId, "media", pending.params.id),
              );
              if (matchingMedia(reconciled, spaceId, pending.params.id, pending.params.type)) {
                await clearPendingMediaCreate(pending.durable, scope);
                return reconciled;
              }
            } catch {}
          }
          throw error;
        }
        if (!matchingMedia(result, spaceId, pending.params.id, pending.params.type)) {
          throw new DurableRequestError(
            "answer_mismatch",
            `${mediaCreateLabel} was answered with another media; the request is kept for a retry`,
          );
        }
        await clearPendingMediaCreate(pending.durable, scope);
        return result;
      });
    },

    get(params: GetMediaParams, options?: RequestOptions): Promise<Media> {
      return apiConfig.httpClient.get<Media>(spaceRecordPath(params.space_id, "media", params.id), options);
    },

    update(params: UpdateMediaParams, options?: RequestOptions): Promise<Media> {
      return apiConfig.httpClient.put<Media>(
        spaceRecordPath(params.space_id, "media", params.id),
        {
          expected_updated_at: params.expected_updated_at,
          alt: params.alt,
          ...(params.focal_point !== undefined ? { focal_point: params.focal_point } : {}),
        },
        options,
      );
    },

    replaceContent(params: ReplaceMediaContentParams, options?: RequestOptions): Promise<Media> {
      const formData = new FormData();
      formData.append("expected_updated_at", String(params.expected_updated_at));
      formData.append("file", params.file);
      return apiConfig.httpClient.put<Media>(
        `${spaceRecordPath(params.space_id, "media", params.id)}/content`,
        formData,
        options,
      );
    },

    delete(params: DeleteMediaParams, options?: RequestOptions): Promise<Media> {
      return apiConfig.httpClient.delete<Media>(spaceRecordPath(params.space_id, "media", params.id), {
        ...options,
        params: { expected_updated_at: params.expected_updated_at },
      });
    },

    speak(params: SpeakMediaParams, options?: RequestOptions): Promise<Media> {
      requireId(params.media_id, "media");
      const { space_id, ...body } = params;
      return apiConfig.httpClient.post<Media>(spacePath(space_id, "spoken-prompts"), body, options);
    },

    findVoices(params: FindVoicesParams, options?: RequestOptions): Promise<PaginatedResponse<ElevenLabsVoice>> {
      const { space_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<ElevenLabsVoice>>(spacePath(space_id, "voices"), {
        ...options,
        params: query,
      });
    },
  };
};
