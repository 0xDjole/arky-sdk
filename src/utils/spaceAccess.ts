import type { AccessRuleType, AccessRuleTypeName } from "../types/permission";
import type { PermissionLocationFilter } from "../types/permissionFilter";
import type { SpaceAccess, SpaceAccessLocations } from "../types/access";

const notHeldByAdmin: readonly AccessRuleTypeName[] = [
  "read_indexes",
  "network_spaces",
  "create_space",
  "create_identity",
  "own_records",
  "catalog",
  "get_product",
  "rent_product",
  "booking_sessions",
  "product_allowance",
  "purchase_limit",
  "purchase_minimum",
  "space_features",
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

function heldPermissions(access: SpaceAccess): AccessRuleType[] {
  return access.access_definitions.flatMap((entry) => entry.rules);
}

function isAreaWide(permission: AccessRuleType): boolean {
  if (permission.type === "identities_deny" || permission.type === "read_indexes") return false;
  return !("filters" in permission) || permission.filters.length === 0;
}

function writes(permission: AccessRuleType): boolean {
  return !("action" in permission) || permission.action === "write";
}

function heldByAdmin(access: SpaceAccess, type: AccessRuleTypeName): boolean {
  return !notHeldByAdmin.includes(type) && spaceAccessIsAdmin(access);
}

function locationFilterLists(
  access: SpaceAccess,
  type: "fulfillment" | "inventory",
): PermissionLocationFilter[][] {
  return heldPermissions(access).flatMap((permission) =>
    (permission.type === "fulfillment" || permission.type === "inventory") && permission.type === type
      ? [permission.filters]
      : [],
  );
}

function coversLocation(filters: PermissionLocationFilter[], locationId: string): boolean {
  return filters.every((filter) => filter.location_ids.includes(locationId));
}

function reachedLocations(filters: PermissionLocationFilter[]): string[] {
  const [first, ...rest] = filters;
  if (!first) return [];
  return first.location_ids.filter((id) => rest.every((filter) => filter.location_ids.includes(id)));
}

export function spaceAccessIsAdmin(access: SpaceAccess | null | undefined): boolean {
  if (!access) return false;
  return access.owner || heldPermissions(access).some((permission) => permission.type === "admin");
}

export function spaceAccessHolds(access: SpaceAccess | null | undefined, type: AccessRuleTypeName): boolean {
  if (!access) return false;
  return heldByAdmin(access, type) || heldPermissions(access).some((permission) => permission.type === type);
}

export function spaceAccessReads(
  access: SpaceAccess | null | undefined,
  type: Exclude<AccessRuleTypeName, "identities_deny">,
): boolean {
  if (!access) return false;
  return (
    heldByAdmin(access, type) ||
    heldPermissions(access).some((permission) => permission.type === type && isAreaWide(permission))
  );
}

export function spaceAccessPermits(
  access: SpaceAccess | null | undefined,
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

export function spaceAccessCovers(
  access: SpaceAccess | null | undefined,
  type: "fulfillment" | "inventory",
  locationId: string,
): boolean {
  if (!access) return false;
  if (spaceAccessIsAdmin(access)) return true;
  return locationFilterLists(access, type).some((filters) => coversLocation(filters, locationId));
}

export function spaceAccessLocations(
  access: SpaceAccess | null | undefined,
  type: "fulfillment" | "inventory",
): SpaceAccessLocations | null {
  if (!access) return null;
  if (spaceAccessIsAdmin(access)) return { type: "all" };
  const lists = locationFilterLists(access, type);
  if (lists.length === 0) return null;
  if (lists.some((filters) => filters.length === 0)) return { type: "all" };
  const ids = lists.flatMap((filters) => reachedLocations(filters));
  return { type: "at_locations", location_ids: [...new Set(ids)].sort() };
}
