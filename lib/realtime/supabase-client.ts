import type { RealtimeChannel as SupabaseRealtimeChannel } from "@supabase/supabase-js";

import type { createClient } from "@/lib/supabase/client";
import type {
  BroadcastHandler,
  ChannelStatus,
  PresenceMeta,
  PresenceState,
  RealtimeChannel,
  Unsubscribe,
} from "@/lib/realtime/interface";

type SupabaseBrowserClient = ReturnType<typeof createClient>;

type BoundHandler = {
  event: string;
  handler: BroadcastHandler<object>;
};

function presenceCount(state: PresenceState): number {
  return Object.values(state).reduce((sum, metas) => sum + metas.length, 0);
}

export class SupabaseBroadcastChannel implements RealtimeChannel {
  readonly name: string;
  status: ChannelStatus = "idle";

  private readonly client: SupabaseBrowserClient;
  private channel: SupabaseRealtimeChannel | null = null;
  private presence: PresenceState = {};
  private readonly broadcastHandlers = new Set<BoundHandler>();
  private subscribePromise: Promise<void> | null = null;
  private wildcardBound = false;

  constructor(client: SupabaseBrowserClient, name: string) {
    this.client = client;
    this.name = name;
  }

  async subscribe(): Promise<void> {
    if (this.status === "subscribed") return;
    if (this.subscribePromise) return this.subscribePromise;

    this.status = "subscribing";
    this.channel = this.client.channel(this.name, {
      config: {
        broadcast: { self: true, ack: false },
        presence: { key: undefined },
      },
    });

    this.bindWildcardBroadcast();

    this.subscribePromise = new Promise<void>((resolve, reject) => {
      if (!this.channel) {
        reject(new Error("Channel missing"));
        return;
      }

      this.channel.subscribe((status, err) => {
        if (status === "SUBSCRIBED") {
          this.status = "subscribed";
          resolve();
          return;
        }
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          this.status = "error";
          this.subscribePromise = null;
          reject(err ?? new Error(`Realtime subscribe failed: ${status}`));
        }
        if (status === "CLOSED") {
          this.status = "closed";
          this.subscribePromise = null;
        }
      });
    });

    return this.subscribePromise;
  }

  async unsubscribe(): Promise<void> {
    this.broadcastHandlers.clear();
    this.wildcardBound = false;
    if (this.channel) {
      await this.client.removeChannel(this.channel);
      this.channel = null;
    }
    this.subscribePromise = null;
    this.status = "closed";
    this.presence = {};
  }

  async broadcast<TPayload extends object>(
    event: string,
    payload: TPayload,
  ): Promise<void> {
    await this.ensureSubscribed();
    const result = await this.channel!.send({
      type: "broadcast",
      event,
      payload,
    });

    if (result !== "ok") {
      throw new Error(`Broadcast failed for event "${event}": ${result}`);
    }
  }

  onBroadcast<TPayload extends object>(
    event: string,
    handler: BroadcastHandler<TPayload>,
  ): Unsubscribe {
    void this.ensureSubscribed();
    const bound: BoundHandler = {
      event,
      handler: handler as BroadcastHandler<object>,
    };
    this.broadcastHandlers.add(bound);
    return () => {
      this.broadcastHandlers.delete(bound);
    };
  }

  async track(state: PresenceMeta): Promise<void> {
    await this.ensureSubscribed();
    const result = await this.channel!.track(state);
    if (result !== "ok") {
      throw new Error(`Presence track failed: ${result}`);
    }
  }

  async untrack(): Promise<void> {
    if (!this.channel) return;
    await this.channel.untrack();
  }

  onPresenceSync(handler: (state: PresenceState) => void): Unsubscribe {
    void this.ensureSubscribed();
    const channel = this.requireChannel();
    const listener = () => {
      this.presence = channel.presenceState() as PresenceState;
      handler(this.presence);
    };
    channel.on("presence", { event: "sync" }, listener);
    return () => undefined;
  }

  onPresenceJoin(
    handler: (key: string, current: PresenceState, joined: PresenceMeta) => void,
  ): Unsubscribe {
    void this.ensureSubscribed();
    const channel = this.requireChannel();
    channel.on("presence", { event: "join" }, ({ key, newPresences }) => {
      this.presence = channel.presenceState() as PresenceState;
      const joined = (newPresences[0] ?? {}) as PresenceMeta;
      handler(key, this.presence, joined);
    });
    return () => undefined;
  }

  onPresenceLeave(
    handler: (key: string, current: PresenceState, left: PresenceMeta) => void,
  ): Unsubscribe {
    void this.ensureSubscribed();
    const channel = this.requireChannel();
    channel.on("presence", { event: "leave" }, ({ key, leftPresences }) => {
      this.presence = channel.presenceState() as PresenceState;
      const left = (leftPresences[0] ?? {}) as PresenceMeta;
      handler(key, this.presence, left);
    });
    return () => undefined;
  }

  getPresenceState(): PresenceState {
    if (this.channel) {
      this.presence = this.channel.presenceState() as PresenceState;
    }
    return this.presence;
  }

  getViewerCount(): number {
    return presenceCount(this.getPresenceState());
  }

  private bindWildcardBroadcast(): void {
    if (!this.channel || this.wildcardBound) return;
    this.wildcardBound = true;
    this.channel.on("broadcast", { event: "*" }, ({ event, payload }) => {
      Array.from(this.broadcastHandlers).forEach((bound) => {
        if (bound.event === event || bound.event === "*") {
          bound.handler(payload as object, { event });
        }
      });
    });
  }

  private requireChannel(): SupabaseRealtimeChannel {
    if (!this.channel) {
      throw new Error(`Realtime channel "${this.name}" is not initialized`);
    }
    return this.channel;
  }

  private async ensureSubscribed(): Promise<void> {
    if (this.status !== "subscribed") {
      await this.subscribe();
    }
  }
}
