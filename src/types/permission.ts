import type {
  PermissionBookingFilter,
  PermissionBookingResourceFilter,
  PermissionBookingServiceFilter,
  PermissionCallFilter,
  PermissionCollectionFilter,
  PermissionConversationFilter,
  PermissionDelegateGrantFilter,
  PermissionIdentityFilter,
  PermissionParentDelegateGrantFilter,
  PermissionParentIdentityFilter,
  PermissionRoleFilter,
  PermissionStandardTenantRoleFilter,
  PermissionStartConversationFilter,
  PermissionTenantLocationFilter,
} from "./permissionFilter";
import type { PlanFeatures } from "./tenant";
import type {
  CatalogChannels,
  CatalogLevel,
  CatalogTargets,
  EntitlementDelivery,
  MinimumCounts,
  MinimumScope,
  SessionReset,
} from "./roleGroup";

export type PermissionAction = "read" | "write";

export type IdentityCategoryAction = "read" | "fill" | "write";

export type CompanyRecordScope = "all" | "own";

export type Signup = { type: "open" } | { type: "invited" };

export type Pin = { type: "none" } | { type: "required" };

export type ConfirmedIdentityEffect = { type: "keep_anonymous" } | { type: "link_identity" } | { type: "sign_in" };

export type CheckoutMode =
  | { type: "instant" }
  | { type: "confirm_phone"; identity: ConfirmedIdentityEffect }
  | { type: "confirm_email"; identity: ConfirmedIdentityEffect }
  | { type: "confirm_phone_or_email"; identity: ConfirmedIdentityEffect }
  | { type: "challenge"; provider_id: string };

export type CheckoutModeTypeName = CheckoutMode["type"];

export type CreateRecordMode = { type: "instant" } | { type: "challenge"; provider_id: string };

export type CreateRecordModeTypeName = CreateRecordMode["type"];

export type RolePermission =
  | { type: "admin" }
  | { type: "settings"; action: PermissionAction }
  | { type: "audit_logs" }
  | { type: "network_tenants"; action: PermissionAction }
  | { type: "create_tenant" }
  | { type: "standard_tenants"; action: PermissionAction }
  | { type: "standard_tenant_role_grants"; action: PermissionAction; filters: PermissionStandardTenantRoleFilter[] }
  | { type: "verification_activity" }
  | { type: "usage_billing" }
  | { type: "parent_identities"; action: PermissionAction; filters: PermissionParentIdentityFilter[] }
  | { type: "parent_role_grants"; action: PermissionAction; filters: PermissionRoleFilter[] }
  | { type: "parent_delegates"; action: PermissionAction; filters: PermissionParentDelegateGrantFilter[] }
  | { type: "sign_in_phone"; signup: Signup; pin: Pin }
  | { type: "sign_in_email"; signup: Signup; pin: Pin }
  | { type: "own_categories"; action: IdentityCategoryAction; category_ids: string[] }
  | { type: "create_identity"; role_ids: string[]; conditions: CategoryCondition[] }
  | { type: "identity_recovery" }
  | { type: "identities"; action: PermissionAction; filters: PermissionIdentityFilter[] }
  | { type: "identities_deny"; filters: PermissionIdentityFilter[] }
  | { type: "role_grants"; action: PermissionAction; filters: PermissionRoleFilter[] }
  | { type: "delegates"; action: PermissionAction; filters: PermissionDelegateGrantFilter[] }
  | { type: "collections"; action: PermissionAction; filters: PermissionCollectionFilter[] }
  | { type: "create_records"; mode: CreateRecordMode; filters: PermissionCollectionFilter[] }
  | { type: "support" }
  | { type: "conversations"; action: PermissionAction; filters: PermissionConversationFilter[] }
  | { type: "start_conversations"; filters: PermissionStartConversationFilter[] }
  | { type: "calls"; filters: PermissionCallFilter[] }
  | { type: "email" }
  | { type: "transcription" }
  | { type: "bookings"; action: PermissionAction; filters: PermissionBookingFilter[] }
  | { type: "booking_resources"; action: PermissionAction; filters: PermissionBookingResourceFilter[] }
  | { type: "booking_services"; action: PermissionAction; filters: PermissionBookingServiceFilter[] }
  | { type: "receive_bookings" }
  | { type: "layouts"; action: PermissionAction }
  | { type: "products"; action: PermissionAction }
  | { type: "subscriptions"; action: PermissionAction }
  | { type: "catalog"; level: CatalogLevel; price_tiers: string[]; targets: CatalogTargets; channels: CatalogChannels }
  | {
      type: "get_product";
      id: string;
      key: string;
      variant_ids: string[];
      quantity: number;
      delivery: EntitlementDelivery;
      allocation_weight: number;
    }
  | { type: "rent_product"; variant_id: string; quantity: number; tax_category_id: string; allocation_weight: number }
  | {
      type: "booking_sessions";
      id: string;
      key: string;
      booking_service_ids: string[];
      sessions: number;
      reset: SessionReset;
    }
  | { type: "purchase_minimum"; quantity: number; counts: MinimumCounts; scope: MinimumScope }
  | { type: "tenant_features"; features: PlanFeatures }
  | { type: "orders"; action: PermissionAction }
  | { type: "payments"; action: PermissionAction }
  | { type: "fulfillment"; action: PermissionAction; filters: PermissionTenantLocationFilter[] }
  | { type: "inventory"; action: PermissionAction; filters: PermissionTenantLocationFilter[] }
  | { type: "marketing" }
  | { type: "analytics" }
  | { type: "company_admin" }
  | { type: "company_profile" }
  | { type: "company_addresses" }
  | { type: "company_role_grants" }
  | { type: "company_payment_methods" }
  | { type: "company_place_orders" }
  | { type: "company_join_subscriptions" }
  | { type: "company_digital_products" }
  | { type: "company_orders"; scope: CompanyRecordScope }
  | { type: "company_subscriptions"; action: PermissionAction; scope: CompanyRecordScope }
  | { type: "company_bookings"; action: PermissionAction; scope: CompanyRecordScope };

export type RolePermissionTypeName = RolePermission["type"];

export type CategoryCondition =
  | { type: "in_categories"; category_ids: string[] }
  | { type: "not_in_categories"; category_ids: string[] }
  | { type: "field_present"; category_id: string; key: string }
  | { type: "select_in"; category_id: string; key: string; option_keys: string[] }
  | { type: "boolean_equals"; category_id: string; key: string; value: boolean }
  | { type: "number_range"; category_id: string; key: string; min?: number; max?: number }
  | { type: "date_years"; category_id: string; key: string; min?: number; max?: number };

export type RoleCondition =
  | { type: "phone" }
  | { type: "email" }
  | { type: "pin" }
  | CategoryCondition;

export type PermissionRefusalCode =
  | "PERMISSION.DUPLICATE"
  | "PERMISSION.ONCE_PER_ROLE"
  | "PERMISSION.ADMIN_ALONE"
  | "PERMISSION.ROLE_EMPTY"
  | "PERMISSION.IDS_EMPTY"
  | "PERMISSION.IDS_REPEATED"
  | "PERMISSION.KEYS_EMPTY"
  | "PERMISSION.KEYS_REPEATED"
  | "PERMISSION.FILTER_REPEATED"
  | "PERMISSION.KEY_WITHOUT_COLLECTION"
  | "PERMISSION.KEY_INVALID"
  | "PERMISSION.KEY_NOT_A_FIELD"
  | "PERMISSION.TEXT_VALUES"
  | "PERMISSION.NUMBER_NOT_FINITE"
  | "PERMISSION.DENY_EMPTY"
  | "PERMISSION.TARGET_MISSING"
  | "PERMISSION.TARGET_DELETING"
  | "PERMISSION.LOCATION_NOT_ACTIVE"
  | "PERMISSION.TOO_MANY"
  | "PERMISSION.NAMES_RECORD"
  | "PERMISSION.NETWORK_ONLY"
  | "PERMISSION.NOT_DELEGABLE"
  | "PERMISSION.CHALLENGE_PROVIDER_UNUSABLE";
