import type { DataResidency, RetentionPolicy, SpaceRetention } from "./common";
import type { EpochMilliseconds } from "./time";
import type { InvoiceCounterTarget } from "./invoice";
import type { ReportedPayment } from "./job";
import type { CheckoutMode } from "./permission";
import type { PriceChoice } from "./price";

export type AuditActor =
  | { type: "session"; identity_id: string; session_id: string }
  | { type: "session_with_ip"; identity_id: string; session_id: string; ip: string }
  | { type: "delegate"; identity_id: string; session_id: string; for_identity_id: string }
  | { type: "delegate_with_ip"; identity_id: string; session_id: string; for_identity_id: string; ip: string }
  | { type: "api_token"; identity_id: string; api_token_id: string }
  | { type: "api_token_with_ip"; identity_id: string; api_token_id: string; ip: string }
  | { type: "agent"; step_id: string; conversation_message_id: string }
  | { type: "no_session" }
  | { type: "no_session_with_ip"; ip: string }
  | { type: "platform" };

export type AuditSubjectType =
  | "space"
  | "promotion_code"
  | "promotion"
  | "price_list"
  | "inventory_item"
  | "product"
  | "product_variant"
  | "inventory_level"
  | "inventory_unit"
  | "inventory_movement"
  | "booking_offering"
  | "access_offering"
  | "company_location"
  | "company_grant"
  | "subscription"
  | "company"
  | "price"
  | "space_grant"
  | "direct_grant"
  | "agent_access_grant"
  | "everyone_access_grant"
  | "api_token"
  | "access"
  | "conversation"
  | "conversation_message"
  | "collection"
  | "record"
  | "media"
  | "identity"
  | "cart"
  | "order"
  | "order_product_line"
  | "order_booking_line"
  | "payment"
  | "refund"
  | "fulfillment"
  | "return"
  | "rental"
  | "booking_resource"
  | "booking_service"
  | "automation"
  | "automation_node"
  | "automation_run"
  | "payment_option"
  | "location"
  | "market"
  | "provider"
  | "fiscal_device"
  | "fiscal_device_token"
  | "fiscal_receipt"
  | "suppression"
  | "inbox"
  | "sales_channel"
  | "zone"
  | "tax_category"
  | "shipping_profile"
  | "shipping_method"
  | "order_credit"
  | "invoice"
  | "payment_method"
  | "access_plan"
  | "experiment"
  | "session"
  | "layout"
  | "layout_element"
  | "index"
  | "job";

export interface AuditSubject {
  type: AuditSubjectType;
  id: string;
}

export interface StripeEvent {
  event_type: string;
  object_id: string;
}

export type AuditCollectionAudit = { type: "none" } | { type: "writes" } | { type: "reads_and_writes" };

export type AuditConfirmationMethod = { type: "phone_code" } | { type: "phone_link" } | { type: "email_code" } | { type: "email_link" };

export interface AuditConfirmationProof {
  method: AuditConfirmationMethod;
  destination: string;
}

export type AuditLogType =
  | { type: "space_grant_invite_created"; grant_id: string; access_ids: string[] }
  | { type: "space_grant_invite_updated"; grant_id: string; access_ids: string[] }
  | { type: "space_grant_invite_deleted"; grant_id: string; access_ids: string[] }
  | { type: "space_grant_created"; grant_id: string; identity_id: string; access_ids: string[] }
  | { type: "space_grant_updated"; grant_id: string; identity_id: string; access_ids: string[] }
  | { type: "space_grant_enabled"; grant_id: string; identity_id: string }
  | { type: "space_grant_disabled"; grant_id: string; identity_id: string }
  | { type: "space_grant_deleted"; grant_id: string; identity_id: string; access_ids: string[] }
  | { type: "identity_direct_grant_created"; grant_id: string; identity_id: string; access_ids: string[] }
  | { type: "identity_direct_grant_updated"; grant_id: string; identity_id: string; access_ids: string[] }
  | { type: "identity_direct_grant_deleted"; grant_id: string; identity_id: string; access_ids: string[] }
  | { type: "company_direct_grant_created"; grant_id: string; company_id: string; access_ids: string[] }
  | { type: "space_direct_grant_created"; grant_id: string; standard_space_id: string; access_ids: string[] }
  | { type: "space_direct_grant_updated"; grant_id: string; standard_space_id: string; access_ids: string[] }
  | { type: "space_direct_grant_deleted"; grant_id: string; standard_space_id: string; access_ids: string[] }
  | { type: "company_direct_grant_updated"; grant_id: string; company_id: string; access_ids: string[] }
  | { type: "company_direct_grant_deleted"; grant_id: string; company_id: string; access_ids: string[] }
  | { type: "agent_access_grant_created"; grant_id: string; step_id: string; inbox_id: string; access_ids: string[] }
  | { type: "agent_access_grant_updated"; grant_id: string; step_id: string; inbox_id: string; access_ids: string[] }
  | { type: "agent_access_grant_deleted"; grant_id: string; step_id: string; inbox_id: string; access_ids: string[] }
  | { type: "everyone_access_grant_created"; grant_id: string; access_ids: string[] }
  | { type: "everyone_access_grant_updated"; grant_id: string; access_ids: string[] }
  | { type: "everyone_access_grant_deleted"; grant_id: string; access_ids: string[] }
  | { type: "access_created"; access_id: string }
  | { type: "access_updated"; access_id: string }
  | { type: "access_deleted"; access_id: string }
  | { type: "delegate_grant_created"; identity_id: string; delegate_identity_id: string; grant_id: string; access_ids: string[] }
  | { type: "delegate_grant_deleted"; identity_id: string; delegate_identity_id: string; grant_id: string; access_ids: string[] }
  | { type: "delegate_grant_invite_created"; identity_id: string; grant_id: string; access_ids: string[] }
  | { type: "delegate_grant_invite_updated"; identity_id: string; grant_id: string; access_ids: string[] }
  | { type: "delegate_grant_invite_deleted"; identity_id: string; grant_id: string; access_ids: string[] }
  | { type: "identity_created"; identity_id: string }
  | { type: "identity_added"; identity_id: string }
  | { type: "identity_updated"; identity_id: string }
  | { type: "identity_read"; identity_id: string }
  | { type: "identity_file_read"; identity_id: string }
  | { type: "identity_list_read" }
  | { type: "identity_erased"; identity_id: string }
  | { type: "identity_merged"; source_identity_id: string; target_identity_id: string }
  | { type: "identity_exported"; identity_id: string }
  | { type: "identity_recovery_started"; identity_id: string; session_id: string }
  | { type: "identity_recovery_refused"; identity_id: string }
  | { type: "identity_recovery_completed" }
  | { type: "identity_suspended"; identity_id: string }
  | { type: "identity_unsuspended"; identity_id: string }
  | { type: "space_created" }
  | { type: "space_updated" }
  | { type: "space_suspended" }
  | { type: "space_resumed" }
  | { type: "space_archiving" }
  | { type: "space_archived" }
  | { type: "space_network_type_changed" }
  | { type: "space_ownership_transferred"; from_identity_id: string; to_identity_id: string }
  | { type: "space_test_delivery_updated" }
  | {
      type: "space_privacy_changed";
      residency_from: DataResidency;
      residency_to: DataResidency;
      retention_from: SpaceRetention[];
      retention_to: SpaceRetention[];
    }
  | { type: "space_deleted"; space_id: string; space_key: string }
  | { type: "location_created"; location_id: string }
  | { type: "location_updated"; location_id: string }
  | { type: "location_deleted"; location_id: string }
  | { type: "market_created"; market_id: string }
  | { type: "market_updated"; market_id: string }
  | { type: "market_deleted"; market_id: string }
  | { type: "provider_created"; provider_id: string }
  | { type: "provider_updated"; provider_id: string }
  | { type: "provider_deleted"; provider_id: string }
  | { type: "phone_number_created"; provider_id: string; phone_number_id: string }
  | { type: "phone_number_updated"; provider_id: string; phone_number_id: string }
  | { type: "phone_number_deleted"; provider_id: string; phone_number_id: string }
  | { type: "email_address_created"; provider_id: string; email_address_id: string }
  | { type: "email_address_deleted"; provider_id: string; email_address_id: string }
  | { type: "sales_channel_created"; sales_channel_id: string }
  | { type: "sales_channel_updated"; sales_channel_id: string }
  | { type: "sales_channel_deleted"; sales_channel_id: string }
  | { type: "identity_channel_added"; identity_id: string }
  | { type: "identity_channel_removed"; identity_id: string }
  | { type: "api_token_created"; identity_id: string; api_token_id: string }
  | { type: "api_token_deleted"; identity_id: string; api_token_id: string }
  | { type: "api_token_revoked"; identity_id: string; api_token_id: string }
  | { type: "stripe_payment_report_retried"; job_id: string; payment_option_id: string; payment: ReportedPayment; event: StripeEvent }
  | { type: "stripe_payment_report_dismissed"; job_id: string; payment_option_id: string; payment: ReportedPayment; event: StripeEvent }
  | { type: "monri_payment_report_retried"; job_id: string; payment_option_id: string; payment_id: string; monri_transaction_id: string }
  | { type: "monri_payment_report_dismissed"; job_id: string; payment_option_id: string; payment_id: string; monri_transaction_id: string }
  | { type: "incoming_email_retried"; job_id: string; provider_id: string; resend_email_id: string }
  | { type: "incoming_email_dismissed"; job_id: string; provider_id: string; resend_email_id: string }
  | { type: "incoming_sms_retried"; job_id: string; provider_id: string; provider_message_id: string }
  | { type: "incoming_sms_dismissed"; job_id: string; provider_id: string; provider_message_id: string }
  | { type: "incoming_whats_app_retried"; job_id: string; provider_id: string; provider_message_id: string }
  | { type: "incoming_whats_app_dismissed"; job_id: string; provider_id: string; provider_message_id: string }
  | { type: "incoming_instagram_retried"; job_id: string; provider_id: string; provider_message_id: string }
  | { type: "incoming_instagram_dismissed"; job_id: string; provider_id: string; provider_message_id: string }
  | { type: "phone_recording_cleanup_retried"; job_id: string; provider_id: string; conversation_message_id: string; provider_recording_id: string }
  | { type: "phone_recording_cleanup_dismissed"; job_id: string; provider_id: string; conversation_message_id: string; provider_recording_id: string }
  | { type: "eleven_labs_cleanup_retried"; job_id: string; provider_id: string; conversation_message_id: string; provider_conversation_id: string }
  | { type: "eleven_labs_cleanup_dismissed"; job_id: string; provider_id: string; conversation_message_id: string; provider_conversation_id: string }
  | { type: "session_revoked"; identity_id: string; session_id: string }
  | { type: "space_open_dispute_acknowledged"; space_id: string; payment_id: string }
  | { type: "space_retained_records_acknowledged"; space_id: string }
  | { type: "sign_in_succeeded" }
  | { type: "sign_in_failed"; identity_id: string }
  | { type: "sign_in_failed_unknown_identity" }
  | { type: "pin_set" }
  | { type: "pin_verified"; identity_id: string }
  | { type: "pin_failed"; identity_id: string }
  | { type: "pin_locked"; identity_id: string }
  | { type: "pin_changed" }
  | { type: "company_location_created"; company_id: string; company_location_id: string }
  | { type: "company_location_updated"; company_id: string; company_location_id: string }
  | { type: "company_location_deleted"; company_id: string; company_location_id: string }
  | { type: "company_grant_invite_created"; company_id: string; grant_id: string; access_ids: string[] }
  | { type: "company_grant_invite_updated"; company_id: string; grant_id: string; access_ids: string[] }
  | { type: "company_grant_invite_deleted"; company_id: string; grant_id: string; access_ids: string[] }
  | { type: "company_grant_created"; company_id: string; grant_id: string; identity_id: string; access_ids: string[] }
  | { type: "company_grant_updated"; company_id: string; grant_id: string; identity_id: string; access_ids: string[] }
  | { type: "company_grant_deleted"; company_id: string; grant_id: string; identity_id: string; access_ids: string[] }
  | { type: "company_created"; company_id: string }
  | { type: "company_updated"; company_id: string }
  | { type: "company_deleted"; company_id: string }
  | { type: "collection_created"; collection_id: string }
  | { type: "collection_updated"; collection_id: string }
  | { type: "collection_deleted"; collection_id: string }
  | { type: "collection_audit_changed"; collection_id: string; from: AuditCollectionAudit; to: AuditCollectionAudit }
  | { type: "collection_retention_changed"; collection_id: string; from: RetentionPolicy; to: RetentionPolicy }
  | { type: "record_file_read"; collection_id: string; record_id: string; media_id: string; identity_ids: string[] }
  | { type: "record_read"; collection_id: string; record_id: string; identity_ids: string[] }
  | { type: "record_created"; collection_id: string; record_id: string; identity_ids: string[] }
  | { type: "record_updated"; collection_id: string; record_id: string; identity_ids: string[] }
  | { type: "record_deleted"; collection_id: string; record_id: string; identity_ids: string[] }
  | { type: "record_printed"; collection_id: string; record_id: string; identity_ids: string[] }
  | { type: "record_finalized"; collection_id: string; record_id: string; identity_ids: string[] }
  | { type: "record_withdrawn"; collection_id: string; record_id: string; identity_ids: string[] }
  | { type: "record_identity_erased"; collection_id: string; record_id: string; identity_id: string }
  | { type: "record_identity_merged"; collection_id: string; record_id: string; source_identity_id: string; target_identity_id: string }
  | { type: "transcription_started"; identity_ids: string[] }
  | { type: "text_written"; identity_ids: string[] }
  | { type: "media_created"; media_id: string }
  | { type: "media_updated"; media_id: string }
  | { type: "media_deleted"; media_id: string }
  | { type: "experiment_created"; experiment_id: string }
  | { type: "experiment_updated"; experiment_id: string }
  | { type: "experiment_deleted"; experiment_id: string }
  | { type: "index_created"; index_id: string }
  | { type: "index_updated"; index_id: string }
  | { type: "index_deleted"; index_id: string }
  | { type: "experiment_started"; experiment_id: string }
  | { type: "experiment_paused"; experiment_id: string }
  | { type: "experiment_resumed"; experiment_id: string }
  | { type: "experiment_completed"; experiment_id: string }
  | { type: "conversation_created"; conversation_id: string; identity_ids: string[] }
  | { type: "conversation_updated"; conversation_id: string; identity_ids: string[] }
  | { type: "conversation_message_created"; conversation_id: string; conversation_message_id: string; identity_ids: string[] }
  | { type: "conversation_message_updated"; conversation_id: string; conversation_message_id: string; identity_ids: string[] }
  | { type: "conversation_message_list_read"; conversation_id: string; identity_ids: string[] }
  | { type: "conversation_message_file_read"; conversation_id: string; conversation_message_id: string; identity_ids: string[]; media_id: string }
  | { type: "call_read"; conversation_id: string; conversation_message_id: string; identity_ids: string[] }
  | { type: "call_recording_read"; conversation_id: string; conversation_message_id: string; identity_ids: string[] }
  | { type: "automation_created"; automation_id: string }
  | { type: "automation_updated"; automation_id: string }
  | { type: "automation_deleted"; automation_id: string }
  | { type: "automation_run_started"; automation_id: string; automation_run_id: string }
  | { type: "automation_run_cancelled"; automation_id: string; automation_run_id: string }
  | { type: "suppression_created"; suppression_id: string }
  | { type: "suppression_released"; suppression_id: string }
  | { type: "inbox_created"; inbox_id: string }
  | { type: "inbox_updated"; inbox_id: string }
  | { type: "inbox_deleted"; inbox_id: string }
  | { type: "promotion_code_created"; promotion_code_id: string; promotion_id: string }
  | { type: "promotion_code_updated"; promotion_code_id: string; promotion_id: string }
  | { type: "promotion_code_deleted"; promotion_code_id: string; promotion_id: string }
  | { type: "promotion_created"; promotion_id: string }
  | { type: "promotion_updated"; promotion_id: string }
  | { type: "promotion_deleted"; promotion_id: string }
  | { type: "product_variant_created"; product_id: string; variant_id: string }
  | { type: "product_variant_updated"; product_id: string; variant_id: string }
  | { type: "product_variant_deleted"; product_id: string; variant_id: string }
  | { type: "access_offering_created"; access_offering_id: string }
  | { type: "access_offering_updated"; access_offering_id: string }
  | { type: "access_offering_deleted"; access_offering_id: string }
  | { type: "price_created"; price_id: string; price_list_id: string; choice: PriceChoice }
  | { type: "price_updated"; price_id: string; price_list_id: string; choice: PriceChoice }
  | { type: "price_deleted"; price_id: string; price_list_id: string; choice: PriceChoice }
  | { type: "product_created"; product_id: string }
  | { type: "product_updated"; product_id: string }
  | { type: "product_deleted"; product_id: string }
  | { type: "zone_created"; zone_id: string }
  | { type: "zone_updated"; zone_id: string }
  | { type: "zone_deleted"; zone_id: string }
  | { type: "tax_category_created"; tax_category_id: string }
  | { type: "tax_category_updated"; tax_category_id: string }
  | { type: "tax_category_deleted"; tax_category_id: string }
  | { type: "shipping_profile_created"; shipping_profile_id: string }
  | { type: "shipping_profile_updated"; shipping_profile_id: string }
  | { type: "shipping_profile_deleted"; shipping_profile_id: string }
  | { type: "shipping_method_created"; shipping_method_id: string }
  | { type: "shipping_method_updated"; shipping_method_id: string }
  | { type: "shipping_method_deleted"; shipping_method_id: string }
  | { type: "inventory_item_created"; inventory_item_id: string }
  | { type: "inventory_item_updated"; inventory_item_id: string }
  | { type: "inventory_item_deleted"; inventory_item_id: string }
  | { type: "inventory_level_created"; inventory_level_id: string }
  | { type: "inventory_level_deleted"; inventory_level_id: string }
  | { type: "inventory_unit_created"; inventory_unit_id: string }
  | { type: "inventory_unit_updated"; inventory_unit_id: string }
  | { type: "inventory_movement_created"; inventory_movement_id: string }
  | { type: "booking_offering_created"; booking_offering_id: string; booking_service_id: string }
  | { type: "booking_offering_updated"; booking_offering_id: string; booking_service_id: string }
  | { type: "booking_offering_deleted"; booking_offering_id: string; booking_service_id: string }
  | { type: "booking_resource_created"; booking_resource_id: string }
  | { type: "booking_resource_updated"; booking_resource_id: string }
  | { type: "booking_resource_deleted"; booking_resource_id: string }
  | { type: "booking_service_created"; booking_service_id: string }
  | { type: "booking_service_updated"; booking_service_id: string }
  | { type: "booking_service_deleted"; booking_service_id: string }
  | { type: "price_list_created"; price_list_id: string }
  | { type: "price_list_updated"; price_list_id: string }
  | { type: "price_list_deleted"; price_list_id: string }
  | { type: "layout_created"; layout_id: string }
  | { type: "layout_updated"; layout_id: string }
  | { type: "layout_deleted"; layout_id: string }
  | { type: "layout_element_created"; layout_element_id: string; layout_id: string }
  | { type: "layout_element_updated"; layout_element_id: string; layout_id: string }
  | { type: "layout_element_deleted"; layout_element_id: string; layout_id: string }
  | { type: "cart_created"; cart_id: string }
  | { type: "cart_updated"; cart_id: string }
  | { type: "cart_offer_sent"; cart_id: string }
  | { type: "cart_confirmed"; cart_id: string; order_id: string; confirmation_id: string; mode: CheckoutMode; proofs: AuditConfirmationProof[] }
  | { type: "order_created"; cart_id: string; order_id: string }
  | { type: "order_updated"; order_id: string }
  | { type: "order_confirmed"; order_id: string }
  | { type: "order_cancelled"; order_id: string }
  | { type: "order_copy_resend_requested"; order_id: string }
  | { type: "order_product_line_updated"; order_id: string; order_line_id: string }
  | { type: "order_product_line_cancelled"; order_id: string; order_line_id: string }
  | { type: "order_booking_line_updated"; order_id: string; order_line_id: string }
  | { type: "order_booking_line_upcoming"; order_id: string; order_line_id: string }
  | { type: "order_booking_line_waiting"; order_id: string; order_line_id: string }
  | { type: "order_booking_line_in_progress"; order_id: string; order_line_id: string }
  | { type: "order_booking_line_attended"; order_id: string; order_line_id: string }
  | { type: "order_booking_line_no_show"; order_id: string; order_line_id: string }
  | { type: "order_booking_line_cancelled"; order_id: string; order_line_id: string }
  | { type: "order_booking_line_reminder_requested"; order_id: string; order_line_id: string; automation_node_id: string }
  | { type: "order_credit_created"; order_id: string; order_credit_id: string }
  | { type: "order_credit_voided"; order_id: string; order_credit_id: string }
  | { type: "subscription_activated"; grant_id: string }
  | { type: "subscription_updated"; grant_id: string }
  | { type: "subscription_blocked"; grant_id: string }
  | { type: "subscription_paused"; grant_id: string }
  | { type: "subscription_resumed"; grant_id: string }
  | { type: "subscription_ended"; grant_id: string }
  | { type: "subscription_cancellation_accepted"; grant_id: string }
  | { type: "subscription_switched"; grant_id: string }
  | { type: "subscription_renewal_skipped"; grant_id: string }
  | { type: "subscription_payment_method_changed"; grant_id: string }
  | { type: "fulfillment_created"; fulfillment_id: string }
  | { type: "fulfillment_ready"; fulfillment_id: string }
  | { type: "fulfillment_dispatched"; fulfillment_id: string }
  | { type: "fulfillment_collected"; fulfillment_id: string }
  | { type: "fulfillment_delivered"; fulfillment_id: string }
  | { type: "fulfillment_tracking_updated"; fulfillment_id: string }
  | { type: "fulfillment_cancelled"; fulfillment_id: string }
  | { type: "return_requested"; return_id: string }
  | { type: "return_opened"; return_id: string }
  | { type: "return_approved"; return_id: string }
  | { type: "return_location_chosen"; return_id: string }
  | { type: "return_declined"; return_id: string }
  | { type: "return_cancelled"; return_id: string }
  | { type: "return_received"; return_id: string }
  | { type: "return_decided"; return_id: string }
  | { type: "return_missing"; return_id: string }
  | { type: "return_tracking_updated"; return_id: string }
  | { type: "return_closed"; return_id: string }
  | { type: "rental_created"; rental_id: string }
  | { type: "rental_updated"; rental_id: string }
  | { type: "fulfillment_opened"; fulfillment_id: string }
  | { type: "fulfillment_held"; fulfillment_id: string }
  | { type: "fulfillment_released"; fulfillment_id: string }
  | { type: "fulfillment_assigned"; fulfillment_id: string }
  | { type: "fulfillment_moved"; fulfillment_id: string }
  | { type: "refund_created"; order_id: string; payment_id: string; refund_id: string }
  | { type: "refund_succeeded"; order_id: string; payment_id: string; refund_id: string }
  | { type: "refund_failed"; order_id: string; payment_id: string; refund_id: string }
  | { type: "payment_created"; order_id: string; payment_id: string }
  | { type: "payment_updated"; order_id: string; payment_id: string }
  | { type: "payment_paid"; order_id: string; payment_id: string }
  | { type: "payment_failed"; order_id: string; payment_id: string }
  | { type: "payment_voided"; order_id: string; payment_id: string }
  | { type: "payment_hold_resolved"; order_id: string; payment_id: string }
  | { type: "payment_option_created"; payment_option_id: string }
  | { type: "payment_option_updated"; payment_option_id: string }
  | { type: "fiscal_device_created"; fiscal_device_id: string }
  | { type: "fiscal_device_updated"; fiscal_device_id: string }
  | { type: "fiscal_device_archived"; fiscal_device_id: string }
  | { type: "fiscal_device_token_created"; fiscal_device_id: string; fiscal_device_token_id: string }
  | { type: "fiscal_device_token_revoked"; fiscal_device_id: string; fiscal_device_token_id: string }
  | { type: "fiscal_receipt_copied"; fiscal_receipt_id: string }
  | { type: "fiscal_receipt_corrected"; fiscal_receipt_id: string }
  | { type: "fiscal_receipt_delivery_requested"; fiscal_receipt_id: string }
  | { type: "fiscal_receipt_settled"; fiscal_receipt_id: string }
  | { type: "fiscal_receipts_issued"; order_id: string }
  | { type: "invoice_issued"; order_id: string; order_invoice_id: string }
  | { type: "invoice_reissued"; order_id: string; order_invoice_id: string; reversal_order_invoice_id: string; replacement_order_invoice_id: string }
  | { type: "outside_invoice_attached"; order_id: string; order_invoice_id: string }
  | { type: "outside_invoice_detached"; order_id: string; order_invoice_id: string }
  | { type: "outside_credit_note_attached"; order_id: string; order_invoice_id: string }
  | { type: "outside_credit_note_detached"; order_id: string; order_invoice_id: string }
  | { type: "invoice_counter_confirmed"; target: InvoiceCounterTarget }
  | { type: "payment_method_created"; payment_method_id: string }
  | { type: "payment_method_updated"; payment_method_id: string }
  | { type: "payment_method_revoked"; payment_method_id: string };

export type AuditResult = "allowed" | "refused";

export interface AuditLog {
  id: string;
  space_id: string;
  actor: AuditActor;
  type: AuditLogType;
  result: AuditResult;
  created_at: EpochMilliseconds;
}

interface FindAuditLogsPage {
  space_id: string;
  limit?: number;
  cursor?: string | null;
}

export type FindAuditLogsParams =
  | (FindAuditLogsPage & { identity_id?: never; subject_type?: never; subject_id?: never })
  | (FindAuditLogsPage & { identity_id: string; subject_type?: never; subject_id?: never })
  | (FindAuditLogsPage & { subject_type: AuditSubjectType; subject_id: string; identity_id?: never });

export interface AuditLogFindParams {
  space_id: string;
  index: string;
  identity_id?: string;
  subject_type?: AuditSubjectType;
  subject_id?: string;
  limit?: number;
  cursor?: string | null;
}
