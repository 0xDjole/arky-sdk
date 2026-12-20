import type { EpochMilliseconds } from "../types/time";
import type {
  LiveAuthCredentials,
  LiveClientFrame,
  LiveEvent,
  LiveServerFrame,
  LiveStatus,
  LiveSubscribeInput,
  LiveSubscribeItem,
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
const WS_CLOSE_UNAUTHORIZED = 4001;

export interface LiveWebSocket {
  readonly readyState: number;
  onopen: ((event: unknown) => void) | null;
  onclose: ((event?: { code?: number; reason?: string }) => void) | null;
  onerror: ((event: unknown) => void) | null;
  onmessage: ((event: { data?: unknown }) => void) | null;
  send(data: string): void;
  close(code?: number, reason?: string): void;
}

export type LiveWebSocketFactory = (url: string) => LiveWebSocket;

export interface LiveSocketMultiplexerConfig {
  apiUrl: string;
  getAuth: () => LiveAuthCredentials;
  onAuthFailure?: (failedToken?: string) => Promise<boolean> | boolean;
  createWebSocket?: LiveWebSocketFactory;
  closeGraceMs?: number;
  batchWindowMs?: number;
  debounceWindowMs?: number;
  reconnectMinMs?: number;
  reconnectMaxMs?: number;
  maxTopics?: number;
  random?: () => number;
}

interface SubscriberEntry {
  topics: Map<string, LiveSubscribeItem>;
  onEvent: (event: LiveEvent) => void;
  onStatus?: (status: LiveStatus) => void;
  pendingEvents: Map<string, { topic: LiveTopic; updated_at: EpochMilliseconds }>;
  pendingResync: boolean;
}

function normalizeSubscribeItem(input: LiveSubscribeInput): LiveSubscribeItem {
  if ("topic" in input) {
    return typeof input.token === "string" && input.token.length > 0
      ? { topic: input.topic, token: input.token }
      : { topic: input.topic };
  }
  return { topic: input };
}

export function liveTopicKey(input: LiveSubscribeInput): string {
  const topic = "topic" in input ? input.topic : input;
  switch (topic.type) {
    case "index":
      return `index:${topic.index}`;
    case "indexes":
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
  private readonly getAuth: () => LiveAuthCredentials;
  private readonly onAuthFailure?: (failedToken?: string) => Promise<boolean> | boolean;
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
  private readonly serverTopicTokens = new Map<string, string | undefined>();
  private readonly refusedTopics = new Set<string>();
  private readonly queuedSubscribe = new Map<string, LiveSubscribeItem>();
  private readonly queuedUnsubscribe = new Map<string, LiveTopic>();

  private socket: LiveWebSocket | null = null;
  private status: LiveStatus = "closed";
  private ready = false;
  private lastAuthJson = "";
  private lastSentToken: string | undefined = undefined;
  private refreshingAuth = false;
  private reconnectAttempts = 0;
  private hasConnectedOnce = false;
  private needsResync = false;
  private disposed = false;

  private closeTimer: ReturnType<typeof setTimeout> | null = null;
  private batchTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private visibilityListener: (() => void) | null = null;
  private onlineListener: (() => void) | null = null;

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
    this.onAuthFailure = config.onAuthFailure;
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

  private effectiveSubscribeItem(key: string): LiveSubscribeItem | undefined {
    const ref = this.topicRefs.get(key);
    if (!ref) return undefined;
    let token: string | undefined;
    for (const subscriber of this.subscribers) {
      const item = subscriber.topics.get(key);
      if (item?.token !== undefined) token = item.token;
    }
    return token !== undefined ? { topic: ref.topic, token } : { topic: ref.topic };
  }

  subscribe(
    topics: readonly LiveSubscribeInput[],
    onEvent: (event: LiveEvent) => void,
    options?: LiveSubscribeOptions,
  ): () => void {
    const uniqueTopics = new Map<string, LiveSubscribeItem>();
    for (const input of topics) {
      const item = normalizeSubscribeItem(input);
      uniqueTopics.set(liveTopicKey(item.topic), item);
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
    this.attachOnlineListener();

    for (const [key, item] of uniqueTopics) {
      const existing = this.topicRefs.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        this.topicRefs.set(key, { topic: item.topic, count: 1 });
      }
      this.queuedUnsubscribe.delete(key);
      const effective = this.effectiveSubscribeItem(key)!;
      const subscribedOnServer = this.serverTopicTokens.has(key);
      const serverToken = this.serverTopicTokens.get(key);
      const rotated = !subscribedOnServer || serverToken !== effective.token;
      if (rotated) {
        this.refusedTopics.delete(key);
        this.queuedSubscribe.set(key, effective);
      }
    }

    if (wasEmpty && this.socket === null && this.reconnectTimer === null && !this.refreshingAuth) {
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

      for (const [key, item] of entry.topics) {
        const ref = this.topicRefs.get(key);
        if (!ref) continue;
        ref.count -= 1;
        if (ref.count <= 0) {
          this.topicRefs.delete(key);
          this.refusedTopics.delete(key);
          this.queuedSubscribe.delete(key);
          if (this.serverTopicTokens.has(key)) {
            this.queuedUnsubscribe.set(key, item.topic);
          }
        } else {
          const effective = this.effectiveSubscribeItem(key);
          if (effective) {
            const subscribedOnServer = this.serverTopicTokens.has(key);
            const serverToken = this.serverTopicTokens.get(key);
            if (!subscribedOnServer || serverToken !== effective.token) {
              this.refusedTopics.delete(key);
              this.queuedSubscribe.set(key, effective);
            }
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
    if (this.disposed) return;
    if (isSocketOpen(this.socket)) {
      const credentials = this.getAuth();
      const frame = cleanAuthPayload(credentials);
      const serialized = JSON.stringify(frame);
      if (serialized === this.lastAuthJson) return;
      this.refusedTopics.clear();
      this.lastAuthJson = serialized;
      this.lastSentToken = credentials.token;
      this.socket.send(serialized);
      return;
    }
    if (this.socket === null && this.subscribers.size > 0 && !this.refreshingAuth) {
      if (this.reconnectTimer !== null) {
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }
      this.reconnectAttempts = 0;
      this.openSocket();
    }
  }

  destroy(): void {
    this.disposed = true;
    this.needsResync = false;
    this.clearAllTimers();
    this.detachVisibilityListener();
    this.detachOnlineListener();
    this.subscribers.clear();
    this.topicRefs.clear();
    this.serverTopicTokens.clear();
    this.refusedTopics.clear();
    this.queuedSubscribe.clear();
    this.queuedUnsubscribe.clear();
    this.closeSocketCleanly();
    this.removeFromPool();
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
    this.serverTopicTokens.clear();
    this.refusedTopics.clear();
    this.queuedUnsubscribe.clear();
    this.lastAuthJson = "";
    this.lastSentToken = undefined;
    this.setStatus(this.reconnectAttempts > 0 || this.needsResync ? "reconnecting" : "connecting");

    const ws = this.createWebSocket(this.url);
    this.socket = ws;

    ws.onopen = () => {
      if (this.socket !== ws || this.disposed) return;
      const credentials = this.getAuth();
      const frame = cleanAuthPayload(credentials);
      const serialized = JSON.stringify(frame);
      this.lastAuthJson = serialized;
      this.lastSentToken = credentials.token;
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

    ws.onclose = (event) => {
      if (this.socket !== ws) return;
      const failedToken = this.lastSentToken;
      this.socket = null;
      this.ready = false;
      if (this.hasConnectedOnce) {
        this.needsResync = true;
      }
      this.serverTopicTokens.clear();
      this.lastAuthJson = "";
      this.lastSentToken = undefined;
      if (this.batchTimer !== null) {
        clearTimeout(this.batchTimer);
        this.batchTimer = null;
      }
      if (this.disposed || this.subscribers.size === 0) {
        this.setStatus("closed");
        this.removeFromPool();
        return;
      }
      if (event?.code === WS_CLOSE_UNAUTHORIZED && this.onAuthFailure && !this.refreshingAuth) {
        this.refreshingAuth = true;
        this.setStatus("reconnecting");
        Promise.resolve(this.onAuthFailure(failedToken))
          .then((recovered) => {
            this.refreshingAuth = false;
            if (this.disposed || this.subscribers.size === 0) {
              this.setStatus("closed");
              this.removeFromPool();
              return;
            }
            if (recovered) {
              this.reconnectAttempts = 0;
              this.openSocket();
              return;
            }
            const nextToken = this.getAuth().token;
            if (nextToken !== failedToken) {
              this.reconnectAttempts = 0;
              this.openSocket();
              return;
            }
            this.setStatus("closed");
          })
          .catch(() => {
            this.refreshingAuth = false;
            if (this.disposed || this.subscribers.size === 0) {
              this.setStatus("closed");
              this.removeFromPool();
              return;
            }
            this.scheduleReconnect();
          });
        return;
      }
      this.scheduleReconnect();
    };
  }

  private handleFrame(frame: LiveServerFrame): void {
    switch (frame.type) {
      case "ready": {
        const isReconnect = this.needsResync;
        this.hasConnectedOnce = true;
        this.needsResync = false;
        this.reconnectAttempts = 0;
        this.ready = true;
        this.setStatus("ready");
        this.queuedSubscribe.clear();
        for (const [key] of this.topicRefs) {
          if (this.refusedTopics.has(key)) continue;
          const effective = this.effectiveSubscribeItem(key);
          if (!effective) continue;
          if (!this.serverTopicTokens.has(key) || this.serverTopicTokens.get(key) !== effective.token) {
            this.queuedSubscribe.set(key, effective);
          }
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
          this.refusedTopics.delete(key);
          if (this.topicRefs.has(key) && !this.serverTopicTokens.has(key)) {
            const effective = this.effectiveSubscribeItem(key);
            this.serverTopicTokens.set(key, effective?.token);
          }
        }
        return;
      }
      case "refused": {
        const key = liveTopicKey(frame.topic);
        this.serverTopicTokens.delete(key);
        this.refusedTopics.add(key);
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
        this.serverTopicTokens.delete(key);
        toRemove.push(topic);
      }
      this.queuedUnsubscribe.clear();
      this.sendUnsubscribeChunked(toRemove);
    }

    if (this.queuedSubscribe.size > 0) {
      const entries = [...this.queuedSubscribe.entries()];
      this.queuedSubscribe.clear();
      const accepted: LiveSubscribeItem[] = [];
      for (const [key, item] of entries) {
        if (!this.topicRefs.has(key)) continue;
        const alreadySubscribed = this.serverTopicTokens.has(key);
        if (alreadySubscribed && this.serverTopicTokens.get(key) === item.token) continue;
        if (!alreadySubscribed && this.serverTopicTokens.size >= this.maxTopics) {
          for (const subscriber of this.subscribers) {
            if (subscriber.topics.has(key)) {
              subscriber.onEvent({ type: "refused", topic: item.topic, code: "LIVE.TOPIC_LIMIT" });
            }
          }
          continue;
        }
        this.serverTopicTokens.set(key, item.token);
        accepted.push(item);
      }
      if (accepted.length > 0) {
        this.sendSubscribeChunked(accepted);
      }
    }
  }

  private sendSubscribeChunked(topics: LiveSubscribeItem[]): void {
    if (!isSocketOpen(this.socket)) return;
    const chunkSize = Math.max(1, this.maxTopics);
    for (let i = 0; i < topics.length; i += chunkSize) {
      const chunk = topics.slice(i, i + chunkSize);
      const frame: LiveClientFrame = { type: "subscribe", topics: chunk };
      this.socket.send(JSON.stringify(frame));
    }
  }

  private sendUnsubscribeChunked(topics: LiveTopic[]): void {
    if (!isSocketOpen(this.socket)) return;
    const chunkSize = Math.max(1, this.maxTopics);
    for (let i = 0; i < topics.length; i += chunkSize) {
      const chunk = topics.slice(i, i + chunkSize);
      const frame: LiveClientFrame = { type: "unsubscribe", topics: chunk };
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
      this.detachOnlineListener();
      this.clearPendingOperationTimers();
      this.closeSocketCleanly();
      this.setStatus("closed");
      this.removeFromPool();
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
    this.serverTopicTokens.clear();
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

  private removeFromPool(): void {
    if (this.pool.get(this.poolKey) === this) {
      this.pool.delete(this.poolKey);
    }
  }

  private attachOnlineListener(): void {
    if (this.onlineListener !== null) return;
    const win = typeof globalThis !== "undefined"
      ? (globalThis as {
          window?: {
            addEventListener?: (type: string, listener: () => void) => void;
            removeEventListener?: (type: string, listener: () => void) => void;
          };
        }).window
      : undefined;
    if (!win?.addEventListener) return;
    this.onlineListener = () => {
      if (this.disposed || this.subscribers.size === 0 || this.socket !== null || this.refreshingAuth) {
        return;
      }
      if (this.reconnectTimer !== null) {
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }
      this.reconnectAttempts = 0;
      this.openSocket();
    };
    win.addEventListener("online", this.onlineListener);
  }

  private detachOnlineListener(): void {
    if (this.onlineListener === null) return;
    const win = typeof globalThis !== "undefined"
      ? (globalThis as {
          window?: {
            removeEventListener?: (type: string, listener: () => void) => void;
          };
        }).window
      : undefined;
    win?.removeEventListener?.("online", this.onlineListener);
    this.onlineListener = null;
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
  private readonly channels = new Map<string, SpaceChannel>();

  constructor(config: LiveSocketMultiplexerConfig) {
    this.config = config;
  }

  subscribe(params: LiveSubscribeParams, options?: LiveSubscribeOptions): () => void {
    if (!params.space_id || !params.space_id.trim()) {
      throw new TypeError("Subscribing to live updates requires a space_id");
    }
    const url = buildLiveSocketUrl(this.config.apiUrl, params.space_id);
    let channel = this.channels.get(url);
    if (!channel) {
      channel = new SpaceChannel(url, this.channels, url, this.config);
      this.channels.set(url, channel);
    }
    return channel.subscribe(params.topics, params.onEvent, {
      onStatus: options?.onStatus ?? params.onStatus,
    });
  }

  notifyAuthChange(): void {
    for (const channel of this.channels.values()) {
      channel.notifyAuthChange();
    }
  }

  destroy(): void {
    for (const channel of [...this.channels.values()]) {
      channel.destroy();
    }
    this.channels.clear();
  }
}
