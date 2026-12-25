import type { IdentityScope } from "./session";
import type { EpochMilliseconds } from "./time";
import type { EmailContact, PostalAddress, PostalAddressInput, TimeRange } from "./common";
import type { ApiErrorResponse } from "./apiError";
import type { CollectionRecord, MediaImageSize, PrivateFileLink } from "./content";
import type { OrderBookingItem, OrderBookingStatus } from "./order";
import type {
  CallRecordingLink,
  ClientInboxConversation,
  ClientInboxConversationMessage,
  InboxConversation,
  InboxConversationMediaLink,
  InboxConversationMessage,
} from "./support";
import type { PermissionAction } from "./permission";
import type { ChallengeChannel, ProvedChannel, RecoveryAction } from "./session";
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
  | { type: "suspended"; at: EpochMilliseconds }
  | { type: "deleting" };

export type IdentityStatusDetail =
  | { type: "active" }
  | { type: "suspended"; at: EpochMilliseconds; reason: string }
  | { type: "deleting" };

export type IdentityTypeReview =
  | { type: "visitor" }
  | { type: "person"; status: IdentityStatusDetail }
  | { type: "merging"; into_identity_id: string; at: EpochMilliseconds }
  | { type: "merged"; into_identity_id: string; at: EpochMilliseconds }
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
  | { type: "merged"; into_identity_id: string; at: EpochMilliseconds }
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
  | { type: "incoming"; evidence: IncomingEvidence };

export type MessageSuppressionType =
  | { type: "email_unsubscribe_client"; email: string }
  | { type: "email_unsubscribe_link"; email: string; broadcast_id: string }
  | { type: "email_unsubscribe_space"; email: string; note: string }
  | { type: "email_unsubscribe_released_client"; email: string }
  | { type: "email_unsubscribe_released_space"; email: string; note: string }
  | { type: "email_block"; email: string; note: string }
  | { type: "email_block_released"; email: string; note: string }
  | { type: "email_hard_bounce"; email: string }
  | { type: "email_hard_bounce_released"; email: string; note: string }
  | { type: "email_complaint"; email: string }
  | { type: "email_complaint_released"; email: string; note: string }
  | { type: "phone_block"; number: string; note: string }
  | { type: "phone_block_released"; number: string; note: string }
  | { type: "phone_unsubscribe"; number: string; source: PhoneSuppressionSource }
  | { type: "phone_unsubscribe_released"; number: string; source: PhoneSuppressionSource; note: string }
  | { type: "phone_opt_out"; number: string; source: PhoneSuppressionSource }
  | { type: "phone_opt_out_released"; number: string; source: PhoneSuppressionSource; note: string };

export type MessageSuppressionStatusName = "active" | "released";

export interface MessageSuppression {
  id: string;
  space_id: string;
  type: MessageSuppressionType;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface CreateIdentityParams {
  space_id: string;
  identity_scope?: IdentityScope;
  id: string;
  channels?: ChallengeChannel[];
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
  id: string;
  action: RecoveryAction;
  channel: ChallengeChannel;
}

export interface IdentityRecoveryStarted {
  recovery_id: string;
  session_id: string;
  code_expires_at: EpochMilliseconds;
}

export interface VerifyIdentityRecoveryParams {
  space_id: string;
  session_id: string;
  code: string;
}

export interface IdentityRecoveryCompleted {
  recovery_id: string;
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
  channel: ChallengeChannel;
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

export interface ClientOwnChannelParams extends OwnChannelParams {
  space_id: string;
}

export interface AddIdentityChannelParams {
  space_id: string;
  identity_id: string;
  expected_updated_at: EpochMilliseconds;
  channel: ChallengeChannel;
}

export interface RemoveIdentityChannelParams {
  space_id: string;
  identity_id: string;
  expected_updated_at: EpochMilliseconds;
  channel: ProvedChannel;
}

export interface ExportIdentityParams {
  space_id: string;
  id: string;
}

export type IdentityExportPart =
  | "company_identity_access"
  | "booking_lines"
  | "records"
  | "conversations"
  | "calls";

export type IdentityExportCutReason = "grant" | "size";

export interface IdentityExportCut {
  part: IdentityExportPart;
  reason: IdentityExportCutReason;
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
  conversation: ClientInboxConversation;
  messages: ClientInboxConversationMessage[];
  attachments: IdentityExportAttachment[];
}

export interface IdentityExportCompanyIdentityAccess {
  company_id: string;
  company_name: string;
  locations: CompanyGrantLocations;
  status: CompanyGrantStatus;
  access_ids: string[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface IdentityExport {
  identity: Identity;
  company_identity_access: IdentityExportCompanyIdentityAccess[];
  booking_lines: OrderBookingItem[];
  records: IdentityExportRecord[];
  conversations: IdentityExportConversation[];
  cut: IdentityExportCut[];
  exported_at: EpochMilliseconds;
}

export type OwnIdentityExport = Omit<IdentityExport, "conversations"> & { conversations: OwnIdentityExportConversation[] };
