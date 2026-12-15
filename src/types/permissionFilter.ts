export type PermissionFilterOperation =
  | "equals"
  | "greater_than"
  | "greater_than_or_equal"
  | "less_than"
  | "less_than_or_equal";

export type PermissionAccessFilter =
  | { type: "access_definitions"; access_ids: string[] }
  | { type: "access_keys"; keys: string[] };

export type PermissionDelegateGrantFilter =
  | { type: "access_definitions"; access_ids: string[] }
  | { type: "access_keys"; keys: string[] }
  | { type: "on_identity"; filters: PermissionIdentityFilter[] };

export type PermissionParentDelegateGrantFilter =
  | { type: "access_definitions"; access_ids: string[] }
  | { type: "on_identity"; filters: PermissionParentIdentityFilter[] };

export type PermissionStandardAccessFilter =
  | { type: "tenants"; tenant_ids: string[] }
  | { type: "access_definitions"; access_ids: string[] };

export type PermissionParentIdentityFilter =
  | { type: "ids"; identity_ids: string[] }
  | { type: "with_access"; access_ids: string[] }
  | { type: "in_records"; record_ids: string[] }
  | { type: "own" };

export type PermissionIdentityFilter =
  | { type: "ids"; identity_ids: string[] }
  | { type: "with_access"; access_ids: string[] }
  | { type: "booked_on_resources"; booking_resource_ids: string[] }
  | { type: "booked_on_services"; booking_service_ids: string[] }
  | { type: "booked_on_service_keys"; keys: string[] }
  | { type: "booked_at_locations"; tenant_location_ids: string[] }
  | { type: "in_companies"; company_ids: string[] }
  | { type: "in_records"; record_ids: string[] }
  | { type: "own" };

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
  | { type: "identity"; key: string; filter: PermissionIdentityFilter }
  | { type: "booking_resource"; key: string; booking_resource_ids: string[] };

export type PermissionConversationFilter =
  | { type: "in_inboxes"; inbox_ids: string[] }
  | { type: "in_inbox_keys"; keys: string[] }
  | { type: "identity"; filter: PermissionIdentityFilter };

export type PermissionStartConversationFilter =
  | { type: "ids"; inbox_ids: string[] }
  | { type: "keys"; keys: string[] };

export type PermissionCallFilter =
  | { type: "on_providers"; provider_ids: string[] }
  | { type: "identity"; filter: PermissionIdentityFilter };
