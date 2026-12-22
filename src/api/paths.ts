import { requireSpaceId } from "../utils/spaceTarget";

export function segment(value: string): string {
  return encodeURIComponent(value);
}

export function spacePath(spaceId: string, path = ""): string {
  const cleanId = requireSpaceId(spaceId);
  if (!path) return `/v1/spaces/${cleanId}`;
  return `/v1/spaces/${cleanId}/${path}`;
}

export function spaceRecordPath(spaceId: string, collection: string, id: string): string {
  return `${spacePath(spaceId, collection)}/${segment(id)}`;
}
