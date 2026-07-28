"use client";

import { useState, useTransition } from "react";
import Link from "next/link";

import {
  createBroadcastAction,
  updateBroadcastStatusAction,
} from "@/lib/broadcasts/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createRealtimeClient,
  liveRoomChannelName,
  LiveEvents,
  type BroadcastStatusPayload,
} from "@/lib/realtime";
import type { BroadcastStatus } from "@/lib/types";
import { StudioQuestionPanel } from "@/components/studio/studio-question-panel";
import { StudioProductsPanel } from "@/components/studio/studio-products-panel";
import { StudioVoicePanel } from "@/components/studio/studio-voice-panel";
import type { QuestionItem } from "@/components/live/QuestionQueue";

type StudioBroadcast = {
  id: string;
  title: string;
  status: BroadcastStatus;
  playback_url: string | null;
  ingest_endpoint: string | null;
  stage_arn: string | null;
  created_at: string;
};

export function StudioDashboard({
  initialBroadcasts,
  credentialsById,
  hostPresence,
  questionsByBroadcastId,
  products,
}: {
  initialBroadcasts: StudioBroadcast[];
  credentialsById: Record<
    string,
    { ingest_endpoint: string | null; stream_key: string | null }
  >;
  hostPresence: { userId: string; nickname: string };
  questionsByBroadcastId: Record<string, QuestionItem[]>;
  products: Array<{
    id: string;
    name: string;
    price: number;
    stock: number;
    thumbnail_url: string | null;
  }>;
}) {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [broadcasts, setBroadcasts] = useState(initialBroadcasts);
  const [pending, startTransition] = useTransition();

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    startTransition(async () => {
      const result = await createBroadcastAction({
        title,
        provisionIvs: true,
      });
      if (!result.ok) {
        setMessage(result.message);
        return;
      }
      setTitle("");
      setMessage(
        result.streamKey
          ? `방송 생성 완료. OBS 서버: rtmps://${result.ingestEndpoint}:443/app/ · 스트림키는 아래 카드에서 확인`
          : `방송 생성 완료 (ID: ${result.broadcastId})`,
      );
      setBroadcasts((prev) => [
        {
          id: result.broadcastId,
          title,
          status: "idle",
          playback_url: result.playbackUrl,
          ingest_endpoint: result.ingestEndpoint,
          stage_arn: null,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
    });
  }

  function setStatus(broadcastId: string, status: BroadcastStatus) {
    startTransition(async () => {
      const result = await updateBroadcastStatusAction({ broadcastId, status });
      if (!result.ok) {
        setMessage(result.message ?? "상태 변경 실패");
        return;
      }
      setBroadcasts((prev) =>
        prev.map((b) => (b.id === broadcastId ? { ...b, status } : b)),
      );

      try {
        const client = createRealtimeClient();
        const channel = client.channel(liveRoomChannelName(broadcastId));
        await channel.subscribe();
        const payload: BroadcastStatusPayload = {
          broadcastId,
          status,
          startedAt: status === "live" ? new Date().toISOString() : null,
          endedAt: status === "ended" ? new Date().toISOString() : null,
        };
        await channel.broadcast(LiveEvents.BroadcastStatus, payload);
        await client.removeChannel(channel);
      } catch {
        /* realtime optional if keys missing */
      }
    });
  }

  return (
    <div className="space-y-8">
      <form onSubmit={handleCreate} className="space-y-3 rounded-xl border p-4">
        <div className="space-y-2">
          <Label htmlFor="broadcast-title">새 방송 제목</Label>
          <Input
            id="broadcast-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="오늘 특가 라이브"
            required
            maxLength={120}
          />
        </div>
        <Button type="submit" disabled={pending || title.trim().length === 0}>
          {pending ? "생성 중…" : "방송 생성 + IVS 채널 발급"}
        </Button>
        {message ? (
          <p className="text-sm text-muted-foreground" role="status">
            {message}
          </p>
        ) : null}
      </form>

      <section className="space-y-3" aria-label="내 방송 목록">
        {broadcasts.length === 0 ? (
          <p className="text-sm text-muted-foreground">아직 방송이 없습니다.</p>
        ) : (
          broadcasts.map((broadcast) => {
            const cred = credentialsById[broadcast.id];
            return (
              <article
                key={broadcast.id}
                className="space-y-3 rounded-xl border p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="font-semibold">{broadcast.title}</h2>
                    <p className="text-xs text-muted-foreground">
                      {broadcast.status} · {broadcast.id}
                    </p>
                  </div>
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/live/${broadcast.id}`} target="_blank">
                      시청 페이지
                    </Link>
                  </Button>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    disabled={pending || broadcast.status === "live"}
                    onClick={() => setStatus(broadcast.id, "live")}
                  >
                    라이브 시작
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={pending || broadcast.status === "ended"}
                    onClick={() => setStatus(broadcast.id, "ended")}
                  >
                    종료
                  </Button>
                </div>

                {(cred?.ingest_endpoint || broadcast.ingest_endpoint) && (
                  <div className="space-y-1 rounded-md bg-muted p-3 text-xs">
                    <p>
                      <span className="font-medium">OBS 서버</span>:{" "}
                      <code>
                        rtmps://
                        {cred?.ingest_endpoint ?? broadcast.ingest_endpoint}
                        :443/app/
                      </code>
                    </p>
                    <p>
                      <span className="font-medium">스트림 키</span>:{" "}
                      <code className="break-all">
                        {cred?.stream_key ?? "(재로그인 후 호스트 뷰에서 확인)"}
                      </code>
                    </p>
                    {broadcast.playback_url ? (
                      <p>
                        <span className="font-medium">Playback</span>:{" "}
                        <code className="break-all">{broadcast.playback_url}</code>
                      </p>
                    ) : null}
                  </div>
                )}

                <StudioVoicePanel
                  broadcastId={broadcast.id}
                  stageAvailable={Boolean(broadcast.stage_arn)}
                  hostPresence={hostPresence}
                />

                <StudioProductsPanel
                  broadcastId={broadcast.id}
                  products={products}
                />

                <StudioQuestionPanel
                  broadcastId={broadcast.id}
                  hostPresence={hostPresence}
                  initialQuestions={questionsByBroadcastId[broadcast.id] ?? []}
                />
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}
