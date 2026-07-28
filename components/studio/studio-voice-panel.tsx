"use client";

import dynamic from "next/dynamic";
import { useLiveRoomChannel } from "@/hooks/use-live-room-channel";

const VoicePanel = dynamic(
  () =>
    import("@/components/live/VoicePanel").then((m) => m.VoicePanel),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-xl border p-3 text-xs text-muted-foreground">
        보이스 준비 중…
      </div>
    ),
  },
);

export function StudioVoicePanel({
  broadcastId,
  stageAvailable,
  hostPresence,
}: {
  broadcastId: string;
  stageAvailable: boolean;
  hostPresence: { userId: string; nickname: string };
}) {
  const { ready, broadcast, onBroadcast, error } = useLiveRoomChannel({
    broadcastId,
    presence: {
      userId: hostPresence.userId,
      nickname: hostPresence.nickname,
      role: "host",
    },
    enabled: Boolean(broadcastId),
  });

  return (
    <div className="space-y-1">
      {error ? (
        <p className="text-xs text-muted-foreground">
          실시간 연결이 불안정합니다. 보이스는 잠시 후 다시 시도해 주세요.
        </p>
      ) : null}
      <VoicePanel
        broadcastId={broadcastId}
        stageAvailable={stageAvailable}
        mode="host"
        userId={hostPresence.userId}
        nickname={hostPresence.nickname}
        ready={ready}
        broadcast={broadcast}
        onBroadcast={onBroadcast}
      />
    </div>
  );
}
