"use client";

import { useEffect, useRef, useState } from "react";
import {
  create,
  isPlayerSupported,
  PlayerEventType,
  PlayerState,
  type MediaPlayer,
} from "amazon-ivs-player";

import { cn } from "@/lib/utils";

type VideoPlayerProps = {
  playbackUrl: string | null;
  status: "idle" | "live" | "ended";
  className?: string;
  autoplay?: boolean;
  muted?: boolean;
};

type PlayerUiState = "loading" | "playing" | "buffering" | "idle" | "ended" | "error" | "unsupported";

const WASM_WORKER = "/ivs/amazon-ivs-wasmworker.min.js";
const WASM_BINARY = "/ivs/amazon-ivs-wasmworker.min.wasm";

export function VideoPlayer({
  playbackUrl,
  status,
  className,
  autoplay = true,
  muted = true,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const playerRef = useRef<MediaPlayer | null>(null);
  const [uiState, setUiState] = useState<PlayerUiState>("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    if (!isPlayerSupported) {
      setUiState("unsupported");
      return;
    }

    const videoEl = videoRef.current;
    if (!videoEl) return;

    let disposed = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let player: MediaPlayer;

    try {
      player = create({
        wasmWorker: WASM_WORKER,
        wasmBinary: WASM_BINARY,
      });
      playerRef.current = player;
      player.attachHTMLVideoElement(videoEl);
      player.setAutoplay(autoplay);
      player.setMuted(muted);

      player.addEventListener(PlayerState.PLAYING, () => {
        if (!disposed) setUiState("playing");
      });
      player.addEventListener(PlayerState.BUFFERING, () => {
        if (!disposed) setUiState("buffering");
      });
      player.addEventListener(PlayerState.IDLE, () => {
        if (!disposed) setUiState("idle");
      });
      player.addEventListener(PlayerState.ENDED, () => {
        if (!disposed) setUiState("ended");
      });
      player.addEventListener(PlayerEventType.ERROR, (err) => {
        if (disposed) return;
        setUiState("error");
        setErrorMessage(err.message || "재생 오류");
        // Reconnect loop for transient live ingest gaps
        reconnectTimer = setTimeout(() => {
          if (disposed || !playbackUrl || status !== "live") return;
          try {
            player.load(playbackUrl);
            player.play();
          } catch {
            /* ignore */
          }
        }, 2000);
      });
      player.addEventListener(PlayerEventType.REBUFFERING, () => {
        if (!disposed) setUiState("buffering");
      });

      if (playbackUrl && status === "live") {
        player.load(playbackUrl);
        void player.play();
        setUiState("loading");
      } else if (status === "ended") {
        setUiState("ended");
      } else {
        setUiState("idle");
      }
    } catch (error) {
      setUiState("error");
      setErrorMessage(
        error instanceof Error ? error.message : "플레이어 초기화 실패",
      );
    }

    return () => {
      disposed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      try {
        playerRef.current?.delete();
      } catch {
        /* ignore */
      }
      playerRef.current = null;
    };
  }, [playbackUrl, status, autoplay, muted, retryToken]);

  const showOverlay =
    uiState !== "playing" || status !== "live" || !playbackUrl;

  return (
    <div
      className={cn(
        "relative aspect-[9/16] w-full overflow-hidden bg-black sm:aspect-video",
        className,
      )}
    >
      <video
        ref={videoRef}
        className="h-full w-full object-contain"
        playsInline
        controls={uiState === "playing"}
        aria-label="라이브 영상"
      />

      {showOverlay ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/70 px-4 text-center text-white">
          {uiState === "unsupported" ? (
            <p className="text-sm">이 브라우저는 IVS 플레이어를 지원하지 않습니다.</p>
          ) : null}
          {status === "idle" || !playbackUrl ? (
            <p className="text-sm text-white/80">방송 대기 중</p>
          ) : null}
          {status === "ended" ? (
            <p className="text-sm text-white/80">방송이 종료되었습니다</p>
          ) : null}
          {uiState === "loading" || uiState === "buffering" ? (
            <p className="text-sm text-white/80" aria-live="polite">
              연결 중…
            </p>
          ) : null}
          {uiState === "error" ? (
            <>
              <p className="text-sm text-rose-300" role="alert">
                {errorMessage ?? "재생 오류"}
              </p>
              <button
                type="button"
                className="rounded-md bg-white/10 px-3 py-1.5 text-xs hover:bg-white/20"
                onClick={() => setRetryToken((n) => n + 1)}
              >
                다시 시도
              </button>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
