"use client";

import type { FormEvent } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

import { sendChatMessageAction } from "@/lib/chat/actions";
import {
  LiveEvents,
  MessageRateLimiter,
  type ChatBroadcastPayload,
} from "@/lib/realtime";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type ChatItem = ChatBroadcastPayload & { optimistic?: boolean };

type ChatOverlayProps = {
  broadcastId: string;
  nickname: string;
  userId?: string;
  avatarUrl?: string | null;
  ready: boolean;
  broadcast: (
    event: string,
    payload: ChatBroadcastPayload,
  ) => Promise<void>;
  onBroadcast: <T extends object>(
    event: string,
    handler: (payload: T) => void,
  ) => () => void;
  initialMessages?: ChatItem[];
  className?: string;
};

export function ChatOverlay({
  broadcastId,
  nickname,
  userId,
  avatarUrl,
  ready,
  broadcast,
  onBroadcast,
  initialMessages = [],
  className,
}: ChatOverlayProps) {
  const [messages, setMessages] = useState<ChatItem[]>(initialMessages);
  const [text, setText] = useState("");
  const [mode, setMode] = useState<"chat" | "question">("chat");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const limiter = useMemo(() => new MessageRateLimiter(5, 3000), []);

  useEffect(() => {
    if (!ready) return;
    return onBroadcast<ChatBroadcastPayload>(LiveEvents.ChatMessage, (payload) => {
      if (payload.broadcastId !== broadcastId) return;
      setMessages((prev) => {
        if (payload.clientId && prev.some((m) => m.clientId === payload.clientId)) {
          return prev.map((m) =>
            m.clientId === payload.clientId
              ? { ...payload, optimistic: false }
              : m,
          );
        }
        if (prev.some((m) => m.id === payload.id)) return prev;
        return [...prev.slice(-200), payload];
      });
    });
  }, [ready, onBroadcast, broadcastId]);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!userId) {
      setError("채팅하려면 로그인하세요");
      return;
    }
    const content = text.trim();
    if (!content) return;
    if (!limiter.tryAcquire()) {
      setError("메시지를 너무 빠르게 보내고 있습니다");
      return;
    }

    const clientId = crypto.randomUUID();
    const optimistic: ChatItem = {
      id: clientId,
      clientId,
      broadcastId,
      userId,
      nickname,
      avatarUrl,
      content,
      type: mode,
      createdAt: new Date().toISOString(),
      optimistic: true,
    };

    setMessages((prev) => [...prev, optimistic]);
    setText("");
    setError(null);
    setSending(true);

    try {
      await broadcast(LiveEvents.ChatMessage, optimistic);
      const result = await sendChatMessageAction({
        broadcastId,
        content,
        type: mode,
        clientId,
      });
      if (!result.ok) {
        setError(result.message);
        setMessages((prev) => prev.filter((m) => m.clientId !== clientId));
        return;
      }

      const confirmed: ChatBroadcastPayload = {
        id: result.message.id,
        clientId,
        broadcastId: result.message.broadcast_id,
        userId: result.message.user_id,
        nickname: result.message.nickname,
        avatarUrl: result.message.avatar_url,
        content: result.message.content,
        type: result.message.type,
        createdAt: result.message.created_at,
      };
      await broadcast(LiveEvents.ChatMessage, confirmed);
      setMessages((prev) =>
        prev.map((m) =>
          m.clientId === clientId ? { ...confirmed, optimistic: false } : m,
        ),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "전송 실패");
      setMessages((prev) => prev.filter((m) => m.clientId !== clientId));
    } finally {
      setSending(false);
    }
  }

  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-x-0 bottom-28 z-20 flex flex-col justify-end px-3",
        className,
      )}
    >
      <div
        ref={scrollerRef}
        className="pointer-events-auto mb-2 max-h-48 space-y-1.5 overflow-y-auto pr-1 [mask-image:linear-gradient(to_bottom,transparent,black_20%)]"
        aria-live="polite"
        aria-label="채팅"
      >
        <AnimatePresence initial={false}>
          {messages.map((message) => (
            <motion.div
              key={message.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: message.optimistic ? 0.7 : 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="max-w-[90%] rounded-lg bg-black/45 px-2.5 py-1.5 text-sm text-white backdrop-blur-sm"
            >
              <span className="mr-1.5 font-semibold text-rose-300">
                {message.nickname}
              </span>
              {message.type === "question" ? (
                <span className="mr-1 rounded bg-amber-400/20 px-1 text-[10px] text-amber-200">
                  Q
                </span>
              ) : null}
              <span className="text-white/95">{message.content}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <form
        onSubmit={onSubmit}
        className="pointer-events-auto flex items-center gap-2 rounded-full bg-black/55 p-1.5 backdrop-blur"
      >
        <div className="flex shrink-0 overflow-hidden rounded-full bg-white/10 text-[10px]">
          <button
            type="button"
            className={cn(
              "px-2 py-1",
              mode === "chat" ? "bg-white/20 text-white" : "text-white/60",
            )}
            onClick={() => setMode("chat")}
          >
            채팅
          </button>
          <button
            type="button"
            className={cn(
              "px-2 py-1",
              mode === "question" ? "bg-amber-500/30 text-amber-100" : "text-white/60",
            )}
            onClick={() => setMode("question")}
          >
            질문
          </button>
        </div>
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={userId ? "메시지 입력" : "로그인 후 채팅"}
          disabled={!userId || sending}
          maxLength={500}
          className="h-9 border-0 bg-transparent text-white placeholder:text-white/40 focus-visible:ring-0"
          aria-label="채팅 메시지"
        />
        <Button
          type="submit"
          size="sm"
          disabled={!userId || sending || !text.trim()}
          className="rounded-full"
        >
          전송
        </Button>
      </form>
      {error ? (
        <p className="pointer-events-auto mt-1 text-xs text-rose-300" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
