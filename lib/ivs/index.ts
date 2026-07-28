import {
  CreateChannelCommand,
  CreateStreamKeyCommand,
  DeleteChannelCommand,
  GetStreamCommand,
  IvsClient,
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

/**
 * Provision Low-Latency channel (+ stream key) and Real-Time Stage for voice.
 */
export async function provisionBroadcastInfrastructure(
  name: string,
): Promise<ProvisionedChannel> {
  const ivs = createIvsLowLatencyClient();
  const safeName = name
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, "-")
    .slice(0, 100);

  const channelResult = await ivs.send(
    new CreateChannelCommand({
      name: safeName,
      latencyMode: "LOW",
      type: "STANDARD",
      authorized: false,
      tags: {
        app: "somgo-live",
      },
    }),
  );

  const channelArn = channelResult.channel?.arn;
  const ingestEndpoint = channelResult.channel?.ingestEndpoint;
  const playbackUrl = channelResult.channel?.playbackUrl;

  if (!channelArn || !ingestEndpoint || !playbackUrl) {
    throw new Error("IVS CreateChannel returned incomplete channel payload");
  }

  const streamKeyResult = await ivs.send(
    new CreateStreamKeyCommand({
      channelArn,
      tags: { app: "somgo-live" },
    }),
  );

  const streamKey = streamKeyResult.streamKey?.value;
  if (!streamKey) {
    throw new Error("IVS CreateStreamKey returned empty key");
  }

  let stageArn: string | null = null;
  try {
    const realtime = createIvsRealtimeClient();
    const stageResult = await realtime.send(
      new CreateStageCommand({
        name: `${safeName}-stage`,
        tags: { app: "somgo-live" },
      }),
    );
    stageArn = stageResult.stage?.arn ?? null;
  } catch (error) {
    // Real-Time may be unavailable in the chosen region; low-latency still works.
    console.warn("[ivs] CreateStage skipped/failed:", error);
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
