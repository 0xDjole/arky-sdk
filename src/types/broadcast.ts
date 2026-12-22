import type { Days, EpochMilliseconds } from "./time";
import type { SortDirection } from "./common";
import type { EmailContent, PhoneContent } from "./notification";

export type MessageBroadcastTarget =
  | { type: "access"; access_id: string }
  | { type: "access_offering"; offering_id: string };

export type MessageBroadcastCondition =
  | { type: "ordered_product"; product_id: string }
  | { type: "booked_service"; booking_service_id: string }
  | { type: "ordered_within"; within: Days; timezone: string }
  | { type: "not_ordered_within"; within: Days; timezone: string };

export type MessageBroadcastAudience =
  | {
      type: "subscribers";
      include: MessageBroadcastTarget[];
      exclude: MessageBroadcastTarget[];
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

export interface FindMessageBroadcastsBySearchParams {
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

export interface FindMessageBroadcastsByIdsParams {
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

export type FindMessageBroadcastsParams = FindMessageBroadcastsBySearchParams | FindMessageBroadcastsByIdsParams;

export interface MessageBroadcastFindParams extends Omit<FindMessageBroadcastsBySearchParams, "ids"> {
  index: string;
  ids?: string[];
}

export interface GetMessageBroadcastParams {
  space_id: string;
  id: string;
}

export interface GetMessageBroadcastFieldsParams {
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

export interface CreateMessageBroadcastParams {
  space_id: string;
  id: string;
  key: string;
  type: MessageBroadcastTypeRequest;
}

export interface UpdateMessageBroadcastParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key?: string;
  type?: MessageBroadcastTypeRequest;
}

export interface DeleteMessageBroadcastParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface ScheduleMessageBroadcastParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  send_at: EpochMilliseconds;
}

export interface UnscheduleMessageBroadcastParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface SendMessageBroadcastParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface PreviewMessageBroadcastParams {
  space_id: string;
  id: string;
  language: string;
}

export interface SendMessageBroadcastTestParams {
  space_id: string;
  id: string;
  outgoing_message_id: string;
  language: string;
}

export type MessageBroadcastUnsubscribeResult = "unsubscribed";

export interface MessageBroadcastUnsubscribeResponse {
  result: MessageBroadcastUnsubscribeResult;
}

export interface UnsubscribeMessageBroadcastParams {
  token: string;
}
