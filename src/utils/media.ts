import type { Media, MediaContentType, MediaImageSize, MediaType, MediaVisibility } from "../types/content";

export function mediaVisibility(type: MediaType): MediaVisibility {
  switch (type.type) {
    case "public_image":
    case "public_video":
    case "public_audio":
    case "public_pdf":
      return "public";
    default:
      return "private";
  }
}

export function mediaContentType(type: MediaType): MediaContentType {
  switch (type.type) {
    case "public_image":
    case "private_space_image":
    case "private_identity_image":
      return "image";
    case "public_video":
    case "private_space_video":
    case "private_identity_video":
      return "video";
    case "public_audio":
    case "private_space_audio":
    case "private_identity_audio":
      return "audio";
    case "public_pdf":
    case "private_space_pdf":
    case "private_identity_pdf":
      return "pdf";
    case "private_space_binary":
    case "private_identity_binary":
      return "binary";
  }
}

export function getImageUrl(media: Media | null | undefined, size: MediaImageSize = "original"): string | null {
  if (!media) return null;
  switch (media.type.type) {
    case "public_image":
      if (size === "original") return media.type.original.url ?? null;
      return media.type.sizes.find((entry) => entry.type === size)?.image.url ?? null;
    case "public_video":
    case "public_audio":
    case "public_pdf":
      return media.type.original.url ?? null;
    default:
      return null;
  }
}
