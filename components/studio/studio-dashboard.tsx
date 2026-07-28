"use client";

import { useState, useTransition } from "react";
import Link from "next/link";

import {
  createBroadcastAction,
  retryProvisionBroadcastAction,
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
  stream_key?: string | null;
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
  const [retryBroadcastId, setRetryBroadcastId] = useState<string | null>(null);
  const [broadcasts, setBroadcasts] = useState(initialBroadcasts ?? []);
  const [creds, setCreds] = useState(credentialsById ?? {});
  const [pending, startTransition] = useTransition();

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setRetryBroadcastId(null);
    const nextTitle = title.trim();
    if (!nextTitle) return;

    startTransition(async () => {
      const result = await createBroadcastAction({
        title: nextTitle,
        provisionIvs: true,
      });
      if (!result.ok) {
        setMessage(result.message);
        setRetryBroadcastId(result.retryable ? (result.broadcastId ?? null) : null);
        if (result.broadcastId) {
          setBroadcasts((prev) => {
            if (prev.some((b) => b.id === result.broadcastId)) return prev;
            return [
              {
                id: result.broadcastId!,
                title: nextTitle,
                status: "idle",
                playback_url: null,
                ingest_endpoint: null,
                stage_arn: null,
                stream_key: null,
                created_at: new Date().toISOString(),
              },
              ...prev,
            ];
          });
        }
        return;
      }

      setTitle("");
      setMessage("방송이 생성되었습니다. OBS에 아래 스트림 정보를 입력하세요.");
      setCreds((prev) => ({
        ...prev,
        [result.broadcastId]: {
          ingest_endpoint: result.ingestEndpoint,
          stream_key: result.streamKey,
        },
      }));
      setBroadcasts((prev) => [
        {
          id: result.broadcastId,
          title: nextTitle,
          status: "idle",
          playback_url: result.playbackUrl,
          ingest_endpoint: result.ingestEndpoint,
          stage_arn: result.stageArn,
          stream_key: result.streamKey,
          created_at: new Date().toISOString(),
        },
        ...prev.filter((b) => b.id !== result.broadcastId),
      ]);
    });
  }

  function handleRetry(broadcastId: string) {
    setMessage(null);
    startTransition(async () => {
      const result = await retryProvisionBroadcastAction({ broadcastId });
      if (!result.ok) {
        setMessage(result.message);
        setRetryBroadcastId(result.retryable ? broadcastId : null);
        return;
      }
      setRetryBroadcastId(null);
      setMessage("방송 준비가 완료되었습니다.");
      setCreds((prev) => ({
        ...prev,
        [result.broadcastId]: {
          ingest_endpoint: result.ingestEndpoint,
          stream_key: result.streamKey,
        },
      }));
      setBroadcasts((prev) =>
        prev.map((b) =>
          b.id === result.broadcastId
            ? {
                ...b,
                playback_url: result.playbackUrl,
                ingest_endpoint: result.ingestEndpoint,
                stage_arn: result.stageArn,
                stream_key: result.streamKey,
              }
            : b,
        ),
      );
    });
  }

  function setStatus(broadcastId: string, status: BroadcastStatus) {
    startTransition(async () => {
      const result = await updateBroadcastStatusAction({ broadcastId, status });
      if (!result.ok) {
        setMessage(result.message ?? "상태 변경에 실패했습니다");
        return;
      }
      setBroadcasts((prev) =>
        prev.map((b) => (b.id === broadcastId ? { ...b, status } : b)),
      );

      try {
        const client = createRealtimeClient();
        if (!client) return;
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
        /* realtime optional */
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
          {pending ? "생성 중…" : "방송 생성"}
        </Button>
        {message ? (
          <div className="space-y-2" role="status">
            <p className="text-sm text-muted-foreground">{message}</p>
            {retryBroadcastId ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={pending}
                onClick={() => handleRetry(retryBroadcastId)}
              >
                다시 시도
              </Button>
            ) : null}
          </div>
        ) : null}
      </form>

      <section className="space-y-3" aria-label="내 방송 목록">
        {broadcasts.length === 0 ? (
          <p className="text-sm text-muted-foreground">아직 방송이 없습니다.</p>
        ) : (
          broadcasts.map((broadcast) => {
            const cred = creds[broadcast.id];
            const ingest =
              cred?.ingest_endpoint ?? broadcast.ingest_endpoint ?? null;
            const streamKey =
              cred?.stream_key ?? broadcast.stream_key ?? null;
            const needsProvision = !ingest || !streamKey;

            return (
              <article
                key={broadcast.id}
                className="space-y-3 rounded-xl border p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="font-semibold">{broadcast.title}</h2>
                    <p className="text-xs text-muted-foreground">
                      {broadcast.status}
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
                    disabled={
                      pending ||
                      broadcast.status === "live" ||
                      needsProvision
                    }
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
                  {needsProvision ? (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={pending}
                      onClick={() => handleRetry(broadcast.id)}
                    >
                      채널 다시 준비
                    </Button>
                  ) : null}
                </div>

                {ingest ? (
                  <div className="space-y-1 rounded-md bg-muted p-3 text-xs">
                    <p>
                      <span className="font-medium">OBS 서버</span>:{" "}
                      <code>
                        rtmps://{ingest}:443/app/
                      </code>
                    </p>
                    <p>
                      <span className="font-medium">스트림 키</span>:{" "}
                      <code className="break-all">
                        {streamKey ?? "준비 중"}
                      </code>
                    </p>
                    {broadcast.playback_url ? (
                      <p>
                        <span className="font-medium">재생 주소</span>:{" "}
                        <code className="break-all">
                          {broadcast.playback_url}
                        </code>
                      </p>
                    ) : null}
                  </div>
                ) : (
                  <p className="text-xs text-amber-700">
                    방송 채널 준비가 필요합니다. &quot;채널 다시 준비&quot;를
                    눌러 주세요.
                  </p>
                )}

                <StudioVoicePanel
                  broadcastId={broadcast.id}
                  stageAvailable={Boolean(broadcast.stage_arn)}
                  hostPresence={hostPresence}
                />

                <StudioProductsPanel
                  broadcastId={broadcast.id}
                  products={products ?? []}
                />

                <StudioQuestionPanel
                  broadcastId={broadcast.id}
                  hostPresence={hostPresence}
                  initialQuestions={
                    questionsByBroadcastId[broadcast.id] ?? []
                  }
                />
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}
