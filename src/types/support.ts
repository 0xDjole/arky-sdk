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

export type ChatInputType = "text" | "email" | "phone";

export interface SupportButton {
  label: LocalizedText;
  next_step_key: string;
}

export type AssistantTool =
  | { type: "find_items"; sales_channel_id: string; market_id: string; package_id: string }
  | { type: "find_slots"; sales_channel_id: string; market_id: string; package_id: string }
  | { type: "find_locations" }
  | { type: "find_entries" }
  | { type: "find_orders" }
  | { type: "read_identity" }
  | { type: "save_identity" }
  | { type: "save_entry" }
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
    };

export type AssistantToolType = AssistantTool["type"];

export type AssistantStatus = { type: "active" } | { type: "paused" };

export interface AssistantSettings {
  status: AssistantStatus;
  provider_id: string;
  languages: string[];
  instructions: string;
  tools: Record<string, AssistantTool>;
}

export interface DeskAssistant {
  key: string;
  status: AssistantStatus;
  provider_id: string;
  languages: string[];
  instructions: string;
  tools: Record<string, AssistantTool>;
}

export interface AssistantOperation {
  assistant_id: string;
  settings: AssistantSettings;
}

export type ChatAssistantRequest = { type: "none" } | { type: "reply"; operation: AssistantOperation };
export type CallAssistantSession = { type: "none" } | { type: "session"; step_key: string; operation: AssistantOperation };

export type DeskRefusalCode =
  | "DESK.KEY_TAKEN"
  | "DESK.LIMIT"
  | "DESK.ADDRESS_TAKEN"
  | "DESK.PHONE_NUMBER_TAKEN"
  | "DESK.RING_NUMBER_IS_LINE"
  | "DESK.NO_TWILIO_VOICE"
  | "DESK.PROMPT_NOT_AUDIO"
  | "DESK.NOT_FOR_CHAT"
  | "DESK.LANGUAGE_MISSING"
  | "DESK.EMAIL_RULE_UNSUITABLE"
  | "DESK.NOT_A_MEMBER";

export type DeskAssistantRefusalCode =
  | "DESK_ASSISTANT.KEY_TAKEN"
  | "DESK_ASSISTANT.ID_TAKEN"
  | "DESK_ASSISTANT.LOGIN_UNSUPPORTED"
  | "DESK_ASSISTANT.NOT_READY"
  | "DESK_ASSISTANT.CHANNEL_NOT_ACTIVE"
  | "DESK_ASSISTANT.MARKET_NOT_LISTED"
  | "DESK_ASSISTANT.ELEVENLABS_FAILED"
  | "DESK_ASSISTANT.TOOL_KEY_INVALID"
  | "DESK_ASSISTANT.TOOL_KEY_RESERVED"
  | "DESK_ASSISTANT.TOOL_TYPE_REPEATED"
  | "DESK_ASSISTANT.TOOL_WITHOUT_FIND"
  | "DESK_ASSISTANT.PHONE_NEEDS_ELEVENLABS";

export type ConversationRefusalCode =
  | "CONVERSATION.NO_EMAIL"
  | "CONVERSATION.NO_CHAT"
  | "CONVERSATION.NO_PHONE"
  | "CONVERSATION.SMS_NOT_SET_UP"
  | "CONVERSATION.FILES_CHAT_ONLY"
  | "CONVERSATION.ASSIGNEE_NO_ACCESS"
  | "CONVERSATION.LANGUAGE_NOT_SUPPORTED"
  | "CONVERSATION.NOT_AT_ASSISTANT"
  | "CONVERSATION.PROPOSAL_NOT_OPEN"
  | "CONVERSATION.NO_RECORDING"
  | "CONVERSATION.PARTICIPANT_NOT_MEMBER"
  | "CONVERSATION.ASSISTANT_NOT_ALLOWED"
  | "CONVERSATION.ASSISTANT_NOT_LISTED"
  | "CONVERSATION.FLOW_RUNNING"
  | "CONVERSATION.USER_STAYS"
  | "CONVERSATION.ENDED"
  | "CONVERSATION.STALE_PROMPT";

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

export type PhonePrompt = { type: "speak"; text: LocalizedText } | { type: "play"; media_id: string };

export interface PhoneMenuOption {
  digit: number;
  next_step_key: string;
}

export type CallRecordingSetting = { type: "off" } | { type: "keep"; period: Days };

export type CallVoice = { type: "eleven_labs"; voice_id: string };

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

export type DeskStep =
  | { type: "chat_message"; text: LocalizedText; next_step_key: string }
  | { type: "chat_choice"; text: LocalizedText; buttons: SupportButton[] }
  | { type: "chat_question"; text: LocalizedText; input_type: ChatInputType; next_step_key: string }
  | {
      type: "collect_email_contact";
      text: LocalizedText;
      subject: LocalizedText;
      message_rule_id: string;
      next_step_key: string;
    }
  | { type: "send_email"; message_rule_id: string; next_step_key: string }
  | { type: "chat_assistant"; assistant_id: string; hand_over_step_key: string }
  | { type: "phone_say"; prompt: PhonePrompt; next_step_key: string }
  | { type: "phone_menu"; prompt: PhonePrompt; options: PhoneMenuOption[]; no_answer_step_key: string }
  | { type: "phone_ring"; number: string; ring: Duration; next_step_key: string }
  | {
      type: "phone_assistant";
      assistant_id: string;
      greeting: LocalizedText;
      voice: CallVoice;
      recording: CallRecordingSetting;
      transfer_step_key: string;
    }
  | { type: "open_hours"; hours: BookingHours; open_step_key: string; closed_step_key: string }
  | { type: "hand_to_tenant" }
  | { type: "hand_to_operators"; identity_ids: string[] }
  | { type: "resolve" };

export type DeskStepType = DeskStep["type"];

export type DeskStart =
  | { type: "chat"; start_step_key: string }
  | {
      type: "incoming_email";
      email_address_id: string;
      reply_language: string;
      message_rule_id: string;
      start_step_key: string;
    }
  | { type: "phone"; phone_number_id: string; language: string; start_step_key: string };

export interface Desk {
  id: string;
  tenant_id: string;
  key: string;
  assistants: Record<string, DeskAssistant>;
  starts: DeskStart[];
  steps: Record<string, DeskStep>;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type ConversationFlowFailureReason =
  | "step_missing"
  | "chat_step_in_email"
  | "loops_without_waiting"
  | "text_language_missing"
  | "no_email_contact"
  | "email_rule_gone"
  | "email_rule_unusable"
  | "email_rule_unsuitable"
  | "email_render_failed"
  | "email_language_missing"
  | "phone_step_outside_call"
  | "chat_step_in_call"
  | "start_gone"
  | "assistant_not_ready"
  | "assistant_refused"
  | "assistant_no_answer"
  | "assistant_limit_reached"
  | "prompt_recording_missing";

export type ConversationFlowFailure =
  | { type: "none" }
  | { type: "failed"; step_key: string; reason: ConversationFlowFailureReason; at: EpochMilliseconds };

export interface ConversationFlow {
  steps: Record<string, DeskStep>;
  answers: Record<string, string>;
  failure: ConversationFlowFailure;
}

export type ConversationPastFlow = { type: "none" } | { type: "ran"; flow: ConversationFlow };

export type WaitingReason = "message" | "booking_change_requested" | "callback_requested" | "reopened";

export type ConversationState =
  | { type: "flow"; step_key: string; flow: ConversationFlow }
  | { type: "assistant"; assistant_id: string; flow: ConversationPastFlow }
  | { type: "waiting_for_tenant"; reason: WaitingReason; flow: ConversationPastFlow }
  | { type: "resolved"; flow: ConversationPastFlow };

export type ConversationStateName = ConversationState["type"];

export type ConversationContactName = "chat" | "email" | "phone";

export interface ConversationEmail {
  contact: EmailContact;
  message_rule_id: string;
}

export type ConversationType =
  | { type: "chat"; language: string; subject: string }
  | { type: "email"; email: ConversationEmail; subject: string }
  | { type: "chat_and_email"; chat_language: string; email: ConversationEmail; subject: string }
  | { type: "phone" };

export type ReadPosition = { type: "unread" } | { type: "through"; sequence: number };

export type ConversationParticipant =
  | { type: "identity"; read: ReadPosition }
  | { type: "operator"; read: ReadPosition }
  | { type: "assistant"; has_turn: boolean };

export interface Conversation {
  id: string;
  tenant_id: string;
  desk_id: string;
  participants: Record<string, ConversationParticipant>;
  assigned_identity_id: string | null;
  type: ConversationType;
  state: ConversationState;
  next_message_sequence: number;
  tenant_read: ReadPosition;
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
  | { type: "operator"; actor: Actor }
  | { type: "flow"; step_key: string };

export type ConversationReplyDelivery =
  | { type: "chat"; attachments: EmailAttachment[] }
  | { type: "email"; email: ReplyEmail }
  | { type: "chat_and_email"; email: ReplyEmail };

export type ReplyDeliveryName = ConversationReplyDelivery["type"];

export interface AssistantOrderLine {
  package_item_id: string;
  price_id: string;
  quantity: number;
}

export type AssistantOrderDestination =
  | { type: "delivery"; address: PostalAddress; shipping_method_id: string }
  | { type: "pickup"; shipping_method_id: string };

export type AssistantBookingTarget = { type: "caller" } | { type: "delegate_for"; identity_id: string };

export type AssistantCommand =
  | {
      type: "book";
      booking_offering_id: string;
      tenant_location_id: string;
      interval: TimeRange;
      contact_name: ContactName;
      target: AssistantBookingTarget;
    }
  | {
      type: "book_by_phone_link";
      booking_offering_id: string;
      tenant_location_id: string;
      interval: TimeRange;
      contact_name: ContactName;
      number: string;
      target: AssistantBookingTarget;
    }
  | {
      type: "move";
      order_id: string;
      order_booking_line_item_id: string;
      interval: TimeRange;
      target: AssistantBookingTarget;
    }
  | { type: "cancel"; order_id: string; order_booking_line_item_id: string; target: AssistantBookingTarget }
  | { type: "confirm_attendance"; order_id: string; order_booking_line_item_id: string; target: AssistantBookingTarget }
  | {
      type: "order";
      line_items: AssistantOrderLine[];
      destination: AssistantOrderDestination;
      presentation_digest: string;
      target: AssistantBookingTarget;
    };

export type AssistantReplyProposal = { type: "none" } | { type: "proposal"; proposal: AssistantProposal };

export type AssistantConfirmation =
  | { type: "tapped"; session_id: string; acting: Acting }
  | { type: "spoken"; caller_text: string };

export type AssistantRefusal =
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

export type AssistantProposalClosure = "declined" | "expired" | "replaced" | "tenant_took_over" | "call_ended";

export type AssistantProposalState =
  | { type: "open"; expires_at: EpochMilliseconds }
  | {
      type: "booked";
      confirmation: AssistantConfirmation;
      order_id: string;
      order_booking_line_item_id: string;
      at: EpochMilliseconds;
    }
  | { type: "link_sent"; confirmation: AssistantConfirmation; at: EpochMilliseconds }
  | { type: "ordered"; confirmation: AssistantConfirmation; order_id: string; at: EpochMilliseconds }
  | { type: "applied"; confirmation: AssistantConfirmation; at: EpochMilliseconds }
  | { type: "refused"; confirmation: AssistantConfirmation; reason: AssistantRefusal; at: EpochMilliseconds }
  | { type: "closed"; reason: AssistantProposalClosure; at: EpochMilliseconds };

export interface AssistantProposal {
  id: string;
  tool_key: string;
  command: AssistantCommand;
  state: AssistantProposalState;
}

export type ElevenLabsConversation =
  | { type: "none" }
  | { type: "kept"; provider_id: string; conversation_id: string }
  | { type: "deleted"; at: EpochMilliseconds };

export type CallFlowFailureReason =
  | "step_missing"
  | "chat_step_in_email"
  | "loops_without_waiting"
  | "text_language_missing"
  | "no_email_contact"
  | "email_rule_gone"
  | "email_rule_unusable"
  | "email_rule_unsuitable"
  | "email_render_failed"
  | "email_language_missing"
  | "phone_step_outside_call"
  | "chat_step_in_call"
  | "start_gone"
  | "assistant_not_ready"
  | "assistant_refused"
  | "assistant_no_answer"
  | "assistant_limit_reached"
  | "prompt_recording_missing";

export type CallFlowFailure =
  | { type: "none" }
  | { type: "failed"; step_key: string; reason: CallFlowFailureReason; at: EpochMilliseconds };

export interface CallFlow {
  desk_id: string;
  step_key: string;
  steps: Record<string, DeskStep>;
  answers: Record<string, string>;
  failure: CallFlowFailure;
}

export type Caller =
  | { type: "known"; identity_id: string; number: string }
  | { type: "unknown"; identity_id: string; number: string }
  | { type: "withheld"; identity_id: string };

export type CallHandler = "tenant" | "assistant";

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

export type CallSpeaker = "caller" | "assistant";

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
  birth_date_failures: number;
  verified_identity_ids: string[];
  call_sid: string;
  flow: CallFlow;
  assistant_session: CallAssistantSession;
  state: CallState;
  transcript: CallLine[];
  proposals: AssistantProposal[];
  topic: string | null;
  transfer: CallTransfer;
  recording: CallRecording;
  elevenlabs_conversation: ElevenLabsConversation;
}

export type ConversationMessageType =
  | {
      type: "chat";
      identity_id: string;
      acting: Acting;
      session_id: string;
      assistant: ChatAssistantRequest;
      text: string;
    }
  | {
      type: "received_email";
      text: string;
      email: ReceivedEmail;
      attachments: EmailAttachment[];
      left_out_attachments: { file_name: string; reason: "over_limit" | "unavailable" }[];
      visible_in_chat: boolean;
    }
  | { type: "flow_message"; step_key: string; text: string }
  | { type: "flow_choice"; step_key: string; text: string; buttons: string[] }
  | { type: "flow_question"; step_key: string; text: string; input_type: ChatInputType }
  | { type: "reply"; text: string; sender: ConversationReplySender; delivery: ConversationReplyDelivery }
  | { type: "phone_message"; actor: Actor; text: string; outgoing_message_ids: string[] }
  | {
      type: "received_sms";
      text: string;
      from: string;
      provider_id: string;
      provider_message_id: string;
      received_at: EpochMilliseconds;
    }
  | {
      type: "received_whats_app";
      text: string;
      from: string;
      provider_id: string;
      provider_message_id: string;
      received_at: EpochMilliseconds;
    }
  | {
      type: "reminder";
      order_id: string;
      order_booking_line_item_id: string;
      starts_at: EpochMilliseconds;
      message_rule_id: string;
      result: ReminderResult;
    }
  | {
      type: "booking_response";
      order_id: string;
      order_booking_line_item_id: string;
      starts_at: EpochMilliseconds;
      answer: BookingAnswer;
      responder: BookingResponder;
    }
  | { type: "booking_confirmed"; order_id: string; order_booking_line_item_id: string; starts_at: EpochMilliseconds }
  | {
      type: "booking_moved";
      order_id: string;
      order_booking_line_item_id: string;
      previous_starts_at: EpochMilliseconds;
      starts_at: EpochMilliseconds;
    }
  | { type: "booking_cancelled"; order_id: string; order_booking_line_item_id: string; starts_at: EpochMilliseconds }
  | { type: "call"; call: Call }
  | {
      type: "wiped_call";
      call_sid: string;
      phone_number_id: string;
      elevenlabs_provider_id: string;
      delete_at: EpochMilliseconds;
    }
  | { type: "assistant_reply"; request_message_id: string; text: string; proposal: AssistantReplyProposal };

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

export type StorefrontConversationType = { type: "chat"; language: string; subject: string } | { type: "phone" };

export interface StorefrontConversation {
  id: string;
  desk_id: string;
  type: StorefrontConversationType;
  state: ConversationStateName;
  next_message_sequence: number;
  user_read: ReadPosition;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface StorefrontConversationListItem {
  id: string;
  desk_id: string;
  type: StorefrontConversationType;
  state: ConversationStateName;
  user_read: ReadPosition;
  newest_message_at: EpochMilliseconds;
  unread: boolean;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type StorefrontCallDirection = "incoming";

export type StorefrontCallOutcome =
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

export type StorefrontConversationMessageType =
  | { type: "chat"; text: string; identity_id: string; acting: Acting; session_id: string }
  | { type: "received_email"; text: string }
  | { type: "flow_message"; text: string }
  | { type: "flow_choice"; text: string; buttons: string[] }
  | { type: "flow_question"; text: string; input_type: ChatInputType }
  | { type: "flow_email_contact"; text: string }
  | { type: "reply"; text: string; attachments: EmailAttachment[]; booking_resource_id: string | null }
  | { type: "assistant_reply"; text: string; proposal: AssistantReplyProposal }
  | { type: "phone_message"; text: string }
  | { type: "received_sms"; text: string }
  | { type: "received_whats_app"; text: string }
  | { type: "reminder"; order_id: string; order_booking_line_item_id: string; starts_at: EpochMilliseconds }
  | {
      type: "booking_response";
      order_id: string;
      order_booking_line_item_id: string;
      starts_at: EpochMilliseconds;
      answer: BookingAnswer;
    }
  | { type: "booking_confirmed"; order_id: string; order_booking_line_item_id: string; starts_at: EpochMilliseconds }
  | {
      type: "booking_moved";
      order_id: string;
      order_booking_line_item_id: string;
      previous_starts_at: EpochMilliseconds;
      starts_at: EpochMilliseconds;
    }
  | { type: "booking_cancelled"; order_id: string; order_booking_line_item_id: string; starts_at: EpochMilliseconds }
  | { type: "call"; direction: StorefrontCallDirection; outcome: StorefrontCallOutcome };

export interface StorefrontConversationMessage {
  id: string;
  conversation_id: string;
  sequence: number;
  type: StorefrontConversationMessageType;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface StorefrontConversationReply {
  conversation: StorefrontConversation;
  messages: StorefrontConversationMessage[];
}

export type ChatInput =
  | { type: "button"; index: number }
  | { type: "text"; text: string }
  | { type: "email_contact"; contact: EmailContact };

export interface StartConversationParams {
  id?: string;
  language: string;
  desk_key: string;
  subject?: string;
}

export interface StorefrontGetConversationParams {
  id: string;
}

export interface StorefrontFindConversationsParams {
  limit?: number;
  cursor?: string | null;
}

export interface StorefrontFindConversationMessagesParams {
  conversation_id: string;
  after_sequence?: number;
  limit?: number;
  cursor?: string | null;
}

export interface StorefrontGetConversationMessageParams {
  conversation_id: string;
  message_id: string;
}

export interface StorefrontGetConversationAttachmentLinkParams {
  conversation_id: string;
  message_id: string;
  sha256: string;
}

export interface MarkStorefrontConversationReadParams {
  conversation_id: string;
  sequence: number;
}

export interface StorefrontAssistantProposalParams {
  conversation_id: string;
  message_id: string;
  proposal_id: string;
}

export interface SendConversationMessageParams {
  conversation_id: string;
  id?: string;
  input: ChatInput;
  prompt_message_id?: string;
}

export interface StartEmailConversationParams {
  tenant_id: string;
  id: string;
  message_id: string;
  desk_id: string;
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
  desk_id: string;
  identity_id: string;
  language: string;
  subject: string;
  text: string;
  files?: File[];
}

export interface FindDesksParams {
  tenant_id: string;
  key?: string;
  query?: string;
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface GetDeskParams {
  tenant_id: string;
  id: string;
}

export interface CreateDeskParams {
  tenant_id: string;
  id: string;
  key: string;
  assistants: Record<string, DeskAssistant>;
  starts: DeskStart[];
  steps: Record<string, DeskStep>;
}

export interface UpdateDeskParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key?: string;
  assistants: Record<string, DeskAssistant>;
  starts: DeskStart[];
  steps: Record<string, DeskStep>;
}

export interface DeleteDeskParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface DeskAssistantParams {
  tenant_id: string;
  desk_id: string;
  assistant_id: string;
}

export interface FindConversationsParams {
  tenant_id: string;
  statuses?: ConversationStateName[];
  contact?: ConversationContactName;
  desk_id?: string;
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

export interface SendConversationSmsParams {
  tenant_id: string;
  conversation_id: string;
  id: string;
  newest_message_sequence: number | null;
  text: string;
  resolve?: boolean;
}

export interface SendUserSmsParams {
  tenant_id: string;
  identity_id: string;
  desk_id: string;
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
  | { type: "operator"; identity_id: string }
  | { type: "assistant"; assistant_id: string };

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

export interface HandBackToAssistantParams {
  tenant_id: string;
  conversation_id: string;
  assistant_id: string;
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
