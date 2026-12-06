import type { CalendarDate, EpochMilliseconds } from "./time";
import type { Actor, EmailContact, PostalAddress, PostalAddressInput, SortDirection, TimeRange } from "./common";
import type { Block, BlockQuery } from "./block";
import type { ApiErrorResponse } from "./apiError";
import type { CategoryEntry, Entry, MediaImageSize, PrivateFileLink } from "./content";
import type { FormSubmission, FormSubmissionFileLink } from "./forms";
import type { OrderBookingItem, StorefrontOrderBookingLineStatus } from "./order";
import type { CallRecordingLink, Conversation, ConversationAttachmentLink, ConversationMessage } from "./support";
import type { PermissionAction } from "./permission";
import type { ChallengeChannel, ProvedChannel, RecoveryAction, Session } from "./session";
import type { IdentityRolesStatus } from "./tenantRole";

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

export type IdentityKey = { type: "none" } | { type: "key"; key: string };

export type IdentityType =
  | { type: "platform" }
  | { type: "tenant"; tenant_id: string; addresses: IdentityAddress[]; categories: CategoryEntry[] };

export type IdentityTypeName = IdentityType["type"];

export type IdentityStatus =
  | { type: "active" }
  | { type: "suspended"; at: EpochMilliseconds }
  | { type: "deleting" }
  | { type: "erased"; at: EpochMilliseconds };

export type IdentityStatusDetail =
  | { type: "active" }
  | { type: "suspended"; actor: Actor; at: EpochMilliseconds; reason: string }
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

export type IdentityBirthDate =
  | { type: "none" }
  | { type: "declared"; date: CalendarDate }
  | { type: "verified"; date: CalendarDate; at: EpochMilliseconds };

export interface Identity {
  id: string;
  key: IdentityKey;
  type: IdentityType;
  status: IdentityStatus;
  channels: IdentityChannel[];
  pin: IdentityPin;
  birth_date: IdentityBirthDate;
  blocks: Block[];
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
  has_cart: boolean;
  has_user_action: boolean;
  has_order: boolean;
  latest_order_contact: IdentityOrderContact | null;
}

export type OwnIdentity = Omit<Identity, "status">;

export interface StorefrontMe {
  user: OwnIdentity;
  session: Session;
}

export type SuppressionTypeName =
  | "email_unsubscribe"
  | "email_block"
  | "email_hard_bounce"
  | "email_complaint"
  | "phone_unsubscribe"
  | "phone_block"
  | "phone_opt_out";

export type UnsubscribeCause =
  | { type: "storefront"; session_id: string }
  | { type: "unsubscribe_link"; broadcast_id: string }
  | { type: "manual"; actor: Actor; note: string };

export type UnsubscribeRelease =
  | { type: "storefront"; session_id: string }
  | { type: "manual"; actor: Actor; note: string };

export type UnsubscribeStatus =
  | { type: "active"; cause: UnsubscribeCause; at: EpochMilliseconds }
  | { type: "released"; release: UnsubscribeRelease; at: EpochMilliseconds };

export type ManualSuppressionStatus =
  | { type: "active"; actor: Actor; note: string; at: EpochMilliseconds }
  | { type: "released"; actor: Actor; note: string; at: EpochMilliseconds };

export type RecordedSuppressionStatus =
  | { type: "active"; at: EpochMilliseconds }
  | { type: "released"; actor: Actor; note: string; at: EpochMilliseconds };

export type SuppressionType =
  | { type: "email_unsubscribe"; email: string; status: UnsubscribeStatus }
  | { type: "email_block"; email: string; status: ManualSuppressionStatus }
  | { type: "email_hard_bounce"; email: string; status: RecordedSuppressionStatus }
  | { type: "email_complaint"; email: string; status: RecordedSuppressionStatus }
  | { type: "phone_unsubscribe"; number: string; status: RecordedSuppressionStatus }
  | { type: "phone_block"; number: string; status: ManualSuppressionStatus }
  | { type: "phone_opt_out"; number: string; status: RecordedSuppressionStatus };

export type SuppressionStatusName = "active" | "released";

export interface Suppression {
  id: string;
  tenant_id: string;
  type: SuppressionType;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface CreateIdentityParams {
  tenant_id: string;
  id: string;
  blocks: Block[];
  categories?: CategoryEntry[];
  channels?: ChallengeChannel[];
}

export interface UpdateIdentityParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  blocks?: Block[];
  categories?: CategoryEntry[];
  addresses?: IdentityAddressInput[];
}

export interface GetIdentityParams {
  tenant_id: string;
  id: string;
}

export interface EraseIdentityParams { tenant_id: string; id: string; expected_updated_at: EpochMilliseconds }

export interface MergeIdentityParams {
  tenant_id: string;
  id: string;
  source_identity_id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface BlockTenantIdentityParams {
  tenant_id: string;
  identity_id: string;
  reason: string;
}

export interface UnblockTenantIdentityParams {
  tenant_id: string;
  identity_id: string;
}

export interface GetIdentityFileParams {
  tenant_id: string;
  identity_id: string;
  media_id: string;
  variant: MediaImageSize;
}

export interface GetOwnIdentityFileParams {
  media_id: string;
  variant: MediaImageSize;
}

export interface StartIdentityRecoveryParams {
  tenant_id: string;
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
  tenant_id: string;
  session_id: string;
  code: string;
}

export interface IdentityRecoveryCompleted {
  recovery_id: string;
  identity_id: string;
}

export interface IdentityBooking {
  tenant_id: string;
  order_id: string;
  order_booking_line_item_id: string;
  total_interval: TimeRange;
  interval: TimeRange;
  status: StorefrontOrderBookingLineStatus;
}

export interface FindOwnBookingsParams {
  from?: EpochMilliseconds;
  to?: EpochMilliseconds;
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export type IdentityBlockAbsence = { type: "absent"; key: string };

export type IdentityBlockFilter = IdentityBlockAbsence | BlockQuery;

export type IdentitySearchType = "anonymous" | "verified";

export interface FindIdentitiesBySearchParams {
  tenant_id: string;
  type?: IdentitySearchType;
  ids?: never;
  query?: string;
  filters?: IdentityBlockFilter[];
  profile_filters?: (IdentityBlockAbsence | Extract<BlockQuery, { type: "date" }>)[];
  has_user_action?: boolean;
  has_cart?: boolean;
  category_ids?: string[];
  sort_field?: "id" | "email" | "created_at" | "updated_at";
  sort_direction?: SortDirection;
  contact_email?: never;
  contact_number?: never;
  limit?: number;
  cursor?: string | null;
}

export interface FindIdentitiesByIdsParams {
  tenant_id: string;
  ids: string[];
  type?: IdentitySearchType;
  contact_email?: never;
  contact_number?: never;
  query?: never;
  filters?: never;
  profile_filters?: never;
  has_user_action?: never;
  has_cart?: never;
  category_ids?: never;
  sort_field?: never;
  sort_direction?: never;
  limit?: never;
  cursor?: never;
}

export interface FindIdentitiesByChannelEmailParams {
  tenant_id: string;
  type?: never;
  contact_email: string;
  contact_number?: never;
  ids?: never;
  query?: never;
  filters?: never;
  profile_filters?: never;
  has_user_action?: never;
  has_cart?: never;
  category_ids?: never;
  sort_field?: never;
  sort_direction?: never;
  limit?: number;
  cursor?: string | null;
}

export interface FindIdentitiesByChannelNumberParams {
  tenant_id: string;
  type?: never;
  contact_number: string;
  contact_email?: never;
  ids?: never;
  query?: never;
  filters?: never;
  profile_filters?: never;
  has_user_action?: never;
  has_cart?: never;
  category_ids?: never;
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
  blocks: Block[];
  phone?: string;
  email?: string;
  language?: string;
  birth_date?: CalendarDate;
  categories?: CategoryEntry[];
}

export interface ImportIdentitiesParams {
  tenant_id: string;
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
  tenant_id: string;
  identity_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface RevokeIdentitySessionParams {
  tenant_id: string;
  identity_id: string;
  session_id: string;
}

export interface RevokeAllIdentitySessionsParams {
  tenant_id: string;
  identity_id: string;
}

export interface FindSuppressionsParams {
  tenant_id: string;
  query?: string;
  type?: SuppressionTypeName;
  status?: SuppressionStatusName;
  limit?: number;
  cursor?: string | null;
}

export interface GetSuppressionParams {
  tenant_id: string;
  id: string;
}

export interface ActivateEmailSuppressionParams {
  tenant_id: string;
  id: string;
  email: string;
  note: string;
  expected_updated_at?: EpochMilliseconds;
}

export interface ActivatePhoneSuppressionParams {
  tenant_id: string;
  id: string;
  number: string;
  note: string;
  expected_updated_at?: EpochMilliseconds;
}

export interface ReleaseSuppressionParams {
  tenant_id: string;
  id: string;
  note: string;
  expected_updated_at: EpochMilliseconds;
}

export interface UpdateIdentityMeParams {
  expected_updated_at: EpochMilliseconds;
  blocks?: Block[];
  addresses?: IdentityAddressInput[];
  birth_date?: CalendarDate;
}

export interface UpdateIdentityProfileParams {
  blocks?: Block[];
  birth_date?: CalendarDate;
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

export interface VerifyIdentityBirthDateParams {
  tenant_id: string;
  identity_id: string;
  expected_updated_at: EpochMilliseconds;
  date: CalendarDate;
}

export interface AddIdentityChannelParams {
  tenant_id: string;
  identity_id: string;
  expected_updated_at: EpochMilliseconds;
  channel: ChallengeChannel;
}

export interface RemoveIdentityChannelParams {
  tenant_id: string;
  identity_id: string;
  expected_updated_at: EpochMilliseconds;
  channel: ProvedChannel;
}

export interface ExportIdentityParams {
  tenant_id: string;
  id: string;
}

export type IdentityExportPart =
  | "company_identity_roles"
  | "booking_lines"
  | "entries"
  | "form_submissions"
  | "conversations"
  | "calls";

export type IdentityExportCutReason = "grant" | "size";

export interface IdentityExportCut {
  part: IdentityExportPart;
  reason: IdentityExportCutReason;
}

export interface IdentityExportEntryFile {
  media_id: string;
  link: PrivateFileLink;
}

export interface IdentityExportEntry {
  entry: Omit<Entry, "validation_errors" | "access">;
  files: IdentityExportEntryFile[];
}

export interface IdentityExportFormFile {
  sha256: string;
  link: FormSubmissionFileLink;
}

export interface IdentityExportFormSubmission {
  submission: Omit<FormSubmission, "access">;
  files: IdentityExportFormFile[];
}

export interface IdentityExportAttachment {
  conversation_message_id: string;
  sha256: string;
  link: ConversationAttachmentLink;
}

export interface IdentityExportRecording {
  conversation_message_id: string;
  link: CallRecordingLink;
}

export interface IdentityExportConversation {
  conversation: Conversation;
  messages: ConversationMessage[];
  attachments: IdentityExportAttachment[];
  recordings: IdentityExportRecording[];
}

export interface IdentityExportCompanyIdentityRoles {
  company_id: string;
  company_name: string;
  status: IdentityRolesStatus;
  role_ids: string[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface IdentityExport {
  user: Identity;
  company_identity_roles: IdentityExportCompanyIdentityRoles[];
  booking_lines: OrderBookingItem[];
  entries: IdentityExportEntry[];
  form_submissions: IdentityExportFormSubmission[];
  conversations: IdentityExportConversation[];
  cut: IdentityExportCut[];
  exported_at: EpochMilliseconds;
}
