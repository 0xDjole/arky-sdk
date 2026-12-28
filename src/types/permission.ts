import type {
  LocationScope,
  PermissionAccessScope,
  PermissionBookingResourceScope,
  PermissionBookingScope,
  PermissionBookingServiceScope,
  PermissionCallScope,
  PermissionCollectionScope,
  PermissionConversationScope,
  PermissionDelegateScope,
  PermissionIdentityFilter,
  PermissionIdentityScope,
  PermissionInboxScope,
  PermissionParentDelegateScope,
  PermissionParentIdentityScope,
  PermissionStandardSpaceAccessScope,
} from "./permissionFilter";
import type { PlanFeatures } from "./space";
import type { AutomationTriggerName, AutomationType } from "./automation";
import type { PromotionCondition } from "./promotion";
import type { Duration } from "./time";
import type {
  CatalogChannels,
  CatalogLevel,
  CatalogTargets,
  GrantItemDelivery,
  GrantUnit,
  ItemReset,
  MinimumAmount,
  MinimumCounts,
  MinimumScope,
} from "./accessOffering";

export type PermissionAction = "read" | "write";

export type CollectionAction = "read" | "fill" | "write";

export type CompanyOrderScope = "all" | "own";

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

export type CreateRecordStatus = "draft" | "active" | "final";

export type CreateRecordRequirement =
  | { type: "none" }
  | { type: "purchased_product"; collection_id: string; field_id: string }
  | { type: "attended_booking"; collection_id: string; field_id: string };

export type PermissionLayoutScope =
  | { type: "all" }
  | { type: "ids"; layout_ids: string[] }
  | { type: "keys"; keys: string[] };

export type PermissionAutomationScope =
  | { type: "all" }
  | { type: "types"; types: AutomationType[] }
  | { type: "triggers"; triggers: AutomationTriggerName[] }
  | { type: "ids"; automation_ids: string[] }
  | { type: "keys"; keys: string[] };

export type CollectionFieldScope =
  | { type: "all" }
  | { type: "selected"; field_ids: string[] };

export type BookingServiceScope =
  | { type: "all" }
  | { type: "all_except"; booking_service_ids: string[] }
  | { type: "selected"; booking_service_ids: string[] };

export type AccessForm =
  | { type: "required_once"; collection_id: string; link_field_id: string }
  | { type: "required_every_time"; collection_id: string; link_field_id: string }
  | { type: "optional"; collection_id: string; link_field_id: string };

export type AccessRuleType =
  | { type: "admin" }
  | { type: "settings"; action: PermissionAction }
  | { type: "audit_logs" }
  | { type: "usage_billing" }
  | { type: "network_spaces"; action: PermissionAction }
  | { type: "create_own_standard_space" }
  | { type: "standard_spaces"; action: PermissionAction }
  | {
      type: "standard_space_access_grants";
      action: PermissionAction;
      scope: PermissionStandardSpaceAccessScope;
    }
  | { type: "standard_space_default_access" }
  | { type: "parent_identities"; action: PermissionAction; scope: PermissionParentIdentityScope }
  | { type: "parent_access_grants"; action: PermissionAction; scope: PermissionAccessScope }
  | { type: "parent_delegates"; action: PermissionAction; scope: PermissionParentDelegateScope }
  | { type: "parent_read_indexes"; keys: string[]; join_records: boolean }
  | { type: "sign_in_phone"; signup: Signup; pin: Pin }
  | { type: "sign_in_email"; signup: Signup; pin: Pin }
  | { type: "create_dependent_identity"; access_ids: string[]; conditions: RecordCondition[] }
  | { type: "identity_recovery" }
  | { type: "identities"; action: PermissionAction; scope: PermissionIdentityScope }
  | { type: "identities_deny"; filters: PermissionIdentityFilter[] }
  | { type: "access_grants"; action: PermissionAction; scope: PermissionAccessScope }
  | { type: "delegates"; action: PermissionAction; scope: PermissionDelegateScope }
  | {
      type: "collections";
      action: CollectionAction;
      scope: PermissionCollectionScope;
      fields: CollectionFieldScope;
    }
  | {
      type: "create_records";
      mode: CreateRecordMode;
      status: CreateRecordStatus;
      requirement: CreateRecordRequirement;
      conditions: RecordCondition[];
      scope: PermissionCollectionScope;
      fields: CollectionFieldScope;
    }
  | { type: "read_indexes"; keys: string[] }
  | { type: "inboxes"; action: PermissionAction }
  | { type: "conversations"; action: PermissionAction; scope: PermissionConversationScope }
  | { type: "start_conversations"; scope: PermissionInboxScope }
  | { type: "call_recordings"; scope: PermissionCallScope }
  | { type: "messages"; action: PermissionAction }
  | { type: "ai_tools" }
  | { type: "bookings"; action: PermissionAction; scope: PermissionBookingScope }
  | { type: "booking_resources"; action: PermissionAction; scope: PermissionBookingResourceScope }
  | { type: "booking_services"; action: PermissionAction; scope: PermissionBookingServiceScope }
  | {
      type: "book_services";
      services: BookingServiceScope;
      conditions: RecordCondition[];
      forms: AccessForm[];
    }
  | { type: "change_own_bookings"; services: BookingServiceScope; closes_before_start: Duration }
  | { type: "receive_bookings" }
  | { type: "layouts"; action: PermissionAction; scope: PermissionLayoutScope }
  | { type: "products"; action: PermissionAction }
  | { type: "subscriptions"; action: PermissionAction }
  | { type: "catalog"; level: CatalogLevel; targets: CatalogTargets; channels: CatalogChannels }
  | { type: "apply_promotions"; promotion_ids: string[]; conditions: PromotionCondition[] }
  | { type: "own_orders"; action: PermissionAction }
  | { type: "orders"; action: PermissionAction }
  | { type: "payments"; action: PermissionAction }
  | { type: "fulfillment"; action: PermissionAction; scope: LocationScope }
  | { type: "inventory"; action: PermissionAction; scope: LocationScope }
  | { type: "promotions"; action: PermissionAction }
  | { type: "experiments"; action: PermissionAction }
  | { type: "automations"; action: PermissionAction; scope: PermissionAutomationScope }
  | { type: "run_automations"; scope: PermissionAutomationScope }
  | { type: "analytics" }
  | {
      type: "get_product";
      variant_ids: string[];
      quantity: number;
      delivery: GrantItemDelivery;
      allocation_weight: number;
    }
  | {
      type: "rent_product";
      variant_id: string;
      quantity: number;
      tax_category_id: string;
      allocation_weight: number;
    }
  | { type: "booking_sessions"; booking_service_ids: string[]; sessions: number; reset: ItemReset }
  | { type: "product_allowance"; variant_ids: string[]; amount: number; unit: GrantUnit; reset: ItemReset }
  | { type: "purchase_limit"; variant_ids: string[]; amount: number; unit: GrantUnit; reset: ItemReset }
  | { type: "purchase_minimum"; amount: MinimumAmount; unit: GrantUnit; counts: MinimumCounts; scope: MinimumScope }
  | { type: "space_features"; features: PlanFeatures }
  | { type: "company_admin" }
  | { type: "company_profile" }
  | { type: "company_addresses" }
  | { type: "company_access_grants" }
  | { type: "company_payment_methods" }
  | { type: "company_place_orders" }
  | { type: "company_join_subscriptions" }
  | { type: "company_digital_products" }
  | { type: "company_orders"; scope: CompanyOrderScope }
  | { type: "company_subscriptions"; action: PermissionAction; scope: CompanyOrderScope };

export type AccessRuleTypeName = AccessRuleType["type"];

export type RecordCondition =
  | { type: "phone" }
  | { type: "email" }
  | { type: "pin" }
  | {
      type: "in_records";
      collection_id: string;
      link_field_id: string;
      field_id: string;
      record_ids: string[];
    }
  | {
      type: "not_in_records";
      collection_id: string;
      link_field_id: string;
      field_id: string;
      record_ids: string[];
    }
  | { type: "field_present"; collection_id: string; link_field_id: string; field_id: string }
  | {
      type: "select_in";
      collection_id: string;
      link_field_id: string;
      field_id: string;
      option_keys: string[];
    }
  | {
      type: "boolean_equals";
      collection_id: string;
      link_field_id: string;
      field_id: string;
      value: boolean;
    }
  | {
      type: "number_at_least";
      collection_id: string;
      link_field_id: string;
      field_id: string;
      min: number;
    }
  | {
      type: "number_at_most";
      collection_id: string;
      link_field_id: string;
      field_id: string;
      max: number;
    }
  | {
      type: "number_between";
      collection_id: string;
      link_field_id: string;
      field_id: string;
      min: number;
      max: number;
    }
  | {
      type: "date_years_at_least";
      collection_id: string;
      link_field_id: string;
      field_id: string;
      min: number;
      timezone: string;
    }
  | {
      type: "date_years_at_most";
      collection_id: string;
      link_field_id: string;
      field_id: string;
      max: number;
      timezone: string;
    }
  | {
      type: "date_years_between";
      collection_id: string;
      link_field_id: string;
      field_id: string;
      min: number;
      max: number;
      timezone: string;
    };

export type PermissionRefusalCode =
  | "PERMISSION.DUPLICATE"
  | "PERMISSION.ONCE_PER_ACCESS"
  | "PERMISSION.ADMIN_ALONE"
  | "PERMISSION.ACCESS_EMPTY"
  | "PERMISSION.FILTERS_EMPTY"
  | "PERMISSION.IDS_EMPTY"
  | "PERMISSION.IDS_REPEATED"
  | "PERMISSION.KEYS_EMPTY"
  | "PERMISSION.KEYS_REPEATED"
  | "PERMISSION.FILTER_REPEATED"
  | "PERMISSION.COLLECTIONS_MIXED"
  | "PERMISSION.FIELDS_WITHOUT_COLLECTION"
  | "PERMISSION.PUBLIC_FIELDS_ALL"
  | "PERMISSION.FORM_REPEATED"
  | "PERMISSION.CUTOFF_INVALID"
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
  | "PERMISSION.CHALLENGE_PROVIDER_UNUSABLE"
  | "PERMISSION.VARIANTS_MIXED"
  | "PERMISSION.DELIVERY_SCHEDULE";
