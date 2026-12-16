import type { EpochMilliseconds } from "../types/time";
import type {
  LiveAuthCredentials,
  LiveClientFrame,
  LiveEvent,
  LiveServerFrame,
  LiveStatus,
  LiveSubscribeOptions,
  LiveSubscribeParams,
  LiveTopic,
} from "../types/live";

const CLOSE_GRACE_MS = 500;
const BATCH_WINDOW_MS = 25;
const DEBOUNCE_WINDOW_MS = 30;
const RECONNECT_MIN_MS = 250;
const RECONNECT_MAX_MS = 5000;
const MAX_TOPICS_PER_SOCKET = 128;

export interface LiveWebSocket {
  readonly readyState: number;
  onopen: ((event: unknown) => void) | null;
  onclose: ((event: unknown) => void) | null;
  onerror: ((event: unknown) => void) | null;
  onmessage: ((event: { data?: unknown }) => void) | null;
  send(data: string): void;
  close(code?: number, reason?: string): void;
}

export type LiveWebSocketFactory = (url: string) => LiveWebSocket;

export interface LiveSocketMultiplexerConfig {
  apiUrl: string;
  getAuth: () => LiveAuthCredentials;
  createWebSocket?: LiveWebSocketFactory;
  webSocketKey?: object;
  closeGraceMs?: number;
  batchWindowMs?: number;
  debounceWindowMs?: number;
  reconnectMinMs?: number;
  reconnectMaxMs?: number;
  maxTopics?: number;
  random?: () => number;
}

interface SubscriberEntry {
  topics: Map<string, LiveTopic>;
  onEvent: (event: LiveEvent) => void;
  onStatus?: (status: LiveStatus) => void;
  pendingEvents: Map<string, { topic: LiveTopic; updated_at: EpochMilliseconds }>;
  pendingResync: boolean;
}

const defaultSocketKey = {};
const tabPools = new WeakMap<object, Map<string, SpaceChannel>>();

export function liveTopicKey(topic: LiveTopic): string {
  switch (topic.type) {
    case "index":
      return `index:${topic.index}`;
    case "indexes":
    case "broadcasts":
    case "outgoing_deliveries":
      return topic.type;
    default:
      return `${topic.type}:${topic.id}`;
  }
}

export function buildLiveSocketUrl(apiUrl: string, spaceId: string): string {
  const trimmed = apiUrl.trim();
  const parsed = new URL(trimmed);
  parsed.protocol = parsed.protocol === "http:" ? "ws:" : "wss:";
  parsed.search = "";
  parsed.hash = "";
  const basePath = parsed.pathname.replace(/\/+$/, "");
  parsed.pathname = `${basePath}/v1/tenants/${encodeURIComponent(spaceId)}/live`;
  return parsed.toString();
}

function cleanAuthPayload(credentials: LiveAuthCredentials): LiveClientFrame {
  const frame: LiveClientFrame = { type: "auth" };
  if (typeof credentials.token === "string" && credentials.token.length > 0) {
    frame.token = credentials.token;
  }
  if (typeof credentials.act_as === "string" && credentials.act_as.length > 0) {
    frame.act_as = credentials.act_as;
  }
  if (typeof credentials.cart_token === "string" && credentials.cart_token.length > 0) {
    frame.cart_token = credentials.cart_token;
  }
  if (typeof credentials.order_token === "string" && credentials.order_token.length > 0) {
    frame.order_token = credentials.order_token;
  }
  return frame;
}

function isSocketOpen(socket: LiveWebSocket | null): socket is LiveWebSocket {
  return socket !== null && socket.readyState === 1;
}

function isDocumentHidden(): boolean {
  const doc = typeof globalThis !== "undefined" ? (globalThis as { document?: { visibilityState?: string } }).document : undefined;
  return doc?.visibilityState === "hidden";
}

class SpaceChannel {
  private readonly url: string;
  private readonly pool: Map<string, SpaceChannel>;
  private readonly poolKey: string;
  private getAuth: () => LiveAuthCredentials;
  private readonly createWebSocket: LiveWebSocketFactory;
  private readonly closeGraceMs: number;
  private readonly batchWindowMs: number;
  private readonly debounceWindowMs: number;
  private readonly reconnectMinMs: number;
  private readonly reconnectMaxMs: number;
  private readonly maxTopics: number;
  private readonly random: () => number;

  private readonly subscribers = new Set<SubscriberEntry>();
  private readonly topicRefs = new Map<string, { topic: LiveTopic; count: number }>();
  private readonly serverTopics = new Set<string>();
  private readonly queuedSubscribe = new Map<string, LiveTopic>();
  private readonly queuedUnsubscribe = new Map<string, LiveTopic>();

  private socket: LiveWebSocket | null = null;
  private status: LiveStatus = "closed";
  private ready = false;
  private lastAuthJson = "";
  private reconnectAttempts = 0;
  private hasConnectedOnce = false;
  private disposed = false;

  private closeTimer: ReturnType<typeof setTimeout> | null = null;
  private batchTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private visibilityListener: (() => void) | null = null;

  constructor(
    url: string,
    pool: Map<string, SpaceChannel>,
    poolKey: string,
    config: LiveSocketMultiplexerConfig,
  ) {
    this.url = url;
    this.pool = pool;
    this.poolKey = poolKey;
    this.getAuth = config.getAuth;
    this.createWebSocket =
      config.createWebSocket ??
      ((targetUrl) => {
        const WsCtor = (globalThis as { WebSocket?: new (url: string) => LiveWebSocket }).WebSocket;
        if (!WsCtor) {
          throw new Error("WebSocket is not available in this runtime");
        }
        return new WsCtor(targetUrl);
      });
    this.closeGraceMs = config.closeGraceMs ?? CLOSE_GRACE_MS;
    this.batchWindowMs = config.batchWindowMs ?? BATCH_WINDOW_MS;
    this.debounceWindowMs = config.debounceWindowMs ?? DEBOUNCE_WINDOW_MS;
    this.reconnectMinMs = config.reconnectMinMs ?? RECONNECT_MIN_MS;
    this.reconnectMaxMs = config.reconnectMaxMs ?? RECONNECT_MAX_MS;
    this.maxTopics = config.maxTopics ?? MAX_TOPICS_PER_SOCKET;
    this.random = config.random ?? Math.random;
  }

  updateAuthProvider(getAuth: () => LiveAuthCredentials): void {
    this.getAuth = getAuth;
  }

  subscribe(
    topics: readonly LiveTopic[],
    onEvent: (event: LiveEvent) => void,
    options?: LiveSubscribeOptions,
  ): () => void {
    const uniqueTopics = new Map<string, LiveTopic>();
    for (const topic of topics) {
      uniqueTopics.set(liveTopicKey(topic), topic);
    }
    if (uniqueTopics.size === 0) {
      return () => {};
    }

    if (this.closeTimer !== null) {
      clearTimeout(this.closeTimer);
      this.closeTimer = null;
    }

    const entry: SubscriberEntry = {
      topics: uniqueTopics,
      onEvent,
      onStatus: options?.onStatus,
      pendingEvents: new Map(),
      pendingResync: false,
    };

    const wasEmpty = this.subscribers.size === 0;
    this.subscribers.add(entry);
    this.attachVisibilityListener();

    for (const [key, topic] of uniqueTopics) {
      const existing = this.topicRefs.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        this.topicRefs.set(key, { topic, count: 1 });
        this.queuedUnsubscribe.delete(key);
        if (!this.serverTopics.has(key)) {
          this.queuedSubscribe.set(key, topic);
        }
      }
    }

    if (wasEmpty && this.socket === null && this.reconnectTimer === null) {
      this.openSocket();
    } else if (options?.onStatus) {
      options.onStatus(this.status);
    }

    if (this.ready && (this.queuedSubscribe.size > 0 || this.queuedUnsubscribe.size > 0)) {
      this.scheduleBatchFlush();
    }

    let unsubscribed = false;
    return () => {
      if (unsubscribed) return;
      unsubscribed = true;
      if (!this.subscribers.delete(entry)) return;

      for (const [key, topic] of entry.topics) {
        const ref = this.topicRefs.get(key);
        if (!ref) continue;
        ref.count -= 1;
        if (ref.count <= 0) {
          this.topicRefs.delete(key);
          this.queuedSubscribe.delete(key);
          if (this.serverTopics.has(key)) {
            this.queuedUnsubscribe.set(key, topic);
          }
        }
      }

      if (this.subscribers.size === 0) {
        this.scheduleGraceClose();
      } else if (this.ready && (this.queuedSubscribe.size > 0 || this.queuedUnsubscribe.size > 0)) {
        this.scheduleBatchFlush();
      }
    };
  }

  notifyAuthChange(): void {
    if (!isSocketOpen(this.socket)) return;
    const frame = cleanAuthPayload(this.getAuth());
    const serialized = JSON.stringify(frame);
    if (serialized === this.lastAuthJson) return;
    this.lastAuthJson = serialized;
    this.socket.send(serialized);
  }

  destroy(): void {
    this.disposed = true;
    this.clearAllTimers();
    this.detachVisibilityListener();
    this.subscribers.clear();
    this.topicRefs.clear();
    this.serverTopics.clear();
    this.queuedSubscribe.clear();
    this.queuedUnsubscribe.clear();
    this.closeSocketCleanly();
    this.pool.delete(this.poolKey);
  }

  private setStatus(next: LiveStatus): void {
    if (this.status === next) return;
    this.status = next;
    for (const subscriber of this.subscribers) {
      subscriber.onStatus?.(next);
    }
  }

  private openSocket(): void {
    if (this.disposed || this.subscribers.size === 0) return;
    this.ready = false;
    this.serverTopics.clear();
    this.lastAuthJson = "";
    this.setStatus(this.reconnectAttempts > 0 ? "reconnecting" : "connecting");

    const ws = this.createWebSocket(this.url);
    this.socket = ws;

    ws.onopen = () => {
      if (this.socket !== ws || this.disposed) return;
      const frame = cleanAuthPayload(this.getAuth());
      const serialized = JSON.stringify(frame);
      this.lastAuthJson = serialized;
      ws.send(serialized);
    };

    ws.onmessage = (event) => {
      if (this.socket !== ws || this.disposed) return;
      if (typeof event?.data !== "string") return;
      let parsed: LiveServerFrame;
      try {
        parsed = JSON.parse(event.data) as LiveServerFrame;
      } catch {
        return;
      }
      this.handleFrame(parsed);
    };

    ws.onerror = () => {};

    ws.onclose = () => {
      if (this.socket !== ws) return;
      this.socket = null;
      this.ready = false;
      this.serverTopics.clear();
      this.lastAuthJson = "";
      if (this.batchTimer !== null) {
        clearTimeout(this.batchTimer);
        this.batchTimer = null;
      }
      if (this.disposed || this.subscribers.size === 0) {
        this.setStatus("closed");
        this.pool.delete(this.poolKey);
        return;
      }
      this.scheduleReconnect();
    };
  }

  private handleFrame(frame: LiveServerFrame): void {
    switch (frame.type) {
      case "ready": {
        const isReconnect = this.hasConnectedOnce && this.reconnectAttempts > 0;
        this.hasConnectedOnce = true;
        this.reconnectAttempts = 0;
        this.ready = true;
        this.setStatus("ready");
        this.queuedUnsubscribe.clear();
        this.queuedSubscribe.clear();
        for (const [key, ref] of this.topicRefs) {
          this.queuedSubscribe.set(key, ref.topic);
        }
        this.flushTopicBatch();
        if (isReconnect) {
          this.queueResync();
        }
        return;
      }
      case "subscribed": {
        for (const topic of frame.topics) {
          const key = liveTopicKey(topic);
          if (this.topicRefs.has(key)) {
            this.serverTopics.add(key);
          }
        }
        return;
      }
      case "refused": {
        const key = liveTopicKey(frame.topic);
        this.serverTopics.delete(key);
        this.queuedSubscribe.delete(key);
        for (const subscriber of this.subscribers) {
          if (subscriber.topics.has(key)) {
            subscriber.onEvent({ type: "refused", topic: frame.topic, code: frame.code });
          }
        }
        return;
      }
      case "event": {
        const key = liveTopicKey(frame.topic);
        let queued = false;
        for (const subscriber of this.subscribers) {
          if (subscriber.topics.has(key)) {
            subscriber.pendingEvents.set(key, {
              topic: frame.topic,
              updated_at: frame.updated_at,
            });
            queued = true;
          }
        }
        if (queued) {
          this.scheduleDelivery();
        }
        return;
      }
      case "resync": {
        this.queueResync();
        return;
      }
    }
  }

  private queueResync(): void {
    if (this.subscribers.size === 0) return;
    for (const subscriber of this.subscribers) {
      subscriber.pendingResync = true;
    }
    this.scheduleDelivery();
  }

  private scheduleBatchFlush(): void {
    if (this.batchTimer !== null || this.disposed) return;
    this.batchTimer = setTimeout(() => {
      this.batchTimer = null;
      this.flushTopicBatch();
    }, this.batchWindowMs);
  }

  private flushTopicBatch(): void {
    if (!this.ready || !isSocketOpen(this.socket) || this.disposed) return;

    if (this.queuedUnsubscribe.size > 0) {
      const toRemove: LiveTopic[] = [];
      for (const [key, topic] of this.queuedUnsubscribe) {
        this.serverTopics.delete(key);
        toRemove.push(topic);
      }
      this.queuedUnsubscribe.clear();
      this.sendChunked("unsubscribe", toRemove);
    }

    if (this.queuedSubscribe.size > 0) {
      const entries = [...this.queuedSubscribe.entries()];
      this.queuedSubscribe.clear();
      const accepted: LiveTopic[] = [];
      for (const [key, topic] of entries) {
        if (!this.topicRefs.has(key) || this.serverTopics.has(key)) continue;
        if (this.serverTopics.size >= this.maxTopics) {
          for (const subscriber of this.subscribers) {
            if (subscriber.topics.has(key)) {
              subscriber.onEvent({ type: "refused", topic, code: "LIVE.TOPIC_LIMIT" });
            }
          }
          continue;
        }
        this.serverTopics.add(key);
        accepted.push(topic);
      }
      if (accepted.length > 0) {
        this.sendChunked("subscribe", accepted);
      }
    }
  }

  private sendChunked(type: "subscribe" | "unsubscribe", topics: LiveTopic[]): void {
    if (!isSocketOpen(this.socket)) return;
    const chunkSize = Math.max(1, this.maxTopics);
    for (let i = 0; i < topics.length; i += chunkSize) {
      const chunk = topics.slice(i, i + chunkSize);
      const frame: LiveClientFrame = { type, topics: chunk };
      this.socket.send(JSON.stringify(frame));
    }
  }

  private scheduleDelivery(): void {
    if (isDocumentHidden() || this.debounceTimer !== null || this.disposed) return;
    this.debounceTimer = setTimeout(() => {
      this.debounceTimer = null;
      this.flushPendingDeliveries();
    }, this.debounceWindowMs);
  }

  private flushPendingDeliveries(): void {
    if (isDocumentHidden() || this.disposed) return;
    for (const subscriber of [...this.subscribers]) {
      const resync = subscriber.pendingResync;
      const events = [...subscriber.pendingEvents.values()];
      subscriber.pendingResync = false;
      subscriber.pendingEvents.clear();
      if (resync) {
        subscriber.onEvent({ type: "resync" });
        continue;
      }
      for (const event of events) {
        subscriber.onEvent({ type: "event", topic: event.topic, updated_at: event.updated_at });
      }
    }
  }

  private scheduleGraceClose(): void {
    if (this.closeTimer !== null) {
      clearTimeout(this.closeTimer);
    }
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.closeTimer = setTimeout(() => {
      this.closeTimer = null;
      if (this.subscribers.size > 0) return;
      this.detachVisibilityListener();
      this.clearPendingOperationTimers();
      this.closeSocketCleanly();
      this.setStatus("closed");
      this.pool.delete(this.poolKey);
    }, this.closeGraceMs);
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer !== null || this.disposed) return;
    this.setStatus("reconnecting");
    const exponential = Math.min(this.reconnectMaxMs, this.reconnectMinMs * 2 ** this.reconnectAttempts);
    this.reconnectAttempts += 1;
    const jittered = Math.round(exponential * (0.75 + 0.5 * this.random()));
    const delay = Math.min(this.reconnectMaxMs, Math.max(this.reconnectMinMs, jittered));
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (this.subscribers.size === 0 || this.disposed) return;
      this.openSocket();
    }, delay);
  }

  private closeSocketCleanly(): void {
    const ws = this.socket;
    this.socket = null;
    this.ready = false;
    this.serverTopics.clear();
    this.lastAuthJson = "";
    if (!ws) return;
    ws.onopen = null;
    ws.onmessage = null;
    ws.onerror = null;
    ws.onclose = null;
    if (ws.readyState === 0 || ws.readyState === 1) {
      ws.close(1000, "closed");
    }
  }

  private clearPendingOperationTimers(): void {
    if (this.batchTimer !== null) {
      clearTimeout(this.batchTimer);
      this.batchTimer = null;
    }
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.debounceTimer !== null) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
  }

  private clearAllTimers(): void {
    if (this.closeTimer !== null) {
      clearTimeout(this.closeTimer);
      this.closeTimer = null;
    }
    this.clearPendingOperationTimers();
  }

  private attachVisibilityListener(): void {
    if (this.visibilityListener !== null) return;
    const doc = typeof globalThis !== "undefined"
      ? (globalThis as {
          document?: {
            visibilityState?: string;
            addEventListener?: (type: string, listener: () => void) => void;
            removeEventListener?: (type: string, listener: () => void) => void;
          };
        }).document
      : undefined;
    if (!doc?.addEventListener) return;
    this.visibilityListener = () => {
      if (!isDocumentHidden()) {
        this.flushPendingDeliveries();
      }
    };
    doc.addEventListener("visibilitychange", this.visibilityListener);
  }

  private detachVisibilityListener(): void {
    if (this.visibilityListener === null) return;
    const doc = typeof globalThis !== "undefined"
      ? (globalThis as {
          document?: {
            removeEventListener?: (type: string, listener: () => void) => void;
          };
        }).document
      : undefined;
    doc?.removeEventListener?.("visibilitychange", this.visibilityListener);
    this.visibilityListener = null;
  }
}

export class LiveSocketMultiplexer {
  private readonly config: LiveSocketMultiplexerConfig;
  private readonly pool: Map<string, SpaceChannel>;
  private readonly localChannels = new Set<SpaceChannel>();

  constructor(config: LiveSocketMultiplexerConfig) {
    this.config = config;
    const key =
      config.webSocketKey ??
      (config.createWebSocket
        ? config
        : ((globalThis as { WebSocket?: object }).WebSocket ?? defaultSocketKey));
    let existingPool = tabPools.get(key);
    if (!existingPool) {
      existingPool = new Map();
      tabPools.set(key, existingPool);
    }
    this.pool = existingPool;
  }

  subscribe(params: LiveSubscribeParams, options?: LiveSubscribeOptions): () => void {
    if (!params.space_id || !params.space_id.trim()) {
      throw new TypeError("Subscribing to live updates requires a space_id");
    }
    const url = buildLiveSocketUrl(this.config.apiUrl, params.space_id);
    let channel = this.pool.get(url);
    if (!channel) {
      channel = new SpaceChannel(url, this.pool, url, this.config);
      this.pool.set(url, channel);
    } else {
      channel.updateAuthProvider(this.config.getAuth);
    }
    this.localChannels.add(channel);
    return channel.subscribe(params.topics, params.onEvent, {
      onStatus: options?.onStatus ?? params.onStatus,
      immediate: options?.immediate,
    });
  }

  notifyAuthChange(): void {
    for (const channel of this.localChannels) {
      channel.notifyAuthChange();
    }
  }

  destroy(): void {
    for (const channel of [...this.localChannels]) {
      channel.destroy();
    }
    this.localChannels.clear();
  }
}
