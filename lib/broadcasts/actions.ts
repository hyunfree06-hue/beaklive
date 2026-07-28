"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireHostProfile } from "@/lib/auth/session";
import {
  provisionBroadcastInfrastructure,
  toUserFriendlyIvsMessage,
} from "@/lib/ivs";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/admin";

const createBroadcastSchema = z.object({
  title: z.string().trim().min(1).max(120),
  provisionIvs: z.boolean().default(true),
});

export type CreateBroadcastResult =
  | {
      ok: true;
      broadcastId: string;
      playbackUrl: string | null;
      ingestEndpoint: string | null;
      streamKey: string | null;
      stageArn: string | null;
    }
  | { ok: false; message: string; retryable?: boolean; broadcastId?: string };

export async function createBroadcastAction(
  input: z.infer<typeof createBroadcastSchema>,
): Promise<CreateBroadcastResult> {
  try {
    const host = await requireHostProfile();
    const parsed = createBroadcastSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, message: "방송 제목을 확인하세요" };
    }

    const supabase = createClient();
    const { data: created, error } = await supabase
      .from("broadcasts")
      .insert({
        host_id: host.id,
        title: parsed.data.title,
        status: "idle",
      })
      .select("id")
      .single();

    if (error || !created) {
      return { ok: false, message: "방송 생성에 실패했습니다. 잠시 후 다시 시도해 주세요." };
    }

    if (!parsed.data.provisionIvs) {
      revalidatePath("/studio");
      return {
        ok: true,
        broadcastId: created.id,
        playbackUrl: null,
        ingestEndpoint: null,
        streamKey: null,
        stageArn: null,
      };
    }

    try {
      const provisioned = await provisionBroadcastInfrastructure(
        `somgo-${created.id.slice(0, 8)}-${parsed.data.title}`,
      );
      const admin = createServiceClient();
      const { error: updateError } = await admin
        .from("broadcasts")
        .update({
          ivs_channel_arn: provisioned.channelArn,
          ivs_channel_id: provisioned.channelId,
          ingest_endpoint: provisioned.ingestEndpoint,
          stream_key: provisioned.streamKey,
          playback_url: provisioned.playbackUrl,
          stage_arn: provisioned.stageArn,
        })
        .eq("id", created.id);

      if (updateError) {
        return {
          ok: false,
          message: "방송 정보를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.",
          retryable: true,
          broadcastId: created.id,
        };
      }

      revalidatePath("/studio");
      return {
        ok: true,
        broadcastId: created.id,
        playbackUrl: provisioned.playbackUrl,
        ingestEndpoint: provisioned.ingestEndpoint,
        streamKey: provisioned.streamKey,
        stageArn: provisioned.stageArn,
      };
    } catch (ivsError) {
      // Keep the broadcast row so retry can resume if channel was persisted somehow;
      // provisioning rolls back newly created IVS resources on failure.
      return {
        ok: false,
        message: toUserFriendlyIvsMessage(ivsError),
        retryable: true,
        broadcastId: created.id,
      };
    }
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return { ok: false, message: "로그인이 필요합니다" };
    }
    if (error instanceof Error && error.message === "FORBIDDEN_HOST_ONLY") {
      return { ok: false, message: "호스트만 방송을 만들 수 있습니다" };
    }
    return {
      ok: false,
      message: "방송 생성에 실패했습니다. 잠시 후 다시 시도해 주세요.",
      retryable: true,
    };
  }
}

const retrySchema = z.object({
  broadcastId: z.string().uuid(),
});

/** Resume IVS provisioning for a broadcast that failed mid-way. */
export async function retryProvisionBroadcastAction(
  input: z.infer<typeof retrySchema>,
): Promise<CreateBroadcastResult> {
  try {
    const host = await requireHostProfile();
    const parsed = retrySchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, message: "잘못된 요청입니다" };
    }

    const supabase = createClient();
    const { data: broadcast } = await supabase
      .from("broadcasts")
      .select(
        "id, title, host_id, ivs_channel_arn, stage_arn, stream_key, ingest_endpoint, playback_url",
      )
      .eq("id", parsed.data.broadcastId)
      .eq("host_id", host.id)
      .maybeSingle();

    if (!broadcast) {
      return { ok: false, message: "방송을 찾을 수 없습니다" };
    }

    if (broadcast.stream_key && broadcast.playback_url && broadcast.ingest_endpoint) {
      return {
        ok: true,
        broadcastId: broadcast.id,
        playbackUrl: broadcast.playback_url,
        ingestEndpoint: broadcast.ingest_endpoint,
        streamKey: broadcast.stream_key,
        stageArn: broadcast.stage_arn,
      };
    }

    const provisioned = await provisionBroadcastInfrastructure(
      `somgo-${broadcast.id.slice(0, 8)}-${broadcast.title}`,
      {
        existingChannelArn: broadcast.ivs_channel_arn,
        existingStageArn: broadcast.stage_arn,
        existingStreamKey: broadcast.stream_key,
      },
    );

    const admin = createServiceClient();
    const { error: updateError } = await admin
      .from("broadcasts")
      .update({
        ivs_channel_arn: provisioned.channelArn,
        ivs_channel_id: provisioned.channelId,
        ingest_endpoint: provisioned.ingestEndpoint,
        stream_key: provisioned.streamKey,
        playback_url: provisioned.playbackUrl,
        stage_arn: provisioned.stageArn,
      })
      .eq("id", broadcast.id);

    if (updateError) {
      return {
        ok: false,
        message: "방송 정보를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.",
        retryable: true,
        broadcastId: broadcast.id,
      };
    }

    revalidatePath("/studio");
    return {
      ok: true,
      broadcastId: broadcast.id,
      playbackUrl: provisioned.playbackUrl,
      ingestEndpoint: provisioned.ingestEndpoint,
      streamKey: provisioned.streamKey,
      stageArn: provisioned.stageArn,
    };
  } catch (error) {
    return {
      ok: false,
      message: toUserFriendlyIvsMessage(error),
      retryable: true,
      broadcastId: input.broadcastId,
    };
  }
}

const statusSchema = z.object({
  broadcastId: z.string().uuid(),
  status: z.enum(["idle", "live", "ended"]),
});

export async function updateBroadcastStatusAction(
  input: z.infer<typeof statusSchema>,
): Promise<{ ok: boolean; message?: string }> {
  try {
    const host = await requireHostProfile();
    const parsed = statusSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, message: "잘못된 요청입니다" };
    }

    const supabase = createClient();
    const patch: {
      status: "idle" | "live" | "ended";
      started_at?: string;
      ended_at?: string;
    } = { status: parsed.data.status };

    if (parsed.data.status === "live") {
      patch.started_at = new Date().toISOString();
    }
    if (parsed.data.status === "ended") {
      patch.ended_at = new Date().toISOString();
    }

    const { error } = await supabase
      .from("broadcasts")
      .update(patch)
      .eq("id", parsed.data.broadcastId)
      .eq("host_id", host.id);

    if (error) {
      return { ok: false, message: "상태 변경에 실패했습니다. 잠시 후 다시 시도해 주세요." };
    }

    revalidatePath("/studio");
    revalidatePath(`/live/${parsed.data.broadcastId}`);
    return { ok: true };
  } catch {
    return { ok: false, message: "상태 변경에 실패했습니다. 잠시 후 다시 시도해 주세요." };
  }
}
