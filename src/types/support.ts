import type { Days, Duration, EpochMilliseconds } from "./time";
import type { PermissionAction } from "./permission";
import type {
  Acting,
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
import type { PrivateFileLink, RecordAssignment } from "./content";
import type { Field } from "./field";
import type { BookingHours } from "./product";
import type { ProviderEventResolution, ProviderEventStatusName } from "./payment";

export type InboxRefusalCode =
  | "INBOX.KEY_TAKEN"
  | "INBOX.LIMIT"
  | "INBOX.DUPLICATE_CHAT"
  | "INBOX.COLLECTION_TAKEN"
  | "INBOX.EMAIL_ADDRESS_TAKEN"
  | "INBOX.SMS_PROVIDER_TAKEN"
  | "INBOX.WHATSAPP_PROVIDER_TAKEN"
  | "INBOX.VIBER_PROVIDER_TAKEN"
  | "INBOX.INSTAGRAM_PROVIDER_TAKEN"
  | "INBOX.VOICE_PROVIDER_TAKEN"
  | "INBOX.STEP_MISSING"
  | "INBOX.FLOW_CYCLE"
  | "INBOX.STEP_CHANNEL_INCOMPATIBLE"
  | "INBOX.MOVE_TARGET_INVALID"
  | "INBOX.COLLECTION_EMAIL_FIELD_INVALID"
  | "INBOX.AGENT_NOT_READY"
  | "INBOX.PROVIDER_NOT_READY"
  | "INBOX.LANGUAGE_UNSUPPORTED"
  | "INBOX.LANGUAGE_MISSING"
  | "INBOX.NOT_FOR_CHAT"
  | "INBOX.NOT_FOR_EMAIL"
  | "INBOX.PROMPT_NOT_AUDIO";

export type AgentRefusalCode =
  | "AGENT.KEY_TAKEN"
  | "AGENT.LIMIT"
  | "AGENT.INVALID_WEB_MAX_USES"
  | "AGENT.INVALID_WEB_DOMAIN"
  | "AGENT.HAND_TO_SELF"
  | "AGENT.WRONG_PROVIDER"
  | "AGENT.NOT_READY"
  | "AGENT.TOOL_WITHOUT_FIND"
  | "AGENT.VERIFICATION_INVALID"
  | "AGENT.GAP_COLLECTION_INVALID";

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

export type InboxCollectionReply =
  | { type: "none" }
  | { type: "email"; email_field_id: string; reply_message_rule_id: string };

export type InboxChannel =
  | { type: "chat"; step_key: string }
  | { type: "collection"; collection_id: string; reply: InboxCollectionReply; step_key: string }
  | {
      type: "email";
      receiving_provider_id: string;
      reply_language: string;
      reply_message_rule_id: string;
      step_key: string;
    }
  | { type: "sms"; provider_id: string; step_key: string }
  | { type: "whats_app"; provider_id: string; step_key: string }
  | { type: "viber"; provider_id: string; step_key: string }
  | { type: "instagram"; provider_id: string; step_key: string }
  | { type: "voice"; provider_id: string; language: string; step_key: string };

export type InboxChannelTypeName = InboxChannel["type"];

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

export type VoicePrompt = { type: "speak"; text: LocalizedText } | { type: "play"; media_id: string };

export interface VoiceMenuOption {
  digit: number;
  next_step_key: string;
}

export type CallRecordingSetting = { type: "off" } | { type: "keep"; period: Days };

export type CallVoice = { type: "eleven_labs"; provider_id: string; voice_id: string };

export type InboxStep =
  | { type: "working_hours"; hours: BookingHours; open_step_key: string; closed_step_key: string }
  | { type: "message"; text: LocalizedText; next_step_key: string }
  | { type: "choice"; text: LocalizedText; options: ChatOption[] }
  | { type: "input"; text: LocalizedText; field: ChatInputField; next_step_key: string }
  | { type: "send_email"; message_rule_id: string; next_step_key: string }
  | { type: "say"; prompt: VoicePrompt; next_step_key: string }
  | { type: "menu"; prompt: VoicePrompt; options: VoiceMenuOption[]; no_answer_step_key: string }
  | { type: "ring"; number: string; ring: Duration; unanswered_step_key: string }
  | { type: "agent"; agent_id: string; hand_over_step_key: string }
  | {
      type: "voice_agent";
      agent_id: string;
      voice: CallVoice;
      greeting: LocalizedText;
      recording: CallRecordingSetting;
      transfer_step_key: string;
    }
  | { type: "move_inbox"; step_id: string }
  | { type: "tenant" }
  | { type: "resolve" };

export type InboxStepType = InboxStep["type"];

export interface PublishedInboxChannel {
  id: string;
  entry_step_id: string;
  step_ids: Record<string, string>;
}

export interface Inbox {
  id: string;
  tenant_id: string;
  key: string;
  channels: InboxChannel[];
  published_channels: PublishedInboxChannel[];
  steps: Record<string, InboxStep>;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type AgentStatus = { type: "active" } | { type: "paused" };

export type AnthropicAgentModel =
  | "claude-haiku-4-5"
  | "claude-sonnet-4-6"
  | "claude-opus-4-6"
  | "claude-haiku-5-5"
  | "claude-sonnet-5-5"
  | "claude-opus-5-5";

export type AnthropicEffort = "low" | "medium" | "high" | "xhigh" | "max";

export type OpenAiAgentModel = "gpt-5.4-mini" | "gpt-5.4";

export type OpenAiEffort = "none" | "low" | "medium" | "high" | "xhigh";

export type DeepSeekAgentModel = "deepseek-flash";

export type AgentModel =
  | { type: "deepseek"; provider_id: string; model: DeepSeekAgentModel }
  | { type: "anthropic"; provider_id: string; model: AnthropicAgentModel; effort: AnthropicEffort }
  | { type: "open_ai"; provider_id: string; model: OpenAiAgentModel; effort: OpenAiEffort };

export type AgentGrounding =
  | { type: "off" }
  | { type: "strict"; instructions: string };

export type AgentVerification =
  | { type: "none" }
  | { type: "record_field"; record_id: string; key: string };

export type WebDomainFilter =
  | { type: "all" }
  | { type: "allow"; domains: string[] };

export type AgentTool =
  | { type: "read_records"; collection_ids: string[] }
  | { type: "save_record"; collection_id: string }
  | { type: "web_search"; max_uses: number; domains: WebDomainFilter }
  | { type: "web_fetch"; max_uses: number; domains: WebDomainFilter }
  | { type: "find_items"; sales_channel_id: string; market_id: string }
  | { type: "check_stock"; tenant_location_ids: string[] }
  | { type: "find_locations" }
  | { type: "find_slots"; sales_channel_id: string; market_id: string }
  | { type: "book"; sales_channel_id: string; market_id: string }
  | { type: "move_booking" }
  | { type: "cancel_booking" }
  | { type: "confirm_attendance" }
  | {
      type: "order";
      sales_channel_id: string;
      market_id: string;
      place_of_sale: PlaceOfSale;
    }
  | { type: "send_payment_link"; sales_channel_id: string; market_id: string }
  | { type: "find_orders" }
  | { type: "track_fulfillment" }
  | { type: "get_invoices" }
  | { type: "request_return" }
  | { type: "find_subscriptions" }
  | { type: "cancel_subscription" }
  | { type: "read_identity" }
  | { type: "save_identity" }
  | { type: "read_company" }
  | { type: "calculate" }
  | { type: "hand_to_agent"; agent_id: string };

export type AgentToolType = AgentTool["type"];

export interface Agent {
  id: string;
  tenant_id: string;
  key: string;
  status: AgentStatus;
  model: AgentModel;
  grounding: AgentGrounding;
  gap_collection_id: string | null;
  instructions: string;
  verification: AgentVerification;
  tools: Record<string, AgentTool>;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type WaitingReason = "message" | "agent_hand_over" | "callback_requested" | "reopened";

export type ConversationState =
  | { type: "step"; step_id: string }
  | { type: "agent"; agent_id: string; hand_over_step_id: string | null }
  | { type: "waiting_for_tenant"; reason: WaitingReason }
  | { type: "waiting_for_identity" }
  | { type: "snoozed"; until: EpochMilliseconds }
  | { type: "resolved" };

export type ConversationStateName = ConversationState["type"];

export type ConversationContactName = "chat" | "email" | "sms" | "whats_app" | "viber" | "instagram" | "voice";

export interface ConversationEmail {
  contact: EmailContact;
  message_rule_id: string;
}

export type ConversationType =
  | { type: "chat"; language: string }
  | { type: "chat_and_email"; language: string; email: ConversationEmail }
  | { type: "email"; email: ConversationEmail }
  | { type: "sms"; provider_id: string; number: string }
  | { type: "whats_app"; provider_id: string; number: string; last_inbound_at: EpochMilliseconds | null }
  | { type: "viber"; provider_id: string; number: string }
  | { type: "instagram"; provider_id: string; igsid: string; last_inbound_at: EpochMilliseconds | null }
  | { type: "voice"; provider_id: string };

export type ReadPosition = { type: "unread" } | { type: "through"; sequence: number };

export type ConversationParticipant =
  | { type: "identity"; read: ReadPosition }
  | { type: "tenant"; read: ReadPosition }
  | { type: "agent"; has_turn: boolean };

export type ConversationVerification =
  | { type: "none" }
  | { type: "checked"; failures: number; verified_identity_ids: string[] };

export type ConversationSummary =
  | { type: "none" }
  | { type: "through"; sequence: number; text: string };

export interface Conversation {
  id: string;
  tenant_id: string;
  inbox_id: string;
  subject: string;
  records: RecordAssignment[];
  fields: Field[];
  participants: Record<string, ConversationParticipant>;
  assigned_identity_id: string | null;
  type: ConversationType;
  state: ConversationState;
  verification: ConversationVerification;
  summary: ConversationSummary;
  next_message_sequence: number;
  tenant_read: ReadPosition;
  newest_identity_message: ReadPosition;
  newest_tenant_message: ReadPosition;
  newest_message_at: EpochMilliseconds;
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

export interface ReceivedEmail {
  receiving_provider_id: string;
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
  sender_provider_id: string;
  outgoing_message_id: string;
  headers: EmailHeaders;
  send_status: ConversationEmailSendStatus;
}

export type MessageDelivery =
  | { type: "none" }
  | { type: "email"; email: ReplyEmail }
  | { type: "outgoing"; outgoing_message_ids: string[] };

export type StepInputField = "text" | "phone" | "email";

export type StepPromptContent =
  | { type: "message"; text: string }
  | { type: "choice"; text: string; options: string[] }
  | { type: "input"; text: string; field: StepInputField }
  | { type: "email_sent"; message_rule_id: string };

export interface EmailLeftOutAttachment {
  file_name: string;
  reason: "over_limit" | "unavailable";
}

export type AgentCitation =
  | { type: "record"; collection_id: string; record_id: string; quote: string | null }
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
  price_id: string;
  quantity: number;
  record_id: string | null;
}

export type AgentOrderDestination =
  | { type: "delivery"; address: PostalAddress; shipping_method_id: string }
  | { type: "pickup"; shipping_method_id: string };

export interface AgentReturnLine {
  order_item_id: string;
  quantity: number;
}

export type AgentTarget = { type: "caller" } | { type: "delegate_for"; identity_id: string };

export interface AgentBookingTerms {
  booking_service_id: string;
  service_updated_at: EpochMilliseconds;
  offering_updated_at: EpochMilliseconds;
  price_id: string;
  price_updated_at: EpochMilliseconds;
  unit_price: number;
}

export type AgentCommand =
  | {
      type: "book";
      sales_channel_id: string;
      market_id: string;
      booking_offering_id: string;
      terms: AgentBookingTerms;
      tenant_location_id: string;
      interval: TimeRange;
      contact_name: ContactName | null;
      record_id: string | null;
      target: AgentTarget;
    }
  | {
      type: "book_by_phone_link";
      sales_channel_id: string;
      market_id: string;
      booking_offering_id: string;
      terms: AgentBookingTerms;
      tenant_location_id: string;
      interval: TimeRange;
      contact_name: ContactName | null;
      number: string;
      record_id: string | null;
      target: AgentTarget;
    }
  | {
      type: "move_booking";
      order_id: string;
      order_booking_line_item_id: string;
      interval: TimeRange;
      target: AgentTarget;
    }
  | { type: "cancel_booking"; order_id: string; order_booking_line_item_id: string; target: AgentTarget }
  | { type: "confirm_attendance"; order_id: string; order_booking_line_item_id: string; target: AgentTarget }
  | {
      type: "order";
      sales_channel_id: string;
      market_id: string;
      place_of_sale: PlaceOfSale;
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
      type: "cancel_subscription";
      grant_id: string;
      target: AgentTarget;
    };

export type AgentConfirmation =
  | { type: "tapped"; identity_id: string; acting: Acting }
  | { type: "replied"; message_id: string }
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
  | "too_many_links"
  | "authority_changed";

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
  | { type: "failed"; step_label: string; reason: CallFailureReason; at: EpochMilliseconds };

export type Caller =
  | { type: "known"; identity_id: string; number: string }
  | { type: "unknown"; identity_id: string; number: string }
  | { type: "withheld"; identity_id: string };

export type CallRing =
  | { type: "none" }
  | { type: "answered" }
  | { type: "unanswered" };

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
  | { type: "stored"; media_id: string; delete_at: EpochMilliseconds }
  | { type: "deleted"; at: EpochMilliseconds }
  | { type: "not_received"; at: EpochMilliseconds }
  | { type: "delete_failed"; recording_sid: string; error: ProviderEffectError }
  | { type: "failed"; error: ProviderEffectError };

export interface Call {
  provider_id: string;
  caller: Caller;
  call_sid: string;
  step_id: string | null;
  turn: number;
  ring: CallRing;
  callback_requested: boolean;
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
  | { type: "chat"; identity_id: string; acting: Acting; text: string; media_ids: string[] }
  | { type: "record"; collection_id: string; record_id: string }
  | { type: "step_prompt"; step_id: string; prompt: StepPromptContent; delivery: MessageDelivery }
  | { type: "tenant_reply"; identity_id: string; text: string; media_ids: string[]; delivery: MessageDelivery }
  | {
      type: "agent_reply";
      agent_id: string;
      request_message_id: string;
      text: string;
      citations: AgentCitation[];
      calculations: AgentCalculation[];
      proposals: AgentProposal[];
      feedback: AgentFeedback;
      delivery: MessageDelivery;
    }
  | {
      type: "received_email";
      text: string;
      email: ReceivedEmail;
      media_ids: string[];
      left_out_attachments: EmailLeftOutAttachment[];
      in_reply_to_outgoing_message_id: string | null;
      visible_in_chat: boolean;
    }
  | {
      type: "received_sms";
      provider_id: string;
      provider_message_id: string;
      from: string;
      text: string;
      media_ids: string[];
      in_reply_to_outgoing_message_id: string | null;
      received_at: EpochMilliseconds;
    }
  | {
      type: "received_whats_app";
      provider_id: string;
      provider_message_id: string;
      from: string;
      text: string;
      media_ids: string[];
      in_reply_to_outgoing_message_id: string | null;
      received_at: EpochMilliseconds;
    }
  | {
      type: "received_viber";
      provider_id: string;
      provider_message_id: string;
      from: string;
      text: string;
      media_ids: string[];
      in_reply_to_outgoing_message_id: string | null;
      received_at: EpochMilliseconds;
    }
  | {
      type: "received_instagram";
      provider_id: string;
      provider_message_id: string;
      from_igsid: string;
      text: string;
      media_ids: string[];
      received_at: EpochMilliseconds;
    }
  | { type: "call"; call: Call };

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
  | { type: "chat"; language: string }
  | { type: "chat_and_email"; language: string; email: ConversationEmail }
  | { type: "sms" }
  | { type: "whats_app" }
  | { type: "viber" }
  | { type: "instagram" }
  | { type: "voice" };

export interface ClientConversation {
  id: string;
  inbox_id: string;
  subject: string;
  type: ClientConversationType;
  state: ConversationStateName;
  user_read: ReadPosition;
  unread: boolean;
  newest_message_at: EpochMilliseconds;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type ClientConversationListItem = ClientConversation;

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
  | { type: "chat"; text: string; identity_id: string; acting: Acting; media_ids: string[] }
  | { type: "record"; collection_id: string; record_id: string }
  | { type: "received_email"; text: string; media_ids: string[] }
  | { type: "step_prompt"; step_id: string; prompt: StepPromptContent }
  | { type: "tenant_reply"; identity_id: string; text: string; media_ids: string[]; booking_resource_id: string | null }
  | {
      type: "agent_reply";
      agent_id: string;
      text: string;
      citations: AgentCitation[];
      calculations: AgentCalculation[];
      proposals: AgentProposal[];
      feedback: AgentFeedback;
    }
  | { type: "received_sms"; text: string; media_ids: string[] }
  | { type: "received_whats_app"; text: string; media_ids: string[] }
  | { type: "received_viber"; text: string; media_ids: string[] }
  | { type: "received_instagram"; text: string; media_ids: string[] }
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
  next_cursor?: string | null;
}

export type AgentStreamDoneData =
  | ClientConversationMessage
  | { handed_over: true }
  | { ok: true };

export type AgentStreamEvent =
  | { event: "tool"; status: "start"; id: string; name: string; server: boolean }
  | { event: "tool"; status: "result"; tool_use_id: string; is_error: boolean }
  | { event: "delta"; text: string }
  | ({ event: "done" } & AgentStreamDoneData)
  | { event: "error"; message: string };

export type ChatInput =
  | { type: "button"; index: number }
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

export interface ClientGetConversationMediaLinkParams {
  tenant_id: string;
  conversation_id: string;
  message_id: string;
  media_id: string;
}

export interface SendConversationMessageParams {
  tenant_id: string;
  conversation_id: string;
  id?: string;
  input: ChatInput;
  media_ids?: string[];
  prompt_message_id?: string;
}

export interface StreamConversationMessageParams {
  tenant_id: string;
  conversation_id: string;
  id?: string;
  text: string;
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
  channels: InboxChannel[];
  steps: Record<string, InboxStep>;
}

export interface UpdateInboxParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key: string;
  channels: InboxChannel[];
  steps: Record<string, InboxStep>;
}

export interface DeleteInboxParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface FindAgentsParams {
  tenant_id: string;
  key?: string;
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
  status: AgentStatus;
  model: AgentModel;
  grounding: AgentGrounding;
  gap_collection_id: string | null;
  instructions: string;
  verification: AgentVerification;
  tools: Record<string, AgentTool>;
}

export interface UpdateAgentParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key: string;
  status: AgentStatus;
  model: AgentModel;
  grounding: AgentGrounding;
  gap_collection_id: string | null;
  instructions: string;
  verification: AgentVerification;
  tools: Record<string, AgentTool>;
}

export interface DeleteAgentParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface ElevenLabsVoice {
  voice_id: string;
  name: string;
  category: string | null;
  labels: Record<string, string>;
  preview_url: string | null;
}

export interface FindVoicesParams {
  tenant_id: string;
  provider_id: string;
  limit?: number;
  cursor?: string | null;
}

export type SpokenVoice = { type: "eleven_labs"; voice_id: string };

export interface SpeakMediaParams {
  tenant_id: string;
  media_id: string;
  text: string;
  language: string;
  provider_id: string;
  voice: SpokenVoice;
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
  media_ids?: string[];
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
  media_ids?: string[];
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

export interface GetConversationMediaLinkParams {
  tenant_id: string;
  conversation_id: string;
  message_id: string;
  media_id: string;
}

export type ConversationMediaLink = PrivateFileLink;

export type ReplyDeliveryName =
  | "chat"
  | "email"
  | "chat_and_email"
  | "sms"
  | "whats_app"
  | "viber"
  | "instagram";

export interface ReplyConversationParams {
  tenant_id: string;
  conversation_id: string;
  id: string;
  newest_message_sequence: number | null;
  text: string;
  media_ids?: string[];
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

export interface UpdateConversationDetailsParams {
  tenant_id: string;
  conversation_id: string;
  expected_updated_at: EpochMilliseconds;
  subject?: string;
  records?: RecordAssignment[];
  fields?: Field[];
}

export interface SnoozeConversationParams {
  tenant_id: string;
  conversation_id: string;
  until: EpochMilliseconds;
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
  provider_id?: string;
  query?: string;
  limit?: number;
  cursor?: string | null;
}

export interface GetCallParams {
  tenant_id: string;
  conversation_id: string;
  message_id: string;
}
