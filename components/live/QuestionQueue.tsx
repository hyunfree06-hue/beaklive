"use client";

import { useEffect, useState } from "react";

import { pinQuestionAction } from "@/lib/chat/actions";
import {
  LiveEvents,
  type ChatBroadcastPayload,
  type QuestionPinPayload,
} from "@/lib/realtime";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export type QuestionItem = {
  id: string;
  content: string;
  nickname: string;
  userId: string;
  createdAt: string;
  isPinned?: boolean;
};

type QuestionQueueProps = {
  broadcastId: string;
  mode: "viewer" | "host";
  ready: boolean;
  onBroadcast: <T extends object>(
    event: string,
    handler: (payload: T) => void,
  ) => () => void;
  broadcast: (event: string, payload: QuestionPinPayload) => Promise<void>;
  initialQuestions?: QuestionItem[];
  className?: string;
};

export function QuestionQueue({
  broadcastId,
  mode,
  ready,
  onBroadcast,
  broadcast,
  initialQuestions = [],
  className,
}: QuestionQueueProps) {
  const [questions, setQuestions] = useState<QuestionItem[]>(initialQuestions);
  const [pinned, setPinned] = useState<QuestionItem | null>(
    initialQuestions.find((q) => q.isPinned) ?? null,
  );

  useEffect(() => {
    if (!ready) return;
    const unsubNew = onBroadcast<ChatBroadcastPayload>(
      LiveEvents.ChatMessage,
      (payload) => {
        if (payload.broadcastId !== broadcastId || payload.type !== "question") {
          return;
        }
        setQuestions((prev) => {
          if (prev.some((q) => q.id === payload.id)) return prev;
          return [
            {
              id: payload.id,
              content: payload.content,
              nickname: payload.nickname,
              userId: payload.userId,
              createdAt: payload.createdAt,
            },
            ...prev,
          ];
        });
      },
    );

    const unsubPin = onBroadcast<QuestionPinPayload>(
      LiveEvents.QuestionPin,
      (payload) => {
        if (payload.broadcastId !== broadcastId) return;
        if (!payload.messageId) {
          setPinned(null);
          setQuestions((prev) =>
            prev.map((q) => ({ ...q, isPinned: false })),
          );
          return;
        }
        setQuestions((prev) => {
          const found = prev.find((q) => q.id === payload.messageId);
          const nextPinned: QuestionItem = found
            ? { ...found, isPinned: true }
            : {
                id: payload.messageId!,
                content: payload.content ?? "",
                nickname: payload.nickname ?? "질문",
                userId: "",
                createdAt: new Date().toISOString(),
                isPinned: true,
              };
          setPinned(nextPinned);
          return prev.map((q) => ({
            ...q,
            isPinned: q.id === payload.messageId,
          }));
        });
      },
    );

    return () => {
      unsubNew();
      unsubPin();
    };
  }, [ready, onBroadcast, broadcastId]);

  async function pin(messageId: string | null, item?: QuestionItem) {
    const result = await pinQuestionAction({ broadcastId, messageId });
    if (!result.ok) return;
    const payload: QuestionPinPayload = {
      broadcastId,
      messageId,
      content: item?.content ?? null,
      nickname: item?.nickname ?? null,
    };
    await broadcast(LiveEvents.QuestionPin, payload);
  }

  if (mode === "viewer") {
    if (!pinned) return null;
    return (
      <div
        className={cn(
          "absolute inset-x-3 top-16 z-20 rounded-xl border border-amber-300/30 bg-amber-500/20 px-3 py-2 text-sm text-amber-50 backdrop-blur",
          className,
        )}
        role="status"
      >
        <p className="text-[10px] font-semibold uppercase tracking-wide text-amber-200">
          고정 질문
        </p>
        <p>
          <span className="font-semibold">{pinned.nickname}</span>: {pinned.content}
        </p>
      </div>
    );
  }

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">질문 큐</h3>
        {pinned ? (
          <Button size="sm" variant="ghost" onClick={() => void pin(null)}>
            핀 해제
          </Button>
        ) : null}
      </div>
      {questions.length === 0 ? (
        <p className="text-sm text-muted-foreground">아직 질문이 없습니다.</p>
      ) : (
        <ul className="max-h-72 space-y-2 overflow-y-auto">
          {questions.map((q) => (
            <li
              key={q.id}
              className={cn(
                "rounded-lg border p-3 text-sm",
                q.isPinned && "border-amber-400 bg-amber-50",
              )}
            >
              <p className="font-medium">{q.nickname}</p>
              <p className="text-muted-foreground">{q.content}</p>
              <div className="mt-2">
                <Button size="sm" variant="outline" onClick={() => void pin(q.id, q)}>
                  {q.isPinned ? "핀됨" : "핀하기"}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
