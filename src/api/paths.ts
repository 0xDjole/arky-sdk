import { requireTenantId } from "../utils/tenantTarget";

export function segment(value: string): string {
  return encodeURIComponent(value);
}

export const clientResolvePath = "/v1/client/resolve";

export function clientTenantPath(tenantId: string, path: string): string {
  return `/v1/client/tenants/${requireTenantId(tenantId)}/${path}`;
}

export function clientTenantRecordPath(tenantId: string, collection: string, id: string): string {
  return `${clientTenantPath(tenantId, collection)}/${segment(id)}`;
}

export function clientNetworkPath(networkTenantId: string, path?: string): string {
  const base = `/v1/client/network-tenants/${requireTenantId(networkTenantId)}`;
  return path ? `${base}/${path}` : base;
}

export function tenantPath(tenantId: string, path: string): string {
  return `/v1/tenants/${requireTenantId(tenantId)}/${path}`;
}

export function tenantRecordPath(tenantId: string, collection: string, id: string): string {
  return `${tenantPath(tenantId, collection)}/${segment(id)}`;
}
