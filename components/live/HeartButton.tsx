"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Heart } from "lucide-react";

import { applyHeartBatchAction } from "@/lib/chat/actions";
import {
  HeartBatcher,
  LiveEvents,
  type HeartBatchPayload,
} from "@/lib/realtime";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

type FloatingHeart = {
  id: string;
  x: number;
};

type HeartButtonProps = {
  broadcastId: string;
  userId?: string;
  nickname?: string;
  ready: boolean;
  broadcast: (event: string, payload: HeartBatchPayload) => Promise<void>;
  onBroadcast: <T extends object>(
    event: string,
    handler: (payload: T) => void,
  ) => () => void;
  initialCount?: number;
  className?: string;
};

export function HeartButton({
  broadcastId,
  userId,
  nickname,
  ready,
  broadcast,
  onBroadcast,
  initialCount = 0,
  className,
}: HeartButtonProps) {
  const [hearts, setHearts] = useState<FloatingHeart[]>([]);
  const [total, setTotal] = useState(initialCount);

  const batcher = useMemo(
    () =>
      new HeartBatcher({
        flushMs: 120,
        maxPerWindow: 30,
        onFlush: async (count) => {
          const payload: HeartBatchPayload = {
            broadcastId,
            userId: userId ?? "anon",
            nickname,
            count,
            at: new Date().toISOString(),
          };
          setTotal((n) => n + count);
          try {
            await broadcast(LiveEvents.HeartBatch, payload);
          } catch {
            /* ignore broadcast errors for UX */
          }
          if (userId) {
            const result = await applyHeartBatchAction({ broadcastId, count });
            if (result.ok && typeof result.total === "number") {
              setTotal(result.total);
            }
          }
        },
      }),
    [broadcastId, userId, nickname, broadcast],
  );

  useEffect(() => () => batcher.dispose(), [batcher]);

  useEffect(() => {
    if (!ready) return;
    return onBroadcast<HeartBatchPayload>(LiveEvents.HeartBatch, (payload) => {
      if (payload.broadcastId !== broadcastId) return;
      if (payload.userId === userId) return;
      spawnHearts(payload.count);
      if (typeof payload.total === "number") {
        setTotal(payload.total);
      } else {
        setTotal((n) => n + payload.count);
      }
    });
  }, [ready, onBroadcast, broadcastId, userId]);

  function spawnHearts(count: number) {
    const next = Array.from({ length: Math.min(count, 8) }, () => ({
      id: crypto.randomUUID(),
      x: Math.random() * 40 - 20,
    }));
    setHearts((prev) => [...prev, ...next].slice(-40));
  }

  function onTap() {
    if (!batcher.tap(1)) return;
    spawnHearts(1);
  }

  return (
    <div className={cn("absolute bottom-28 right-3 z-30", className)}>
      <div className="relative flex flex-col items-center">
        <AnimatePresence>
          {hearts.map((heart) => (
            <motion.div
              key={heart.id}
              initial={{ opacity: 0.9, y: 0, x: heart.x, scale: 0.8 }}
              animate={{ opacity: 0, y: -140, x: heart.x + heart.x * 0.3, scale: 1.2 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.1, ease: "easeOut" }}
              onAnimationComplete={() =>
                setHearts((prev) => prev.filter((h) => h.id !== heart.id))
              }
              className="pointer-events-none absolute bottom-12 text-rose-400"
              aria-hidden
            >
              <Heart className="size-6 fill-rose-500 text-rose-500" />
            </motion.div>
          ))}
        </AnimatePresence>

        <p className="mb-1 text-[10px] tabular-nums text-white/80">{total}</p>
        <Button
          type="button"
          size="icon"
          className="size-12 rounded-full bg-rose-600 shadow-lg hover:bg-rose-500"
          onClick={onTap}
          aria-label="좋아요"
        >
          <Heart className="size-5 fill-white text-white" />
        </Button>
      </div>
    </div>
  );
}
