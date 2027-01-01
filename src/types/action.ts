import type { CalendarDate, CalendarMonth, EpochMilliseconds } from "./time";

export type ActionOrigin =
  | { type: "session"; session_id: string }
  | { type: "space" }
  | { type: "platform" };

export type ActionType =
  | { type: "custom"; key: string; data: Record<string, unknown> }
  | { type: "cart_line_added"; cart_id: string }
  | { type: "cart_line_removed"; cart_id: string }
  | { type: "order_placed"; order_id: string }
  | { type: "booking_placed"; order_id: string; order_line_id: string; booking_service_id: string }
  | { type: "record_created"; collection_id: string; record_id: string }
  | { type: "conversation_started"; conversation_id: string }
  | { type: "conversation_waiting_for_space"; conversation_id: string }
  | { type: "conversation_resolved"; conversation_id: string }
  | { type: "subscription_activated"; grant_id: string; access_offering_id: string; access_id: string }
  | { type: "subscription_ended"; grant_id: string; access_offering_id: string; access_id: string }
  | {
      type: "subscription_switched";
      grant_id: string;
      access_offering_id: string;
      from_access_id: string;
      to_access_id: string;
    }
  | { type: "identity_added" };

export const TYPED_ACTION_KEYS = [
  "cart_line_added",
  "cart_line_removed",
  "order_placed",
  "booking_placed",
  "record_created",
  "conversation_started",
  "conversation_waiting_for_space",
  "conversation_resolved",
  "subscription_activated",
  "subscription_ended",
  "subscription_switched",
  "identity_added",
] as const;

export interface Action {
  id: string;
  space_id: string;
  identity_id: string;
  origin: ActionOrigin;
  type: ActionType;
  created_at: EpochMilliseconds;
}

export interface FindActionsParams {
  space_id: string;
  identity_id?: string;
  limit?: number;
  cursor?: string | null;
}

export interface ActionFindParams extends FindActionsParams {
  index: string;
}

export interface TrackActionParams {
  space_id: string;
  id: string;
  key: string;
  data?: Record<string, unknown>;
}

export interface FindActionKeysParams {
  space_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface ActionKeys {
  built_in: string[];
  custom: string[];
  cursor: string | null;
}

export interface GetActionAnalyticsParams {
  space_id: string;
  from: CalendarDate;
  to: CalendarDate;
  keys: string[];
}

export interface ActionDayValue {
  day: CalendarDate;
  value: number;
}

export interface ActionMonthValue {
  month: CalendarMonth;
  value: number;
}

export interface ActionSeries {
  total: number;
  days: ActionDayValue[];
  months: ActionMonthValue[];
}

export interface ActionKeySeries {
  key: string;
  series: ActionSeries;
}

export interface ActionAnalytics {
  space_id: string;
  from: CalendarDate;
  to: CalendarDate;
  page_views: ActionSeries;
  actions: ActionKeySeries[];
}
