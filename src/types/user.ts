import type { IdentityScope } from "./session";
import type { EpochMilliseconds } from "./time";
import type { EmailContact, PostalAddress, PostalAddressInput, TimeRange, When } from "./common";
import type { Action } from "./action";
import type { ApiErrorResponse } from "./apiError";
import type { AutomationRun } from "./automation";
import type { Cart } from "./cart";
import type { CollectionRecord, Media, MediaImageSize, PrivateFileLink } from "./content";
import type { ExperimentSighting } from "./experiment";
import type { OwnExportFulfillment } from "./fulfillment";
import type { OrderInvoice } from "./invoice";
import type { Message } from "./notification";
import type { Order, OrderBookingStatus } from "./order";
import type { OrderCreditSummary } from "./orderCredit";
import type {
  CardDetails,
  Payment,
  PaymentMethod,
  StorefrontPaymentMethodConsent,
} from "./payment";
import type { PromotionUsage } from "./promotion";
import type { UserRental } from "./rental";
import type { StorefrontReturn } from "./return";
import type { Subscription, SubscriptionTarget } from "./subscription";
import type {
  CallLine,
  CallRecordingLink,
  StorefrontCallOutcome,
  StorefrontInboxConversation,
  StorefrontInboxConversationMessage,
  InboxConversation,
  InboxConversationMediaLink,
  InboxConversationMessage,
} from "./support";
import type { PermissionAction } from "./permission";
import type { CodeChannel, ProvedChannel, RecoveryAction } from "./session";
import type { StandardSpaceStatus } from "./space";
import type { CompanyGrantLocations, CompanyGrantStatus } from "./access";

export type IdentityAddressType = "saved" | "default_shipping" | "default_billing" | "default_shipping_and_billing";

export interface IdentityAddress {
  id: string;
  type: IdentityAddressType;
  address: PostalAddress;
}

export interface IdentityAddressInput {
  id: string;
  type: IdentityAddressType;
  address: PostalAddressInput;
}

export type IdentityStatus =
  | { type: "active" }
  | { type: "suspended"; at: EpochMilliseconds };

export type IdentityStatusDetail =
  | { type: "active" }
  | { type: "suspended"; at: EpochMilliseconds; reason: string };

export type IdentityTypeReview =
  | { type: "visitor" }
  | { type: "person"; status: IdentityStatusDetail }
  | { type: "merging"; into_identity_id: string; at: EpochMilliseconds }
  | { type: "erased"; at: EpochMilliseconds };

export interface IdentityStatusReview {
  identity_id: string;
  type: IdentityTypeReview;
  updated_at: EpochMilliseconds;
}

export type IdentityChannel =
  | { type: "email"; email: string; language: string; since: EpochMilliseconds; last_used_at: EpochMilliseconds }
  | { type: "phone"; number: string; language: string; since: EpochMilliseconds; last_used_at: EpochMilliseconds; alerts: boolean }
  | { type: "unverified_email"; email: string; language: string }
  | { type: "unverified_phone"; number: string; language: string };

export type IdentityChannelTypeName = IdentityChannel["type"];

export type IdentityPin =
  | { type: "none" }
  | { type: "set"; since: EpochMilliseconds }
  | { type: "locked"; locked_until: EpochMilliseconds; since: EpochMilliseconds };

export type IdentityType =
  | { type: "visitor" }
  | {
      type: "person";
      key: string;
      status: IdentityStatus;
      channels: IdentityChannel[];
      pin: IdentityPin;
      addresses: IdentityAddress[];
    }
  | { type: "merging"; into_identity_id: string; at: EpochMilliseconds }
  | { type: "erased"; at: EpochMilliseconds };

export interface Identity {
  id: string;
  space_id: string;
  type: IdentityType;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface IdentityRead extends Identity {
  access: PermissionAction;
}

export interface IdentityOrderContact {
  email: EmailContact | null;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
}

export type IdentityContactStatus = "unverified" | "verified";

export type IdentityContactAddress = { type: "email"; email: string } | { type: "phone"; number: string };

export interface IdentityContactSummary {
  status: IdentityContactStatus;
  address: IdentityContactAddress;
}

export interface IdentitySearchSnapshot {
  user: IdentityRead;
  contacts: IdentityContactSummary[];
  delegate_identity_ids: string[];
  has_cart: boolean;
  has_user_action: boolean;
  has_order: boolean;
  latest_order_contact: IdentityOrderContact | null;
}

export type OwnIdentity = Identity;
export type IdentityMe = Identity;

export type MessageSuppressionTypeName =
  | "email_unsubscribe"
  | "email_block"
  | "email_hard_bounce"
  | "email_complaint"
  | "phone_unsubscribe"
  | "phone_block"
  | "phone_opt_out";

export interface IncomingEvidence {
  key: string;
  space_id: string;
  provider_id: string;
  route_hash: string;
  immutable_hash: string;
}

export type PhoneSuppressionSource =
  | { type: "provider_refusal" }
  | { type: "incoming"; incoming_key: string; provider_id: string };

export type StoredEmail = { type: "email"; email: string } | { type: "erased" };

export type StoredPhone = { type: "phone"; number: string } | { type: "erased" };

export type NotedEmail =
  | { type: "email"; email: string; note: string }
  | { type: "note"; note: string }
  | { type: "erased" };

export type NotedPhone =
  | { type: "phone"; number: string; note: string }
  | { type: "note"; note: string }
  | { type: "erased" };

export type MessageSuppressionType =
  | { type: "email_unsubscribe_party"; email: StoredEmail }
  | { type: "email_unsubscribe_link"; email: StoredEmail; automation_id: string }
  | { type: "email_unsubscribe_space"; email: NotedEmail }
  | { type: "email_unsubscribe_released_party"; email: StoredEmail }
  | { type: "email_unsubscribe_released_space"; email: NotedEmail }
  | { type: "email_block"; email: NotedEmail }
  | { type: "email_block_released"; email: NotedEmail }
  | { type: "email_hard_bounce"; email: StoredEmail }
  | { type: "email_hard_bounce_released"; email: NotedEmail }
  | { type: "email_complaint"; email: StoredEmail }
  | { type: "email_complaint_released"; email: NotedEmail }
  | { type: "phone_block"; number: NotedPhone }
  | { type: "phone_block_released"; number: NotedPhone }
  | { type: "phone_unsubscribe"; number: StoredPhone; incoming_key: string; provider_id: string }
  | { type: "phone_unsubscribe_released"; number: NotedPhone; incoming_key: string; provider_id: string }
  | { type: "phone_unsubscribe_link"; number: StoredPhone; automation_id: string }
  | { type: "phone_unsubscribe_link_released"; number: NotedPhone }
  | { type: "phone_unsubscribe_space"; number: NotedPhone }
  | { type: "phone_unsubscribe_released_space"; number: NotedPhone }
  | { type: "phone_opt_out"; number: StoredPhone; source: PhoneSuppressionSource }
  | { type: "phone_opt_out_released"; number: NotedPhone; source: PhoneSuppressionSource };

export type MessageSuppressionStatusName = "active" | "released";

export interface MessageSuppression {
  id: string;
  space_id: string;
  type: MessageSuppressionType;
  since: EpochMilliseconds;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface CreateIdentityParams {
  space_id: string;
  identity_scope?: IdentityScope;
  id: string;
  channels: CodeChannel[];
}

export interface UpdateIdentityParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  addresses?: IdentityAddressInput[];
}

export interface GetIdentityByKeyParams {
  space_id: string;
  key: string;
}

export interface GetIdentityParams {
  space_id: string;
  id: string;
}

export interface EraseIdentityParams { space_id: string; id: string; expected_updated_at: EpochMilliseconds }

export interface MergeIdentityParams {
  space_id: string;
  id: string;
  source_identity_id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface BlockSpaceIdentityParams {
  space_id: string;
  identity_id: string;
  reason: string;
}

export interface UnblockSpaceIdentityParams {
  space_id: string;
  identity_id: string;
}

export interface GetIdentityFileParams {
  space_id: string;
  identity_id: string;
  media_id: string;
  variant: MediaImageSize;
}

export interface GetOwnIdentityFileParams {
  media_id: string;
  variant: MediaImageSize;
}

export interface StartIdentityRecoveryParams {
  space_id: string;
  identity_id: string;
  session_id: string;
  action: RecoveryAction;
  channel: CodeChannel;
}

export interface IdentityRecoveryStarted {
  session_id: string;
  code_expires_at: EpochMilliseconds;
}

export interface VerifyIdentityRecoveryParams {
  space_id: string;
  session_id: string;
  code: string;
}

export interface IdentityRecoveryCompleted {
  session_id: string;
  identity_id: string;
}

export interface IdentityBooking {
  space_id: string;
  space_status: StandardSpaceStatus;
  order_id: string;
  order_line_id: string;
  interval: TimeRange;
  status: OrderBookingStatus;
}

export type IdentitySearchType = "anonymous" | "verified";

export interface ImportIdentityRow {
  identity_id: string;
  phone?: string;
  email?: string;
  language?: string;
}

export interface ImportIdentitiesParams {
  space_id: string;
  identity_scope?: IdentityScope;
  rows: ImportIdentityRow[];
}

export type ImportIdentityPreviewOutcome =
  | { type: "create" }
  | { type: "existing" }
  | { type: "failed"; error: ApiErrorResponse };

export interface ImportIdentityPreviewRow {
  row: number;
  identity_id: string;
  outcome: ImportIdentityPreviewOutcome;
}

export interface ImportIdentitiesPreviewResult {
  rows_total: number;
  rows_to_create: number;
  rows_existing: number;
  rows_failed: number;
  rows: ImportIdentityPreviewRow[];
}

export type ImportIdentityRowOutcome =
  | { type: "created" }
  | { type: "existing" }
  | { type: "failed"; error: ApiErrorResponse };

export interface ImportIdentityRowResult {
  row: number;
  identity_id: string;
  outcome: ImportIdentityRowOutcome;
}

export interface ImportIdentitiesResult {
  rows_total: number;
  identities_created: number;
  rows_existing: number;
  rows_failed: number;
  rows: ImportIdentityRowResult[];
}

export interface FindIdentitySessionsParams {
  space_id: string;
  identity_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface RevokeIdentitySessionParams {
  space_id: string;
  identity_id: string;
  session_id: string;
}

export interface RevokeAllIdentitySessionsParams {
  space_id: string;
  identity_id: string;
}

export interface MessageSuppressionFindParams {
  space_id: string;
  index: string;
  query?: string;
  type?: MessageSuppressionTypeName;
  status?: MessageSuppressionStatusName;
  limit?: number;
  cursor?: string | null;
}

export interface GetMessageSuppressionParams {
  space_id: string;
  id: string;
}

export interface ActivateEmailMessageSuppressionParams {
  space_id: string;
  id: string;
  email: string;
  note: string;
  expected_updated_at?: EpochMilliseconds;
}

export interface ActivatePhoneMessageSuppressionParams {
  space_id: string;
  id: string;
  number: string;
  note: string;
  expected_updated_at?: EpochMilliseconds;
}

export interface ReleaseMessageSuppressionParams {
  space_id: string;
  id: string;
  note: string;
  expected_updated_at: EpochMilliseconds;
}

export interface UnblockEmailMessageSuppressionParams extends ReleaseMessageSuppressionParams {
  email?: string;
}

export interface UpdateIdentityMeParams {
  expected_updated_at: EpochMilliseconds;
  addresses?: IdentityAddressInput[];
}

export interface UpdateIdentityProfileParams {
  addresses?: IdentityAddressInput[];
  expected_updated_at: EpochMilliseconds;
}

export interface SetAlertPhoneParams {
  number: string | null;
  expected_updated_at: EpochMilliseconds;
}

export interface AddOwnChannelParams {
  channel: CodeChannel;
}

export interface VerifyOwnChannelParams {
  channel: ProvedChannel;
  code: string;
}

export interface RemoveOwnChannelParams {
  channel: ProvedChannel;
}

export interface EnterOwnPinParams {
  pin: string;
}

export interface ChangeOwnPinParams {
  pin: string;
  new_pin: string;
}

export interface OwnChannelParams {
  channel: ProvedChannel;
}

export interface StorefrontOwnChannelParams extends OwnChannelParams {
  space_id: string;
}

export interface AddIdentityChannelParams {
  space_id: string;
  identity_id: string;
  expected_updated_at: EpochMilliseconds;
  channel: CodeChannel;
}

export interface RemoveIdentityChannelParams {
  space_id: string;
  identity_id: string;
  expected_updated_at: EpochMilliseconds;
  channel: ProvedChannel;
}

export type IdentityExportSection =
  | "profile"
  | "company_grants"
  | "records"
  | "orders"
  | "order_credits"
  | "invoices"
  | "payments"
  | "fulfillments"
  | "returns"
  | "rentals"
  | "payment_methods"
  | "carts"
  | "actions"
  | "messages"
  | "message_suppressions"
  | "automation_runs"
  | "experiment_sightings"
  | "promotion_usages"
  | "private_media"
  | "access_grants"
  | "space_access"
  | "subscriptions"
  | "delegates"
  | "conversations"
  | "calls";

export interface ExportIdentityParams {
  space_id: string;
  id: string;
  section: IdentityExportSection;
  limit?: number;
  cursor?: string | null;
}

export interface ExportOwnIdentityParams {
  section: IdentityExportSection;
  limit?: number;
  cursor?: string | null;
}

export interface IdentityExportRecordFile {
  media_id: string;
  link: PrivateFileLink;
}

export interface IdentityExportRecord {
  record: Omit<CollectionRecord, "validation_errors" | "access">;
  files: IdentityExportRecordFile[];
}

export interface IdentityExportAttachment {
  conversation_message_id: string;
  media_id: string;
  link: InboxConversationMediaLink;
}

export interface IdentityExportRecording {
  conversation_message_id: string;
  link: CallRecordingLink;
}

export interface IdentityExportConversation {
  conversation: InboxConversation;
  messages: InboxConversationMessage[];
  attachments: IdentityExportAttachment[];
  recordings: IdentityExportRecording[];
}

export interface OwnIdentityExportConversation {
  conversation: StorefrontInboxConversation;
  messages: StorefrontInboxConversationMessage[];
  attachments: IdentityExportAttachment[];
}

export interface IdentityExportCall {
  conversation_id: string;
  message: InboxConversationMessage;
  recording: CallRecordingLink | null;
}

export interface OwnIdentityExportCall {
  conversation_id: string;
  message_id: string;
  outcome: StorefrontCallOutcome;
  transcript: CallLine[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface IdentityExportCompanyGrant {
  company_id: string;
  company_name: string;
  locations: CompanyGrantLocations;
  status: CompanyGrantStatus;
  access_ids: string[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface DirectAccessGrantExport {
  id: string;
  space_id: string;
  access_id: string;
  target: SubscriptionTarget;
  effective_at: EpochMilliseconds;
  valid_until: When;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type SpaceAccessExportStatus = "active" | "disabled" | "invited_identity";

export interface SpaceAccessExport {
  id: string;
  space_id: string;
  identity_id: string;
  access_ids: string[];
  status: SpaceAccessExportStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type IdentityExportDelegateStatus = "active" | "invited_identity" | "invited_email" | "invited_phone";

export interface IdentityExportDelegate {
  id: string;
  space_id: string;
  holder_identity_id: string | null;
  target_identity_id: string;
  access_ids: string[];
  status: IdentityExportDelegateStatus;
  valid_until: When;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type OwnIdentityExportCardStatus =
  | { type: "pending" }
  | { type: "requires_action" }
  | { type: "ready"; details: CardDetails }
  | { type: "failed" }
  | { type: "cancelled" }
  | { type: "removed"; details: CardDetails };

export type OwnIdentityExportPaymentMethodType =
  | { type: "stripe_dedicated"; status: OwnIdentityExportCardStatus }
  | { type: "stripe_from_payment"; payment_id: string; status: OwnIdentityExportCardStatus }
  | { type: "monri"; payment_id: string; status: OwnIdentityExportCardStatus };

export interface OwnIdentityExportPaymentMethod {
  id: string;
  space_id: string;
  payment_option_id: string;
  consent: StorefrontPaymentMethodConsent;
  type: OwnIdentityExportPaymentMethodType;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type OwnMessageSuppressionType =
  | { type: "email_unsubscribe_party"; email: StoredEmail }
  | { type: "email_unsubscribe_link"; email: StoredEmail; automation_id: string }
  | { type: "email_unsubscribe_space"; email: StoredEmail }
  | { type: "email_unsubscribe_released_party"; email: StoredEmail }
  | { type: "email_unsubscribe_released_space"; email: StoredEmail }
  | { type: "email_block"; email: StoredEmail }
  | { type: "email_block_released"; email: StoredEmail }
  | { type: "email_hard_bounce"; email: StoredEmail }
  | { type: "email_hard_bounce_released"; email: StoredEmail }
  | { type: "email_complaint"; email: StoredEmail }
  | { type: "email_complaint_released"; email: StoredEmail }
  | { type: "phone_block"; number: StoredPhone }
  | { type: "phone_block_released"; number: StoredPhone }
  | { type: "phone_unsubscribe"; number: StoredPhone; incoming_key: string; provider_id: string }
  | { type: "phone_unsubscribe_released"; number: StoredPhone; incoming_key: string; provider_id: string }
  | { type: "phone_unsubscribe_link"; number: StoredPhone; automation_id: string }
  | { type: "phone_unsubscribe_link_released"; number: StoredPhone }
  | { type: "phone_unsubscribe_space"; number: StoredPhone }
  | { type: "phone_unsubscribe_released_space"; number: StoredPhone }
  | { type: "phone_opt_out"; number: StoredPhone; source: PhoneSuppressionSource }
  | { type: "phone_opt_out_released"; number: StoredPhone; source: PhoneSuppressionSource };

export interface OwnMessageSuppression {
  id: string;
  space_id: string;
  type: OwnMessageSuppressionType;
  since: EpochMilliseconds;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type IdentityExportSectionData =
  | { section: "profile"; items: Identity[] }
  | { section: "company_grants"; items: IdentityExportCompanyGrant[] }
  | { section: "records"; items: IdentityExportRecord[] }
  | { section: "orders"; items: Order[] }
  | { section: "order_credits"; items: OrderCreditSummary[] }
  | { section: "invoices"; items: OrderInvoice[] }
  | { section: "payments"; items: Payment[] }
  | { section: "fulfillments"; items: OwnExportFulfillment[] }
  | { section: "returns"; items: StorefrontReturn[] }
  | { section: "rentals"; items: UserRental[] }
  | { section: "payment_methods"; items: PaymentMethod[] }
  | { section: "carts"; items: Cart[] }
  | { section: "actions"; items: Action[] }
  | { section: "messages"; items: Message[] }
  | { section: "message_suppressions"; items: MessageSuppression[] }
  | { section: "automation_runs"; items: AutomationRun[] }
  | { section: "experiment_sightings"; items: ExperimentSighting[] }
  | { section: "promotion_usages"; items: PromotionUsage[] }
  | { section: "private_media"; items: Media[] }
  | { section: "access_grants"; items: DirectAccessGrantExport[] }
  | { section: "space_access"; items: SpaceAccessExport[] }
  | { section: "subscriptions"; items: Subscription[] }
  | { section: "delegates"; items: IdentityExportDelegate[] }
  | { section: "conversations"; items: IdentityExportConversation[] }
  | { section: "calls"; items: IdentityExportCall[] };

export type IdentityExport = {
  cursor: string | null;
  truncated: boolean;
  omitted: boolean;
  exported_at: EpochMilliseconds;
} & IdentityExportSectionData;

export type OwnIdentityExportSectionData =
  | { section: "profile"; items: OwnIdentity[] }
  | { section: "company_grants"; items: IdentityExportCompanyGrant[] }
  | { section: "records"; items: IdentityExportRecord[] }
  | { section: "orders"; items: Order[] }
  | { section: "order_credits"; items: OrderCreditSummary[] }
  | { section: "invoices"; items: OrderInvoice[] }
  | { section: "payments"; items: Payment[] }
  | { section: "fulfillments"; items: OwnExportFulfillment[] }
  | { section: "returns"; items: StorefrontReturn[] }
  | { section: "rentals"; items: UserRental[] }
  | { section: "payment_methods"; items: OwnIdentityExportPaymentMethod[] }
  | { section: "carts"; items: Cart[] }
  | { section: "actions"; items: Action[] }
  | { section: "messages"; items: Message[] }
  | { section: "message_suppressions"; items: OwnMessageSuppression[] }
  | { section: "automation_runs"; items: AutomationRun[] }
  | { section: "experiment_sightings"; items: ExperimentSighting[] }
  | { section: "promotion_usages"; items: PromotionUsage[] }
  | { section: "private_media"; items: Media[] }
  | { section: "access_grants"; items: DirectAccessGrantExport[] }
  | { section: "space_access"; items: SpaceAccessExport[] }
  | { section: "subscriptions"; items: Subscription[] }
  | { section: "delegates"; items: IdentityExportDelegate[] }
  | { section: "conversations"; items: OwnIdentityExportConversation[] }
  | { section: "calls"; items: OwnIdentityExportCall[] };

export type OwnIdentityExport = {
  cursor: string | null;
  truncated: boolean;
  exported_at: EpochMilliseconds;
} & OwnIdentityExportSectionData;
