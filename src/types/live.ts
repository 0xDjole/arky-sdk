import type { EpochMilliseconds } from "./time";

export type LiveTopic =
  | { type: "product"; id: string }
  | { type: "booking_service"; id: string }
  | { type: "booking_resource"; id: string }
  | { type: "order"; id: string }
  | { type: "cart"; id: string }
  | { type: "conversation"; id: string }
  | { type: "record"; id: string }
  | { type: "collection"; id: string }
  | { type: "index"; index: string }
  | { type: "indexes" };

export interface LiveSubscribeItem {
  topic: LiveTopic;
  token?: string;
}

export type LiveSubscribeInput = LiveTopic | LiveSubscribeItem;

export interface LiveAuthCredentials {
  token?: string;
  act_as?: string;
}

export type LiveClientFrame =
  | ({ type: "auth" } & LiveAuthCredentials)
  | { type: "subscribe"; topics: LiveSubscribeItem[] }
  | { type: "unsubscribe"; topics: LiveTopic[] };

export type LiveServerFrame =
  | { type: "ready" }
  | { type: "subscribed"; topics: LiveTopic[] }
  | { type: "refused"; topic: LiveTopic; code: string }
  | { type: "event"; topic: LiveTopic; updated_at: EpochMilliseconds }
  | { type: "resync" };

export type LiveStatus = "connecting" | "ready" | "reconnecting" | "closed";

export type LiveEvent =
  | { type: "event"; topic: LiveTopic; updated_at: EpochMilliseconds }
  | { type: "resync" }
  | { type: "refused"; topic: LiveTopic; code: string };

export interface LiveSubscribeOptions {
  onStatus?: (status: LiveStatus) => void;
}

export interface LiveSubscribeParams extends LiveSubscribeOptions {
  space_id: string;
  topics: readonly LiveSubscribeInput[];
  onEvent: (event: LiveEvent) => void;
}
