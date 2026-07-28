"use client";

import { useEffect, useState } from "react";

import { useLiveRoomChannel } from "@/hooks/use-live-room-channel";
import type { PresenceMeta } from "@/lib/realtime";
import { LiveEvents, type BroadcastStatusPayload } from "@/lib/realtime";
import { ChatOverlay } from "@/components/live/ChatOverlay";
import { CheckoutSheet } from "@/components/live/CheckoutSheet";
import { HeartButton } from "@/components/live/HeartButton";
import {
  ProductBanner,
  type BannerProduct,
} from "@/components/live/ProductBanner";
import {
  QuestionQueue,
  type QuestionItem,
} from "@/components/live/QuestionQueue";
import { VideoPlayer } from "@/components/live/VideoPlayer";
import { VoicePanel } from "@/components/live/VoicePanel";
import type { BroadcastStatus } from "@/lib/types";
import type { ChatBroadcastPayload } from "@/lib/realtime";

type LiveRoomShellProps = {
  broadcastId: string;
  title: string;
  initialStatus: BroadcastStatus;
  playbackUrl: string | null;
  heartCount?: number;
  stageAvailable?: boolean;
  presence?: PresenceMeta;
  initialMessages?: ChatBroadcastPayload[];
  initialQuestions?: QuestionItem[];
  initialBannerProduct?: BannerProduct | null;
};

export function LiveRoomShell({
  broadcastId,
  title,
  initialStatus,
  playbackUrl,
  heartCount = 0,
  stageAvailable = false,
  presence,
  initialMessages = [],
  initialQuestions = [],
  initialBannerProduct = null,
}: LiveRoomShellProps) {
  const [status, setStatus] = useState(initialStatus);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<BannerProduct | null>(
    null,
  );
  const { viewerCount, ready, error, broadcast, onBroadcast } =
    useLiveRoomChannel({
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
            <p className="mt-1 text-xs text-amber-300" role="status">
              연결이 불안정합니다. 잠시 후 다시 시도해 주세요.
            </p>
          ) : null}
        </div>
        <p className="shrink-0 rounded-full bg-black/40 px-2.5 py-1 text-xs tabular-nums backdrop-blur">
          시청 {viewerCount}
        </p>
      </header>

      <QuestionQueue
        broadcastId={broadcastId}
        mode="viewer"
        ready={ready}
        onBroadcast={onBroadcast}
        broadcast={broadcast}
        initialQuestions={initialQuestions}
      />

      <VideoPlayer
        playbackUrl={playbackUrl}
        status={status}
        className="min-h-dvh rounded-none sm:min-h-0 sm:flex-1"
      />

      <ProductBanner
        broadcastId={broadcastId}
        ready={ready}
        onBroadcast={onBroadcast}
        initialProduct={initialBannerProduct}
        onOpenProduct={(product) => {
          setSelectedProduct(product);
          setCheckoutOpen(true);
        }}
      />

      <ChatOverlay
        broadcastId={broadcastId}
        nickname={presence?.nickname ?? "게스트"}
        userId={presence?.userId}
        avatarUrl={null}
        ready={ready}
        broadcast={broadcast}
        onBroadcast={onBroadcast}
        initialMessages={initialMessages}
      />

      <HeartButton
        broadcastId={broadcastId}
        userId={presence?.userId}
        nickname={presence?.nickname}
        ready={ready}
        broadcast={broadcast}
        onBroadcast={onBroadcast}
        initialCount={heartCount}
      />

      <div className="absolute bottom-52 right-3 z-30 w-56 max-w-[45vw]">
        <VoicePanel
          broadcastId={broadcastId}
          stageAvailable={stageAvailable}
          mode={presence?.role === "host" ? "host" : "viewer"}
          userId={presence?.userId}
          nickname={presence?.nickname}
          ready={ready}
          broadcast={broadcast}
          onBroadcast={onBroadcast}
          className="border-white/15 bg-black/70 text-white backdrop-blur"
        />
      </div>

      <CheckoutSheet
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
        product={selectedProduct}
        broadcastId={broadcastId}
        userId={presence?.userId}
      />
    </div>
  );
}
