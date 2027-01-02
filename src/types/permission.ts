import type {
  PermissionBookingFilter,
  PermissionBookingResourceFilter,
  PermissionCallFilter,
  PermissionCollectionFilter,
  PermissionConversationFilter,
  PermissionDelegateFilter,
  PermissionIdentityFilter,
  PermissionParentDelegateFilter,
  PermissionParentIdentityFilter,
  PermissionStandardSpaceAccessFilter,
} from "./permissionFilter";
import type { PlanFeatures } from "./space";
import type { AutomationType } from "./automation";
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

export type VisitorCheck = { type: "instant" } | { type: "bot_check"; provider_id: string };

export type VisitorCheckTypeName = VisitorCheck["type"];

export type CreateRecordStatus = "draft" | "active" | "final";

export type CreateRecordRequirement =
  | { type: "none" }
  | { type: "purchased_product"; collection_id: string; field_id: string }
  | { type: "attended_booking"; collection_id: string; field_id: string };

export type CollectionFieldScope =
  | { type: "all" }
  | { type: "by_id"; field_ids: string[] };

export type AccessForm =
  | { type: "required_once"; collection_id: string; link_field_id: string }
  | { type: "required_every_time"; collection_id: string; link_field_id: string }
  | { type: "optional"; collection_id: string; link_field_id: string };

export type AccessRuleType =
  | { type: "admin" }
  | { type: "markets"; action: PermissionAction }
  | { type: "sales_channels"; action: PermissionAction }
  | { type: "locations"; action: PermissionAction }
  | { type: "price_lists"; action: PermissionAction }
  | { type: "zones"; action: PermissionAction }
  | { type: "tax_categories"; action: PermissionAction }
  | { type: "shipping_profiles"; action: PermissionAction }
  | { type: "shipping_methods"; action: PermissionAction }
  | { type: "domains"; action: PermissionAction }
  | { type: "fiscal_devices"; action: PermissionAction }
  | { type: "payment_options"; action: PermissionAction }
  | { type: "audit_logs" }
  | { type: "standard_space_usage" }
  | { type: "networks"; action: PermissionAction }
  | { type: "create_own_standard_space" }
  | { type: "standard_spaces"; action: PermissionAction }
  | { type: "standard_space_access_grants"; action: PermissionAction }
  | {
      type: "standard_space_access_grants_filtered";
      action: PermissionAction;
      filters: PermissionStandardSpaceAccessFilter[];
    }
  | { type: "standard_space_everyone_access" }
  | { type: "parent_identities" }
  | { type: "parent_identities_filtered"; filters: PermissionParentIdentityFilter[] }
  | { type: "parent_access_grants"; action: PermissionAction }
  | { type: "parent_access_grants_by_access"; action: PermissionAction; access_ids: string[] }
  | { type: "parent_access_grants_by_access_key"; action: PermissionAction; keys: string[] }
  | { type: "parent_delegates"; action: PermissionAction }
  | { type: "parent_delegates_filtered"; action: PermissionAction; filters: PermissionParentDelegateFilter[] }
  | { type: "parent_read_indexes"; keys: string[] }
  | { type: "parent_join_indexes"; keys: string[] }
  | { type: "sign_in_phone"; signup: Signup; pin: Pin }
  | { type: "sign_in_email"; signup: Signup; pin: Pin }
  | { type: "create_dependent_identity"; access_ids: string[]; conditions: RecordCondition[] }
  | { type: "identity_recovery" }
  | { type: "identities"; action: PermissionAction }
  | { type: "identities_filtered"; action: PermissionAction; filters: PermissionIdentityFilter[] }
  | { type: "identities_deny"; filters: PermissionIdentityFilter[] }
  | { type: "access_grants"; action: PermissionAction }
  | { type: "access_grants_by_access"; action: PermissionAction; access_ids: string[] }
  | { type: "access_grants_by_access_key"; action: PermissionAction; keys: string[] }
  | { type: "delegates"; action: PermissionAction }
  | { type: "delegates_filtered"; action: PermissionAction; filters: PermissionDelegateFilter[] }
  | {
      type: "collections";
      action: CollectionAction;
    }
  | {
      type: "collections_filtered";
      action: CollectionAction;
      filters: PermissionCollectionFilter[];
      fields: CollectionFieldScope;
    }
  | {
      type: "create_records";
      status: CreateRecordStatus;
      conditions: RecordCondition[];
    }
  | {
      type: "create_records_filtered";
      check: VisitorCheck;
      status: CreateRecordStatus;
      requirement: CreateRecordRequirement;
      conditions: RecordCondition[];
      filters: PermissionCollectionFilter[];
      fields: CollectionFieldScope;
    }
  | { type: "read_indexes"; keys: string[] }
  | { type: "inboxes"; action: PermissionAction }
  | { type: "conversations"; action: PermissionAction }
  | { type: "conversations_filtered"; action: PermissionAction; filters: PermissionConversationFilter[] }
  | { type: "start_conversations" }
  | { type: "start_conversations_by_inbox"; inbox_ids: string[] }
  | { type: "start_conversations_by_inbox_key"; keys: string[] }
  | { type: "call_recordings" }
  | { type: "call_recordings_filtered"; filters: PermissionCallFilter[] }
  | { type: "messages"; action: PermissionAction }
  | { type: "ai_tools" }
  | { type: "bookings"; action: PermissionAction }
  | { type: "bookings_filtered"; action: PermissionAction; filters: PermissionBookingFilter[] }
  | { type: "booking_resources"; action: PermissionAction }
  | { type: "booking_resources_filtered"; action: PermissionAction; filters: PermissionBookingResourceFilter[] }
  | { type: "booking_services"; action: PermissionAction }
  | { type: "booking_services_by_id"; action: PermissionAction; booking_service_ids: string[] }
  | { type: "booking_services_by_key"; action: PermissionAction; keys: string[] }
  | {
      type: "book_services";
      conditions: RecordCondition[];
      forms: AccessForm[];
    }
  | {
      type: "book_services_except";
      booking_service_ids: string[];
      conditions: RecordCondition[];
      forms: AccessForm[];
    }
  | {
      type: "book_services_by_id";
      booking_service_ids: string[];
      conditions: RecordCondition[];
      forms: AccessForm[];
    }
  | { type: "change_own_bookings"; closes_before_start: Duration }
  | { type: "change_own_bookings_except"; booking_service_ids: string[]; closes_before_start: Duration }
  | { type: "change_own_bookings_by_service"; booking_service_ids: string[]; closes_before_start: Duration }
  | { type: "receive_bookings" }
  | { type: "layouts"; action: PermissionAction }
  | { type: "layouts_by_id"; action: PermissionAction; layout_ids: string[] }
  | { type: "layouts_by_key"; action: PermissionAction; keys: string[] }
  | { type: "products"; action: PermissionAction }
  | { type: "subscriptions"; action: PermissionAction }
  | { type: "catalog"; level: CatalogLevel; targets: CatalogTargets; channels: CatalogChannels }
  | { type: "apply_promotions"; promotion_ids: string[]; conditions: PromotionCondition[] }
  | { type: "companies"; action: PermissionAction }
  | { type: "own_orders" }
  | { type: "orders"; action: PermissionAction }
  | { type: "payments"; action: PermissionAction }
  | { type: "fulfillment"; action: PermissionAction }
  | { type: "fulfillment_at_locations"; action: PermissionAction; location_ids: string[] }
  | { type: "inventory"; action: PermissionAction }
  | { type: "inventory_at_locations"; action: PermissionAction; location_ids: string[] }
  | { type: "promotions"; action: PermissionAction }
  | { type: "experiments"; action: PermissionAction }
  | { type: "automations"; action: PermissionAction }
  | { type: "automations_by_type"; action: PermissionAction; types: AutomationType[] }
  | { type: "automations_by_id"; action: PermissionAction; automation_ids: string[] }
  | { type: "automations_by_key"; action: PermissionAction; keys: string[] }
  | { type: "run_automations" }
  | { type: "run_flows" }
  | { type: "run_identity_batches" }
  | { type: "run_automations_by_id"; automation_ids: string[] }
  | { type: "run_functions"; check: VisitorCheck }
  | { type: "run_functions_by_id"; automation_ids: string[]; check: VisitorCheck }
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
  | { type: "company_locations" }
  | { type: "company_access_grants" }
  | { type: "company_payment_methods" }
  | { type: "company_place_orders" }
  | { type: "company_join_subscriptions" }
  | { type: "company_digital_products" }
  | { type: "company_orders" }
  | { type: "company_own_orders" }
  | { type: "company_subscriptions"; action: PermissionAction }
  | { type: "company_own_subscriptions"; action: PermissionAction };

export type AccessRuleTypeName = AccessRuleType["type"];

export type RecordCondition =
  | { type: "phone_verified" }
  | { type: "email_verified" }
  | { type: "pin_verified" }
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
    };
