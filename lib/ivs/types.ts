import { z } from "zod";

export const createChannelSchema = z.object({
  broadcastId: z.string().uuid(),
  title: z.string().trim().min(1).max(120),
});

export type CreateChannelInput = z.infer<typeof createChannelSchema>;

export const stageTokenSchema = z.object({
  broadcastId: z.string().uuid(),
  userId: z.string().uuid(),
  role: z.enum(["host", "guest", "viewer"]),
  capabilities: z
    .array(z.enum(["PUBLISH", "SUBSCRIBE"]))
    .default(["SUBSCRIBE"]),
});

export type StageTokenInput = z.infer<typeof stageTokenSchema>;

export type ProvisionedChannel = {
  channelArn: string;
  channelId: string;
  ingestEndpoint: string;
  playbackUrl: string;
  streamKey: string;
  stageArn: string | null;
};

export type StageParticipantToken = {
  token: string;
  participantId: string;
  expirationTime: string;
};
