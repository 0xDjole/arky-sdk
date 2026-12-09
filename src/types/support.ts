import type { Days, Duration, EpochMilliseconds } from "./time";
import type { PermissionAction } from "./permission";
import type {
  Acting,
  Actor,
  ContactName,
  EmailContact,
  LocalizedText,
  PlaceOfSale,
  PostalAddress,
  ProviderEffectError,
  ProviderOperationClaim,
  SortDirection,
  TimeRange,
} from "./common";
import type { ReminderResult } from "./notification";
import type { BookingAnswer, BookingResponder } from "./order";
import type { BookingHours } from "./product";
import type { ProviderEventResolution, ProviderEventStatusName } from "./payment";

export type InboxRefusalCode =
  | "INBOX.KEY_TAKEN"
  | "INBOX.LIMIT"
  | "INBOX.FLOW_CYCLE"
  | "INBOX.ADDRESS_TAKEN"
  | "INBOX.PHONE_NUMBER_TAKEN"
  | "INBOX.RING_NUMBER_IS_LINE"
  | "INBOX.NOT_FOR_CHAT"
  | "INBOX.LANGUAGE_MISSING";

export type AgentRefusalCode =
  | "AGENT.KEY_TAKEN"
  | "AGENT.LIMIT"
  | "AGENT.VOICE_TOOL_UNSUPPORTED"
  | "AGENT.INVALID_WEB_MAX_USES"
  | "AGENT.INVALID_WEB_DOMAIN"
  | "AGENT.HAND_TO_SELF"
  | "AGENT.LOGIN_UNSUPPORTED"
  | "AGENT.NOT_READY"
  | "AGENT.TOOL_WITHOUT_FIND"
  | "ASSISTANT.LOGIN_REQUIRED";

export type ConversationRefusalCode =
  | "CONVERSATION.NO_EMAIL"
  | "CONVERSATION.NO_CHAT"
  | "CONVERSATION.NO_PHONE"
  | "CONVERSATION.SMS_NOT_SET_UP"
  | "CONVERSATION.FILES_CHAT_ONLY"
  | "CONVERSATION.ASSIGNEE_NO_ACCESS"
  | "CONVERSATION.LANGUAGE_NOT_SUPPORTED"
  | "CONVERSATION.NOT_AT_AGENT"
  | "CONVERSATION.PROPOSAL_NOT_OPEN"
  | "CONVERSATION.NO_RECORDING"
  | "CONVERSATION.PARTICIPANT_NOT_MEMBER"
  | "CONVERSATION.AGENT_NOT_ALLOWED"
  | "CONVERSATION.AGENT_NOT_LISTED"
  | "CONVERSATION.FLOW_RUNNING"
  | "CONVERSATION.USER_STAYS"
  | "CONVERSATION.ENDED"
  | "CONVERSATION.STALE_PROMPT"
  | "SUPPORT.REPLY_RULE_UNSUITABLE";

export type TenantTarget =
  | { type: "all" }
  | { type: "identities"; identity_ids: string[] };

export type InboxHandler =
  | { type: "tenant"; target: TenantTarget }
  | { type: "agent"; agent_id: string; fallback: TenantTarget };

export type ChatEmailReply =
  | { type: "none" }
  | { type: "upgrade_thread"; subject: LocalizedText; reply_message_rule_id: string };

export type ChatInputField =
  | { type: "text" }
  | { type: "phone" }
  | { type: "email"; reply: ChatEmailReply };

export interface ChatOption {
  label: LocalizedText;
  next_step_key: string;
}

export type ChatStep =
  | { type: "message"; text: LocalizedText; next_step_key: string }
  | { type: "choice"; text: LocalizedText; options: ChatOption[] }
  | { type: "input"; text: LocalizedText; field: ChatInputField; next_step_key: string }
  | { type: "send_email"; message_rule_id: string; next_step_key: string }
  | { type: "open_hours"; hours: BookingHours; open_step_key: string; closed_step_key: string }
  | { type: "agent"; agent_id: string; hand_over_step_key: string }
  | { type: "tenant"; target: TenantTarget }
  | { type: "resolve" };

export type ChatStepType = ChatStep["type"];

export type PhonePrompt = { type: "speak"; text: LocalizedText } | { type: "play"; media_id: string };

export interface PhoneMenuOption {
  digit: number;
  next_step_key: string;
}

export type CallRecordingSetting = { type: "off" } | { type: "keep"; period: Days };

export type CallVoice = { type: "eleven_labs"; voice_id: string };

export type PhoneStep =
  | { type: "say"; prompt: PhonePrompt; next_step_key: string }
  | { type: "menu"; prompt: PhonePrompt; options: PhoneMenuOption[]; no_answer_step_key: string }
  | { type: "open_hours"; hours: BookingHours; open_step_key: string; closed_step_key: string }
  | { type: "ring"; number: string; ring: Duration; unanswered_step_key: string }
  | {
      type: "agent";
      agent_id: string;
      greeting: LocalizedText;
      recording: CallRecordingSetting;
      transfer_step_key: string;
    }
  | { type: "callback"; target: TenantTarget }
  | { type: "hang_up" };

export type PhoneStepType = PhoneStep["type"];

export type PhoneCalls =
  | { type: "off" }
  | {
      type: "line";
      phone_number_id: string;
      language: string;
      start_step_key: string;
      steps: Record<string, PhoneStep>;
    };

export type InboxType =
  | { type: "chat"; start_step_key: string; steps: Record<string, ChatStep> }
  | {
      type: "email";
      email_address_id: string;
      reply_language: string;
      reply_message_rule_id: string;
      auto_reply_message_rule_id: string | null;
      handler: InboxHandler;
    }
  | { type: "phone"; messages: InboxHandler; calls: PhoneCalls };

export type InboxTypeName = InboxType["type"];

export interface Inbox {
  id: string;
  tenant_id: string;
  key: string;
  type: InboxType;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type AgentStatus = "active" | "paused";

export type AgentEffort = "standard" | "deep";

export type AgentGrounding =
  | { type: "off" }
  | { type: "strict"; instructions: string };

export type AgentVerification =
  | { type: "none" }
  | { type: "category_field"; category_id: string; field_id: string };

export type AgentType =
  | {
      type: "chat";
      provider_id: string;
      effort: AgentEffort;
      grounding: AgentGrounding;
      gap_collection_id: string | null;
    }
  | { type: "voice"; provider_id: string; voice: CallVoice };

export type AgentTypeName = AgentType["type"];

export type WebDomainFilter =
  | { type: "all" }
  | { type: "allow"; domains: string[] }
  | { type: "block"; domains: string[] };

export type AgentTool =
  | { type: "find_entries"; collection_ids: string[] }
  | { type: "get_entry"; collection_ids: string[] }
  | { type: "save_entry"; collection_id: string }
  | { type: "read_notes" }
  | { type: "save_note" }
  | { type: "fill_form"; form_id: string }
  | { type: "find_form_submissions"; form_ids: string[] }
  | { type: "read_identity" }
  | { type: "save_identity" }
  | { type: "read_company" }
  | { type: "find_items"; sales_channel_id: string; market_id: string; package_id: string }
  | { type: "check_stock"; tenant_location_ids: string[] }
  | { type: "find_locations" }
  | { type: "find_memberships" }
  | { type: "cancel_membership" }
  | { type: "find_slots"; sales_channel_id: string; market_id: string; package_id: string }
  | { type: "book"; sales_channel_id: string; market_id: string; package_id: string }
  | { type: "move" }
  | { type: "cancel" }
  | { type: "confirm_attendance" }
  | {
      type: "order";
      sales_channel_id: string;
      market_id: string;
      package_id: string;
      place_of_sale: PlaceOfSale;
    }
  | { type: "find_orders" }
  | { type: "track_fulfillment" }
  | { type: "get_invoices" }
  | { type: "request_return" }
  | { type: "send_payment_link"; sales_channel_id: string; market_id: string; package_id: string }
  | { type: "calculate" }
  | { type: "hand_to_agent"; agent_id: string }
  | { type: "web_search"; max_uses: number; domains: WebDomainFilter }
  | { type: "web_fetch"; max_uses: number; domains: WebDomainFilter };

export type AgentToolType = AgentTool["type"];

export interface Agent {
  id: string;
  tenant_id: string;
  key: string;
  status: AgentStatus;
  type: AgentType;
  languages: string[];
  instructions: string;
  verification: AgentVerification;
  tools: Record<string, AgentTool>;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type AgentHandOver =
  | { type: "step"; step_key: string }
  | { type: "tenant"; target: TenantTarget };

export type WaitingReason = "message" | "booking_change_requested" | "callback_requested" | "reopened";

export type ConversationState =
  | { type: "flow"; step_key: string }
  | { type: "agent"; agent_id: string; hand_over: AgentHandOver }
  | { type: "waiting_for_tenant"; reason: WaitingReason }
  | { type: "resolved" };

export type ConversationStateName = ConversationState["type"];

export type ConversationContactName = "chat" | "email" | "phone";

export interface ConversationEmail {
  contact: EmailContact;
  message_rule_id: string;
}

export type ConversationType =
  | { type: "chat"; language: string; subject: string }
  | { type: "chat_and_email"; chat_language: string; email: ConversationEmail; subject: string }
  | { type: "email"; email: ConversationEmail; subject: string }
  | { type: "phone" };

export type ReadPosition = { type: "unread" } | { type: "through"; sequence: number };

export type ConversationParticipant =
  | { type: "identity"; read: ReadPosition }
  | { type: "tenant"; read: ReadPosition }
  | { type: "agent" };

export type ConversationNewestPosition = { type: "none" } | { type: "at"; sequence: number };

export interface Conversation {
  id: string;
  tenant_id: string;
  inbox_id: string;
  participants: Record<string, ConversationParticipant>;
  assigned_identity_id: string | null;
  type: ConversationType;
  state: ConversationState;
  answers: Record<string, string>;
  next_message_sequence: number;
  tenant_read: ReadPosition;
  newest_message_at: EpochMilliseconds;
  newest_identity_side: ConversationNewestPosition;
  newest_tenant_side: ConversationNewestPosition;
  unread: boolean;
  access: PermissionAction;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface EmailMailbox {
  email: string;
  name: string | null;
}

export interface EmailHeaders {
  message_id: string | null;
  in_reply_to: string[];
  references: string[];
  from: EmailMailbox;
  reply_to: EmailMailbox[];
  to: EmailMailbox[];
  cc: EmailMailbox[];
  subject: string;
  auto_submitted: string | null;
  precedence: string | null;
}

export interface EmailAttachment {
  file_name: string;
  mime_type: string;
  size_bytes: number;
  sha256: string;
}

export interface ReceivedEmail {
  receiving_address_id: string;
  provider_email_id: string;
  received_at: EpochMilliseconds;
  headers: EmailHeaders;
}

export type ReplyEmailFailureType = "hard_bounce" | "soft_bounce" | "rejected" | "other";

export interface ReplyEmailFailure {
  type: ReplyEmailFailureType;
  reason: string;
}

export type ReplyEmailDelivery =
  | { type: "pending" }
  | { type: "delivered"; at: EpochMilliseconds }
  | { type: "delayed"; reason: string | null; at: EpochMilliseconds }
  | { type: "bounced"; failure: ReplyEmailFailure; at: EpochMilliseconds }
  | { type: "failed"; reason: string; at: EpochMilliseconds }
  | { type: "suppressed"; reason: string; at: EpochMilliseconds };

export type ReplyEmailComplaint = { type: "none" } | { type: "complained"; at: EpochMilliseconds };

export type ConversationEmailSendStatus =
  | { type: "waiting" }
  | {
      type: "sent";
      at: EpochMilliseconds;
      provider_email_id: string;
      delivery: ReplyEmailDelivery;
      complaint: ReplyEmailComplaint;
    }
  | { type: "not_sent"; reason: string; at: EpochMilliseconds }
  | { type: "maybe_sent"; at: EpochMilliseconds };

export interface ReplyEmail {
  email_address_id: string;
  outgoing_message_id: string;
  headers: EmailHeaders;
  send_status: ConversationEmailSendStatus;
}

export type ConversationReplySender =
  | { type: "tenant"; actor: Actor }
  | { type: "auto_email"; message_rule_id: string };

export type ConversationReplyDelivery =
  | { type: "chat"; attachments: EmailAttachment[] }
  | { type: "email"; email: ReplyEmail }
  | { type: "chat_and_email"; email: ReplyEmail };

export type ReplyDeliveryName = ConversationReplyDelivery["type"];

export type FlowInputField = "text" | "phone" | "email";

export type FlowPromptContent =
  | { type: "message"; text: string }
  | { type: "choice"; text: string; options: string[] }
  | { type: "input"; text: string; field: FlowInputField };

export type PhoneMessageChannel = "sms" | "whats_app";

export type BookingNoticeEvent =
  | { type: "confirmed"; starts_at: EpochMilliseconds }
  | { type: "moved"; previous_starts_at: EpochMilliseconds; starts_at: EpochMilliseconds }
  | { type: "cancelled"; starts_at: EpochMilliseconds }
  | { type: "reminder"; starts_at: EpochMilliseconds; message_rule_id: string; result: ReminderResult }
  | { type: "response"; starts_at: EpochMilliseconds; answer: BookingAnswer; responder: BookingResponder };

export type AgentCitation =
  | { type: "entry"; collection_id: string; entry_id: string; quote: string | null }
  | { type: "web"; url: string; title: string | null; quote: string | null };

export interface AgentCalculation {
  label: string;
  expression: string;
  result: string;
}

export type AgentFeedback =
  | { type: "none" }
  | { type: "helpful"; at: EpochMilliseconds }
  | { type: "not_helpful"; comment: string | null; at: EpochMilliseconds };

export interface AgentOrderLine {
  package_item_id: string;
  price_id: string;
  quantity: number;
}

export type AgentOrderDestination =
  | { type: "delivery"; address: PostalAddress; shipping_method_id: string }
  | { type: "pickup"; shipping_method_id: string };

export interface AgentReturnLine {
  order_product_line_item_id: string;
  quantity: number;
}

export type AgentTarget = { type: "caller" } | { type: "delegate_for"; identity_id: string };

export type AgentCommand =
  | {
      type: "book";
      booking_offering_id: string;
      tenant_location_id: string;
      interval: TimeRange;
      contact_name: ContactName | null;
      form_submission_id: string | null;
      target: AgentTarget;
    }
  | {
      type: "book_by_phone_link";
      booking_offering_id: string;
      tenant_location_id: string;
      interval: TimeRange;
      contact_name: ContactName | null;
      number: string;
      form_submission_id: string | null;
      target: AgentTarget;
    }
  | {
      type: "move";
      order_id: string;
      order_booking_line_item_id: string;
      interval: TimeRange;
      target: AgentTarget;
    }
  | { type: "cancel"; order_id: string; order_booking_line_item_id: string; target: AgentTarget }
  | { type: "confirm_attendance"; order_id: string; order_booking_line_item_id: string; target: AgentTarget }
  | {
      type: "order";
      line_items: AgentOrderLine[];
      destination: AgentOrderDestination;
      presentation_digest: string;
      target: AgentTarget;
    }
  | {
      type: "request_return";
      order_id: string;
      items: AgentReturnLine[];
      reason: string | null;
      target: AgentTarget;
    }
  | {
      type: "cancel_membership";
      package_member_id: string;
      target: AgentTarget;
    };

export type AgentConfirmation =
  | { type: "tapped"; session_id: string; acting: Acting }
  | { type: "spoken"; caller_text: string };

export type AgentRefusal =
  | "slot_taken"
  | "booking_changed"
  | "too_late"
  | "changes_disabled"
  | "payment_required"
  | "no_caller_reply"
  | "not_sold"
  | "login_required"
  | "booking_overlap"
  | "order_changed"
  | "contact_proof_required"
  | "link_unavailable"
  | "too_many_links";

export type AgentProposalClosure = "declined" | "expired" | "replaced" | "tenant_took_over" | "call_ended";

export type AgentProposalState =
  | { type: "open"; expires_at: EpochMilliseconds }
  | {
      type: "booked";
      confirmation: AgentConfirmation;
      order_id: string;
      order_booking_line_item_id: string;
      at: EpochMilliseconds;
    }
  | { type: "link_sent"; confirmation: AgentConfirmation; at: EpochMilliseconds }
  | { type: "ordered"; confirmation: AgentConfirmation; order_id: string; at: EpochMilliseconds }
  | { type: "applied"; confirmation: AgentConfirmation; at: EpochMilliseconds }
  | { type: "refused"; confirmation: AgentConfirmation; reason: AgentRefusal; at: EpochMilliseconds }
  | { type: "closed"; reason: AgentProposalClosure; at: EpochMilliseconds };

export interface AgentProposal {
  id: string;
  tool_key: string;
  command: AgentCommand;
  state: AgentProposalState;
}

export type ElevenLabsConversation =
  | { type: "none" }
  | { type: "kept"; provider_id: string; conversation_id: string }
  | { type: "deleted"; at: EpochMilliseconds };

export type CallFailureReason =
  | "agent_not_ready"
  | "agent_limit_reached"
  | "agent_no_answer"
  | "agent_refused"
  | "prompt_media_missing"
  | "step_missing";

export type CallFailure =
  | { type: "none" }
  | { type: "failed"; step_key: string; reason: CallFailureReason; at: EpochMilliseconds };

export type Caller =
  | { type: "known"; identity_id: string; number: string }
  | { type: "unknown"; identity_id: string; number: string }
  | { type: "withheld"; identity_id: string };

export type CallHandler = "tenant" | "agent";

export type CallOutcome =
  | "booked"
  | "ordered"
  | "moved"
  | "cancelled"
  | "transferred"
  | "callback"
  | "info"
  | "hung_up"
  | "answered";

export type CallState =
  | { type: "ringing" }
  | { type: "connected"; handler: CallHandler; at: EpochMilliseconds }
  | { type: "ended"; handler: CallHandler; connected_at: EpochMilliseconds; outcome: CallOutcome; at: EpochMilliseconds }
  | { type: "missed"; at: EpochMilliseconds };

export type CallSpeaker = "caller" | "agent";

export interface CallLine {
  who: CallSpeaker;
  text: string;
  at: Duration;
}

export type CallTransfer =
  | { type: "none" }
  | { type: "waiting"; to: string }
  | { type: "transferring"; to: string; claim: ProviderOperationClaim }
  | { type: "transferred"; to: string; at: EpochMilliseconds }
  | { type: "failed"; to: string; error: ProviderEffectError }
  | { type: "unknown"; to: string; error: ProviderEffectError };

export type CallRecording =
  | { type: "none" }
  | { type: "starting"; claim: ProviderOperationClaim }
  | { type: "waiting"; recording_sid: string; delete_at: EpochMilliseconds }
  | { type: "stored"; mime_type: string; size_bytes: number; sha256: string; delete_at: EpochMilliseconds }
  | { type: "deleted"; at: EpochMilliseconds }
  | { type: "not_received"; at: EpochMilliseconds }
  | { type: "delete_failed"; recording_sid: string; error: ProviderEffectError }
  | { type: "failed"; error: ProviderEffectError };

export interface Call {
  phone_number_id: string;
  caller: Caller;
  verification_failures: number;
  verified_identity_ids: string[];
  call_sid: string;
  step_key: string | null;
  answers: Record<string, string>;
  failure: CallFailure;
  agent_id: string | null;
  state: CallState;
  transcript: CallLine[];
  proposals: AgentProposal[];
  topic: string | null;
  transfer: CallTransfer;
  recording: CallRecording;
  elevenlabs_conversation: ElevenLabsConversation;
}

export type ConversationMessageType =
  | { type: "chat"; identity_id: string; acting: Acting; session_id: string; text: string }
  | { type: "flow_prompt"; step_key: string; prompt: FlowPromptContent }
  | { type: "reply"; sender: ConversationReplySender; text: string; delivery: ConversationReplyDelivery }
  | {
      type: "agent_reply";
      agent_id: string;
      request_message_id: string;
      text: string;
      citations: AgentCitation[];
      calculations: AgentCalculation[];
      proposals: AgentProposal[];
      feedback: AgentFeedback;
    }
  | {
      type: "received_email";
      text: string;
      email: ReceivedEmail;
      attachments: EmailAttachment[];
      left_out_attachments: { file_name: string; reason: "over_limit" | "unavailable" }[];
      visible_in_chat: boolean;
    }
  | { type: "phone_message"; actor: Actor; text: string; outgoing_message_ids: string[] }
  | {
      type: "received_phone_message";
      channel: PhoneMessageChannel;
      text: string;
      from: string;
      provider_id: string;
      provider_message_id: string;
      received_at: EpochMilliseconds;
    }
  | { type: "call"; call: Call }
  | {
      type: "wiped_call";
      call_sid: string;
      phone_number_id: string;
      elevenlabs_provider_id: string;
      delete_at: EpochMilliseconds;
    }
  | { type: "booking_notice"; order_id: string; order_booking_line_item_id: string; event: BookingNoticeEvent };

export type CallTranscriptState =
  | { type: "not_expected" }
  | { type: "waiting"; until: EpochMilliseconds }
  | { type: "received" }
  | { type: "not_received"; at: EpochMilliseconds };

export interface ConversationMessage {
  id: string;
  tenant_id: string;
  conversation_id: string;
  sequence: number;
  type: ConversationMessageType;
  transcript_state?: CallTranscriptState;
  access?: "read" | null;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface ConversationReply {
  conversation: Conversation;
  message: ConversationMessage;
}

export interface ConversationAttachmentLink {
  url: string;
  expires_at: EpochMilliseconds;
}

export interface CallRecordingLink {
  url: string;
  expires_at: EpochMilliseconds;
}

export type CallListOutcome = CallOutcome | "missed";

export interface CallListItem {
  call: ConversationMessage;
  identity_id: string;
  waiting_callback: boolean;
  access: PermissionAction | null;
}

export type ClientConversationType =
  | { type: "chat"; language: string; subject: string }
  | { type: "chat_and_email"; chat_language: string; subject: string }
  | { type: "phone" };

export interface ClientConversation {
  id: string;
  inbox_id: string;
  type: ClientConversationType;
  state: ConversationStateName;
  next_message_sequence: number;
  user_read: ReadPosition;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface ClientConversationListItem {
  id: string;
  inbox_id: string;
  type: ClientConversationType;
  state: ConversationStateName;
  user_read: ReadPosition;
  newest_message_at: EpochMilliseconds;
  unread: boolean;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type ClientCallDirection = "incoming";

export type ClientCallOutcome =
  | "ongoing"
  | "missed"
  | "booked"
  | "ordered"
  | "moved"
  | "cancelled"
  | "transferred"
  | "callback"
  | "info"
  | "hung_up"
  | "answered";

export type ClientConversationMessageType =
  | { type: "chat"; text: string; identity_id: string; acting: Acting; session_id: string }
  | { type: "flow_prompt"; step_key: string; prompt: FlowPromptContent }
  | { type: "received_email"; text: string }
  | { type: "reply"; text: string; attachments: EmailAttachment[]; booking_resource_id: string | null }
  | {
      type: "agent_reply";
      agent_id: string;
      request_message_id: string;
      text: string;
      citations: AgentCitation[];
      calculations: AgentCalculation[];
      proposals: AgentProposal[];
      feedback: AgentFeedback;
    }
  | { type: "phone_message"; text: string }
  | { type: "received_phone_message"; channel: PhoneMessageChannel; text: string }
  | { type: "booking_notice"; order_id: string; order_booking_line_item_id: string; event: BookingNoticeEvent }
  | { type: "call"; direction: ClientCallDirection; outcome: ClientCallOutcome };

export interface ClientConversationMessage {
  id: string;
  conversation_id: string;
  sequence: number;
  type: ClientConversationMessageType;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface ClientConversationReply {
  conversation: ClientConversation;
  messages: ClientConversationMessage[];
}

export type AgentStreamEvent =
  | { event: "tool"; tool_key: string; tool: AgentToolType; status?: string }
  | { event: "delta"; text: string }
  | { event: "done"; reply: ClientConversationReply }
  | { event: "error"; code: string; message: string };

export type ChatInput =
  | { type: "option"; index: number }
  | { type: "text"; text: string }
  | { type: "email_contact"; contact: EmailContact };

export interface StartConversationParams {
  tenant_id: string;
  id?: string;
  language: string;
  inbox_key: string;
  subject?: string;
}

export interface ClientGetConversationParams {
  tenant_id: string;
  id: string;
}

export interface ClientFindConversationsParams {
  tenant_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface ClientFindConversationMessagesParams {
  tenant_id: string;
  conversation_id: string;
  after_sequence?: number;
  limit?: number;
  cursor?: string | null;
}

export interface ClientGetConversationMessageParams {
  tenant_id: string;
  conversation_id: string;
  message_id: string;
}

export interface ClientGetConversationAttachmentLinkParams {
  tenant_id: string;
  conversation_id: string;
  message_id: string;
  sha256: string;
}

export interface MarkClientConversationReadParams {
  tenant_id: string;
  conversation_id: string;
  sequence: number;
}

export interface ClientAgentProposalParams {
  tenant_id: string;
  conversation_id: string;
  message_id: string;
  proposal_id: string;
}

export interface SendConversationMessageParams {
  tenant_id: string;
  conversation_id: string;
  id?: string;
  input: ChatInput;
  prompt_message_id?: string;
}

export interface StreamConversationMessageParams extends SendConversationMessageParams {
  onEvent?: (event: AgentStreamEvent) => void;
}

export interface SubmitAgentFeedbackParams {
  tenant_id: string;
  conversation_id: string;
  message_id: string;
  rating: "helpful" | "not_helpful";
  comment?: string;
}

export interface FindInboxesParams {
  tenant_id: string;
  key?: string;
  type?: InboxTypeName;
  query?: string;
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface GetInboxParams {
  tenant_id: string;
  id: string;
}

export interface CreateInboxParams {
  tenant_id: string;
  id: string;
  key: string;
  type: InboxType;
}

export interface UpdateInboxParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key?: string;
  type: InboxType;
}

export interface DeleteInboxParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface FindAgentsParams {
  tenant_id: string;
  key?: string;
  type?: AgentTypeName;
  status?: AgentStatus;
  query?: string;
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface GetAgentParams {
  tenant_id: string;
  id: string;
}

export interface CreateAgentParams {
  tenant_id: string;
  id: string;
  key: string;
  type: AgentType;
  languages: string[];
  instructions: string;
  verification: AgentVerification;
  tools: Record<string, AgentTool>;
}

export interface UpdateAgentParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key?: string;
  type: AgentType;
  languages: string[];
  instructions: string;
  verification: AgentVerification;
  tools: Record<string, AgentTool>;
}

export interface SetAgentStatusParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  status: AgentStatus;
}

export interface DeleteAgentParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface ElevenLabsVoice {
  voice_id: string;
  name: string;
  preview_url: string | null;
  languages: string[];
}

export interface FindVoicesParams {
  tenant_id: string;
  provider_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface SpeakMediaParams {
  tenant_id: string;
  media_id: string;
  text: string;
  language: string;
  provider_id: string;
  voice: CallVoice;
}

export interface FindCallPostsParams {
  tenant_id: string;
  provider_id: string;
  status: ProviderEventStatusName;
  limit?: number;
  cursor?: string | null;
}

export interface FindPhonePostsParams {
  tenant_id: string;
  provider_id: string;
  status: ProviderEventStatusName;
  limit?: number;
  cursor?: string | null;
}

export interface ResolveCallPostParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  resolution: ProviderEventResolution;
  reason?: string | null;
}

export interface StartEmailConversationParams {
  tenant_id: string;
  id: string;
  message_id: string;
  inbox_id: string;
  identity_id: string;
  contact: EmailContact;
  subject: string;
  message_rule_id: string;
  text: string;
}

export interface StartChatConversationParams {
  tenant_id: string;
  id: string;
  message_id: string;
  inbox_id: string;
  identity_id: string;
  language: string;
  subject: string;
  text: string;
  files?: File[];
}

export interface FindConversationsParams {
  tenant_id: string;
  statuses?: ConversationStateName[];
  contact?: ConversationContactName;
  inbox_id?: string;
  identity_id?: string;
  assigned_identity_id?: string;
  participant_identity_id?: string;
  unassigned?: boolean;
  unread?: boolean;
  query?: string;
  sort_field?: "newest_message_at" | "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface GetConversationParams {
  tenant_id: string;
  conversation_id: string;
}

export interface FindConversationMessagesParams {
  tenant_id: string;
  conversation_id: string;
  after_sequence?: number;
  limit?: number;
  cursor?: string | null;
}

export interface GetConversationMessageParams {
  tenant_id: string;
  conversation_id: string;
  message_id: string;
}

export interface GetConversationAttachmentLinkParams {
  tenant_id: string;
  conversation_id: string;
  message_id: string;
  sha256: string;
}

export interface ReplyConversationParams {
  tenant_id: string;
  conversation_id: string;
  id: string;
  newest_message_sequence: number | null;
  text: string;
  delivery: ReplyDeliveryName;
  resolve?: boolean;
  files?: File[];
}

export interface SendConversationPhoneMessageParams {
  tenant_id: string;
  conversation_id: string;
  id: string;
  newest_message_sequence: number | null;
  text: string;
  resolve?: boolean;
}

export interface SendIdentityPhoneMessageParams {
  tenant_id: string;
  identity_id: string;
  inbox_id: string;
  id: string;
  text: string;
  resolve?: boolean;
}

export interface MarkConversationReadParams {
  tenant_id: string;
  conversation_id: string;
  sequence: number;
}

export interface ChangeConversationChatVisibilityParams {
  tenant_id: string;
  conversation_id: string;
  message_id: string;
  expected_updated_at: EpochMilliseconds;
  visible_in_chat: boolean;
}

export interface SelectConversationReplyEmailParams {
  tenant_id: string;
  conversation_id: string;
  expected_message_rule_id: string;
  message_rule_id: string;
}

export interface ResolveConversationParams {
  tenant_id: string;
  conversation_id: string;
  newest_message_sequence: number | null;
}

export interface ReopenConversationParams {
  tenant_id: string;
  conversation_id: string;
  newest_message_sequence: number | null;
}

export type ConversationParticipantInput =
  | { type: "tenant"; identity_id: string }
  | { type: "agent"; agent_id: string };

export interface AddConversationParticipantParams {
  tenant_id: string;
  conversation_id: string;
  participant: ConversationParticipantInput;
}

export interface RemoveConversationParticipantParams {
  tenant_id: string;
  conversation_id: string;
  participant_id: string;
}

export interface HandBackToAgentParams {
  tenant_id: string;
  conversation_id: string;
  agent_id: string;
}

export interface AssignConversationParams {
  tenant_id: string;
  conversation_id: string;
  expected_assigned_identity_id: string | null;
  assigned_identity_id: string | null;
}

export interface FindCallsParams {
  tenant_id: string;
  outcomes?: CallListOutcome[];
  waiting_callback?: boolean;
  phone_number_id?: string;
  query?: string;
  limit?: number;
  cursor?: string | null;
}

export interface GetCallParams {
  tenant_id: string;
  conversation_id: string;
  message_id: string;
}
