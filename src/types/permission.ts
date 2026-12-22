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
  PermissionAccessFilter,
  PermissionStandardAccessFilter,
  PermissionStartConversationFilter,
  PermissionLocationFilter,
} from "./permissionFilter";
import type { PlanFeatures } from "./space";
import type {
  CatalogChannels,
  CatalogLevel,
  CatalogTargets,
  EntitlementDelivery,
  MinimumAmount,
  MinimumCounts,
  MinimumScope,
  GrantUnit,
  ItemReset,
} from "./accessOffering";

export type PermissionAction = "read" | "write";

export type IdentityRecordAction = "read" | "fill" | "write";

export type CompanyRecordScope = "all" | "own";

export type Signup = { type: "open" } | { type: "invited" };

export type Pin = { type: "none" } | { type: "required" };

export type ConfirmedIdentityEffect = { type: "keep_anonymous" } | { type: "link_identity" } | { type: "sign_in" };

export type CheckoutMode =
  | { type: "instant" }
  | { type: "confirm_phone"; identity: ConfirmedIdentityEffect }
  | { type: "confirm_email"; identity: ConfirmedIdentityEffect }
  | { type: "confirm_phone_or_email"; identity: ConfirmedIdentityEffect }
  | { type: "confirm_phone_and_email"; identity: ConfirmedIdentityEffect };

export type CheckoutModeTypeName = CheckoutMode["type"];

export type CreateRecordMode = { type: "instant" } | { type: "challenge"; provider_id: string };

export type CreateRecordModeTypeName = CreateRecordMode["type"];

export type AccessRuleType =
  | { type: "admin" }
  | { type: "read_indexes"; keys: string[] }
  | { type: "settings"; action: PermissionAction }
  | { type: "audit_logs" }
  | { type: "network_spaces"; action: PermissionAction }
  | { type: "create_space" }
  | { type: "standard_spaces"; action: PermissionAction }
  | { type: "standard_space_access_grants"; action: PermissionAction; filters: PermissionStandardAccessFilter[] }
  | { type: "verification_activity" }
  | { type: "usage_billing" }
  | { type: "parent_identities"; action: PermissionAction; filters: PermissionParentIdentityFilter[] }
  | { type: "parent_access_grants"; action: PermissionAction; filters: PermissionAccessFilter[] }
  | { type: "parent_delegates"; action: PermissionAction; filters: PermissionParentDelegateGrantFilter[] }
  | { type: "sign_in_phone"; signup: Signup; pin: Pin }
  | { type: "sign_in_email"; signup: Signup; pin: Pin }
  | { type: "own_records"; action: IdentityRecordAction; record_ids: string[] }
  | { type: "create_identity"; access_ids: string[]; conditions: RecordCondition[] }
  | { type: "identity_recovery" }
  | { type: "identities"; action: PermissionAction; filters: PermissionIdentityFilter[] }
  | { type: "identities_deny"; filters: PermissionIdentityFilter[] }
  | { type: "access_grants"; action: PermissionAction; filters: PermissionAccessFilter[] }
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
      variant_ids: string[];
      quantity: number;
      delivery: EntitlementDelivery;
      allocation_weight: number;
    }
  | { type: "rent_product"; id: string; variant_id: string; quantity: number; tax_category_id: string; allocation_weight: number }
  | {
      type: "booking_sessions";
      id: string;
      booking_service_ids: string[];
      sessions: number;
      reset: ItemReset;
    }
  | { type: "product_allowance"; id: string; variant_ids: string[]; amount: number; unit: GrantUnit; reset: ItemReset }
  | { type: "purchase_limit"; id: string; variant_ids: string[]; amount: number; unit: GrantUnit; reset: ItemReset }
  | { type: "purchase_minimum"; id: string; amount: MinimumAmount; unit: GrantUnit; counts: MinimumCounts; scope: MinimumScope }
  | { type: "space_features"; features: PlanFeatures }
  | { type: "orders"; action: PermissionAction }
  | { type: "payments"; action: PermissionAction }
  | { type: "fulfillment"; action: PermissionAction; filters: PermissionLocationFilter[] }
  | { type: "inventory"; action: PermissionAction; filters: PermissionLocationFilter[] }
  | { type: "marketing" }
  | { type: "analytics" }
  | { type: "company_admin" }
  | { type: "company_profile" }
  | { type: "company_addresses" }
  | { type: "company_access_grants" }
  | { type: "company_payment_methods" }
  | { type: "company_place_orders" }
  | { type: "company_join_subscriptions" }
  | { type: "company_digital_products" }
  | { type: "company_orders"; scope: CompanyRecordScope }
  | { type: "company_subscriptions"; action: PermissionAction; scope: CompanyRecordScope }
  | { type: "company_bookings"; action: PermissionAction; scope: CompanyRecordScope };

export type AccessRuleTypeName = AccessRuleType["type"];

export type RecordCondition =
  | { type: "in_records"; record_ids: string[] }
  | { type: "not_in_records"; record_ids: string[] }
  | { type: "field_present"; record_id: string; key: string }
  | { type: "select_in"; record_id: string; key: string; option_keys: string[] }
  | { type: "boolean_equals"; record_id: string; key: string; value: boolean }
  | { type: "number_at_least"; record_id: string; key: string; min: number }
  | { type: "number_at_most"; record_id: string; key: string; max: number }
  | { type: "number_between"; record_id: string; key: string; min: number; max: number }
  | { type: "date_years_at_least"; record_id: string; key: string; min: number; timezone: string }
  | { type: "date_years_at_most"; record_id: string; key: string; max: number; timezone: string }
  | { type: "date_years_between"; record_id: string; key: string; min: number; max: number; timezone: string };

export type AccessCondition =
  | { type: "phone" }
  | { type: "email" }
  | { type: "pin" }
  | RecordCondition;

export type PermissionRefusalCode =
  | "PERMISSION.DUPLICATE"
  | "PERMISSION.ONCE_PER_ACCESS"
  | "PERMISSION.ADMIN_ALONE"
  | "PERMISSION.ACCESS_EMPTY"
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
  | "PERMISSION.NETWORK_ONLY"
  | "PERMISSION.NOT_DELEGABLE"
  | "PERMISSION.CHALLENGE_PROVIDER_UNUSABLE";
