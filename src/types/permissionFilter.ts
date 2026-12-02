export type PermissionFilterOperation =
  | "equals"
  | "greater_than"
  | "greater_than_or_equal"
  | "less_than"
  | "less_than_or_equal";

export type PermissionCompanyLocationFilter = { type: "at_locations"; company_location_ids: string[] };

export type PermissionCompanyOrderFilter =
  | { type: "at_locations"; company_location_ids: string[] }
  | { type: "own" };

export type PermissionCompanyPackageFilter =
  | { type: "at_locations"; company_location_ids: string[] }
  | { type: "own" };

export type PermissionTenantLocationFilter = { type: "at_locations"; tenant_location_ids: string[] };

export type PermissionBookingFilter =
  | { type: "on_resources"; booking_resource_ids: string[] }
  | { type: "at_locations"; tenant_location_ids: string[] };

export type PermissionBookingResourceFilter =
  | { type: "ids"; booking_resource_ids: string[] }
  | { type: "at_locations"; tenant_location_ids: string[] }
  | { type: "own" };

export type PermissionBookingServiceFilter = { type: "ids"; booking_service_ids: string[] };

export type PermissionCollectionFilter =
  | { type: "in_collections"; collection_ids: string[] }
  | { type: "text"; key: string; values: string[] }
  | { type: "number"; key: string; operation: PermissionFilterOperation; value: number }
  | { type: "boolean"; key: string; value: boolean }
  | { type: "own"; key: string }
  | { type: "users"; key: string; identity_ids: string[] }
  | { type: "booked_on_resources"; key: string; booking_resource_ids: string[] }
  | { type: "booked_on_services"; key: string; booking_service_ids: string[] }
  | { type: "booked_at_locations"; key: string; tenant_location_ids: string[] }
  | { type: "in_packages"; key: string; package_ids: string[] }
  | { type: "in_companies"; key: string; company_ids: string[] }
  | { type: "in_categories"; key: string; category_ids: string[] };

export type PermissionFormFilter =
  | { type: "ids"; form_ids: string[] }
  | { type: "users"; identity_ids: string[] }
  | { type: "booked_on_resources"; booking_resource_ids: string[] }
  | { type: "booked_on_services"; booking_service_ids: string[] }
  | { type: "booked_at_locations"; tenant_location_ids: string[] }
  | { type: "in_packages"; package_ids: string[] }
  | { type: "in_companies"; company_ids: string[] }
  | { type: "in_categories"; category_ids: string[] };

export type PermissionUserFilter =
  | { type: "users"; identity_ids: string[] }
  | { type: "booked_on_resources"; booking_resource_ids: string[] }
  | { type: "booked_on_services"; booking_service_ids: string[] }
  | { type: "booked_at_locations"; tenant_location_ids: string[] }
  | { type: "in_packages"; package_ids: string[] }
  | { type: "in_companies"; company_ids: string[] }
  | { type: "in_categories"; category_ids: string[] };

export type PermissionConversationFilter =
  | { type: "in_desks"; desk_ids: string[] }
  | { type: "users"; identity_ids: string[] }
  | { type: "booked_on_resources"; booking_resource_ids: string[] }
  | { type: "booked_on_services"; booking_service_ids: string[] }
  | { type: "booked_at_locations"; tenant_location_ids: string[] }
  | { type: "in_packages"; package_ids: string[] }
  | { type: "in_companies"; company_ids: string[] }
  | { type: "in_categories"; category_ids: string[] };

export type PermissionCallFilter =
  | { type: "on_phone_numbers"; phone_number_ids: string[] }
  | { type: "users"; identity_ids: string[] }
  | { type: "booked_on_resources"; booking_resource_ids: string[] }
  | { type: "booked_on_services"; booking_service_ids: string[] }
  | { type: "booked_at_locations"; tenant_location_ids: string[] }
  | { type: "in_packages"; package_ids: string[] }
  | { type: "in_companies"; company_ids: string[] }
  | { type: "in_categories"; category_ids: string[] };

export type PermissionUserFormFilter =
  | { type: "ids"; form_ids: string[] }
  | { type: "login" };

export type PermissionUserEntryFilter =
  | { type: "in_collections"; collection_ids: string[] }
  | { type: "text"; key: string; values: string[] }
  | { type: "number"; key: string; operation: PermissionFilterOperation; value: number }
  | { type: "boolean"; key: string; value: boolean }
  | { type: "own"; key: string }
  | { type: "login" };

export type PermissionUserDeskFilter =
  | { type: "ids"; desk_ids: string[] }
  | { type: "login" };
