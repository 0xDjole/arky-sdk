import { requireTenantId } from "../utils/tenantTarget";

export function segment(value: string): string {
  return encodeURIComponent(value);
}

export function tenantPath(spaceId: string, path = ""): string {
  const cleanId = requireTenantId(spaceId);
  if (!path) return `/v1/tenants/${cleanId}`;
  return `/v1/tenants/${cleanId}/${path}`;
}

export function tenantRecordPath(spaceId: string, collection: string, id: string): string {
  return `${tenantPath(spaceId, collection)}/${segment(id)}`;
}
