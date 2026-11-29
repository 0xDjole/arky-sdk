import type { EpochMilliseconds } from "./time";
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

export type PlatformPermissionType = { type: "platform_admin" };

export type NetworkPermissionType =
  | { type: "network_admin"; network_id: string }
  | { type: "network_logins"; network_id: string }
  | { type: "network_tenants"; network_id: string; action: PermissionAction }
  | { type: "network_plans"; network_id: string; action: PermissionAction };

export type NetworkPermissionTypeName = NetworkPermissionType["type"];

export type CompanyPermissionType =
  | { type: "company_admin"; tenant_id: string; company_id: string; filters: PermissionCompanyLocationFilter[] }
  | { type: "company_profile"; tenant_id: string; company_id: string }
  | { type: "company_addresses"; tenant_id: string; company_id: string; filters: PermissionCompanyLocationFilter[] }
  | { type: "company_members"; tenant_id: string; company_id: string; filters: PermissionCompanyLocationFilter[] }
  | {
      type: "company_payment_methods";
      tenant_id: string;
      company_id: string;
      filters: PermissionCompanyLocationFilter[];
    }
  | { type: "company_place_orders"; tenant_id: string; company_id: string; filters: PermissionCompanyLocationFilter[] }
  | { type: "company_join_packages"; tenant_id: string; company_id: string; filters: PermissionCompanyLocationFilter[] }
  | {
      type: "company_digital_products";
      tenant_id: string;
      company_id: string;
      filters: PermissionCompanyLocationFilter[];
    }
  | { type: "company_orders"; tenant_id: string; company_id: string; filters: PermissionCompanyOrderFilter[] }
  | {
      type: "company_packages";
      tenant_id: string;
      company_id: string;
      action: PermissionAction;
      filters: PermissionCompanyPackageFilter[];
    };

export type CompanyPermissionTypeName = CompanyPermissionType["type"];

export type TenantPermissionType =
  | { type: "tenant_admin"; tenant_id: string }
  | { type: "tenant_packages"; tenant_id: string }
  | { type: "tenant_marketing"; tenant_id: string }
  | { type: "tenant_support"; tenant_id: string }
  | { type: "tenant_email"; tenant_id: string }
  | { type: "tenant_analytics"; tenant_id: string }
  | { type: "tenant_transcription"; tenant_id: string }
  | { type: "tenant_orders"; tenant_id: string; action: PermissionAction }
  | { type: "tenant_payments"; tenant_id: string; action: PermissionAction }
  | { type: "tenant_layouts"; tenant_id: string; action: PermissionAction }
  | { type: "tenant_fulfillment"; tenant_id: string; filters: PermissionTenantLocationFilter[] }
  | { type: "tenant_inventory"; tenant_id: string; filters: PermissionTenantLocationFilter[] }
  | { type: "tenant_bookings"; tenant_id: string; action: PermissionAction; filters: PermissionBookingFilter[] }
  | {
      type: "tenant_booking_resources";
      tenant_id: string;
      action: PermissionAction;
      filters: PermissionBookingResourceFilter[];
    }
  | {
      type: "tenant_booking_services";
      tenant_id: string;
      action: PermissionAction;
      filters: PermissionBookingServiceFilter[];
    }
  | { type: "tenant_collections"; tenant_id: string; action: PermissionAction; filters: PermissionCollectionFilter[] }
  | { type: "tenant_forms"; tenant_id: string; action: PermissionAction; filters: PermissionFormFilter[] }
  | { type: "tenant_users"; tenant_id: string; action: PermissionAction; filters: PermissionUserFilter[] }
  | { type: "tenant_conversations"; tenant_id: string; action: PermissionAction; filters: PermissionConversationFilter[] }
  | { type: "tenant_calls"; tenant_id: string; filters: PermissionCallFilter[] }
  | { type: "tenant_users_deny"; tenant_id: string; filters: PermissionUserFilter[] };

export type TenantPermissionTypeName = TenantPermissionType["type"];

export type UserPermissionType =
  | { type: "user_submit_forms"; tenant_id: string; filters: PermissionUserFormFilter[] }
  | { type: "user_entries"; tenant_id: string; filters: PermissionUserEntryFilter[] }
  | { type: "user_start_conversations"; tenant_id: string; filters: PermissionUserDeskFilter[] };

export type UserPermissionTypeName = UserPermissionType["type"];

export type PermissionType =
  | PlatformPermissionType
  | NetworkPermissionType
  | CompanyPermissionType
  | TenantPermissionType
  | UserPermissionType;

export type PermissionRefusalCode =
  | "PERMISSION.ROLE_KIND"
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
  | "PERMISSION.TOO_MANY";

export interface TenantRolePermission {
  id: string;
  role_id: string;
  type: TenantPermissionType;
  created_at: EpochMilliseconds;
}

export interface UserRolePermission {
  id: string;
  role_id: string;
  type: UserPermissionType;
  created_at: EpochMilliseconds;
}

export interface NetworkRolePermission {
  id: string;
  role_id: string;
  type: NetworkPermissionType;
  created_at: EpochMilliseconds;
}

export interface CompanyRolePermission {
  id: string;
  role_id: string;
  type: CompanyPermissionType;
  created_at: EpochMilliseconds;
}
