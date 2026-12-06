import type {
  PermissionBookingFilter,
  PermissionBookingResourceFilter,
  PermissionBookingServiceFilter,
  PermissionCallFilter,
  PermissionCheckoutFilter,
  PermissionCollectionFilter,
  PermissionCompanyLocationFilter,
  PermissionCompanyScopeFilter,
  PermissionConversationFilter,
  PermissionFormFilter,
  PermissionIdentityFilter,
  PermissionParentIdentityFilter,
  PermissionParentRoleFilter,
  PermissionStandardTenantRoleFilter,
  PermissionStartConversationFilter,
  PermissionSubmitFormFilter,
  PermissionTenantLocationFilter,
  PermissionTenantRoleFilter,
} from "./permissionFilter";

export type PermissionAction = "read" | "write";

export type PlatformAdminPermission = { type: "admin" };

export type PlatformAdminPermissionTypeName = PlatformAdminPermission["type"];

export type Signup = { type: "open" } | { type: "invited" };

export type Pin = { type: "none" } | { type: "required" };

export type SignInBirthDate = { type: "optional" } | { type: "required"; min_age_years: number | null };

export type CreateIdentityBirthDate = { type: "optional" } | { type: "required"; max_age_years: number | null };

export type ConfirmedIdentityEffect = { type: "keep_anonymous" } | { type: "link_identity" } | { type: "sign_in" };

export type CheckoutMode =
  | { type: "instant" }
  | { type: "confirm_phone"; identity: ConfirmedIdentityEffect }
  | { type: "confirm_email"; identity: ConfirmedIdentityEffect }
  | { type: "confirm_phone_or_email"; identity: ConfirmedIdentityEffect }
  | { type: "confirm_phone_and_email"; identity: ConfirmedIdentityEffect };

export type CheckoutModeTypeName = CheckoutMode["type"];

export type SubmitFormMode = { type: "instant" } | { type: "challenge"; provider_id: string };

export type SubmitFormModeTypeName = SubmitFormMode["type"];

export type RolePermission =
  | { type: "admin" }
  | { type: "create_tenant" }
  | { type: "standard_tenants"; action: PermissionAction }
  | { type: "standard_tenant_identity_roles"; action: PermissionAction; filters: PermissionStandardTenantRoleFilter[] }
  | { type: "verification_activity" }
  | { type: "usage_billing" }
  | { type: "create_identity"; role_ids: string[]; birth_date: CreateIdentityBirthDate }
  | { type: "sign_in_phone"; signup: Signup; pin: Pin; birth_date: SignInBirthDate }
  | { type: "sign_in_email"; signup: Signup; pin: Pin; birth_date: SignInBirthDate }
  | { type: "checkout"; mode: CheckoutMode; filters: PermissionCheckoutFilter[] }
  | { type: "packages" }
  | { type: "marketing" }
  | { type: "support" }
  | { type: "email" }
  | { type: "analytics" }
  | { type: "transcription" }
  | { type: "receive_bookings" }
  | { type: "orders"; action: PermissionAction }
  | { type: "payments"; action: PermissionAction }
  | { type: "layouts"; action: PermissionAction }
  | { type: "fulfillment"; action: PermissionAction; filters: PermissionTenantLocationFilter[] }
  | { type: "inventory"; action: PermissionAction; filters: PermissionTenantLocationFilter[] }
  | { type: "bookings"; action: PermissionAction; filters: PermissionBookingFilter[] }
  | { type: "booking_resources"; action: PermissionAction; filters: PermissionBookingResourceFilter[] }
  | { type: "booking_services"; action: PermissionAction; filters: PermissionBookingServiceFilter[] }
  | { type: "collections"; action: PermissionAction; filters: PermissionCollectionFilter[] }
  | { type: "forms"; action: PermissionAction; filters: PermissionFormFilter[] }
  | { type: "submit_forms"; mode: SubmitFormMode; filters: PermissionSubmitFormFilter[] }
  | { type: "identities"; action: PermissionAction; filters: PermissionIdentityFilter[] }
  | { type: "identities_deny"; filters: PermissionIdentityFilter[] }
  | { type: "parent_identities"; action: PermissionAction; filters: PermissionParentIdentityFilter[] }
  | { type: "identity_recovery" }
  | { type: "identity_roles"; action: PermissionAction; filters: PermissionTenantRoleFilter[] }
  | { type: "parent_identity_roles"; action: PermissionAction; filters: PermissionParentRoleFilter[] }
  | { type: "conversations"; action: PermissionAction; filters: PermissionConversationFilter[] }
  | { type: "start_conversations"; filters: PermissionStartConversationFilter[] }
  | { type: "calls"; filters: PermissionCallFilter[] };

export type RolePermissionTypeName = RolePermission["type"];

export type CompanyPermission =
  | { type: "admin"; filters: PermissionCompanyLocationFilter[] }
  | { type: "profile" }
  | { type: "addresses"; filters: PermissionCompanyLocationFilter[] }
  | { type: "identity_roles"; filters: PermissionCompanyLocationFilter[] }
  | { type: "payment_methods"; filters: PermissionCompanyLocationFilter[] }
  | { type: "place_orders"; filters: PermissionCompanyLocationFilter[] }
  | { type: "join_packages"; filters: PermissionCompanyLocationFilter[] }
  | { type: "digital_products"; filters: PermissionCompanyLocationFilter[] }
  | { type: "orders"; filters: PermissionCompanyScopeFilter[] }
  | { type: "bookings"; action: PermissionAction; filters: PermissionCompanyScopeFilter[] }
  | { type: "packages"; action: PermissionAction; filters: PermissionCompanyScopeFilter[] };

export type CompanyPermissionTypeName = CompanyPermission["type"];

export type RoleCondition = { type: "phone" } | { type: "email" } | { type: "pin" };

export interface RoleGrant {
  conditions: RoleCondition[];
  role_ids: string[];
}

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
