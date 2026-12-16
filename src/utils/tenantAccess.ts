import type { AccessRule, AccessRuleTypeName } from "../types/permission";
import type { PermissionTenantLocationFilter } from "../types/permissionFilter";
import type { TenantAccess, TenantAccessLocations } from "../types/access";

const notHeldByAdmin: readonly AccessRuleTypeName[] = [
  "read_indexes",
  "network_tenants",
  "create_tenant",
  "create_identity",
  "own_records",
  "catalog",
  "get_product",
  "rent_product",
  "booking_sessions",
  "product_allowance",
  "purchase_limit",
  "purchase_minimum",
  "tenant_features",
  "receive_bookings",
  "identities_deny",
  "parent_identities",
  "identity_recovery",
  "parent_access_grants",
  "parent_delegates",
  "start_conversations",
  "calls",
  "company_admin",
  "company_profile",
  "company_addresses",
  "company_access_grants",
  "company_payment_methods",
  "company_place_orders",
  "company_join_subscriptions",
  "company_digital_products",
  "company_orders",
  "company_subscriptions",
  "company_bookings",
];

function heldPermissions(access: TenantAccess): AccessRule[] {
  return access.access_definitions.flatMap((entry) => entry.rules);
}

function isAreaWide(permission: AccessRule): boolean {
  if (permission.type === "identities_deny" || permission.type === "read_indexes") return false;
  return !("filters" in permission) || permission.filters.length === 0;
}

function writes(permission: AccessRule): boolean {
  return !("action" in permission) || permission.action === "write";
}

function heldByAdmin(access: TenantAccess, type: AccessRuleTypeName): boolean {
  return !notHeldByAdmin.includes(type) && tenantAccessIsAdmin(access);
}

function locationFilterLists(
  access: TenantAccess,
  type: "fulfillment" | "inventory",
): PermissionTenantLocationFilter[][] {
  return heldPermissions(access).flatMap((permission) =>
    (permission.type === "fulfillment" || permission.type === "inventory") && permission.type === type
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
  return access.owner || heldPermissions(access).some((permission) => permission.type === "admin");
}

export function tenantAccessHolds(access: TenantAccess | null | undefined, type: AccessRuleTypeName): boolean {
  if (!access) return false;
  return heldByAdmin(access, type) || heldPermissions(access).some((permission) => permission.type === type);
}

export function tenantAccessReads(
  access: TenantAccess | null | undefined,
  type: Exclude<AccessRuleTypeName, "identities_deny">,
): boolean {
  if (!access) return false;
  return (
    heldByAdmin(access, type) ||
    heldPermissions(access).some((permission) => permission.type === type && isAreaWide(permission))
  );
}

export function tenantAccessPermits(
  access: TenantAccess | null | undefined,
  type: Exclude<AccessRuleTypeName, "identities_deny">,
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
  type: "fulfillment" | "inventory",
  tenantLocationId: string,
): boolean {
  if (!access) return false;
  if (tenantAccessIsAdmin(access)) return true;
  return locationFilterLists(access, type).some((filters) => coversLocation(filters, tenantLocationId));
}

export function tenantAccessLocations(
  access: TenantAccess | null | undefined,
  type: "fulfillment" | "inventory",
): TenantAccessLocations | null {
  if (!access) return null;
  if (tenantAccessIsAdmin(access)) return { type: "all" };
  const lists = locationFilterLists(access, type);
  if (lists.length === 0) return null;
  if (lists.some((filters) => filters.length === 0)) return { type: "all" };
  const ids = lists.flatMap((filters) => reachedLocations(filters));
  return { type: "at_locations", tenant_location_ids: [...new Set(ids)].sort() };
}
