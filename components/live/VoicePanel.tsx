"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Stage,
  LocalStageStream,
  SubscribeType,
  StageEvents,
  StageConnectionState,
  StreamType,
  type StageParticipantInfo,
} from "amazon-ivs-web-broadcast";
import { Mic, MicOff, PhoneOff, Hand } from "lucide-react";

import {
  LiveEvents,
  type VoiceDecisionPayload,
  type VoiceRequestPayload,
} from "@/lib/realtime";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

type VoiceRequest = {
  requestId: string;
  userId: string;
  nickname: string;
};

type ParticipantRow = {
  id: string;
  userId?: string;
  isLocal: boolean;
};

type VoicePanelProps = {
  broadcastId: string;
  stageAvailable: boolean;
  mode: "host" | "viewer";
  userId?: string;
  nickname?: string;
  ready: boolean;
  broadcast: (event: string, payload: object) => Promise<void>;
  onBroadcast: <T extends object>(
    event: string,
    handler: (payload: T) => void,
  ) => () => void;
  className?: string;
};

async function fetchStageToken(
  broadcastId: string,
  role: "host" | "guest" | "viewer",
  capabilities: Array<"PUBLISH" | "SUBSCRIBE">,
) {
  const response = await fetch("/api/ivs/stage-token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ broadcastId, role, capabilities }),
  });
  const json: unknown = await response.json();
  if (!response.ok) {
    const message =
      typeof json === "object" &&
      json &&
      "error" in json &&
      typeof (json as { error: unknown }).error === "string"
        ? (json as { error: string }).error
        : "Stage token failed";
    throw new Error(message);
  }
  const token = (json as { token: { token: string } }).token.token;
  return token;
}

export function VoicePanel({
  broadcastId,
  stageAvailable,
  mode,
  userId,
  nickname = "user",
  ready,
  broadcast,
  onBroadcast,
  className,
}: VoicePanelProps) {
  const stageRef = useRef<Stage | null>(null);
  const localAudioRef = useRef<LocalStageStream | null>(null);
  const [connected, setConnected] = useState(false);
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [requests, setRequests] = useState<VoiceRequest[]>([]);
  const [participants, setParticipants] = useState<ParticipantRow[]>([]);
  const [pendingRequestId, setPendingRequestId] = useState<string | null>(null);

  const leaveStage = useCallback(async () => {
    try {
      await stageRef.current?.leave();
    } catch {
      /* ignore */
    }
    localAudioRef.current?.mediaStreamTrack.stop();
    localAudioRef.current = null;
    stageRef.current = null;
    setConnected(false);
    setParticipants([]);
  }, []);

  const joinStage = useCallback(
    async (role: "host" | "guest") => {
      if (!stageAvailable) {
        setError("이 방송에 Real-Time Stage가 없습니다");
        return;
      }
      setError(null);
      await leaveStage();

      const token = await fetchStageToken(broadcastId, role, [
        "PUBLISH",
        "SUBSCRIBE",
      ]);

      const mic = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: false,
      });
      const audioTrack = mic.getAudioTracks()[0];
      if (!audioTrack) {
        throw new Error("마이크를 사용할 수 없습니다");
      }
      const localAudio = new LocalStageStream(audioTrack);
      localAudioRef.current = localAudio;

      const strategy = {
        stageStreamsToPublish: () => [localAudio],
        shouldPublishParticipant: () => true,
        shouldSubscribeToParticipant: () => SubscribeType.AUDIO_ONLY,
      };

      const stage = new Stage(token, strategy);
      stageRef.current = stage;

      stage.on(StageEvents.STAGE_CONNECTION_STATE_CHANGED, (state) => {
        setConnected(state === StageConnectionState.CONNECTED);
      });

      stage.on(StageEvents.STAGE_PARTICIPANT_JOINED, (info: StageParticipantInfo) => {
        setParticipants((prev) => {
          if (prev.some((p) => p.id === info.id)) return prev;
          return [
            ...prev,
            {
              id: info.id,
              userId: info.userId,
              isLocal: info.isLocal,
            },
          ];
        });
      });

      stage.on(StageEvents.STAGE_PARTICIPANT_LEFT, (info: StageParticipantInfo) => {
        setParticipants((prev) => prev.filter((p) => p.id !== info.id));
      });

      stage.on(
        StageEvents.STAGE_PARTICIPANT_STREAMS_ADDED,
        (_info, streams) => {
          for (const stream of streams) {
            if (stream.streamType === StreamType.AUDIO) {
              const media = new MediaStream([stream.mediaStreamTrack]);
              const audio = new Audio();
              audio.srcObject = media;
              audio.autoplay = true;
              void audio.play().catch(() => undefined);
            }
          }
        },
      );

      stage.on(StageEvents.ERROR, (err) => {
        setError(err.message || "Stage error");
      });

      await stage.join();
      setMuted(false);
    },
    [broadcastId, leaveStage, stageAvailable],
  );

  useEffect(() => {
    if (!ready) return;

    const unsubReq = onBroadcast<VoiceRequestPayload>(
      LiveEvents.VoiceRequest,
      (payload) => {
        if (payload.broadcastId !== broadcastId || mode !== "host") return;
        setRequests((prev) => {
          if (prev.some((r) => r.requestId === payload.requestId)) return prev;
          return [
            ...prev,
            {
              requestId: payload.requestId,
              userId: payload.userId,
              nickname: payload.nickname,
            },
          ];
        });
      },
    );

    const unsubDec = onBroadcast<VoiceDecisionPayload>(
      LiveEvents.VoiceDecision,
      (payload) => {
        if (payload.broadcastId !== broadcastId) return;
        if (payload.userId !== userId) return;

        if (payload.decision === "approved") {
          setPendingRequestId(null);
          void joinStage("guest").catch((err: unknown) => {
            setError(err instanceof Error ? err.message : "게스트 참여 실패");
          });
        } else if (
          payload.decision === "rejected" ||
          payload.decision === "ended" ||
          payload.decision === "kicked"
        ) {
          setPendingRequestId(null);
          void leaveStage();
          if (payload.decision === "rejected") {
            setError("발언 요청이 거절되었습니다");
          }
        }
      },
    );

    return () => {
      unsubReq();
      unsubDec();
    };
  }, [
    ready,
    onBroadcast,
    broadcastId,
    mode,
    userId,
    joinStage,
    leaveStage,
  ]);

  useEffect(() => {
    return () => {
      void leaveStage();
    };
  }, [leaveStage]);

  async function requestSpeak() {
    if (!userId) {
      setError("로그인 후 발언 요청이 가능합니다");
      return;
    }
    const requestId = crypto.randomUUID();
    setPendingRequestId(requestId);
    setError(null);
    const payload: VoiceRequestPayload = {
      broadcastId,
      userId,
      nickname,
      requestId,
    };
    await broadcast(LiveEvents.VoiceRequest, payload);
  }

  async function decide(
    request: VoiceRequest,
    decision: VoiceDecisionPayload["decision"],
  ) {
    setRequests((prev) =>
      prev.filter((r) => r.requestId !== request.requestId),
    );
    const payload: VoiceDecisionPayload = {
      broadcastId,
      userId: request.userId,
      requestId: request.requestId,
      decision,
    };
    await broadcast(LiveEvents.VoiceDecision, payload);
  }

  function toggleMute() {
    const stream = localAudioRef.current;
    if (!stream) return;
    const next = !muted;
    stream.setMuted(next);
    setMuted(next);
  }

  if (!stageAvailable) {
    return (
      <div className={cn("rounded-xl border p-3 text-xs text-muted-foreground", className)}>
        Real-Time Stage 미프로비저닝 — 보이스 비활성
      </div>
    );
  }

  return (
    <div className={cn("space-y-3 rounded-xl border p-3", className)}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">보이스</h3>
        <span className="text-[10px] text-muted-foreground">
          {connected ? "연결됨" : "대기"}
        </span>
      </div>

      {mode === "host" ? (
        <div className="flex flex-wrap gap-2">
          {!connected ? (
            <Button
              size="sm"
              onClick={() =>
                void joinStage("host").catch((err: unknown) =>
                  setError(err instanceof Error ? err.message : "연결 실패"),
                )
              }
            >
              호스트 마이크 켜기
            </Button>
          ) : (
            <>
              <Button size="sm" variant="outline" onClick={toggleMute}>
                {muted ? <MicOff className="size-4" /> : <Mic className="size-4" />}
                {muted ? "음소거 해제" : "음소거"}
              </Button>
              <Button size="sm" variant="destructive" onClick={() => void leaveStage()}>
                <PhoneOff className="size-4" />
                종료
              </Button>
            </>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {!connected ? (
            <Button
              size="sm"
              variant="outline"
              disabled={Boolean(pendingRequestId)}
              onClick={() => void requestSpeak()}
            >
              <Hand className="size-4" />
              {pendingRequestId ? "승인 대기…" : "발언 요청"}
            </Button>
          ) : (
            <>
              <Button size="sm" variant="outline" onClick={toggleMute}>
                {muted ? <MicOff className="size-4" /> : <Mic className="size-4" />}
                {muted ? "음소거 해제" : "음소거"}
              </Button>
              <Button size="sm" variant="destructive" onClick={() => void leaveStage()}>
                발언 종료
              </Button>
            </>
          )}
        </div>
      )}

      {mode === "host" && requests.length > 0 ? (
        <ul className="space-y-2">
          {requests.map((req) => (
            <li
              key={req.requestId}
              className="flex items-center justify-between gap-2 rounded-lg bg-muted p-2 text-sm"
            >
              <span>{req.nickname}</span>
              <div className="flex gap-1">
                <Button size="sm" onClick={() => void decide(req, "approved")}>
                  승인
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void decide(req, "rejected")}
                >
                  거절
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      {participants.length > 0 ? (
        <ul className="text-xs text-muted-foreground">
          {participants.map((p) => (
            <li key={p.id}>
              {p.isLocal ? "나" : p.userId?.slice(0, 8) ?? p.id.slice(0, 8)}
              {mode === "host" && !p.isLocal ? (
                <button
                  type="button"
                  className="ml-2 underline"
                  onClick={() =>
                    void broadcast(LiveEvents.VoiceDecision, {
                      broadcastId,
                      userId: p.userId ?? "",
                      requestId: "kick",
                      decision: "kicked",
                    } satisfies VoiceDecisionPayload)
                  }
                >
                  내보내기
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}

      {error ? (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
