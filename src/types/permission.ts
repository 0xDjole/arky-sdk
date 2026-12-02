import type {
  PermissionBookingFilter,
  PermissionBookingResourceFilter,
  PermissionBookingServiceFilter,
  PermissionCallFilter,
  PermissionCollectionFilter,
  PermissionCompanyLocationFilter,
  PermissionCompanyOrderFilter,
  PermissionCompanyPackageFilter,
  PermissionConversationFilter,
  PermissionFormFilter,
  PermissionTenantLocationFilter,
  PermissionUserDeskFilter,
  PermissionUserEntryFilter,
  PermissionUserFilter,
  PermissionUserFormFilter,
} from "./permissionFilter";

export type PermissionAction = "read" | "write";

export type PlatformPermission = { type: "admin" };

export type NetworkPermission =
  | { type: "admin" }
  | { type: "logins" }
  | { type: "tenants"; action: PermissionAction }
  | { type: "plans"; action: PermissionAction }
  | { type: "booking_resources"; action: PermissionAction }
  | { type: "identity_recovery" }
  | { type: "guardians"; action: PermissionAction }
  | { type: "verification_activity" }
  | { type: "usage_billing"; action: PermissionAction };

export type NetworkPermissionTypeName = NetworkPermission["type"];

export type TenantPermission =
  | { type: "admin" }
  | { type: "packages" }
  | { type: "marketing" }
  | { type: "support" }
  | { type: "email" }
  | { type: "analytics" }
  | { type: "transcription" }
  | { type: "orders"; action: PermissionAction }
  | { type: "payments"; action: PermissionAction }
  | { type: "layouts"; action: PermissionAction }
  | { type: "fulfillment"; filters: PermissionTenantLocationFilter[] }
  | { type: "inventory"; filters: PermissionTenantLocationFilter[] }
  | { type: "bookings"; action: PermissionAction; filters: PermissionBookingFilter[] }
  | { type: "booking_resources"; action: PermissionAction; filters: PermissionBookingResourceFilter[] }
  | { type: "receive_bookings" }
  | { type: "booking_services"; action: PermissionAction; filters: PermissionBookingServiceFilter[] }
  | { type: "collections"; action: PermissionAction; filters: PermissionCollectionFilter[] }
  | { type: "forms"; action: PermissionAction; filters: PermissionFormFilter[] }
  | { type: "users"; action: PermissionAction; filters: PermissionUserFilter[] }
  | { type: "conversations"; action: PermissionAction; filters: PermissionConversationFilter[] }
  | { type: "calls"; filters: PermissionCallFilter[] }
  | { type: "users_deny"; filters: PermissionUserFilter[] };

export type TenantPermissionTypeName = TenantPermission["type"];

export type DefaultPermission =
  | { type: "submit_forms"; filters: PermissionUserFormFilter[] }
  | { type: "entries"; filters: PermissionUserEntryFilter[] }
  | { type: "start_conversations"; filters: PermissionUserDeskFilter[] };

export type DefaultPermissionTypeName = DefaultPermission["type"];

export type CompanyPermission =
  | { type: "admin"; filters: PermissionCompanyLocationFilter[] }
  | { type: "profile" }
  | { type: "addresses"; filters: PermissionCompanyLocationFilter[] }
  | { type: "members"; filters: PermissionCompanyLocationFilter[] }
  | { type: "payment_methods"; filters: PermissionCompanyLocationFilter[] }
  | { type: "place_orders"; filters: PermissionCompanyLocationFilter[] }
  | { type: "join_packages"; filters: PermissionCompanyLocationFilter[] }
  | { type: "digital_products"; filters: PermissionCompanyLocationFilter[] }
  | { type: "orders"; filters: PermissionCompanyOrderFilter[] }
  | { type: "packages"; action: PermissionAction; filters: PermissionCompanyPackageFilter[] };

export type CompanyPermissionTypeName = CompanyPermission["type"];

export type RoleSecondFactor = { type: "none" } | { type: "required" };

export type PermissionRefusalCode =
  | "PERMISSION.DUPLICATE"
  | "PERMISSION.ONCE_PER_ROLE"
  | "PERMISSION.ADMIN_ALONE"
  | "PERMISSION.ROLE_EMPTY"
  | "PERMISSION.IDS_EMPTY"
  | "PERMISSION.IDS_REPEATED"
  | "PERMISSION.FILTER_REPEATED"
  | "PERMISSION.KEY_WITHOUT_COLLECTION"
  | "PERMISSION.KEY_INVALID"
  | "PERMISSION.KEY_NOT_A_FIELD"
  | "PERMISSION.TEXT_VALUES"
  | "PERMISSION.NUMBER_NOT_FINITE"
  | "PERMISSION.ENTRIES_WITHOUT_COLLECTIONS"
  | "PERMISSION.DENY_EMPTY"
  | "PERMISSION.TARGET_MISSING"
  | "PERMISSION.TARGET_DELETING"
  | "PERMISSION.LOCATION_NOT_ACTIVE"
  | "PERMISSION.TOO_MANY"
  | "PERMISSION.NAMES_RECORD";
