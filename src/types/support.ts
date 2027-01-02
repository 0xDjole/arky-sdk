import type {
  EmailComplaint,
  EmailDeliveryState,
  EmailNotSentReason,
  InstagramNotSentReason,
  PhoneDelivery,
  PhoneNotSentReason,
} from "./notification";
import type { CalendarDate, Days, Duration, EpochMilliseconds } from "./time";
import type { CollectionFieldScope, PermissionAction, RecordCondition } from "./permission";
import type { LocationScope } from "./permissionFilter";
import type { AiModel, IdentityCondition, JsonCondition, JsonTransformValue } from "./automation";
import type {
  Acting,
  ContactName,
  EmailContact,
  LocalizedText,
  OptionalPhone,
  OptionalText,
  PlaceOfSale,
  PostalAddress,
  ProviderEffectError,
  ProviderOperationClaim,
  SortDirection,
  TimeRange,
} from "./common";
import type { CartBookingSession } from "./cart";
import type { ReturnReason } from "./return";
import type { StoredEmail } from "./user";
import type { PrivateFileLink, QueryMode } from "./content";
import type { FieldQueryOperation } from "./field";
import type { RefusalCodeFor } from "./refusalCodes";
import type { WeeklyHours, BookingPick } from "./product";

export type InboxConversationRefusalCode = RefusalCodeFor<"CONVERSATION"> | "SUPPORT.REPLY_RULE_UNSUITABLE";

export type InboxChannelType =
  | { type: "chat" }
  | { type: "collection"; collection_id: string }
  | {
      type: "collection_email";
      collection_id: string;
      email_field_id: string;
      reply_automation_node_id: string;
    }
  | {
      type: "email";
      provider_id: string;
      reply_automation_node_id: string;
    }
  | { type: "sms"; provider_id: string }
  | { type: "whats_app"; provider_id: string }
  | { type: "instagram"; provider_id: string }
  | { type: "phone_call"; provider_id: string }
  | { type: "web_voice" };

export type InboxChannelTypeName = InboxChannelType["type"];

export interface ChatOption {
  key: string;
  label: LocalizedText;
  next_step_key: string;
}

export interface VoiceMenuOption {
  digit: number;
  next_step_key: string;
}

export type CallRecordingSetting = { type: "off" } | { type: "keep"; period: Days; notice: LocalizedText };

export type CallVoice = { type: "eleven_labs"; provider_id: string; voice_id: string };

export type AgentStatus = { type: "active" } | { type: "paused" };

export type AgentConfirmationMode = "explicit" | "auto";

export type CallerVerification = "caller_id" | "pin_or_link" | "link_only";

export type WebDomainFilter =
  | { type: "none" }
  | { type: "all" }
  | { type: "allow"; domains: string[] };

export type AgentFieldFilter =
  | { type: "text"; field_id: string; values: string[] }
  | { type: "localized_text"; field_id: string; locale: string; values: string[] }
  | { type: "number"; field_id: string; operation: FieldQueryOperation; value: number }
  | { type: "boolean"; field_id: string; value: boolean }
  | { type: "date"; field_id: string; operation: FieldQueryOperation; value: CalendarDate }
  | { type: "date_time"; field_id: string; operation: FieldQueryOperation; value: EpochMilliseconds }
  | { type: "select_one"; field_id: string; option_keys: string[] }
  | { type: "select_many"; field_id: string; option_keys: string[] };

export type CountPreload =
  | { type: "none" }
  | { type: "count"; limit: number };

export type RecordPreload =
  | { type: "none" }
  | { type: "preload"; query: OptionalText; filters: AgentFieldFilter[]; limit: number };

export interface AgentRecordSearch {
  collection_id: string;
  index_id: string;
  mode: QueryMode;
  limit: number;
  preload: RecordPreload;
}

export type CatalogItemTypes =
  | { type: "all" }
  | { type: "products" }
  | { type: "booking_services" };

export type CatalogPreloadPrice =
  | { type: "none" }
  | { type: "min"; min_amount: number }
  | { type: "max"; max_amount: number }
  | { type: "between"; min_amount: number; max_amount: number };

export type CatalogPriceBasisFilter =
  | { type: "any" }
  | { type: "product_unit" }
  | { type: "booking_per_guest" }
  | { type: "booking_per_visit" };

export type CatalogPreload =
  | { type: "none" }
  | {
      type: "preload";
      query: OptionalText;
      types: CatalogItemTypes;
      price: CatalogPreloadPrice;
      price_basis: CatalogPriceBasisFilter;
      limit: number;
    };

export interface AgentLink {
  url: string;
  instructions: string;
}

export type SavedRecordStatus = "draft" | "active";

export type ExtractTrigger =
  | { type: "on_resolve" }
  | { type: "on_call_end" }
  | { type: "on_idle"; after: Duration };

export interface EndRecordExtract {
  key: string;
  trigger: ExtractTrigger;
  collection_id: string;
  status: SavedRecordStatus;
  fields: CollectionFieldScope;
  instructions: string;
}

export type AgentToolType =
  | { type: "read_records"; record_ids: string[]; preload: boolean }
  | { type: "search_records"; collections: AgentRecordSearch[] }
  | { type: "save_record"; collection_id: string; status: SavedRecordStatus; fields: CollectionFieldScope }
  | { type: "read_links"; links: AgentLink[]; follow: WebDomainFilter; max_uses: number; preload: boolean }
  | { type: "read_identity"; preload: boolean }
  | { type: "save_identity" }
  | { type: "read_company"; preload: boolean }
  | {
      type: "find_items";
      mode: QueryMode;
      limit: number;
      preload: CatalogPreload;
    }
  | { type: "check_stock"; locations: LocationScope }
  | { type: "find_locations"; preload: CountPreload }
  | { type: "find_subscriptions"; preload: CountPreload }
  | { type: "cancel_subscription" }
  | { type: "find_slots"; max_range_days: number; max_slots: number }
  | { type: "book" }
  | { type: "move_booking" }
  | { type: "cancel_booking" }
  | { type: "confirm_coming" }
  | { type: "find_orders"; preload: CountPreload }
  | {
      type: "order";
      place_of_sale: PlaceOfSale;
    }
  | { type: "send_payment_link" }
  | { type: "track_fulfillment" }
  | { type: "get_invoices" }
  | { type: "request_return" }
  | { type: "request_callback" }
  | { type: "run_function"; automation_id: string; input_fields: string[] }
  | { type: "hand_over_to_step"; step_id: string };

export interface AgentTool {
  instructions: string;
  type: AgentToolType;
}

export type AgentToolTypeName = AgentToolType["type"];

export type AgentSales =
  | { type: "none" }
  | { type: "sales_channel"; sales_channel_id: string; market_id: string };

export interface AgentStepConfig {
  timezone: string;
  status: AgentStatus;
  model: AiModel;
  instructions: string;
  confirmation: AgentConfirmationMode;
  sales: AgentSales;
  access_ids: string[];
  tools: Record<string, AgentTool>;
  on_end_extract: EndRecordExtract[];
}

export type InboxStepType =
  | { type: "branch_working_hours"; timezone: string; hours: WeeklyHours; open_step_key: string; closed_step_key: string }
  | { type: "branch_calendar_hours"; location_id: string; open_step_key: string; closed_step_key: string }
  | { type: "branch_identity"; conditions: IdentityCondition[]; yes_step_key: string; no_step_key: string }
  | { type: "branch_record"; conditions: RecordCondition[]; yes_step_key: string; no_step_key: string }
  | { type: "branch_json"; conditions: JsonCondition[]; yes_step_key: string; no_step_key: string }
  | {
      type: "run_function";
      automation_id: string;
      input: Record<string, JsonTransformValue>;
      next_step_key: string;
      on_failure_step_key: string;
    }
  | { type: "move_inbox"; step_id: string }
  | { type: "hand_over_to_space" }
  | { type: "peer_chat" }
  | { type: "resolve" }
  | { type: "message"; text: LocalizedText; next_step_key: string }
  | { type: "choice"; text: LocalizedText; options: ChatOption[] }
  | { type: "input_text"; text: LocalizedText; next_step_key: string }
  | { type: "input_phone"; text: LocalizedText; next_step_key: string }
  | { type: "input_email"; text: LocalizedText; next_step_key: string }
  | {
      type: "upgrade_to_email";
      text: LocalizedText;
      subject: LocalizedText;
      reply_automation_node_id: string;
      next_step_key: string;
    }
  | { type: "send_email"; automation_node_id: string; next_step_key: string }
  | { type: "say_speak"; text: LocalizedText; next_step_key: string }
  | { type: "say_play"; media_id: string; next_step_key: string }
  | { type: "menu_speak"; text: LocalizedText; options: VoiceMenuOption[]; no_answer_step_key: string }
  | { type: "menu_play"; media_id: string; options: VoiceMenuOption[]; no_answer_step_key: string }
  | { type: "ring"; number: string; ring: Duration; unanswered_step_key: string }
  | { type: "agent"; config: AgentStepConfig; hand_over_step_key: string }
  | {
      type: "message_agent";
      config: AgentStepConfig;
      verification: CallerVerification;
      hand_over_step_key: string;
    }
  | {
      type: "voice_agent";
      config: AgentStepConfig;
      voice: CallVoice;
      greeting: LocalizedText;
      verification: CallerVerification;
      recording: CallRecordingSetting;
      max_duration: Duration;
      silence_timeout: Duration;
      hand_over_step_key: string;
    }
  | {
      type: "web_voice_agent";
      config: AgentStepConfig;
      voice: CallVoice;
      greeting: LocalizedText;
      max_duration: Duration;
      silence_timeout: Duration;
      hand_over_step_key: string;
    };

export type InboxStepTypeName = InboxStepType["type"];

export interface InboxStep {
  id: string;
  key: string;
  type: InboxStepType;
}

export interface InboxStepInput {
  key: string;
  type: InboxStepType;
}

export type InboxChannelStatus = { type: "active" } | { type: "paused" };

export interface InboxChannel {
  id: string;
  key: string;
  step_key: string;
  default_language: string;
  type: InboxChannelType;
  status: InboxChannelStatus;
  steps: InboxStep[];
}

export interface InboxChannelInput {
  key: string;
  step_key: string;
  default_language: string;
  type: InboxChannelType;
  status: InboxChannelStatus;
  steps: InboxStepInput[];
}

export interface Inbox {
  id: string;
  space_id: string;
  key: string;
  channels: InboxChannel[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface InboxAgentSummary {
  id: string;
  key: string;
  status: AgentStatus;
}

export interface InboxChannelSummary {
  id: string;
  key: string;
  type: InboxChannelTypeName;
  agents: InboxAgentSummary[];
}

export interface InboxSummary {
  id: string;
  key: string;
  channels: InboxChannelSummary[];
}

export type WaitingReason =
  | { type: "direct" }
  | { type: "hand_over" }
  | { type: "callback_requested" }
  | { type: "reopened" }
  | { type: "snooze_expired" }
  | { type: "reply_not_sent" };

export type InboxConversationState =
  | { type: "flow"; step_id: string }
  | { type: "agent"; step_id: string }
  | { type: "waiting_for_space"; reason: WaitingReason; since: EpochMilliseconds }
  | { type: "waiting_for_party" }
  | { type: "peer_chat" }
  | { type: "snoozed"; until: EpochMilliseconds }
  | { type: "resolved"; at: EpochMilliseconds };

export type InboxConversationStateName = InboxConversationState["type"];

export type InboxConversationContactName = "chat" | "email" | "collection" | "sms" | "whats_app" | "instagram" | "voice";

export type InboxConversationType =
  | { type: "chat"; language: string }
  | { type: "chat_and_email"; contact: EmailContact; identity_id: string; automation_node_id: string }
  | { type: "email"; contact: EmailContact; automation_node_id: string }
  | { type: "collection"; language: string }
  | { type: "sms"; provider_id: string; number: string }
  | { type: "whats_app"; provider_id: string; number: string; last_inbound_at: EpochMilliseconds }
  | { type: "instagram"; provider_id: string; igsid: string }
  | { type: "phone_call" }
  | { type: "web_voice"; language: string }
  | { type: "erased" };

export type ReadPosition = { type: "unread" } | { type: "through"; sequence: number };

export type InboxConversationParticipant =
  | { type: "party"; read: ReadPosition }
  | { type: "space"; read: ReadPosition };

export type InboxConversationAssignee = { type: "none" } | { type: "identity"; identity_id: string };

export interface RefusedValue {
  field_key: string;
  value: string;
}

export type CompletedExtraction =
  | { type: "saved"; part_from: number; step_id: string; extract_key: string; record_id: string }
  | { type: "nothing_to_save"; part_from: number; step_id: string; extract_key: string }
  | { type: "fields_missing"; part_from: number; step_id: string; extract_key: string; field_keys: string[] }
  | { type: "values_refused"; part_from: number; step_id: string; extract_key: string; values: RefusedValue[] }
  | { type: "record_refused"; part_from: number; step_id: string; extract_key: string; code: string }
  | { type: "no_usable_answer"; part_from: number; step_id: string; extract_key: string }
  | { type: "record_deleted"; part_from: number; step_id: string; extract_key: string };

export type ConversationInput =
  | { type: "answer"; text: string }
  | { type: "function_output"; json: string }
  | { type: "callback"; topic: string; phone: OptionalPhone };

export interface InboxConversationContext {
  inputs: Record<string, ConversationInput>;
  extractions: CompletedExtraction[];
}

export interface InboxConversation {
  id: string;
  space_id: string;
  inbox_id: string;
  channel_id: string;
  subject: OptionalText;
  type: InboxConversationType;
  state: InboxConversationState;
  part_from: number;
  participants: Record<string, InboxConversationParticipant>;
  assignee: InboxConversationAssignee;
  context: InboxConversationContext;
  next_message_sequence: number;
  newest_message_at: EpochMilliseconds;
  unread: boolean;
  access: PermissionAction;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface EmailMailbox {
  email: string;
  name: OptionalText;
}

export interface EmailHeaders {
  message_id: string;
  in_reply_to: string[];
  references: string[];
  from: EmailMailbox;
  reply_to: EmailMailbox[];
  to: EmailMailbox[];
  cc: EmailMailbox[];
  subject: string;
  auto_submitted: OptionalText;
  precedence: OptionalText;
}

export interface ReceivedEmail {
  provider_id: string;
  provider_email_id: string;
  received_at: EpochMilliseconds;
  headers: EmailHeaders;
}

export type InboxConversationEmailSendStatus =
  | { type: "waiting" }
  | {
      type: "sent";
      at: EpochMilliseconds;
      delivery: EmailDeliveryState;
      complaint: EmailComplaint;
    }
  | { type: "not_sent"; reason: EmailNotSentReason; at: EpochMilliseconds }
  | { type: "unknown"; at: EpochMilliseconds };

export type InboxConversationPhoneSendStatus =
  | { type: "waiting" }
  | { type: "sent"; at: EpochMilliseconds; delivery: PhoneDelivery }
  | { type: "not_sent"; reason: PhoneNotSentReason; at: EpochMilliseconds }
  | { type: "unknown"; at: EpochMilliseconds };

export type InboxConversationInstagramSendStatus =
  | { type: "waiting" }
  | { type: "sent"; at: EpochMilliseconds }
  | { type: "not_sent"; reason: InstagramNotSentReason; at: EpochMilliseconds }
  | { type: "unknown"; at: EpochMilliseconds };

export interface ReplyEmail {
  provider_id: string;
  outgoing_message_id: string;
  from: EmailMailbox;
  reply_to: string;
  to: StoredEmail;
  subject: string;
  send_status: InboxConversationEmailSendStatus;
}

export type MessageDelivery =
  | { type: "chat" }
  | { type: "email"; email: ReplyEmail }
  | { type: "chat_and_email"; email: ReplyEmail }
  | { type: "phone"; outgoing_message_id: string; send_status: InboxConversationPhoneSendStatus }
  | { type: "instagram"; outgoing_message_id: string; send_status: InboxConversationInstagramSendStatus };

export type OutgoingReplyLink =
  | { type: "none" }
  | { type: "message"; outgoing_message_id: string };

export interface StepPromptChoiceOption {
  key: string;
  label: string;
}

export type StepPromptContent =
  | { type: "message"; text: string }
  | { type: "choice"; text: string; options: StepPromptChoiceOption[] }
  | { type: "input_text"; text: string }
  | { type: "input_phone"; text: string }
  | { type: "input_email"; text: string }
  | { type: "upgrade_to_email"; text: string };

export type LeftOutReason =
  | { type: "over_limit" }
  | { type: "media_limit_reached" }
  | { type: "unavailable" };

export interface LeftOutAttachment {
  file_name: string;
  reason: LeftOutReason;
}

export interface AgentOrderLine {
  price_id: string;
  quantity: number;
  record_ids: string[];
}

export type AgentOrderDestination =
  | { type: "delivery"; address: PostalAddress; shipping_method_id: string }
  | { type: "pickup"; shipping_method_id: string };

export interface AgentReturnLine {
  order_line_id: string;
  quantity: number;
  reason: ReturnReason;
  note: OptionalText;
}

export interface AgentBookingTerms {
  service_updated_at: EpochMilliseconds;
  offering_updated_at: EpochMilliseconds;
  price_id: string;
  price_updated_at: EpochMilliseconds;
  unit_price: number;
}

export type BookingDelivery =
  | { type: "direct" }
  | { type: "phone_link"; number: string };

export type AgentCommand =
  | {
      type: "book";
      sales_channel_id: string;
      market_id: string;
      booking_offering_id: string;
      terms: AgentBookingTerms;
      location_id: string;
      interval: TimeRange;
      guests: number;
      picks: BookingPick[];
      pass_session: CartBookingSession;
      contact_name: ContactName;
      record_ids: string[];
      delivery: BookingDelivery;
    }
  | {
      type: "move_booking";
      order_id: string;
      order_line_id: string;
      interval: TimeRange;
    }
  | { type: "cancel_booking"; order_id: string; order_line_id: string }
  | { type: "confirm_coming"; order_id: string; order_line_id: string }
  | {
      type: "order";
      sales_channel_id: string;
      market_id: string;
      place_of_sale: PlaceOfSale;
      lines: AgentOrderLine[];
      destination: AgentOrderDestination;
      presentation_digest: string;
    }
  | {
      type: "request_return";
      order_id: string;
      items: AgentReturnLine[];
    }
  | {
      type: "cancel_subscription";
      grant_id: string;
    };

export type CallerProof = "unverified" | "caller_id" | "session" | "pin";

export type AgentConfirmation =
  | { type: "auto"; proof: CallerProof }
  | { type: "tapped"; proof: CallerProof }
  | { type: "replied"; conversation_message_id: string; proof: CallerProof }
  | { type: "spoken"; caller_text: OptionalText; proof: CallerProof };

export type AgentRefusal =
  | "slot_taken"
  | "booking_changed"
  | "too_late"
  | "changes_disabled"
  | "payment_required"
  | "not_sold"
  | "sign_in_required"
  | "booking_overlap"
  | "order_changed"
  | "contact_proof_required"
  | "link_unavailable"
  | "too_many_links"
  | "authority_changed";

export type AgentProposalClosure =
  | "declined"
  | "expired"
  | "replaced"
  | "space_took_over"
  | "call_ended"
  | "conversation_resolved"
  | "party_joined";

export type AgentProposalState =
  | { type: "open"; expires_at: EpochMilliseconds }
  | {
      type: "booked";
      confirmation: AgentConfirmation;
      order_id: string;
      order_line_id: string;
      at: EpochMilliseconds;
    }
  | { type: "link_sent"; confirmation: AgentConfirmation; at: EpochMilliseconds }
  | { type: "ordered"; confirmation: AgentConfirmation; order_id: string; at: EpochMilliseconds }
  | { type: "applied"; confirmation: AgentConfirmation; at: EpochMilliseconds }
  | { type: "refused"; confirmation: AgentConfirmation; reason: AgentRefusal; at: EpochMilliseconds }
  | { type: "closed"; reason: AgentProposalClosure; at: EpochMilliseconds };

export interface AgentProposal {
  id: string;
  step_id: string;
  identity_id: string;
  acting: Acting;
  command: AgentCommand;
  state: AgentProposalState;
}

export type VoiceSessionState =
  | { type: "waiting" }
  | { type: "completed" }
  | { type: "kept"; provider_session_id: string }
  | { type: "delete_failed"; provider_session_id: string; error: ProviderEffectError }
  | { type: "deleted"; provider_session_id: string; at: EpochMilliseconds };

export type CallFailureReason =
  | "agent_not_ready"
  | "month_limit_reached"
  | "too_many_calls"
  | "caller_called_too_often"
  | "agent_no_answer"
  | "agent_refused"
  | "prompt_media_missing"
  | "step_missing";

export type CallFailure =
  | { type: "none" }
  | { type: "failed"; step_id: string; reason: CallFailureReason; at: EpochMilliseconds };

export type Caller =
  | { type: "known"; number: string }
  | { type: "unknown"; number: string }
  | { type: "withheld" };

export type CallRing =
  | { type: "none" }
  | { type: "answered" }
  | { type: "unanswered" };

export type CallHandler = "space" | "agent";

export type CallOutcome =
  | "booked"
  | "ordered"
  | "moved"
  | "cancelled"
  | "confirmed"
  | "link_sent"
  | "payment_link_sent"
  | "return_requested"
  | "transferred"
  | "callback"
  | "info"
  | "hung_up"
  | "answered";

export type CallState =
  | { type: "ringing" }
  | { type: "connected"; handler: CallHandler; at: EpochMilliseconds }
  | { type: "ended"; handler: CallHandler; connected_at: EpochMilliseconds; outcome: CallOutcome; at: EpochMilliseconds }
  | { type: "missed"; at: EpochMilliseconds }
  | { type: "announced"; at: EpochMilliseconds };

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
  | { type: "starting"; claim: ProviderOperationClaim }
  | { type: "unknown"; error: ProviderEffectError }
  | { type: "waiting"; provider_recording_id: string; delete_at: EpochMilliseconds }
  | { type: "media_limit_reached"; provider_recording_id: string; delete_at: EpochMilliseconds }
  | { type: "copy_failed"; provider_recording_id: string; failed_at: EpochMilliseconds; delete_at: EpochMilliseconds }
  | { type: "stored"; media_id: string; delete_at: EpochMilliseconds }
  | { type: "deleted"; at: EpochMilliseconds }
  | { type: "not_received"; at: EpochMilliseconds }
  | { type: "delete_failed"; provider_recording_id: string; error: ProviderEffectError }
  | { type: "failed"; error: ProviderEffectError };

export type CallSource =
  | {
      type: "phone";
      provider_id: string;
      provider_call_id: string;
      caller: Caller;
      turn: number;
      ring: CallRing;
      transfer: CallTransfer;
      recordings: CallRecording[];
    }
  | {
      type: "web_anonymous";
      session_id: string;
    }
  | { type: "web_without_session" }
  | { type: "web_authenticated" };

export type CallCallback =
  | { type: "none" }
  | { type: "noted" }
  | { type: "requested"; topic: string }
  | { type: "requested_with_number"; topic: string; number: string };

export interface VoiceSession {
  id: string;
  step_id: string;
  provider_id: string;
  started_at: EpochMilliseconds;
  state: VoiceSessionState;
}

export interface Call {
  step_id: string;
  source: CallSource;
  voice_sessions: VoiceSession[];
  state: CallState;
  transcript: CallLine[];
  proposals: AgentProposal[];
  callback: CallCallback;
  failure: CallFailure;
}

export type AgentFunctionState =
  | { type: "started" }
  | { type: "done"; output: string }
  | { type: "failed"; code: string }
  | { type: "unknown"; code: string };

export type InboxConversationMessageType =
  | { type: "chat"; identity_id: string; acting: Acting; text: string; media_ids: string[] }
  | { type: "record"; collection_id: string; record_id: string }
  | { type: "agent_record"; collection_id: string; record_id: string }
  | {
      type: "agent_function";
      step_id: string;
      request_message_id: string;
      automation_id: string;
      input: string;
      state: AgentFunctionState;
    }
  | { type: "step_prompt"; step_id: string; prompt: StepPromptContent }
  | { type: "step_email"; step_id: string; automation_node_id: string; email: ReplyEmail }
  | {
      type: "space_reply";
      identity_id: string;
      text: string;
      media_ids: string[];
      delivery: MessageDelivery;
    }
  | { type: "space_note"; identity_id: string; text: string; media_ids: string[] }
  | {
      type: "agent_reply";
      step_id: string;
      request_message_id: string;
      text: string;
      proposals: AgentProposal[];
      delivery: MessageDelivery;
    }
  | {
      type: "received_email";
      text: string;
      email: ReceivedEmail;
      media_ids: string[];
      left_out_attachments: LeftOutAttachment[];
      reply_link: OutgoingReplyLink;
      visible_in_chat: boolean;
    }
  | {
      type: "received_sms";
      provider_message_id: string;
      text: string;
      media_ids: string[];
      left_out_attachments: LeftOutAttachment[];
      reply_link: OutgoingReplyLink;
    }
  | {
      type: "received_whats_app";
      provider_message_id: string;
      text: string;
      media_ids: string[];
      left_out_attachments: LeftOutAttachment[];
      reply_link: OutgoingReplyLink;
    }
  | {
      type: "received_instagram";
      provider_message_id: string;
      text: string;
      media_ids: string[];
      left_out_attachments: LeftOutAttachment[];
    }
  | { type: "call"; call: Call };

export type CallTranscriptState =
  | { type: "not_expected" }
  | { type: "waiting"; until: EpochMilliseconds }
  | { type: "received" }
  | { type: "not_received"; at: EpochMilliseconds };

export interface InboxConversationMessage {
  id: string;
  space_id: string;
  conversation_id: string;
  sequence: number;
  type: InboxConversationMessageType;
  transcript_state?: CallTranscriptState;
  access?: PermissionAction | null;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface InboxConversationReply {
  conversation: InboxConversation;
  message: InboxConversationMessage;
}

export interface CallRecordingLink {
  url: string;
  expires_at: EpochMilliseconds;
}

export type CallListOutcome = CallOutcome | "missed";

export interface CallListItem {
  call: InboxConversationMessage;
  identity_id: string;
  waiting_callback: boolean;
  access: PermissionAction | null;
}

export type StorefrontInboxConversationType =
  | { type: "chat"; language: string }
  | { type: "chat_and_email"; contact: EmailContact; automation_node_id: string }
  | { type: "collection"; language: string }
  | { type: "sms" }
  | { type: "whats_app" }
  | { type: "instagram" }
  | { type: "voice" };

export interface StorefrontInboxConversation {
  id: string;
  inbox_id: string;
  subject: OptionalText;
  type: StorefrontInboxConversationType;
  state: InboxConversationStateName;
  identity_read: ReadPosition;
  unread: boolean;
  newest_message_at: EpochMilliseconds;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type StorefrontInboxConversationListItem = StorefrontInboxConversation;

export type StorefrontCallOutcome =
  | "ongoing"
  | "missed"
  | "booked"
  | "ordered"
  | "moved"
  | "cancelled"
  | "confirmed"
  | "link_sent"
  | "payment_link_sent"
  | "return_requested"
  | "transferred"
  | "callback"
  | "info"
  | "hung_up"
  | "answered";

export type StorefrontInboxConversationMessageType =
  | { type: "chat"; text: string; identity_id: string; acting: Acting; media_ids: string[] }
  | { type: "record"; collection_id: string; record_id: string }
  | { type: "agent_record"; collection_id: string; record_id: string }
  | { type: "received_email"; text: string; media_ids: string[] }
  | { type: "step_prompt"; step_id: string; prompt: StepPromptContent }
  | { type: "step_email"; step_id: string; automation_node_id: string }
  | { type: "space_reply"; identity_id: string; text: string; media_ids: string[]; booking_resource_id: string | null }
  | {
      type: "agent_reply";
      step_id: string;
      text: string;
      proposals: AgentProposal[];
    }
  | { type: "received_sms"; text: string; media_ids: string[] }
  | { type: "received_whats_app"; text: string; media_ids: string[] }
  | { type: "received_instagram"; text: string; media_ids: string[] }
  | { type: "call"; outcome: StorefrontCallOutcome };

export interface StorefrontInboxConversationMessage {
  id: string;
  conversation_id: string;
  sequence: number;
  type: StorefrontInboxConversationMessageType;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface StorefrontInboxConversationReply {
  conversation: StorefrontInboxConversation;
  messages: StorefrontInboxConversationMessage[];
  next_cursor?: string | null;
}

export type AgentStreamDoneData =
  | StorefrontInboxConversationMessage
  | { handed_over: true }
  | { ok: true };

export type AgentStreamEvent =
  | { event: "tool"; status: "start"; id: string; name: string; server: boolean }
  | { event: "tool"; status: "result"; tool_use_id: string; is_error: boolean }
  | { event: "delta"; text: string }
  | ({ event: "done" } & AgentStreamDoneData)
  | { event: "error"; message: string };

export type ChatInput =
  | { type: "button"; key: string }
  | { type: "text"; text: string }
  | { type: "email_contact"; contact: EmailContact };

export interface StartInboxConversationParams {
  space_id: string;
  id?: string;
  language: string;
  inbox_key: string;
  subject: string;
}

export interface StorefrontGetInboxConversationParams {
  space_id: string;
  id: string;
}

export interface StorefrontFindInboxConversationsParams {
  space_id: string;
  index: string;
  limit?: number;
  cursor?: string | null;
}

export interface StorefrontFindInboxConversationMessagesParams {
  space_id: string;
  conversation_id: string;
  after_sequence?: number;
  limit?: number;
  cursor?: string | null;
}

export interface StorefrontGetInboxConversationMessageParams {
  space_id: string;
  conversation_id: string;
  message_id: string;
}

export interface MarkStorefrontInboxConversationReadParams {
  space_id: string;
  conversation_id: string;
  sequence: number;
}

export interface StorefrontAgentProposalParams {
  space_id: string;
  conversation_id: string;
  message_id: string;
  proposal_id: string;
}

export interface StorefrontGetInboxConversationMediaLinkParams {
  space_id: string;
  conversation_id: string;
  message_id: string;
  media_id: string;
}

export interface SendInboxConversationMessageParams {
  space_id: string;
  conversation_id: string;
  id?: string;
  input: ChatInput;
  media_ids: string[];
  prompt_message_id?: string;
}

export interface StreamInboxConversationMessageParams {
  space_id: string;
  conversation_id: string;
  id?: string;
  text: string;
  onEvent?: (event: AgentStreamEvent) => void;
}

export interface FindInboxesParams {
  space_id: string;
  index: string;
  key?: string;
  query?: string;
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface GetInboxParams {
  space_id: string;
  id: string;
}

export interface GetInboxByKeyParams {
  space_id: string;
  key: string;
}

export interface FindInboxSummariesParams {
  space_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface CreateInboxParams {
  space_id: string;
  id: string;
  key: string;
  channels: InboxChannelInput[];
}

export interface UpdateInboxParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key: string;
  channels: InboxChannelInput[];
}

export interface DeleteInboxParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface DeletedInbox {
  deleted: boolean;
  id: string;
}

export interface ElevenLabsVoice {
  voice_id: string;
  name: string;
  category: string | null;
  gender: string | null;
  labels: Record<string, string>;
  preview_url: string | null;
}

export interface FindVoicesParams {
  space_id: string;
  provider_id: string;
  limit?: number;
  cursor?: string | null;
}

export type SpokenVoice = { type: "eleven_labs"; voice_id: string };

export interface SpeakMediaParams {
  space_id: string;
  media_id: string;
  text: string;
  language: string;
  provider_id: string;
  voice: SpokenVoice;
}

export interface StartEmailInboxConversationParams {
  space_id: string;
  id: string;
  message_id: string;
  inbox_id: string;
  identity_id: string;
  contact: EmailContact;
  subject: string;
  automation_node_id: string;
  text: string;
  media_ids: string[];
}

export interface StartChatInboxConversationParams {
  space_id: string;
  id: string;
  message_id: string;
  inbox_id: string;
  identity_id: string;
  language: string;
  subject: string;
  text: string;
  media_ids: string[];
  files?: File[];
}

export interface FindInboxConversationsParams {
  space_id: string;
  index: string;
  statuses?: InboxConversationStateName[];
  contact?: InboxConversationContactName;
  inbox_id?: string;
  identity_id?: string;
  assigned_identity_id?: string;
  participant_identity_id?: string;
  unassigned?: boolean;
  query?: string;
  sort_field?: "newest_message_at" | "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface GetInboxConversationParams {
  space_id: string;
  conversation_id: string;
}

export interface FindInboxConversationMessagesParams {
  space_id: string;
  conversation_id: string;
  after_sequence?: number;
  limit?: number;
  cursor?: string | null;
}

export interface GetInboxConversationMessageParams {
  space_id: string;
  conversation_id: string;
  message_id: string;
}

export interface GetInboxConversationMediaLinkParams {
  space_id: string;
  conversation_id: string;
  message_id: string;
  media_id: string;
}

export type InboxConversationMediaLink = PrivateFileLink;

export type ReplyDeliveryName =
  | "chat"
  | "email"
  | "chat_and_email"
  | "note"
  | "sms"
  | "whats_app"
  | "instagram";

export interface ReplyInboxConversationParams {
  space_id: string;
  conversation_id: string;
  id: string;
  newest_message_sequence: number | null;
  text: string;
  media_ids: string[];
  delivery: ReplyDeliveryName;
  resolve: boolean;
  files?: File[];
}

export interface SendInboxConversationSmsParams {
  space_id: string;
  conversation_id: string;
  id: string;
  newest_message_sequence?: number | null;
  text: string;
  resolve: boolean;
}

export interface SendIdentityPhoneMessageParams {
  space_id: string;
  identity_id: string;
  inbox_id: string;
  id: string;
  text: string;
  resolve: boolean;
}

export interface MarkInboxConversationReadParams {
  space_id: string;
  conversation_id: string;
  sequence: number;
}

export interface ChangeInboxConversationChatVisibilityParams {
  space_id: string;
  conversation_id: string;
  message_id: string;
  expected_updated_at: EpochMilliseconds;
  visible_in_chat: boolean;
}

export interface SelectInboxConversationReplyEmailParams {
  space_id: string;
  conversation_id: string;
  expected_automation_node_id: string;
  automation_node_id: string;
}

export interface UpdateInboxConversationDetailsParams {
  space_id: string;
  conversation_id: string;
  expected_updated_at: EpochMilliseconds;
  subject: string;
}

export interface SnoozeInboxConversationParams {
  space_id: string;
  conversation_id: string;
  expected_updated_at: EpochMilliseconds;
  until: EpochMilliseconds;
}

export interface ResolveInboxConversationParams {
  space_id: string;
  conversation_id: string;
  newest_message_sequence?: number | null;
}

export interface ReopenInboxConversationParams {
  space_id: string;
  conversation_id: string;
  newest_message_sequence?: number | null;
}

export type InboxConversationParticipantInput = { type: "space"; identity_id: string };

export interface AddInboxConversationParticipantParams {
  space_id: string;
  conversation_id: string;
  expected_updated_at: EpochMilliseconds;
  participant: InboxConversationParticipantInput;
}

export interface RemoveInboxConversationParticipantParams {
  space_id: string;
  conversation_id: string;
  participant_id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface HandBackInboxConversationParams {
  space_id: string;
  conversation_id: string;
  step_id: string;
}

export type InboxConversationInviteTarget =
  | { type: "party"; identity_id: string }
  | { type: "space"; identity_id: string }
  | { type: "email"; email: string }
  | { type: "phone"; number: string };

export type InboxConversationInviteStatus =
  | { type: "pending" }
  | { type: "accepted"; identity_id: string; at: EpochMilliseconds }
  | { type: "revoked"; at: EpochMilliseconds };

export interface InboxConversationInvite {
  id: string;
  space_id: string;
  conversation_id: string;
  by_identity_id: string;
  target: InboxConversationInviteTarget;
  expires_at: EpochMilliseconds;
  status: InboxConversationInviteStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface CreateInboxConversationInviteParams {
  space_id: string;
  conversation_id: string;
  id: string;
  target: InboxConversationInviteTarget;
  expires_in_seconds?: number;
}

export interface CreateInboxConversationInviteReply {
  invite: InboxConversationInvite;
  token?: string;
}

export interface FindInboxConversationInvitesParams {
  space_id: string;
  conversation_id: string;
  cursor?: string | null;
}

export interface RevokeInboxConversationInviteParams {
  space_id: string;
  conversation_id: string;
  invite_id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface RedeemInboxConversationInviteParams {
  space_id: string;
  token: string;
  pin?: string;
}

export interface RedeemInboxConversationInviteReply {
  conversation_id: string;
  invite: InboxConversationInvite;
}

export interface AssignInboxConversationParams {
  space_id: string;
  conversation_id: string;
  expected_assigned_identity_id?: string | null;
  assigned_identity_id: string | null;
}

export interface FindCallsParams {
  space_id: string;
  index: string;
  outcomes?: CallListOutcome[];
  waiting_callback?: boolean;
  provider_id?: string;
  query?: string;
  limit?: number;
  cursor?: string | null;
}

export interface GetCallParams {
  space_id: string;
  conversation_id: string;
  message_id: string;
}

export interface StartWebRtcCallParams {
  space_id: string;
  conversation_id: string;
  message_id: string;
  inbox_key: string;
  language?: string;
}

export interface WebRtcCall {
  conversation_id: string;
  message_id: string;
  voice_session_id: string;
  conversation_token: string;
  greeting: string;
  language: string;
  voice_id: string;
}
