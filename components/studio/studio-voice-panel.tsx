"use client";

import { useLiveRoomChannel } from "@/hooks/use-live-room-channel";
import { VoicePanel } from "@/components/live/VoicePanel";

export function StudioVoicePanel({
  broadcastId,
  stageAvailable,
  hostPresence,
}: {
  broadcastId: string;
  stageAvailable: boolean;
  hostPresence: { userId: string; nickname: string };
}) {
  const { ready, broadcast, onBroadcast } = useLiveRoomChannel({
    broadcastId,
    presence: {
      userId: hostPresence.userId,
      nickname: hostPresence.nickname,
      role: "host",
    },
  });

  return (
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
  );
}
