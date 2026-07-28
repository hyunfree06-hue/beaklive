"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  createRealtimeClient,
  liveRoomChannelName,
} from "@/lib/realtime/factory";
import type {
  PresenceMeta,
  PresenceState,
  RealtimeChannel,
  RealtimeClient,
} from "@/lib/realtime/interface";

type UseLiveRoomOptions = {
  broadcastId: string;
  presence?: PresenceMeta;
  enabled?: boolean;
};

type UseLiveRoomResult = {
  channel: RealtimeChannel | null;
  ready: boolean;
  status: RealtimeChannel["status"] | "idle";
  viewerCount: number;
  presence: PresenceState;
  broadcast: RealtimeChannel["broadcast"];
  onBroadcast: RealtimeChannel["onBroadcast"];
  error: string | null;
};

export function useLiveRoomChannel({
  broadcastId,
  presence,
  enabled = true,
}: UseLiveRoomOptions): UseLiveRoomResult {
  const clientRef = useRef<RealtimeClient | null>(null);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const presenceRef = useRef(presence);
  presenceRef.current = presence;

  const [channel, setChannel] = useState<RealtimeChannel | null>(null);
  const [ready, setReady] = useState(false);
  const [status, setStatus] =
    useState<UseLiveRoomResult["status"]>("idle");
  const [viewerCount, setViewerCount] = useState(0);
  const [presenceState, setPresenceState] = useState<PresenceState>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || !broadcastId) return;

    let cancelled = false;

    try {
      const client = createRealtimeClient();
      if (!client) {
        setStatus("error");
        setError("실시간 연결을 사용할 수 없습니다");
        return;
      }

      clientRef.current = client;
      const nextChannel = client.channel(liveRoomChannelName(broadcastId));
      channelRef.current = nextChannel;
      setChannel(nextChannel);
      setReady(false);
      setError(null);
      setStatus("subscribing");

      const unsubSync = nextChannel.onPresenceSync((state) => {
        if (cancelled) return;
        setPresenceState(state);
        setViewerCount(nextChannel.getViewerCount());
      });

      void (async () => {
        try {
          await nextChannel.subscribe();
          if (cancelled) return;
          setStatus(nextChannel.status);
          setReady(true);
          const meta = presenceRef.current;
          if (meta) {
            await nextChannel.track(meta);
          }
        } catch (err) {
          if (cancelled) return;
          setStatus("error");
          setReady(false);
          setError(
            err instanceof Error ? err.message : "Realtime connect failed",
          );
        }
      })();

      return () => {
        cancelled = true;
        unsubSync();
        void nextChannel.untrack();
        void client.removeChannel(nextChannel);
        channelRef.current = null;
        clientRef.current = null;
        setChannel(null);
        setReady(false);
        setStatus("closed");
      };
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Realtime init failed");
      return;
    }
  }, [broadcastId, enabled]);

  useEffect(() => {
    const active = channelRef.current;
    if (!active || !ready || !presence) return;
    void active.track(presence).catch(() => undefined);
  }, [presence, ready]);

  const broadcast = useCallback<RealtimeChannel["broadcast"]>(
    async (event, payload) => {
      const active = channelRef.current;
      if (!active) {
        throw new Error("Realtime channel is not ready");
      }
      await active.broadcast(event, payload);
    },
    [],
  );

  const onBroadcast = useCallback<RealtimeChannel["onBroadcast"]>(
    (event, handler) => {
      const active = channelRef.current;
      if (!active) {
        return () => undefined;
      }
      return active.onBroadcast(event, handler);
    },
    [],
  );

  return {
    channel,
    ready,
    status,
    viewerCount,
    presence: presenceState,
    broadcast,
    onBroadcast,
    error,
  };
}
