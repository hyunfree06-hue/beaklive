"use client";

import { useLiveRoomChannel } from "@/hooks/use-live-room-channel";
import {
  QuestionQueue,
  type QuestionItem,
} from "@/components/live/QuestionQueue";

export function StudioQuestionPanel({
  broadcastId,
  hostPresence,
  initialQuestions,
}: {
  broadcastId: string;
  hostPresence: { userId: string; nickname: string };
  initialQuestions: QuestionItem[];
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
    <QuestionQueue
      broadcastId={broadcastId}
      mode="host"
      ready={ready}
      broadcast={broadcast}
      onBroadcast={onBroadcast}
      initialQuestions={initialQuestions}
      className="rounded-xl border p-4"
    />
  );
}
