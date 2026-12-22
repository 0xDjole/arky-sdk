import type { Days, EpochMilliseconds } from "./time";
import type { SortDirection } from "./common";
import type { EmailContent, PhoneContent } from "./notification";

export type MessageBroadcastSubscriptionTarget =
  | { type: "access_offering"; offering_id: string }
  | { type: "access"; access_id: string };

export type MessageBroadcastCondition =
  | { type: "ordered_product"; product_id: string }
  | { type: "booked_service"; booking_service_id: string }
  | { type: "ordered_within"; within: Days; timezone: string }
  | { type: "not_ordered_within"; within: Days; timezone: string };

export type MessageBroadcastAudience =
  | {
      type: "subscribers";
      include: MessageBroadcastSubscriptionTarget[];
      exclude: MessageBroadcastSubscriptionTarget[];
      conditions: MessageBroadcastCondition[];
    }
  | { type: "identities"; conditions: MessageBroadcastCondition[] };

export interface MessageBroadcastEmail {
  sender_provider_id: string;
  from_name: string;
  reply_to_provider_id: string;
  default_language: string;
  content: Record<string, EmailContent>;
}

export type MessageBroadcastStatus =
  | { type: "draft" }
  | { type: "scheduled"; send_at: EpochMilliseconds }
  | { type: "sending"; started_at: EpochMilliseconds }
  | { type: "sent"; started_at: EpochMilliseconds; recipient_count: number };

export type MessageBroadcastStatusName = MessageBroadcastStatus["type"];

export type MessageBroadcastTypeName = "email" | "phone";

export type MessageBroadcastType =
  | ({ type: "email" } & MessageBroadcastEmail)
  | { type: "phone"; default_language: string; content: Record<string, PhoneContent> };

export type MessageBroadcastTypeRequest =
  | { type: "email"; email: MessageBroadcastEmail; audience: MessageBroadcastAudience }
  | { type: "phone"; default_language: string; content: Record<string, PhoneContent>; audience: MessageBroadcastAudience };

export interface MessageBroadcast {
  id: string;
  space_id: string;
  key: string;
  audience: MessageBroadcastAudience;
  status: MessageBroadcastStatus;
  type: MessageBroadcastType;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type MessageBroadcastSummaryType =
  | {
      type: "email";
      sender_provider_id: string;
      from_name: string;
      reply_to_provider_id: string;
    }
  | { type: "phone" };

export interface MessageBroadcastSummary {
  id: string;
  space_id: string;
  key: string;
  audience: MessageBroadcastAudience;
  status: MessageBroadcastStatus;
  type: MessageBroadcastSummaryType;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type MessageBroadcastPreview =
  | { type: "email"; language: string; subject: string; html: string; text: string }
  | { type: "phone"; language: string; content: PhoneContent };

export interface FindBroadcastsBySearchParams {
  space_id: string;
  ids?: never;
  type?: MessageBroadcastTypeName;
  query?: string;
  status?: MessageBroadcastStatusName;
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

export interface MessageBroadcastFindParams extends Omit<FindBroadcastsBySearchParams, "ids"> {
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

export interface MessageBroadcastWordingFields {
  allowed_fields: string[];
  list_fields: string[];
}

export interface MessageBroadcastFields {
  email: MessageBroadcastWordingFields;
  phone: MessageBroadcastWordingFields;
}

export interface CreateBroadcastParams {
  space_id: string;
  id: string;
  key: string;
  type: MessageBroadcastTypeRequest;
}

export interface UpdateBroadcastParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key?: string;
  type?: MessageBroadcastTypeRequest;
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

export type MessageBroadcastUnsubscribeResult = "unsubscribed";

export interface MessageBroadcastUnsubscribeResponse {
  result: MessageBroadcastUnsubscribeResult;
}

export interface UnsubscribeBroadcastParams {
  token: string;
}
