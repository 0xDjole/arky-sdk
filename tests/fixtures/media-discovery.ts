import { createArky, getImageUrl, initialize, mediaContentType, mediaVisibility } from "arky-sdk";
import type {
  CreateMediaParams,
  FindMediaByIdsParams,
  Media,
  MediaContentType,
  MediaFile,
  MediaFocalPoint,
  MediaImage,
  MediaType,
  MediaTypeName,
  MediaVisibility,
  OptionalLocalizedText,
  UpdateMediaParams,
} from "arky-sdk";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;

declare const arky: ReturnType<typeof createArky>;
declare const store: ReturnType<typeof initialize>;
const page: Promise<{ items: Media[]; cursor: string | null }> = arky.media.find({
  space_id: "3f8b6d21-c7a4-4e09-9d15-7b2e0a4c6f18",
  index: "media",
  query: "invoice",
  type: "pdf",
  limit: 1,
  cursor: null,
});
const exact: Promise<Media> = store.media.get({ id: "first" });
void [page, exact];

export type MediaDiscoveryContracts = [
  Assert<Missing<typeof arky.media, "query" | "createLarge" | "limits">>,
  Assert<Equal<Parameters<typeof arky.media.findByIds>[0], FindMediaByIdsParams>>,
  Assert<Equal<Awaited<ReturnType<typeof arky.media.findByIds>>, Media[]>>,
  Assert<Missing<typeof store.media, "find" | "findByIds" | "query">>,
  Assert<Equal<keyof Media, "id" | "space_id" | "file_name" | "type" | "created_at" | "updated_at">>,
  Assert<Equal<Extract<MediaType, { type: "public_pdf" }>["original"]["url"], string | undefined>>,
  Assert<Equal<Extract<MediaType, { type: "private_space_audio" }>["format"], "mp3" | "wav">>,
  Assert<Equal<Extract<MediaType, { type: "private_identity_audio" }>["original"]["url"], string | undefined>>,
  Assert<Equal<Media["type"], MediaType>>,
  Assert<Equal<Extract<MediaType, { type: "public_image" }>, { type: "public_image"; generation_id: string; alt: OptionalLocalizedText; focal_point: MediaFocalPoint; format: "jpeg" | "png" | "webp" | "gif"; original: MediaImage; thumbnail: MediaImage; small: MediaImage; medium: MediaImage; large: MediaImage }>>,
  Assert<Equal<Extract<MediaType, { type: "private_space_pdf" }>, { type: "private_space_pdf"; original: MediaFile }>>,
  Assert<Equal<Extract<MediaType, { type: "private_identity_pdf" }>, { type: "private_identity_pdf"; identity_id: string; original: MediaFile }>>,
  Assert<Equal<MediaTypeName, "public_image" | "public_video" | "public_audio" | "public_pdf" | "private_space_image" | "private_space_video" | "private_space_audio" | "private_space_pdf" | "private_space_binary" | "private_identity_image" | "private_identity_video" | "private_identity_audio" | "private_identity_pdf" | "private_identity_binary">>,
  Assert<Equal<ReturnType<typeof mediaVisibility>, MediaVisibility>>,
  Assert<Equal<ReturnType<typeof mediaContentType>, MediaContentType>>,
  Assert<Equal<MediaContentType, "image" | "video" | "audio" | "pdf" | "binary">>,
  Assert<Equal<ReturnType<typeof getImageUrl>, string | null>>,
  Assert<Equal<Media["space_id"], string>>,
  Assert<Missing<Media, "visibility" | "alt" | "generation_id" | "content">>,
  Assert<Equal<Extract<MediaType, { type: "public_video" }>["alt"], OptionalLocalizedText>>,
  Assert<Equal<Extract<MediaType, { type: "private_space_binary" }>, { type: "private_space_binary"; mime_type: string; original: { size_bytes: number; sha256: string; url?: string } }>>,
  Assert<Equal<UpdateMediaParams["alt"], OptionalLocalizedText>>,
  Assert<Equal<CreateMediaParams["type"], MediaVisibility>>,
  Assert<Missing<CreateMediaParams, "visibility">>,
  Assert<Equal<CreateMediaParams["alt"], OptionalLocalizedText | undefined>>,
  Assert<Missing<Extract<MediaType, { type: "public_audio" | "public_pdf" }>, "alt">>,
  Assert<Missing<typeof arky, "network">>,
  Assert<Equal<Awaited<ReturnType<typeof arky.media.get>>, Media>>,
];
