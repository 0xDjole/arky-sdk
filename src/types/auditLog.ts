import type { EpochMilliseconds } from "./time";
import type { Actor } from "./common";
import type { CheckoutMode } from "./permission";

export type AuditSubjectType =
  | "tenant"
  | "promotion_code"
  | "promotion"
  | "inventory_item"
  | "product"
  | "product_variant"
  | "inventory_level"
  | "inventory_unit"
  | "inventory_movement"
  | "booking_offering"
  | "package"
  | "package_item"
  | "package_access"
  | "company_location"
  | "company_role_grant"
  | "package_offering"
  | "package_member"
  | "company"
  | "package_item_price"
  | "tenant_role_grant"
  | "agent_role_grant"
  | "default_role_grant"
  | "api_token"
  | "role"
  | "conversation"
  | "conversation_message"
  | "collection"
  | "entry"
  | "note"
  | "media"
  | "form_submission"
  | "category"
  | "identity"
  | "cart"
  | "order"
  | "order_product_line_item"
  | "order_booking_line_item"
  | "payment"
  | "refund"
  | "fulfillment"
  | "return"
  | "rental"
  | "fulfillment_job"
  | "booking_resource"
  | "booking_service"
  | "broadcast"
  | "payment_option"
  | "tenant_location"
  | "market"
  | "tenant_provider"
  | "fiscal_device"
  | "fiscal_device_token"
  | "fiscal_receipt"
  | "message_rule"
  | "suppression"
  | "phone_number"
  | "email_address"
  | "email_layout"
  | "inbox"
  | "agent"
  | "form"
  | "sales_channel"
  | "zone"
  | "tax_category"
  | "shipping_profile"
  | "shipping_method"
  | "order_credit"
  | "invoice"
  | "count"
  | "payment_method"
  | "experiment"
  | "session"
  | "provider_event"
  | "layout"
  | "layout_element";

export type AuditNoteOwner =
  | { type: "identity"; identity_id: string }
  | { type: "company"; company_id: string };

export type AuditCollectionAudit = { type: "none" } | { type: "reads" } | { type: "writes" } | { type: "reads_and_writes" };

export type AuditFormAudit = { type: "none" } | { type: "reads" } | { type: "writes" } | { type: "reads_and_writes" };

export type AuditConfirmationMethod = { type: "phone_code" } | { type: "phone_link" } | { type: "email_code" } | { type: "email_link" };

export interface AuditConfirmationProof {
  method: AuditConfirmationMethod;
  destination: string;
}

export type AuditAction =
  | { action: "promotion_code_created"; promotion_code_id: string }
  | { action: "promotion_code_updated"; promotion_code_id: string }
  | { action: "promotion_code_deleted"; promotion_code_id: string }
  | { action: "promotion_created"; promotion_id: string }
  | { action: "promotion_updated"; promotion_id: string }
  | { action: "promotion_deleted"; promotion_id: string }
  | { action: "inventory_item_created"; inventory_item_id: string }
  | { action: "inventory_item_updated"; inventory_item_id: string }
  | { action: "inventory_item_deleted"; inventory_item_id: string }
  | { action: "product_variant_created"; product_id: string; product_variant_id: string }
  | { action: "product_variant_updated"; product_id: string; product_variant_id: string }
  | { action: "product_variant_deleted"; product_id: string; product_variant_id: string }
  | { action: "inventory_level_created"; inventory_level_id: string }
  | { action: "inventory_level_updated"; inventory_level_id: string }
  | { action: "inventory_level_deleted"; inventory_level_id: string }
  | { action: "inventory_unit_created"; inventory_unit_id: string }
  | { action: "inventory_unit_updated"; inventory_unit_id: string }
  | { action: "inventory_movement_created"; inventory_movement_id: string }
  | { action: "booking_offering_created"; booking_offering_id: string }
  | { action: "booking_offering_updated"; booking_offering_id: string }
  | { action: "booking_offering_deleted"; booking_offering_id: string }
  | { action: "package_created"; package_id: string }
  | { action: "package_updated"; package_id: string }
  | { action: "package_deleted"; package_id: string }
  | { action: "package_item_created"; package_item_id: string }
  | { action: "package_item_updated"; package_item_id: string }
  | { action: "package_item_deleted"; package_item_id: string }
  | { action: "package_access_created"; package_access_id: string }
  | { action: "package_access_deleted"; package_access_id: string }
  | { action: "company_location_created"; company_id: string; company_location_id: string }
  | { action: "company_location_updated"; company_id: string; company_location_id: string }
  | { action: "company_location_deleted"; company_id: string; company_location_id: string }
  | { action: "default_role_grant_created"; role_grant_id: string }
  | { action: "default_role_grant_updated"; role_grant_id: string }
  | { action: "default_role_grant_deleted"; role_grant_id: string }
  | { action: "tenant_role_grant_created"; role_grant_id: string; identity_id: string | null }
  | { action: "tenant_role_grant_updated"; role_grant_id: string; identity_id: string | null }
  | { action: "tenant_role_grant_deleted"; role_grant_id: string; identity_id: string | null }
  | { action: "agent_role_grant_created"; role_grant_id: string }
  | { action: "agent_role_grant_updated"; role_grant_id: string }
  | { action: "agent_role_grant_deleted"; role_grant_id: string }
  | { action: "company_role_grant_created"; company_id: string; role_grant_id: string; identity_id: string | null }
  | { action: "company_role_grant_updated"; company_id: string; role_grant_id: string; identity_id: string | null }
  | { action: "company_role_grant_deleted"; company_id: string; role_grant_id: string; identity_id: string | null }
  | { action: "role_created"; role_id: string }
  | { action: "role_updated"; role_id: string }
  | { action: "role_deleted"; role_id: string }
  | { action: "conversation_created"; conversation_id: string; identity_id: string }
  | { action: "conversation_updated"; conversation_id: string; identity_id: string }
  | { action: "conversation_message_created"; conversation_id: string; conversation_message_id: string; identity_id: string }
  | { action: "conversation_message_updated"; conversation_id: string; conversation_message_id: string; identity_id: string }
  | { action: "conversation_message_list_read"; conversation_id: string; identity_id: string }
  | { action: "conversation_message_file_read"; conversation_id: string; conversation_message_id: string; identity_id: string; sha256: string }
  | { action: "call_read"; conversation_id: string; conversation_message_id: string; identity_id: string }
  | { action: "call_recording_read"; conversation_id: string; conversation_message_id: string; identity_id: string }
  | { action: "collection_created"; collection_id: string }
  | { action: "collection_updated"; collection_id: string }
  | { action: "collection_deleted"; collection_id: string }
  | { action: "collection_audit_changed"; collection_id: string; from: AuditCollectionAudit; to: AuditCollectionAudit }
  | { action: "entry_read"; collection_id: string; entry_id: string; identity_ids: string[] }
  | { action: "entry_file_read"; collection_id: string; entry_id: string; media_id: string; identity_ids: string[] }
  | { action: "entry_created"; collection_id: string; entry_id: string; identity_ids: string[] }
  | { action: "entry_updated"; collection_id: string; entry_id: string; identity_ids: string[] }
  | { action: "entry_deleted"; collection_id: string; entry_id: string; identity_ids: string[] }
  | { action: "entry_printed"; collection_id: string; entry_id: string; identity_ids: string[] }
  | { action: "entry_finalized"; collection_id: string; entry_id: string; identity_ids: string[] }
  | { action: "entry_withdrawn"; collection_id: string; entry_id: string; identity_ids: string[] }
  | { action: "entry_shared"; collection_id: string; entry_id: string; target_tenant_id: string; target_entry_id: string; identity_ids: string[] }
  | { action: "entry_identity_deleted"; collection_id: string; entry_id: string; identity_id: string }
  | { action: "entry_identity_erased"; collection_id: string; entry_id: string; identity_id: string }
  | { action: "entry_identity_merged"; collection_id: string; entry_id: string; identity_id: string; target_identity_id: string }
  | { action: "transcription_started"; identity_ids: string[] }
  | { action: "text_written"; identity_ids: string[] }
  | { action: "note_created"; note_id: string; owner: AuditNoteOwner }
  | { action: "note_updated"; note_id: string; owner: AuditNoteOwner }
  | { action: "note_deleted"; note_id: string; owner: AuditNoteOwner }
  | { action: "note_list_read"; owner: AuditNoteOwner }
  | { action: "form_submission_created"; form_id: string; form_submission_id: string; identity_id: string }
  | { action: "form_submission_updated"; form_id: string; form_submission_id: string; identity_id: string }
  | { action: "form_submission_finalized"; form_id: string; form_submission_id: string; identity_id: string }
  | { action: "form_submission_withdrawn"; form_id: string; form_submission_id: string; identity_id: string }
  | { action: "form_submission_stage_changed"; form_id: string; form_submission_id: string; identity_id: string }
  | { action: "form_submission_deleted"; form_id: string; form_submission_id: string; identity_id: string }
  | { action: "form_submission_file_read"; form_id: string; form_submission_id: string; identity_id: string; sha256: string }
  | { action: "form_submission_read"; form_id: string; form_submission_id: string; identity_id: string }
  | { action: "category_created"; category_id: string }
  | { action: "category_updated"; category_id: string }
  | { action: "category_deleted"; category_id: string }
  | { action: "identity_created"; identity_id: string }
  | { action: "identity_read"; identity_id: string }
  | { action: "identity_list_read" }
  | { action: "identity_updated"; identity_id: string }
  | { action: "identity_deleted"; identity_id: string }
  | { action: "identity_erased"; identity_id: string }
  | { action: "identity_merged"; identity_id: string; source_identity_id: string }
  | { action: "identity_exported"; identity_id: string }
  | { action: "identity_delegate_granted"; identity_id: string; delegate_identity_id: string; role_grant_id: string }
  | { action: "identity_delegate_revoked"; identity_id: string; delegate_identity_id: string; role_grant_id: string }
  | { action: "identity_recovery_started"; identity_id: string; recovery_id: string }
  | { action: "identity_recovery_refused"; identity_id: string; recovery_id: string }
  | { action: "identity_recovery_completed"; identity_id: string; recovery_id: string }
  | { action: "identity_suspended"; identity_id: string; reason: string }
  | { action: "identity_unsuspended"; identity_id: string }
  | { action: "api_token_created"; identity_id: string; api_token_id: string }
  | { action: "api_token_revoked"; identity_id: string; api_token_id: string }
  | { action: "api_token_deleted"; identity_id: string; api_token_id: string }
  | { action: "cart_created"; cart_id: string }
  | { action: "cart_updated"; cart_id: string }
  | { action: "cart_converted"; cart_id: string }
  | { action: "cart_offer_sent"; cart_id: string }
  | {
      action: "cart_confirmed";
      cart_id: string;
      order_id: string;
      confirmation_id: string;
      mode: CheckoutMode;
      proofs: AuditConfirmationProof[];
    }
  | { action: "order_created"; order_id: string }
  | { action: "order_updated"; order_id: string }
  | { action: "order_confirmed"; order_id: string }
  | { action: "order_payment_received"; order_id: string }
  | { action: "refund_created"; order_id: string; payment_id: string; refund_id: string }
  | { action: "order_cancelled"; order_id: string }
  | { action: "order_receipt_resend_requested"; order_id: string }
  | { action: "order_product_line_item_updated"; order_id: string; order_product_line_item_id: string }
  | { action: "order_product_line_item_cancelled"; order_id: string; order_product_line_item_id: string }
  | { action: "order_booking_line_item_created"; order_id: string; order_booking_line_item_id: string }
  | { action: "order_booking_line_item_updated"; order_id: string; order_booking_line_item_id: string }
  | { action: "order_booking_line_item_upcoming"; order_id: string; order_booking_line_item_id: string }
  | { action: "order_booking_line_item_attended"; order_id: string; order_booking_line_item_id: string }
  | { action: "order_booking_line_item_waiting"; order_id: string; order_booking_line_item_id: string }
  | { action: "order_booking_line_item_in_progress"; order_id: string; order_booking_line_item_id: string }
  | { action: "order_booking_line_item_no_show"; order_id: string; order_booking_line_item_id: string }
  | { action: "order_booking_line_item_cancelled"; order_id: string; order_booking_line_item_id: string }
  | { action: "order_booking_line_item_reminder_requested"; order_id: string; order_booking_line_item_id: string; message_rule_id: string }
  | { action: "payment_created"; payment_id: string }
  | { action: "payment_updated"; payment_id: string }
  | { action: "payment_paid"; payment_id: string }
  | { action: "payment_failed"; payment_id: string }
  | { action: "payment_hold_resolved"; payment_id: string }
  | { action: "fulfillment_created"; fulfillment_id: string }
  | { action: "fulfillment_ready"; fulfillment_id: string }
  | { action: "fulfillment_dispatched"; fulfillment_id: string }
  | { action: "fulfillment_collected"; fulfillment_id: string }
  | { action: "fulfillment_delivered"; fulfillment_id: string }
  | { action: "fulfillment_tracking_updated"; fulfillment_id: string }
  | { action: "fulfillment_cancelled"; fulfillment_id: string }
  | { action: "return_requested"; return_id: string }
  | { action: "return_opened"; return_id: string }
  | { action: "return_approved"; return_id: string }
  | { action: "return_destination_decided"; return_id: string }
  | { action: "return_declined"; return_id: string }
  | { action: "return_cancelled"; return_id: string }
  | { action: "return_received"; return_id: string }
  | { action: "return_disposed"; return_id: string }
  | { action: "return_missing"; return_id: string }
  | { action: "return_tracking_updated"; return_id: string }
  | { action: "return_closed"; return_id: string }
  | { action: "rental_updated"; rental_id: string }
  | { action: "fulfillment_job_created"; fulfillment_job_id: string }
  | { action: "fulfillment_job_opened"; fulfillment_job_id: string }
  | { action: "fulfillment_job_held"; fulfillment_job_id: string }
  | { action: "fulfillment_job_released"; fulfillment_job_id: string }
  | { action: "fulfillment_job_assigned"; fulfillment_job_id: string }
  | { action: "fulfillment_job_moved"; fulfillment_job_id: string }
  | { action: "fulfillment_job_completed"; fulfillment_job_id: string }
  | { action: "fulfillment_job_cancelled"; fulfillment_job_id: string }
  | { action: "product_created"; product_id: string }
  | { action: "product_updated"; product_id: string }
  | { action: "product_deleted"; product_id: string }
  | { action: "booking_resource_created"; booking_resource_id: string }
  | { action: "booking_resource_updated"; booking_resource_id: string }
  | { action: "booking_resource_deleted"; booking_resource_id: string }
  | { action: "booking_service_created"; booking_service_id: string }
  | { action: "booking_service_updated"; booking_service_id: string }
  | { action: "booking_service_deleted"; booking_service_id: string }
  | { action: "media_created"; media_id: string }
  | { action: "media_updated"; media_id: string }
  | { action: "media_deleted"; media_id: string }
  | { action: "broadcast_created"; broadcast_id: string }
  | { action: "broadcast_updated"; broadcast_id: string }
  | { action: "broadcast_deleted"; broadcast_id: string }
  | { action: "payment_option_created"; payment_option_id: string }
  | { action: "payment_option_updated"; payment_option_id: string }
  | { action: "tenant_created" }
  | { action: "tenant_updated" }
  | { action: "tenant_deleted" }
  | { action: "tenant_wiped" }
  | { action: "tenant_location_created"; tenant_location_id: string }
  | { action: "tenant_location_updated"; tenant_location_id: string }
  | { action: "tenant_location_deleted"; tenant_location_id: string }
  | { action: "market_created"; market_id: string }
  | { action: "market_updated"; market_id: string }
  | { action: "market_deleted"; market_id: string }
  | { action: "tenant_provider_created"; provider_id: string }
  | { action: "tenant_provider_updated"; provider_id: string }
  | { action: "tenant_provider_deleted"; provider_id: string }
  | { action: "fiscal_device_created"; fiscal_device_id: string }
  | { action: "fiscal_device_updated"; fiscal_device_id: string }
  | { action: "fiscal_device_archived"; fiscal_device_id: string }
  | { action: "fiscal_device_token_created"; fiscal_device_id: string; fiscal_device_token_id: string }
  | { action: "fiscal_device_token_revoked"; fiscal_device_id: string; fiscal_device_token_id: string }
  | { action: "fiscal_receipt_copied"; fiscal_receipt_id: string }
  | { action: "fiscal_receipt_corrected"; fiscal_receipt_id: string }
  | { action: "fiscal_receipt_delivery_requested"; fiscal_receipt_id: string }
  | { action: "fiscal_receipt_settled"; fiscal_receipt_id: string }
  | { action: "fiscal_receipts_issued"; order_id: string }
  | { action: "message_rule_created"; message_rule_id: string }
  | { action: "message_rule_updated"; message_rule_id: string }
  | { action: "message_rule_deleted"; message_rule_id: string }
  | { action: "suppression_created"; suppression_id: string }
  | { action: "suppression_released"; suppression_id: string }
  | { action: "phone_number_created"; phone_number_id: string }
  | { action: "phone_number_updated"; phone_number_id: string }
  | { action: "phone_number_deleted"; phone_number_id: string }
  | { action: "email_address_created"; email_address_id: string }
  | { action: "email_address_deleted"; email_address_id: string }
  | { action: "email_layout_created"; email_layout_id: string }
  | { action: "email_layout_updated"; email_layout_id: string }
  | { action: "email_layout_deleted"; email_layout_id: string }
  | { action: "inbox_created"; inbox_id: string }
  | { action: "inbox_updated"; inbox_id: string }
  | { action: "inbox_deleted"; inbox_id: string }
  | { action: "agent_created"; agent_id: string }
  | { action: "agent_updated"; agent_id: string }
  | { action: "agent_deleted"; agent_id: string }
  | { action: "form_created"; form_id: string }
  | { action: "form_updated"; form_id: string }
  | { action: "form_deleted"; form_id: string }
  | { action: "form_audit_changed"; form_id: string; from: AuditFormAudit; to: AuditFormAudit }
  | { action: "sales_channel_created"; sales_channel_id: string }
  | { action: "sales_channel_updated"; sales_channel_id: string }
  | { action: "sales_channel_deleted"; sales_channel_id: string }
  | { action: "zone_created"; zone_id: string }
  | { action: "zone_updated"; zone_id: string }
  | { action: "zone_deleted"; zone_id: string }
  | { action: "tax_category_created"; tax_category_id: string }
  | { action: "tax_category_updated"; tax_category_id: string }
  | { action: "tax_category_deleted"; tax_category_id: string }
  | { action: "shipping_profile_created"; shipping_profile_id: string }
  | { action: "shipping_profile_updated"; shipping_profile_id: string }
  | { action: "shipping_profile_deleted"; shipping_profile_id: string }
  | { action: "shipping_method_created"; shipping_method_id: string }
  | { action: "shipping_method_updated"; shipping_method_id: string }
  | { action: "shipping_method_deleted"; shipping_method_id: string }
  | { action: "fulfillment_routing_updated" }
  | { action: "order_credit_created"; order_id: string; order_credit_id: string }
  | { action: "order_credit_voided"; order_id: string; order_credit_id: string; reason: string }
  | { action: "invoice_issued"; order_id: string }
  | { action: "invoice_reissued"; order_id: string; invoice_id: string; reversal_id: string; replacement_invoice_id: string }
  | { action: "outside_invoice_attached"; order_id: string }
  | { action: "outside_invoice_detached"; invoice_id: string }
  | { action: "outside_credit_note_attached"; invoice_id: string }
  | { action: "outside_credit_note_detached"; invoice_id: string }
  | { action: "tenant_seller_created" }
  | { action: "tenant_seller_updated" }
  | { action: "tenant_seller_deleted" }
  | { action: "invoice_numbers_confirmed"; count_id: string }
  | { action: "payment_method_created"; payment_method_id: string }
  | { action: "payment_method_updated"; payment_method_id: string }
  | { action: "payment_method_revoked"; payment_method_id: string }
  | { action: "experiment_created"; experiment_id: string }
  | { action: "experiment_updated"; experiment_id: string }
  | { action: "experiment_deleted"; experiment_id: string }
  | { action: "session_updated"; identity_id: string; session_id: string }
  | { action: "identity_channel_added"; identity_id: string }
  | { action: "identity_channel_removed"; identity_id: string }
  | { action: "provider_event_retried"; provider_event_id: string }
  | { action: "provider_event_ignored"; provider_event_id: string }
  | { action: "session_revoked"; identity_id: string; session_id: string }
  | { action: "layout_created"; layout_id: string }
  | { action: "layout_updated"; layout_id: string }
  | { action: "layout_deleted"; layout_id: string }
  | { action: "layout_element_created"; layout_element_id: string }
  | { action: "layout_element_updated"; layout_element_id: string }
  | { action: "layout_element_deleted"; layout_element_id: string };

export type AuditResult = "allowed" | "refused";

export interface AuditLog {
  id: string;
  tenant_id: string;
  actor: Actor;
  action: AuditAction;
  result: AuditResult;
  ip: string | null;
  at: EpochMilliseconds;
}

interface FindAuditLogsPage {
  tenant_id: string;
  limit?: number;
  cursor?: string | null;
}

export type FindAuditLogsParams =
  | (FindAuditLogsPage & { identity_id?: never; subject_type?: never; subject_id?: never })
  | (FindAuditLogsPage & { identity_id: string; subject_type?: never; subject_id?: never })
  | (FindAuditLogsPage & { subject_type: AuditSubjectType; subject_id: string; identity_id?: never });
