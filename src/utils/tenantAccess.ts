import type { TenantPermissionType, TenantPermissionTypeName } from "../types/permission";
import type { PermissionTenantLocationFilter } from "../types/permissionFilter";
import type { TenantAccess, TenantAccessLocations } from "../types/tenantRole";

const notHeldByAdmin: readonly TenantPermissionTypeName[] = ["tenant_calls", "tenant_users_deny"];

function heldPermissions(access: TenantAccess): TenantPermissionType[] {
  return access.roles.flatMap((role) => role.permissions);
}

function isAreaWide(permission: TenantPermissionType): boolean {
  if (permission.type === "tenant_users_deny") return false;
  return !("filters" in permission) || permission.filters.length === 0;
}

function writes(permission: TenantPermissionType): boolean {
  return !("action" in permission) || permission.action === "write";
}

function heldByAdmin(access: TenantAccess, type: TenantPermissionTypeName): boolean {
  return !notHeldByAdmin.includes(type) && tenantAccessIsAdmin(access);
}

function locationFilterLists(
  access: TenantAccess,
  type: "tenant_fulfillment" | "tenant_inventory",
): PermissionTenantLocationFilter[][] {
  return heldPermissions(access).flatMap((permission) =>
    (permission.type === "tenant_fulfillment" || permission.type === "tenant_inventory") && permission.type === type
      ? [permission.filters]
      : [],
  );
}

function coversLocation(filters: PermissionTenantLocationFilter[], tenantLocationId: string): boolean {
  return filters.every((filter) => filter.tenant_location_ids.includes(tenantLocationId));
}

function reachedLocations(filters: PermissionTenantLocationFilter[]): string[] {
  const [first, ...rest] = filters;
  if (!first) return [];
  return first.tenant_location_ids.filter((id) => rest.every((filter) => filter.tenant_location_ids.includes(id)));
}

export function tenantAccessIsAdmin(access: TenantAccess | null | undefined): boolean {
  if (!access) return false;
  return access.owner || heldPermissions(access).some((permission) => permission.type === "tenant_admin");
}

export function tenantAccessHolds(access: TenantAccess | null | undefined, type: TenantPermissionTypeName): boolean {
  if (!access) return false;
  return heldByAdmin(access, type) || heldPermissions(access).some((permission) => permission.type === type);
}

export function tenantAccessReads(
  access: TenantAccess | null | undefined,
  type: Exclude<TenantPermissionTypeName, "tenant_users_deny">,
): boolean {
  if (!access) return false;
  return (
    heldByAdmin(access, type) ||
    heldPermissions(access).some((permission) => permission.type === type && isAreaWide(permission))
  );
}

export function tenantAccessPermits(
  access: TenantAccess | null | undefined,
  type: Exclude<TenantPermissionTypeName, "tenant_users_deny">,
): boolean {
  if (!access) return false;
  return (
    heldByAdmin(access, type) ||
    heldPermissions(access).some(
      (permission) => permission.type === type && isAreaWide(permission) && writes(permission),
    )
  );
}

export function tenantAccessCovers(
  access: TenantAccess | null | undefined,
  type: "tenant_fulfillment" | "tenant_inventory",
  tenantLocationId: string,
): boolean {
  if (!access) return false;
  if (tenantAccessIsAdmin(access)) return true;
  return locationFilterLists(access, type).some((filters) => coversLocation(filters, tenantLocationId));
}

export function tenantAccessLocations(
  access: TenantAccess | null | undefined,
  type: "tenant_fulfillment" | "tenant_inventory",
): TenantAccessLocations | null {
  if (!access) return null;
  if (tenantAccessIsAdmin(access)) return { type: "all" };
  const lists = locationFilterLists(access, type);
  if (lists.length === 0) return null;
  if (lists.some((filters) => filters.length === 0)) return { type: "all" };
  const ids = lists.flatMap((filters) => reachedLocations(filters));
  return { type: "at_locations", tenant_location_ids: [...new Set(ids)].sort() };
}
