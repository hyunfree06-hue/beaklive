import {
  CreateChannelCommand,
  CreateStreamKeyCommand,
  DeleteChannelCommand,
  GetChannelCommand,
  GetStreamCommand,
  GetStreamKeyCommand,
  IvsClient,
  ListChannelsCommand,
  ListStreamKeysCommand,
} from "@aws-sdk/client-ivs";
import {
  CreateParticipantTokenCommand,
  CreateStageCommand,
  DeleteStageCommand,
  IVSRealTimeClient,
  ParticipantTokenCapability,
} from "@aws-sdk/client-ivs-realtime";

import type {
  ProvisionedChannel,
  StageParticipantToken,
  StageTokenInput,
} from "@/lib/ivs/types";

function requireAwsEnv() {
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
  const region = process.env.AWS_REGION ?? "ap-northeast-2";
  const realtimeRegion =
    process.env.AWS_IVS_REALTIME_REGION ?? region;

  if (!accessKeyId || !secretAccessKey) {
    throw new Error("Missing AWS_ACCESS_KEY_ID or AWS_SECRET_ACCESS_KEY");
  }

  return { accessKeyId, secretAccessKey, region, realtimeRegion };
}

export function createIvsLowLatencyClient() {
  const { accessKeyId, secretAccessKey, region } = requireAwsEnv();
  return new IvsClient({
    region,
    credentials: { accessKeyId, secretAccessKey },
  });
}

export function createIvsRealtimeClient() {
  const { accessKeyId, secretAccessKey, realtimeRegion } = requireAwsEnv();
  return new IVSRealTimeClient({
    region: realtimeRegion,
    credentials: { accessKeyId, secretAccessKey },
  });
}

function isQuotaExceeded(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const e = error as { name?: string; message?: string };
  const msg = (e.message ?? "").toLowerCase();
  return (
    e.name === "ServiceQuotaExceededException" ||
    msg.includes("quota exceeded") ||
    msg.includes("stream-key quota")
  );
}

/**
 * Get an existing stream key value for a channel, or create one if none exist.
 * Idempotent: never creates a second key when quota is 1.
 */
export async function ensureStreamKey(
  ivs: IvsClient,
  channelArn: string,
  existingValue?: string | null,
): Promise<string> {
  if (existingValue) {
    return existingValue;
  }

  const listed = await ivs.send(
    new ListStreamKeysCommand({ channelArn, maxResults: 5 }),
  );
  const firstArn = listed.streamKeys?.[0]?.arn;
  if (firstArn) {
    const got = await ivs.send(new GetStreamKeyCommand({ arn: firstArn }));
    const value = got.streamKey?.value;
    if (value) return value;
  }

  try {
    const created = await ivs.send(
      new CreateStreamKeyCommand({
        channelArn,
        tags: { app: "somgo-live" },
      }),
    );
    const value = created.streamKey?.value;
    if (!value) {
      throw new Error("IVS CreateStreamKey returned empty key");
    }
    return value;
  } catch (error) {
    if (!isQuotaExceeded(error)) throw error;

    const retryList = await ivs.send(
      new ListStreamKeysCommand({ channelArn, maxResults: 5 }),
    );
    const arn = retryList.streamKeys?.[0]?.arn;
    if (!arn) throw error;
    const got = await ivs.send(new GetStreamKeyCommand({ arn }));
    const value = got.streamKey?.value;
    if (!value) throw error;
    return value;
  }
}

async function readChannelMeta(ivs: IvsClient, channelArn: string) {
  const channel = await ivs.send(new GetChannelCommand({ arn: channelArn }));
  const ingestEndpoint = channel.channel?.ingestEndpoint ?? null;
  const playbackUrl = channel.channel?.playbackUrl ?? null;
  if (!ingestEndpoint || !playbackUrl) {
    throw new Error("IVS channel metadata incomplete");
  }
  return { ingestEndpoint, playbackUrl };
}

/**
 * Provision Low-Latency channel (+ stream key) and Real-Time Stage for voice.
 * Uses CreateChannel's returned streamKey when present (quota=1).
 * Rolls back channel/stage created in this attempt on hard failure.
 */
export async function provisionBroadcastInfrastructure(
  name: string,
  options?: {
    existingChannelArn?: string | null;
    existingStageArn?: string | null;
    existingStreamKey?: string | null;
  },
): Promise<ProvisionedChannel> {
  const ivs = createIvsLowLatencyClient();
  const safeName = name
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, "-")
    .slice(0, 100);

  let channelArn = options?.existingChannelArn ?? null;
  let ingestEndpoint: string | null = null;
  let playbackUrl: string | null = null;
  let streamKey: string | null = options?.existingStreamKey ?? null;
  let stageArn: string | null = options?.existingStageArn ?? null;
  let createdChannel = false;
  let createdStage = false;

  try {
    if (channelArn) {
      const meta = await readChannelMeta(ivs, channelArn);
      ingestEndpoint = meta.ingestEndpoint;
      playbackUrl = meta.playbackUrl;
      streamKey = await ensureStreamKey(ivs, channelArn, streamKey);
    } else {
      const channelResult = await ivs.send(
        new CreateChannelCommand({
          name: safeName,
          latencyMode: "LOW",
          type: "STANDARD",
          authorized: false,
          tags: { app: "somgo-live" },
        }),
      );

      channelArn = channelResult.channel?.arn ?? null;
      ingestEndpoint = channelResult.channel?.ingestEndpoint ?? null;
      playbackUrl = channelResult.channel?.playbackUrl ?? null;
      // CreateChannel often already includes a stream key — reuse (do not create another).
      streamKey = channelResult.streamKey?.value ?? null;
      createdChannel = true;

      if (!channelArn || !ingestEndpoint || !playbackUrl) {
        throw new Error("IVS CreateChannel returned incomplete channel payload");
      }

      streamKey = await ensureStreamKey(ivs, channelArn, streamKey);
    }

    if (!channelArn || !ingestEndpoint || !playbackUrl || !streamKey) {
      throw new Error("IVS provisioning incomplete");
    }

    if (!stageArn) {
      try {
        const realtime = createIvsRealtimeClient();
        const stageResult = await realtime.send(
          new CreateStageCommand({
            name: `${safeName}-stage`,
            tags: { app: "somgo-live" },
          }),
        );
        stageArn = stageResult.stage?.arn ?? null;
        createdStage = Boolean(stageArn);
      } catch (error) {
        console.warn("[ivs] CreateStage skipped/failed:", error);
      }
    }

    const channelId = channelArn.split("/").pop() ?? channelArn;

    return {
      channelArn,
      channelId,
      ingestEndpoint,
      playbackUrl,
      streamKey,
      stageArn,
    };
  } catch (error) {
    if (createdChannel && channelArn) {
      try {
        await ivs.send(new DeleteChannelCommand({ arn: channelArn }));
      } catch (rollbackError) {
        console.warn("[ivs] channel rollback failed:", rollbackError);
      }
    }
    if (createdStage && stageArn) {
      try {
        const realtime = createIvsRealtimeClient();
        await realtime.send(new DeleteStageCommand({ arn: stageArn }));
      } catch (rollbackError) {
        console.warn("[ivs] stage rollback failed:", rollbackError);
      }
    }
    throw error;
  }
}

export async function deleteBroadcastInfrastructure(input: {
  channelArn?: string | null;
  stageArn?: string | null;
}): Promise<void> {
  if (input.channelArn) {
    const ivs = createIvsLowLatencyClient();
    await ivs.send(new DeleteChannelCommand({ arn: input.channelArn }));
  }
  if (input.stageArn) {
    const realtime = createIvsRealtimeClient();
    await realtime.send(new DeleteStageCommand({ arn: input.stageArn }));
  }
}

export async function isChannelLive(channelArn: string): Promise<boolean> {
  const ivs = createIvsLowLatencyClient();
  try {
    const result = await ivs.send(new GetStreamCommand({ channelArn }));
    return Boolean(result.stream);
  } catch {
    return false;
  }
}

export async function listSomgoChannels() {
  const ivs = createIvsLowLatencyClient();
  const channels: Array<{
    arn: string;
    name: string;
  }> = [];

  let token: string | undefined;
  do {
    const page = await ivs.send(
      new ListChannelsCommand({
        maxResults: 50,
        nextToken: token,
      }),
    );
    for (const ch of page.channels ?? []) {
      if (!ch.arn || !ch.name) continue;
      if (!ch.name.startsWith("somgo-")) continue;
      channels.push({
        arn: ch.arn,
        name: ch.name,
      });
    }
    token = page.nextToken;
  } while (token);

  return channels;
}

export async function createStageParticipantToken(
  stageArn: string,
  input: StageTokenInput,
): Promise<StageParticipantToken> {
  const realtime = createIvsRealtimeClient();
  const capabilities = input.capabilities.map((cap) =>
    cap === "PUBLISH"
      ? ParticipantTokenCapability.PUBLISH
      : ParticipantTokenCapability.SUBSCRIBE,
  );

  const result = await realtime.send(
    new CreateParticipantTokenCommand({
      stageArn,
      userId: input.userId,
      capabilities,
      attributes: {
        role: input.role,
        broadcastId: input.broadcastId,
      },
      duration: 60 * 12,
    }),
  );

  const token = result.participantToken?.token;
  const participantId = result.participantToken?.participantId;
  const expirationTime = result.participantToken?.expirationTime?.toISOString();

  if (!token || !participantId || !expirationTime) {
    throw new Error("IVS CreateParticipantToken incomplete response");
  }

  return { token, participantId, expirationTime };
}

export function toUserFriendlyIvsMessage(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  if (isQuotaExceeded(error) || raw.toLowerCase().includes("quota")) {
    return "방송 채널을 준비하는 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.";
  }
  if (raw.toLowerCase().includes("credential") || raw.includes("AWS_")) {
    return "방송 서비스를 잠시 사용할 수 없습니다. 잠시 후 다시 시도해 주세요.";
  }
  return "방송 생성에 실패했습니다. 잠시 후 다시 시도해 주세요.";
}
