import type { Days, EpochMilliseconds } from "./time";
import type { SortDirection } from "./common";
import type { EmailContent, PhoneContent } from "./notification";

export type BroadcastSubscriptionTarget =
  | { type: "access_offering"; offering_id: string }
  | { type: "access"; access_id: string };

export type BroadcastCondition =
  | { type: "ordered_product"; product_id: string }
  | { type: "booked_service"; booking_service_id: string }
  | { type: "ordered_within"; within: Days }
  | { type: "not_ordered_within"; within: Days };

export type BroadcastAudience =
  | {
      type: "subscribers";
      include: BroadcastSubscriptionTarget[];
      exclude: BroadcastSubscriptionTarget[];
      conditions: BroadcastCondition[];
    }
  | { type: "identities"; conditions: BroadcastCondition[] };

export interface BroadcastEmail {
  sender_provider_id: string;
  from_name: string;
  reply_to_provider_id: string;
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
  space_id: string;
  key: string;
  type: BroadcastType;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type BroadcastSummaryType =
  | {
      type: "email";
      sender_provider_id: string;
      from_name: string;
      reply_to_provider_id: string;
      audience: BroadcastAudience;
      status: BroadcastStatus;
    }
  | { type: "phone"; audience: BroadcastAudience; status: BroadcastStatus };

export interface BroadcastSummary {
  id: string;
  space_id: string;
  key: string;
  type: BroadcastSummaryType;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type BroadcastPreview =
  | { type: "email"; language: string; subject: string; html: string; text: string }
  | { type: "phone"; language: string; content: PhoneContent };

export interface FindBroadcastsBySearchParams {
  space_id: string;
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
  space_id: string;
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

export interface BroadcastFindParams extends Omit<FindBroadcastsBySearchParams, "ids"> {
  index: string;
  ids?: string[];
}

export interface GetBroadcastParams {
  space_id: string;
  id: string;
}

export interface GetBroadcastFieldsParams {
  space_id: string;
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
  space_id: string;
  id: string;
  key: string;
  type: BroadcastTypeRequest;
}

export interface UpdateBroadcastParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key?: string;
  type?: BroadcastTypeRequest;
}

export interface DeleteBroadcastParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface ScheduleBroadcastParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  send_at: EpochMilliseconds;
}

export interface UnscheduleBroadcastParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface SendBroadcastParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface PreviewBroadcastParams {
  space_id: string;
  id: string;
  language: string;
}

export interface SendBroadcastTestParams {
  space_id: string;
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
