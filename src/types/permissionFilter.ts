export type PermissionFilterOperation =
  | "equals"
  | "greater_than"
  | "greater_than_or_equal"
  | "less_than"
  | "less_than_or_equal";

export type PermissionRoleFilter =
  | { type: "roles"; role_ids: string[] }
  | { type: "on_identity"; filters: NetworkIdentityFilter[] };

export type PermissionTenantRoleFilter =
  | { type: "roles"; role_ids: string[] }
  | { type: "role_keys"; keys: string[] }
  | { type: "on_identity"; filters: PermissionIdentityFilter[] };

export type PermissionHqTenantRoleFilter =
  | { type: "tenants"; tenant_ids: string[] }
  | { type: "roles"; role_ids: string[] };

export type NetworkIdentityFilter =
  | { type: "ids"; identity_ids: string[] }
  | { type: "with_roles"; role_ids: string[] }
  | { type: "in_categories"; category_ids: string[] }
  | { type: "own" };

export type PermissionIdentityFilter =
  | { type: "ids"; identity_ids: string[] }
  | { type: "with_roles"; role_ids: string[] }
  | { type: "booked_on_resources"; booking_resource_ids: string[] }
  | { type: "booked_on_services"; booking_service_ids: string[] }
  | { type: "booked_on_service_keys"; keys: string[] }
  | { type: "booked_at_locations"; tenant_location_ids: string[] }
  | { type: "in_packages"; package_ids: string[] }
  | { type: "in_package_keys"; keys: string[] }
  | { type: "in_companies"; company_ids: string[] }
  | { type: "in_categories"; category_ids: string[] }
  | { type: "in_category_keys"; keys: string[] }
  | { type: "own" };

export type PermissionCheckoutFilter =
  | { type: "in_packages"; package_ids: string[] }
  | { type: "in_package_keys"; keys: string[] };

export type PermissionTenantLocationFilter = { type: "at_locations"; tenant_location_ids: string[] };

export type PermissionBookingFilter =
  | { type: "on_resources"; booking_resource_ids: string[] }
  | { type: "at_locations"; tenant_location_ids: string[] }
  | { type: "own" };

export type PermissionBookingResourceFilter =
  | { type: "ids"; booking_resource_ids: string[] }
  | { type: "at_locations"; tenant_location_ids: string[] }
  | { type: "own" };

export type PermissionBookingServiceFilter =
  | { type: "ids"; booking_service_ids: string[] }
  | { type: "keys"; keys: string[] };

export type PermissionCollectionFilter =
  | { type: "in_collections"; collection_ids: string[] }
  | { type: "in_collection_keys"; keys: string[] }
  | { type: "text"; key: string; values: string[] }
  | { type: "number"; key: string; operation: PermissionFilterOperation; value: number }
  | { type: "boolean"; key: string; value: boolean }
  | { type: "own"; key: string }
  | { type: "identity"; key: string; filter: PermissionIdentityFilter };

export type PermissionFormFilter =
  | { type: "ids"; form_ids: string[] }
  | { type: "keys"; keys: string[] }
  | { type: "identity"; filter: PermissionIdentityFilter };

export type PermissionSubmitFormFilter =
  | { type: "ids"; form_ids: string[] }
  | { type: "keys"; keys: string[] };

export type PermissionConversationFilter =
  | { type: "in_desks"; desk_ids: string[] }
  | { type: "in_desk_keys"; keys: string[] }
  | { type: "identity"; filter: PermissionIdentityFilter };

export type PermissionStartConversationFilter =
  | { type: "ids"; desk_ids: string[] }
  | { type: "keys"; keys: string[] };

export type PermissionCallFilter =
  | { type: "on_phone_numbers"; phone_number_ids: string[] }
  | { type: "identity"; filter: PermissionIdentityFilter };

export type PermissionCompanyLocationFilter = { type: "at_locations"; company_location_ids: string[] };

export type PermissionCompanyOrderFilter =
  | { type: "at_locations"; company_location_ids: string[] }
  | { type: "own" };

export type PermissionCompanyPackageFilter =
  | { type: "at_locations"; company_location_ids: string[] }
  | { type: "own" };
