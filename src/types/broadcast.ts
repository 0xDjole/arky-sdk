import type { Days, EpochMilliseconds } from "./time";
import type { SortDirection } from "./common";
import type { EmailContent, PhoneContent } from "./notification";

export type BroadcastMembers =
  | { type: "package"; package_id: string }
  | { type: "package_offering"; package_offering_id: string };

export type BroadcastCondition =
  | { type: "ordered_product"; product_id: string }
  | { type: "booked_service"; booking_service_id: string }
  | { type: "ordered_within"; within: Days }
  | { type: "not_ordered_within"; within: Days };

export type BroadcastAudience =
  | {
      type: "package_members";
      include: BroadcastMembers[];
      exclude: BroadcastMembers[];
      conditions: BroadcastCondition[];
    }
  | { type: "identities"; conditions: BroadcastCondition[] };

export interface BroadcastEmail {
  email_address_id: string;
  from_name: string;
  reply_to_address_id: string;
  email_layout_id: string;
  default_language: string;
  content: Record<string, EmailContent>;
}

export type BroadcastStatus =
  | { type: "draft" }
  | { type: "scheduled"; send_at: EpochMilliseconds }
  | { type: "sending"; started_at: EpochMilliseconds }
  | { type: "sent"; started_at: EpochMilliseconds; recipient_count: number };

export type BroadcastStatusName = BroadcastStatus["type"];

export type BroadcastTypeName = "email" | "phone";

export type BroadcastType =
  | { type: "email"; email: BroadcastEmail; audience: BroadcastAudience; status: BroadcastStatus }
  | { type: "phone"; content: Record<string, PhoneContent>; audience: BroadcastAudience; status: BroadcastStatus };

export type BroadcastTypeRequest =
  | { type: "email"; email: BroadcastEmail; audience: BroadcastAudience }
  | { type: "phone"; content: Record<string, PhoneContent>; audience: BroadcastAudience };

export interface Broadcast {
  id: string;
  tenant_id: string;
  key: string;
  type: BroadcastType;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type BroadcastSummaryType =
  | {
      type: "email";
      email_address_id: string;
      from_name: string;
      reply_to_address_id: string;
      email_layout_id: string;
      audience: BroadcastAudience;
      status: BroadcastStatus;
    }
  | { type: "phone"; audience: BroadcastAudience; status: BroadcastStatus };

export interface BroadcastSummary {
  id: string;
  tenant_id: string;
  key: string;
  type: BroadcastSummaryType;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type BroadcastPreview =
  | { type: "email"; language: string; subject: string; html: string; text: string }
  | { type: "phone"; language: string; content: PhoneContent };

export interface FindBroadcastsBySearchParams {
  tenant_id: string;
  ids?: never;
  type?: BroadcastTypeName;
  query?: string;
  status?: BroadcastStatusName;
  sort_field?: "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface FindBroadcastsByIdsParams {
  tenant_id: string;
  ids: string[];
  type?: never;
  query?: never;
  status?: never;
  sort_field?: never;
  sort_direction?: never;
  limit?: never;
  cursor?: never;
}

export type FindBroadcastsParams = FindBroadcastsBySearchParams | FindBroadcastsByIdsParams;

export interface GetBroadcastParams {
  tenant_id: string;
  id: string;
}

export interface GetBroadcastFieldsParams {
  tenant_id: string;
}

export interface BroadcastWordingFields {
  allowed_fields: string[];
  list_fields: string[];
}

export interface BroadcastFields {
  email: BroadcastWordingFields;
  phone: BroadcastWordingFields;
}

export interface CreateBroadcastParams {
  tenant_id: string;
  id: string;
  key: string;
  type: BroadcastTypeRequest;
}

export interface UpdateBroadcastParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key?: string;
  type?: BroadcastTypeRequest;
}

export interface DeleteBroadcastParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface ScheduleBroadcastParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  send_at: EpochMilliseconds;
}

export interface UnscheduleBroadcastParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface SendBroadcastParams {
  tenant_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface PreviewBroadcastParams {
  tenant_id: string;
  id: string;
  language: string;
}

export interface SendBroadcastTestParams {
  tenant_id: string;
  id: string;
  outgoing_message_id: string;
  language: string;
}

export type BroadcastUnsubscribeResult = "unsubscribed";

export interface BroadcastUnsubscribeResponse {
  result: BroadcastUnsubscribeResult;
}

export interface UnsubscribeBroadcastParams {
  token: string;
}
