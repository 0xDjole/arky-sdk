import type { AccessRuleType, AccessRuleTypeName } from "../types/permission";
import type { LocationScope } from "../types/permissionFilter";
import type { SpaceAccess, SpaceAccessLocations } from "../types/access";

const notHeldByAdmin: readonly AccessRuleTypeName[] = [
  "read_indexes",
  "parent_read_indexes",
  "own_orders",
  "network_spaces",
  "create_own_standard_space",
  "standard_space_default_access",
  "create_dependent_identity",
  "apply_promotions",
  "get_product",
  "rent_product",
  "booking_sessions",
  "product_allowance",
  "purchase_limit",
  "purchase_minimum",
  "space_features",
  "book_services",
  "change_own_bookings",
  "receive_bookings",
  "identities_deny",
  "parent_identities",
  "identity_recovery",
  "parent_access_grants",
  "parent_delegates",
  "start_conversations",
  "call_recordings",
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
];

function heldPermissions(access: SpaceAccess): AccessRuleType[] {
  return access.accesses.flatMap((entry) => entry.rules.map((rule) => rule.type));
}

function isAreaWide(permission: AccessRuleType): boolean {
  switch (permission.type) {
    case "identities_deny":
    case "read_indexes":
    case "parent_read_indexes":
    case "apply_promotions":
      return false;
    case "collections":
    case "create_records":
      return permission.scope.type === "all" && permission.fields.type === "all";
    case "book_services":
      return permission.services.type === "all" && permission.conditions.length === 0;
    case "change_own_bookings":
      return permission.services.type === "all";
    case "catalog":
      return permission.targets.type === "all" && permission.channels.type === "all";
    case "layouts":
    case "automations":
    case "run_automations":
      return permission.scope.type === "all";
    case "standard_space_access_grants":
    case "parent_identities":
    case "parent_access_grants":
    case "parent_delegates":
    case "identities":
    case "access_grants":
    case "delegates":
    case "conversations":
    case "start_conversations":
    case "call_recordings":
    case "bookings":
    case "booking_resources":
    case "booking_services":
    case "fulfillment":
    case "inventory":
      return permission.scope.type === "all";
    default:
      return true;
  }
}

function reads(permission: AccessRuleType): boolean {
  return !("action" in permission) || permission.action !== "fill";
}

function writes(permission: AccessRuleType): boolean {
  return !("action" in permission) || permission.action === "write";
}

function heldByAdmin(access: SpaceAccess, type: AccessRuleTypeName): boolean {
  return !notHeldByAdmin.includes(type) && spaceAccessIsAdmin(access);
}

function locationScopes(access: SpaceAccess, type: "fulfillment" | "inventory"): LocationScope[] {
  return heldPermissions(access).flatMap((permission) =>
    (permission.type === "fulfillment" || permission.type === "inventory") && permission.type === type
      ? [permission.scope]
      : [],
  );
}

function coversLocation(scope: LocationScope, locationId: string): boolean {
  return scope.type === "all" || scope.location_ids.includes(locationId);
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
    heldPermissions(access).some(
      (permission) => permission.type === type && isAreaWide(permission) && reads(permission),
    )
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
  return locationScopes(access, type).some((scope) => coversLocation(scope, locationId));
}

export function spaceAccessLocations(
  access: SpaceAccess | null | undefined,
  type: "fulfillment" | "inventory",
): SpaceAccessLocations | null {
  if (!access) return null;
  if (spaceAccessIsAdmin(access)) return { type: "all" };
  const scopes = locationScopes(access, type);
  if (scopes.length === 0) return null;
  const ids = new Set<string>();
  for (const scope of scopes) {
    if (scope.type === "all") return { type: "all" };
    for (const id of scope.location_ids) ids.add(id);
  }
  return { type: "at_locations", location_ids: [...ids].sort() };
}
