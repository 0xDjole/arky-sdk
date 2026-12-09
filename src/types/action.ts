import type { CalendarDate, CalendarMonth, EpochMilliseconds } from "./time";
import type { Actor } from "./common";

export type ActionOrigin =
  | { type: "client"; session_id: string }
  | { type: "tenant"; actor: Actor }
  | { type: "arky" };

export type ActionType =
  | { type: "custom"; key: string; data: Record<string, unknown> }
  | { type: "cart_item_added"; cart_id: string }
  | { type: "cart_item_removed"; cart_id: string }
  | { type: "order_placed"; order_id: string }
  | { type: "booking_placed"; order_id: string; order_booking_line_item_id: string; booking_service_id: string }
  | { type: "form_submitted"; form_id: string; submission_id: string }
  | { type: "support_conversation_started"; conversation_id: string }
  | { type: "support_conversation_escalated"; conversation_id: string }
  | { type: "support_conversation_resolved"; conversation_id: string }
  | { type: "package_member_activated"; package_id: string }
  | { type: "package_member_cancelled"; package_id: string }
  | { type: "package_member_switched"; from_package_id: string; to_package_id: string };

export const TYPED_ACTION_KEYS = [
  "cart_item_added",
  "cart_item_removed",
  "order_placed",
  "booking_placed",
  "form_submitted",
  "support_conversation_started",
  "support_conversation_escalated",
  "support_conversation_resolved",
  "package_member_activated",
  "package_member_cancelled",
  "package_member_switched",
] as const;

export interface Action {
  id: string;
  tenant_id: string;
  identity_id: string;
  origin: ActionOrigin;
  type: ActionType;
  occurred_at: EpochMilliseconds;
}

export interface FindActionsParams {
  tenant_id: string;
  identity_id?: string;
  limit?: number;
  cursor?: string | null;
}

export interface TrackActionParams {
  tenant_id: string;
  id?: string;
  key: string;
  data?: Record<string, unknown>;
}

export interface FindActionKeysParams {
  tenant_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface ActionKeys {
  built_in: string[];
  custom: string[];
  cursor: string | null;
}

export interface GetActionAnalyticsParams {
  tenant_id: string;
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
  tenant_id: string;
  from: CalendarDate;
  to: CalendarDate;
  page_views: ActionSeries;
  actions: ActionKeySeries[];
}
