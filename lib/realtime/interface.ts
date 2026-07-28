/**
 * Transport-agnostic realtime contracts.
 * Swap Supabase Broadcast/Presence for Ably (or others) by implementing these interfaces.
 */

export type Unsubscribe = () => void;

export type PresenceMeta = Record<string, unknown> & {
  userId?: string;
  nickname?: string;
  role?: "host" | "viewer" | "guest";
};

export type PresenceState = Record<string, PresenceMeta[]>;

export type BroadcastHandler<TPayload> = (payload: TPayload, meta: {
  event: string;
}) => void;

export type ChannelStatus =
  | "idle"
  | "subscribing"
  | "subscribed"
  | "closed"
  | "error";

export interface RealtimeChannel {
  readonly name: string;
  readonly status: ChannelStatus;

  subscribe(): Promise<void>;
  unsubscribe(): Promise<void>;

  broadcast<TPayload extends object>(
    event: string,
    payload: TPayload,
  ): Promise<void>;

  onBroadcast<TPayload extends object>(
    event: string,
    handler: BroadcastHandler<TPayload>,
  ): Unsubscribe;

  track(state: PresenceMeta): Promise<void>;
  untrack(): Promise<void>;

  onPresenceSync(handler: (state: PresenceState) => void): Unsubscribe;
  onPresenceJoin(
    handler: (key: string, current: PresenceState, joined: PresenceMeta) => void,
  ): Unsubscribe;
  onPresenceLeave(
    handler: (key: string, current: PresenceState, left: PresenceMeta) => void,
  ): Unsubscribe;

  getPresenceState(): PresenceState;
  getViewerCount(): number;
}

export interface RealtimeClient {
  channel(name: string): RealtimeChannel;
  removeChannel(channel: RealtimeChannel): Promise<void>;
  disconnect(): Promise<void>;
}

/** Canonical live-room event names (shared by host + viewer). */
export const LiveEvents = {
  ChatMessage: "chat:message",
  HeartBatch: "heart:batch",
  QuestionNew: "question:new",
  QuestionPin: "question:pin",
  BannerUpdate: "banner:update",
  BroadcastStatus: "broadcast:status",
  VoiceRequest: "voice:request",
  VoiceDecision: "voice:decision",
  VoiceState: "voice:state",
} as const;

export type LiveEventName = (typeof LiveEvents)[keyof typeof LiveEvents];

export type ChatBroadcastPayload = {
  id: string;
  broadcastId: string;
  userId: string;
  nickname: string;
  avatarUrl?: string | null;
  content: string;
  type: "chat" | "question";
  createdAt: string;
  clientId?: string;
};

export type HeartBatchPayload = {
  broadcastId: string;
  userId: string;
  nickname?: string;
  count: number;
  total?: number;
  at: string;
};

export type BannerUpdatePayload = {
  broadcastId: string;
  productId: string | null;
  product?: {
    id: string;
    name: string;
    price: number;
    stock: number;
    thumbnailUrl: string | null;
  } | null;
};

export type BroadcastStatusPayload = {
  broadcastId: string;
  status: "idle" | "live" | "ended";
  startedAt?: string | null;
  endedAt?: string | null;
};

export type QuestionPinPayload = {
  broadcastId: string;
  messageId: string | null;
  content?: string | null;
  nickname?: string | null;
};

export type VoiceRequestPayload = {
  broadcastId: string;
  userId: string;
  nickname: string;
  requestId: string;
};

export type VoiceDecisionPayload = {
  broadcastId: string;
  userId: string;
  requestId: string;
  decision: "approved" | "rejected" | "ended" | "kicked";
};
