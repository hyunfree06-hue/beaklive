"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireHostProfile } from "@/lib/auth/session";
import { provisionBroadcastInfrastructure } from "@/lib/ivs";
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
    }
  | { ok: false; message: string };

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
      return { ok: false, message: error?.message ?? "방송 생성 실패" };
    }

    let playbackUrl: string | null = null;
    let ingestEndpoint: string | null = null;
    let streamKey: string | null = null;

    if (parsed.data.provisionIvs) {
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
            message: `방송은 생성됐지만 IVS 저장 실패: ${updateError.message}`,
          };
        }

        playbackUrl = provisioned.playbackUrl;
        ingestEndpoint = provisioned.ingestEndpoint;
        streamKey = provisioned.streamKey;
      } catch (ivsError) {
        return {
          ok: false,
          message:
            ivsError instanceof Error
              ? `방송은 생성됐지만 IVS 프로비저닝 실패: ${ivsError.message}`
              : "IVS 프로비저닝 실패",
        };
      }
    }

    revalidatePath("/studio");
    return {
      ok: true,
      broadcastId: created.id,
      playbackUrl,
      ingestEndpoint,
      streamKey,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return { ok: false, message };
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
      return { ok: false, message: "Invalid input" };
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
      return { ok: false, message: error.message };
    }

    revalidatePath("/studio");
    revalidatePath(`/live/${parsed.data.broadcastId}`);
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
