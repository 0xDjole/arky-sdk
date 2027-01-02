import type { AccessRuleType, AccessRuleTypeName } from "../types/permission";
import type { LocationScope } from "../types/permissionFilter";
import type { SpaceAccess, SpaceAccessLocations } from "../types/access";
import type { SpaceTypeName } from "../types/space";

const notHeldByAdmin: readonly AccessRuleTypeName[] = [
  "read_indexes",
  "parent_read_indexes",
  "own_orders",
  "networks",
  "create_own_standard_space",
  "standard_space_everyone_access",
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
  "company_locations",
  "company_access_grants",
  "company_payment_methods",
  "company_place_orders",
  "company_join_subscriptions",
  "company_digital_products",
  "company_orders",
  "company_subscriptions",
];

const networkOnlyHeldByAdmin: readonly AccessRuleTypeName[] = [
  "standard_space_usage",
  "standard_spaces",
  "standard_space_access_grants",
];

function areaOfName(type: AccessRuleTypeName): AccessRuleTypeName {
  switch (type) {
    case "standard_space_access_grants_filtered":
      return "standard_space_access_grants";
    case "parent_identities_filtered":
      return "parent_identities";
    case "parent_access_grants_by_access":
    case "parent_access_grants_by_access_key":
      return "parent_access_grants";
    case "parent_delegates_filtered":
      return "parent_delegates";
    case "identities_filtered":
      return "identities";
    case "access_grants_by_access":
    case "access_grants_by_access_key":
      return "access_grants";
    case "delegates_filtered":
      return "delegates";
    case "collections_filtered":
      return "collections";
    case "create_records_filtered":
      return "create_records";
    case "conversations_filtered":
      return "conversations";
    case "start_conversations_by_inbox":
    case "start_conversations_by_inbox_key":
      return "start_conversations";
    case "call_recordings_filtered":
      return "call_recordings";
    case "bookings_filtered":
      return "bookings";
    case "booking_resources_filtered":
      return "booking_resources";
    case "booking_services_by_id":
    case "booking_services_by_key":
      return "booking_services";
    case "book_services_except":
    case "book_services_by_id":
      return "book_services";
    case "change_own_bookings_except":
    case "change_own_bookings_by_service":
      return "change_own_bookings";
    case "layouts_by_id":
    case "layouts_by_key":
      return "layouts";
    case "fulfillment_at_locations":
      return "fulfillment";
    case "inventory_at_locations":
      return "inventory";
    case "automations_by_type":
    case "automations_by_id":
    case "automations_by_key":
      return "automations";
    case "run_flows":
    case "run_identity_batches":
    case "run_automations_by_id":
    case "run_functions":
    case "run_functions_by_id":
      return "run_automations";
    case "company_own_orders":
      return "company_orders";
    case "company_own_subscriptions":
      return "company_subscriptions";
    default:
      return type;
  }
}

function heldPermissions(access: SpaceAccess): AccessRuleType[] {
  return access.accesses.flatMap((entry) => entry.rules.map((rule) => rule.type));
}

function isAreaWide(permission: AccessRuleType): boolean {
  switch (permission.type) {
    case "identities_deny":
    case "read_indexes":
    case "parent_read_indexes":
    case "apply_promotions":
    case "standard_space_access_grants_filtered":
    case "parent_identities_filtered":
    case "parent_access_grants_by_access":
    case "parent_access_grants_by_access_key":
    case "parent_delegates_filtered":
    case "identities_filtered":
    case "access_grants_by_access":
    case "access_grants_by_access_key":
    case "delegates_filtered":
    case "collections_filtered":
    case "create_records_filtered":
    case "conversations_filtered":
    case "start_conversations_by_inbox":
    case "start_conversations_by_inbox_key":
    case "call_recordings_filtered":
    case "bookings_filtered":
    case "booking_resources_filtered":
    case "booking_services_by_id":
    case "booking_services_by_key":
    case "book_services_except":
    case "book_services_by_id":
    case "change_own_bookings_except":
    case "change_own_bookings_by_service":
    case "layouts_by_id":
    case "layouts_by_key":
    case "fulfillment_at_locations":
    case "inventory_at_locations":
    case "automations_by_type":
    case "automations_by_id":
    case "automations_by_key":
    case "run_flows":
    case "run_identity_batches":
    case "run_automations_by_id":
    case "run_functions":
    case "run_functions_by_id":
    case "company_own_orders":
    case "company_own_subscriptions":
      return false;
    case "collections":
      return true;
    case "create_records":
      return permission.conditions.length === 0;
    case "book_services":
      return permission.conditions.length === 0;
    case "catalog":
      return permission.targets.type === "all" && permission.channels.type === "all";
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

function isNonNetworkSpace(spaceType: SpaceTypeName | undefined): boolean {
  return spaceType === "standard" || spaceType === "standard_test";
}

function heldByAdmin(access: SpaceAccess, type: AccessRuleTypeName, spaceType?: SpaceTypeName): boolean {
  const area = areaOfName(type);
  if (notHeldByAdmin.includes(area)) return false;
  if (isNonNetworkSpace(spaceType) && networkOnlyHeldByAdmin.includes(area)) return false;
  return spaceAccessIsAdmin(access);
}

function matchesRule(permission: AccessRuleType, type: AccessRuleTypeName): boolean {
  if (permission.type === type || areaOfName(permission.type) === type) return true;
  return type === "run_automations" && areaOfName(permission.type) === "automations" && writes(permission);
}

function locationScopes(access: SpaceAccess, type: "fulfillment" | "inventory"): LocationScope[] {
  return heldPermissions(access).flatMap((permission): LocationScope[] => {
    if (type === "fulfillment") {
      if (permission.type === "fulfillment") return [{ type: "all" }];
      if (permission.type === "fulfillment_at_locations") {
        return [{ type: "by_id", location_ids: permission.location_ids }];
      }
    } else {
      if (permission.type === "inventory") return [{ type: "all" }];
      if (permission.type === "inventory_at_locations") {
        return [{ type: "by_id", location_ids: permission.location_ids }];
      }
    }
    return [];
  });
}

function coversLocation(scope: LocationScope, locationId: string): boolean {
  return scope.type === "all" || scope.location_ids.includes(locationId);
}

export function spaceAccessIsAdmin(access: SpaceAccess | null | undefined): boolean {
  if (!access) return false;
  return access.owner || heldPermissions(access).some((permission) => permission.type === "admin");
}

export function spaceAccessHolds(
  access: SpaceAccess | null | undefined,
  type: AccessRuleTypeName,
  spaceType?: SpaceTypeName,
): boolean {
  if (!access) return false;
  return heldByAdmin(access, type, spaceType) || heldPermissions(access).some((permission) => matchesRule(permission, type));
}

export function spaceAccessReads(
  access: SpaceAccess | null | undefined,
  type: Exclude<AccessRuleTypeName, "identities_deny">,
  spaceType?: SpaceTypeName,
): boolean {
  if (!access) return false;
  return (
    heldByAdmin(access, type, spaceType) ||
    heldPermissions(access).some(
      (permission) => matchesRule(permission, type) && isAreaWide(permission) && reads(permission),
    )
  );
}

export function spaceAccessPermits(
  access: SpaceAccess | null | undefined,
  type: Exclude<AccessRuleTypeName, "identities_deny">,
  spaceType?: SpaceTypeName,
): boolean {
  if (!access) return false;
  return (
    heldByAdmin(access, type, spaceType) ||
    heldPermissions(access).some(
      (permission) => matchesRule(permission, type) && isAreaWide(permission) && writes(permission),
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
