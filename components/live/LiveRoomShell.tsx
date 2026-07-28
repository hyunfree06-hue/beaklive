"use client";

import { useLiveRoomChannel } from "@/hooks/use-live-room-channel";
import type { PresenceMeta } from "@/lib/realtime";
import { LiveEvents, type BroadcastStatusPayload } from "@/lib/realtime";
import { useEffect, useState } from "react";

import { VideoPlayer } from "@/components/live/VideoPlayer";
import type { BroadcastStatus } from "@/lib/types";

type LiveRoomShellProps = {
  broadcastId: string;
  title: string;
  initialStatus: BroadcastStatus;
  playbackUrl: string | null;
  presence?: PresenceMeta;
};

export function LiveRoomShell({
  broadcastId,
  title,
  initialStatus,
  playbackUrl,
  presence,
}: LiveRoomShellProps) {
  const [status, setStatus] = useState(initialStatus);
  const { viewerCount, ready, error, onBroadcast } = useLiveRoomChannel({
    broadcastId,
    presence,
    enabled: true,
  });

  useEffect(() => {
    if (!ready) return;
    return onBroadcast<BroadcastStatusPayload>(
      LiveEvents.BroadcastStatus,
      (payload) => {
        if (payload.broadcastId !== broadcastId) return;
        setStatus(payload.status);
      },
    );
  }, [ready, onBroadcast, broadcastId]);

  return (
    <div className="relative flex min-h-dvh flex-col bg-black text-white">
      <header className="absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 bg-gradient-to-b from-black/70 to-transparent p-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className={
                status === "live"
                  ? "rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                  : "rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide"
              }
            >
              {status === "live" ? "LIVE" : status.toUpperCase()}
            </span>
            <p className="truncate text-sm font-semibold">{title}</p>
          </div>
          {error ? (
            <p className="mt-1 text-xs text-amber-300">Realtime: {error}</p>
          ) : null}
        </div>
        <p className="shrink-0 rounded-full bg-black/40 px-2.5 py-1 text-xs tabular-nums backdrop-blur">
          시청 {viewerCount}
        </p>
      </header>

      <VideoPlayer
        playbackUrl={playbackUrl}
        status={status}
        className="min-h-dvh rounded-none sm:min-h-0 sm:flex-1"
      />
    </div>
  );
}
