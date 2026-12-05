import type { createAdmin } from "arky-sdk/admin";
import type { createStorefront } from "arky-sdk/storefront";
import type {
  Cart,
  CartOffer,
  CartOfferStatus,
  CreateCartOfferParams,
  EmailContact,
  EmailDeliveryReport,
  EpochMilliseconds,
  OutgoingMessageStatus,
  OutgoingMessageType,
  OutgoingMessageTypeName,
  MessageRulePreview,
  FindOutgoingMessagesParams,
  FormSubmission,
  GetMinimumProgressParams,
  CalendarMonth,
  MinimumProgress,
  MinimumProgressMonth,
  MinimumProgressUnavailableReason,
  OutgoingMessage,
  OutgoingMessageSummary,
  PaginatedResponse,
  StorefrontGetMinimumProgressParams,
  CommerceParty,
  WebhookUnacknowledgedReason,
  SendCartOfferParams,
  StorefrontReorderParams,
  WithdrawCartOfferParams,
} from "arky-sdk";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type RequiredField<T, K extends keyof T> = {} extends Pick<T, K> ? false : true;
type Admin = ReturnType<typeof createAdmin>;
type Shop = ReturnType<typeof createStorefront>;

export type PartnerNotificationContracts = [
  Assert<Equal<Awaited<ReturnType<Admin["forms"]["changeSubmissionStage"]>>, FormSubmission>>,
  Assert<Missing<Admin["forms"], "processSubmission">>,
  Assert<Missing<Admin["notification"], "save" | "delivery" | "preview">>,
  Assert<Equal<Awaited<ReturnType<Admin["notification"]["messageRule"]["preview"]>>, MessageRulePreview>>,
  Assert<Equal<Awaited<ReturnType<Admin["notification"]["outgoingMessage"]["get"]>>, OutgoingMessage>>,
  Assert<Equal<Awaited<ReturnType<Admin["notification"]["outgoingMessage"]["find"]>>, PaginatedResponse<OutgoingMessageSummary>>>,
  Assert<Missing<Admin["notification"], "template" | "outgoingWebhook" | "incomingWebhook">>,
  Assert<Missing<Admin["notification"], "find" | "get" | "stop" | "cancel" | "outgoingEmail">>,
  Assert<Equal<keyof OutgoingMessage, "id" | "type" | "to" | "delivery_report" | "complained_at" | "preview" | "send_before" | "status" | "created_at" | "updated_at">>,
  Assert<Equal<keyof OutgoingMessageSummary, keyof OutgoingMessage>>,
  Assert<Equal<OutgoingMessageType["type"], OutgoingMessageTypeName>>,
  Assert<Equal<OutgoingMessageTypeName,
    | "user_sign_in_email" | "user_sign_in_phone" | "user_invite_email" | "user_invite_phone" | "user_pin_locked_phone"
    | "member_invite_email" | "event_email" | "event_phone"
    | "order_booking_item_reminder_email" | "order_booking_item_reminder_phone"
    | "order_booking_item_recall_email" | "order_booking_item_recall_phone"
    | "order_booking_item_after_visit_email" | "order_booking_item_after_visit_phone"
    | "order_created_resend_email" | "conversation_message_email" | "conversation_message_phone"
    | "broadcast_email" | "broadcast_phone" | "broadcast_test_email" | "message_rule_test_email" | "webhook"
    | "network_user_code_email" | "network_user_code_phone" | "network_user_invite_email" | "network_user_invite_phone"
    | "network_user_login_changed_email" | "network_user_login_changed_phone" | "network_user_pin_locked_phone"
    | "network_identity_delegate_invite_email" | "network_identity_delegate_invite_phone" | "network_identity_delegate_changed_email" | "network_identity_delegate_changed_phone">>,
  Assert<Equal<Extract<OutgoingMessageType, { type: "member_invite_email" }>["email_address_id"], string>>,
  Assert<Equal<Extract<OutgoingMessageType, { type: "conversation_message_email" }>["email_address_id"], string>>,
  Assert<Equal<Extract<OutgoingMessageType, { type: "broadcast_test_email" }>, { type: "broadcast_test_email"; broadcast_id: string; email_address_id: string }>>,
  Assert<Missing<Extract<OutgoingMessageType, { type: "order_created_resend_email" }>, "sender_id">>,
  Assert<Equal<NonNullable<FindOutgoingMessagesParams["type"]>, OutgoingMessageTypeName>>,
  Assert<Equal<OutgoingMessageStatus["type"], "waiting" | "sending" | "retrying" | "sent" | "not_sent" | "maybe_sent" | "phone_waiting" | "phone_sending" | "phone_accepted" | "phone_not_sent" | "phone_unknown" | "webhook_waiting" | "webhook_sending" | "webhook_retrying" | "webhook_acknowledged" | "webhook_unacknowledged">>,
  Assert<Equal<OutgoingMessage["delivery_report"], EmailDeliveryReport | null>>,
  Assert<Equal<OutgoingMessageSummary["delivery_report"], EmailDeliveryReport | null>>,
  Assert<Equal<EmailDeliveryReport["type"], "delivered" | "delayed" | "bounced" | "failed" | "suppressed">>,
  Assert<Equal<Extract<EmailDeliveryReport, { type: "suppressed" }>, { type: "suppressed"; reason: string; at: EpochMilliseconds }>>,
  Assert<Equal<Extract<OutgoingMessageStatus, { type: "webhook_unacknowledged" }>["reason"], WebhookUnacknowledgedReason>>,
  Assert<Equal<WebhookUnacknowledgedReason, { type: "webhook_unavailable" } | { type: "tenant_closing" } | { type: "tenant_unavailable" } | { type: "refused"; message: string } | { type: "no_acknowledgement"; last_reason: string }>>,
  Assert<Equal<Parameters<Admin["eshop"]["minimumProgress"]["get"]>[0], GetMinimumProgressParams>>,
  Assert<Equal<Awaited<ReturnType<Admin["eshop"]["minimumProgress"]["get"]>>, MinimumProgress>>,
  Assert<Equal<Parameters<Shop["eshop"]["minimumProgress"]["get"]>[0], StorefrontGetMinimumProgressParams>>,
  Assert<Equal<Awaited<ReturnType<Shop["eshop"]["minimumProgress"]["get"]>>, MinimumProgress>>,
  Assert<Equal<StorefrontGetMinimumProgressParams, { identity_id: string; company_id?: never; company_location_id?: never } | { identity_id?: never; company_id: string; company_location_id?: never } | { identity_id?: never; company_id?: never; company_location_id: string }>>,
  Assert<Equal<MinimumProgress["party"], CommerceParty>>,
  Assert<Equal<keyof MinimumProgressMonth, "month" | "timezone" | "starts_at" | "ends_at" | "package_member_id" | "progress">>,
  Assert<Equal<MinimumProgressMonth["month"], CalendarMonth>>,
  Assert<Equal<CalendarMonth, string>>,
  Assert<Equal<MinimumProgressUnavailableReason, "no_minimum" | "incomplete_source_evidence" | "incomplete_return_evidence" | "arithmetic_overflow" | "history_limit" | "per_location">>,
  Assert<Missing<Admin["companies"], "minimumProgress">>,
  Assert<Missing<Shop["companies"], "minimumProgress">>,
  Assert<Equal<Cart["offer"], CartOffer | null>>,
  Assert<Equal<CartOfferStatus["type"], "reviewed" | "sent">>,
  Assert<Equal<Awaited<ReturnType<Admin["eshop"]["cart"]["offer"]["create"]>>, Cart>>,
  Assert<Equal<Parameters<Admin["eshop"]["cart"]["offer"]["create"]>[0], CreateCartOfferParams>>,
  Assert<Equal<Parameters<Admin["eshop"]["cart"]["offer"]["send"]>[0], SendCartOfferParams>>,
  Assert<Equal<Parameters<Admin["eshop"]["cart"]["offer"]["withdraw"]>[0], WithdrawCartOfferParams>>,
  Assert<RequiredField<CreateCartOfferParams, "presentation_digest">>,
  Assert<RequiredField<CreateCartOfferParams, "language">>,
  Assert<Equal<CreateCartOfferParams["supersedes_cart_id"], string | null>>,
  Assert<Equal<CreateCartOfferParams["contact"], EmailContact>>,
  Assert<Missing<SendCartOfferParams, "email" | "language">>,
  Assert<Missing<Admin["eshop"]["cart"], "reviewFirstOrderTerms" | "sealFirstOrderTerms" | "withdrawFirstOrderTerms">>,
  Assert<Missing<Cart, "first_order_terms" | "repeat_order_source">>,
  Assert<Missing<Shop["eshop"]["cart"], "repeat">>,
  Assert<Equal<keyof StorefrontReorderParams, "id" | "order_id" | "buyer" | "package_id" | "place_of_sale">>,
];
