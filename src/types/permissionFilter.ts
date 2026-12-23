export type PermissionFilterOperation =
  | "equals"
  | "greater_than"
  | "greater_than_or_equal"
  | "less_than"
  | "less_than_or_equal";

export type PermissionAccessScope =
  | { type: "all" }
  | { type: "ids"; access_ids: string[] }
  | { type: "keys"; keys: string[] };

export type PermissionDelegateFilter =
  | { type: "accesses"; access_ids: string[] }
  | { type: "access_keys"; keys: string[] }
  | { type: "on_identity"; filters: PermissionIdentityFilter[] };

export type PermissionDelegateScope =
  | { type: "all" }
  | { type: "filtered"; filters: PermissionDelegateFilter[] };

export type PermissionParentDelegateFilter =
  | { type: "accesses"; access_ids: string[] }
  | { type: "on_identity"; filters: PermissionParentIdentityFilter[] };

export type PermissionParentDelegateScope =
  | { type: "all" }
  | { type: "filtered"; filters: PermissionParentDelegateFilter[] };

export type PermissionStandardSpaceAccessFilter =
  | { type: "spaces"; space_ids: string[] }
  | { type: "accesses"; access_ids: string[] };

export type PermissionStandardSpaceAccessScope =
  | { type: "all" }
  | { type: "filtered"; filters: PermissionStandardSpaceAccessFilter[] };

export type PermissionParentIdentityFilter =
  | { type: "ids"; identity_ids: string[] }
  | { type: "with_access"; access_ids: string[] }
  | {
      type: "in_records";
      collection_id: string;
      link_field_id: string;
      field_id: string;
      record_ids: string[];
    }
  | { type: "own" };

export type PermissionParentIdentityScope =
  | { type: "all" }
  | { type: "filtered"; filters: PermissionParentIdentityFilter[] };

export type PermissionIdentityFilter =
  | { type: "ids"; identity_ids: string[] }
  | { type: "with_access"; access_ids: string[] }
  | { type: "booked_on_resources"; booking_resource_ids: string[] }
  | { type: "booked_on_services"; booking_service_ids: string[] }
  | { type: "booked_on_service_keys"; keys: string[] }
  | { type: "booked_at_locations"; location_ids: string[] }
  | { type: "in_companies"; company_ids: string[] }
  | {
      type: "in_records";
      collection_id: string;
      link_field_id: string;
      field_id: string;
      record_ids: string[];
    }
  | { type: "own" };

export type PermissionIdentityScope =
  | { type: "all" }
  | { type: "filtered"; filters: PermissionIdentityFilter[] };

export type LocationScope = { type: "all" } | { type: "selected"; location_ids: string[] };

export type PermissionBookingFilter =
  | { type: "on_resources"; booking_resource_ids: string[] }
  | { type: "at_locations"; location_ids: string[] }
  | { type: "own" };

export type PermissionBookingScope =
  | { type: "all" }
  | { type: "filtered"; filters: PermissionBookingFilter[] };

export type PermissionBookingResourceFilter =
  | { type: "ids"; booking_resource_ids: string[] }
  | { type: "at_locations"; location_ids: string[] }
  | { type: "own" };

export type PermissionBookingResourceScope =
  | { type: "all" }
  | { type: "filtered"; filters: PermissionBookingResourceFilter[] };

export type PermissionBookingServiceScope =
  | { type: "all" }
  | { type: "ids"; booking_service_ids: string[] }
  | { type: "keys"; keys: string[] };

export type PermissionCollectionFilter =
  | { type: "in_collections"; collection_ids: string[] }
  | { type: "in_collection_keys"; keys: string[] }
  | { type: "text"; collection_id: string; field_id: string; values: string[] }
  | {
      type: "number";
      collection_id: string;
      field_id: string;
      operation: PermissionFilterOperation;
      value: number;
    }
  | { type: "boolean"; collection_id: string; field_id: string; value: boolean }
  | {
      type: "identity";
      collection_id: string;
      field_id: string;
      filter: PermissionIdentityFilter;
    }
  | {
      type: "booking_resource";
      collection_id: string;
      field_id: string;
      booking_resource_ids: string[];
    };

export type PermissionCollectionScope =
  | { type: "all" }
  | { type: "filtered"; filters: PermissionCollectionFilter[] };

export type PermissionConversationFilter =
  | { type: "in_inboxes"; inbox_ids: string[] }
  | { type: "in_inbox_keys"; keys: string[] }
  | { type: "identity"; filter: PermissionIdentityFilter };

export type PermissionConversationScope =
  | { type: "all" }
  | { type: "filtered"; filters: PermissionConversationFilter[] };

export type PermissionInboxScope =
  | { type: "all" }
  | { type: "ids"; inbox_ids: string[] }
  | { type: "keys"; keys: string[] };

export type PermissionCallFilter =
  | { type: "on_providers"; provider_ids: string[] }
  | { type: "identity"; filter: PermissionIdentityFilter };

export type PermissionCallScope =
  | { type: "all" }
  | { type: "filtered"; filters: PermissionCallFilter[] };
