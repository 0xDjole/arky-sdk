import type { IdentityScope } from "./session";
import type { EpochMilliseconds } from "./time";
import type { EmailContact, PostalAddress, PostalAddressInput, SortDirection, TimeRange } from "./common";
import type { ApiErrorResponse } from "./apiError";
import type { ContentRecord, MediaImageSize, PrivateFileLink, RecordAssignment } from "./content";
import type { FieldQuery } from "./field";
import type { OrderBookingItem, OrderBookingLineStatus } from "./order";
import type { CallRecordingLink, InboxConversation, InboxConversationMediaLink, InboxConversationMessage } from "./support";
import type { PermissionAction } from "./permission";
import type { ChallengeChannel, ProvedChannel, RecoveryAction } from "./session";
import type { StandardSpaceStatus } from "./space";
import type { CompanyGrantLocations, IdentityAccessStatus } from "./access";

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
  | { type: "deleting" }
  | { type: "erased"; at: EpochMilliseconds };

export type IdentityStatusDetail =
  | { type: "active" }
  | { type: "suspended"; at: EpochMilliseconds; reason: string }
  | { type: "deleting" }
  | { type: "erased"; at: EpochMilliseconds };

export interface IdentityStatusReview {
  identity_id: string;
  status: IdentityStatusDetail;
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

export interface Identity {
  id: string;
  space_id: string;
  key: string;
  status: IdentityStatus;
  channels: IdentityChannel[];
  pin: IdentityPin;
  addresses: IdentityAddress[];
  records: RecordAssignment[];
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

export type PhoneSuppressionSource =
  | { type: "manual" }
  | {
      type: "incoming";
      evidence: { key: string; owner_space_id: string; provider_id: string; route_hash: string; immutable_hash: string };
    };

export type MessageSuppressionType =
  | { type: "email_unsubscribe_client"; email: string; session_id: string }
  | { type: "email_unsubscribe_link"; email: string; broadcast_id: string }
  | { type: "email_unsubscribe_space"; email: string; note: string }
  | { type: "email_unsubscribe_released_client"; email: string; session_id: string }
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
  records?: RecordAssignment[];
  channels?: ChallengeChannel[];
}

export interface UpdateIdentityParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  records?: RecordAssignment[];
  addresses?: IdentityAddressInput[];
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
  identity_scope?: IdentityScope;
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
  status: OrderBookingLineStatus;
}

export type IdentitySearchType = "anonymous" | "verified";

export type IdentityFieldFilter = FieldQuery | { type: "absent"; key: string };

export interface FindIdentitiesBySearchParams {
  space_id: string;
  identity_scope?: never;
  type?: IdentitySearchType;
  ids?: never;
  query?: string;
  filters?: IdentityFieldFilter[];
  has_user_action?: boolean;
  has_cart?: boolean;
  record_ids?: string[];
  delegate_identity_id?: string;
  sort_field?: "id" | "email" | "created_at" | "updated_at";
  sort_direction?: SortDirection;
  contact_email?: never;
  contact_number?: never;
  limit?: number;
  cursor?: string | null;
}

export interface FindIdentitiesByIdsParams {
  space_id: string;
  identity_scope?: never;
  ids: string[];
  type?: IdentitySearchType;
  contact_email?: never;
  contact_number?: never;
  query?: never;
  filters?: never;
  has_user_action?: never;
  has_cart?: never;
  record_ids?: never;
  delegate_identity_id?: never;
  sort_field?: never;
  sort_direction?: never;
  limit?: never;
  cursor?: never;
}

export interface FindIdentitiesByChannelEmailParams {
  space_id: string;
  identity_scope?: IdentityScope;
  type?: never;
  contact_email: string;
  contact_number?: never;
  ids?: never;
  query?: never;
  filters?: never;
  has_user_action?: never;
  has_cart?: never;
  record_ids?: never;
  delegate_identity_id?: never;
  sort_field?: never;
  sort_direction?: never;
  limit?: number;
  cursor?: string | null;
}

export interface FindIdentitiesByChannelNumberParams {
  space_id: string;
  identity_scope?: IdentityScope;
  type?: never;
  contact_number: string;
  contact_email?: never;
  ids?: never;
  query?: never;
  filters?: never;
  has_user_action?: never;
  has_cart?: never;
  record_ids?: never;
  delegate_identity_id?: never;
  sort_field?: never;
  sort_direction?: never;
  limit?: number;
  cursor?: string | null;
}

export type FindIdentitiesParams =
  | FindIdentitiesBySearchParams
  | FindIdentitiesByIdsParams
  | FindIdentitiesByChannelEmailParams
  | FindIdentitiesByChannelNumberParams;

export interface ImportIdentityRow {
  identity_id: string;
  addresses?: IdentityAddressInput[];
  records?: RecordAssignment[];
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

export interface FindSuppressionsParams {
  space_id: string;
  query?: string;
  type?: MessageSuppressionTypeName;
  status?: MessageSuppressionStatusName;
  limit?: number;
  cursor?: string | null;
}

export interface MessageSuppressionFindParams extends FindSuppressionsParams {
  index: string;
}

export interface GetSuppressionParams {
  space_id: string;
  id: string;
}

export interface ActivateEmailSuppressionParams {
  space_id: string;
  id: string;
  email: string;
  note: string;
  expected_updated_at?: EpochMilliseconds;
}

export interface ActivatePhoneSuppressionParams {
  space_id: string;
  id: string;
  number: string;
  note: string;
  expected_updated_at?: EpochMilliseconds;
}

export interface ReleaseSuppressionParams {
  space_id: string;
  id: string;
  note: string;
  expected_updated_at: EpochMilliseconds;
}

export interface UpdateIdentityMeParams {
  expected_updated_at: EpochMilliseconds;
  records?: RecordAssignment[];
  addresses?: IdentityAddressInput[];
}

export interface UpdateIdentityProfileParams {
  records?: RecordAssignment[];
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
  record: Omit<ContentRecord, "validation_errors" | "access">;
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

export interface IdentityExportCompanyIdentityAccess {
  company_id: string;
  company_name: string;
  locations: CompanyGrantLocations;
  status: IdentityAccessStatus;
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
